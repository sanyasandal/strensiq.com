// Playwright helpers shared by the compiler (render + probe) and Test Drive.
// Node only. Playwright is a dependency of wtt/package.json (dev tooling, never shipped
// to visitors).
//
// Pipeline emulation: `aem up` serving a local content/ folder (compile.localContent) returns
// the DA document as stored, without the repo's head.html. With site.emulatePipeline (or
// localContent) the page documents are completed here: head.html + metadata -> <meta>, the
// way the EDS pipeline does it. Never needed for aem.page / aem.live.

import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { WTT_DIR, PROJECT_DIR } from './config.mjs';

export const DEVICES = {
  desktop: { viewport: { width: 1280, height: 900 }, isMobile: false, hasTouch: false },
  mobile: {
    viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2,
  },
};

export async function launch({ headless = true, slowMo = 0 } = {}) {
  let chromium;
  try {
    ({ chromium } = await import('playwright'));
  } catch {
    throw new Error('Playwright is not installed: run `npm install` in wtt/ (and `npx playwright install chromium` once).');
  }
  return chromium.launch({
    headless,
    slowMo,
    // A page on localhost:3000 calling the decision service on localhost:8787 is a
    // "local network" request; recent Chrome blocks those from fulfilled routes.
    args: ['--disable-features=LocalNetworkAccessChecks,BlockInsecurePrivateNetworkRequests,PrivateNetworkAccessSendPreflights'],
  });
}

/** Index just past the </div> that closes the <div> opening at `from` (balanced). */
function closeDiv(html, from) {
  const re = /<div\b[^>]*>|<\/div>/gi;
  re.lastIndex = from;
  let depth = 0;
  let m = re.exec(html);
  while (m) {
    depth += m[0][1] === '/' ? -1 : 1;
    if (depth === 0) return re.lastIndex;
    m = re.exec(html);
  }
  return -1;
}

