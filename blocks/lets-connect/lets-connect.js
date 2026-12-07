/**
 * lets-connect — the home "Let's Connect / Which best describes you?" quiz (live
 * hpp-dtc-lets-connect): step 1 picks a card, step 2 toggles that card's options, RESULTS
 * shows the recommendations, a testimonial and the Peer Connects form. The live
 * recommendation copy lives in the source JS (scripts/main.js stepOneCard / nextBtn /
 * prevBtn / step2Card); here every string is an authored row and the state machine only
 * shows / hides authored nodes. Reconstructive, interactive (#28); schema
 * stardust/eds-schema/index.json, section hpp-dtc-lets-connect. The form is
 * SUBMISSION-BLOCKED (regulated PII, dynamics #2 / A1): client validation only.
 *
 * Section head = DEFAULT CONTENT before the block, reabsorbed into the title slot (EW8):
 *   h4 eyebrow ("LET'S CONNECT") · h1 step-1 title · h2 "(CHECK ALL THAT APPLY)" ·
 *   p step-2 title ("I WOULD LIKE TO...")
 *
 * Rows — cell 1 is the row key, the other cells are read by role:
 *   controls      | p BACK · p NEXT · p RESULTS
 *   card          | icon img + description p | h3 = the results heading for this card
 *   <kind>        | option p | recommendation: h4, p copy, [p > strong > a CTA], [p form
 *                   instructions] | testimonial: img, p quote, p attribution
 *                   (option rows follow their card; kind = the recommendation shown)
 *   multi         | p form instructions | testimonial — used when 2+ options are picked
 *   results       | h2 ("We recommend THAT YOU…")
 *   text / select / checkbox | p label (select: + ul of options) | [p required message]
 *
 * Results rules (ported from the source JS): each picked option shows its recommendation
 * (in kind order event · peer-connects · onesource · starter-kit); one pick shows its own
 * testimonial + instructions, 2+ picks the card's `multi` row; a lone `event` pick hides the
 * form; the first separator shows only when the event option and the option before it are
 * both picked (the other two always show, as live).
 *
 * @variants cell 1: controls | card | multi | results | text | select | checkbox
 * @variants cell 1: event | peer-connects | onesource | starter-kit
 * @ew-exempt metadata — the row-key cell (cell 1) is never displayed
 * @ew-exempt config — select <li>s also render as native <option>s (the list stays, hidden)
 */

const KINDS = ['event', 'peer-connects', 'onesource', 'starter-kit'];
const FIELDS = ['text', 'select', 'checkbox'];

const asset = (file) => `${(window.hlx && window.hlx.codeBasePath) || ''}/blocks/lets-connect/${file}`;

function el(tag, className, attrs = {}) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, v));
  return node;
}

function wrap(nodes, className, attrs) {
  const w = el('div', className, attrs);
  w.append(...[].concat(nodes).filter(Boolean));
  return w;
}

function img(file, alt = '', className = '') {
  const i = el('img', className, { src: asset(file), alt });
  i.loading = 'lazy';
  return i;
}

// a cell's authored elements; a media-led cell folded into one <p> by wrapTextNodes is expanded
function kids(cell) {
  if (!cell) return [];
  const out = [];
  const children = [...cell.children];
  if (!children.length && cell.textContent.trim()) {
    // HARNESS-ONLY fallback (EW5): a bare-text cell — move its text nodes into a <p>
    const p = el('p');
    p.append(...cell.childNodes);
    return [p];
  }
  children.forEach((k) => {
    if (k.tagName === 'P' && k.querySelector('picture, img') && k.children.length > 1) {
      out.push(...k.children);
    } else out.push(k);
  });
  return out;
}

function mediaOf(node) {
  if (node.matches('picture, img')) return node.closest('picture') || node;
  if (node.textContent.trim()) return null;
  return node.querySelector('picture') || node.querySelector('img');
}

