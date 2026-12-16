#!/usr/bin/env node
// Walk the Talk compiler: renders the site's pages in a real browser and records what a visitor
// can see and do on each (units, passages, controls, forms), then probes each opener to record
// what it reveals. Output: one interaction pack per environment.
//
//   npm run compile -- [--env live|preview|local] [--paths /a,/b] [--no-probe] [--dry-run]
//
// When it runs: on install (--env live), after DA publishes (CI workflow, --env live), after a
// code push (blocks change what can be done), and inside every Test Drive run (preview).
// Where the pack goes: the configured store (file: wtt/.out/packs/<env>.json, or
// Cloudflare KV). Never the code repo, never DA. The decision service reloads it.
//
// Sources by environment: live = published pages only (aem.live serves nothing else);
// preview = aem.page or a branch preview; local = `aem up` serving content/.

import { writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import {
  loadConfig, PROJECT_DIR, originFor, emulatesPipeline,
} from '../shared/config.mjs';
import {
  launch, newContext, openPage, listPages,
} from '../shared/browser.mjs';
import { validatePack, computePackVersion, isExcludedPath } from '../shared/validate.mjs';
import { createStore } from './store.mjs';
import { probePage, unknownInteractive } from './probe.mjs';
import { loadProfile, writeBrowserConfig } from './browser-config.mjs';
import { createLlm } from './llm.mjs';
import { compileIntents } from './intents.mjs';

function args(argv) {
  const a = {
    env: null, paths: null, probe: true, dryRun: false, device: null,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const k = argv[i];
    if (k === '--env') { a.env = argv[i + 1]; i += 1; } else if (k === '--paths') { a.paths = argv[i + 1].split(',').map((s) => s.trim()).filter(Boolean); i += 1; } else if (k === '--no-probe') a.probe = false;
    else if (k === '--dry-run') a.dryRun = true;
    else if (k === '--device') { a.device = argv[i + 1]; i += 1; } else if (k === '--origin') { a.origin = argv[i + 1]; i += 1; } else if (k === '--help') {
      console.log('npm run compile -- [--env live|preview|local] [--origin URL] [--paths /a,/b] [--no-probe] [--dry-run] [--device desktop|mobile]');
      process.exit(0);
    }
  }
  return a;
}

const strip = (a) => {
  const { inView, ...rest } = a;
  if (rest.state && rest.kind === 'field') delete rest.state;
  return rest;
};

/**
 * Compile pages of one origin into page records (shared with Test Drive).
 * @returns {Promise<{ pages: object[], coverage: object[], report: object }>}
 */
export async function compilePages({
  config, env, origin, paths, profile, probe = true, device = 'desktop', log = console.error,
}) {
  const browser = await launch();
  const report = {
    env, origin, pages: 0, failed: [], probes: 0, ok: 0, noEffect: 0, reloads: 0, source: null,
  };
  const coverage = [];
  const pages = [];
  try {
    const ctx = await newContext(browser, { origin, device, emulatePipeline: emulatesPipeline(config, env) });
    const list = paths ? { paths, source: 'paths' } : await listPages(ctx, origin, {
      scopes: config.scopes.pilot, exclude: config.compile.exclude, maxPages: config.compile.maxPages, indexPath: config.queryIndex.path,
    });
    report.source = list.source;
    const todo = list.paths.filter((p) => !isExcludedPath(p, config.compile.exclude));
    log(`[compile] ${env} ${origin}: ${todo.length} pages (${list.source})`);
    let next = 0;
    const worker = async () => {
      while (next < todo.length) {
        const p = todo[next]; next += 1;
        try {
          /* eslint-disable no-await-in-loop */
          let page = await openPage(ctx, `${origin}${p}`);
          const status = await page.evaluate(() => document.querySelector('main') ? 200 : 404);
          if (status !== 200) throw new Error('no <main>');
          const scan = await page.evaluate((prof) => window.__wtt.scan(prof), profile);
          const meta = await page.evaluate(() => ({ description: document.querySelector('meta[name=description]')?.content || '' }));
          if (probe && config.compile.probe) {
            const reopen = async (old) => {
              await old.close();
              const fresh = await openPage(ctx, `${origin}${p}`);
              await fresh.evaluate((prof) => window.__wtt.scan(prof), profile);
              return fresh;
            };
            const r = await probePage(page, scan, { profile, reopen });
            page = r.page;
            report.probes += r.stats.probed; report.ok += r.stats.ok; report.noEffect += r.stats.noEffect; report.reloads += r.stats.reloads;
          }
          const unknown = await unknownInteractive(page).catch(() => []);
          await page.close();
          pages.push({
            path: p,
            title: scan.title,
            ...(meta.description ? { description: meta.description } : {}),
            lang: scan.lang,
            units: scan.units,
            passages: scan.passages,
            affordances: scan.affordances.map(strip),
            forms: scan.forms,
          });
          const blocks = new Map();
          scan.affordances.forEach((a) => {
            const b = a.block || a.unit;
            const c = blocks.get(b) || {
              block: b, controls: 0, probedOk: 0, noEffect: 0, visitorOnly: 0, unknown: [],
            };
            c.controls += 1;
            if (a.probed === 'ok') c.probedOk += 1;
            if (a.probed === 'no-effect') c.noEffect += 1;
            if (a.visitorOnly) c.visitorOnly += 1;
            blocks.set(b, c);
          });
          unknown.forEach((u) => {
            const c = blocks.get(u.block) || {
              block: u.block, controls: 0, probedOk: 0, noEffect: 0, visitorOnly: 0, unknown: [],
            };
            c.unknown.push(`${u.selector} "${u.text}"`);
            blocks.set(u.block, c);
          });
          coverage.push({ path: p, blocks: [...blocks.values()], noEffect: scan.affordances.filter((a) => a.probed === 'no-effect').map((a) => `${a.id} "${a.name}"`) });
          report.pages += 1;
          log(`[compile]   ${p}: ${scan.affordances.length} controls, ${scan.passages.length} passages, ${scan.forms.length} forms`);
          /* eslint-enable no-await-in-loop */
        } catch (e) {
          report.failed.push({ path: p, error: e.message.slice(0, 200) });
          log(`[compile]   ${p}: FAILED ${e.message.slice(0, 120)}`);
        }
      }
    };
    await Promise.all(Array.from({ length: Math.min(config.compile.concurrency, todo.length || 1) }, worker));
  } finally {
    await browser.close();
  }
  pages.sort((a, b) => a.path.localeCompare(b.path));
  return { pages, coverage, report };
}

export function buildPack({
  config, env, origin, pages, intents = [], device = 'desktop',
}) {
  const allowed = [...new Set([
    ...(config.service.allowedOrigins || []),
    ...[config.site.liveOrigin, config.site.previewOrigin, config.site.localOrigin].filter(Boolean).map((o) => o.replace(/\/+$/, '')),
  ])];
  const pack = {
    schema: 'wtt-pack/2',
    generatedAt: new Date().toISOString(),
    env,
    origin,
    device,
    runtime: {
      allowedOrigins: allowed,
      rateLimitPerMinute: config.service.rateLimitPerMinute,
      maxBodyBytes: config.service.maxBodyBytes,
      maxInputChars: config.service.maxInputChars,
      timeoutMs: config.decision.timeoutMs,
      thresholds: config.thresholds,
      topK: config.topK,
    },
    pages,
    intents,
  };
  pack.packVersion = computePackVersion(pack);
  return pack;
}

function coverageMarkdown(coverage, report) {
  const lines = [`# Walk the Talk coverage (${report.env}, ${report.origin})`, '',
    `${report.pages} pages, ${report.probes} openers probed: ${report.ok} worked, ${report.noEffect} had no visible effect.`, '',
    'Fix "no effect" controls and "unknown" clickables in wtt/site-profile.json (see the skill\'s references/site-profile.md), then compile again.', ''];
  const byBlock = new Map();
  coverage.forEach((c) => c.blocks.forEach((b) => {
    const x = byBlock.get(b.block) || {
      block: b.block, controls: 0, probedOk: 0, noEffect: 0, visitorOnly: 0, unknown: new Set(), pages: 0,
    };
    x.controls += b.controls; x.probedOk += b.probedOk; x.noEffect += b.noEffect; x.visitorOnly += b.visitorOnly; x.pages += 1;
    b.unknown.forEach((u) => x.unknown.add(u));
    byBlock.set(b.block, x);
  }));
  lines.push('| Block | Pages | Controls | Openers that worked | No effect | Visitor-only | Unknown clickables |', '|---|---|---|---|---|---|---|');
  [...byBlock.values()].sort((a, b) => a.block.localeCompare(b.block)).forEach((b) => {
    lines.push(`| ${b.block} | ${b.pages} | ${b.controls} | ${b.probedOk} | ${b.noEffect} | ${b.visitorOnly} | ${[...b.unknown].slice(0, 4).join('<br>') || ''} |`);
  });
  const noEff = coverage.filter((c) => c.noEffect.length);
  if (noEff.length) {
    lines.push('', '## No visible effect', '');
    noEff.forEach((c) => lines.push(`- ${c.path}: ${c.noEffect.slice(0, 8).join(', ')}`));
  }
  if (report.failed.length) {
    lines.push('', '## Failed pages', '');
    report.failed.forEach((f) => lines.push(`- ${f.path}: ${f.error}`));
  }
  return `${lines.join('\n')}\n`;
}

export async function runCompile(argv = process.argv.slice(2)) {
  const a = args(argv);
  const config = await loadConfig();
  const env = a.env || config.pack.env;
  const origin = (a.origin || originFor(config, env)).replace(/\/+$/, '');
  const profile = await loadProfile();
  const bc = await writeBrowserConfig(config, profile);
  if (bc.changed) console.error(`[compile] wrote ${path.relative(PROJECT_DIR, bc.file)} (commit it)`);
  const device = a.device || config.compile.device;
  const { pages, coverage, report } = await compilePages({
    config, env, origin, paths: a.paths, profile, probe: a.probe, device,
  });
  let intents = [];
  const llm = config.compile.intents ? createLlm() : null;
  if (llm) intents = await compileIntents({ pages, llm, config, log: console.error });
  // --paths: merge into the current pack of this env instead of replacing it.
  const store = createStore(PROJECT_DIR, config, env);
  let allPages = pages;
  if (a.paths) {
    const cur = await store.getCurrent().catch(() => null);
    if (cur) {
      const fresh = new Set(pages.map((p) => p.path));
      // Pages that failed now (unpublished, 404) leave the pack.
      const gone = new Set(report.failed.map((f) => f.path));
      allPages = [...cur.pages.filter((p) => !fresh.has(p.path) && !gone.has(p.path)), ...pages].sort((x, y) => x.path.localeCompare(y.path));
      if (!llm) intents = (cur.intents || []).filter((it) => !fresh.has(it.page));
    }
  }
  const pack = buildPack({
    config, env, origin, pages: allPages, intents, device,
  });
  const v = validatePack(pack, { exclude: config.compile.exclude });
  const outDir = path.join(PROJECT_DIR, 'wtt/.out');
  await mkdir(outDir, { recursive: true });
  await writeFile(path.join(outDir, `coverage-${env}.md`), coverageMarkdown(coverage, report));
  await writeFile(path.join(outDir, `compile-report-${env}.json`), `${JSON.stringify({ ...report, validation: v, packVersion: pack.packVersion }, null, 2)}\n`);
  v.warnings.slice(0, 15).forEach((w) => console.error(`[compile] warning: ${w}`));
  if (!v.ok) {
    v.errors.slice(0, 30).forEach((e) => console.error(`[compile] ERROR: ${e}`));
    console.error('[compile] pack NOT written (fix the errors above; most come from the site profile)');
    process.exitCode = 1;
    return { pack, validation: v };
  }
  if (a.dryRun) {
    console.error(`[compile] dry run: ${pack.pages.length} pages, ${pack.packVersion.slice(0, 19)} (not stored)`);
    return { pack, validation: v };
  }
  const where = await store.put(pack);
  console.error(`[compile] ${env} pack ${pack.packVersion.slice(0, 19)}: ${pack.pages.length} pages -> ${where.current}`);
  console.error(`[compile] coverage: wtt/.out/coverage-${env}.md`);
  return { pack, validation: v };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  runCompile().catch((e) => { console.error(`[compile] ${e.stack || e.message}`); process.exit(1); });
}