/** The metadata block becomes <title>/<meta> tags and leaves the body, as in the pipeline. */
export function metadataToHead(body) {
  const at = body.search(/<div class="metadata">/i);
  if (at < 0) return { body, metas: '' };
  const end = closeDiv(body, at);
  if (end < 0) return { body, metas: '' };
  const block = body.slice(at, end);
  const metas = [];
  [...block.matchAll(/<div>\s*<div>([\s\S]*?)<\/div>\s*<div>([\s\S]*?)<\/div>\s*<\/div>/g)].forEach((r) => {
    const k = r[1].replace(/<[^>]+>/g, '').trim().toLowerCase().replace(/\s+/g, '-');
    const v = r[2].replace(/<[^>]+>/g, '').replace(/"/g, '&quot;').trim();
    if (k) metas.push(k === 'title' ? `<title>${v}</title>` : `<meta name="${k}" content="${v}">`);
  });
  // Drop the block and its (now empty) section wrapper.
  let out = body.slice(0, at) + body.slice(end);
  out = out.replace(/<div>\s*<\/div>/, '');
  return { body: out, metas: metas.join('') };
}

/**
 * Section metadata becomes attributes of its section, as the pipeline does it
 * (style -> classes, other keys -> data-<key>), so anchors such as #howtorequest exist locally.
 */
export function sectionMetadata(body) {
  const main = body.search(/<main\b[^>]*>/i);
  if (main < 0) return body;
  let out = body.slice(0, main);
  let i = body.indexOf('>', main) + 1;
  out += body.slice(main, i);
  const re = /<div\b[^>]*>|<\/main>/gi;
  re.lastIndex = i;
  let m = re.exec(body);
  while (m && m[0].toLowerCase() !== '</main>') {
    const start = m.index;
    const end = closeDiv(body, start);
    if (end < 0) break;
    out += body.slice(i, start);
    let section = body.slice(start, end);
    const at = section.search(/<div class="section-metadata">/i);
    if (at > 0) {
      const blockEnd = closeDiv(section, at);
      const block = section.slice(at, blockEnd);
      const attrs = [];
      const classes = [];
      [...block.matchAll(/<div>\s*<div>([\s\S]*?)<\/div>\s*<div>([\s\S]*?)<\/div>\s*<\/div>/g)].forEach((r) => {
        const k = r[1].replace(/<[^>]+>/g, '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
        const v = r[2].replace(/<[^>]+>/g, '').replace(/"/g, '&quot;').trim();
        if (k === 'style') classes.push(...v.split(',').map((c) => c.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-')).filter(Boolean));
        else if (k) attrs.push(`data-${k}="${v}"`);
      });
      section = section.slice(0, at) + section.slice(blockEnd);
      const extra = `${classes.length ? ` class="${classes.join(' ')}"` : ''}${attrs.length ? ` ${attrs.join(' ')}` : ''}`;
      section = section.replace(/^<div\b/i, `<div${extra}`);
    }
    out += section;
    i = end;
    re.lastIndex = end;
    m = re.exec(body);
  }
  return out + body.slice(i);
}

/** A browser context for one origin (device: desktop | mobile). */
export async function newContext(browser, { origin, device = 'desktop', emulatePipeline = false, reducedMotion = 'reduce' } = {}) {
  const ctx = await browser.newContext({
    ...DEVICES[device], bypassCSP: true, reducedMotion, serviceWorkers: 'block',
  });
  // aem up (v16.21+) renders a local content/ folder itself and injects a DA media login check
  // that sends a fresh browser to the Adobe login page. Automated runs skip it: most DA media
  // loads without it, and the pages stay on the site.
  await ctx.route(/\/__internal__\/da-content-auth\.js(\?.*)?$/, (route) => route.fulfill({ status: 200, contentType: 'text/javascript', body: '' }));
  if (emulatePipeline) {
    const head = await readFile(path.join(PROJECT_DIR, 'head.html'), 'utf8');
    const esc = origin.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
    await ctx.route(new RegExp(`^${esc}/[^.?]*(\\?.*)?$`), async (route) => {
      if (route.request().resourceType() !== 'document') return route.continue();
      const res = await route.fetch();
      let body = await res.text();
      if (body.includes('/scripts/scripts.js')) return route.fulfill({ response: res, body });
      let extraHead = '';
      body = body.replace(/<head>([\s\S]*?)<\/head>/i, (m, inner) => { extraHead = inner; return ''; });
      const md = metadataToHead(body);
      md.body = sectionMetadata(md.body);
      return route.fulfill({
        status: res.status(),
        contentType: 'text/html',
        body: `<!DOCTYPE html><html><head>${md.metas}${head}${extraHead}</head>${md.body.replace(/^\s*<html[^>]*>|<\/html>\s*$/gi, '')}</html>`,
      });
    });
  }
  return ctx;
}

let moduleSource = null;
/** The browser modules as one injectable script: window.__wtt = { scan, resolve, ... }. */
export async function wttSource() {
  if (moduleSource) return moduleSource;
  const dir = path.resolve(WTT_DIR, '..', 'scripts');
  const files = ['wtt-affordances.js', 'wtt-actions.js', 'wtt-grammar.js'];
  const parts = await Promise.all(files.map(async (f) => {
    try { return await readFile(path.join(dir, f), 'utf8'); } catch { return ''; }
  }));
  const names = new Set();
  const body = parts.map((src) => src
    .replace(/^import [\s\S]*?;\s*$/gm, '')
    .replace(/^export (async function|function|const|let) (\w+)/gm, (m, kw, name) => { names.add(name); return `${kw} ${name}`; })
    .replace(/^export default /gm, '')).join('\n');
  moduleSource = `(() => { if (window.__wtt) return; ${body}\n window.__wtt = { ${[...names].join(', ')} }; })();`;
  return moduleSource;
}

/** Open a page and wait until every EDS section has loaded (or the timeout passes). */
export async function openPage(ctx, url, { timeout = 30000 } = {}) {
  const page = await ctx.newPage();
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout });
  await settle(page, { timeout });
  await page.evaluate(await wttSource());
  return page;
}

export async function settle(page, { timeout = 20000 } = {}) {
  await page.waitForFunction(() => {
    const secs = [...document.querySelectorAll('main > div')];
    return secs.length > 0 && secs.every((s) => !s.dataset.sectionStatus || s.dataset.sectionStatus === 'loaded')
      && document.body.classList.contains('appear');
  }, null, { timeout }).catch(() => {});
  await page.waitForLoadState('load', { timeout: 10000 }).catch(() => {});
  await page.waitForTimeout(400);
}

/** Pages to visit: the origin's query-index (published pages) or a same-origin link crawl. */
export async function listPages(ctx, origin, { scopes = ['/'], exclude = [], maxPages = 200, indexPath = '/query-index.json' } = {}) {
  const inScope = (p) => scopes.some((s) => { const b = s.replace(/\/+$/, ''); return b === '' || p === b || p.startsWith(`${b}/`); });
  const excluded = (p) => p.startsWith('/drafts') || exclude.some((g) => globMatch(g, p));
  const keep = (p) => inScope(p) && !excluded(p);
  try {
    const res = await ctx.request.get(`${origin}${indexPath}`, { timeout: 15000 });
    if (res.ok()) {
      const j = await res.json();
      const paths = (j.data || []).map((r) => r.path).filter(Boolean).filter(keep);
      if (paths.length) return { paths: [...new Set(paths)].slice(0, maxPages), source: 'query-index' };
    }
  } catch { /* no index: crawl */ }
  const seen = new Set();
  const queue = scopes.map((s) => (s.endsWith('/') ? s : `${s}`) || '/');
  const page = await ctx.newPage();
  while (queue.length && seen.size < maxPages) {
    const p = queue.shift();
    if (seen.has(p) || !keep(p)) continue; // eslint-disable-line no-continue
    seen.add(p);
    try {
      // eslint-disable-next-line no-await-in-loop
      const res = await page.goto(`${origin}${p}`, { waitUntil: 'domcontentloaded', timeout: 20000 });
      if (!res || res.status() >= 400) { seen.delete(p); continue; } // eslint-disable-line no-continue
      // eslint-disable-next-line no-await-in-loop
      await settle(page, { timeout: 8000 });
      // eslint-disable-next-line no-await-in-loop
      const links = await page.evaluate((o) => [...document.querySelectorAll('a[href]')]
        .map((a) => { try { return new URL(a.getAttribute('href'), window.location.href); } catch { return null; } })
        .filter((u) => u && u.origin === o && !/\.\w{2,5}$/.test(u.pathname))
        .map((u) => (u.pathname.length > 1 ? u.pathname.replace(/\/+$/, '') : '/')), origin);
      links.forEach((l) => { if (!seen.has(l)) queue.push(l); });
    } catch { seen.delete(p); }
  }
  await page.close();
  return { paths: [...seen], source: 'crawl' };
}

export function globMatch(glob, p) {
  const re = new RegExp(`^${glob.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*\*/g, '\u0000').replace(/\*/g, '[^/]*').replace(/\u0000/g, '.*')}$`);
  return re.test(p);
}