const isHeading = (n) => /^H[1-6]$/.test(n.tagName);
const isCta = (n) => n.tagName === 'P' && n.querySelector('a')
  && n.textContent.trim() === n.querySelector('a').textContent.trim();

function testimonialOf(cell) {
  const nodes = kids(cell);
  if (!nodes.length) return null;
  const media = [];
  const texts = [];
  nodes.forEach((n) => {
    const m = mediaOf(n);
    if (m) media.push(m);
    else texts.push(n);
  });
  const [quote, author, ...rest] = texts;
  const q = el('div', 'question');
  if (media.length) q.append(wrap(media, 'quote-photo'));
  const text = wrap([], 'text');
  if (quote) text.append(wrap(quote, 'quote'));
  if (author) text.append(wrap(author, 'autor'));
  text.append(...rest);
  q.append(text);
  q.hidden = true;
  return q;
}

function pressable(node, handler) {
  node.setAttribute('role', 'button');
  node.tabIndex = 0;
  node.addEventListener('click', (e) => {
    if (e.target.closest('a')) return;
    handler(e);
  });
  node.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handler(e);
    }
  });
}

function slug(text) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'field';
}

function buildField(field, uid) {
  const { type, cells } = field;
  const labelNodes = kids(cells[0]);
  const list = labelNodes.find((n) => n.tagName === 'UL' || n.tagName === 'OL');
  const label = labelNodes.filter((n) => n !== list);
  const message = kids(cells[1]);
  const name = slug((label[0] && label[0].textContent) || type).slice(0, 40);
  const id = `lc-${uid}-${name}`;
  const required = message.length > 0;
  const group = el('div', 'form-group');

  if (type === 'checkbox') {
    const check = el('div', 'form-check');
    const input = el('input', 'form-check-input', {
      type: 'checkbox', id, name, value: 'true', 'aria-labelledby': `${id}-label`,
    });
    input.required = required;
    const labelWrap = wrap(label, 'form-check-label', { id: `${id}-label` });
    labelWrap.addEventListener('click', (e) => {
      if (e.target.closest('a')) return;
      input.checked = !input.checked;
      input.dispatchEvent(new Event('change', { bubbles: true }));
    });
    check.append(input, labelWrap);
    if (message.length) check.append(wrap(message, 'field-validation-valid'));
    group.append(check);
    return {
      group, input, required, inline: false,
    };
  }

  const labelWrap = wrap(label, type === 'select' ? 'form-label' : 'form-label-text', { id: `${id}-label` });
  let input;
  if (type === 'select') {
    input = el('select', 'form-control', { id, name, 'aria-labelledby': `${id}-label` });
    input.append(el('option'));
    if (list) {
      [...list.children].forEach((li) => {
        const option = el('option', '', { value: li.textContent.trim() });
        option.textContent = li.textContent.trim();
        input.append(option);
      });
    }
  } else {
    input = el('input', 'form-control', {
      type: 'text', id, name, value: '', 'aria-labelledby': `${id}-label`,
    });
  }
  input.required = required;
  group.append(labelWrap, input);
  if (list) group.append(wrap(list, 'select-options', { hidden: '' }));
  if (message.length) group.append(wrap(message, 'invalid-feedback'));
  return {
    group, input, required, inline: true,
  };
}

