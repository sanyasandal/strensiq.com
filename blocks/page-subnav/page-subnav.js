/**
 * page-subnav — the live PageSubnav: a row of in-page jump links under the hero (a "Jump to"
 * list below 1024 px), a round jump button over the hero curve, and a sticky bar at >= 1024 px.
 * Reconstructive (one link per jump target; stardust/eds-schema/what-is-hpp.json § pagesubnav).
 *
 * Authored rows (read as one flat list of nodes):
 *   - an optional title <p> ("WHAT IS HPP?") — shown before the links at >= 1024 px
 *   - a <ul> of links whose href is `#<id>`; the id is a section's section-metadata `id` row
 *     (delivered as data-id; the block copies it onto the section so the link resolves)
 *
 * Behaviour (live scripts/main.js + in-view.js, ported in the prototype what-is-hpp.js):
 *  - in-view: when a target section crosses the viewport's middle line the matching link turns
 *    `.active`, here and in the header's floating sub-nav (100 ms leading + trailing throttle);
 *    the first link is active at rest (the server state)
 *  - a same-page link click clears `.active` and animates the scroll (1000 ms swing) to the
 *    target - 130 px (>= 1024) / - 56 px (< 1024)
 *  - >= 1024: the bar sticks (`.scrolled`) from its top + 60 px until the in-page ISI header
 *  - the block root carries `.subnav-intersected` (the header's floating sub-nav observes it)
 * The "Jump to" label below 1024 px is CSS generated content, as live.
 */

function wrap(className, ...nodes) {
  const w = document.createElement('div');
  w.className = className;
  w.append(...nodes);
  return w;
}

const DESKTOP = '(width >= 1024px)';

function linkTargets() {
  document.querySelectorAll('main .section[data-id]').forEach((section) => {
    if (!section.id) section.id = section.dataset.id;
  });
}

const swing = (p) => 0.5 - Math.cos(p * Math.PI) / 2;

function animateTo(top) {
  const from = window.scrollY;
  const t0 = performance.now();
  const step = (now) => {
    const p = Math.min(1, (now - t0) / 1000);
    window.scrollTo(0, from + (top - from) * swing(p));
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

const jumpLinks = () => [...document.querySelectorAll(
  'main .page-subnav .accordion-panel a, .floating-subnav-menu a',
)];

function setActive(hash) {
  jumpLinks().forEach((a) => a.classList.toggle('active', a.getAttribute('href') === hash));
}

// one document-level click handler for every same-page link (live binds on document too);
// guarded so a re-run of decorate() (EW9) does not bind twice — it reads the DOM at click time
function bindClicks() {
  if (document.documentElement.dataset.pageSubnavClicks) return;
  document.documentElement.dataset.pageSubnavClicks = 'true';
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a');
    if (!a || !document.querySelector('main .page-subnav')) return;
    document.querySelectorAll('main .page-subnav a').forEach((l) => l.classList.remove('active'));
    const href = a.getAttribute('href') || '';
    if (!href.startsWith('#') || href === '#' || href === '#0') return;
    let target = null;
    try {
      target = document.querySelector(href);
    } catch {
      return;
    }
    if (!target) return;
    e.preventDefault();
    let offset = window.matchMedia(DESKTOP).matches ? 130 : 56;
    if (target.id === 'ISI') offset = 0;
    animateTo(target.getBoundingClientRect().top + window.scrollY - offset);
  });
}

