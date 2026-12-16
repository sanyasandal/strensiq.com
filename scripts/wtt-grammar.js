/*
 * Walk the Talk local grammar (tier 0): plain commands that need no model call.
 *   "stop", "cancel"                      -> stop
 *   "scroll down/up", "go to the top/bottom", "page down"
 *   "go back"
 *   "next" / "previous"                   -> the carousel or slider in view
 *   "open|show|expand X", "close|collapse|hide X", "click|press|tap|choose|select X",
 *   "play X", "go to X"                   -> only when X names exactly one control on this page
 *   "type John in first name", "fill first name John and last name Smith", "set ZIP to 10001",
 *   "my email is jane@example.com"         -> fill those fields with exactly those words
 *   "submit", "accept the terms", "add X to cart", "go to cart", "checkout"
 *                                         -> the control the visitor named (asked: true)
 * splitClauses() splits "open the menu and go to videos, then play it" into commands; the pilot
 * runs them one after another on the page each one leaves behind.
 * Anything else (a goal like "how do I request a starter kit") goes to the decision service.
 * Pure: takes the scan result, returns steps. No DOM access, so it is unit-tested in Node.
 */

const clean = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[\u2019']/g, '')
  .replace(/[^a-z0-9 ]+/g, ' ')
  .replace(/\s+/g, ' ')
  .trim();

const FILLER = /^(please |can you |could you |would you |i want to |i d like to |id like to |lets |let s |now |just )+/;
const TAIL = / (please|for me|now|thanks|thank you)$/;

// Speech engines often hear "close" as "clothes", and spell "dialog" in different ways.
const heard = (t) => t.replace(/^(clothes|cloths|clothe|close up|klaus)\b/, 'close')
  .replace(/\bdialogue\b/g, 'dialog').replace(/\bpop ups?\b/g, 'popup');

// "close", "close it", "close dialog", "close the popup", "dismiss this window", "go away", ...
const THING = '(popup|dialog|modal|window|video|overlay|player|lightbox|box|card|image|picture|panel|menu|layer|message|thing|tab)';
const CLOSE_ANY = new RegExp(`^((close|dismiss|hide|shut|exit|collapse|get rid of)( (it|this|that|everything|all|them|this one|that one))?( (the|this|that))?( ${THING})?( (please|now))?|go away|escape|esc|x)$`);
const DIALOG_WORDS = new RegExp(`\\b${THING}\\b`);

const tokens = (s) => clean(s).split(' ').filter((t) => t.length > 1 && !['the', 'a', 'an', 'on', 'of', 'to', 'me', 'my', 'this', 'that', 'section', 'button', 'link', 'menu', 'tab'].includes(t));

/** How well a spoken name matches a control name (0..1). */
export function nameScore(said, name) {
  const a = clean(said);
  const b = clean(name);
  if (!a || !b) return 0;
  if (a === b) return 1;
  const ta = new Set(tokens(a));
  const tb = new Set(tokens(b));
  if (!ta.size || !tb.size) return 0;
  let both = 0;
  ta.forEach((t) => { if (tb.has(t)) both += 1; });
  return both / (ta.size + tb.size - both);
}

const VERBS = [
  [/^(accept|agree( to)?)\b/, 'check'],
  [/^(open|show( me)?|expand|reveal|view|see)\b/, 'open'],
  [/^(close|collapse|hide|shut|dismiss)\b/, 'close'],
  [/^(click|press|tap|hit|push)( on)?\b/, 'click'],
  [/^(choose|select|pick)\b/, 'choose'],
  [/^(uncheck|untick)\b/, 'uncheck'],
  [/^(check|tick)\b/, 'check'],
  [/^(play|watch|start)\b/, 'play'],
  [/^(pause|stop playing)\b/, 'pause'],
  [/^(go to|take me to|navigate to|jump to|open the page)\b/, 'goto'],
  [/^(hover( over)?|point at)\b/, 'hover'],
  [/^(submit|send)\b/, 'click'],
];

// A step the visitor asked for by name: the executor may then press a submit or tick a consent
// box (wtt-actions.js); a control the pilot only inferred stays the visitor's turn.
const asked = (step) => ({ ...step, asked: true });

function stepsFor(verb, a) {
  const t = a.id;
  const pre = a.via ? [{ do: 'reveal', target: a.via }] : [];
  switch (a.kind) {
    case 'toggle':
    case 'dialog':
      if (verb === 'close') return [{ do: 'collapse', target: t }];
      return [...pre, { do: 'expand', target: t }];
    case 'menu': return [...pre, { do: 'hover', target: t }]; // e.g. open the mobile drawer first
    case 'tab': return [...pre, { do: 'select', target: t }];
    case 'video': return [{ do: verb === 'pause' ? 'pause' : 'play', target: t }];
    case 'link':
      if (verb === 'close') return null;
      return [...pre, { do: 'highlight', target: t }, {
        do: 'navigate', href: a.href, target: t, label: a.name,
      }];
    case 'anchor': return [...pre, { do: 'click', target: t }];
    case 'option': return [...pre, { do: 'choose', target: t }];
    case 'radio':
      // one option of a radio group (a size pill): choose it; the group itself: the visitor's turn
      if (a.groupedIn || verb === 'choose') return [...pre, { do: 'choose', target: t, option: a.name }];
      return [...pre, { do: 'focus', target: t }];
    case 'field':
    case 'select':
      return [...pre, { do: 'focus', target: t }];
    case 'submit': return [...pre, asked({ do: 'click', target: t })];
    case 'checkbox': return [...pre, asked({ do: ['close', 'uncheck'].includes(verb) ? 'uncheck' : 'check', target: t })];
    case 'scroller':
    case 'slider': return [{ do: 'drag', target: t, direction: 'next' }];
    case 'button':
      if (verb === 'close' && !/close|dismiss|hide/i.test(a.name)) return null;
      return [...pre, asked({ do: 'click', target: t })];
    default: return null;
  }
}

// ---- forms and shopping ---------------------------------------------------------------------
const CART = /\b(cart|bag|basket|trolley)\b/i;
const ADD = /\b(add|buy)\b/i;
const IT = /^(it|this|that|this one|that one|one|item|the item|this item|product|the product)?$/;

function single(list) {
  const shownAll = list.filter((x) => (x.a || x).visible);
  const pool = shownAll.length ? shownAll : list;
  const inView = pool.filter((x) => (x.a || x).inView);
  if (pool.length === 1) return pool[0];
  if (inView.length === 1) return inView[0];
  return null;
}

/**
 * Submit, cart and checkout commands. undefined: not one of these; null: one of these, but no
 * single control fits (the decision service tries); else the plan.
 */
function shopping(t, affs) {
  const done = (a, verb = 'click') => {
    const steps = stepsFor(verb, a);
    return steps ? { steps, source: 'grammar', label: a.name } : null;
  };
  // "submit", "send it", "submit the form", "send my request"
  if (/^(submit|send)( (it|this|that|the form|form|my (details|request|form|application|answers)))?$/.test(t)) {
    const pick = single(affs.filter((a) => a.kind === 'submit'));
    return pick ? done(pick) : null;
  }
  // "add the blue mug to cart", "add it to my bag", "add to basket"
  const add = /^(add|put) (?:(.+?) )?(?:in|into|to) (?:my |the |your )?(?:shopping )?(cart|bag|basket|trolley)$/.exec(t)
    || /^(add) (?:(.+?) )?to (?:my |the )?order$/.exec(t) || (/^add to (cart|bag|basket)$/.test(t) && ['', 'add', '']);
  if (add) {
    const what = clean(add[2] || '').replace(/^(the|a|an) /, '');
    const btns = affs.filter((a) => ['button', 'submit', 'option'].includes(a.kind) && ADD.test(a.name));
    if (IT.test(what)) { const pick = single(btns); return pick ? done(pick) : null; }
    const said = tokens(what);
    const score = (a) => {
      const item = a.item || '';
      const inItem = said.length && said.every((w) => tokens(item).includes(w)) ? 0.8 : 0;
      return Math.max(inItem, nameScore(what, item), nameScore(what, a.name.replace(/\b(add|to|cart|bag|basket)\b/gi, '')));
    };
    const best = btns.map((a) => ({ a, s: score(a) }))
      .filter((x) => x.s >= 0.5)
      .sort((x, y) => y.s - x.s);
    const top = best.filter((x) => x.s === best[0]?.s);
    const pick = top.length === 1 ? top[0] : single(top);
    if (pick) return done(pick.a);
    // A listing page (product cards are links): open that product, then add it there.
    const links = affs.filter((a) => a.kind === 'link' && !a.external && said.length
      && (nameScore(what, a.name) >= 0.5 || said.every((w) => tokens(a.name).includes(w))));
    const hrefs = [...new Set(links.map((a) => a.href))];
    if (hrefs.length === 1) {
      const link = single(links) || links[0];
      const steps = stepsFor('open', link);
      return steps ? {
        steps, source: 'grammar', label: link.name, then: 'add it to cart',
      } : null;
    }
    return null;
  }
  // "go to cart", "view my bag", "open the basket", "my cart"
  if (/^((go|take me) to|open|show( me)?|view|see|check)? ?(my |the )?(shopping )?(cart|bag|basket|trolley)$/.test(t)) {
    const c = affs.filter((a) => ['link', 'button', 'toggle', 'dialog'].includes(a.kind)
      && (CART.test(a.name) || CART.test(a.href || '')) && !ADD.test(a.name));
    const hrefs = new Set(c.filter((a) => a.kind === 'link').map((a) => a.href));
    const pick = hrefs.size === 1 ? single(c.filter((a) => a.kind === 'link')) || c.find((a) => a.kind === 'link') : single(c);
    return pick ? done(pick, 'open') : null;
  }
  // "checkout", "proceed to checkout", "check out"
  if (/^((go|proceed|continue|take me) to )?(the )?(checkout|check out)( now)?$/.test(t)) {
    const c = affs.filter((a) => ['link', 'button', 'submit'].includes(a.kind) && /\bcheck ?out\b/i.test(a.name));
    const pick = single(c);
    return pick ? done(pick, 'open') : null;
  }
  return undefined;
}

// ---- typing into fields ("type John in first name") -------------------------------------------
// Runs on the raw words (case, "@" and "." kept): a value is exactly what the visitor said.
const FILL_VERB = /^(?:(?:please|can you|could you|now)\s+)*(?:fill(?:\s+in)?(?:\s+out)?|type|enter|put|write|set)\s+(.+?)[\s.!]*$/i;
const MY_FIELD = /^(?:(?:and|also)\s+)?my\s+(.+?)\s+(?:is|=|:)\s+(.+?)[\s.!]*$/i;
const unquote = (v) => v.trim().replace(/^["'“‘]|["'”’]$/g, '').trim();

function fieldFor(said, fields) {
  const want = tokens(said);
  if (!want.length) return null;
  const scored = fields.map((a) => {
    const have = tokens(a.name);
    const subset = want.every((w) => have.includes(w)) ? 0.8 : 0;
    return { a, s: Math.max(nameScore(said, a.name), subset) };
  }).filter((x) => x.s >= 0.75).sort((x, y) => y.s - x.s);
  const top = scored.filter((x) => x.s === scored[0]?.s);
  return top.length === 1 ? top[0].a : null;
}

/** One segment: "John in first name", "first name with John", "first name John". */
function fillSegment(seg, fields) {
  const into = /^(.+?)\s+(?:in|into|as|for)\s+(?:the\s+|my\s+)?(.+?)(?:\s+(?:field|box))?$/i.exec(seg);
  if (into) {
    const a = fieldFor(into[2], fields);
    if (a) return { a, value: unquote(into[1]) };
  }
  const withV = /^(?:the\s+|my\s+)?(.+?)(?:\s+(?:field|box))?\s+(?:with|to|as|=|:)\s+(.+)$/i.exec(seg);
  if (withV) {
    const a = fieldFor(withV[1], fields);
    if (a) return { a, value: unquote(withV[2]) };
  }
  // "first name John": the field's own words first, the value after them
  const words = seg.split(/\s+/);
  for (let n = Math.min(4, words.length - 1); n >= 1; n -= 1) {
    const a = fieldFor(words.slice(0, n).join(' ').replace(/^(the|my)\s+/i, ''), fields);
    if (a) return { a, value: unquote(words.slice(n).join(' ')) };
  }
  return null;
}

function fillCommand(raw, page) {
  const fields = (page?.affordances || []).filter((a) => a.kind === 'field' && (a.visible || a.via));
  if (!fields.length) return null;
  const text = String(raw || '').trim();
  const my = MY_FIELD.exec(text);
  const verb = FILL_VERB.exec(text);
  let pairs = null;
  if (my) {
    const a = fieldFor(my[1], fields);
    if (a && !/^name$/i.test(my[1].trim())) pairs = [{ a, value: unquote(my[2]) }];
  } else if (verb) {
    const segs = verb[1].split(/\s*(?:,|;|\band\b)\s*/i).filter(Boolean);
    const found = segs.map((seg) => fillSegment(seg, fields));
    if (found.length && found.every((x) => x && x.value)) pairs = found;
  }
  if (!pairs) return null;
  const steps = [];
  pairs.forEach(({ a, value }) => {
    const shown = steps.some((x) => x.do === 'reveal' && x.target === a.via);
    if (a.via && !shown) steps.push({ do: 'reveal', target: a.via });
    steps.push(asked({ do: 'fill', target: a.id, value: value.slice(0, 200) }));
  });
  return { steps, source: 'grammar', label: pairs.map((x) => x.a.name).join(', ') };
}

function parseOnce(text, page) {
  let t = text;
  if (!t) return null;
  if (/^(stop|cancel|never ?mind|quit|enough|halt|that s enough|thats enough)$/.test(t)) return { stop: true };
  if (/^(scroll |go |page |move )?(down|lower|further down)( a bit| more)?$/.test(t) || t === 'page down') return { steps: [{ do: 'scroll', to: 'down' }], source: 'grammar' };
  if (/^(scroll |go |page |move )?(up|higher|back up)( a bit| more)?$/.test(t) || t === 'page up') return { steps: [{ do: 'scroll', to: 'up' }], source: 'grammar' };
  if (/^((scroll|go|take me|jump) )?(back )?(to )?(the )?top( of the page)?$/.test(t)) return { steps: [{ do: 'scroll', to: 'top' }], source: 'grammar' };
  if (/^((scroll|go|take me|jump) )?(to )?(the )?(bottom|end)( of the page)?$/.test(t)) return { steps: [{ do: 'scroll', to: 'bottom' }], source: 'grammar' };
  if (/^(go )?back( to the previous page)?$|^previous page$/.test(t)) return { steps: [{ do: 'back' }], source: 'grammar' };
  if (CLOSE_ANY.test(t)) return { steps: [{ do: 'close' }], source: 'grammar' };

  const affs = (page?.affordances || []).filter((a) => a.visible || a.via);
  if (/^(next|next one|next slide|previous|previous one|previous slide|go left|go right)$/.test(t)) {
    const dir = /prev|left/.test(t) ? 'prev' : 'next';
    const inView = affs.filter((a) => (a.kind === 'scroller' || a.kind === 'slider') && a.inView);
    if (inView.length === 1) return { steps: [{ do: 'drag', target: inView[0].id, direction: dir }], source: 'grammar' };
    const btn = affs.filter((a) => a.kind === 'button' && a.inView && nameScore(dir, a.name) >= 0.5);
    if (btn.length === 1) return { steps: [{ do: 'click', target: btn[0].id }], source: 'grammar' };
    return null;
  }

  const shop = shopping(t, affs);
  if (shop !== undefined) return shop;

  let verb = null;
  VERBS.some(([re, v]) => {
    if (!re.test(t)) return false;
    verb = v;
    t = t.replace(re, '').trim();
    return true;
  });
  if (!verb || !t) return null;
  t = t.replace(/^(the|a|an) /, '');
  if (verb === 'goto') {
    // Off-site links, phone numbers and e-mail addresses too: the executor asks before leaving.
    const p = affs.filter((a) => a.kind === 'link' || a.kind === 'anchor');
    const best = p.map((a) => ({ a, s: nameScore(t, a.name) })).sort((x, y) => y.s - x.s);
    if (best[0]?.s >= 0.75 && !(best[1]?.s >= 0.75 && best[1].a.href !== best[0].a.href)) {
      return { steps: stepsFor('open', best[0].a), source: 'grammar', label: best[0].a.name };
    }
    // "go to checkout": often a button, not a link.
    const btns = affs.filter((a) => ['button', 'submit'].includes(a.kind))
      .map((a) => ({ a, s: nameScore(t, a.name) })).filter((x) => x.s >= 0.75);
    if (btns.length === 1 && !best[0]?.s) return { steps: stepsFor('click', btns[0].a), source: 'grammar', label: btns[0].a.name };
    return null;
  }
  const scored = affs.map((a) => ({ a, s: nameScore(t, a.name) }))
    .filter((x) => x.s >= 0.75)
    .sort((x, y) => y.s - x.s || Number(y.a.visible) - Number(x.a.visible));
  // "close the video", "hide this card": no control by that name, so close whatever is open.
  if (verb === 'close' && (!scored.length || scored[0].a.kind === 'link') && DIALOG_WORDS.test(t)) {
    return { steps: [{ do: 'close' }], source: 'grammar' };
  }
  // "play the video", "watch it": the one video on screen.
  if (verb === 'play' && !scored.length && /^(it|this|that|video|the video|this video|that video|movie|clip)$/.test(t)) {
    const vids = affs.filter((a) => a.visible && (a.kind === 'video' || (['dialog', 'button'].includes(a.kind) && /\b(video|play|watch)\b/i.test(a.name))));
    const inView = vids.filter((a) => a.inView);
    const one = inView.length === 1 ? inView[0] : (vids.length === 1 && vids[0]);
    if (one) return { steps: stepsFor('play', one), source: 'grammar', label: one.name };
    return null;
  }
  // "choose 2lb", "select weekly delivery": an option inside a select or radio group.
  if (verb === 'choose' && (!scored.length || scored[0].s < 1)) {
    const opts = affs.filter((a) => ['select', 'radio'].includes(a.kind) && a.options?.length && !a.groupedIn)
      .flatMap((a) => a.options.map((o) => ({ a, o, s: nameScore(t, o) })))
      .filter((x) => x.s >= 0.75 && x.s >= (scored[0]?.s || 0))
      .sort((x, y) => y.s - x.s);
    const best = opts.filter((x) => x.s === opts[0]?.s);
    if (best.length === 1 || (best.length > 1 && new Set(best.map((x) => x.a.id)).size === 1)) {
      const { a, o } = best[0];
      const pre = a.via ? [{ do: 'reveal', target: a.via }] : [];
      return { steps: [...pre, { do: 'choose', target: a.id, option: o }], source: 'grammar', label: o };
    }
  }
  if (!scored.length) {
    // "check the terms", "tick 18 or older": every word said is in one control's long label.
    if (!['check', 'uncheck', 'click', 'choose'].includes(verb)) return null;
    const said = tokens(t);
    const kinds = ['check', 'uncheck'].includes(verb) ? ['checkbox'] : ['button', 'submit', 'option', 'checkbox', 'toggle', 'dialog'];
    const all = affs.filter((a) => kinds.includes(a.kind) && said.length
      && said.every((w) => tokens(a.name).includes(w)));
    const shownAll = all.filter((a) => a.visible);
    const list = shownAll.length ? shownAll : all;
    if (list.length !== 1) return null;
    const steps = stepsFor(verb, list[0]);
    return steps ? { steps, source: 'grammar', label: list[0].name } : null;
  }
  // Same name twice (desktop and mobile copies of a nav): prefer the visible one;
  // a real tie goes to the service.
  const top = scored.filter((x) => x.s === scored[0].s);
  const vis = top.filter((x) => x.a.visible);
  let pick = null;
  if (vis.length === 1) [pick] = vis;
  else if (top.length === 1) [pick] = top;
  // "open Getting started": a menu and its own link share the name; open the menu (it shows
  // where the visitor can go next and never leaves the page).
  const menus = (vis.length ? vis : top).filter((x) => x.a.kind === 'menu');
  if (!pick && verb === 'open' && menus.length === 1) [pick] = menus;
  // "press Request a starter kit": the button, not the footer link that shares its words.
  const pressable = (vis.length ? vis : top).filter((x) => x.a.kind !== 'link');
  if (!pick && ['click', 'choose', 'check'].includes(verb) && pressable.length === 1) [pick] = pressable;
  if (!pick) {
    const sameTarget = new Set(top.map((x) => x.a.href || x.a.kind + x.a.name)).size === 1;
    if (!sameTarget) return null;
  }
  const chosen = (pick || top[0]).a;
  const steps = stepsFor(verb, chosen);
  return steps ? { steps, source: 'grammar', label: chosen.name } : null;
}

/**
 * @param {string} text what the visitor said or typed
 * @param {object} page scan() result for the current page (affordances with visible flags)
 * @returns {{ stop: true } | { steps: object[], source: 'grammar', label?: string,
 *   then?: string } | null} `then`: a follow-up command for the page the steps open
 *   ("add the tote to cart" on a listing: open the tote's page, then "add it to cart").
 */
/**
 * A dropdown's (or radio group's) answer, said plainly: "I am a caregiver", "I'm caregiver",
 * "country: Canada", or just "caregiver" when one visible dropdown has that option and nothing
 * else on the page is called that. Only an exact option name counts (articles aside), so
 * ordinary sentences are not mistaken for an answer.
 * @returns {object|null}
 */
function labelThenOption(text, page) {
  const bare = (x) => ` ${clean(x).replace(/\b(im|i m)\b/g, 'i am').trim()} `
    .replace(/ (a|an|the)(?= )/g, '').replace(/\s+/g, ' ').trim();
  const t = bare(text);
  const affs = page?.affordances || [];
  const groups = affs.filter((a) => ['select', 'radio'].includes(a.kind) && a.options?.length && !a.groupedIn);
  const answer = (a, rest) => a.options.filter((o) => bare(o) === rest || bare(o).replace(/ /g, '') === rest.replace(/ /g, ''));
  let hits = groups.flatMap((a) => {
    const name = bare(a.name);
    if (!name || !t.startsWith(`${name} `)) return [];
    const rest = t.slice(name.length).replace(/^ (is|are)\b/, '').trim();
    return answer(a, rest).map((o) => ({ a, o }));
  });
  if (!hits.length) {
    hits = groups.filter((a) => a.visible).flatMap((a) => answer(a, t).map((o) => ({ a, o })));
    const named = affs.some((a) => !['select', 'radio'].includes(a.kind) && bare(a.name || '') === t);
    if (named) return null;
  }
  if (hits.length !== 1) return null;
  const { a, o } = hits[0];
  const pre = a.via ? [{ do: 'reveal', target: a.via }] : [];
  return { steps: [...pre, { do: 'choose', target: a.id, option: o }], source: 'grammar', label: o };
}

export function parseCommand(text, page) {
  const typed = fillCommand(text, page);
  if (typed) return typed;
  const picked = labelThenOption(text, page);
  if (picked) return picked;
  const said = heard(clean(text).replace(FILLER, '').trim());
  // "press Enroll now": try the words as said first, then without a polite tail ("..., now").
  const bare = said.replace(TAIL, '').trim();
  const first = parseOnce(said, page);
  return first || (bare !== said ? parseOnce(bare, page) : null);
}

// A new command starts here: "..., then", "... and close it", "...; scroll down".
const STARTS = /^(please )?(open|show|expand|reveal|view|see|close|collapse|hide|shut|dismiss|click|press|tap|hit|push|choose|select|pick|uncheck|untick|check|tick|play|watch|pause|go|take me|navigate|jump|hover|scroll|add|put|submit|send|accept|agree|fill|type|enter|move|back|next|previous|buy|proceed|continue|highlight|find|set)\b/;

/**
 * "open the menu and go to videos, then play the first one" -> three commands.
 * "then", "after that", "and then" always split; "and" and commas only before a command verb,
 * so names such as "terms and conditions" or "skull and brain" stay whole.
 * @param {string} text
 * @returns {string[]}
 */
export function splitClauses(text) {
  const hard = String(text || '').trim()
    .split(/\s*[,;.]?\s*\b(?:and then|then|after that|afterwards|and also|followed by)\b[\s,]*/i)
    .map((x) => x.trim())
    .filter(Boolean);
  const out = [];
  hard.forEach((part) => {
    let start = 0;
    const re = /\s*[,;]\s*(?:and\s+)?|\s+and\s+/gi;
    let m = re.exec(part);
    while (m) {
      const after = part.slice(m.index + m[0].length);
      if (m.index > start && STARTS.test(clean(after))) {
        out.push(part.slice(start, m.index).trim());
        start = m.index + m[0].length;
      }
      m = re.exec(part);
    }
    out.push(part.slice(start).trim());
  });
  return out.filter(Boolean);
}
