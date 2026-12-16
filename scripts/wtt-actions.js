/*
 * Walk the Talk action executor: performs a plan of steps on the live page, visibly.
 *
 * Steps (plain JSON from the decision service, the local grammar or a Test Drive persona):
 *   { do: 'navigate', href }              { do: 'scroll', target | to: up|down|top|bottom }
 *   { do: 'click' | 'expand' | 'collapse' | 'hover' | 'select' | 'play' | 'pause' | 'focus',
 *     target }
 *   { do: 'highlight', target }           { do: 'fill', target, value }
 *   { do: 'choose', target, option }      { do: 'check' | 'uncheck', target }
 *   { do: 'set', target, value }          { do: 'drag', target, direction: next|prev }
 *   { do: 'back' }                        { do: 'close' }       { do: 'wait', ms }
 * `target` is an affordance, passage or unit id from wtt-affordances.js.
 *
 * Guarantees, whatever the plan says:
 *   - a visitor-only control (submit, consent, age, terms, add to cart in a form) is pressed or
 *     ticked only when the visitor asked for it by name (step.asked, set by the local grammar)
 *     and the site allows it (pilot.actions.submit / .consent); otherwise the step becomes
 *     "your turn" (focus + caption). Paying, ordering or deleting (pilot.actions.confirm) asks
 *     "yes?" first. Passwords, files and card numbers are always the visitor's own;
 *   - a submit with required fields still empty stops at the first one ("your turn");
 *   - off-site links need the visitor's confirmation;
 *   - the visitor stays in control: Esc, the Stop button, or any scroll/tap/key of their own
 *     stops the plan at once;
 *   - prefers-reduced-motion: no animation, no cursor glide, instant jumps.
 * Nothing here writes HTML: only textContent, attributes and CSS custom highlights.
 */
import {
  resolve, scan, nameOf, normPath, words, safeMatches, realOptions,
} from './wtt-affordances.js';

const closestSafe = (el, sel) => {
  try { return Boolean(el.closest(sel)); } catch (e) { return false; }
};

const PLAN_KEY = 'wtt-plan';
const sleep = (ms, signal) => new Promise((res, rej) => {
  if (signal?.aborted) { rej(new DOMException('stopped', 'AbortError')); return; }
  const t = setTimeout(res, ms);
  signal?.addEventListener('abort', () => { clearTimeout(t); rej(new DOMException('stopped', 'AbortError')); }, { once: true });
});

function setNativeValue(el, value) {
  const protos = { TEXTAREA: HTMLTextAreaElement.prototype, SELECT: HTMLSelectElement.prototype };
  const proto = protos[el.tagName] || HTMLInputElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
  // eslint-disable-next-line no-param-reassign
  if (setter) setter.call(el, value); else el.value = value;
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
}

function mouse(el, type, x, y) {
  const opts = {
    bubbles: true, cancelable: true, clientX: x, clientY: y, view: window,
  };
  const Ctor = type.startsWith('pointer') && window.PointerEvent ? PointerEvent : MouseEvent;
  el.dispatchEvent(new Ctor(type, type.startsWith('pointer') ? {
    ...opts, pointerId: 1, pointerType: 'mouse', isPrimary: true,
  } : opts));
}

function center(el) {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + Math.min(r.height / 2, 40) };
}

/** Height of fixed/sticky bars covering the top (and bottom) of the viewport. */
function coveredEdges(profile) {
  const mobile = window.matchMedia('(max-width: 899px)').matches;
  const off = profile.scrollOffset;
  let top = typeof off === 'number' ? off : off?.[mobile ? 'mobile' : 'desktop'];
  let bottom = 0;
  if (top === undefined || top === 'auto') {
    top = 0;
    const xs = [window.innerWidth / 2, 24, window.innerWidth - 24];
    xs.forEach((x) => {
      let el = document.elementFromPoint(x, 2);
      while (el && el !== document.body) {
        const pos = getComputedStyle(el).position;
        if (pos === 'fixed' || pos === 'sticky') { top = Math.max(top, el.getBoundingClientRect().bottom); break; }
        el = el.parentElement;
      }
    });
  }
  (profile.overlays || []).forEach((o) => {
    document.querySelectorAll(o.selector).forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.height && r.bottom >= window.innerHeight - 2 && r.top > window.innerHeight / 2) {
        bottom = Math.max(bottom, window.innerHeight - r.top);
      }
    });
  });
  return {
    top: Math.min(top, window.innerHeight / 3),
    bottom: Math.min(bottom, window.innerHeight / 2),
  };
}

/**
 * @param {object} opts
 * @param {object} opts.profile site profile (scrollOffset, overlays, visitorOnly, hover, close)
 * @param {object} opts.ui { caption(text), yourTurn(text), confirm(text) -> Promise<boolean> }
 * @param {object} opts.captions templates, e.g. { scroll: 'Going to {label}' }
 */
