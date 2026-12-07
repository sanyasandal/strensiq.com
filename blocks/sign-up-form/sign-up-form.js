/**
 * sign-up-form — the Sitecore Experience Forms block shared by request-a-starter-kit, sign-up,
 * peer-connects and hpp-star (live hpp-dtc-m-next-steps-form / hpp-dtc-m-hpp-patient-support-
 * form; dynamics rows 1, 3–6). REGULATED PII: SUBMISSION IS BLOCKED — the form has no action,
 * no endpoint and never sends (`data-submission="blocked"`; every submit path is prevented).
 * The live client validation is mirrored. Reconstructive (one row per field); schema
 * stardust/eds-schema/getting-started-on-strensiq-request-a-starter-kit.json (the section is a
 * <div> in the prototype — `--map sign-up-form=.hpp-dtc-m-next-steps-form`).
 *
 * Section head = DEFAULT CONTENT before the block, reabsorbed (EW8 — the wrapper's children
 * move, the emptied wrapper goes):
 *   - images (<picture>/<img> paragraphs) → the media column (`.next-steps-media`; the first is
 *     the main image, the rest the brand marks). No image = the one-column centred layout.
 *   - the heading → `.title`; a paragraph reading "* Required" → `.required-text`; the first
 *     other paragraph → `.subtitle`, the rest → `.instructions`
 *
 * Rows — cell 1 = the field kind (a word), cell 2 = the label, cell 3 = the message:
 *   first-name | last-name | email | zip | phone | text
 *              | label <p>                     | invalid message <p> (shown when invalid)
 *   select     | label <p> + <ul> of options   | invalid message <p>
 *   opt-in | age | checkbox
 *              | consent copy: a <strong> term <p> + the copy <p>, or one <p> led by the
 *                <strong> term                 | — (the live "Required" span never shows)
 *   submit     | the button label <p>          | —
 * A field is REQUIRED when its label carries the asterisk the form legend explains ("First
 * name*", "<strong>18 or older*:</strong>"). Rules (attribute-driven, `data-validate`):
 * required text → non-empty; email → address pattern; zip → 5 digits; phone → empty or 10
 * digits (required: 10 digits); select → a real option (not the first, "Select one");
 * checkbox → checked.
 * Text fields pair two per `.form-row` (one column below 992 px), checkboxes stack in
 * `.container-checkbox`, the submit control closes the form.
 *
 * Behaviour: submit (the control, or Enter in a field) → every invalid field gets
 * `.form-control-invalid` + its message shown + focus (the last invalid field keeps it), a
 * required unchecked checkbox's label gets `.form-checkbox-invalid` (#dc3545); valid fields
 * get `.form-control-valid`. Nothing is ever sent.
 *
 * @variants cell 1: first-name | last-name | email | zip | phone | text | select
 * @variants cell 1: opt-in | age | checkbox | submit
 * @ew-exempt metadata — the field-kind word (cell 1) is never displayed
 * @ew-exempt config — select <li>s also render as native <option>s (the list stays, hidden)
 */

const KINDS = {
  'first-name': { name: 'firstName', rule: 'required', autocomplete: 'given-name' },
  'last-name': { name: 'lastName', rule: 'required', autocomplete: 'family-name' },
  email: { name: 'email', rule: 'email', autocomplete: 'email' },
  zip: {
    name: 'zip', rule: 'zip5', autocomplete: 'postal-code', maxlength: 5, inputmode: 'numeric',
  },
  phone: {
    name: 'phone', rule: 'phone10', autocomplete: 'tel', inputmode: 'tel',
  },
  text: { name: 'text', rule: 'required' },
  select: { name: 'iAmA', rule: 'select' },
  'opt-in': { name: 'optIn', rule: 'checked', checkbox: true },
  age: { name: 'ageConfirm', rule: 'checked', checkbox: true },
  checkbox: { name: 'consent', rule: 'checked', checkbox: true },
};

