/**
 * iq-callout — the "IQ" mark callout: a rounded lime/yellow outline box with the IQ disc
 * overhanging its left edge (top edge below 768 px) and one bold green statement whose key
 * terms are lime (live CalloutBlock `section.iq` on /what-is-strensiq/*, and the
 * `.hpp-dtc-m-callout` inside /what-is-hpp's "HPP AND ALP" section). Template-slotted
 * (stardust/eds-schema/what-is-strensiq-how-strensiq-works.json § iq): the prototype's DOM is
 * rebuilt from EMPTY wrappers and the authored nodes are MOVED into them (EW1).
 *
 * Authored rows — one cell, read as one flat node list (DA flattens):
 *   - the IQ mark image (<picture>/<img> in its own paragraph) → `.callout-graphic`
 *   - the statement (<h3>; the lime key terms as <strong> or <em> — DA strips the live
 *     <span>) and any other node → `.callout-text`
 *
 * Looks: the default is the program CalloutBlock (l-grid / l-ten frame, 6 rem rhythm);
 * inside the article template (body.article) the block takes the what-is-hpp callout look and
 * leaves the frame to its section (templates/article/article.css § hpp-alp).
 *
 * @variants block class: spaced (default none) — the live #iq2 instance: the extra
 *   pb-5 / mb-5 spacing before the patient-support band
 */

function wrap(className, ...nodes) {
  const w = document.createElement('div');
  w.className = className;
  w.append(...nodes);
  return w;
}

// Every authored element of the block, in order, with the runtime's wrapTextNodes undone
// (#104): a media-led cell folded into one <p> is expanded back into its children.
function collectNodes(block) {
  const out = [];
  block.querySelectorAll(':scope > div > div').forEach((cell) => {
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

export default function decorate(block) {
  if (block.querySelector(':scope > .callout-frame')) return; // EW9: already decorated

  const graphics = [];
  const copy = [];
  collectNodes(block).forEach((el) => {
    const media = mediaOf(el);
    if (media && !el.textContent.trim()) graphics.push(media.closest('picture') || media);
    else copy.push(el);
  });

  const callout = wrap('callout');
  if (graphics.length) callout.append(wrap('callout-graphic', ...graphics));
  if (copy.length) callout.append(wrap('callout-text', ...copy));
  block.replaceChildren(wrap('callout-frame', callout));
}