function bindInView(block) {
  const hrefs = [...new Set([...block.querySelectorAll('.accordion-panel a')]
    .map((a) => a.getAttribute('href'))
    .filter((h) => h && h.startsWith('#') && h.length > 1))];
  let targets = null;
  const resolve = () => {
    targets = hrefs.map((h) => {
      let el = null;
      try {
        el = document.querySelector(h);
      } catch {
        el = null;
      }
      return { h, el, inView: false };
    }).filter((t) => t.el);
  };
  const check = () => {
    if (!block.isConnected) return;
    if (!targets || !targets.length) resolve();
    const mid = window.innerHeight / 2;
    targets.forEach((t) => {
      const r = t.el.getBoundingClientRect();
      const now = r.top < mid && r.bottom > mid;
      if (now && !t.inView) setActive(t.h);
      t.inView = now;
    });
  };
  let last = 0;
  let timer = null;
  const throttled = () => {
    const wait = 100 - (Date.now() - last);
    if (wait <= 0) {
      clearTimeout(timer);
      timer = null;
      last = Date.now();
      check();
    } else if (!timer) {
      timer = setTimeout(() => {
        last = Date.now();
        timer = null;
        check();
      }, wait);
    }
  };
  window.addEventListener('scroll', throttled, { passive: true });
  window.addEventListener('resize', throttled);
  if (document.readyState === 'complete') throttled();
  else window.addEventListener('load', throttled);
}

function bindSticky(block, stick) {
  const pageTop = (el) => el.getBoundingClientRect().top + window.scrollY;
  window.addEventListener('scroll', () => {
    if (!block.isConnected) return;
    const isiHeader = document.querySelector('main .isi-in-page-header');
    if (!isiHeader || !window.matchMedia(DESKTOP).matches) return;
    const y = window.scrollY;
    if (y < pageTop(block) + 60) {
      stick.classList.remove('scrolled', 'pagesubnav-hidden');
    } else if (y < pageTop(isiHeader)) {
      stick.classList.add('scrolled');
      stick.classList.remove('pagesubnav-hidden');
    } else {
      stick.classList.remove('scrolled');
      stick.classList.add('pagesubnav-hidden');
    }
  }, { passive: true });
}

export default function decorate(block) {
  if (block.querySelector(':scope > .pagesubnav-stickpoint')) return; // EW9

  const nodes = [...block.querySelectorAll(':scope > div > div > *')];
  const lists = nodes.filter((el) => el.matches('ul, ol'));
  const rest = nodes.filter((el) => !el.matches('ul, ol'));
  const linkParas = rest.filter((el) => {
    const a = el.querySelector('a');
    return a && el.textContent.trim() === a.textContent.trim();
  });
  const titles = rest.filter((el) => !linkParas.includes(el));

  const links = wrap('pagesubnav-links');
  if (titles.length) {
    // live: the title is the accordion header <button role=tab>; EW7 keeps authored text out of
    // <button>, so the wrapper carries the role (same pattern as sign-up-form's submit)
    const title = wrap('accordion-title', ...titles);
    title.setAttribute('role', 'button');
    title.setAttribute('tabindex', '0');
    links.append(title);
  }
  // links authored one per paragraph (no list) are kept as paragraphs
  links.append(wrap('accordion-panel', ...lists, ...linkParas));

  const first = links.querySelector('.accordion-panel a');
  const jump = document.createElement('a');
  jump.className = 'jumpbtn';
  // a jump-only sub-nav (no links: sign-up / peer-connects / hpp-star) targets the first later
  // section that carries a section-metadata `id` (live a.jumpbtn href="#speak"); none = '#'
  const section = block.closest('.section');
  const siblings = section ? [...section.parentElement.children] : [];
  const later = siblings.slice(siblings.indexOf(section) + 1)
    .find((s) => s.matches('.section[data-id]'));
  if (first) jump.href = first.getAttribute('href');
  else jump.href = later ? `#${later.dataset.id}` : '#';
  const icon = document.createElement('img');
  icon.src = `${window.hlx?.codeBasePath || ''}/blocks/page-subnav/jump-btn.svg`;
  icon.alt = 'Jump Btn'; // verbatim live alt (a.jumpbtn > img)
  icon.width = 62;
  icon.height = 62;
  jump.append(icon);
  if (first) first.classList.add('active');

  const stick = wrap(
    'pagesubnav-stickpoint',
    wrap('l-grid', wrap('l-row', wrap('l-col l-col-12', wrap('pagesubnav-cntr', links)))),
  );
  block.classList.add('subnav-intersected');
  block.replaceChildren(jump, stick);

  linkTargets();
  bindClicks();
  bindInView(block);
  bindSticky(block, stick);
}
