/**
 * hero-split — the interior page hero (live HeroModule `hpp-dtc-m-hero internal-hero`): a
 * full-bleed photo behind a green `.hero-box` that carries the page headline, with a short
 * caption (the person pictured) above it. Template-slotted (stardust/eds-schema/what-is-hpp.json
 * § hpp-dtc-m-hero): the prototype's DOM is rebuilt from EMPTY slot wrappers and the authored
 * nodes are MOVED into them (EW1), so every text stays editable in Experience Workspace.
 *
 * Authored rows — any number of rows/cells, read as one flat list of nodes (DA flattens):
 *   - 1…n images (<picture>/<img>, each in its own paragraph), WIDEST FIRST: the art-direction
 *     set (desktop, tablet, phone …). The variant's CSS decides which one shows at which width
 *     (`.hero-bg-item-<n>`); one image = every width.
 *   - caption <p> BEFORE the heading → `.pre-title` ("RAY, HPP star")
 *   - the heading (<h1> — the page's single h1) → `.hero-box .header`
 *   - everything after the heading (body <p>, an attribution <p>, a <ul>) → `.hero-box .hero-text`
 * The cell that holds the box is `.hero-box` (the header side rail sizes itself to the first one).
 *
 * @variants block class: what-is-hpp | how-sq-helps | starting-strensiq (default: none — the
 *   generic internal hero); a variant carries the page's art direction (image breakpoints,
 *   offsets), never authored CSS
 */

function wrap(className, ...nodes) {
  const w = document.createElement('div');
  w.className = className;
  w.append(...nodes);
  return w;
}

// Every authored element of the block, in order, with the runtime's wrapTextNodes undone (#104):
// a media-led cell folded into one <p> is expanded back into its children.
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
const isHeading = (el) => /^H[1-6]$/.test(el.tagName);

export default function decorate(block) {
  if (block.querySelector(':scope > .hero-row')) return; // EW9: already decorated

  const nodes = collectNodes(block);
  const pictures = [];
  const before = [];
  const after = [];
  let heading = null;

  nodes.forEach((el) => {
    const media = mediaOf(el);
    if (media && !el.textContent.trim()) {
      pictures.push(media.closest('picture') || media);
    } else if (!heading && isHeading(el)) {
      heading = el;
    } else if (heading) {
      after.push(el);
    } else {
      before.push(el);
    }
  });

  // no heading at all (off-pipeline content): the first text becomes the headline slot
  if (!heading && before.length) heading = before.shift();

  const bg = wrap('hero-bg hero-callout-cntr');
  pictures.forEach((pic, i) => {
    bg.append(wrap(`hero-bg-item hero-bg-item-${i + 1}`, pic));
  });
  bg.classList.add(`hero-bg-count-${pictures.length}`);
  const lcp = pictures[0]?.querySelector('img') || pictures[0];
  if (lcp && lcp.tagName === 'IMG') {
    lcp.loading = 'eager';
    lcp.fetchPriority = 'high';
  }

  const box = wrap('hero-box');
  if (heading) box.append(wrap('header', heading));
  if (after.length) box.append(wrap('hero-text', ...after));

  const content = wrap('content');
  if (before.length) content.append(wrap('pre-title', ...before));
  content.append(box);

  block.replaceChildren(bg, wrap('hero-row', content));
}
