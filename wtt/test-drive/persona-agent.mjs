// Persona agent: what a synthetic visitor can do next, and the question the choice model
// answers about it. Pure (no browser, no network): unit-tested.

/** Seeded PRNG (mulberry32): the same seed gives the same runs. */
export function mulberry32(seed) {
  let a = seed >>> 0; // eslint-disable-line no-bitwise
  return () => {
    /* eslint-disable no-bitwise */
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    /* eslint-enable no-bitwise */
  };
}

/** Sample an index from (unnormalized) weights. All zero: the first index. */
export function sampleIndex(weights, rand) {
  const total = weights.reduce((s, w) => s + Math.max(0, w), 0);
  if (!(total > 0)) return 0;
  let r = rand() * total;
  for (let i = 0; i < weights.length; i += 1) {
    r -= Math.max(0, weights[i]);
    if (r <= 0) return i;
  }
  return weights.length - 1;
}

const DO = {
  toggle: 'expand', dialog: 'expand', tab: 'select', option: 'choose', button: 'click', anchor: 'click', video: 'play', scroller: 'drag', slider: 'drag',
};

/**
 * What the persona can do now: controls in view, the visible navigation, scrolling, going back,
 * or giving up. Same-target links are merged; form fields and visitor-only controls are left
 * out (personas look for things, they do not submit forms).
 */
export function optionsFor(scan, view, { origin = '', max = 60 } = {}) {
  const out = [];
  const seen = new Set();
  const usable = scan.affordances.filter((a) => a.visible && !a.visitorOnly && !a.contact
    && (a.inView || a.unit === 'header')
    && !['field', 'select', 'radio', 'checkbox', 'submit'].includes(a.kind)
    && a.name);
  usable.forEach((a) => {
    let o;
    if (a.kind === 'link') {
      const k = `link:${a.href}`;
      if (seen.has(k)) return;
      seen.add(k);
      // Only what a visitor sees: the link text, where it sits, and whether it opens a document
      // or another site (icons usually say so). Never the URL: a renamed link must be judged by its words.
      let hint = '';
      if (a.file) hint = ' (opens a document)';
      else if (a.external) hint = ' (opens another website)';
      o = {
        kind: 'navigate', id: a.id, href: a.href, label: `Click the link "${a.name}"${a.unit === 'header' ? ' in the site menu' : ''}${hint}`,
      };
    } else if (a.kind === 'menu') {
      o = { kind: 'hover', id: a.id, label: `Point at the menu "${a.name}" to see what is in it` };
    } else {
      const verb = { toggle: a.state?.expanded ? 'Collapse' : 'Open', dialog: 'Open', tab: 'Open the tab', option: 'Pick', video: 'Play the video', scroller: 'Swipe through', slider: 'Move' }[a.kind] || 'Press';
      o = {
        kind: 'act', do: a.kind === 'toggle' && a.state?.expanded ? 'collapse' : (DO[a.kind] || 'click'), id: a.id, label: `${verb} "${a.name}"${a.context && a.unit !== 'header' ? ` (in "${a.context}")` : ''}`,
      };
    }
    if (seen.has(o.label)) return;
    seen.add(o.label);
    out.push(o);
  });
  const trimmed = out.slice(0, max);
  if (!view.atBottom) trimmed.push({ kind: 'scroll', dir: 1, label: 'Scroll down to see more of this page' });
  if (!view.atTop) trimmed.push({ kind: 'scroll', dir: -1, label: 'Scroll back up' });
  if (view.canBack) trimmed.push({ kind: 'back', label: 'Go back to the previous page' });
  trimmed.push({ kind: 'give-up', label: 'Give up: this site does not seem to help with the task' });
  return trimmed.map((o) => ({ ...o, origin }));
}

/** The System One question for the next move. */
export function personaQuestion(persona, where, options) {
  const labels = options.map((_, i) => `m${i + 1}`);
  return {
    labels,
    state: {
      you_are: persona.persona,
      your_task: persona.task,
      device: persona.device,
      page: `${where.title} (${where.path})`,
      on_screen_now: where.headings.length ? where.headings.join(' | ') : '(no headings on screen)',
      what_you_did_so_far: where.history.length ? where.history.join(' -> ') : '(just arrived)',
    },
    question: {
      type: 'choice',
      instructions: 'Role-play a typical visitor of this website (not an expert, not the site owner), described in you_are, trying to do your_task. '
        + 'Looking only at what is on screen now, choose the move this person would most likely make next to get closer to the task. '
        + 'Give up only when nothing here seems to lead toward the task.',
      criteria: Object.fromEntries(options.map((o, i) => [labels[i], o.label])),
    },
  };
}
