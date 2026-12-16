// Planner: turns a chosen target into visible steps for the executor (wtt-actions.js).
// Pure and deterministic; unit-tested. The model picks WHAT; this decides HOW.

const CLOSE = /\b(close|collapse|hide|shut|dismiss|fold)\b/i;
const PAUSE = /\b(pause|stop (the )?(video|playing))\b/i;
const PREV = /\b(prev(ious)?|back|left|earlier)\b/i;

export function verbOf(utterance) {
  if (PAUSE.test(utterance)) return 'pause';
  if (CLOSE.test(utterance)) return 'close';
  return 'open';
}

function revealSteps(page, a, visible, here) {
  if (!a?.via) return [];
  const shown = here && visible?.size ? visible.has(a.id) : a.visible;
  return shown ? [] : [{ do: 'reveal', target: a.via }];
}

/** First required, empty, visitor-fillable field of a form (where the visitor takes over). */
export function nextField(page, form, filled = new Set()) {
  const fields = form.fields.map((id) => page.affordances.find((a) => a.id === id)).filter(Boolean);
  const required = (f) => f.field?.required || /\*\s*:?/.test(f.name);
  return fields.find((f) => !filled.has(f.id) && required(f) && !f.visitorOnly)
    || fields.find((f) => !filled.has(f.id) && !f.visitorOnly && ['field', 'select', 'radio'].includes(f.kind))
    || fields.find((f) => f.visitorOnly && required(f))
    || page.affordances.find((a) => a.id === form.submit)
    || null;
}

/**
 * @param {object} pack
 * @param {object} target from targets.mjs
 * @param {object} ctx { page: current path, utterance, visible: Set of visible ids on the current page, filled: Set }
 * @returns {object[]} steps
 */
export function plan(pack, target, ctx) {
  const idx = pack.__index;
  const page = idx.pages.get(target.page);
  const here = target.page === ctx.page;
  const steps = [];
  if (!here) steps.push({ do: 'navigate', href: target.page, label: idx.titles.get(target.page) || target.page });
  if (target.kind === 'page') {
    if (here) steps.push({ do: 'scroll', to: 'top' });
    return steps;
  }
  const verb = verbOf(ctx.utterance || '');
  if (target.kind === 'passage') {
    const p = page.passages.find((x) => x.id === target.id);
    if (p.via && !p.visible) steps.push({ do: 'reveal', target: p.via });
    steps.push({ do: 'highlight', target: p.id, label: p.heading });
    return steps;
  }
  if (target.kind === 'form') {
    const form = page.forms.find((f) => f.id === target.id);
    steps.push({ do: 'scroll', target: form.id, label: form.name });
    const f = nextField(page, form, here ? ctx.filled : new Set());
    if (f) steps.push({ do: 'focus', target: f.id, label: f.name });
    return steps;
  }
  const a = page.affordances.find((x) => x.id === target.id);
  if (!a) return steps;
  steps.push(...revealSteps(page, a, ctx.visible, here));
  const t = a.id;
  switch (a.kind) {
    case 'toggle':
    case 'dialog':
      steps.push({ do: verb === 'close' ? 'collapse' : 'expand', target: t, label: a.name });
      break;
    case 'menu': steps.push({ do: 'hover', target: t, label: a.name }); break;
    case 'tab': steps.push({ do: 'select', target: t, label: a.name }); break;
    case 'option': steps.push({ do: 'choose', target: t, label: a.name }); break;
    case 'video': steps.push({ do: verb === 'pause' ? 'pause' : 'play', target: t, label: a.name }); break;
    case 'scroller':
    case 'slider':
      steps.push({
        do: 'drag', target: t, direction: PREV.test(ctx.utterance || '') ? 'prev' : 'next', label: a.name,
      });
      break;
    case 'anchor': steps.push({ do: 'click', target: t, label: a.name }); break;
    case 'link':
      steps.push({ do: 'highlight', target: t, label: a.name });
      steps.push({
        do: 'navigate', href: a.href, target: t, label: a.name,
      });
      break;
    case 'field':
    case 'select':
    case 'radio':
    case 'submit':
      steps.push({ do: 'focus', target: t, label: a.name });
      break;
    case 'checkbox':
      steps.push(a.visitorOnly ? { do: 'focus', target: t, label: a.name } : { do: verb === 'close' ? 'uncheck' : 'check', target: t, label: a.name });
      break;
    default:
      steps.push(a.visitorOnly ? { do: 'focus', target: t, label: a.name } : { do: 'click', target: t, label: a.name });
  }
  return steps;
}

/**
 * Steps that fill a form: values first, then the visitor's turn on what is left. A request that
 * filled one field ("phone 617 555 1234") ends there: moving the cursor to another field
 * would look like the pilot went somewhere else.
 */
export function fillSteps(page, form, values, choices, filled = new Set()) {
  const steps = [{ do: 'scroll', target: form.id, label: form.name }];
  const done = new Set(filled);
  let now = 0;
  form.fields.forEach((id) => {
    const a = page.affordances.find((x) => x.id === id);
    if (!a || a.visitorOnly) return;
    if (a.kind === 'field' && values[id]) { steps.push({ do: 'fill', target: id, value: values[id], label: a.name }); done.add(id); now += 1; }
    if (['select', 'radio'].includes(a.kind) && choices[id]) { steps.push({ do: 'choose', target: id, option: choices[id], label: a.name }); done.add(id); now += 1; }
  });
  const next = now === 1 ? null : nextField(page, form, done);
  if (next) steps.push({ do: 'focus', target: next.id, label: next.name });
  return steps;
}
