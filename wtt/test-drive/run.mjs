#!/usr/bin/env node
// Walk the Talk Test Drive: synthetic visitors try real tasks on a preview before it goes live.
//
//   npm run test-drive -- [--env preview|local|live | --origin URL] [--compare baseline|live|<file>]
//                         [--save-baseline [name]] [--personas file] [--runs N] [--only id]
//
// Each persona (wtt/personas.json, or a DA sheet path like /wtt/personas.json) runs its
// task N times. At every step the persona sees what a visitor sees (the controls in view, the
// navigation, the headings on screen) and the choice model (Jev/JAM) gives a calibrated
// probability for each next move; the run SAMPLES from it (seeded), so 10 runs give a real
// "7 of 10 found it". Moves run through the same executor as the live Pilot.
// Recorded: success, steps, where personas gave up, whether must-see content (e.g. the ISI)
// was on screen, accessibility (axe-core, when installed) and LCP/CLS per page.
// Synthetic visitors are a signal, not proof: use them alongside real-user testing.

import { readFile, writeFile, mkdir, copyFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import {
  loadConfig, PROJECT_DIR, originFor, emulatesPipeline,
} from '../shared/config.mjs';
import {
  launch, newContext, openPage, settle, wttSource,
} from '../shared/browser.mjs';
import { createDecisionClient } from '../service/clients/decision-client.mjs';
import { loadProfile } from '../compiler/browser-config.mjs';
import { mulberry32, sampleIndex, personaQuestion, optionsFor } from './persona-agent.mjs';
import { summarize, diffReports, renderHtml } from './report.mjs';

function args(argv) {
  const a = { compare: null, saveBaseline: null };
  for (let i = 0; i < argv.length; i += 1) {
    const k = argv[i];
    const next = () => { i += 1; return argv[i]; };
    if (k === '--env') a.env = next();
    else if (k === '--origin') a.origin = next();
    else if (k === '--compare') a.compare = next();
    else if (k === '--save-baseline') a.saveBaseline = argv[i + 1] && !argv[i + 1].startsWith('--') ? next() : 'baseline';
    else if (k === '--personas') a.personas = next();
    else if (k === '--runs') a.runs = Number(next());
    else if (k === '--only') a.only = next().split(',');
    else if (k === '--seed') a.seed = Number(next());
    else if (k === '--max-steps') a.maxSteps = Number(next());
    else if (k === '--label') a.label = next();
  }
  return a;
}

const norm = (p) => (p.length > 1 ? p.replace(/\/+$/, '') : p);

async function loadPersonas(config, origin, file) {
  const src = file || config.testDrive.personas;
  let json;
  if (src.startsWith('/')) {
    const res = await fetch(`${origin}${src}`);
    if (!res.ok) throw new Error(`personas sheet ${origin}${src}: ${res.status}`);
    json = await res.json();
  } else {
    json = JSON.parse(await readFile(path.resolve(PROJECT_DIR, src), 'utf8'));
  }
  const rows = Array.isArray(json) ? json : (json.data || json.personas || []);
  return rows.map((r, i) => ({
    id: r.id || `p${i + 1}`,
    persona: String(r.persona || '').trim(),
    task: String(r.task || '').trim(),
    device: r.device === 'mobile' ? 'mobile' : 'desktop',
    start: norm(r.start || '/'),
    successPage: r.successPage ? (/^https?:/.test(r.successPage) ? r.successPage : norm(r.successPage)) : null,
    successText: r.successText || null,
    mustSee: r.mustSee || null,
    runs: Number(r.runs) || null,
  })).filter((p) => p.persona && p.task && p.successPage);
}

const VITALS = `(() => {
  window.__wttVitals = { lcp: 0, cls: 0 };
  try {
    new PerformanceObserver((l) => { const e = l.getEntries(); if (e.length) window.__wttVitals.lcp = Math.round(e[e.length - 1].startTime); }).observe({ type: 'largest-contentful-paint', buffered: true });
    new PerformanceObserver((l) => { l.getEntries().forEach((e) => { if (!e.hadRecentInput) window.__wttVitals.cls += e.value; }); }).observe({ type: 'layout-shift', buffered: true });
  } catch (e) { /* not supported */ }
})();`;

async function trackMustSee(page, mustSee) {
  if (!mustSee) return;
  await page.evaluate((sel) => {
    window.__wttSeen = window.__wttSeen || { ms: 0 };
    let els = [];
    try { els = [...document.querySelectorAll(sel)]; } catch (e) {
      els = [...document.querySelectorAll('main *')].filter((x) => x.children.length === 0 && x.textContent.includes(sel)).slice(0, 3);
    }
    let since = null;
    const io = new IntersectionObserver((entries) => {
      const on = entries.some((e) => e.intersectionRatio >= 0.5 || (e.isIntersecting && e.intersectionRect.height > window.innerHeight * 0.5));
      if (on && since === null) since = performance.now();
      if (!on && since !== null) { window.__wttSeen.ms += performance.now() - since; since = null; }
    }, { threshold: [0, 0.5, 1] });
    els.forEach((el) => io.observe(el));
    window.__wttSeenNow = () => window.__wttSeen.ms + (since !== null ? performance.now() - since : 0);
  }, mustSee);
}

async function seenMs(page) {
  return page.evaluate(() => (window.__wttSeenNow ? window.__wttSeenNow() : 0)).catch(() => 0);
}

async function successNow(page, persona) {
  const url = new URL(page.url());
  const here = norm(url.pathname.replace(/\.html$/, ''));
  const target = persona.successPage;
  if (target.startsWith('http') ? !page.url().startsWith(target) : here !== target) return false;
  if (!persona.successText) return true;
  return page.evaluate((text) => {
    const t = text.toLowerCase();
    return [...document.querySelectorAll('main *')].some((el) => {
      if (![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.toLowerCase().includes(t))) return false;
      const r = el.getBoundingClientRect();
      return r.height > 0 && r.bottom > 0 && r.top < window.innerHeight;
    });
  }, persona.successText).catch(() => false);
}

async function pageMetrics(page, metrics, a11y) {
  const p = norm(new URL(page.url()).pathname);
  if (metrics[p]) return;
  metrics[p] = { lcp: null, cls: null, a11y: null };
  const v = await page.evaluate(() => window.__wttVitals || null).catch(() => null);
  if (v) metrics[p] = { ...metrics[p], lcp: v.lcp || null, cls: Math.round((v.cls || 0) * 1000) / 1000 };
  if (a11y) {
    try {
      const results = await new a11y.AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
      const count = { critical: 0, serious: 0, moderate: 0, minor: 0 };
      results.violations.forEach((x) => { count[x.impact] = (count[x.impact] || 0) + x.nodes.length; });
      metrics[p].a11y = { ...count, rules: results.violations.map((x) => `${x.id} (${x.impact}, ${x.nodes.length})`).slice(0, 8) };
    } catch (e) { metrics[p].a11y = { error: e.message.slice(0, 120) }; }
  }
}

/** One persona run. Returns { outcome, steps, path, actions, mustSeen }. */
async function oneRun({
  browser, config, env, origin, persona, profile, client, cache, usage, seed, maxSteps, metrics, a11y,
}) {
  const ctx = await newContext(browser, { origin, device: persona.device, emulatePipeline: emulatesPipeline(config, env) });
  await ctx.addInitScript(VITALS);
  const rand = mulberry32(seed);
  const t0 = Date.now();
  const run = {
    outcome: 'budget', steps: 0, path: [persona.start], actions: [], mustSeen: persona.mustSee ? false : null, seenMs: 0,
  };
  let page;
  const taken = new Map();
  const nav = [persona.start]; // pages this persona actually opened (for "go back")
  let seenTotal = 0;
  const harvestSeen = async () => { seenTotal += await seenMs(page); };
  const reinject = async () => {
    await settle(page);
    await page.evaluate(await wttSource());
    await trackMustSee(page, persona.mustSee);
    await pageMetrics(page, metrics, a11y);
  };
  try {
    page = await openPage(ctx, `${origin}${persona.start}`);
    await trackMustSee(page, persona.mustSee);
    await pageMetrics(page, metrics, a11y);
    for (let step = 0; step < maxSteps; step += 1) {
      /* eslint-disable no-await-in-loop */
      if (await successNow(page, persona)) { run.outcome = 'success'; break; }
      const scan = await page.evaluate((prof) => window.__wtt.scan(prof), profile);
      const view = await page.evaluate(() => ({
        headings: [...document.querySelectorAll('main h1, main h2, main h3')].filter((h) => { const r = h.getBoundingClientRect(); return r.height && r.bottom > 0 && r.top < window.innerHeight; }).map((h) => h.textContent.trim()).slice(0, 8),
        atTop: window.scrollY < 10,
        atBottom: window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 10,
      }));
      view.canBack = nav.length > 1;
      const here = norm(new URL(page.url()).pathname);
      const options = optionsFor(scan, view, { origin });
      const q = personaQuestion(persona, { title: scan.title, path: here, headings: view.headings, history: run.actions.slice(-4) }, options);
      const key = createHash('sha1').update(JSON.stringify([persona.id, here, options.map((o) => o.label), run.actions.slice(-1)])).digest('hex');
      let probs = cache.get(key);
      if (!probs) {
        const out = await client.evaluate({ state: q.state, questions: { next: q.question } }, { signal: AbortSignal.timeout(Math.max(config.decision.timeoutMs, 15000)) });
        usage.calls += 1;
        probs = q.labels.map((l) => Number(out.answers?.next?.probabilities?.[l] || 0));
        cache.set(key, probs);
      } else usage.cacheHits += 1;
      // People avoid repeating what did not work: down-weight moves already made from here.
      const weights = probs.map((p, i) => (taken.get(`${here}|${options[i].label}`) ? p * 0.2 : p));
      const pick = sampleIndex(weights, rand);
      const o = options[pick];
      run.steps += 1;
      run.actions.push(o.label);
      const tk = `${here}|${o.label}`;
      taken.set(tk, (taken.get(tk) || 0) + 1);
      if (taken.get(tk) >= 3) { run.outcome = 'loop'; break; }
      if (o.kind === 'give-up') { run.outcome = 'gave-up'; break; }
      if (o.kind === 'scroll') {
        await page.evaluate((dir) => window.scrollBy(0, dir * window.innerHeight * 0.8), o.dir);
        await page.waitForTimeout(250);
      } else if (o.kind === 'back') {
        await harvestSeen();
        nav.pop();
        await page.goBack({ waitUntil: 'domcontentloaded' }).catch(() => {});
        await reinject();
        run.path.push(norm(new URL(page.url()).pathname));
      } else if (o.kind === 'navigate') {
        const url = new URL(o.href, origin);
        if (persona.successPage.startsWith('http') ? url.href.startsWith(persona.successPage) : (url.origin === origin && norm(url.pathname) === persona.successPage && !persona.successText)) {
          run.outcome = 'success';
          run.path.push(url.origin === origin ? norm(url.pathname) : url.href);
          break;
        }
        if (url.origin !== origin || /\.(pdf|docx?|xlsx?)$/i.test(url.pathname)) {
          if (url.origin !== origin && !/\.(pdf)$/i.test(url.pathname)) { run.outcome = 'left-site'; run.path.push(url.href); break; }
          run.path.push(url.pathname); // a document: they read it and come back
          continue; // eslint-disable-line no-continue
        }
        await harvestSeen();
        await page.goto(url.href, { waitUntil: 'domcontentloaded' });
        await reinject();
        const landed = norm(new URL(page.url()).pathname);
        run.path.push(landed);
        nav.push(landed);
      } else if (o.kind === 'hover') {
        const box = await page.evaluate((id) => { const el = window.__wtt.resolve(id); const r = el?.getBoundingClientRect(); return r ? { x: r.left + Math.min(20, r.width / 2), y: r.top + r.height / 2 } : null; }, o.id);
        if (box) await page.mouse.move(box.x, box.y);
        await page.waitForTimeout(350);
      } else {
        const before = page.url();
        const seenBefore = await seenMs(page);
        await page.evaluate(async (s) => {
          const ex = window.__wtt.createExecutor({ profile: s.profile, showCursor: false });
          return ex.run([s.step], { interruptible: false });
        }, { profile, step: { do: o.do, target: o.id } }).catch(() => null);
        await page.waitForTimeout(400);
        const moved = new URL(page.url());
        const was = new URL(before);
        if (moved.pathname !== was.pathname) {
          seenTotal += seenBefore;
          await reinject();
          run.path.push(norm(moved.pathname));
          nav.push(norm(moved.pathname));
        }
      }
      /* eslint-enable no-await-in-loop */
    }
    if (run.outcome === 'budget' && await successNow(page, persona)) run.outcome = 'success';
    if (persona.mustSee) {
      run.seenMs = Math.round(seenTotal + await seenMs(page));
      run.mustSeen = run.seenMs >= 1000;
    }
  } catch (e) {
    run.outcome = 'error';
    run.error = e.message.slice(0, 200);
  } finally {
    run.ms = Date.now() - t0;
    run.lostAt = run.outcome === 'success' ? null : run.path[run.path.length - 1];
    await ctx.close();
  }
  return run;
}

export async function testDrive({
  config, env, origin, personas, runs, seed, maxSteps, log = console.error,
}) {
  const profile = await loadProfile();
  const client = await createDecisionClient({ ...process.env, JAM_PRIORITY: 'low' }, { model: config.decision.model, jevModel: config.decision.jev?.model });
  let a11y = null;
  if (config.testDrive.a11y) {
    try { a11y = await import('@axe-core/playwright'); } catch { log('[test-drive] @axe-core/playwright not installed: accessibility skipped'); }
  }
  const browser = await launch();
  const cache = new Map();
  const usage = { calls: 0, cacheHits: 0 };
  const metrics = {};
  const jobs = [];
  personas.forEach((p) => {
    const n = runs || p.runs || config.testDrive.runs;
    for (let r = 0; r < n; r += 1) jobs.push({ p, r });
  });
  const results = new Map(personas.map((p) => [p.id, []]));
  let next = 0;
  const t0 = Date.now();
  try {
    const worker = async () => {
      while (next < jobs.length) {
        const { p, r } = jobs[next]; next += 1;
        // eslint-disable-next-line no-await-in-loop
        const run = await oneRun({
          browser, config, env, origin, persona: p, profile, client, cache, usage, seed: seed * 1000 + r * 7919 + p.id.length, maxSteps, metrics, a11y,
        });
        results.get(p.id).push(run);
        log(`[test-drive] ${p.id} run ${r + 1}: ${run.outcome} in ${run.steps} steps (${run.path.join(' > ')})`);
      }
    };
    await Promise.all(Array.from({ length: Math.min(config.testDrive.concurrency, jobs.length) }, worker));
  } finally {
    await browser.close();
  }
  return summarize({
    env, origin, personas, results, metrics, usage, model: client.name, settings: { runs: runs || config.testDrive.runs, maxSteps, seed }, ms: Date.now() - t0,
  });
}

async function main() {
  const a = args(process.argv.slice(2));
  const config = await loadConfig();
  const env = a.env || (config.site.previewOrigin ? 'preview' : 'local');
  const origin = (a.origin || originFor(config, env)).replace(/\/+$/, '');
  const personas = (await loadPersonas(config, origin, a.personas)).filter((p) => !a.only || a.only.includes(p.id));
  if (!personas.length) throw new Error('no personas (wtt/personas.json rows need persona, task, successPage)');
  const seed = a.seed ?? config.testDrive.seed;
  const maxSteps = a.maxSteps || config.testDrive.maxSteps;
  console.error(`[test-drive] ${personas.length} personas x ${a.runs || config.testDrive.runs} runs on ${origin}`);
  const report = await testDrive({
    config, env, origin, personas, runs: a.runs, seed, maxSteps,
  });
  if (a.label) report.label = a.label;
  const dir = path.join(PROJECT_DIR, 'wtt/.out/test-drive');
  if (a.compare) {
    let before = null;
    if (a.compare === 'baseline' || existsSync(path.join(dir, 'baselines', `${a.compare}.json`))) {
      const f = path.join(dir, 'baselines', `${a.compare === 'baseline' ? 'baseline' : a.compare}.json`);
      if (existsSync(f)) before = JSON.parse(await readFile(f, 'utf8'));
      else console.error(`[test-drive] no baseline at ${f}: run once with --save-baseline`);
    } else if (['live', 'preview', 'local'].includes(a.compare) || /^https?:/.test(a.compare)) {
      const o2 = /^https?:/.test(a.compare) ? a.compare.replace(/\/+$/, '') : originFor(config, a.compare);
      console.error(`[test-drive] comparing with ${o2}`);
      before = await testDrive({
        config, env: /^https?:/.test(a.compare) ? env : a.compare, origin: o2, personas, runs: a.runs, seed, maxSteps,
      });
    } else if (existsSync(a.compare)) before = JSON.parse(await readFile(a.compare, 'utf8'));
    if (before) report.compare = diffReports(before, report, { dropAlert: config.testDrive.dropAlert });
  }
  const stamp = report.generatedAt.replace(/[:.]/g, '-');
  const runDir = path.join(dir, stamp);
  await mkdir(runDir, { recursive: true });
  await writeFile(path.join(runDir, 'report.json'), `${JSON.stringify(report, null, 2)}\n`);
  await writeFile(path.join(runDir, 'report.html'), renderHtml(report));
  await copyFile(path.join(runDir, 'report.json'), path.join(dir, 'latest.json'));
  await copyFile(path.join(runDir, 'report.html'), path.join(dir, 'latest.html'));
  if (a.saveBaseline) {
    await mkdir(path.join(dir, 'baselines'), { recursive: true });
    await writeFile(path.join(dir, 'baselines', `${a.saveBaseline}.json`), `${JSON.stringify(report, null, 2)}\n`);
    console.error(`[test-drive] baseline saved: baselines/${a.saveBaseline}.json`);
  }
  report.personas.forEach((p) => console.error(`[test-drive] ${p.id}: ${p.successes}/${p.runCount} succeeded${p.mustSeenRate !== null ? `, must-see seen ${Math.round(p.mustSeenRate * 100)}%` : ''}${p.topLostAt ? `, lost most at ${p.topLostAt}` : ''}`));
  (report.compare?.alerts || []).forEach((x) => console.error(`[test-drive] ALERT ${x}`));
  console.error(`[test-drive] ${report.usage.calls} model calls, ${report.usage.cacheHits} cache hits; report: ${path.relative(PROJECT_DIR, path.join(runDir, 'report.html'))}`);
  if (report.compare?.alerts?.length) process.exitCode = 2;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((e) => { console.error(`[test-drive] ${e.stack || e.message}`); process.exit(1); });
}
