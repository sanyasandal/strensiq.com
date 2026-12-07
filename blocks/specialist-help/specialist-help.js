/**
 * specialist-help — "Specialists who can help with HPP": a two-up grid of specialist types,
 * each an icon beside a condensed name and a one-line description (live
 * .hpp-dtc-specialist-help .two-cols-hpp). The section's <h2> + intro paragraphs stay default
 * content (section style `specialists`, templates/article/article.css). Reconstructive
 * (prototype what-is-hpp #specialistswhocanhelp).
 *
 * Authored rows: one row per specialist — cell 1 = the icon (<picture>/<img>), cell 2 = the name
 * (<h3>) + the description <p>. Rows are laid out two per line, as live (rows of two; every
 * line after the first carries the live 1rem top padding).
 */

function wrap(className, ...nodes) {
  const w = document.createElement('div');
  w.className = className;
  w.append(...nodes);
  return w;
}

const mediaOf = (el) => (el.matches('picture, img') ? el : el.querySelector('picture, img'));

export default function decorate(block) {
  if (block.querySelector(':scope > .two-cols-hpp')) return; // EW9

  const items = [...block.children].map((row) => {
    const nodes = [...row.querySelectorAll(':scope > div > *')];
    const media = nodes.map(mediaOf).find(Boolean);
    const pic = media ? media.closest('picture') || media : null;
    const text = nodes.filter((el) => !(pic && el.contains(pic)) && el.textContent.trim());
    const item = wrap('hpp-flex');
    if (pic) item.append(wrap('hpp-image', pic));
    item.append(wrap('content', ...text));
    return item;
  }).filter((item) => item.textContent.trim() || item.querySelector('picture, img'));

  const lines = [];
  for (let i = 0; i < items.length; i += 2) {
    const line = wrap(`two-cols-hpp${i ? ' two-cols-next' : ''}`, ...items.slice(i, i + 2));
    lines.push(line);
  }
  if (items.length) items[items.length - 1].classList.add('hpp-flex-last');
  block.replaceChildren(...lines);
}
