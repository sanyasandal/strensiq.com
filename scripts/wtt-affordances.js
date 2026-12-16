/*
 * Walk the Talk affordance scanner: what a visitor can see and do on a decorated EDS page.
 *
 * One module, three users:
 *   - the compiler (Playwright, at build time) records every page's units, passages and
 *     affordances into the interaction pack;
 *   - the live pilot (wtt-pilot.js) re-scans the page it runs on to resolve targets;
 *   - Test Drive personas (Playwright) scan what is visible before each move.
 * It reads ARIA and DOM semantics (links, buttons, aria-expanded, tabs, forms, sliders,
 * hover menus), never per-site selectors. A site's own quirks come from the site profile
 * (wtt/site-profile.json, written when the skill runs on the repo): extra affordances,
 * visitor-only controls, things to ignore.
 *
 * Self-contained (no imports): Playwright injects it with the CSP bypassed.
 * Labels are the page's own accessible names, never generated text. Field VALUES are never
 * read: only whether a field is filled.
 */

const norm = (s) => String(s ?? '').replace(/[\s\u00a0\u200b]+/g, ' ').trim();

export const slug = (s) => norm(s).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-+|-+$/g, '')
  .slice(0, 48) || 'x';

/** "/a/b.html", "/a/b/", "/a/b/index" -> "/a/b"; "/" stays "/". */
export function normPath(path) {
  const p = String(path || '/').split(/[?#]/)[0].replace(/\.html$/, '').replace(/\/index$/, '/');
  return p.length > 1 ? p.replace(/\/+$/, '') : '/';
}

const TEXT_TYPES = new Set(['text', 'email', 'tel', 'number', 'search', 'url', 'date', '']);
const NEVER_TYPES = new Set(['hidden', 'password', 'file']);
const SUBMIT_WORDS = /\b(submit|send|request|sign ?up|register|subscribe|apply|order|buy|pay|book|confirm|checkout|join)\b/i;
const PAY_WORDS = /\b(pay|pay now|place (my )?order|purchase|complete (my )?(order|purchase))\b/i;
const CONSENT_WORDS = /\b(consent|agree|accept|terms|privacy|authori[sz]e|certify|18|older|age|opt[- ]?in|permission)\b/i;
const NEXT_WORDS = /\b(next|forward|more|right)\b|[›»→>]/i;
const PREV_WORDS = /\b(prev(ious)?|back|left)\b|[‹«←<]/i;

const CANDIDATES = [
  'a[href]', 'button', 'summary', '[role=button]', '[role=tab]', '[role=link]', '[role=menuitem]',
  '[role=switch]', '[role=checkbox]', '[role=radio]', '[role=slider]', '[role=option]', '[aria-expanded]',
  '[aria-haspopup]', 'input', 'select', 'textarea', 'video',
].join(',');

function visible(el) {
  if (!el?.isConnected) return false;
  const opts = { opacityProperty: true, visibilityProperty: true };
  if (el.checkVisibility && !el.checkVisibility(opts)) {
    return false;
  }
  const r = el.getBoundingClientRect();
  if (r.width >= 1 && r.height >= 1) return true;
  // An icon link whose own box is empty but whose icon (a child) is drawn: visible.
  return [...el.children].some((c) => {
    const cr = c.getBoundingClientRect();
    return cr.width >= 1 && cr.height >= 1 && (!c.checkVisibility || c.checkVisibility(opts));
  });
}

function inViewport(el) {
  const r = el.getBoundingClientRect();
  return r.bottom > 0 && r.top < window.innerHeight && r.right > 0 && r.left < window.innerWidth;
}

/** Accessible name: aria-labelledby, aria-label, <label>, value, text, img alt, title. */
export function nameOf(el) {
  if (!el) return '';
  const doc = el.ownerDocument;
  const by = el.getAttribute('aria-labelledby');
  if (by) {
    const t = norm(by.split(/\s+/).map((id) => doc.getElementById(id)?.textContent || '').join(' '));
    if (t) return t.slice(0, 160);
  }
  const aria = norm(el.getAttribute('aria-label'));
  if (aria) return aria.slice(0, 160);
  if (el.id) {
    const l = doc.querySelector(`label[for="${CSS.escape(el.id)}"]`);
    if (l && norm(l.textContent)) return norm(l.textContent).slice(0, 160);
  }
  if (el.matches('input, select, textarea')) {
    const wrap = el.closest('label');
    if (wrap && norm(wrap.textContent)) return norm(wrap.textContent).slice(0, 160);
    if (el.matches('input[type=submit], input[type=button]')) return norm(el.value);
    return norm(el.getAttribute('title') || el.getAttribute('placeholder') || el.name || '');
  }
  const text = norm(el.innerText || el.textContent);
  if (text) return text.slice(0, 160);
  const img = el.querySelector('img[alt]');
  if (img && norm(img.alt)) return norm(img.alt).slice(0, 160);
  return norm(el.getAttribute('title') || '').slice(0, 160);
}

const NOT_BLOCKS = new Set(['section-metadata', 'metadata']);
const topBlocks = (section) => [...section.querySelectorAll('.block')]
  .filter((b) => !b.parentElement.closest('.block') && !NOT_BLOCKS.has(b.dataset.blockName));

/** Section/block address, stable across scans: "s<section>[-b<block>]", header, footer or page. */
export function unitOf(el) {
  if (el.closest('header')) return 'header';
  if (el.closest('footer')) return 'footer';
  const main = el.ownerDocument.querySelector('main');
  const section = el.closest('main > div');
  if (!main || !section) return 'page';
  const s = [...main.children].filter((c) => c.tagName === 'DIV').indexOf(section);
  const block = el.closest('.block');
  if (!block || !section.contains(block)) return `s${s}`;
  const blocks = topBlocks(section);
  let top = block;
  while (top.parentElement.closest('.block') && section.contains(top.parentElement.closest('.block'))) {
    top = top.parentElement.closest('.block');
  }
  return `s${s}-b${blocks.indexOf(top)}`;
}

function blockName(el) {
  const b = el.closest('.block');
  return b?.dataset.blockName || (el.closest('header') ? 'header' : null);
}

/** The nearest heading before the element inside its section (context for the model). */
function contextOf(el) {
  const scope = el.closest('main > div, header, footer, dialog') || el.ownerDocument.body;
  const heads = [...scope.querySelectorAll('h1, h2, h3, h4, h5, h6')];
  let best = null;
  heads.forEach((h) => {
    // eslint-disable-next-line no-bitwise
    const before = h.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING;
    if (before || h.contains(el)) best = h;
  });
  return best ? norm(best.textContent).slice(0, 120) : '';
}

// A repeated item a control belongs to: a product card, a list item, a table row.
const ITEM = 'li, article, tr, [class*=card], [class*=product], [class*=item], [class*=tile]';
const ITEM_TITLE = 'h1, h2, h3, h4, h5, h6, [class*=title], [class*=name], strong, a[href]';

/** The title of the card or row a control sits in ("Blue mug" for its "Add to cart"). */
function itemOf(el) {
  const box = el.parentElement?.closest(ITEM);
  if (!box || box.closest('header, nav, footer') || box.matches('main > div, .block')) return '';
  const title = [...box.querySelectorAll(ITEM_TITLE)].find((t) => t !== el && !t.contains(el)
    && !el.contains(t) && norm(t.textContent));
  return title ? norm(title.textContent).slice(0, 120) : '';
}

/** el.matches() that tolerates a bad selector from a site profile. */
// A select's first option often only asks ("Select one", "Choose...", "-- Please select --").
const PLACEHOLDER = /^[\s\-–—]*(select|choose|pick|please select|please choose)\b|^[\s\-–—]*$/i;
/**
 * The options of a <select> a visitor can really pick: no placeholder, nothing disabled.
 * @param {HTMLSelectElement} sel
 * @returns {HTMLOptionElement[]}
 */
export const realOptions = (sel) => {
  let asking = true; // placeholders come before the first real option ("", "Select one", ...)
  return [...sel.options].filter((o) => {
    if (o.disabled || o.value === '') return false;
    if (asking && PLACEHOLDER.test(o.textContent)) return false;
    asking = false;
    return true;
  });
};

export function safeMatches(el, selector) {
  try { return el.matches(selector); } catch (e) { return false; }
}

function matchesAny(el, selectors) {
  return (selectors || []).some((s) => {
    try { return el.matches(s) || Boolean(el.closest(s)); } catch (e) { return false; }
  });
}

function labelFrom(el, how) {
  if (!how || how === 'name') return nameOf(el);
  if (how === 'text') return norm(el.innerText || el.textContent).slice(0, 160);
  if (how.startsWith('attr:')) return norm(el.getAttribute(how.slice(5)));
  if (how.startsWith('css:')) {
    const t = el.querySelector(how.slice(4)) || el.closest('.block')?.querySelector(how.slice(4));
    return t ? norm(t.textContent).slice(0, 160) : nameOf(el);
  }
  return nameOf(el);
}

function linkInfo(el) {
  const raw = el.getAttribute('href') || '';
  if (!raw || raw === '#' || /^javascript:/i.test(raw)) return { kind: 'button' };
  let url;
  try { url = new URL(raw, window.location.href); } catch (e) { return { kind: 'button' }; }
  if (/^(mailto|tel|sms):/i.test(url.protocol)) {
    return {
      kind: 'link', href: url.href, external: true, contact: true,
    };
  }
  const file = /\.(pdf|docx?|xlsx?|pptx?|zip)$/i.test(url.pathname);
  if (url.origin !== window.location.origin) {
    return {
      kind: 'link', href: url.href, external: true, file,
    };
  }
  if (normPath(url.pathname) === normPath(window.location.pathname) && url.hash) {
    return { kind: 'anchor', href: url.hash };
  }
  return {
    kind: 'link', href: `${normPath(url.pathname)}${url.search}${url.hash}`, external: false, file,
  };
}

function classify(el, profile) {
  const extra = (profile.affordances || []).find((a) => safeMatches(el, a.selector));
  if (extra) return { kind: extra.kind, extra };
  const tag = el.tagName;
  const role = el.getAttribute('role');
  const type = (el.getAttribute('type') || '').toLowerCase();
  if (tag === 'INPUT') {
    if (NEVER_TYPES.has(type)) return null;
    if (type === 'range') return { kind: 'slider' };
    if (type === 'checkbox') return { kind: 'checkbox' };
    if (type === 'radio') return { kind: 'radio' };
    if (type === 'submit' || type === 'image') return { kind: 'submit' };
    if (type === 'button' || type === 'reset') return type === 'reset' ? null : { kind: 'button' };
    return TEXT_TYPES.has(type) ? { kind: 'field' } : null;
  }
  if (tag === 'TEXTAREA') return { kind: 'field' };
  if (tag === 'SELECT') return { kind: 'select' };
  if (tag === 'VIDEO') return { kind: 'video' };
  if (tag === 'SUMMARY') return { kind: 'toggle' };
  if (role === 'slider') return { kind: 'slider' };
  if (role === 'tab') return { kind: 'tab' };
  if (role === 'checkbox' || role === 'switch') return { kind: 'checkbox' };
  if (role === 'radio' || role === 'option') return { kind: 'option' };
  if (tag === 'BUTTON' && type === 'submit' && el.form) return { kind: 'submit' };
  if (el.hasAttribute('aria-expanded')) return { kind: 'toggle' };
  if (/^(dialog|true|menu)$/.test(el.getAttribute('aria-haspopup') || '')) return { kind: 'dialog' };
  if (el.hasAttribute('aria-pressed')) return { kind: 'option' };
  if (tag === 'A' && role !== 'button') return linkInfo(el);
  if (tag === 'BUTTON' || role === 'button' || role === 'menuitem' || role === 'link' || tag === 'A') {
    const form = el.closest('form, [role=form]');
    if (form && SUBMIT_WORDS.test(nameOf(el)) && !el.hasAttribute('aria-pressed')) return { kind: 'submit' };
    return { kind: 'button' };
  }
  return null;
}

const ACTIONS = {
  link: ['navigate'],
  anchor: ['scroll'],
  button: ['click'],
  toggle: ['expand', 'collapse'],
  dialog: ['expand', 'collapse'],
  tab: ['select'],
  option: ['choose'],
  menu: ['hover'],
  field: ['fill'],
  select: ['choose'],
  radio: ['choose'],
  checkbox: ['check', 'uncheck'],
  slider: ['set', 'drag'],
  scroller: ['drag'],
  video: ['play', 'pause'],
  submit: ['click'],
};

/** Hover menus: a list item whose nested list is hidden until hovered (desktop navs). */
function hoverMenus(root, profile) {
  const fromProfile = (profile.hover || []).flatMap((h) => {
    try { return [...root.querySelectorAll(h.selector)]; } catch (e) { return []; }
  });
  const generic = [...root.querySelectorAll('header li, nav li')].filter((li) => {
    const sub = li.querySelector(':scope > ul, :scope > div > ul, :scope > [role=menu]');
    return sub && visible(li) && !visible(sub);
  });
  return [...new Set([...fromProfile, ...generic])];
}

/** Horizontal scrollers (carousels, card rails) that a visitor drags or swipes. */
function scrollers(main) {
  return [...main.querySelectorAll('.block *')].filter((el) => {
    if (el.scrollWidth <= el.clientWidth + 8 || el.clientWidth < 120) return false;
    const ox = getComputedStyle(el).overflowX;
    return ox === 'auto' || ox === 'scroll';
  });
}

let elements = new Map(); // id -> element, from the last scan in this document
let lastScan = null;

/**
 * Scan the page.
 * @param {object} profile site profile (affordances, visitorOnly, ignore, hover)
 * @returns {{ path, title, units, passages, affordances, forms }} plain JSON
 */
export function scan(profile = {}, { doc = document } = {}) {
  const main = doc.querySelector('main');
  const roots = [doc.querySelector('header'), main, doc.querySelector('footer'),
    ...doc.querySelectorAll('body > dialog[open], body > [role=dialog]')].filter(Boolean);
  const ignore = ['.wtt-pilot', '.wtt-cursor', ...(profile.ignore || [])];
  const ids = new Map();
  const nextId = (unit, kind, name) => {
    const base = `${unit}|${kind}|${slug(name)}`;
    const n = (ids.get(base) || 0) + 1;
    ids.set(base, n);
    return n === 1 ? base : `${base}|${n}`;
  };
  elements = new Map();
  const byEl = new Map();
  const affordances = [];

  const add = (el, info) => {
    if (byEl.has(el)) return byEl.get(el);
    const name = info.name ?? (info.extra?.label ? labelFrom(el, info.extra.label) : nameOf(el));
    if (!name && !['field', 'select', 'scroller', 'video', 'slider'].includes(info.kind)) return null;
    const unit = unitOf(el);
    const a = {
      id: nextId(unit, info.kind, name || info.kind),
      unit,
      block: blockName(el),
      kind: info.kind,
      name: name || '',
      actions: ACTIONS[info.kind] || ['click'],
      visible: visible(el) || (['checkbox', 'radio'].includes(info.kind) && visible(el.closest('label') || el.parentElement)),
      inView: false,
      context: contextOf(el),
    };
    a.inView = a.visible && inViewport(el);
    if (['button', 'submit', 'option', 'link'].includes(a.kind)) {
      const item = itemOf(el);
      if (item && item !== a.name) a.item = item;
    }
    if (info.href) a.href = info.href;
    if (info.external) a.external = true;
    if (info.file) a.file = true;
    if (info.contact) a.contact = true;
    if (a.kind === 'toggle' || a.kind === 'dialog') {
      a.state = { expanded: el.tagName === 'SUMMARY' ? Boolean(el.parentElement.open) : el.getAttribute('aria-expanded') === 'true' };
    }
    if (a.kind === 'tab' || a.kind === 'option') {
      a.state = { selected: el.getAttribute('aria-selected') === 'true' || el.getAttribute('aria-pressed') === 'true' || el.classList.contains('selected') };
    }
    if (a.kind === 'checkbox') a.state = { checked: el.checked ?? el.getAttribute('aria-checked') === 'true' };
    if (el.getAttribute('aria-disabled') === 'true') a.state = { ...(a.state || {}), disabled: true };
    if (a.kind === 'field') {
      a.field = {
        type: (el.getAttribute('type') || (el.tagName === 'TEXTAREA' ? 'textarea' : 'text')).toLowerCase(),
        name: el.getAttribute('name') || '',
        autocomplete: el.getAttribute('autocomplete') || '',
        required: el.required || el.getAttribute('aria-required') === 'true',
        pattern: el.getAttribute('pattern') || '',
        maxLength: el.maxLength > 0 ? el.maxLength : null,
      };
      a.state = { filled: Boolean(el.value) };
    }
    if (a.kind === 'select') {
      const real = realOptions(el);
      a.options = real.map((o) => norm(o.textContent));
      a.state = { filled: real.includes(el.selectedOptions[0]) };
    }
    if (a.kind === 'slider') {
      a.range = { min: Number(el.min || el.getAttribute('aria-valuemin') || 0), max: Number(el.max || el.getAttribute('aria-valuemax') || 100) };
    }
    const form = el.closest('form, [role=form]');
    if (form) a.formEl = form;
    const declared = matchesAny(el, profile.visitorOnly);
    const consent = a.kind === 'checkbox' && CONSENT_WORDS.test(a.name);
    const pays = a.kind === 'button' && PAY_WORDS.test(a.name);
    if (a.kind === 'submit' || declared || consent || pays || el.getAttribute('autocomplete')?.startsWith('cc-')) a.visitorOnly = true;
    if (a.external && !a.file) a.confirm = true;
    if (info.extra?.effect) a.effect = info.extra.effect;
    affordances.push(a);
    elements.set(a.id, el);
    byEl.set(el, a);
    return a;
  };

  roots.forEach((root) => {
    root.querySelectorAll(CANDIDATES).forEach((el) => {
      if (matchesAny(el, ignore) || el.disabled || el.closest('[inert]')) return;
      const info = classify(el, profile);
      if (!info) return;
      // A control nested inside another control (an icon span inside a button) is the same control.
      const outer = el.parentElement?.closest(CANDIDATES);
      if (outer && byEl.has(outer) && !['field', 'select', 'checkbox', 'radio'].includes(info.kind)) return;
      add(el, info);
    });
    (profile.affordances || []).forEach((x) => {
      let found = [];
      try {
        found = [...root.querySelectorAll(x.selector)];
      } catch (e) { /* a bad selector shows up in the coverage report */ }
      found.forEach((el) => { if (!matchesAny(el, ignore)) add(el, { kind: x.kind, extra: x }); });
    });
    hoverMenus(root, profile).forEach((li) => {
      const label = li.querySelector(':scope > a, :scope > button, :scope > span, :scope > p');
      const name = nameOf(label || li).split(' ').slice(0, 8).join(' ');
      add(li, { kind: 'menu', name });
    });
  });
  if (main) scrollers(main).forEach((el) => add(el, { kind: 'scroller', name: contextOf(el) || blockName(el) || 'carousel' }));

  // Radio groups become one "choose one of" affordance per group.
  const groups = new Map();
  affordances.filter((a) => a.kind === 'radio').forEach((a) => {
    const el = elements.get(a.id);
    const key = `${el.form ? 'f' : 'd'}:${el.name || a.id}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(a);
  });
  groups.forEach((list) => {
    const first = elements.get(list[0].id);
    const fieldset = first.closest('fieldset');
    const legend = fieldset?.querySelector('legend');
    const groupName = norm(legend?.textContent || first.closest('[role=radiogroup]')?.getAttribute('aria-label') || first.name);
    const g = add(first.closest('fieldset, [role=radiogroup]') || first, { kind: 'radio', name: groupName });
    if (g) {
      g.options = list.map((r) => r.name);
      g.optionIds = list.map((r) => r.id);
      g.formEl = first.closest('form, [role=form]');
    }
    list.forEach((r) => { r.groupedIn = g?.id; });
  });

  // Hidden controls: how a visitor gets to them (hover the menu, open the toggle, pick the tab).
  const viaFor = (el) => {
    let node = el.parentElement;
    while (node && node !== doc.body) {
      if (node.tagName === 'DETAILS' && !node.open) return byEl.get(node.querySelector(':scope > summary'))?.id;
      if (node.id) {
        const ctl = doc.querySelector(`[aria-controls~="${CSS.escape(node.id)}"]`);
        if (ctl && byEl.has(ctl)) return byEl.get(ctl).id;
      }
      if (node.getAttribute('role') === 'tabpanel' && node.getAttribute('aria-labelledby')) {
        const tab = doc.getElementById(node.getAttribute('aria-labelledby'));
        if (tab && byEl.has(tab)) return byEl.get(tab).id;
      }
      const a = byEl.get(node);
      if (a && a.kind === 'menu') return a.id;
      node = node.parentElement;
    }
    return null;
  };
  // A collapsed mobile menu usually has one "Menu" toggle and no aria-controls: hidden header
  // controls are reached through it when nothing more specific applies.
  const menuToggle = affordances.find((a) => a.unit === 'header' && a.kind === 'toggle' && a.visible
    && !a.state?.expanded && /\b(menu|navigation|nav)\b/i.test(a.name));
  affordances.forEach((a) => {
    if (!a.visible) {
      const via = viaFor(elements.get(a.id)) || (a.unit === 'header' && menuToggle ? menuToggle.id : null);
      if (via && via !== a.id) a.via = via;
    }
  });

  // Forms: their fields (by id) and their submit control.
  const forms = [];
  const formIds = new Map();
  affordances.forEach((a) => {
    if (!a.formEl) return;
    if (!formIds.has(a.formEl)) {
      const f = a.formEl;
      const unit = unitOf(f);
      const name = norm(f.getAttribute('aria-label')) || contextOf(f) || 'form';
      const form = {
        id: nextId(unit, 'form', name), unit, block: blockName(f), name, fields: [], submit: null,
      };
      forms.push(form);
      formIds.set(f, form);
      elements.set(form.id, f);
    }
    const form = formIds.get(a.formEl);
    if (a.kind === 'submit') form.submit = a.id;
    else if (!a.groupedIn && ['field', 'select', 'checkbox', 'radio', 'option', 'slider'].includes(a.kind)) form.fields.push(a.id);
    a.form = form.id;
  });
  affordances.forEach((a) => { delete a.formEl; });

  // Passages: each heading in main with the text that follows it (what "show me X" points at).
  const passages = [];
  if (main) {
    const pids = new Map();
    main.querySelectorAll('h1, h2, h3, h4, h5, h6').forEach((h) => {
      const heading = norm(h.textContent);
      if (!heading || matchesAny(h, ignore)) return;
      const unit = unitOf(h);
      let text = '';
      let n = h.nextElementSibling;
      while (n && !/^H[1-6]$/.test(n.tagName) && text.length < 500) {
        text += ` ${norm(n.textContent)}`;
        n = n.nextElementSibling;
      }
      if (!text.trim()) text = norm(h.closest('.block, main > div')?.textContent || '').replace(heading, '');
      const base = `${unit}~${slug(heading)}`;
      const k = (pids.get(base) || 0) + 1;
      pids.set(base, k);
      const p = {
        id: k === 1 ? base : `${base}~${k}`, unit, block: blockName(h), level: Number(h.tagName[1]), heading, text: norm(text).slice(0, 500), visible: visible(h),
      };
      if (!p.visible) {
        const via = viaFor(h);
        if (via) p.via = via;
      }
      passages.push(p);
      elements.set(p.id, h);
    });
  }

  // Units: each section and top-level block with its text, for "where is X" answers.
  const units = [];
  if (main) {
    [...main.children].filter((c) => c.tagName === 'DIV').forEach((section, s) => {
      const blocks = topBlocks(section);
      const sid = `s${s}`;
      units.push({
        id: sid,
        block: null,
        text: norm(section.textContent).slice(0, 600),
        anchor: section.id || section.dataset.id || null,
      });
      elements.set(sid, section);
      blocks.forEach((b, i) => {
        const bid = `${sid}-b${i}`;
        units.push({
          id: bid, block: b.dataset.blockName || null, text: norm(b.textContent).slice(0, 600),
        });
        elements.set(bid, b);
      });
    });
  }

  lastScan = {
    path: normPath(window.location.pathname),
    title: norm(doc.title),
    lang: doc.documentElement.lang || '',
    units,
    passages,
    affordances,
    forms,
  };
  return lastScan;
}

/** The element for an id from the latest scan (re-scans when the id is unknown). */
export function resolve(id, profile = {}) {
  if (!elements.has(id) || !elements.get(id).isConnected) scan(profile);
  if (elements.has(id)) return elements.get(id);
  // Fallback: same kind and name anywhere on the page (blocks may have moved).
  const [, kind, name] = String(id).split('|');
  const hit = lastScan?.affordances.find((a) => a.kind === kind && slug(a.name) === name);
  return hit ? elements.get(hit.id) : null;
}

export function lastScanResult() {
  return lastScan;
}

/** Visible text of the page (for the compile-time probe: what did an action reveal?). */
export function visibleText(doc = document) {
  const out = [];
  const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
  let node = walker.nextNode();
  while (node) {
    const t = norm(node.textContent);
    if (t && node.parentElement && visible(node.parentElement) && !node.parentElement.closest('.wtt-pilot')) out.push(t);
    node = walker.nextNode();
  }
  return out;
}

export const words = { NEXT_WORDS, PREV_WORDS };
