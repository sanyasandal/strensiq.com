// Action report: every action the pilot can do on every page, tried the way a visitor would.
//
// For each page in the pack (or --paths), each control the scanner found is driven through the
// real "Walk the Talk" panel: the command is typed into it and sent, exactly like a transcript from
// the mic, so a panel that is covered or made inert by a modal dialog fails here too. The
// effect is then checked on the page (something opened, the tab changed, focus landed, the
// carousel moved, the link plan points at the right page), and everything that opens is
// closed again with a rotation of close phrases ("close it", "close dialog", ...).
//
// Usage (from wtt/): npm run actions -- --env local [--headed] [--slow 400]
//   [--paths /,/videos] [--device mobile] [--max 80] [--max-calls 60] [--kinds toggle,dialog]
// Writes wtt/.out/actions-<env>.{json,md} and screenshots of failures under
// wtt/.out/actions-<env>/. Needs the site served at the env's origin with the pilot hooked
// in (step 7) and the decision service running for commands the local grammar does not handle.

import path from 'node:path';
import { mkdir, writeFile } from 'node:fs/promises';
import {
  loadConfig, originFor, emulatesPipeline, PROJECT_DIR, WTT_DIR,
} from '../shared/config.mjs';
import {
  launch, newContext, settle, listPages,
} from '../shared/browser.mjs';
import { createStore } from './store.mjs';

const argv = process.argv.slice(2);
const get = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const has = (k) => argv.includes(k);

export const CLOSE_PHRASES = ['close it', 'close dialog', 'close the popup', 'close', 'dismiss it', 'hide it', 'close this window'];

/** What the visitor would say to use a control of this kind. */
export function commandFor(a) {
  const n = a.name;
  switch (a.kind) {
    case 'toggle': return `open ${n}`;
    case 'dialog': return `open ${n}`;
    case 'video': return `play ${n}`;
    case 'menu': return `open ${n}`;
    case 'tab': return `show ${n}`;
    case 'option': return `choose ${n}`;
    case 'button': return `press ${n}`;
    case 'submit': return `press ${n}`;
    case 'anchor': return `go to ${n}`;
    case 'link': return `go to ${n}`;
    case 'checkbox': return `check ${n}`;
    case 'field': case 'select': case 'radio': return `click ${n}`;
    case 'scroller': case 'slider': return 'next';
    default: return null;
  }
}

const OPENERS = new Set(['toggle', 'dialog', 'video', 'menu']);

// ---- in-page helpers (run in the browser) ------------------------------------------------

/* eslint-disable no-undef */
async function pageInventory() {
  const A = await import('/scripts/wtt-affordances.js');
  const { default: cfg } = await import('/scripts/wtt-config.js');
  const profile = cfg.profile || {};
  const s = A.scan(profile);
  const overlay = (el) => (profile.overlays || []).some((o) => { try { return el.closest(o.selector); } catch { return false; } });
  return s.affordances.filter((a) => a.visible || a.via).map((a) => {
    const el = A.resolve(a.id, profile);
    let region = 'main';
    if (!el) region = 'gone';
    else if (overlay(el)) region = 'overlay';
    else if (el.closest('header')) region = 'header';
    else if (el.closest('footer')) region = 'footer';
    return {
      id: a.id, kind: a.kind, name: a.name, href: a.href || null, external: Boolean(a.external), visible: a.visible, via: a.via || null, visitorOnly: Boolean(a.visitorOnly), region,
    };
  });
}

