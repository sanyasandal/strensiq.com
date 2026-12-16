// Load wtt.config.json (the only place site-specific values live) + defaults.
// Node-only. Secrets never live in config: they come from environment variables.

import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const WTT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// WTT_PROJECT_DIR lets a non-repo runtime (e.g. the App Builder compile action) point
// at a temp dir that holds wtt.config.json.
export const PROJECT_DIR = process.env.WTT_PROJECT_DIR || path.resolve(WTT_DIR, '..');

export const DEFAULTS = {
  // Which pages the pilot knows (path prefixes) and which it never compiles.
  scopes: { pilot: ['/'] },
  queryIndex: { path: '/query-index.json' },
  compile: {
    exclude: ['/wtt/**', '/nav', '/footer', '/fragments/**', '/drafts/**'],
    maxPages: 200,
    device: 'desktop',
    probe: true, // perform each opener at compile time to record what it reveals
    concurrency: 3,
    intents: false, // LLM visitor intents per target (needs WTT_LLM_*), always with a verbatim quote
    llm: { batchSize: 10, maxChars: 2500, concurrency: 3 },
  },
  pack: { store: 'file', dir: 'wtt/.out/packs', env: 'live' },
  service: {
    host: 'node', port: 8787, path: '/wtt', allowedOrigins: [], maxInputChars: 300, maxBodyBytes: 32768, rateLimitPerMinute: 60,
  },
  decision: {
    model: 'jev',
    timeoutMs: 4000,
    jev: { model: 'jev-1.14.0' },
    // When the choice model can't decide ("none", or torn between options) or fails, an LLM
    // (WTT_SECOND_* or WTT_LLM_*) chooses among a wider list of the same options. It acts only
    // at `act` or above, else offers its top options. Off when no LLM endpoint is set.
    secondLook: {
      enabled: true, act: 0.8, topK: 120, timeoutMs: 8000,
    },
  },
  // act: do it; choose: offer the top 2-3 to pick from; fill: the message carries form details.
  thresholds: { act: 0.55, choose: 0.15, fill: 0.6 },
  topK: 40,
  pilot: {
    fillText: true, onDevice: true, lang: '', position: 'right', labels: {}, captions: {},
    // Hands-free (opt-in per visitor): the mic stays on in the tab; acts only after a wake phrase.
    // handsFreeIdleMinutes: 0 = on until the visitor turns it off.
    handsFree: true, wakeWords: ['hey site'], handsFreeIdleMinutes: 0,
    theme: 'light', // light | dark | auto (follows the visitor's system setting)
    // What the pilot may do when the visitor asks for it by name ("submit", "accept the terms",
    // "add the mug to cart"). It never does these on its own initiative. `confirm`: words in a
    // control's name that need a "yes" first. Passwords, files and card numbers stay theirs.
    actions: {
      submit: true,
      consent: true,
      // the site's own shop or account domains (e.g. a Shopify cart): no "another website?" prompt
      trustedOrigins: [],
      confirm: ['pay', 'pay now', 'place order', 'place my order', 'purchase', 'buy now', 'complete order', 'complete purchase', 'delete', 'remove account'],
    },
  },
  testDrive: {
    personas: 'wtt/personas.json',
    runs: 10,
    maxSteps: 12,
    concurrency: 3,
    seed: 7,
    a11y: true,
    panelRuns: false,
    dropAlert: 0.2,
  },
  limits: {
    choiceMaxOptions: 255,
    maxQuestionTokens: 32000,
  },
  gaps: { log: 'wtt/.out/gaps.jsonl' },
};

function merge(base, over) {
  if (Array.isArray(over) || typeof over !== 'object' || over === null) return over === undefined ? base : over;
  const out = { ...base };
  Object.keys(over).forEach((k) => { out[k] = merge(base?.[k], over[k]); });
  return out;
}

export async function loadConfig(file = path.join(PROJECT_DIR, 'wtt.config.json')) {
  const raw = JSON.parse(await readFile(file, 'utf8'));
  const cfg = merge(DEFAULTS, raw);
  // site.localOrigin: `aem up` serving a local content/ folder (a site not published yet, a
  // migration in progress). Packs compiled from it are env "local"; never a production pack.
  const s = cfg.site || {};
  if (!s.org || !s.site) throw new Error('wtt.config.json: site.org and site.site are required');
  if (!s.liveOrigin && !s.previewOrigin && !s.localOrigin) {
    throw new Error('wtt.config.json: set site.liveOrigin / site.previewOrigin (or site.localOrigin for a local-only site)');
  }
  s.ref = s.ref || 'main';
  cfg.site = s;
  return cfg;
}

/** The origin for a pack environment: live | preview | local. */
export function originFor(cfg, env) {
  const o = { live: cfg.site.liveOrigin, preview: cfg.site.previewOrigin, local: cfg.site.localOrigin }[env];
  if (!o) throw new Error(`no origin for env "${env}" (site.${env}Origin in wtt.config.json)`);
  return o.replace(/\/+$/, '');
}

/** Local `aem up` serving content/ as stored: complete each document like the pipeline does. */
export function emulatesPipeline(cfg, env) {
  return env === 'local' && cfg.site.emulatePipeline !== false;
}
