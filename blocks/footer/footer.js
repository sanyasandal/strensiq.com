/**
 * footer — strensiq.com chrome, template-slotted from the authored /footer document
 * (page metadata `footer` overrides the path); builds the canon's .hpp-dtc-footer DOM.
 *
 * /footer document — one section per band, in this order (stardust/eds-block-library.md):
 *   1. quick links  <h3> + <ul> of links (a <br> in a label is the live line break: on the
 *                   first and last link it shows < 768 and >= 992, on the others >= 992 only)
 *   2. social       <h3> + one <p> of icon links (:facebook-icon: … → /icons/*.svg)
 *   3. legal        <p> :alexion-logo: link, <p> legal copy, <ul> legal links
 * Icon alt text is the icon name without its -icon / -logo suffix (Facebook, Alexion), as
 * live. The Your Privacy Choices link (do-not-sell host) carries the privacy-choices icon.
 */
import { getMetadata } from '../../scripts/aem.js';
import { loadFragment } from '../fragment/fragment.js';

const ICONS = `${window.hlx?.codeBasePath || ''}/icons`;

const el = (tag, className) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  return node;
};

const label = (name) => {
  const stem = name.replace(/-(icon|logo)$/, '').replace(/-/g, ' ');
  return stem.charAt(0).toUpperCase() + stem.slice(1);
};

// span.icon (pipeline) or :icon-name: text (harness) → a bare <img> inside the link, as live
function iconImages(scope) {
  scope.querySelectorAll('a').forEach((a) => {
    const span = a.querySelector('span.icon');
    const m = span
      ? [...span.classList].find((c) => c.startsWith('icon-'))?.slice(5)
      : a.textContent.trim().match(/^:([a-z0-9-]+):$/)?.[1];
    if (!m) return;
    const img = span?.querySelector('img') || el('img');
    img.src = `${ICONS}/${m}.svg`;
    img.alt = label(m);
    img.removeAttribute('width');
    img.removeAttribute('height');
    img.loading = 'lazy';
    a.replaceChildren(img);
  });
}

export default async function decorate(block) {
  const footerMeta = getMetadata('footer');
  const footerPath = footerMeta ? new URL(footerMeta, window.location).pathname : '/footer';
  const fragment = await loadFragment(footerPath);
  if (!fragment) return;

  const sections = [...fragment.querySelectorAll(':scope > .section')];
  const wrap = (i) => sections[i]?.querySelector('.default-content-wrapper') || sections[i];
  iconImages(fragment);

  const footer = el('div', 'hpp-dtc-footer');
  const content = el('div', 'hpp-dtc-footer-content');
  const row = el('div', 'row');
  const colLinks = el('div', 'footer-col footer-col-links');
  const colLegal = el('div', 'footer-col footer-col-legal');

  // 1. quick links
  const quick = wrap(0);
  if (quick) {
    const box = el('div', 'quick-links');
    const title = quick.querySelector('h1, h2, h3, h4, h5, h6');
    const list = quick.querySelector('ul');
    if (title) {
      title.classList.add('subtitle');
      box.append(title);
    }
    if (list) {
      const items = [...list.querySelectorAll(':scope > li')];
      items.forEach((li, i) => {
        const edge = i === 0 || i === items.length - 1;
        li.querySelectorAll('br').forEach((br) => {
          br.classList.add(edge ? 'br-sm-lg' : 'br-lg');
          // the pipeline drops the space beside an authored <br>; a hidden <br> needs it back
          br.after(' ');
        });
      });
      box.append(list);
    }
    colLinks.append(box);
  }

  // 2. social
  const social = wrap(1);
  if (social) {
    const box = el('div', 'social-media');
    const title = social.querySelector('h1, h2, h3, h4, h5, h6');
    if (title) {
      title.classList.add('subtitle');
      box.append(title);
    }
    social.querySelectorAll('a').forEach((a) => box.append(a));
    colLinks.append(box);
  }

  // 3. legal
  const legal = wrap(2);
  if (legal) {
    const logoLink = [...legal.querySelectorAll('a')].find((a) => a.querySelector('img'));
    if (logoLink) {
      logoLink.querySelector('img').classList.add('alexion-logo');
      colLegal.append(logoLink);
    }
    legal.querySelectorAll(':scope > p').forEach((p) => {
      if (p.textContent.trim()) colLegal.append(p);
    });
    const links = legal.querySelector('ul');
    if (links) {
      links.classList.add('legal-links');
      links.querySelectorAll('a[href*="do-not-sell"]').forEach((a) => {
        a.classList.add('privacy-choices-link');
      });
      colLegal.append(links);
    }
  }

  row.append(colLinks, colLegal);
  content.append(row);
  footer.append(content);
  block.replaceChildren(footer);
}