function buildForm(fields, instructions, uid) {
  const form = el('form', 'lc-form', { novalidate: '', 'data-submission': 'blocked' });
  form.append(instructions);
  const body = el('div', 'form-container');
  const built = fields.map((f) => buildField(f, uid));
  let row = null;
  built.forEach((b) => {
    if (b.inline) {
      if (!row || row.children.length >= 2) {
        row = el('div', 'form-row');
        body.append(row);
      }
      row.append(b.group);
    } else {
      row = null;
      body.append(b.group);
    }
  });
  const submitGroup = el('div', 'form-group');
  const submit = el('input', 'btn-submit', { type: 'submit', value: 'Submit' });
  submitGroup.append(wrap(submit, 'd-flex'));
  body.append(submitGroup);
  form.append(body);

  const check = (b) => {
    const ok = !b.required || (b.input.type === 'checkbox' ? b.input.checked : b.input.value.trim() !== '');
    b.input.classList.toggle('form-control-invalid', !ok);
    b.group.classList.toggle('is-invalid', !ok);
    return ok;
  };
  built.forEach((b) => {
    b.input.addEventListener(b.input.type === 'text' ? 'input' : 'change', () => {
      if (b.group.classList.contains('is-invalid')) check(b);
    });
  });
  // submission blocked (regulated PII): validate like the live form, never send
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    built.map(check);
  });
  return form;
}

function parse(block) {
  const model = {
    controls: [],
    paths: [],
    results: [],
    fields: [],
    leftovers: [],
  };
  let path = null;
  [...block.children].forEach((row) => {
    const cells = [...row.children];
    const key = (cells[0] ? cells[0].textContent : '').trim().toLowerCase();
    const rest = cells.slice(1);
    if (key === 'controls') {
      model.controls.push(...rest.flatMap(kids));
    } else if (key === 'card') {
      const nodes = rest.flatMap(kids);
      path = {
        media: [],
        text: [],
        info: [],
        options: [],
        multi: null,
      };
      nodes.forEach((n) => {
        const m = mediaOf(n);
        if (m) path.media.push(m);
        else if (isHeading(n)) path.info.push(n);
        else path.text.push(n);
      });
      model.paths.push(path);
    } else if (KINDS.includes(key) && path) {
      const rec = kids(rest[1]);
      const heading = rec.filter(isHeading);
      const ctas = rec.filter(isCta);
      const texts = rec.filter((n) => !isHeading(n) && !isCta(n));
      path.options.push({
        kind: key,
        label: kids(rest[0]),
        heading,
        copy: texts.slice(0, 1),
        instructions: texts.slice(1),
        ctas,
        testimonial: testimonialOf(rest[2]),
      });
    } else if (key === 'multi' && path) {
      path.multi = { instructions: kids(rest[0]), testimonial: testimonialOf(rest[1]) };
    } else if (key === 'results') {
      model.results.push(...rest.flatMap(kids));
    } else if (FIELDS.includes(key)) {
      model.fields.push({ type: key, cells: rest });
    } else {
      model.leftovers.push(...cells.flatMap(kids));
    }
  });
  return model;
}

let instances = 0;

