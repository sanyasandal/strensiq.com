/*
 * Walk the Talk Pilot: the visitor says (or types) what they want, and the site does it while
 * they watch: it opens the right page, scrolls, opens menus, accordions, tabs and dialogs,
 * highlights the passage and pre-fills the form. The visitor stays in control: every step is
 * shown, Esc / Stop / their own scroll or tap stops it. It submits a form, ticks a terms box or
 * adds to the cart only when the visitor asks for exactly that, and asks "yes?" before paying.
 * Several commands at once ("open the menu and go to videos, then play the first one") run
 * one after another, across pages.
 *
 * Load it after LCP, e.g. at the end of loadLazy() in scripts/scripts.js:
 *   import('./wtt-pilot.js');
 * Tiers: (0) the local grammar handles plain commands with no network call; (1) the decision
 * service (Jev/JAM choice model over the compiled interaction pack) plans everything else;
 * (2) only typed values for text fields come from an extractor, and every value must appear
 * in what the visitor said.
 *
 * Voice: the browser's Web Speech API, only while the visitor holds the mic on. On-device
 * recognition is requested where the browser offers it (pilot.onDevice); elsewhere the
 * browser's own speech service is used. Without speech support the text box remains.
 * Privacy: the transcript goes to the decision service only (never stored with an identity).
 */
import config from './wtt-config.js';
import { scan, normPath } from './wtt-affordances.js';
import { createExecutor } from './wtt-actions.js';
import { parseCommand, splitClauses } from './wtt-grammar.js';

const settings = {
  lang: '', onDevice: true, fillText: true, handsFree: true, wakeWords: ['hey site'], ...(config.pilot || {}),
};
const profile = config.profile || {};
const L = {
  open: 'Tell me',
  title: 'Tell this site what you want',
  placeholder: 'Ask or tell me what to do…',
  mic: 'Speak',
  micStop: 'Stop listening',
  send: 'Go',
  stop: 'Stop',
  close: 'Close',
  listening: 'Listening…',
  working: 'On it…',
  done: 'Done.',
  allDone: 'Done: {n} steps.',
  stepOf: '{i} of {n}: {text}',
  stoppedAt: 'Stopped at “{text}”: {why}',
  yes: 'Yes',
  no: 'No',
  stopped: 'Stopped. You are in control.',
  none: 'Sorry, I can’t do that on this site.',
  noEffect: 'I tried, but nothing changed on the page.',
  nothingOpen: 'There is nothing open to close.',
  failed: 'I couldn’t do that here.',
  handsFree: 'Hands-free',
  handsFreeOn: 'Hands-free is on. Say “{wake}” and what you want.',
  handsFreeOff: 'Hands-free is off.',
  awake: 'Yes? I’m listening…',
  micBlocked: 'The microphone is blocked for this site.',
  error: 'Something went wrong. Please try again.',
  choose: 'Did you mean:',
  pickOne: 'Choose one for {label}:',
  privacy: 'What you say is used only to move around this site.',
  handsFreeNote: 'Hands-free keeps the microphone on in this tab until you turn it off; I act only after “{wake}”.',
  ...(settings.labels || {}),
};

function serviceUrl() {
  const urls = config.service?.urls || {};
  return urls[window.location.origin] || urls['*'] || null;
}

let packVersion = null;
const timeoutMs = config.service?.timeoutMs || 12000;

async function act(utterance, signal) {
  const base = serviceUrl();
  if (!base) throw new Error('no service url');
  const page = scan(profile);
  const visible = page.affordances.filter((a) => a.visible).map((a) => a.id).slice(0, 400);
  const res = await fetch(`${base.replace(/\/+$/, '')}/act`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    credentials: 'omit',
    body: JSON.stringify({
      utterance,
      page: normPath(window.location.pathname),
      device: window.matchMedia('(max-width: 899px)').matches ? 'mobile' : 'desktop',
      visible,
      filled: page.affordances.filter((a) => a.state?.filled).map((a) => a.id),
      fillText: Boolean(settings.fillText),
      ...(packVersion ? { packVersion } : {}),
    }),
    signal: AbortSignal.any([signal, AbortSignal.timeout(timeoutMs)].filter(Boolean)),
  });
  const body = await res.json();
  if (body.packVersion) packVersion = body.packVersion;
  return body;
}

function el(tag, attrs = {}, text = '') {
  const e = document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => {
    if (v !== null && v !== undefined) e.setAttribute(k, v);
  });
  if (text) e.textContent = text;
  return e;
}

