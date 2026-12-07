/**
 * journey-timeline — the live resources "JOURNEY FROM PRESCRIPTION TO TREATMENT WITH STRENSIQ"
 * figure (`#journey_prescription .imgzoom.full-image`): a small condensed title over the
 * zig-zag prescription-to-treatment graphic. The steps are part of the source's graphic (one
 * image, no step text in the DOM), so the block is template-slotted around ONE authored image —
 * never a reconstruction of step copy the source does not have (conversion log § journey-timeline).
 * Built from the resources capture + live computed styles (no prototype).
 *
 * Authored rows (one flat list): the title heading (<h2>) → `.journey-title`; the graphic
 * (<picture>/<img>) → `.journey-figure`; any other copy → `.journey-text` after the figure.
 * Behaviour (live core.bundle imgZoom, < 1024 px only): a "tap to zoom" badge under the graphic,
 * and a tap opens a full-screen viewer with the graphic at twice its rendered width, panned by
 * scrolling (the live PhotoSwipe gallery, interim port); close control, Esc and a backdrop tap
 * close it.
 */

const MOBILE = '(width <= 1023px)';
const HEADING = /^H[1-6]$/;

function wrap(className, ...nodes) {
  const w = document.createElement('div');
  w.className = className;
  w.append(...nodes);
  return w;
}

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

function openZoom(block, img) {
  let dlg = block.querySelector(':scope > dialog.journey-zoom');
  if (!dlg) {
    dlg = document.createElement('dialog');
    dlg.className = 'journey-zoom';
    dlg.setAttribute('aria-label', 'Zoomed image');
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'journey-zoom-close';
    close.setAttribute('aria-label', 'Close');
    close.addEventListener('click', () => dlg.close());
    dlg.append(close, wrap('journey-zoom-stage'));
    dlg.addEventListener('click', (e) => {
      if (e.target === dlg || e.target.classList.contains('journey-zoom-stage')) dlg.close();
    });
    dlg.addEventListener('close', () => dlg.querySelector('.journey-zoom-stage').replaceChildren());
    block.append(dlg);
  }
  const big = document.createElement('img');
  big.src = img.currentSrc || img.src;
  big.alt = '';
  big.style.width = `${Math.round(img.getBoundingClientRect().width * 2)}px`;
  dlg.querySelector('.journey-zoom-stage').replaceChildren(big);
  dlg.showModal();
}

export default function decorate(block) {
  if (block.querySelector(':scope > .journey-figure')) return; // EW9

  let heading = null;
  let picture = null;
  const rest = [];
  collectNodes(block).forEach((el) => {
    const media = mediaOf(el);
    if (media && !el.textContent.trim() && !picture) {
      picture = media.closest('picture') || media;
    } else if (!heading && HEADING.test(el.tagName)) {
      heading = el;
    } else {
      rest.push(el);
    }
  });

  const parts = [];
  if (heading) parts.push(wrap('journey-title', heading));
  if (picture) {
    const figure = wrap('journey-figure', picture);
    figure.addEventListener('click', () => {
      const img = figure.querySelector('img');
      if (img && window.matchMedia(MOBILE).matches) openZoom(block, img);
    });
    parts.push(figure);
  }
  if (rest.length) parts.push(wrap('journey-text', ...rest));
  block.replaceChildren(...parts);
}