const RULES = {
  required: (input) => input.value.trim() !== '',
  email: (input) => /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/.test(input.value.trim()),
  zip5: (input) => /^\d{5}$/.test(input.value.trim()),
  phone10: (input) => /^\d{10}$/.test(input.value.replace(/\D/g, '')),
  select: (input) => input.selectedIndex > 0,
  checked: (input) => input.checked,
};

let formCount = 0;

function el(tag, className, attrs = {}) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, v));
  return node;
}

function wrap(className, ...nodes) {
  const w = el('div', className);
  w.append(...nodes);
  return w;
}

// a cell's authored elements; a media-led cell folded into one <p> by wrapTextNodes is expanded
function kids(cell) {
  if (!cell) return [];
  const children = [...cell.children];
  if (!children.length && cell.textContent.trim()) {
    // HARNESS-ONLY fallback (EW5): DA always delivers a <p>; move the text nodes, never copy
    const p = el('p');
    p.append(...cell.childNodes);
    return [p];
  }
  if (children.length === 1 && children[0].tagName === 'P'
    && children[0].querySelector('picture, img') && children[0].children.length > 1) {
    return [...children[0].children];
  }
  return children;
}

const mediaOf = (n) => (n.matches('picture, img') ? n : n.querySelector('picture, img'));
const isHeading = (n) => /^H[1-6]$/.test(n.tagName);

function reabsorbHead(block) {
  const wrapper = block.parentElement && block.parentElement.previousElementSibling;
  if (!wrapper || !wrapper.classList.contains('default-content-wrapper')) return [];
  const nodes = [...wrapper.children];
  wrapper.remove();
  return nodes;
}

function buildHead(nodes) {
  const media = [];
  const head = [];
  let subtitle = false;
  nodes.forEach((n) => {
    const m = mediaOf(n);
    if (m && !n.textContent.trim()) {
      media.push(m.closest('picture') || m);
    } else if (isHeading(n)) {
      head.push(wrap('title', n));
    } else if (/^\s*\*\s*required\s*$/i.test(n.textContent)) {
      head.push(wrap('required-text', n));
    } else if (!subtitle) {
      subtitle = true;
      head.push(wrap('subtitle', n));
    } else {
      head.push(wrap('instructions', n));
    }
  });
  return { media, head };
}

function buildField(kind, cells, uid) {
  const spec = KINDS[kind] || KINDS.text;
  const labelNodes = kids(cells[1]);
  const list = labelNodes.find((n) => n.matches('ul, ol'));
  const label = labelNodes.filter((n) => n !== list);
  const message = kids(cells[2]);
  const id = `${uid}-${kind}`;
  const required = label.some((n) => n.textContent.includes('*'));

  if (spec.checkbox) {
    const group = el('div', 'form-group');
    const check = el('div', 'form-check');
    const input = el('input', 'form-check-input', {
      type: 'checkbox', id, name: spec.name, value: 'true',
    });
    if (required) input.dataset.validate = spec.rule;
    const labelEl = el('label', `form-check-label form-check-${kind}`, { for: id });
    // the term (<p><strong>Opt-in:</strong></p>) and the consent copy run as one inline line;
    // a generated space separates the moved paragraphs (no words are added)
    label.forEach((n, i) => {
      if (i) labelEl.append(' ');
      labelEl.append(n);
    });
    check.append(input, labelEl);
    if (message.length) check.append(wrap('field-validation-valid', ...message));
    if (kind === 'age') group.append(wrap('form-check form-check-pr', check));
    else group.append(check);
    return { group, input, inline: false };
  }

  const group = el('div', 'form-group');
  const labelEl = el('label', 'form-label', { for: id });
  labelEl.append(...label);
  let input;
  if (kind === 'select') {
    input = el('select', 'form-control', { id, name: spec.name });
    [...(list ? list.children : [])].forEach((li) => {
      const option = el('option', '', { value: li.textContent.trim() });
      option.textContent = li.textContent.trim();
      input.append(option);
    });
  } else {
    input = el('input', 'form-control', {
      id, name: spec.name, type: 'text', maxlength: String(spec.maxlength || 255),
    });
    if (spec.autocomplete) input.setAttribute('autocomplete', spec.autocomplete);
    if (spec.inputmode) input.setAttribute('inputmode', spec.inputmode);
  }
  const rule = kind === 'phone' && !required ? 'phone10-optional' : spec.rule;
  if (required || kind === 'phone') input.dataset.validate = rule;
  group.append(labelEl, input);
  if (list) {
    const options = wrap('select-options', list);
    options.hidden = true;
    group.append(options);
  }
  if (message.length) {
    const msg = wrap('invalid-feedback', ...message);
    msg.id = `${id}-error`;
    input.setAttribute('aria-describedby', msg.id);
    group.append(msg);
  }
  return { group, input, inline: true };
}

