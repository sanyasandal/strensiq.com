/**
 * starter-kit — "What's in the STRENSIQ Patient Starter Kit?" (live hpp-dtc-m-starter-kit): the
 * kit photo with 8 hotspot labels on connector lines (>= 992 px; two stacked lists below), each
 * opening a yellow item card over a white 50 % veil. Reconstructive (one row per kit item);
 * schema stardust/eds-schema/getting-started-on-strensiq-request-a-starter-kit.json (the
 * section is a <div> in the prototype — `--map starter-kit=.hpp-dtc-m-starter-kit`).
 *
 * Section head = DEFAULT CONTENT before the block: the <h2> title is reabsorbed into the block's
 * content frame (EW8 — the wrapper's children move, the emptied wrapper goes).
 *
 * Authored rows (DA may flatten them; each row is read by its cells):
 *   - the kit image row: a <picture>/<img> (any cell) → the hotspot area's image
 *   - one row per kit item: cell 1 = the hotspot label <p> | cell 2 = the card title <p> + the
 *     card copy <p>(s) | cell 3 = the side word
 * Items split into two columns in order (first half / second half); their positions over the
 * photo follow the item order (`.hotspot-<n>`, block CSS).
 *
 * Behaviour (live scripts/main.js module 7, ported in the prototype): a hotspot click puts
 * `.boxActive` on it, `.active` on its card, the card container and the area (veil); the card's
 * close control (× drawn in CSS) or Escape removes it. Hotspots are links (href "#") holding the
 * authored label paragraph; the click never navigates.
 *
 * @variants cell 3: left | right (default right) — the label side of the connector line
 * @ew-exempt metadata — the side word (cell 3) is never displayed
 */

const SIDES = ['left', 'right'];

function wrap(className, ...nodes) {
  const w = document.createElement('div');
  w.className = className;
  w.append(...nodes);
  return w;
}

// a cell's authored elements; a media-led cell folded into one <p> by wrapTextNodes is expanded
function kids(cell) {
  if (!cell) return [];
  const children = [...cell.children];
  if (!children.length && cell.textContent.trim()) {
    // HARNESS-ONLY fallback (EW5): DA always delivers a <p>; move the text nodes, never copy
    const p = document.createElement('p');
    p.append(...cell.childNodes);
    return [p];
  }
  if (children.length === 1 && children[0].tagName === 'P'
    && children[0].querySelector('picture, img') && children[0].children.length > 1) {
    return [...children[0].children];
  }
  return children;
}

const mediaOf = (el) => (el.matches('picture, img') ? el : el.querySelector('picture, img'));
const word = (cell) => (cell ? cell.textContent.trim().toLowerCase() : '');

function reabsorbHead(block) {
  const wrapper = block.parentElement && block.parentElement.previousElementSibling;
  if (!wrapper || !wrapper.classList.contains('default-content-wrapper')) return [];
  const nodes = [...wrapper.children];
  wrapper.remove();
  return nodes;
}

function parse(block) {
  const model = { images: [], items: [], head: [] };
  [...block.children].forEach((row) => {
    const cells = [...row.children];
    const nodes = cells.flatMap((c) => kids(c));
    const texty = nodes.filter((n) => !(mediaOf(n) && !n.textContent.trim()));
    if (!texty.length) {
      nodes.forEach((n) => {
        const m = mediaOf(n);
        if (m) model.images.push(m.closest('picture') || m);
      });
      return;
    }
    if (cells.length >= 2) {
      const label = kids(cells[0]);
      const card = kids(cells[1]);
      const side = SIDES.includes(word(cells[2])) ? word(cells[2]) : 'right';
      model.items.push({ label, card, side });
    } else {
      // flattened row (one cell): the first paragraph is the label, the rest the card
      const [first, ...rest] = texty;
      model.items.push({ label: [first], card: rest, side: 'right' });
    }
  });
  return model;
}

export default function decorate(block) {
  if (block.querySelector(':scope > .starter-kit-content')) return; // EW9

  const head = reabsorbHead(block);
  const model = parse(block);

  const area = wrap('starter-kit-area');
  const imgBox = wrap('starter-kit-img-container imgzoom', ...model.images);
  const modal = wrap('starter-kit-modal');
  const close = document.createElement('span');
  close.className = 'close';
  close.setAttribute('role', 'button');
  close.tabIndex = 0;
  close.setAttribute('aria-label', 'Close');
  modal.append(close);

  const half = Math.ceil(model.items.length / 2);
  const cols = [wrap('starter-kit-col'), wrap('starter-kit-col')];
  const buttons = [];
  const entries = [];
  model.items.forEach((item, i) => {
    const btn = document.createElement('a');
    btn.href = '#';
    btn.className = `starter-kit-btns ${item.side}-btn hotspot-${i + 1}`;
    btn.setAttribute('aria-haspopup', 'dialog');
    btn.append(...item.label);
    const entry = wrap('starter-kit-entry');
    const [title, ...copy] = item.card;
    if (title) entry.append(wrap('sk-modal-title', title));
    if (copy.length) entry.append(wrap('sk-modal-content', ...copy));
    cols[i < half ? 0 : 1].append(btn);
    modal.append(entry);
    buttons.push(btn);
    entries.push(entry);
  });

  const closeModal = () => {
    modal.classList.remove('active');
    area.classList.remove('active');
  };
  buttons.forEach((btn, i) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      buttons.forEach((b) => b.classList.remove('boxActive'));
      btn.classList.add('boxActive');
      entries.forEach((d, j) => d.classList.toggle('active', i === j));
      modal.classList.add('active');
      area.classList.add('active');
    });
  });
  close.addEventListener('click', (e) => {
    e.preventDefault();
    closeModal();
  });
  close.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      closeModal();
    }
  });
  block.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('active')) closeModal();
  });

  const dialog = wrap('starter-kit-dialog-container', ...cols.filter((c) => c.children.length), modal);
  area.append(imgBox, wrap('starter-kit-btns-frame', dialog));

  const content = wrap('starter-kit-content');
  if (head.length) content.append(wrap('starter-kit-title', ...head));
  content.append(area);
  block.replaceChildren(content);
}