export default async function decorate(block) {
  if (block.querySelector(':scope > .lc-container')) return; // re-entrant (EW9)
  instances += 1;
  const uid = instances;
  const model = parse(block);

  // ---- section head (default content) → title slot (EW8)
  const head = [];
  const wrapper = block.parentElement && block.parentElement.previousElementSibling;
  if (wrapper && wrapper.classList.contains('default-content-wrapper')) {
    head.push(...wrapper.children);
    wrapper.remove();
  }
  const h1 = head.find((n) => n.tagName === 'H1') || head.find(isHeading);
  const h1At = head.indexOf(h1);
  const eyebrow = head.filter((n, i) => isHeading(n) && i < h1At);
  const secondary = head.filter((n, i) => isHeading(n) && i > h1At);
  const stepTwoTitle = head.filter((n) => !isHeading(n));
  const mainTitle = wrap([h1, ...stepTwoTitle.map((p) => wrap(p, 'step-2-title'))], 'lc-main-title');
  const secondaryWrap = wrap(secondary, 'lc-secondary-title invisible');
  const title = wrap([wrap(eyebrow, 'lc-eyebrow'), mainTitle, secondaryWrap], 'lc-title');

  // ---- step controls
  const [backP, nextP, resultsP, ...extraControls] = model.controls;
  const prev = el('div', 'lc-button prev invisible', { 'data-action': 'prev' });
  prev.append(wrap(img('arrow-left.svg'), 'btn-icon left'), wrap(backP, 'lc-label'));
  const next = el('div', 'lc-button next', { 'data-action': 'next', 'aria-disabled': 'true' });
  next.append(
    wrap([wrap(nextP, 'label-next'), wrap(resultsP, 'label-results')], 'lc-label'),
    wrap(img('arrow-right.svg'), 'btn-icon right'),
  );
  const slidePagination = wrap([prev, next], 'lc-slide-pagination');
  const jump = el('a', 'jumpbtn active desktop-jumpbtn home-jump-button', { href: '#quiz' });
  jump.append(img('jump-btn-white.svg', 'Jump Btn'));

  // ---- step 1 cards + step 2 option groups
  const stepOne = el('div', 'lc-cards step-1', { id: 'quiz' });
  const groups = [];
  model.paths.forEach((p, i) => {
    const card = el('div', `card card-${i + 1}`);
    card.append(
      wrap(wrap(p.media, 'card-img'), 'card-icon'),
      wrap(p.text, 'description'),
    );
    p.card = card;
    stepOne.append(card);
    const group = el('div', 'lc-cards step-2', { 'data-path': String(i) });
    p.options.forEach((o) => {
      const option = el('div', 'card');
      const check = wrap(el('span', 'circle'), 'check');
      option.append(wrap(o.label, 'description'), check);
      o.el = option;
      group.append(option);
    });
    p.group = group;
    groups.push(group);
  });

  // ---- step 3: recommendations, form, testimonial
  const infoTitles = model.paths.map((p) => wrap(p.info, 'info-title', { hidden: '' }));
  const intro = wrap([
    wrap(infoTitles, 'intro-info-title'),
    wrap(model.results.filter(isHeading), 'intro-title'),
    ...model.results.filter((n) => !isHeading(n)),
  ], 'intro');
  const instructions = wrap([], 'instructions');
  const message = el('div', 'message d-flex');
  model.paths.forEach((p) => {
    const rec = el('div', 'recommendations', { hidden: '' });
    p.dividers = [0, 1, 2].map(() => el('div', 'rec-divider', { 'aria-hidden': 'true' }));
    KINDS.forEach((kind, k) => {
      p.options.filter((o) => o.kind === kind).forEach((o) => {
        const item = wrap([
          wrap([img('square-item.png', '', 'square'), wrap(o.heading, 'intro-subtitle')], 'd-flex'),
          wrap(o.copy, 'intro-subtitle-content'),
        ], `rec-item ${kind}`, { hidden: '' });
        if (o.ctas.length) item.append(wrap(o.ctas, 'rec-actions'));
        o.item = item;
        rec.append(item);
      });
      if (k < 3) rec.append(p.dividers[k]);
    });
    p.rec = rec;
    intro.append(rec);
    const sets = [...p.options, p.multi].filter(Boolean);
    sets.forEach((s) => {
      s.instructionEl = s.instructions.length ? wrap(s.instructions, 'instruction', { hidden: '' }) : null;
      if (s.instructionEl) instructions.append(s.instructionEl);
      if (s.testimonial) message.append(s.testimonial);
    });
  });
  const form = buildForm(model.fields, instructions, uid);
  const content = wrap(form, 'content');
  const result = wrap([wrap([intro, content], 'form'), message], 'lc-result step-3', { id: 'quiz-result' });

  const dots = [1, 2].map((n) => {
    const a = el('a', 'pagination');
    a.append(el('span', `circle dot-${n}${n === 1 ? ' dot-selected' : ''}`, { 'data-step': String(n) }));
    return a;
  });
  const pagination = wrap(dots, 'lc-pagination');

  const container = wrap([
    slidePagination, jump, title, stepOne, ...groups, result, pagination,
  ], 'lc-container');
  if (extraControls.length || model.leftovers.length) {
    container.append(wrap([...extraControls, ...model.leftovers], 'lc-leftovers'));
  }
  block.replaceChildren(container);

  // ---- state machine (source: stepOneCard / nextBtn / prevBtn / step2Card)
  const state = {
    step: 1,
    path: -1,
    picked: [],
  };
  const setNext = (enabled) => next.setAttribute('aria-disabled', enabled ? 'false' : 'true');
  const setDot = (n) => dots.forEach((d, i) => d.firstElementChild.classList.toggle('dot-selected', i === n - 1));

  const pickCard = (i) => {
    state.path = i;
    model.paths.forEach((p, j) => {
      p.card.classList.toggle('selected', j === i);
      p.card.setAttribute('aria-pressed', String(j === i));
    });
    setNext(true);
  };

  const toggleOption = (p, o) => {
    o.el.classList.toggle('active');
    o.el.setAttribute('aria-pressed', String(o.el.classList.contains('active')));
    state.picked = p.options.map((x, k) => (x.el.classList.contains('active') ? k : -1))
      .filter((k) => k >= 0);
    setNext(state.picked.length > 0);
  };

  const showResults = () => {
    const p = model.paths[state.path];
    if (!p) return;
    const picked = state.picked.map((k) => p.options[k]);
    next.classList.add('invisible');
    prev.classList.add('invisible');
    pagination.hidden = true;
    groups.forEach((g) => g.classList.remove('is-active'));
    title.hidden = true;
    stepOne.hidden = true;
    secondaryWrap.classList.add('invisible');
    infoTitles.forEach((t, j) => { t.hidden = j !== state.path; });
    model.paths.forEach((x, j) => { x.rec.hidden = j !== state.path; });
    p.options.forEach((o) => { o.item.hidden = !picked.includes(o); });
    const eventAt = p.options.findIndex((o) => o.kind === 'event');
    p.dividers[0].hidden = !(eventAt > 0 && state.picked.includes(eventAt)
      && state.picked.includes(eventAt - 1));
    p.dividers[1].hidden = false;
    p.dividers[2].hidden = false;
    const source = picked.length > 1 ? p.multi : picked[0];
    message.querySelectorAll(':scope > .question').forEach((q) => {
      q.hidden = !source || q !== source.testimonial;
    });
    instructions.querySelectorAll(':scope > .instruction').forEach((n) => {
      n.hidden = !source || n !== source.instructionEl;
    });
    content.hidden = picked.length === 1 && picked[0].kind === 'event';
    result.classList.add('is-active');
    result.scrollIntoView({ behavior: 'smooth', block: 'start' });
    state.step = 3;
  };

  const goNext = () => {
    if (next.getAttribute('aria-disabled') === 'true') return;
    if (state.step === 1) {
      const p = model.paths[state.path];
      if (!p) return;
      state.picked = [];
      model.paths.forEach((x) => { x.card.hidden = true; });
      groups.forEach((g, j) => g.classList.toggle('is-active', j === state.path));
      prev.classList.remove('invisible');
      next.classList.add('is-results');
      setNext(false);
      setDot(2);
      mainTitle.classList.add('is-step-2');
      secondaryWrap.classList.remove('invisible');
      state.step = 2;
    } else if (state.step === 2) {
      showResults();
    }
  };

  const goPrev = () => {
    if (state.step !== 2) return;
    model.paths.forEach((x) => { x.card.hidden = false; });
    prev.classList.add('invisible');
    next.classList.remove('is-results');
    setDot(1);
    groups.forEach((g) => g.classList.remove('is-active'));
    mainTitle.classList.remove('is-step-2');
    mainTitle.classList.add('is-returned');
    secondaryWrap.classList.add('invisible');
    state.step = 1;
    pickCard(state.path);
  };

  model.paths.forEach((p, i) => {
    pressable(p.card, () => pickCard(i));
    p.options.forEach((o) => pressable(o.el, () => toggleOption(p, o)));
  });
  pressable(next, goNext);
  pressable(prev, goPrev);
}
