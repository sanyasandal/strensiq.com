/**
 * pill-callout — the rounded green "pill" callout: an icon and one line of white copy
 * (live section.hpp-dtc-callout-fill-block). Template-slotted (prototype what-is-hpp
 * .hpp-dtc-callout-fill-block).
 *
 * Authored rows (one flat node list): the icon (<picture>/<img> in its own paragraph) and the
 * copy <p>(s). The block rebuilds the live nesting (panel container > container > pill) so the
 * pill keeps the live 86 % / 958 px width wherever the section places it.
 *
 * @variants block class: none yet (default: the what-is-hpp symptoms pill); the
 *   request-a-starter-kit / tips owners add theirs
 */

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
      // HARNESS-ONLY fallback (EW5): move the text nodes into a <p>, never copy them
      const p = document.createElement('p');
      p.append(...cell.childNodes);
      out.push(p);
    }
  });
  return out;
}

const mediaOf = (el) => (el.matches('picture, img') ? el : el.querySelector('picture, img'));

export default function decorate(block) {
  if (block.querySelector(':scope > .callout-container')) return; // EW9

  const icons = [];
  const copy = [];
  collectNodes(block).forEach((el) => {
    const media = mediaOf(el);
    if (media && !el.textContent.trim()) icons.push(media.closest('picture') || media);
    else copy.push(el);
  });

  const fill = wrap('callout-fill');
  if (icons.length) fill.append(wrap('callout-fill-logo', ...icons));
  if (copy.length) fill.append(wrap('callout-fill-description', ...copy));
  block.replaceChildren(wrap('callout-container', wrap('callout-fill-block', fill)));
}
