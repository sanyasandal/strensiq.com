/**
 * page-not-found — the 404 page body (live `section.pushdown[data-module=404]`), authored in
 * the code-served /404.html (not a DA document).
 * Schema: stardust/eds-schema/404.json (section `pushdown`: heading, body, cta).
 * Decode tier: template-slotted — the prototype's pushdown > u-py-5 > l-col composition is
 * built as EMPTY slot containers and the authored nodes are MOVED into them by role (EW1).
 *
 * Authoring (one cell, any order the author keeps):
 *   <h1>          headline (the page's single h1)
 *   <p>           body line(s)
 *   <p><strong><a href="/">HOMEPAGE</a></strong></p>
 *                 CTA — decorateButtons() makes it a.button.primary in p.button-wrapper
 */

function slot(className) {
  const div = document.createElement('div');
  div.className = className;
  return div;
}

function isCta(node) {
  if (node.tagName !== 'P') return false;
  if (node.classList.contains('button-wrapper')) return true;
  const links = node.querySelectorAll('a[href]');
  return links.length === 1 && node.textContent.trim() === links[0].textContent.trim();
}

export default function decorate(block) {
  // EW9: re-entrant — a decorated block already carries its composition
  if (block.querySelector(':scope > .pushdown-inner')) return;

  const nodes = [...block.querySelectorAll(':scope > div > div')]
    .flatMap((cell) => [...cell.children]);

  const inner = slot('pushdown-inner');
  const col = slot('pushdown-col');
  const headline = slot('headline');
  const body = slot('body');
  const actions = slot('actions');
  col.append(headline, body, actions);
  inner.append(col);

  nodes.forEach((node) => {
    if (/^H[1-6]$/.test(node.tagName) && !headline.children.length) headline.append(node);
    else if (isCta(node)) actions.append(node);
    else body.append(node);
  });

  [...block.children].forEach((row) => row.remove());
  [headline, body, actions].forEach((s) => {
    if (!s.children.length) s.remove();
  });
  block.append(inner);
}