async function pageState(id) {
  const A = await import('/scripts/wtt-affordances.js');
  const { default: cfg } = await import('/scripts/wtt-config.js');
  const profile = cfg.profile || {};
  const el = id ? A.resolve(id, profile) : null;
  const mine = (x) => Boolean(x.closest('.wtt-pilot, .wtt-cursor'));
  const vis = (x) => {
    const r = x.getBoundingClientRect();
    const cs = getComputedStyle(x);
    return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && Number(cs.opacity) > 0.05;
  };
  const hash = (str) => { let h = 5381; for (let i = 0; i < str.length; i += 1) h = ((h * 33) ^ str.charCodeAt(i)) >>> 0; return h; }; // eslint-disable-line no-bitwise
  const closeSel = [...(profile.close || []).map((c) => c.selector || c), '[aria-label*="close" i]', '.close', '[data-dismiss]'].join(',');
  let closers = [];
  try { closers = [...document.querySelectorAll(closeSel)].filter((x) => !mine(x) && vis(x)); } catch { closers = []; }
  const block = el ? (el.closest('.block') || el.closest('main > div') || el.parentElement) : null;
  const blockSig = block ? hash([
    block.innerText,
    ...[...block.querySelectorAll('*')].slice(0, 400).map((x) => `${x.className?.baseVal ?? x.className}|${x.getAttribute('aria-selected')}|${x.getAttribute('aria-pressed')}|${x.getAttribute('aria-expanded')}|${x.scrollLeft}|${x.style?.transform || ''}`),
  ].join('#')) : 0;
  const active = document.activeElement;
  const sizes = el ? [el, ...el.querySelectorAll('*')].slice(0, 60).map((x) => Math.round(x.getBoundingClientRect().height)).join(',') : '';
  return {
    url: window.location.pathname + window.location.hash,
    y: Math.round(window.scrollY),
    dialogs: [...document.querySelectorAll('dialog[open], [role=dialog], [aria-modal=true]')].filter((x) => !mine(x) && vis(x)).length,
    expanded: [...document.querySelectorAll('[aria-expanded=true]')].filter((x) => !mine(x)).map((x) => A.nameOf(x)).sort().join('|'),
    details: document.querySelectorAll('details[open]').length,
    closers: closers.length,
    text: (document.body.innerText || '').length,
    block: blockSig + sizes,
    focusOnTarget: Boolean(el && active && (active === el || el.contains(active))),
    active: active && !mine(active) && active !== document.body ? (A.nameOf(active) || active.tagName) : '',
    checked: el ? (el.checked ?? el.getAttribute('aria-checked')) : null,
    selected: el ? el.getAttribute('aria-selected') : null,
    playing: [...document.querySelectorAll('video')].some((v) => !v.paused)
      || [...document.querySelectorAll('dialog[open] iframe, [role=dialog] iframe')].some(vis),
    pilotInert: Boolean(document.querySelector('.wtt-pilot')?.closest('[inert]'))
      || Boolean([...document.querySelectorAll('dialog:modal')].length && !document.querySelector('dialog:modal .wtt-pilot')),
  };
}

async function linkPlan(cmd) {
  const A = await import('/scripts/wtt-affordances.js');
  const G = await import('/scripts/wtt-grammar.js');
  const { default: cfg } = await import('/scripts/wtt-config.js');
  const r = G.parseCommand(cmd, A.scan(cfg.profile || {}));
  const nav = r?.steps?.find((x) => x.do === 'navigate');
  return nav ? { href: new URL(nav.href, window.location.href).href } : null;
}
/* eslint-enable no-undef */

// ---- checks ---------------------------------------------------------------------------------

export function opened(b, a) {
  return a.dialogs > b.dialogs || a.expanded !== b.expanded || a.details !== b.details
    || a.closers > b.closers || Math.abs(a.text - b.text) > 20 || a.block !== b.block
    || (a.playing && !b.playing);
}

export function closedBack(base, a) {
  const why = [];
  if (a.dialogs > base.dialogs) why.push('a dialog is still open');
  if (a.closers > base.closers) why.push('a close button is still showing');
  if (a.expanded !== base.expanded) why.push(`still expanded: ${a.expanded.split('|').filter((x) => !base.expanded.split('|').includes(x)).join(', ') || '(changed)'}`);
  if (a.details > base.details) why.push('a details element is still open');
  if (a.playing && !base.playing) why.push('media is still playing');
  return why;
}

