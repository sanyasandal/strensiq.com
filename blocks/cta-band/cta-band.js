/**
 * cta-band — the green full-width call-to-action band ("LOOKING FOR HPP RESOURCES?"): a yellow
 * condensed heading, a line of white copy and one white outline CTA (live
 * hpp-dtc-looking-for-resources). Template-slotted (prototype what-is-hpp
 * .hpp-dtc-looking-for-resources).
 *
 * Authored rows (one flat node list): the heading (<h2>), the copy <p>(s), the CTA
 * <p><em><a></a></em></p> (secondary = the live white outline .cta__white). Line breaks in the
 * copy are the live responsive ones: the first shows from 992 px, the second only 992–1199 px.
 *
 * @variants block class: strensiq (default: the resources band)
 */

function wrap(className, ...nodes) {
  const w = document.createElement('div');
  w.className = className;
  w.append(...nodes);
  return w;
}

const isHeading = (el) => /^H[1-6]$/.test(el.tagName);
const isCta = (el) => {
  const a = el.querySelector('a');
  if (!a) return false;
  return el.textContent.trim() === a.textContent.trim()
    && (a.classList.contains('button') || !!el.querySelector(':scope > :is(strong, em) a'));
};

export default function decorate(block) {
  if (block.querySelector(':scope > .cta-content')) return; // EW9

  const nodes = [...block.querySelectorAll(':scope > div > div > *')];
  const heading = nodes.find(isHeading);
  const ctas = nodes.filter((el) => el !== heading && isCta(el));
  const copy = nodes.filter((el) => el !== heading && !ctas.includes(el));

  const section = wrap('green-bar-section');
  if (heading) section.append(wrap('title', heading));
  if (copy.length) section.append(wrap('description', ...copy));
  if (ctas.length) section.append(wrap('button-holder', ...ctas));
  block.replaceChildren(wrap('cta-content', wrap('cta-row', section)));
}