// eslint-disable-next-line import/prefer-default-export
export function createExecutor({
  profile = {}, ui = {}, captions = {}, showCursor = true, actions = {},
} = {}) {
  const allow = {
    submit: true,
    consent: true,
    confirm: ['pay', 'pay now', 'place order', 'place my order', 'purchase', 'buy now', 'complete order', 'complete purchase', 'delete', 'remove account'],
    ...actions,
  };
  const esc = (x) => String(x).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const confirmRe = allow.confirm?.length ? new RegExp(`\\b(${allow.confirm.map(esc).join('|')})\\b`, 'i') : null;
  const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let controller = null;
  let cursor = null;
  let hovered = null;
  let outlined = null;

  const say = (key, label, fallback) => {
    const t = (captions[key] || fallback || '{label}').replace('{label}', label || '');
    ui.caption?.(t);
  };

  function ensureCursor() {
    if (!showCursor) return null;
    if (!cursor) {
      cursor = document.createElement('div');
      cursor.className = 'wtt-cursor';
      cursor.setAttribute('aria-hidden', 'true');
    }
    // Inside an open modal dialog only the dialog is rendered on top and usable: the cursor
    // lives wherever the pilot lives (the pilot moves itself into the modal).
    const host = document.querySelector('.wtt-pilot')?.parentElement || document.body;
    if (cursor.parentElement !== host) host.append(cursor);
    return cursor;
  }

  async function pointAt(el, signal) {
    const c = ensureCursor();
    if (!c || !el) return;
    const { x, y } = center(el);
    c.classList.add('is-on');
    c.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
    if (!reduced()) await sleep(450, signal);
  }

  function clearMarks() {
    if (window.CSS?.highlights) CSS.highlights.delete('wtt');
    outlined?.classList.remove('wtt-outline');
    outlined = null;
  }

  async function scrollTo(el, signal) {
    const { top, bottom } = coveredEdges(profile);
    const r = el.getBoundingClientRect();
    const room = window.innerHeight - top - bottom;
    const gap = r.height < room ? Math.max(16, (room - r.height) / 3) : 16;
    const wanted = r.top - top - gap;
    if (Math.abs(wanted) < 4) return;
    window.scrollTo({ top: window.scrollY + wanted, behavior: reduced() ? 'auto' : 'smooth' });
    const settle = async () => {
      let last = -1;
      for (let i = 0; i < 30; i += 1) {
        // eslint-disable-next-line no-await-in-loop
        await sleep(80, signal);
        if (Math.abs(window.scrollY - last) < 1) break;
        last = window.scrollY;
      }
    };
    await settle();
    // Headers and sub-navs that turn sticky only after scrolling: measure again and correct,
    // so the target never ends up under a bar.
    const now = coveredEdges(profile);
    const r2 = el.getBoundingClientRect();
    if (r2.top < now.top + 8 || r2.top > window.innerHeight - now.bottom - 24) {
      window.scrollBy({ top: r2.top - now.top - 16, behavior: 'auto' });
      await settle();
    }
  }

  function highlight(el) {
    clearMarks();
    if (!el) return;
    if (window.CSS?.highlights && window.Highlight) {
      const range = document.createRange();
      range.setStartBefore(el);
      let end = el;
      if (/^H[1-6]$/.test(el.tagName)) {
        let n = el.nextElementSibling;
        while (n && !/^H[1-6]$/.test(n.tagName) && n.tagName !== 'DIV') { end = n; n = n.nextElementSibling; }
      }
      range.setEndAfter(end);
      CSS.highlights.set('wtt', new window.Highlight(range));
    }
    // An outline too: highlights do not show on images, inputs or controls.
    el.classList.add('wtt-outline');
    outlined = el;
  }

  function unhover() {
    if (!hovered) return;
    const { el, cls } = hovered;
    const { x, y } = center(el);
    ['pointerout', 'pointerleave', 'mouseout', 'mouseleave'].forEach((t) => mouse(el, t, x, y));
    if (cls) el.classList.remove(cls);
    hovered = null;
  }

  const always = (el) => el.matches('input[type=password], input[type=file], [autocomplete^="cc-"]');
  function isVisitorOnly(el, a) {
    if (a?.visitorOnly || always(el)) return true;
    if (el.matches('input[type=submit], button[type=submit]')) return true;
    return (profile.visitorOnly || []).some((s) => safeMatches(el, s) || closestSafe(el, s));
  }

  /** A dropdown shown as an open list in place (size > 1), back to normal once used. */
  function expandSelect(el) {
    if (el.multiple || el.size > 1) return;
    const { size } = el;
    const { height } = el.style;
    el.size = Math.min(el.options.length, 8);
    el.style.height = 'auto';
    const back = () => {
      el.size = size;
      el.style.height = height;
      el.removeEventListener('change', back);
      el.removeEventListener('blur', back);
    };
    el.addEventListener('change', back);
    el.addEventListener('blur', back);
  }

  const yourTurn = (el, label) => {
    el.focus({ preventScroll: true });
    ui.yourTurn?.((captions.yourTurn || 'Your turn: {label}').replace('{label}', label));
  };

  /** May the pilot press / tick this control now? 'go' | 'theirs' | 'declined'. */
  async function mayDo(el, a, s, label) {
    if (always(el)) return 'theirs';
    if (isVisitorOnly(el, a)) {
      if (!s.asked) return 'theirs';
      const consent = a?.kind === 'checkbox' || el.matches('input[type=checkbox], [role=checkbox], [role=switch]');
      if (allow[consent ? 'consent' : 'submit'] === false) return 'theirs';
    }
    // Paying, ordering, deleting: a "yes" first, whoever planned the step.
    if (s.do === 'click' && confirmRe?.test(label)) {
      const ok = await ui.confirm?.((captions.sure || '{label}? Say or press Yes to go ahead.').replace('{label}', label));
      return ok ? 'go' : 'declined';
    }
    return 'go';
  }

  function affordance(id) {
    const s = scan(profile);
    return s.affordances.find((a) => a.id === id) || s.passages.find((p) => p.id === id) || null;
  }

  async function typeInto(el, value, signal) {
    el.focus({ preventScroll: true });
    if (reduced() || value.length > 60) { setNativeValue(el, value); return; }
    for (let i = 1; i <= value.length; i += 1) {
      setNativeValue(el, value.slice(0, i));
      // eslint-disable-next-line no-await-in-loop
      await sleep(28, signal);
    }
  }

  function expanded(el) {
    if (el.tagName === 'SUMMARY') return Boolean(el.parentElement.open);
    if (el.hasAttribute('aria-expanded')) return el.getAttribute('aria-expanded') === 'true';
    return null;
  }

  let lastOpened = null; // the control the pilot opened last: "close it" closes that first

  // ---- did it work? (observe -> act -> check, like a person watching the screen) ----------
  const mine = (x) => Boolean(x.closest?.('.wtt-pilot, .wtt-cursor'));
  function shown(x) {
    if (!x || mine(x)) return false;
    const r = x.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return false;
    const cs = getComputedStyle(x);
    return cs.visibility !== 'hidden' && cs.display !== 'none' && Number(cs.opacity) > 0.05;
  }
  /** On top at its centre: not hidden behind a scrim, a dialog or another layer. */
  function onTop(x) {
    const r = x.getBoundingClientRect();
    // the middle of the part that is on screen
    const left = Math.max(r.left, 0);
    const right = Math.min(r.right, window.innerWidth);
    const top = Math.max(r.top, 0);
    const bottom = Math.min(r.bottom, window.innerHeight);
    if (right <= left || bottom <= top) return false;
    const cx = (left + right) / 2;
    const cy = (top + bottom) / 2;
    const t = document.elementFromPoint(cx, cy);
    return Boolean(t && (t === x || x.contains(t) || t.contains(x)));
  }
  const hash = (str) => {
    let h = 5381;
    // eslint-disable-next-line no-bitwise
    for (let i = 0; i < str.length; i += 1) h = ((h * 33) ^ str.charCodeAt(i)) >>> 0;
    return h;
  };
  /** A cheap fingerprint of what a visitor would see change. */
  function snapshot(el) {
    const block = el ? (el.closest('.block') || el.closest('main > div') || el.parentElement) : null;
    const attrs = (x) => ['aria-pressed', 'aria-selected', 'aria-checked', 'aria-expanded', 'class', 'style', 'open'].map((k) => x.getAttribute(k)).join('|');
    const parts = [
      window.location.href,
      [...document.querySelectorAll('dialog[open], [role=dialog], [aria-modal=true]')].filter(shown).length,
      [...document.querySelectorAll('[aria-expanded=true]')].filter((x) => !mine(x)).length,
      document.querySelectorAll('details[open]').length,
      [...document.querySelectorAll('video')].filter((v) => !v.paused).length,
      (document.body.innerText || '').length,
    ];
    if (block) {
      parts.push(hash([...block.querySelectorAll('*')].slice(0, 500)
        .map((x) => `${attrs(x)}${x.scrollLeft}`).join('#') + block.innerText));
    }
    if (el) {
      // CSS-only openers (:hover, :focus-within) change sizes, not attributes.
      const sizes = [el, ...el.querySelectorAll('*')].slice(0, 60)
        .map((x) => Math.round(x.getBoundingClientRect().height)).join(',');
      parts.push(attrs(el), el.checked, el.value, sizes);
    }
    return parts.join('~');
  }
  async function changed(before, el, signal, ms = 700) {
    const until = Date.now() + (reduced() ? Math.min(ms, 400) : ms);
    while (Date.now() < until) {
      // eslint-disable-next-line no-await-in-loop
      await sleep(70, signal);
      if (snapshot(el) !== before) return true;
    }
    return false;
  }
  /** Press a control and make sure something happened; try the ways sites listen for input. */
  async function press(el, signal, { once = false } = {}) {
    const before = snapshot(el);
    // A form that sends without changing the page still fires "submit": that is the effect.
    let sent = false;
    const onSubmit = () => { sent = true; };
    document.addEventListener('submit', onSubmit, true);
    try {
      el.click();
      if (await changed(before, el, signal) || sent) return true;
    } finally {
      document.removeEventListener('submit', onSubmit, true);
    }
    // Sending, paying, adding to a cart: never try a second way (it could happen twice).
    if (once) return false;
    const { x, y } = center(el);
    ['pointerdown', 'mousedown', 'pointerup', 'mouseup'].forEach((t) => mouse(el, t, x, y));
    if (await changed(before, el, signal, 400)) return true;
    el.focus({ preventScroll: true });
    ['keydown', 'keyup'].forEach((t) => el.dispatchEvent(new KeyboardEvent(t, { key: 'Enter', code: 'Enter', bubbles: true })));
    return changed(before, el, signal, 400);
  }

  /** The first required field still empty in the form this submit sends (or null). */
  function missingBefore(el) {
    const form = el.closest('form, [role=form]') || el.closest('.block');
    if (!form) return null;
    const fields = [...form.querySelectorAll('input, select, textarea, [role=checkbox]')]
      .filter((f) => !f.disabled && f.type !== 'hidden' && shown(f.matches('input[type=checkbox], input[type=radio]') ? (f.closest('label') || f.parentElement) : f));
    return fields.find((f) => {
      // required, aria-required, or the common "First name*" label convention
      const req = f.required || f.getAttribute('aria-required') === 'true'
        || /\*\s*:?\s*$/.test(nameOf(f)) || /^[^:]{0,60}\*/.test(nameOf(f));
      if (!req) return false;
      if (f.getAttribute('role') === 'checkbox') return f.getAttribute('aria-checked') !== 'true';
      if (f.type === 'checkbox') return !f.checked;
      if (f.type === 'radio') return ![...form.querySelectorAll(`input[type=radio][name="${CSS.escape(f.name)}"]`)].some((r) => r.checked);
      return !f.value;
    }) || null;
  }

  const CLOSE_NAME = /^(close|dismiss|hide|cancel|done|back|x|×|✕|✖)\b|^(x|×|✕|✖)$/i;
  const closeSel = () => [...(profile.close || []).map((c) => c.selector || c), '[aria-label*="close" i]', '[aria-label*="dismiss" i]', '.close', '[data-dismiss]', '[class*="close" i]'];
  function closersIn(scope) {
    const out = new Set();
    closeSel().forEach((sel) => {
      try {
        scope.querySelectorAll(sel).forEach((x) => out.add(x));
      } catch (e) { /* bad selector */ }
    });
    scope.querySelectorAll('button, [role=button]').forEach((b) => { if (CLOSE_NAME.test(nameOf(b).trim())) out.add(b); });
    return [...out].filter((x) => shown(x) && !x.closest('header nav, .wtt-pilot'));
  }
  const overlay = (x) => (profile.overlays || []).some((o) => closestSafe(x, o.selector));

  /** Everything that could be "it" in "close it", most likely first. */
  function closeCandidates() {
    const c = [];
    const add = (el, act, why) => {
      if (el && !c.some((x) => x.el === el && x.why === why)) c.push({ el, run: act, why });
    };
    // 1. open dialogs, the modal one (on top) first
    const dialogs = [...document.querySelectorAll('dialog[open], [role=dialog], [aria-modal=true]')].filter(shown)
      .sort((a, b) => Number(b.matches?.(':modal') || false) - Number(a.matches?.(':modal') || false));
    dialogs.forEach((d) => {
      closersIn(d).forEach((b) => add(b, () => b.click(), 'dialog close button'));
      if (d.tagName === 'DIALOG') add(d, () => d.close(), 'dialog');
      add(d, () => {
        d.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true }));
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true }));
      }, 'Escape');
    });
    // 2. a menu the pilot hovered open
    if (hovered) add(hovered.el, () => unhover(), 'menu');
    // 3. what the pilot opened last
    if (lastOpened?.isConnected) {
      if (expanded(lastOpened) === true) add(lastOpened, () => lastOpened.click(), 'toggle');
      const near = lastOpened.closest('.block') || lastOpened.closest('main > div');
      if (near) closersIn(near).forEach((b) => add(b, () => b.click(), 'close button'));
    }
    // 4. any close control that is on top of the page right now (cards, popovers, scrims)
    closersIn(document).filter(onTop).sort((a, b) => Number(overlay(a)) - Number(overlay(b)))
      .forEach((b) => add(b, () => b.click(), 'close button'));
    // 5. anything expanded that the visitor can see, nearest the middle of the screen first
    const mid = window.innerHeight / 2;
    [...document.querySelectorAll('[aria-expanded=true], details[open] > summary')]
      .filter((x) => shown(x) && !mine(x))
      .filter((x) => {
        const r = x.getBoundingClientRect();
        return r.bottom > 0 && r.top < window.innerHeight;
      })
      .sort((a, b) => Number(overlay(a)) - Number(overlay(b))
        || Math.abs(a.getBoundingClientRect().top - mid)
          - Math.abs(b.getBoundingClientRect().top - mid))
      .forEach((x) => add(x, () => { if (x.tagName === 'SUMMARY') x.parentElement.open = false; else x.click(); }, 'expanded'));
    // 6. Escape, for sites that listen for it on the focused element
    add(document.activeElement || document.body, () => {
      [document.activeElement, document].filter(Boolean).forEach((t) => t.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true })));
    }, 'Escape');
    return c;
  }

  /** Close the thing that is open, and check that it really closed. */
  async function closeOpenThing(signal) {
    const tried = closeCandidates();
    for (let i = 0; i < tried.length && i < 8; i += 1) {
      const t = tried[i];
      if (!t.el.isConnected) continue; // eslint-disable-line no-continue
      // Watch the closer's own block too: a card that fades out keeps its text until the
      // transition ends, but its classes change at once.
      const probe = t.el?.nodeType === 1 && t.el !== document.documentElement ? t.el : null;
      const before = snapshot(probe);
      // eslint-disable-next-line no-await-in-loop
      if (t.why.includes('button') || t.why === 'toggle' || t.why === 'expanded') await pointAt(t.el, signal);
      t.run();
      // eslint-disable-next-line no-await-in-loop
      if (await changed(before, probe, signal, 900)) {
        const wasIt = t.el === lastOpened || t.el.contains?.(lastOpened);
        if (lastOpened && (wasIt || !lastOpened.isConnected)) lastOpened = null;
        return true;
      }
    }
    return false;
  }

  /** The section a same-page jump link points to (by id, or a heading with its words). */
  function jumpTarget(el, label) {
    const href = el.getAttribute?.('href') || '';
    if (!href.includes('#')) return null;
    let u;
    try { u = new URL(href, window.location.href); } catch (e) { return null; }
    const here = u.origin === window.location.origin
      && normPath(u.pathname) === normPath(window.location.pathname);
    if (!here) return null;
    const id = decodeURIComponent(u.hash.slice(1));
    const byId = id && document.getElementById(id);
    if (byId) return byId;
    const want = String(label || '').trim().toLowerCase();
    if (!want) return null;
    return [...document.querySelectorAll('main h1, main h2, main h3, main h4')]
      .find((h) => h.textContent.trim().toLowerCase() === want) || null;
  }

  async function step(s, signal, rest) {
    const a = s.target ? affordance(s.target) : null;
    const el = s.target ? resolve(s.target, profile) : null;
    const label = s.label || a?.name || a?.heading || (el ? nameOf(el) : '');
    if (s.target && !el && s.do !== 'navigate') return { ok: false, reason: `not on this page: ${s.target}` };
    if (s.do !== 'hover' && hovered && el && !hovered.el.contains(el)) unhover();

    switch (s.do) {
      case 'navigate': {
        const url = new URL(s.href, window.location.href);
        const trusted = (allow.trustedOrigins || []).some((o) => {
          try {
            return new URL(o, window.location.href).origin === url.origin;
          } catch (e) { return false; }
        });
        if (url.origin !== window.location.origin && !trusted) {
          const ok = await ui.confirm?.((captions.leave || 'Open {label}? It is on another website.').replace('{label}', label || url.host));
          if (!ok) return { ok: false, reason: 'declined', stop: true };
        }
        say('navigate', label || url.pathname, 'Opening {label}');
        const samePage = url.origin === window.location.origin
          && normPath(url.pathname) === normPath(window.location.pathname);
        if (samePage) {
          const t = url.hash && document.getElementById(decodeURIComponent(url.hash.slice(1)));
          if (t) await scrollTo(t, signal);
          return { ok: true };
        }
        if (rest.length) {
          const plan = { steps: rest, at: Date.now(), to: normPath(url.pathname) };
          sessionStorage.setItem(PLAN_KEY, JSON.stringify(plan));
        }
        if (!reduced()) await sleep(350, signal);
        window.location.assign(url.href);
        return { ok: true, navigating: true };
      }
      case 'scroll': {
        if (el) {
          say('scroll', label, 'Going to {label}');
          await scrollTo(el, signal);
          return { ok: true };
        }
        const h = window.innerHeight * 0.8;
        const to = {
          top: 0,
          bottom: document.documentElement.scrollHeight,
          up: window.scrollY - h,
          down: window.scrollY + h,
        }[s.to || 'down'];
        say(`scroll-${s.to || 'down'}`, '', {
          top: 'Back to the top', bottom: 'To the end of the page', up: 'Scrolling up', down: 'Scrolling down',
        }[s.to || 'down']);
        window.scrollTo({ top: to, behavior: reduced() ? 'auto' : 'smooth' });
        await sleep(reduced() ? 50 : 600, signal);
        return { ok: true };
      }
      case 'highlight':
        await scrollTo(el, signal);
        say('highlight', label, 'Here: {label}');
        highlight(el);
        return { ok: true };
      case 'hover': {
        await scrollTo(el, signal);
        await pointAt(el, signal);
        say('hover', label, 'Opening the {label} menu');
        const { x, y } = center(el);
        ['pointerover', 'pointerenter', 'mouseover', 'mouseenter', 'mousemove'].forEach((t) => mouse(el, t, x, y));
        const rule = (profile.hover || []).find((h) => safeMatches(el, h.selector));
        if (rule?.openClass) el.classList.add(rule.openClass);
        // CSS-only menus open on :focus-within too.
        el.querySelector('a, button, [tabindex]')?.focus({ preventScroll: true });
        hovered = { el, cls: rule?.openClass };
        await sleep(reduced() ? 50 : 500, signal);
        return { ok: true };
      }
      case 'expand':
      case 'collapse': {
        const want = s.do === 'expand';
        const now = expanded(el);
        await scrollTo(el, signal);
        await pointAt(el, signal);
        say(s.do, label, want ? 'Opening {label}' : 'Closing {label}');
        let worked = true;
        if (now === null) {
          if (want) {
            lastOpened = el;
            worked = await press(el, signal);
          } else {
            lastOpened = el;
            worked = await closeOpenThing(signal);
          }
        } else if (now !== want) {
          lastOpened = want ? el : null;
          if (el.tagName === 'SUMMARY') el.parentElement.open = want;
          else worked = await press(el, signal);
        }
        if (!worked) return { ok: false, reason: 'nothing changed on the page', noEffect: true };
        await sleep(reduced() ? 40 : 250, signal);
        return { ok: true };
      }
      case 'reveal': {
        // Make a hidden control reachable: hover its menu, open its toggle or pick its tab.
        if (!a || !el) return { ok: false, reason: `not on this page: ${s.target}` };
        if (a.via) {
          const r = await step({ do: 'reveal', target: a.via }, signal, rest);
          if (!r.ok) return r;
        }
        const how = {
          menu: 'hover', tab: 'select', toggle: 'expand', dialog: 'expand',
        }[a.kind] || 'click';
        if (how === 'expand' && expanded(el) === true) return { ok: true };
        return step({ do: how, target: s.target }, signal, rest);
      }
      case 'close': {
        say('close', '', 'Closing');
        const worked = await closeOpenThing(signal);
        if (!worked) return { ok: false, reason: 'nothing open to close', noEffect: true };
        return { ok: true };
      }
      case 'click':
      case 'select':
      case 'play':
      case 'pause': {
        await scrollTo(el, signal);
        const may = await mayDo(el, a, s, label);
        if (may === 'declined') return { ok: false, reason: 'declined', stop: true };
        if (may === 'theirs') {
          yourTurn(el, label);
          return { ok: true, yourTurn: true, stop: true };
        }
        if (isVisitorOnly(el, a) && a?.kind === 'submit') {
          // A send with required fields still empty: point at the first one instead.
          const gap = missingBefore(el);
          if (gap) {
            await scrollTo(gap, signal);
            const name = nameOf(gap) || 'this field';
            gap.focus({ preventScroll: true });
            ui.yourTurn?.((captions.missing || 'First fill in: {label}').replace('{label}', name));
            return { ok: true, yourTurn: true, stop: true };
          }
        }
        await pointAt(el, signal);
        say(s.do, label, {
          click: 'Pressing {label}', select: 'Showing {label}', play: 'Playing {label}', pause: 'Pausing {label}',
        }[s.do]);
        const section = s.do === 'click' ? jumpTarget(el, label) : null;
        if (section) {
          // A jump link: go to its section visibly (and below any fixed header).
          say('scroll', label, 'Going to {label}');
          await scrollTo(section, signal);
          const id = section.id ? `#${section.id}` : '';
          if (id && window.location.hash !== id) window.history.replaceState(window.history.state, '', id);
          return { ok: true };
        }
        if (el.tagName === 'VIDEO') {
          if (s.do === 'pause') el.pause(); else el.play().catch(() => {});
        } else if (s.do === 'select' && el.getAttribute('aria-selected') === 'true') {
          return { ok: true }; // already showing
        } else {
          if (a?.kind === 'dialog' || a?.kind === 'video' || el.hasAttribute('aria-haspopup')) lastOpened = el;
          if (!(await press(el, signal, { once: isVisitorOnly(el, a) }))) return { ok: false, reason: 'nothing changed on the page', noEffect: true };
        }
        await sleep(reduced() ? 40 : 250, signal);
        return { ok: true };
      }
      case 'focus':
        await scrollTo(el, signal);
        el.focus({ preventScroll: true });
        if (s.yourTurn !== false) ui.yourTurn?.((captions.yourTurn || 'Your turn: {label}').replace('{label}', label));
        // A dropdown: show its options. The native list opens only right after a tap or key
        // press (showPicker); by voice there is none, so the dropdown opens in place as a list
        // until something is picked. The pilot also lists the options to click or say.
        if (el.tagName === 'SELECT' && s.yourTurn !== false) {
          let opened = false;
          if (el.showPicker && navigator.userActivation?.isActive !== false) {
            try { el.showPicker(); opened = true; } catch (e) { /* no tap to open it with */ }
          }
          if (!opened) expandSelect(el);
          const opts = realOptions(el).map((o) => o.textContent.trim());
          if (opts.length) ui.options?.(s.target, label, opts, el);
        }
        return { ok: true, yourTurn: true };
      case 'fill': {
        if (isVisitorOnly(el, a) || !el.matches('input, textarea')) return { ok: false, reason: 'not fillable' };
        await scrollTo(el, signal);
        await pointAt(el, signal);
        say('fill', label, 'Filling {label}');
        await typeInto(el, String(s.value ?? ''), signal);
        return { ok: true };
      }
      case 'choose': {
        await scrollTo(el, signal);
        await pointAt(el, signal);
        const want = String(s.option || '').toLowerCase();
        say('choose', s.option || label, 'Choosing {label}');
        if (el.tagName === 'SELECT') {
          const opts = realOptions(el);
          const opt = opts.find((o) => o.textContent.trim().toLowerCase() === want)
            || opts.find((o) => o.textContent.trim().toLowerCase().includes(want));
          if (!opt) return { ok: false, reason: `no option ${s.option}` };
          setNativeValue(el, opt.value);
          return { ok: true };
        }
        const radios = [...(el.matches('input[type=radio]') ? document.getElementsByName(el.name) : el.querySelectorAll('input[type=radio], [role=radio]'))];
        if (radios.length) {
          const named = (x) => nameOf(x).toLowerCase();
          const r = radios.find((x) => named(x) === want)
            || radios.find((x) => named(x).includes(want));
          if (!r) return { ok: false, reason: `no option ${s.option}` };
          r.click();
          return { ok: true };
        }
        if (el.getAttribute('aria-pressed') === 'true' || el.getAttribute('aria-checked') === 'true') return { ok: true };
        // an aria-pressed card or an option button
        if (!(await press(el, signal))) return { ok: false, reason: 'nothing changed on the page', noEffect: true };
        return { ok: true };
      }
      case 'check':
      case 'uncheck': {
        await scrollTo(el, signal);
        const may = await mayDo(el, a, s, label);
        if (may === 'declined') return { ok: false, reason: 'declined', stop: true };
        if (may === 'theirs') {
          yourTurn(el, label);
          return { ok: true, yourTurn: true };
        }
        const isOn = () => (el.matches('input') ? el.checked : el.getAttribute('aria-checked') === 'true');
        if (isOn() !== (s.do === 'check')) {
          await pointAt(el, signal);
          say(s.do, label, s.do === 'check' ? 'Ticking {label}' : 'Unticking {label}');
          el.click();
          // Custom boxes: the input is hidden behind a styled label.
          if (isOn() !== (s.do === 'check') && el.labels?.[0]) el.labels[0].click();
          if (isOn() !== (s.do === 'check')) return { ok: false, reason: 'nothing changed on the page', noEffect: true };
        }
        return { ok: true };
      }
      case 'set': {
        await scrollTo(el, signal);
        await pointAt(el, signal);
        say('set', label, 'Setting {label}');
        if (el.matches('input[type=range]')) setNativeValue(el, String(s.value));
        else el.dispatchEvent(new KeyboardEvent('keydown', { key: s.value > 0 ? 'ArrowRight' : 'ArrowLeft', bubbles: true }));
        return { ok: true };
      }
      case 'drag': {
        await scrollTo(el, signal);
        await pointAt(el, signal);
        const dir = /prev|left|back/.test(s.direction || '') ? -1 : 1;
        say('drag', label, dir > 0 ? 'Next in {label}' : 'Back in {label}');
        if (el.matches('input[type=range]')) {
          const stepSize = Number(el.step) || (Number(el.max || 100) - Number(el.min || 0)) / 10;
          setNativeValue(el, String(Number(el.value) + dir * stepSize));
          return { ok: true };
        }
        if (el.scrollWidth > el.clientWidth + 8) {
          el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: reduced() ? 'auto' : 'smooth' });
          await sleep(reduced() ? 80 : 500, signal);
          return { ok: true };
        }
        // A carousel with its own controls: press its next/previous button.
        const block = el.closest('.block') || el;
        const re = dir > 0 ? words.NEXT_WORDS : words.PREV_WORDS;
        const btn = [...block.querySelectorAll('button, [role=button]')].find((b) => re.test(nameOf(b)) || re.test(b.className));
        if (btn) { btn.click(); await sleep(reduced() ? 80 : 400, signal); return { ok: true }; }
        // Last resort: a pointer drag across the element.
        const { x, y } = center(el);
        const dx = dir * -Math.min(240, el.clientWidth * 0.4);
        mouse(el, 'pointerdown', x, y); mouse(el, 'mousedown', x, y);
        for (let i = 1; i <= 6; i += 1) {
          mouse(el, 'pointermove', x + (dx * i) / 6, y); mouse(el, 'mousemove', x + (dx * i) / 6, y);
          // eslint-disable-next-line no-await-in-loop
          await sleep(reduced() ? 0 : 30, signal);
        }
        mouse(el, 'pointerup', x + dx, y); mouse(el, 'mouseup', x + dx, y);
        return { ok: true };
      }
      case 'back':
        say('back', '', 'Going back');
        window.history.back();
        return { ok: true, navigating: true };
      case 'wait':
        await sleep(Math.min(Number(s.ms) || 300, 5000), signal);
        return { ok: true };
      default:
        return { ok: false, reason: `unknown step ${s.do}` };
    }
  }

  function stop() {
    controller?.abort();
    controller = null;
    sessionStorage.removeItem(PLAN_KEY);
  }

  /** Run a plan. Resolves { status: done|stopped|navigating|your-turn|failed, done, reason }. */
  async function run(steps, { onStep, interruptible = true } = {}) {
    stop();
    clearMarks();
    controller = new AbortController();
    const { signal } = controller;
    // The visitor's own input stops the plan (isTrusted: our synthetic events do not count).
    const interrupt = (e) => {
      if (!e.isTrusted || e.target?.closest?.('.wtt-pilot')) return;
      if (e.type === 'keydown' && e.key !== 'Escape' && document.activeElement?.closest?.('.wtt-pilot')) return;
      stop();
    };
    const evs = ['wheel', 'touchstart', 'pointerdown', 'keydown'];
    const opts = { capture: true, passive: true };
    if (interruptible) evs.forEach((t) => window.addEventListener(t, interrupt, opts));
    let done = 0;
    try {
      for (let i = 0; i < steps.length; i += 1) {
        onStep?.(steps[i], i);
        // eslint-disable-next-line no-await-in-loop
        const r = await step(steps[i], signal, steps.slice(i + 1));
        done += 1;
        if (!r.ok) {
          return {
            status: 'failed', done, reason: r.reason, noEffect: Boolean(r.noEffect),
          };
        }
        if (r.navigating) return { status: 'navigating', done };
        if (r.stop) return { status: r.yourTurn ? 'your-turn' : 'stopped', done };
        // eslint-disable-next-line no-await-in-loop
        if (!reduced() && i < steps.length - 1) await sleep(250, signal);
      }
      return { status: steps.some((s) => s.do === 'focus') ? 'your-turn' : 'done', done };
    } catch (e) {
      if (e.name === 'AbortError') return { status: 'stopped', done };
      return { status: 'failed', done, reason: e.message };
    } finally {
      evs.forEach((t) => window.removeEventListener(t, interrupt, { capture: true }));
      cursor?.classList.remove('is-on');
      if (controller?.signal === signal) controller = null;
    }
  }

  /** A plan that continues on this page after a navigation (same tab, within a minute). */
  function pendingPlan() {
    try {
      const p = JSON.parse(sessionStorage.getItem(PLAN_KEY) || 'null');
      sessionStorage.removeItem(PLAN_KEY);
      const fresh = p && Date.now() - p.at < 60000;
      if (fresh && p.to === normPath(window.location.pathname)) return p.steps;
    } catch (e) { /* ignore */ }
    return null;
  }

  return {
    run, stop, pendingPlan, clearMarks, running: () => Boolean(controller),
  };
}
