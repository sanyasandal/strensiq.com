/**
 * isi — Important Safety Information chrome: the sticky tray + the in-page block, built
 * from ONE authored fragment document. scripts.js auto-appends this block as the page's last
 * section (cell = the fragment path, default /fragments/isi); page metadata `isi: off`
 * suppresses it (the ISI page itself, as live).
 *
 * /fragments/isi document — one section per role:
 *   1. banner   <p><strong>IMPORTANT SAFETY INFORMATION INCLUDING BOXED WARNING &amp; …</strong>
 *   2. tray     the tray copy (live: the sticky copy)
 *   3. in-page  the in-page copy (live differs from the tray in its last two paragraphs);
 *               when absent the tray copy is reused
 *
 * Behaviour (canon.js, live scripts/main.js):
 *  - the tray gets -hidden (bottom -40vh) once the in-page ISI header is reached
 *  - +/- toggles -full: height = 100vh − the visible header bar, html.u-lock-page
 *  - 404 (window.isErrorPage) and page metadata `isi: tray-off` (site-map): the tray stays
 *    off-screen and the bars drop their z-index — the live pages' inline
 *    `.isi-header {z-index: initial} .isi-sticky.isi-fullHome {bottom: -40vh}`
 * @ew-exempt all — chrome fragment; authored and edited in /fragments/isi, not in the page
 */
import { getMetadata } from '../../scripts/aem.js';
import { loadFragment } from '../fragment/fragment.js';

const el = (tag, className, attrs = {}) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, v));
  return node;
};

function grid(...children) {
  const g = el('div', 'l-grid');
  g.append(...children);
  return g;
}

function body(nodes) {
  const outer = el('div', 'isi-body');
  const block = el('div', 'isi-block');
  block.append(...nodes);
  outer.append(block);
  return outer;
}

function copyOf(section) {
  const wrapper = section?.querySelector('.default-content-wrapper') || section;
  return wrapper ? [...wrapper.children] : [];
}

export default async function decorate(block) {
  const cell = block.querySelector('a') || block;
  const raw = (cell.getAttribute?.('href') || cell.textContent || '').trim();
  const path = raw.startsWith('/') ? raw : '/fragments/isi';
  const fragment = await loadFragment(new URL(path, window.location).pathname);
  if (!fragment) {
    block.closest('.section')?.remove();
    return;
  }
  const sections = [...fragment.querySelectorAll(':scope > .section')];
  const banner = copyOf(sections[0]).find((n) => n.tagName === 'P') || el('p');
  banner.classList.add('isi-banner');
  const tray = copyOf(sections[1]);
  const inPage = sections[2] ? copyOf(sections[2]) : tray.map((n) => n.cloneNode(true));

  const sticky = el('div', 'isi-sticky', { 'aria-label': 'Important Safety Information' });
  if (window.isErrorPage || getMetadata('isi').trim().toLowerCase() === 'tray-off') {
    sticky.classList.add('isi-full-home');
    block.classList.add('isi-tray-off');
  }
  const toggle = el('button', 'isi-expand-toggle', {
    type: 'button',
    'aria-expanded': 'false',
    'aria-label': 'Expand Important Safety Information',
  });
  const more = el('span', 'isi-showmore');
  more.textContent = '+';
  const less = el('span', 'isi-showless');
  less.textContent = '-';
  toggle.append(more, less);
  const trayHead = el('div', 'isi-header');
  trayHead.append(grid(banner.cloneNode(true), toggle));
  const scroll = el('div', 'isi-scroll');
  scroll.append(grid(body(tray)));
  sticky.append(trayHead, scroll);

  const head = el('div', 'isi-header isi-in-page-header');
  head.append(grid(banner));
  const wrap = el('div', 'isi-in-page-wrap');
  wrap.append(grid(body(inPage)));

  block.id = 'ISI';
  block.replaceChildren(sticky, head, wrap);

  // hidden once the in-page header is in view or scrolled past. Position-based (like the source's
  // scroll handler): an IntersectionObserver alone never fires on an instant jump from below the
  // header to above it (Home key, back-to-top), which left the tray hidden at the top of the page.
  let queued = false;
  const update = () => {
    queued = false;
    if (sticky.classList.contains('isi-sticky-full')) return;
    sticky.classList.toggle('isi-sticky-hidden', head.getBoundingClientRect().top < window.innerHeight);
  };
  const schedule = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(update);
  };
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule, { passive: true });
  new IntersectionObserver(schedule).observe(head);
  schedule();

  toggle.addEventListener('click', () => {
    const full = sticky.classList.toggle('isi-sticky-full');
    const bars = [...document.querySelectorAll('.site-header, .mobile-header')];
    const chrome = bars.find((h) => h.offsetHeight);
    const offset = chrome ? chrome.getBoundingClientRect().height : 0;
    sticky.style.height = full ? `calc(100vh - ${offset}px)` : '';
    document.documentElement.classList.toggle('u-lock-page', full);
    toggle.setAttribute('aria-expanded', String(full));
  });
}