function validate(form) {
  let last = null;
  form.querySelectorAll('[data-validate]').forEach((input) => {
    const rule = input.dataset.validate;
    if (rule === 'checked') {
      const label = input.parentElement.querySelector('label');
      if (label) {
        label.classList.toggle('form-checkbox-invalid', !input.checked);
        label.classList.toggle('form-checkbox-valid', input.checked);
      }
      return;
    }
    const ok = rule === 'phone10-optional'
      ? input.value.trim() === '' || RULES.phone10(input)
      : (RULES[rule] || RULES.required)(input);
    input.classList.toggle('form-control-invalid', !ok);
    input.classList.toggle('form-control-valid', ok);
    input.setAttribute('aria-invalid', String(!ok));
    if (!ok) last = input;
  });
  // the live jQuery validator focuses each invalid field in turn: the last one keeps it
  if (last) last.focus();
}

export default function decorate(block) {
  if (block.querySelector(':scope > .next-steps-container')) return; // EW9

  formCount += 1;
  const uid = `suf${formCount}`;
  const { media, head } = buildHead(reabsorbHead(block));

  const form = el('form', 'sc-form', {
    novalidate: '', 'data-submission': 'blocked', 'aria-label': 'Sign-up form',
  });
  if (head.length) form.append(wrap('form-head', ...head));

  const body = wrap('form-container');
  let row = null;
  let checks = null;
  let submit = null;
  [...block.children].forEach((r) => {
    const cells = [...r.children];
    const kind = (cells[0] ? cells[0].textContent : '').trim().toLowerCase();
    if (kind === 'submit') {
      submit = el('div', 'submit-btn', { role: 'button', tabindex: '0' });
      submit.append(...kids(cells[1]));
      return;
    }
    const field = buildField(kind, cells, uid);
    if (field.inline) {
      checks = null;
      if (!row || row.children.length >= 2) {
        row = wrap('form-row');
        body.append(row);
      }
      row.append(field.group);
    } else {
      row = null;
      if (!checks) {
        checks = wrap('container-checkbox');
        body.append(checks);
      }
      checks.append(field.group);
    }
  });
  if (submit) body.append(wrap('submit-row', submit));
  form.append(body);

  // SUBMISSION BLOCKED (regulated PII): validate like the live form, never send
  const run = (e) => {
    if (e) e.preventDefault();
    validate(form);
  };
  form.addEventListener('submit', run);
  form.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.matches('input.form-control')) run(e);
  });
  if (submit) {
    submit.addEventListener('click', run);
    submit.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') run(e);
    });
  }
  form.addEventListener('change', (e) => {
    if (e.target.matches('.form-check-input[data-validate]') && e.target.checked) {
      const label = e.target.parentElement.querySelector('label');
      if (label && label.classList.contains('form-checkbox-invalid')) {
        label.classList.replace('form-checkbox-invalid', 'form-checkbox-valid');
      }
    }
  });

  const rowEl = wrap('next-steps-row');
  if (media.length) {
    const m = wrap('next-steps-media');
    media.forEach((pic, i) => m.append(wrap(i === 0 ? 'main-image' : 'brands', pic)));
    rowEl.append(m);
    block.classList.add('has-media');
  }
  rowEl.append(form);
  block.replaceChildren(wrap('next-steps-container', rowEl));
}
