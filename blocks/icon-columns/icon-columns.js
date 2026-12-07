/**
 * icon-columns — a row of icon-led columns (live hpp-dtc-getting-started on home,
 * hpp-dtc-icons-panel on the article pages). Reconstructive: one authored ROW per column
 * (schema stardust/eds-schema/index.json, section hpp-dtc-getting-started: 2 units of
 * image + h3 + text + CTA).
 *
 * Authoring — one row per column, cells in any split (all elements are read by role):
 *   img/picture   the column icon
 *   h2-h4         the column title
 *   p / ul / ol   the column text (a <ul> = the symptom lists of the article variant)
 *   p > strong>a  the column CTA (primary = the source's outline .cta)
 * A section head (eyebrow / heading / lede above the columns) is DEFAULT CONTENT before the
 * block, styled in place through .icon-columns-container .default-content-wrapper.
 *
 * @variants block class: getting-started | symptoms | conditions (default getting-started look
 *   ships here; the article cluster styles symptoms / conditions in its template CSS)
 */

function wrap(nodes, className) {
  const w = document.createElement('div');
  w.className = className;
  w.append(...nodes);
  return w;
}

function itemsOf(row) {
  const out = [];
  [...row.children].forEach((cell) => {
    const kids = [...cell.children];
    if (!kids.length && cell.textContent.trim()) {
      // HARNESS-ONLY fallback (EW5): a bare-text cell — move its text nodes into a <p>
      const p = document.createElement('p');
      p.append(...cell.childNodes);
      out.push(p);
      return;
    }
    kids.forEach((k) => {
      if (k.tagName === 'P' && k.querySelector('picture, img') && k.children.length > 1) {
        out.push(...k.children);
      } else out.push(k);
    });
  });
  return out;
}

function mediaOf(el) {
  if (el.matches('picture, img')) return el.closest('picture') || el;
  if (el.textContent.trim()) return null;
  return el.querySelector('picture') || el.querySelector('img');
}

export default async function decorate(block) {
  if (block.querySelector(':scope > .icon-columns-content')) return; // re-entrant (EW9)
  const holder = document.createElement('div');
  holder.className = 'content-holder';

  [...block.children].forEach((row) => {
    const items = itemsOf(row);
    if (!items.length) return;
    const media = [];
    const title = [];
    const text = [];
    const actions = [];
    items.forEach((el) => {
      const m = mediaOf(el);
      if (m) media.push(m);
      else if (/^H[1-6]$/.test(el.tagName) && !title.length) title.push(el);
      else if (el.tagName === 'P' && el.querySelector('a')
        && el.textContent.trim() === el.querySelector('a').textContent.trim()) actions.push(el);
      else text.push(el);
    });
    const content = [];
    if (title.length) content.push(wrap(title, 'title'));
    if (text.length) content.push(wrap(text, 'description'));
    if (actions.length) content.push(wrap(actions, 'button-holder'));
    const child = document.createElement('div');
    child.className = 'content-holder-child';
    if (media.length) child.append(wrap(media, 'image-holder'));
    child.append(wrap(content, 'content'));
    holder.append(child);
  });

  const content = wrap([holder], 'icon-columns-content');
  block.replaceChildren(content);
}
