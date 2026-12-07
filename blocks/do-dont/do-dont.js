/**
 * do-dont — the DO / DO NOT storage lists of /life-with-strensiq/tips-for-using-strensiq (live
 * #howtostorestrensiq centeredTwoUp): two columns, each led by a "Do" / "Do not" artwork, then
 * icon + text items. Reconstructive (one row per list; built from the capture
 * stardust/current/pages/life-with-strensiq-tips-for-using-strensiq.*, values from the live
 * computed styles at 1440 / 360). The section head (<h2> + intro) stays default content.
 *
 * Authored rows: one row per list —
 *   cell 1 = the list's header artwork (<picture>/<img>, alt "Do" / "Do not"),
 *   cell 2 = the items, each = an icon image paragraph followed by its text paragraph(s)
 *            (an image opens a new item; text before any image becomes an icon-less item).
 * The second item of each list is vertically centred against its icon, as live.
 */

function wrap(className, ...nodes) {
  const w = document.createElement('div');
  w.className = className;
  w.append(...nodes);
  return w;
}

const mediaOf = (el) => (el.matches('picture, img') ? el : el.querySelector('picture, img'));
const imageOnly = (el) => !!mediaOf(el) && !el.textContent.trim();
const picOf = (el) => {
  const m = mediaOf(el);
  return m.closest('picture') || m;
};

export default function decorate(block) {
  if (block.querySelector(':scope > .dd-row')) return; // EW9

  const cols = [...block.children].map((row) => {
    const [headCell, ...itemCells] = [...row.children];
    const col = wrap('dd-col');
    let itemNodes = itemCells.flatMap((c) => [...c.children]);
    let headNodes = headCell ? [...headCell.children] : [];
    if (!itemCells.length) {
      // a one-cell row: the first image is the header, the rest are items
      const first = headNodes.findIndex(imageOnly);
      itemNodes = headNodes.filter((_, i) => i !== first);
      headNodes = first >= 0 ? [headNodes[first]] : [];
    }
    const head = headNodes.find(imageOnly);
    if (head) col.append(wrap('dd-head', picOf(head)));

    let item = null;
    let index = 0;
    itemNodes.forEach((el) => {
      if (imageOnly(el)) {
        index += 1;
        item = wrap(`dd-item dd-item-${index}`, wrap('dd-icon', picOf(el)), wrap('dd-text'));
        col.append(item);
      } else {
        if (!item) {
          index += 1;
          item = wrap(`dd-item dd-item-${index}`, wrap('dd-text'));
          col.append(item);
        }
        item.querySelector('.dd-text').append(el);
      }
    });
    return col;
  }).filter((col) => col.children.length);
  cols.forEach((col, i) => col.classList.add(`dd-col-${i + 1}`));

  block.replaceChildren(wrap('dd-row', ...cols));
}
