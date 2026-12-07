/**
 * quote-band — portrait + section title + patient/caregiver quote on dark green (live
 * hpp-dtc-life-with on home). Template-slotted (stardust/eds-schema/index.json, section
 * hpp-dtc-life-with): image holder + content column with title, quote and attribution slots.
 *
 * Authoring — ONE cell, flat siblings:
 *   h2           band title ("Life with strensiq")
 *   p            the quote (the opening mark is CSS; the closing ” is authored copy)
 *   p            attribution ("Kara, Caregiver HPP STAR")
 *   img/picture  portrait
 * @variants block class: article (what-is-hpp band, styled by its template) — default = home
 */

function wrap(nodes, className) {
  const w = document.createElement('div');
  w.className = className;
  w.append(...nodes);
  return w;
}

export default async function decorate(block) {
  if (block.querySelector(':scope > .quote-band-content')) return; // re-entrant (EW9)
  const nodes = [];
  block.querySelectorAll(':scope > div > div').forEach((cell) => {
    [...cell.children].forEach((k) => {
      if (k.tagName === 'P' && k.querySelector('picture, img') && k.children.length > 1) {
        nodes.push(...k.children);
      } else nodes.push(k);
    });
  });
  const media = [];
  let heading = null;
  const texts = [];
  nodes.forEach((n) => {
    const isMedia = n.matches('picture, img') || (!n.textContent.trim() && n.querySelector('picture, img'));
    if (isMedia) media.push(n.matches('picture, img') ? (n.closest('picture') || n) : (n.querySelector('picture') || n.querySelector('img')));
    else if (!heading && /^H[1-6]$/.test(n.tagName)) heading = n;
    else texts.push(n);
  });
  const [quote, by, ...rest] = texts;

  const content = [];
  if (heading) content.push(wrap([heading], 'title'));
  if (quote) content.push(wrap([quote], 'description'));
  if (by) content.push(wrap([by], 'quote-by'));
  if (rest.length) content.push(...rest);

  const inner = document.createElement('div');
  inner.className = 'quote-band-content';
  if (media.length) inner.append(wrap(media, 'image-holder'));
  inner.append(wrap(content, 'content'));
  block.replaceChildren(inner);
}
