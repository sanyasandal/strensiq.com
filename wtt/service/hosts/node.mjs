#!/usr/bin/env node
// Plain Node host (local dev, demos, Test Drive panel): node wtt/service/hosts/node.mjs
// Env: WTT_DECISION_MODEL, TYPESAFE_API_KEY (jev) | JAM_* | WTT_BASELINE_*,
//      WTT_LLM_* (optional, text fields only), WTT_PACK_ENV (default config.pack.env),
//      PORT (default config.service.port)
// Keys live only here (server side); the browser never sees them.
// Extra routes on this host only (the Sidekick Test Drive panel):
//   GET  /wtt/test-drive/report[?path=/x]   latest report (personas that touch the page)
//   POST /wtt/test-drive/run                starts a run (allowed when testDrive.panelRuns)
//   GET  /wtt/test-drive/status

import http from 'node:http';
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { readFile, appendFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { loadConfig, PROJECT_DIR, WTT_DIR } from '../../shared/config.mjs';
import { validatePack } from '../../shared/validate.mjs';
import { createPilot } from '../core.mjs';
import { createHttpHandler } from '../http.mjs';
import { createDecisionClient, createSecondLook } from '../clients/decision-client.mjs';
import { createStore } from '../../compiler/store.mjs';
import { createLlm } from '../../compiler/llm.mjs';

const config = await loadConfig();
const env = process.env.WTT_PACK_ENV || config.pack.env;
const store = createStore(PROJECT_DIR, config, env);
const gapLog = path.resolve(PROJECT_DIR, config.gaps.log);
const client = await createDecisionClient(process.env, { model: config.decision.model, jevModel: config.decision.jev?.model });
const llm = config.pilot.fillText ? createLlm(process.env) : null;
const second = config.decision.secondLook?.enabled === false ? null : await createSecondLook(process.env);

let pack = null;
async function reloadPack() {
  try {
    const next = await store.getCurrent();
    if (!next || next.packVersion === pack?.packVersion) return;
    const v = validatePack(next, { exclude: config.compile.exclude });
    if (!v.ok) { console.error(`[wtt] pack rejected: ${v.errors.slice(0, 3).join('; ')}`); return; }
    pack = next;
    console.error(`[wtt] ${env} pack ${pack.packVersion.slice(0, 19)} loaded (${pack.pages.length} pages) from ${store.location}`);
  } catch (e) {
    if (!pack) console.error(`[wtt] no ${env} pack at ${store.location}: ${e.message}`);
  }
}
await reloadPack();
setInterval(reloadPack, 15000).unref();

await mkdir(path.dirname(gapLog), { recursive: true });
const pilot = createPilot({
  getPack: () => pack,
  client,
  llm,
  second,
  secondLook: config.decision.secondLook,
  logGap: (e) => { appendFile(gapLog, `${JSON.stringify(e)}\n`).catch(() => {}); },
  logMetric: (m) => { if (process.env.WTT_LOG_METRICS) console.error(JSON.stringify({ metric: m })); },
});

// --- Test Drive panel routes -------------------------------------------------------------
const tdDir = path.resolve(PROJECT_DIR, 'wtt/.out/test-drive');
let running = null;
const extraRoutes = {
  'GET /test-drive/report': async ({ url }) => {
    const file = path.join(tdDir, 'latest.json');
    if (!existsSync(file)) return { status: 404, body: { error: 'no_report', hint: 'run npm run test-drive in wtt/' } };
    const report = JSON.parse(await readFile(file, 'utf8'));
    const p = url.searchParams.get('path');
    if (p) {
      const touches = (s) => s.start === p || s.successPage === p || (s.runs || []).some((r) => (r.path || []).includes(p));
      report.personas = report.personas.filter(touches);
      report.filteredBy = p;
    }
    return { status: 200, body: report };
  },
  'GET /test-drive/status': async () => ({ status: 200, body: { running: Boolean(running), startedAt: running?.startedAt || null } }),
  'POST /test-drive/run': async () => {
    if (!config.testDrive.panelRuns) return { status: 403, body: { error: 'panel_runs_disabled', hint: 'set testDrive.panelRuns: true in wtt.config.json' } };
    if (running) return { status: 409, body: { error: 'already_running', startedAt: running.startedAt } };
    const child = spawn(process.execPath, ['--env-file-if-exists=.env', 'test-drive/run.mjs', '--compare', 'baseline'], { cwd: WTT_DIR, stdio: 'ignore' });
    running = { startedAt: new Date().toISOString() };
    child.on('exit', () => { running = null; });
    return { status: 202, body: { started: true, startedAt: running.startedAt } };
  },
};

const handle = createHttpHandler({
  pilot, getPack: () => pack, base: config.service.path, extraRoutes,
});

const server = http.createServer(async (req, res) => {
  try {
    const chunks = [];
    let size = 0;
    const limit = (pack?.runtime.maxBodyBytes || 32768) + 1;
    for await (const c of req) {
      size += c.length;
      if (size > limit) break;
      chunks.push(c);
    }
    const hasBody = !['GET', 'HEAD', 'OPTIONS'].includes(req.method);
    const request = new Request(`http://localhost${req.url}`, {
      method: req.method,
      headers: Object.entries(req.headers).filter(([, v]) => typeof v === 'string'),
      body: hasBody ? Buffer.concat(chunks) : undefined,
    });
    const response = await handle(request, { clientKey: req.socket.remoteAddress || 'anon' });
    res.writeHead(response.status, Object.fromEntries(response.headers));
    res.end(Buffer.from(await response.arrayBuffer()));
  } catch (e) {
    res.writeHead(500, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ action: 'none', error: 'internal' }));
  }
});
const port = Number(process.env.PORT || config.service.port);
server.listen(port, () => console.error(`[wtt] pilot service (${client.name}${second ? ' + second look' : ''}${llm ? ' + llm fill' : ''}) on http://localhost:${port}${config.service.path}/act`));