/** Did the action do what this kind of control should do? Returns '' or the reason. */
export function judge(a, before, after, res) {
  if (res.status === 'unreachable') return res.reason;
  if (res.status === 'none') return 'the pilot said it can’t do that';
  if (res.status === 'choose') return `the pilot asked which one: ${(res.options || []).join(' / ')}`;
  if (res.status === 'timeout') return 'no answer within the time limit';
  if (/went wrong/i.test(res.text || '')) return 'error from the service';
  const moved = after.url !== before.url || Math.abs(after.y - before.y) > 30;
  switch (a.kind) {
    case 'toggle': case 'dialog': case 'menu': case 'video':
      return opened(before, after) ? '' : 'nothing opened';
    case 'tab':
      return after.selected === 'true' || after.block !== before.block ? '' : 'tab not selected';
    case 'option': case 'button':
      // asked by name ("press Place order"): it acts (paying asks first; the report says no)
      return opened(before, after) || moved || /your turn|first fill in|stopped|asked first/i.test(res.text || '') ? '' : 'no visible effect';
    case 'anchor':
      return moved ? '' : 'did not move to the section';
    case 'scroller': case 'slider':
      return after.block !== before.block ? '' : 'did not move';
    case 'checkbox':
      // "check X" names the box, so consent and terms boxes are ticked too
      return after.checked !== before.checked ? '' : 'not ticked';
    case 'field': case 'select': case 'radio':
      return after.focusOnTarget ? '' : 'focus did not land on the field';
    case 'submit':
      // "press Send": with required fields empty it stops at the first one; else it sends
      // (the report answers every write request itself, so nothing reaches a backend)
      return /first fill in|your turn/i.test(res.text || '') || opened(before, after) || moved || after.text !== before.text
        ? '' : 'submit: neither sent nor pointed at a missing field';
    default: return '';
  }
}

// ---- report ---------------------------------------------------------------------------------

