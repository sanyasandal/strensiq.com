// Cross-reference and safety validation for an interaction pack.
// Node-only (uses node:crypto). Returns { ok, errors, warnings } and never throws on bad input.

import { createHash } from 'node:crypto';
import { parsePack } from './pack-schema.mjs';
import { isVerbatimQuote } from './text.mjs';

export function canonicalJson(value) {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.keys(value).sort().filter((k) => value[k] !== undefined)
      .map((k) => `${JSON.stringify(k)}:${canonicalJson(value[k])}`).join(',')}}`;
  }
  return JSON.stringify(value);
}

/** sha256 over the pack content (not packVersion / generatedAt): unchanged pages, same version. */
export function computePackVersion(pack) {
  const { packVersion, generatedAt, ...content } = pack;
  return `sha256:${createHash('sha256').update(canonicalJson(content)).digest('hex')}`;
}

function globToRegExp(glob) {
  const esc = glob.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*\*/g, '\u0000').replace(/\*/g, '[^/]*').replace(/\u0000/g, '.*');
  return new RegExp(`^${esc}$`);
}

export function isExcludedPath(path, excludeGlobs = []) {
  const globs = ['/drafts/**', '/drafts', ...excludeGlobs];
  return globs.some((g) => globToRegExp(g).test(path));
}

const SUBMIT_LIKE = /\b(submit|send|request|sign ?up|register|subscribe|apply|order|buy|pay|book|confirm|checkout)\b/i;

/**
 * @param {object} json pack
 * @param {object} [opts]
 * @param {string[]} [opts.exclude] extra exclude globs (config.compile.exclude)
 */
export function validatePack(json, { exclude = [] } = {}) {
  const errors = [];
  const warnings = [];
  const parsed = parsePack(json);
  if (!parsed.success) {
    parsed.error.issues.slice(0, 50).forEach((i) => errors.push(`schema: ${i.path.join('.')}: ${i.message}`));
    return { ok: false, errors, warnings };
  }
  const pack = parsed.data;
  const expected = computePackVersion(json);
  if (json.packVersion !== expected) errors.push(`packVersion mismatch: has ${json.packVersion}, content hashes to ${expected}`);

  const paths = new Set();
  pack.pages.forEach((p) => {
    if (paths.has(p.path)) errors.push(`duplicate page ${p.path}`);
    paths.add(p.path);
    if (isExcludedPath(p.path, exclude)) errors.push(`excluded path in pack: ${p.path}`);
    const ids = new Set();
    const dup = (id, where) => { if (ids.has(id)) errors.push(`${p.path}: duplicate id ${id} (${where})`); ids.add(id); };
    p.affordances.forEach((a) => dup(a.id, 'affordance'));
    p.passages.forEach((x) => dup(x.id, 'passage'));
    p.forms.forEach((f) => dup(f.id, 'form'));
    const affs = new Map(p.affordances.map((a) => [a.id, a]));
    p.affordances.forEach((a) => {
      const where = `${p.path} ${a.id}`;
      if (a.via && !affs.has(a.via)) errors.push(`${where}: via ${a.via} is not an affordance of this page`);
      if (a.kind === 'submit' && !a.visitorOnly) errors.push(`${where}: a submit control must be visitorOnly`);
      if (a.kind === 'checkbox' && /\b(consent|agree|terms|privacy|18|older)\b/i.test(a.name) && !a.visitorOnly) {
        errors.push(`${where}: a consent/age/terms checkbox must be visitorOnly`);
      }
      if (a.external && !a.file && !a.contact && !a.confirm) errors.push(`${where}: an off-site link must need confirmation`);
      if (a.kind === 'button' && a.form && SUBMIT_LIKE.test(a.name) && !a.visitorOnly) {
        warnings.push(`${where}: "${a.name}" inside a form looks like a submit; mark it visitorOnly in the site profile if it sends the form`);
      }
      if (a.probed === 'no-effect') warnings.push(`${where}: the probe saw no effect for ${a.kind} "${a.name}" (fix the site profile or ignore it)`);
    });
    p.passages.forEach((x) => { if (x.via && !affs.has(x.via)) errors.push(`${p.path} ${x.id}: via ${x.via} is not an affordance`); });
    p.forms.forEach((f) => {
      f.fields.forEach((id) => { if (!affs.has(id)) errors.push(`${p.path} form ${f.id}: unknown field ${id}`); });
      if (f.submit && !affs.get(f.submit)?.visitorOnly) errors.push(`${p.path} form ${f.id}: submit must be visitorOnly`);
      if (!f.submit) warnings.push(`${p.path} form ${f.id}: no submit control found (is it a div? declare it in the site profile)`);
    });
  });

  pack.intents.forEach((it, i) => {
    const page = pack.pages.find((p) => p.path === it.page);
    if (!page) { errors.push(`intents[${i}]: unknown page ${it.page}`); return; }
    const t = page.passages.find((x) => x.id === it.target) || page.affordances.find((a) => a.id === it.target);
    if (!t) { errors.push(`intents[${i}]: unknown target ${it.target}`); return; }
    const src = `${t.heading || t.name || ''}\n${t.text || ''}\n${t.reveals || ''}\n${t.context || ''}`;
    if (!isVerbatimQuote(it.quote, src)) errors.push(`intents[${i}]: quote is not verbatim in ${it.target}`);
  });
  if (!pack.pages.length) errors.push('pack has no pages');
  return { ok: errors.length === 0, errors, warnings };
}
