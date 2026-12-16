// Targets: what the pilot can take a visitor to or do for them, built from the pack.
// Pure ESM (runs on every host).
//
//   page      open a page
//   passage   a heading and the text after it (scroll + highlight)
//   control   a control worth acting on from anywhere (expandable, dialog, tab, option,
//             video, carousel, form, document link)
// The current page adds every control a visitor can see there (links and buttons included).

import { bm25Rank, tokenize } from './narrow.mjs';

const KIND_WORDS = {
  page: 'page',
  passage: 'section',
  link: 'link',
  anchor: 'jump link',
  button: 'button',
  toggle: 'expandable item',
  dialog: 'opens a panel',
  tab: 'tab',
  option: 'option to pick',
  menu: 'menu',
  field: 'form field',
  select: 'drop-down',
  radio: 'choice',
  checkbox: 'checkbox',
  slider: 'slider',
  scroller: 'carousel',
  video: 'video',
  submit: 'submit button',
  form: 'form',
};

const SITE_WIDE = new Set(['toggle', 'dialog', 'tab', 'option', 'video', 'scroller', 'slider']);
const clip = (s, n) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

function pageTargets(page) {
  const out = [];
  const h1 = page.passages.find((p) => p.level === 1);
  out.push({
    key: `${page.path}::page`,
    page: page.path,
    kind: 'page',
    label: (page.title || '').split(' | ').pop().trim() || h1?.heading || page.path,
    text: [page.description, h1?.heading, ...page.passages.slice(0, 8).map((p) => p.heading)].filter(Boolean).join('. '),
  });
  page.passages.forEach((p) => {
    out.push({
      key: `${page.path}::${p.id}`, page: page.path, kind: 'passage', id: p.id, unit: p.unit, label: p.heading, text: p.text,
    });
  });
  page.affordances.forEach((a) => {
    const docLink = a.kind === 'link' && a.file;
    if (!SITE_WIDE.has(a.kind) && !docLink) return;
    if (!a.visible && !a.via) return; // shown only after other steps (e.g. a quiz): not a target
    if (a.unit === 'header' || a.unit === 'footer') return;
    out.push({
      key: `${page.path}::${a.id}`, page: page.path, kind: docLink ? 'document' : a.kind, id: a.id, unit: a.unit, label: a.name, text: [a.context, a.reveals].filter(Boolean).join('. '),
    });
  });
  page.forms.forEach((f) => {
    const reachable = f.fields.some((id) => { const a = page.affordances.find((x) => x.id === id); return a && (a.visible || a.via); });
    if (!reachable) return;
    const names = f.fields.map((id) => page.affordances.find((a) => a.id === id)?.name).filter(Boolean);
    const submit = page.affordances.find((a) => a.id === f.submit);
    const heading = page.passages.find((x) => x.unit === f.unit)?.heading;
    out.push({
      key: `${page.path}::${f.id}`,
      page: page.path,
      kind: 'form',
      id: f.id,
      unit: f.unit,
      label: heading && heading !== f.name ? `${f.name}: ${heading}` : f.name,
      text: `Fields: ${names.map((n) => n.slice(0, 40)).join(', ')}${submit ? `. Send button: ${submit.name}` : ''}`,
    });
  });
  return out;
}

/** Index the pack once per pack version (targets, per-page lookups, site-wide docs deduped). */
export function indexPack(pack) {
  if (pack.__index) return pack.__index;
  const pages = new Map(pack.pages.map((p) => [p.path, p]));
  const all = pack.pages.flatMap(pageTargets);
  const seenDocs = new Set();
  const site = all.filter((t) => {
    if (t.kind !== 'document') return true;
    const a = pages.get(t.page).affordances.find((x) => x.id === t.id);
    if (seenDocs.has(a.href)) return false;
    seenDocs.add(a.href);
    return true;
  });
  const intents = new Map();
  (pack.intents || []).forEach((it) => {
    const k = `${it.page}::${it.target}`;
    intents.set(k, [...(intents.get(k) || []), it.text]);
  });
  site.forEach((t) => {
    t.intents = intents.get(t.key) || [];
    t.searchText = [t.label, t.text, ...t.intents].join(' ');
  });
  const shortTitle = (p) => {
    const t = (p.title || '').split(' | ').pop().trim();
    return t || p.passages.find((x) => x.level === 1)?.heading || p.path;
  };
  const titles = new Map(pack.pages.map((p) => [p.path, shortTitle(p)]));
  const index = { pages, site, titles };
  Object.defineProperty(pack, '__index', { value: index, enumerable: false });
  return index;
}