const ICONS = {
  mic: 'M12 14a3 3 0 0 0 3-3V5a3 3 0 1 0-6 0v6a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-3.08A7 7 0 0 0 19 11h-2z',
  send: 'M12 4.5 19 11.5l-1.4 1.4-4.6-4.6V20h-2V8.3l-4.6 4.6L5 11.5z',
  stop: 'M7 7h10v10H7z',
  close: 'M17.7 6.3 12 12l5.7 5.7-1.4 1.4-5.7-5.7-5.6 5.7-1.4-1.4L9.2 12 3.6 6.3 5 4.9l5.6 5.7 5.7-5.7z',
};
function icon(name) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  const p = document.createElementNS(ns, 'path');
  p.setAttribute('d', ICONS[name]);
  svg.append(p);
  return svg;
}

function buildUi() {
  const root = el('div', { class: 'wtt-pilot', role: 'region', 'aria-label': L.title });
  if (settings.position) root.dataset.position = settings.position;
  root.dataset.theme = settings.theme || 'light';
  const panelId = 'wtt-pilot-panel';
  // Closed: one small round mic button. Open: a compact card (input, mic, go) with a thin
  // progress line on top while it thinks or acts.
  const launcher = el('button', {
    type: 'button', class: 'wtt-pilot-launcher', 'aria-expanded': 'false', 'aria-controls': panelId, title: L.open,
  });
  launcher.append(icon('mic'), el('span', { class: 'wtt-pilot-sr' }, L.open));
  const panel = el('div', { class: 'wtt-pilot-panel', id: panelId, hidden: '' });
  const progress = el('div', { class: 'wtt-pilot-progress', 'aria-hidden': 'true' });
  progress.append(el('span'));
  const title = el('p', { class: 'wtt-pilot-title wtt-pilot-sr' }, L.title);
  const form = el('form', { class: 'wtt-pilot-form' });
  const input = el('input', {
    type: 'text', class: 'wtt-pilot-input', 'aria-label': L.title, placeholder: L.placeholder, autocomplete: 'off', enterkeyhint: 'go', maxlength: '300',
  });
  const mic = el('button', {
    type: 'button', class: 'wtt-pilot-icon wtt-pilot-mic', 'aria-label': L.mic, title: L.mic, 'aria-pressed': 'false',
  });
  mic.append(icon('mic'));
  const send = el('button', {
    type: 'submit', class: 'wtt-pilot-icon wtt-pilot-send', 'aria-label': L.send, title: L.send,
  });
  send.append(icon('send'));
  const stop = el('button', {
    type: 'button', class: 'wtt-pilot-icon wtt-pilot-stop', 'aria-label': L.stop, title: L.stop, hidden: '',
  });
  stop.append(icon('stop'));
  const close = el('button', {
    type: 'button', class: 'wtt-pilot-icon wtt-pilot-close', 'aria-label': L.close, title: L.close,
  });
  close.append(icon('close'));
  form.append(input, mic, send, stop, close);
  const status = el('p', { class: 'wtt-pilot-status', role: 'status', 'aria-live': 'polite' });
  const options = el('div', { class: 'wtt-pilot-options', hidden: '' });
  const foot = el('div', { class: 'wtt-pilot-foot' });
  const handsFree = el('button', {
    type: 'button', class: 'wtt-pilot-handsfree', 'aria-pressed': 'false', hidden: '',
  }, L.handsFree);
  const note = el('p', { class: 'wtt-pilot-note' }, L.privacy);
  foot.append(handsFree, note);
  panel.append(progress, title, form, status, options, foot);
  root.append(launcher, panel);
  document.body.append(root);
  return {
    root,
    launcher,
    panel,
    close,
    form,
    input,
    mic,
    send,
    status,
    options,
    stop,
    handsFree,
    note,
    progress,
  };
}

function loadStyles() {
  const href = `${window.hlx?.codeBasePath || ''}/styles/wtt.css`;
  if (document.querySelector(`link[href="${href}"]`)) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = href;
  document.head.append(link);
}

