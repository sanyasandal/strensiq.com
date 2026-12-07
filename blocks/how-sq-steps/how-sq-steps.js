/**
 * how-sq-steps — the "how STRENSIQ works in the body" picture steps: one row per step, an
 * illustration on the left and a short bold green statement on the right (one column, centred,
 * below 576 px). Live #howstrensiqworksinthebody `.l-ten.c-ten > .row.my-3` with
 * `.how-strensiq-works__picture-container` + `.how-strensiq-works__picture-description`
 * (the repeat group of the grey section; its head stays default content). Reconstructive
 * (stardust/eds-schema/what-is-strensiq-how-strensiq-works.json § grey, 4 units).
 *
 * Authored rows — one row per step:
 *   - cell 1: the illustration (<picture>/<img>)
 *   - cell 2: the statement <p>(s)
 *   - cell 3 (optional, on every row or none): a variant word, empty = default
 * A row may also arrive flattened (one cell holding image, text, image, text …): every image
 * opens a new step, the text after it belongs to that step.
 *
 * @variants cell 3: narrow (default none) — the live `.frees-phosphate` statement, 7 rem side
 *   margins below 768 px instead of 6 rem
 * @ew-exempt metadata — the variant cell (cell 3) is never displayed
 */

const VARIANTS = ['narrow'];

function wrap(className, ...nodes) {
  const w = document.createElement('div');
  w.className = className;
  w.append(...nodes);
  return w;
}

// a cell's authored elements, with the runtime's wrapTextNodes undone (#104)
function cellNodes(cell) {
  let kids = [...cell.children];
  if (kids.length === 1 && kids[0].tagName === 'P' && kids[0].querySelector('picture, img')
    && kids[0].children.length > 1) {
    kids = [...kids[0].children];
  }
  if (!kids.length && cell.textContent.trim()) {
    // HARNESS-ONLY fallback (EW5): DA always delivers a <p>; move the text nodes, never copy
    const p = document.createElement('p');
    p.append(...cell.childNodes);
    kids = [p];
  }
  return kids;
}

const mediaOf = (el) => (el.matches('picture, img') ? el : el.querySelector('picture, img'));
const variantOf = (cell) => {
  const word = cell.textContent.trim().toLowerCase();
  return !cell.querySelector('picture, img, a') && VARIANTS.includes(word) ? word : null;
};

export default function decorate(block) {
  if (block.querySelector(':scope > .steps')) return; // EW9: already decorated

  const steps = [];
  let current = null;
  const open = () => {
    current = { media: [], text: [], variant: null };
    steps.push(current);
  };

  [...block.children].forEach((row) => {
    open();
    [...row.children].forEach((cell, i) => {
      const variant = i >= 2 ? variantOf(cell) : null;
      if (variant) {
        current.variant = variant;
        return;
      }
      cellNodes(cell).forEach((el) => {
        const media = mediaOf(el);
        if (media && !el.textContent.trim()) {
          if (current.media.length || current.text.length) open();
          current.media.push(media.closest('picture') || media);
        } else {
          current.text.push(el);
        }
      });
    });
  });

  const list = wrap('steps');
  steps.filter((s) => s.media.length || s.text.length).forEach((s) => {
    const step = wrap(`step${s.variant ? ` step-${s.variant}` : ''}`);
    if (s.media.length) step.append(wrap('step-media', ...s.media));
    if (s.text.length) step.append(wrap('step-text', ...s.text));
    list.append(step);
  });
  block.replaceChildren(list);
}