/** Controls on the current page that the visitor can reach (visible now, or one step away). */
function currentControls(page, visible) {
  const vis = visible?.size ? visible : null;
  const seenHref = new Set();
  return page.affordances.filter((a) => {
    if (a.groupedIn || a.kind === 'checkbox' || a.visitorOnly) return false;
    const reachable = vis ? (vis.has(a.id) || (a.via && vis.has(a.via))) : (a.visible || a.via);
    if (!reachable) return false;
    if (a.href) {
      if (seenHref.has(a.href)) return false;
      seenHref.add(a.href);
    }
    return true;
  }).map((a) => ({
    key: `${page.path}::${a.id}`,
    page: page.path,
    kind: a.file ? 'document' : a.kind,
    id: a.id,
    unit: a.unit,
    label: a.name,
    text: [a.context, a.reveals].filter(Boolean).join('. '),
    href: a.href,
    searchText: [a.name, a.context, a.reveals].filter(Boolean).join(' '),
  }));
}

/**
 * Candidates for one visitor request: the current page first (its passages, forms and visible
 * controls), then the best matches elsewhere on the site.
 */
export function candidatesFor(pack, { page: path, utterance, visible, topK = 40 }) {
  const idx = indexPack(pack);
  const page = idx.pages.get(path);
  const here = page ? [
    ...idx.site.filter((t) => t.page === path && t.kind !== 'page'),
    ...currentControls(page, visible),
  ] : [];
  const uniqHere = [];
  const keys = new Set();
  here.forEach((t) => { if (!keys.has(t.key)) { keys.add(t.key); uniqHere.push(t); } });
  const rankHere = uniqHere.length > 60
    ? bm25Rank(uniqHere.map((t) => ({ ...t, title: t.searchText, evidence: [], intents: [] })), utterance).slice(0, 60).map((x) => uniqHere.find((t) => t.key === x.entry.key))
    : uniqHere;
  const elsewhere = idx.site.filter((t) => t.page !== path);
  // Small sites: the model sees everything (choices are cheap). Larger: the best lexical matches.
  const ranked = elsewhere.length <= topK ? elsewhere : bm25Rank(elsewhere.map((t) => ({ ...t, title: t.searchText, evidence: [], intents: [] })), utterance)
    .slice(0, topK)
    .map((x) => elsewhere.find((t) => t.key === x.entry.key));
  // Every page stays reachable even when its words do not match ("take me home").
  const pagesToo = elsewhere.filter((t) => t.kind === 'page' && !ranked.includes(t));
  return [...rankHere, ...ranked, ...pagesToo].slice(0, 200);
}

/** One-line description of a candidate for the choice model. */
export function describe(t, { currentPath, titles }) {
  const where = t.page === currentPath ? 'On this page' : `On page "${titles.get(t.page) || t.page}"`;
  let s = t.kind === 'page'
    ? `Open the page "${t.label}"`
    : `${where}: ${KIND_WORDS[t.kind] || t.kind} "${t.label}"`;
  if (t.kind === 'link' && t.href && titles.has(t.href.split(/[?#]/)[0])) s += ` (goes to "${titles.get(t.href.split(/[?#]/)[0])}")`;
  if (t.text) s += `. ${t.text}`;
  if (t.intents?.length) s += `. Answers: ${t.intents.slice(0, 3).join('; ')}`;
  return clip(s.replace(/\s+/g, ' '), 320);
}

export function overlap(a, b) {
  const A = new Set(tokenize(a));
  return tokenize(b).filter((t) => A.has(t)).length;
}
