/**
 * card-grid — the live resources card grid (`.cards-container` of `.hpp-dtc-m-card`s): white
 * bordered cards, each a logo/photo on top, an optional condensed title, a line of copy and an
 * outlined CTA. Reconstructive; built from the resources capture + live computed styles (no
 * prototype — stardust/eds-conversion-log-listing.md § card-grid).
 * Layout: 1 column (cards 330 px, centred) below 768 px, 2 from 768 px, 3 from 992 px; the
 * `two-up` variant stays at 2 (the advocacy grid, 770 px wide, taller cards). No negative
 * gutters: the grid never overflows the viewport (the live Bootstrap row does by 15 px).
 *
 * Authored rows — one row per card (a flattened single cell is segmented on the images):
 *   - the card image (<picture>/<img>) → `.card-image`
 *   - an optional title heading (<h3>) → `.card-title` (the authored heading inherits)
 *   - copy <p>(s) → `.card-text`
 *   - a <p> holding only the CTA link (plain <a> — the outlined card button is this block's
 *     own look, not the site button) → `.card-cta`; a PDF link gets the download arrow, an
 *     off-site link the right arrow (by href)
 *   - optional variant cell (one or more words) → classes on the card
 *
 * @variants block class: two-up (default: the 3-up grid)
 * @variants cell 3: logo | medium | wide (default none) — logo = the padded light-ground logo
 *   image; medium / wide = the live soft-bones / global-genes copy measure (84 % / 88 %,
 *   16/26 px below 768); words may combine ("logo medium")
 * @ew-exempt metadata — the variant cell (cell 3) is never displayed
 */

const VARIANTS = ['logo', 'medium', 'wide'];
const HEADING = /^H[1-6]$/;

function wrap(className, ...nodes) {
  const w = document.createElement('div');
  w.className = className;
  w.append(...nodes);
  return w;
}

// The authored elements of one container, wrapTextNodes undone (#104).
function nodesOf(scope) {
  const out = [];
  scope.querySelectorAll(':scope > div').forEach((cell) => {
    let kids = [...cell.children];
    if (kids.length === 1 && kids[0].tagName === 'P' && kids[0].querySelector('picture, img')
      && kids[0].children.length > 1) {
      kids = [...kids[0].children];
    }
    if (kids.length) {
      out.push(...kids);
    } else if (cell.textContent.trim()) {
      // HARNESS-ONLY fallback (EW5): DA always delivers a <p>; move the text nodes, never copy
      const p = document.createElement('p');
      p.append(...cell.childNodes);
      out.push(p);
    }
  });
  return out;
}

const mediaOf = (el) => (el.matches('picture, img') ? el : el.querySelector('picture, img'));
const isCta = (el) => {
  const a = el.matches('a') ? el : el.querySelector('a[href]');
  return a && el.textContent.trim() === a.textContent.trim() ? a : null;
};
const variantWords = (el) => {
  const words = el.textContent.trim().toLowerCase().split(/\s+/);
  return words.length && words.every((w) => VARIANTS.includes(w)) && !el.querySelector('a, img')
    ? words : null;
};

function classify(nodes) {
  const cards = [];
  let card = null;
  const fresh = () => ({
    media: null, title: null, text: [], cta: [], variants: [], config: [],
  });
  nodes.forEach((el) => {
    const media = mediaOf(el);
    if (media && !el.textContent.trim()) {
      // a new image after copy or a CTA opens the next card (flattened content)
      if (!card || card.media || card.text.length || card.cta.length) {
        card = fresh();
        cards.push(card);
      }
      card.media = media.closest('picture') || media;
      return;
    }
    if (!card) {
      card = fresh();
      cards.push(card);
    }
    const words = el.matches('p') ? variantWords(el) : null;
    if (words) {
      card.variants.push(...words);
      card.config.push(el);
    } else if (!card.title && HEADING.test(el.tagName)) {
      card.title = el;
    } else if (el.matches('p') && isCta(el)) {
      card.cta.push(el);
    } else {
      card.text.push(el);
    }
  });
  return cards;
}

export default function decorate(block) {
  if (block.querySelector(':scope > .card-grid-cards')) return; // EW9

  const rows = [...block.children];
  // one row per card when every row carries an image; else one flat list, segmented
  const perRow = rows.length > 1 && rows.every((r) => r.querySelector('picture, img'));
  const cards = perRow
    ? rows.flatMap((r) => classify(nodesOf(r)))
    : classify(rows.flatMap((r) => nodesOf(r)));

  const list = wrap('card-grid-cards');
  cards.forEach((c) => {
    const body = wrap('card-body');
    if (c.title) body.append(wrap('card-title', c.title));
    if (c.text.length) body.append(wrap('card-text', ...c.text));
    if (c.cta.length) {
      const cta = wrap('card-cta', ...c.cta);
      const href = c.cta[0].querySelector('a')?.getAttribute('href') || '';
      if (/\.pdf(?:$|[?#])/i.test(href)) cta.classList.add('card-cta-download');
      else if (/^https?:/i.test(href) && !href.includes(window.location.host)) {
        cta.classList.add('card-cta-external');
      }
      body.append(cta);
    }
    const card = wrap('card');
    if (c.media) card.append(wrap('card-image', c.media));
    card.append(body);
    [...new Set(c.variants)].forEach((v) => card.classList.add(`card-${v}`));
    c.config.forEach((el) => el.remove());
    list.append(wrap('card-col', card));
  });

  block.replaceChildren(list);
}
