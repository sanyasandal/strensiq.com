/**
 * how-doctor-diagnose — the diagnosis equation under "How a doctor may diagnose HPP": a
 * condensed statement, two illustrated criteria joined by a plus (patient history + low ALP),
 * and an asterisk footnote (live .hpp-dtc-how-doctor-diagnose content-holder). The section's
 * <h2> + intro stay default content (section style `diagnose`, templates/article/article.css).
 * Reconstructive (one row per criterion; prototype what-is-hpp #howitsdiagnosed).
 *
 * Authored rows:
 *   - the statement row: a heading (<h3>) → `.title-holder`
 *   - one row per criterion: cell 1 = the illustration (<picture>/<img>), cell 2 = the caption <p>
 *   - the footnote row: text only, after the criteria → `.warning` (the "*" is drawn in CSS)
 * The plus between two criteria is decorative (CSS background blocks/how-doctor-diagnose/plus.svg).
 * Below 768 px each criterion is a centred image + caption row; the second one is mirrored
 * (caption first), as the live mobile copy.
 */

function wrap(className, ...nodes) {
  const w = document.createElement('div');
  w.className = className;
  w.append(...nodes);
  return w;
}

const mediaOf = (el) => (el.matches('picture, img') ? el : el.querySelector('picture, img'));
const isHeading = (el) => /^H[1-6]$/.test(el.tagName);

export default function decorate(block) {
  if (block.querySelector(':scope > .diagnose-holder')) return; // EW9

  const titles = [];
  const figures = [];
  const notes = [];
  [...block.children].forEach((row) => {
    const nodes = [...row.querySelectorAll(':scope > div > *')];
    const media = nodes.map(mediaOf).find(Boolean);
    if (media) {
      const pic = media.closest('picture') || media;
      const caption = nodes.filter((el) => !el.contains(pic) && el.textContent.trim());
      figures.push({ pic, caption });
    } else if (!figures.length && nodes.some(isHeading)) {
      titles.push(...nodes);
    } else if (figures.length) {
      notes.push(...nodes);
    } else {
      titles.push(...nodes);
    }
  });

  const holder = wrap('main-content-holder');
  if (titles.length) holder.append(wrap('title-holder', ...titles));

  if (figures.length) {
    const rowEl = wrap('images-row');
    figures.forEach(({ pic, caption }, i) => {
      if (i) rowEl.append(wrap('figure-plus', wrap('plus-image')));
      const inner = wrap('figure-inner', wrap('figure-img', pic));
      if (caption.length) inner.append(wrap('figure-caption', ...caption));
      rowEl.append(wrap(`figure-item figure-item-${i + 1}`, inner));
    });
    holder.append(wrap('images-holder', rowEl));
  }

  if (notes.length) holder.append(wrap('warning', ...notes));
  block.replaceChildren(wrap('diagnose-holder', holder));
}