const esc = (s) => String(s ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ');

export function toMarkdown(rep) {
  const t = rep.totals;
  const lines = [
    `# Walk the Talk action report (${rep.env})`, '',
    `${rep.origin} · ${rep.device} · ${rep.at}`, '',
    `**${t.works} of ${t.tried} actions work** by command (${t.partly} open but don’t close, ${t.fails} fail). `
      + `Links: ${t.linksOk} of ${t.links} resolved locally to the right page. `
      + `Handled with no model call: ${t.grammar} of ${t.tried}; service calls: ${t.calls}.`, '',
  ];
  const causes = {};
  rep.pages.forEach((p) => p.actions.forEach((x) => {
    [x.fail, x.closeFail].filter(Boolean).forEach((f) => {
      const k = f.replace(/: .*/, '');
      (causes[k] ||= []).push(`${p.path} ${x.said}`);
    });
  }));
  if (Object.keys(causes).length) {
    lines.push('## Failures by cause', '');
    Object.entries(causes).sort((a, b) => b[1].length - a[1].length).forEach(([k, v]) => {
      lines.push(`- **${k}** (${v.length}): ${v.slice(0, 6).map((x) => `\`${x}\``).join(', ')}${v.length > 6 ? ', …' : ''}`);
    });
    lines.push('');
  }
  if (Object.keys(rep.closePhrases || {}).length) {
    lines.push('## Close phrases', '', '| Phrase | Closed | Tried |', '|---|---|---|',
      ...Object.entries(rep.closePhrases).map(([k, v]) => `| ${k} | ${v.ok} | ${v.n} |`), '');
  }
  rep.pages.forEach((p) => {
    lines.push(`## ${p.path}`, '');
    if (p.error) { lines.push(`Not checked: ${p.error}`, ''); return; }
    lines.push('| | Kind | Control | Said | By | Result | Then | ms |', '|---|---|---|---|---|---|---|---|');
    p.actions.forEach((x) => {
      let mark = '✅';
      if (x.fail) mark = '❌';
      else if (x.closeFail) mark = '⚠️';
      const then = x.closeSaid ? `“${x.closeSaid}”: ${x.closeFail || 'closed'}` : '';
      lines.push(`| ${mark} | ${x.kind} | ${esc(x.name).slice(0, 50)} | ${esc(x.said).slice(0, 60)} | ${x.by} | ${esc(x.fail || x.note || 'ok')} | ${esc(then)} | ${x.ms ?? ''} |`);
    });
    if (p.links?.length) {
      const bad = p.links.filter((l) => !l.ok);
      lines.push('', `Links: ${p.links.length - bad.length} of ${p.links.length} resolved locally.${bad.length ? ' Not resolved:' : ''}`);
      bad.slice(0, 30).forEach((l) => lines.push(`- “${esc(l.said)}” → ${l.got || 'no local match (goes to the service)'}`));
    }
    lines.push('');
  });
  return lines.join('\n');
}

// ---- runner ---------------------------------------------------------------------------------

async function main() {
  const cfg = await loadConfig();
  const env = get('--env', cfg.pack.env || 'live');
  const origin = originFor(cfg, env);
  const headed = has('--headed');
  const slow = Number(get('--slow', headed ? 350 : 0));
  const device = get('--device', 'desktop');
  const max = Number(get('--max', 120));
  const maxCalls = Number(get('--max-calls', 60));
  const kinds = get('--kinds', '') ? new Set(get('--kinds').split(',')) : null;
  const outDir = path.join(WTT_DIR, '.out');
  const shotDir = path.join(outDir, `actions-${env}`);
  await mkdir(shotDir, { recursive: true });

  const browser = await launch({ headless: !headed, slowMo: headed ? 40 : 0 });
  const ctx = await newContext(browser, {
    origin, device, emulatePipeline: emulatesPipeline(cfg, env), reducedMotion: headed ? 'no-preference' : 'reduce',
  });
  // The report presses Submit and Add to cart like a visitor would: nothing it sends may reach
  // a real backend. Every request that writes (POST, PUT, PATCH, DELETE) is answered here, except
  // the pilot's own decision service; a form's navigation to another site is blocked the same way.
  let blockedWrites = 0;
  await ctx.route('**/*', (route) => {
    const req = route.request();
    const u = new URL(req.url());
    const service = /\/wtt\/(act|fill)$/.test(u.pathname);
    if (req.method() !== 'GET' && req.method() !== 'HEAD' && req.method() !== 'OPTIONS' && !service) {
      blockedWrites += 1;
      return route.fulfill({ status: 204, body: '' });
    }
    return route.fallback();
  });
  let paths = get('--paths', '') ? get('--paths').split(',') : null;
  if (!paths) {
    const pack = await createStore(PROJECT_DIR, cfg, env).getCurrent().catch(() => null);
    paths = pack?.pages?.map((p) => p.path) || (await listPages(ctx, origin, { scopes: cfg.scopes.pilot, exclude: cfg.compile.exclude })).paths;
  }

  const page = await ctx.newPage();
  let calls = 0;
  page.on('request', (r) => { if (/\/act$/.test(new URL(r.url()).pathname)) calls += 1; });
  const pause = (ms = slow) => (ms ? page.waitForTimeout(ms) : null);

  const banner = (text) => page.evaluate((t) => {
    let b = document.getElementById('wtt-action-check');
    if (!b) {
      b = document.createElement('div');
      b.id = 'wtt-action-check';
      b.style.cssText = 'position:fixed;left:8px;top:8px;z-index:2147483647;background:#111;color:#fff;font:13px/1.3 system-ui;padding:6px 10px;border-radius:6px;pointer-events:none;max-width:60vw;opacity:.85';
      document.body.append(b);
    }
    b.textContent = t;
  }, text).catch(() => {});

  const ready = async () => {
    await settle(page);
    await page.waitForFunction(() => window.walkTheTalk, null, { timeout: 15000 });
  };
  const load = async (p) => { await page.goto(`${origin}${p}`, { waitUntil: 'domcontentloaded' }); await ready(); };

  /** Type a command into the real panel and wait until the pilot is done. */
  async function say(text) {
    const before = calls;
    const t0 = Date.now();
    const url0 = page.url();
    await page.evaluate(() => {
      const s = document.querySelector('.wtt-pilot-status');
      if (s) s.textContent = '';
      document.querySelector('.wtt-pilot-options')?.setAttribute('hidden', '');
    });
    try {
      if (await page.locator('.wtt-pilot-panel').isHidden()) await page.locator('.wtt-pilot-launcher').click({ timeout: 2500 });
      const input = page.locator('.wtt-pilot-input');
      await input.click({ timeout: 2500 });
      await input.fill(text);
      await input.press('Enter');
    } catch (e) {
      return { status: 'unreachable', reason: 'the Walk the Talk panel can’t be used (covered, or inert behind a modal dialog)', ms: Date.now() - t0, calls: 0 };
    }
    const deadline = Date.now() + 30000;
    let last = null;
    let stableSince = 0;
    let asked = false;
    while (Date.now() < deadline) {
      // eslint-disable-next-line no-await-in-loop
      await page.waitForTimeout(150);
      if (page.url() !== url0) {
        /* eslint-disable no-await-in-loop */
        await page.waitForLoadState('domcontentloaded').catch(() => {});
        await ready().catch(() => {});
        await page.waitForFunction(() => !sessionStorage.getItem('wtt-plan') && !document.querySelector('.wtt-pilot.is-running'), null, { timeout: 20000 }).catch(() => {});
        await page.waitForTimeout(400);
        /* eslint-enable no-await-in-loop */
        const text2 = await page.locator('.wtt-pilot-status').textContent().catch(() => '');
        return {
          status: 'navigated', text: text2, ms: Date.now() - t0, calls: calls - before,
        };
      }
      // eslint-disable-next-line no-await-in-loop
      const s = await page.evaluate(() => ({
        running: Boolean(document.querySelector('.wtt-pilot.is-running')),
        text: document.querySelector('.wtt-pilot-status')?.textContent || '',
        options: document.querySelector('.wtt-pilot-options:not([hidden])') ? [...document.querySelectorAll('.wtt-pilot-option')].map((b) => b.textContent) : null,
      })).catch(() => null);
      // "Place order? Yes / No", "Open X? It is on another website": the report always says No
      // (it never pays, sends money or leaves the site) and counts the question as working.
      // eslint-disable-next-line no-await-in-loop
      if (s?.running && s.options && await page.locator('.wtt-pilot-option.is-primary').count()) {
        // eslint-disable-next-line no-await-in-loop
        await page.locator('.wtt-pilot-option:not(.is-primary)').first().click().catch(() => {});
        asked = true;
        // eslint-disable-next-line no-continue
        continue;
      }
      if (s) {
        const key = JSON.stringify(s);
        const settled = !s.running && ((s.text && !/On it|Listening/.test(s.text)) || s.options);
        if (settled && key === last) {
          if (Date.now() - stableSince > 300) {
            let status = 'done';
            if (asked) {
              return {
                status: 'done', text: `asked first, answered No (${s.text})`, ms: Date.now() - t0, calls: calls - before,
              };
            }
            if (s.options && !s.text) status = 'choose';
            else if (/can.t do that/i.test(s.text)) status = 'none';
            return {
              status, text: s.text, options: s.options, ms: Date.now() - t0, calls: calls - before,
            };
          }
        } else { stableSince = Date.now(); last = key; }
      }
    }
    return { status: 'timeout', ms: Date.now() - t0, calls: calls - before };
  }

  const state = (id) => page.evaluate(pageState, id || null);
  const seen = new Set();
  const report = {
    env, origin, device, at: new Date().toISOString(), pages: [], closePhrases: {},
  };
  let tried = 0;
  let sweptCloses = false;
  const startCalls = calls;

  for (const p of paths) {
    /* eslint-disable no-await-in-loop, no-continue */
    const entry = { path: p, actions: [], links: [] };
    report.pages.push(entry);
    try { await load(p); } catch (e) { entry.error = e.message.slice(0, 160); continue; }
    const inv = await page.evaluate(pageInventory);
    const todo = inv.filter((a) => {
      if (!a.name || a.region === 'gone') return false;
      if (kinds && !kinds.has(a.kind)) return false;
      const key = a.region === 'main' ? `${p}|${a.id}` : `${a.region}|${a.kind}|${a.name}|${a.href || ''}`;
      const linkKey = a.kind === 'link' ? `link|${a.name}|${a.href}` : null;
      if (seen.has(key) || (linkKey && seen.has(linkKey))) return false;
      seen.add(key);
      if (linkKey) seen.add(linkKey);
      return true;
    });

    // Links: check the plan only (no navigation for every link).
    for (const a of todo.filter((x) => x.kind === 'link')) {
      const said = commandFor(a);
      const got = await page.evaluate(linkPlan, said).catch(() => null);
      const want = new URL(a.href, origin).href;
      entry.links.push({
        said, href: a.href, ok: Boolean(got && got.href.replace(/\/$/, '') === want.replace(/\/$/, '')), got: got?.href || null,
      });
    }

    const base = await state();
    for (const a of todo.filter((x) => x.kind !== 'link')) {
      if (tried >= max) break;
      if (calls - startCalls >= maxCalls) { entry.note = 'stopped: --max-calls reached'; break; }
      tried += 1;
      const said = commandFor(a);
      if (!said) continue;
      const row = {
        id: a.id, kind: a.kind, name: a.name, said, visitorOnly: a.visitorOnly,
      };
      entry.actions.push(row);
      await banner(`Action check ${tried}: ${p} · ${a.kind} · “${said}”`);
      // A jump link is checked from the top of the page, so the move is measurable.
      if (a.kind === 'anchor') await page.evaluate(() => window.scrollTo(0, 0));
      if (a.kind === 'scroller' || a.kind === 'slider') {
        await page.evaluate(async (id) => {
          const A = await import('/scripts/wtt-affordances.js');
          const { default: cfg } = await import('/scripts/wtt-config.js');
          A.resolve(id, cfg.profile || {})?.scrollIntoView({ block: 'center' });
        }, a.id);
        await pause(300);
      }
      const before = await state(a.id);
      const res = await say(said);
      const after = res.status === 'navigated' ? { ...(await state(a.id)), url: new URL(page.url()).pathname } : await state(a.id);
      row.by = res.calls ? 'service' : 'grammar';
      row.ms = res.ms;
      row.fail = judge(a, before, after, res);
      if (!row.fail && res.status === 'navigated') row.note = `opened ${after.url}`;
      if (row.fail) await page.screenshot({ path: path.join(shotDir, `${p.replace(/\W+/g, '_') || 'home'}-${tried}.png`) }).catch(() => {});
      await pause();

      // Close what was opened, with a rotation of phrases; the first dialog-like opener on the
      // site tries every phrase.
      if (!row.fail && OPENERS.has(a.kind) && res.status !== 'navigated') {
        const phrases = !sweptCloses && after.dialogs > base.dialogs ? CLOSE_PHRASES : [CLOSE_PHRASES[tried % CLOSE_PHRASES.length]];
        if (phrases.length > 1) sweptCloses = true;
        for (let i = 0; i < phrases.length; i += 1) {
          if (i > 0) { await say(said); await pause(200); }
          const c = await say(phrases[i]);
          const now = await state();
          const why = c.status === 'unreachable' ? [c.reason] : closedBack(base, now);
          const stat = report.closePhrases[phrases[i]] ||= { ok: 0, n: 0 };
          stat.n += 1;
          if (!why.length) stat.ok += 1;
          row.closeSaid = phrases[i];
          row.closeFail = why.join('; ');
          if (why.length) await page.screenshot({ path: path.join(shotDir, `${p.replace(/\W+/g, '_') || 'home'}-${tried}-close.png`) }).catch(() => {});
          await pause();
          if (why.length) {
            await page.keyboard.press('Escape');
            const still = closedBack(base, await state());
            if (still.length) await load(p);
          }
        }
      }
      // Back to a clean page when the action left it.
      const nowUrl = new URL(page.url()).pathname;
      if (nowUrl.replace(/\/$/, '') !== p.replace(/\/$/, '') && !(p === '/' && nowUrl === '/')) await load(p);
      else if (closedBack(base, await state()).length) await load(p);
    }
    /* eslint-enable no-await-in-loop, no-continue */
  }
  const all = report.pages.flatMap((p) => p.actions);
  const links = report.pages.flatMap((p) => p.links);
  report.totals = {
    tried: all.length,
    works: all.filter((x) => !x.fail && !x.closeFail).length,
    partly: all.filter((x) => !x.fail && x.closeFail).length,
    fails: all.filter((x) => x.fail).length,
    grammar: all.filter((x) => x.by === 'grammar').length,
    calls: calls - startCalls,
    links: links.length,
    linksOk: links.filter((l) => l.ok).length,
    blockedWrites,
  };
  await writeFile(path.join(outDir, `actions-${env}.json`), JSON.stringify(report, null, 2));
  await writeFile(path.join(outDir, `actions-${env}.md`), toMarkdown(report));
  console.log(JSON.stringify({ ...report.totals, report: `wtt/.out/actions-${env}.md` }));
  await browser.close();
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((e) => { console.error(e); process.exit(1); });
}