// eslint-disable-next-line import/prefer-default-export
export function init() {
  if (document.querySelector('.wtt-pilot')) return window.walkTheTalk;
  loadStyles();
  const ui = buildUi();
  const setStatus = (t) => { ui.status.textContent = t || ''; };
  let seq = null; // the multi-command run in progress: { i, n }
  // While several commands run, each caption says which one: "2/3 · Closing".
  const caption = (t) => setStatus(seq && t ? `${seq.i + 1}/${seq.n} · ${t}` : t);
  // Progress: a moving line while it waits for a plan, a filling line while it acts.
  const progress = (fraction) => {
    const busy = fraction === 'busy';
    ui.root.classList.toggle('is-busy', busy);
    ui.root.classList.toggle('has-progress', typeof fraction === 'number');
    if (typeof fraction === 'number') ui.root.style.setProperty('--wtt-progress', `${Math.round(Math.max(0.04, Math.min(1, fraction)) * 100)}%`);
  };
  let answer = null; // a pending yes/no: buttons, typed "yes" or said "yes"
  const confirmBox = (text) => new Promise((res) => {
    ui.options.replaceChildren();
    ui.options.hidden = false;
    const done = (v) => { answer = null; ui.options.hidden = true; res(v); };
    answer = done;
    const q = el('p', {}, text);
    const yes = el('button', { type: 'button', class: 'wtt-pilot-option is-primary' }, L.yes);
    const no = el('button', { type: 'button', class: 'wtt-pilot-option' }, L.no);
    yes.addEventListener('click', () => done(true));
    no.addEventListener('click', () => done(false));
    ui.options.append(q, yes, no);
    yes.focus({ preventScroll: true });
  });
  const exec = createExecutor({
    profile,
    captions: settings.captions || {},
    actions: settings.actions || {},
    ui: {
      caption,
      yourTurn: setStatus,
      confirm: confirmBox,
      options: (target, label, opts, field) => {
        const list = opts.map((o) => ({
          label: o,
          steps: [{
            do: 'choose', target, option: o, label,
          }],
        }));
        // eslint-disable-next-line no-use-before-define
        showChoices(list, L.pickOne.replace('{label}', label.replace(/\*$/, '')));
        // Picked on the page itself: the list in the panel has done its job.
        field?.addEventListener('change', () => {
          // eslint-disable-next-line no-use-before-define
          if (shown === list) { ui.options.hidden = true; shown = null; }
        }, { once: true });
      },
    },
  });

  // Never cover what the site must keep visible (e.g. a sticky safety-information tray):
  // sit above the overlays declared in the site profile.
  const placeAboveOverlays = () => {
    let bottom = 0;
    (profile.overlays || []).forEach((o) => {
      document.querySelectorAll(o.selector).forEach((x) => {
        const r = x.getBoundingClientRect();
        const vh = window.innerHeight;
        const atBottom = r.height && r.top < vh && r.bottom >= vh - 4;
        if (atBottom) bottom = Math.max(bottom, window.innerHeight - r.top);
      });
    });
    // Stay on the part of the page the visitor actually sees: the on-screen keyboard, pinch zoom
    // or a drawer that pushes the page sideways shrink the visual viewport, not the layout one.
    const vv = window.visualViewport;
    const below = vv ? Math.max(0, window.innerHeight - (vv.offsetTop + vv.height)) : 0;
    const right = vv ? Math.max(0, window.innerWidth - (vv.offsetLeft + vv.width)) : 0;
    ui.root.style.setProperty('--wtt-bottom', `${Math.round(Math.min(bottom, window.innerHeight * 0.6) + below) + 16}px`);
    ui.root.style.setProperty('--wtt-vv-right', `${Math.round(right)}px`);
    ui.root.style.setProperty('--wtt-vv-left', `${Math.round(vv ? vv.offsetLeft : 0)}px`);
  };
  let placing = 0;
  const schedulePlace = () => {
    if (placing) return;
    placing = requestAnimationFrame(() => { placing = 0; placeAboveOverlays(); });
  };
  window.addEventListener('scroll', schedulePlace, { passive: true });
  window.addEventListener('resize', schedulePlace, { passive: true });
  window.visualViewport?.addEventListener('resize', schedulePlace, { passive: true });
  window.visualViewport?.addEventListener('scroll', schedulePlace, { passive: true });
  placeAboveOverlays();

  const open = (show = true) => {
    ui.panel.hidden = !show;
    ui.launcher.setAttribute('aria-expanded', String(show));
    ui.root.classList.toggle('is-open', show);
    if (show) ui.input.focus({ preventScroll: true });
  };

  // Every outcome is announced as an event, for analytics and for the action report.
  const report = (r) => {
    window.dispatchEvent(new CustomEvent('wtt:result', { detail: { ...r } }));
    return r;
  };

  async function runSteps(steps, { quiet = false } = {}) {
    ui.stop.hidden = false;
    ui.root.classList.add('is-running');
    const part = (i) => (seq ? (seq.i + i / steps.length) / seq.n : i / steps.length);
    progress(part(0.5));
    const r = await exec.run(steps, { onStep: (_, i) => progress(part(i + 0.5)) });
    if (!seq || r.status !== 'done') {
      ui.stop.hidden = true;
      ui.root.classList.remove('is-running');
      progress(null);
    }
    if (quiet && r.status === 'done') return report(r);
    if (r.status === 'done') setStatus(L.done);
    else if (r.status === 'stopped') setStatus(L.stopped);
    else if (r.status === 'failed' && /nothing open/.test(r.reason || '')) setStatus(L.nothingOpen);
    else if (r.status === 'failed' && r.reason === 'declined') setStatus(L.stopped);
    else if (r.status === 'failed') setStatus(r.noEffect ? L.noEffect : L.failed);
    report(r);
    return r;
  }

  let shown = null; // the choices on screen: saying or typing one picks it
  function showChoices(list, heading = L.choose) {
    shown = list;
    ui.options.replaceChildren(el('p', {}, heading));
    list.forEach((o) => {
      const b = el('button', { type: 'button', class: 'wtt-pilot-option' }, o.label);
      b.addEventListener('click', () => { ui.options.hidden = true; shown = null; runSteps(o.steps); });
      ui.options.append(b);
    });
    ui.options.hidden = false;
    if (heading === L.choose) ui.options.querySelector('button')?.focus();
  }
  /** "Caregiver", "the second one", "choose caregiver": one of the choices on screen. */
  function pickShown(said) {
    if (!shown || ui.options.hidden) return null;
    const t = said.toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/^(i am an?|i'm an?|im an?|choose|select|pick|the)\s+/, '').trim();
    const nth = ['first', 'second', 'third', 'fourth', 'fifth']
      .findIndex((w) => new RegExp(`^(the )?${w}( one)?$`).test(t));
    if (nth >= 0) return shown[nth] || null;
    const name = (o) => o.label.toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').trim();
    return shown.find((o) => name(o) === t)
      || shown.find((o) => t.length > 2 && name(o).startsWith(t)) || null;
  }

  let pending = null; // the request to the service, while the visitor waits for a plan
  const QUEUE_KEY = 'wtt-queue';
  const stopAll = () => {
    pending?.abort(); pending = null; seq = null; answer?.(false);
    sessionStorage.removeItem(QUEUE_KEY);
    exec.stop(); progress(null);
    ui.stop.hidden = true; ui.root.classList.remove('is-running');
    setStatus(L.stopped);
  };

  /** One command: the local grammar, else the decision service. */
  async function one(said, { quiet = false } = {}) {
    const page = scan(profile);
    const local = parseCommand(said, page);
    if (local?.stop) { stopAll(); return report({ status: 'stopped', source: 'grammar' }); }
    if (local?.steps) return { ...(await runSteps(local.steps, { quiet })), source: 'grammar' };
    if (!quiet) setStatus(L.working);
    let r;
    pending?.abort();
    pending = new AbortController();
    const mine = pending;
    ui.stop.hidden = false;
    progress('busy');
    try {
      r = await act(said, mine.signal);
    } catch (e) {
      progress(null);
      ui.stop.hidden = true;
      if (mine.signal.aborted) { setStatus(L.stopped); return report({ status: 'stopped' }); }
      // No decision service on this site: only the local commands work.
      setStatus(/no service url/.test(e.message) ? L.none : L.error);
      return report({ status: /no service url/.test(e.message) ? 'none' : 'failed', reason: e.message });
    }
    progress(null);
    if (!seq) ui.stop.hidden = true;
    if (mine.signal.aborted) { setStatus(L.stopped); return report({ status: 'stopped' }); }
    pending = null;
    // The service answered but its decision model failed (down, unreachable, timed out): that is
    // not "this site can't do it".
    if (r.action !== 'plan' && r.action !== 'choose' && r.error) {
      setStatus(L.error);
      return report({ status: 'failed', reason: r.error });
    }
    if (r.action === 'plan' && r.steps?.length) return { ...(await runSteps(r.steps, { quiet })), source: 'service', label: r.label };
    if (r.action === 'choose' && r.options?.length) {
      setStatus('');
      showChoices(r.options);
      return report({ status: 'choose', options: r.options.map((o) => o.label) });
    }
    setStatus(L.none);
    return report({ status: 'none' });
  }

  const settle = (ms) => new Promise((res) => { setTimeout(res, ms); });

  /** Several commands in a row. Each sees the page the previous one left; a page change
   * carries the rest over (sessionStorage) and they continue on the new page. */
  async function runAll(list, from = 0) {
    let n = list.length;
    seq = { i: from, n };
    const me = seq;
    ui.stop.hidden = false;
    ui.root.classList.add('is-running');
    let r = { status: 'done' };
    for (let i = from; i < n; i += 1) {
      if (seq !== me) return report({ status: 'stopped' });
      me.i = i;
      // "add the tote to cart" on a listing opens the tote first: its follow-up joins the list.
      const follow = parseCommand(list[i], scan(profile))?.then;
      if (follow) {
        list.splice(i + 1, 0, follow);
        n = list.length;
        me.n = n;
      }
      setStatus(L.stepOf.replace('{i}', i + 1).replace('{n}', n).replace('{text}', list[i]));
      sessionStorage.setItem(QUEUE_KEY, JSON.stringify({ list, from: i + 1, at: Date.now() }));
      // eslint-disable-next-line no-await-in-loop
      r = await one(list[i], { quiet: true });
      if (r.status === 'navigating') return r; // continues on the next page
      if (seq !== me) return r;
      if (r.status !== 'done') {
        sessionStorage.removeItem(QUEUE_KEY);
        seq = null;
        ui.stop.hidden = true;
        ui.root.classList.remove('is-running');
        progress(null);
        // The step's own message (your turn, did you mean, can't) stays; say where it stopped.
        const why = ui.status.textContent || L.failed;
        if (!['your-turn', 'choose'].includes(r.status)) setStatus(L.stoppedAt.replace('{text}', list[i]).replace('{why}', why));
        return report({ ...r, clause: i + 1, clauses: n });
      }
      // let menus, dialogs and lazy blocks render before the next command scans the page
      // eslint-disable-next-line no-await-in-loop
      await settle(350);
    }
    sessionStorage.removeItem(QUEUE_KEY);
    seq = null;
    ui.stop.hidden = true;
    ui.root.classList.remove('is-running');
    progress(null);
    setStatus(L.allDone.replace('{n}', n));
    return report({ status: 'done', clauses: n });
  }

  async function handle(text) {
    const said = String(text || '').trim();
    if (!said) return null;
    // A pending "are you sure?": a typed or spoken yes / no answers it.
    if (answer) {
      const yn = said.toLowerCase().replace(/[^a-z ]/g, '').trim();
      if (/^(yes|yeah|yep|sure|ok|okay|go ahead|do it|confirm)( please)?$/.test(yn)) { answer(true); return null; }
      if (/^(no|nope|cancel|dont|do not|stop)( please)?$/.test(yn)) { answer(false); return null; }
    }
    // One of the choices on screen ("Caregiver", "the second one"): pick it.
    const picked = pickShown(said);
    ui.options.hidden = true;
    shown = null;
    if (picked) return runSteps(picked.steps);
    exec.clearMarks();
    sessionStorage.removeItem(QUEUE_KEY);
    // A command that is one control's whole name ("open skull and brain") runs as one.
    const whole = parseCommand(said, scan(profile));
    const parts = whole ? [said] : splitClauses(said);
    if (parts.length > 1 || whole?.then) return runAll(parts);
    return one(said);
  }

  // ---- Voice (Web Speech API) -------------------------------------------------------------
  // Push to talk: the mic button listens for one request.
  // Hands-free (opt-in): the mic stays on in this tab until the visitor turns it off, and the
  // pilot acts only on what starts with a wake phrase ("hey site, show me the videos"). "stop"
  // stops a running plan at any time.
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const lang = () => settings.lang || document.documentElement.lang || 'en-US';
  async function recognizer({ continuous = false } = {}) {
    const r = new SR();
    r.lang = lang();
    r.interimResults = true;
    r.continuous = continuous;
    r.maxAlternatives = 1;
    if (settings.onDevice && 'processLocally' in r) {
      try {
        const ok = await SR.available?.({ langs: [r.lang], processLocally: true });
        if (ok === 'available') r.processLocally = true;
      } catch (e) { /* the browser's speech service is used */ }
    }
    return r;
  }

  let rec = null;
  const listening = (on) => {
    ui.mic.setAttribute('aria-pressed', String(on));
    ui.mic.setAttribute('aria-label', on ? L.micStop : L.mic);
    ui.root.classList.toggle('is-listening', on);
  };
  const stopListening = () => { rec?.stop(); listening(false); };

  // Hands-free state
  const HF_KEY = 'wtt-hands-free';
  const wakeWords = (settings.wakeWords || []).map((w) => String(w).toLowerCase()).filter(Boolean);
  const wakeLabel = settings.wakeWords?.[0] || 'hey site';
  // Speech engines spell a wake phrase in many ways: "hey site", "hey, sight", "hi site".
  const SOUNDS = {
    hey: 'hey|hi|hay|hei|ok|okay', site: 'site|sight|cite|sites',
  };
  const wakeRes = wakeWords.map((w) => new RegExp(`(?:^|\\b)${w.split(/\s+/).map((t) => `(?:${SOUNDS[t] || t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`).join('[\\s,.!]+')}\\b[\\s,.!]*`, 'i'));
  const afterWake = (text) => {
    let rest = null;
    wakeRes.forEach((re) => {
      const m = re.exec(text);
      if (m) rest = text.slice(m.index + m[0].length).trim();
    });
    return rest;
  };
  let hf = null; // { rec, awakeUntil, idle, refused, retry }
  const awake = () => hf && Date.now() < hf.awakeUntil;
  const wake = (ms = 8000) => { if (hf) hf.awakeUntil = Date.now() + ms; };
  const BLOCKED = ['not-allowed', 'service-not-allowed', 'audio-capture'];
  const GESTURES = ['pointerdown', 'keydown'];

  function stopHandsFree(message) {
    if (!hf) return;
    const {
      rec: r, idle, retry, resume,
    } = hf;
    hf = null;
    clearTimeout(idle);
    clearTimeout(retry);
    GESTURES.forEach((t) => document.removeEventListener(t, resume, true));
    try { r?.abort(); } catch (e) { /* already stopped */ }
    sessionStorage.removeItem(HF_KEY);
    ui.handsFree.setAttribute('aria-pressed', 'false');
    ui.root.classList.remove('is-hands-free', 'is-hands-free-paused');
    ui.note.textContent = L.privacy;
    if (message) setStatus(message);
  }
  // Hands-free stays on until the visitor turns it off, unless the site sets an idle limit.
  const idleOff = () => {
    const minutes = settings.handsFreeIdleMinutes;
    if (!hf || !(minutes > 0)) return;
    clearTimeout(hf.idle);
    hf.idle = setTimeout(() => stopHandsFree(L.handsFreeOff), minutes * 60000);
  };

  async function heard(text) {
    const said = text.trim();
    if (!said) return;
    idleOff();
    const plain = said.toLowerCase().replace(/[^a-z ]+/g, ' ').replace(/\s+/g, ' ').trim();
    if (/\b(stop listening|hands free off|turn off hands free)\b/.test(plain)) { stopHandsFree(L.handsFreeOff); return; }
    // "stop" needs no wake phrase while the pilot is busy.
    if ((exec.running() || pending) && /^(stop|cancel|halt|wait)\b/.test(plain)) { stopAll(); return; }
    // Only what starts with the wake phrase acts. Exceptions: the phrase right after a bare
    // "hey site" (said as two phrases), "yes"/"no" when the pilot asked a question, and one of
    // the choices on screen ("Caregiver").
    let request = afterWake(said);
    if (request === null && (awake() || answer || pickShown(said))) request = said;
    if (request === null) return; // not for us
    open(true);
    if (!request) { wake(); setStatus(L.awake); return; }
    hf.awakeUntil = 0;
    ui.input.value = request;
    await handle(request);
  }

  // A browser may refuse to restart the mic by itself (Safari, when its microphone setting for the
  // site is "Ask"; also on the page a command opened). Hands-free stays on and tries again, 1 s,
  // 2 s, 4 s ... up to 16 s apart; any tap or key press tries at once. Nobody has to tap.
  function retryMic() {
    if (!hf) return;
    hf.rec = null;
    hf.refused = Math.min((hf.refused || 0) + 1, 5);
    ui.root.classList.add('is-hands-free-paused');
    GESTURES.forEach((t) => document.addEventListener(t, hf.resume, true));
    clearTimeout(hf.retry);
    const delay = 1000 * 2 ** (hf.refused - 1);
    // eslint-disable-next-line no-use-before-define
    hf.retry = setTimeout(() => { if (hf && !hf.rec) listen(false); }, delay);
  }
  function micBack() {
    if (!hf?.refused) return;
    hf.refused = 0;
    GESTURES.forEach((t) => document.removeEventListener(t, hf.resume, true));
    ui.root.classList.remove('is-hands-free-paused');
  }

  // One recognition session. A fresh recognizer each time: Safari does not restart a used one.
  // Chrome's continuous mode can hear speech for a long time without returning any words, so
  // Chromium listens one phrase at a time and starts again at once; Safari stays continuous,
  // which needs fewer restarts.
  const oneAtATime = /\b(Chrome|Chromium|Edg)\//.test(navigator.userAgent);
  async function listen(asked) {
    const r = await recognizer({ continuous: !oneAtATime });
    if (!hf) return;
    clearTimeout(hf.retry);
    const old = hf.rec; // a tap and a timed retry can race: the newer session wins
    hf.rec = r;
    try { old?.abort(); } catch (e) { /* ended */ }
    const began = Date.now();
    // Chrome's speech service sometimes hears sound and then never answers: restart it. Only in
    // one-phrase mode: a continuous Safari session is long by design, and restarts are refused.
    let stuck = 0;
    const watch = () => {
      clearTimeout(stuck);
      stuck = setTimeout(() => {
        if (hf?.rec === r) { try { r.abort(); } catch (e) { /* ended */ } }
      }, 7000);
    };
    if (oneAtATime) r.onspeechstart = watch;
    r.onstart = () => { if (hf?.rec === r) micBack(); };
    r.onresult = (ev) => {
      if (hf?.rec === r) micBack();
      if (oneAtATime) watch();
      for (let i = ev.resultIndex; i < ev.results.length; i += 1) {
        const res = ev.results[i];
        const t = res[0].transcript;
        if (!res.isFinal) {
          const rest = afterWake(t);
          if (rest !== null || awake()) ui.input.value = rest ?? t;
        } else heard(t);
      }
    };
    r.onerror = (e) => {
      if (hf?.rec !== r || !BLOCKED.includes(e.error)) return;
      if (asked) stopHandsFree(L.micBlocked); else retryMic();
    };
    // Recognition ends by itself after silence or a network hiccup: keep it going.
    r.onend = () => {
      clearTimeout(stuck);
      if (hf?.rec !== r || document.visibilityState !== 'visible') return;
      // A session that ends at once means the speech service is refusing: back off, don't spin.
      hf.quick = Date.now() - began < 1000 ? Math.min((hf.quick || 0) + 1, 6) : 0;
      let delay = oneAtATime ? 0 : 300;
      if (hf.quick) delay = 250 * 2 ** hf.quick;
      setTimeout(() => { if (hf?.rec === r) listen(false); }, delay);
    };
    try { r.start(); } catch (e) {
      if (asked) stopHandsFree(L.micBlocked); else retryMic();
    }
  }

  async function startHandsFree({ asked = true } = {}) {
    if (!SR || hf) return;
    hf = {
      rec: null, awakeUntil: 0, idle: 0, refused: 0, retry: 0,
    };
    // A tap or key press lets the browser start the mic: try now instead of waiting.
    hf.resume = (e) => {
      if (e.isTrusted && hf?.refused && !ui.handsFree.contains(e.target)) listen(false);
    };
    sessionStorage.setItem(HF_KEY, '1');
    ui.handsFree.setAttribute('aria-pressed', 'true');
    ui.root.classList.add('is-hands-free');
    ui.note.textContent = L.handsFreeNote.replace('{wake}', wakeLabel);
    setStatus(L.handsFreeOn.replace('{wake}', wakeLabel));
    idleOff();
    await listen(asked);
  }
  // Hidden tab: the mic goes off; it comes back when the visitor returns.
  document.addEventListener('visibilitychange', () => {
    if (!hf) return;
    if (document.visibilityState === 'hidden') { try { hf.rec?.abort(); } catch (e) { /* ignore */ } } else if (!hf.refused) listen(false);
  });

  if (!SR) ui.mic.hidden = true;
  if (SR && settings.handsFree && wakeWords.length) ui.handsFree.hidden = false;
  ui.handsFree.addEventListener('click', () => {
    if (hf) stopHandsFree(L.handsFreeOff);
    else startHandsFree();
  });

  ui.mic.addEventListener('click', async () => {
    // Hands-free already listens: the mic button just means "I'm talking to you now".
    if (hf) { wake(); setStatus(L.awake); ui.input.focus({ preventScroll: true }); return; }
    if (rec && ui.mic.getAttribute('aria-pressed') === 'true') { stopListening(); return; }
    rec = await recognizer();
    rec.onresult = (ev) => {
      const res = [...ev.results];
      ui.input.value = res.map((x) => x[0].transcript).join(' ');
      if (res.some((x) => x.isFinal)) { stopListening(); handle(ui.input.value); }
    };
    rec.onerror = () => { stopListening(); setStatus(L.error); };
    rec.onend = () => { if (ui.mic.getAttribute('aria-pressed') === 'true') stopListening(); };
    listening(true);
    setStatus(L.listening);
    rec.start();
  });

  // ---- Over modal dialogs ---------------------------------------------------------------------
  // A dialog opened with showModal() makes everything outside it inert: the panel could not be
  // clicked or typed into, and "close it" could never be said. The pilot (and its cursor) move
  // into the top-most modal dialog while one is open, and back to <body> after.
  const topModal = () => {
    let list = [];
    try { list = [...document.querySelectorAll('dialog[open]')].filter((d) => d.matches(':modal')); } catch (e) { list = []; }
    return list[list.length - 1] || null;
  };
  const rehost = () => {
    const modal = topModal();
    const host = modal || document.body;
    ui.root.classList.toggle('is-in-dialog', Boolean(modal));
    [ui.root, document.querySelector('.wtt-cursor')].filter(Boolean).forEach((x) => {
      if (x.parentElement === host) return;
      const focused = x.contains(document.activeElement);
      host.append(x);
      if (focused) ui.input.focus({ preventScroll: true });
    });
    placeAboveOverlays();
  };
  let rehosting = 0;
  new MutationObserver(() => {
    if (rehosting) return;
    rehosting = requestAnimationFrame(() => { rehosting = 0; rehost(); });
  }).observe(document.body, {
    subtree: true, childList: true, attributes: true, attributeFilter: ['open'],
  });
  // Inside a dialog, the dialog's own "click outside closes" and key handlers must not see the
  // pilot's clicks and typing.
  ['click', 'pointerdown', 'mousedown'].forEach((t) => ui.root.addEventListener(t, (e) => e.stopPropagation()));
  ui.root.addEventListener('keydown', (e) => { if (e.key !== 'Escape') e.stopPropagation(); });

  ui.launcher.addEventListener('click', () => open(ui.panel.hidden));
  ui.close.addEventListener('click', () => {
    if (exec.running() || pending || seq) stopAll();
    open(false);
    ui.launcher.focus();
  });
  ui.form.addEventListener('submit', (e) => { e.preventDefault(); handle(ui.input.value); });
  ui.stop.addEventListener('click', stopAll);
  // Only the visitor's own Esc stops it: "close it" sends a synthetic Escape to the page.
  document.addEventListener('keydown', (e) => {
    if (e.isTrusted && e.key === 'Escape' && (exec.running() || pending || seq)) stopAll();
  });

  // A plan (and any commands queued after it) that continues once the page it opened loads.
  const resume = exec.pendingPlan();
  let queued = null;
  try {
    const q = JSON.parse(sessionStorage.getItem(QUEUE_KEY) || 'null');
    if (q && Date.now() - q.at < 60000 && q.from < q.list.length) queued = q;
    else sessionStorage.removeItem(QUEUE_KEY);
  } catch (e) { sessionStorage.removeItem(QUEUE_KEY); }
  if (resume || queued) {
    open(true);
    const ready = () => [...document.querySelectorAll('main > div')].every((x) => !x.dataset.sectionStatus || x.dataset.sectionStatus === 'loaded');
    const go = async () => {
      if (queued) seq = { i: queued.from - 1, n: queued.list.length };
      const r = resume ? await runSteps(resume, { quiet: Boolean(queued) }) : { status: 'done' };
      if (queued && r.status === 'done') runAll(queued.list, queued.from);
      else if (queued && r.status !== 'navigating') { seq = null; sessionStorage.removeItem(QUEUE_KEY); }
    };
    const wait = (n = 0) => {
      if (ready() || n > 40) go();
      else setTimeout(() => wait(n + 1), 100);
    };
    wait();
  }

  if (SR && settings.handsFree && sessionStorage.getItem(HF_KEY)) startHandsFree({ asked: false });

  window.walkTheTalk = {
    say: handle,
    run: runSteps,
    stop: stopAll,
    open,
    heard,
    handsFree: (on = true) => (on ? startHandsFree() : stopHandsFree()),
  };
  return window.walkTheTalk;
}

init();
