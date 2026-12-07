/**
 * header — strensiq.com chrome, template-slotted from the authored /nav document
 * (page metadata `nav` overrides the path). Builds the replica canon's chrome DOM
 * (stardust/prototypes/canon.css + canon.js) and runs the same state machines.
 *
 * /nav document — one section per role, in this order (stardust/eds-block-library.md):
 *   1. brand       <p><a href="/">STRENSIQ</a></p> — link target + logo alt text
 *   2. utility     <ul> Important Safety Info … Visit HCP Site (mobile line breaks as <br>)
 *   3. nav         <ul> desktop menu; an item with a nested <ul> is a hover dropdown
 *   4. side nav    <ul> mobile menu; an item with a nested <ul> is a group (label = its text)
 *   5. tools       <ul> Sign Up, Events
 *   6. floating    <h3> title + <ul> jump links (the < 1024 floating sub-nav)
 *   7. side rail   <ul> icon links (:icon-name: → /icons/icon-name.svg)
 *   8. (optional)  cookie-disclaimer copy — present only on pages whose source shows the bar
 *
 * Behaviour (canon.js, from the live state machines):
 *  - mobile header (< 1024): down past 150px → -hidden; up (y > 0) → -visible; else neither
 *  - menu toggle: -opened on toggle + sidenav, -menu-opened on container; any scroll closes it
 *  - floating sub-nav (< 1024): opens on scroll-down past 150px while the shared flag is up —
 *    set by the page sub-nav (.subnav-intersected) observer once it is scrolled past, and by
 *    the in-page ISI header observer while it is fully in view
 *  - side rail (>= 1366): height = the first .hero-box outer height (ready, +1000 ms, resize)
 *  - cookie-disclaimer bar: shown until a [data-cookie] click sets cookieDisclaimer=true;
 *    main margin-top = the first bar's outer height (the mobile header's → 0 at >= 1024)
 * Logos are fixed brand assets served from /icons (the live SVGs embed raster data and
 * exceed the DA media limit); body.header-alt swaps the desktop logo for logo-alt.
 */
import { getMetadata } from '../../scripts/aem.js';
import { loadFragment } from '../fragment/fragment.js';

const MOBILE = '(max-width: 1023px)';
const ICONS = `${window.hlx?.codeBasePath || ''}/icons`;

const el = (tag, className, attrs = {}) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, v));
  return node;
};

const norm = (path) => (path.replace(/\.html$/, '').replace(/\/+$/, '') || '/');

function linkPath(a) {
  const href = a.getAttribute('href') || '';
  if (!href || href.startsWith('#')) return null;
  try {
    const url = new URL(href, window.location.href);
    return url.origin === window.location.origin ? norm(url.pathname) : null;
  } catch (e) {
    return null;
  }
}

// the pipeline delivers <li><p><a>…</a></p><ul> for items with a nested list (#98)
function unwrapItems(list) {
  list.querySelectorAll('li > p').forEach((p) => p.replaceWith(...p.childNodes));
  return list;
}

// span.icon (pipeline) or :icon-name: text (harness) → a bare decorative <img>, as live
function iconize(scope) {
  scope.querySelectorAll('a').forEach((a) => {
    const span = a.querySelector('span.icon');
    const name = span
      ? [...span.classList].find((c) => c.startsWith('icon-'))?.slice(5)
      : a.textContent.trim().match(/^:([a-z0-9-]+):$/)?.[1];
    if (!name) return;
    const img = el('img', '', { src: `${ICONS}/${name}.svg`, alt: '', loading: 'lazy' });
    a.replaceChildren(img);
  });
}

function chevron(a) {
  if (a.querySelector('.fa')) return;
  a.append(' ', el('i', 'fa fa-angle-right', { 'aria-hidden': 'true' }));
}

const isHcp = (a) => /strensiq-hcp\.com/.test(a.getAttribute('href') || '');

function logoImg(file, className, alt) {
  return el('img', className, { src: `${ICONS}/${file}`, alt, width: 167 });
}

function buildMobileHeader(roles) {
  const {
    brand, utility, sidenav, tools,
  } = roles;
  const header = el('div', 'mobile-header', { id: 'mobile-header' });

  const top = el('div', 'top-header-mobile');
  if (utility) {
    utility.className = 'top-nav-mobile';
    const items = [...utility.children];
    const hcp = items.find((li) => li.querySelector('a') && isHcp(li.querySelector('a')));
    (hcp || items[items.length - 1])?.classList.add('top-nav-mobile-hcp');
    top.append(utility);
  }

  const container = el('div', 'mobile-header-container');
  const left = el('div', 'left-content');
  const toggle = el('button', 'mobile-header-toggle', {
    type: 'button', 'aria-expanded': 'false', 'aria-label': 'Menu',
  });
  toggle.append(el('span', 'icon-bar'), el('span', 'icon-bar'), el('span', 'icon-bar'));
  const home = el('a', '', { href: brand?.getAttribute('href') || '/' });
  const alt = brand?.textContent.trim() || '';
  home.append(
    logoImg('strensiq-logo-white.svg', 'mobile-header-logo white', alt),
    logoImg('strensiq-logo-green.svg', 'mobile-header-logo green', alt),
  );
  left.append(toggle, home);

  const right = el('div', 'right-content');
  (tools || []).forEach((a, i) => {
    const link = a.cloneNode(true);
    link.className = i ? 'mobile-header-signup events-button' : 'mobile-header-signup';
    right.append(link);
  });

  const nav = el('nav', 'mobile-header-sidenav', { 'aria-label': 'Main' });
  if (sidenav) {
    sidenav.className = 'sidenav-menu';
    [...sidenav.children].forEach((li) => {
      const sub = li.querySelector(':scope > ul');
      if (!sub) {
        li.className = 'sidenav-menu-item';
        const a = li.querySelector('a');
        if (a && isHcp(a)) chevron(a);
        return;
      }
      li.className = 'sidenav-menu-group';
      const label = el('a');
      [...li.childNodes].filter((n) => n !== sub).forEach((n) => label.append(n));
      label.normalize();
      li.prepend(label);
      sub.className = 'sidenav-menu-subgroup';
      [...sub.children].forEach((item) => { item.className = 'sidenav-menu-item'; });
    });
    nav.append(sidenav);
  }
  container.append(left, right, nav);
  header.append(top, container);
  return header;
}

function buildSiteHeader(roles) {
  const {
    brand, utility, nav, tools,
  } = roles;
  const header = el('div', 'site-header');
  const container = el('div', 'container');
  const logo = el('div', 'logo');
  const home = el('a', '', { href: brand?.getAttribute('href') || '/' });
  const alt = brand?.textContent.trim() || '';
  const file = document.body.classList.contains('header-alt')
    ? 'strensiq-logo-alt.png' : 'strensiq-logo-white.svg';
  home.append(logoImg(file, '', alt));
  logo.append(home);

  const right = el('div', 'hedright');
  const topmenu = el('div', 'topmenu');
  if (utility) {
    const list = utility.cloneNode(true);
    list.removeAttribute('class');
    // the pipeline drops the space beside an authored <br>; the desktop row hides the <br>
    list.querySelectorAll('br').forEach((br) => br.after(' '));
    [...list.children].forEach((li) => {
      li.removeAttribute('class');
      const a = li.querySelector('a');
      if (a && isHcp(a)) {
        li.className = 'hcp-site';
        chevron(a);
      }
    });
    topmenu.append(list);
  }

  const navrow = el('div', 'navrow');
  const collapse = el('nav', 'navbar-collapse', { 'aria-label': 'Main' });
  if (nav) {
    nav.className = 'nav';
    [...nav.children].forEach((li) => {
      const sub = li.querySelector(':scope > ul');
      if (!sub) return;
      li.classList.add('has-sub-nav');
      sub.className = 'subnav';
    });
    collapse.append(nav);
  }
  const cta = el('div', 'get-cta');
  (tools || []).forEach((a, i) => {
    const link = a.cloneNode(true);
    link.className = i ? 'events-button' : '';
    if (!i) link.removeAttribute('class');
    cta.append(link);
  });
  navrow.append(collapse, cta);
  right.append(topmenu, navrow);
  container.append(logo, right);
  header.append(container);
  return header;
}

function buildFloatingSubnav(floating, tools) {
  const section = el('section', 'floating-subnav');
  const left = el('div', 'floating-subnav-left-section');
  const button = el('button', 'dropdown-button', { type: 'button', 'aria-expanded': 'false' });
  button.append(el('img', '', { src: `${ICONS}/arrowdown-icon.svg`, alt: 'Dropdown icon' }));
  left.append(button);
  const title = floating?.querySelector('h1, h2, h3, h4, h5, h6, p');
  if (title) left.append(title);
  const right = el('div', 'floating-subnav-right-section');
  if (tools?.[0]) {
    const signup = tools[0].cloneNode(true);
    signup.className = 'floating-subnav-signup';
    right.append(signup);
  }
  const menu = el('div', 'floating-subnav-menu');
  floating?.querySelectorAll('a').forEach((a) => menu.append(a));
  section.append(left, right, menu);
  return section;
}

function buildCookieBar(cookie) {
  if (!cookie) return null;
  const bar = el('div', 'cookie-disclaimer');
  const banner = el('div', 'cookie-banner');
  const copy = el('div', 't-white');
  copy.append(...cookie.children);
  const closer = el('div', 'cookie-closer');
  const close = el('a', 'icon-close', { href: '#', 'data-cookie': 'close', 'aria-label': 'Close' });
  close.textContent = '×';
  closer.append(close);
  banner.append(copy, closer);
  bar.append(banner);
  return bar;
}

function markActive(block) {
  const here = norm(window.location.pathname);
  block.querySelectorAll('.sidenav-menu-item > a').forEach((a) => {
    if (linkPath(a) === here) a.classList.add('menu-item-active');
  });
  block.querySelectorAll('.nav > li').forEach((li) => {
    const top = li.querySelector(':scope > a');
    const path = top ? linkPath(top) : null;
    const inSub = [...li.querySelectorAll('.subnav a')].some((a) => linkPath(a) === here);
    const under = path && path !== '/' && here.startsWith(`${path}/`);
    if (path === here || inSub || under) li.classList.add('activeli');
  });
  block.querySelectorAll('.subnav a').forEach((a) => {
    if (linkPath(a) === here) a.classList.add('active');
  });
}

function whenSectionsLoaded(fn) {
  if (document.body.dataset.sectionsLoaded === 'true') fn();
  else document.addEventListener('sections:loaded', fn, { once: true });
}

function initBehaviour(block) {
  const header = block.querySelector('.mobile-header');
  const toggle = block.querySelector('.mobile-header-toggle');
  const sidenav = block.querySelector('.mobile-header-sidenav');
  const container = block.querySelector('.mobile-header-container');
  const floating = block.querySelector('.floating-subnav');
  let showStickySubnav = false;
  let lastScroll = window.scrollY;

  const closeMenu = () => {
    toggle.setAttribute('aria-expanded', 'false');
    toggle.classList.remove('mobile-header-toggle-opened');
    header.classList.remove('mobile-header-menu-opened');
    sidenav.classList.remove('mobile-header-sidenav-opened');
    container.classList.remove('mobile-header-container-menu-opened');
  };

  toggle.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', String(open));
    toggle.classList.toggle('mobile-header-toggle-opened', open);
    header.classList.toggle('mobile-header-menu-opened', open);
    sidenav.classList.toggle('mobile-header-sidenav-opened', open);
    container.classList.toggle('mobile-header-container-menu-opened', open);
    document.body.classList.toggle('noscroll', open);
    sidenav.style.height = `calc(100vh - ${header.offsetHeight}px)`;
  });

  const menu = floating.querySelector('.floating-subnav-menu');
  const dropdown = floating.querySelector('.dropdown-button');
  window.addEventListener('scroll', () => {
    closeMenu();
    const y = window.scrollY;
    if (window.matchMedia(MOBILE).matches) {
      if (!showStickySubnav) floating.classList.remove('floating-subnav-opened');
      if (y > lastScroll && y > 150) {
        header.classList.remove('mobile-header-visible');
        header.classList.add('mobile-header-hidden');
        if (showStickySubnav) floating.classList.add('floating-subnav-opened');
      } else if (y < lastScroll && y > 0) {
        header.classList.add('mobile-header-visible');
        header.classList.remove('mobile-header-hidden');
        floating.classList.remove('floating-subnav-opened');
      } else {
        header.classList.remove('mobile-header-visible', 'mobile-header-hidden');
        floating.classList.remove('floating-subnav-opened');
      }
      menu.classList.remove('floating-subnav-menu-opened');
      dropdown.classList.remove('dropdown-button-opened');
      dropdown.setAttribute('aria-expanded', 'false');
    }
    lastScroll = y <= 0 ? 0 : y;
  }, { passive: true });

  dropdown.addEventListener('click', () => {
    const open = menu.classList.toggle('floating-subnav-menu-opened');
    dropdown.classList.toggle('dropdown-button-opened', open);
    dropdown.setAttribute('aria-expanded', String(open));
  });

  whenSectionsLoaded(() => {
    // live scripts/main.js pageSubnavObserver: true once the page sub-nav has scrolled out
    // above the viewport, false while it is in view (rootMargin 10px, threshold 0)
    const pageSubnav = document.querySelector('main .subnav-intersected');
    if (pageSubnav) {
      new IntersectionObserver(([entry]) => {
        showStickySubnav = !entry.isIntersecting && entry.boundingClientRect.top < 0;
      }, { rootMargin: '10px', threshold: 0 }).observe(pageSubnav);
    }
    // live ISIObserver: true while the in-page ISI header is fully in view, false once past
    const inPage = document.querySelector('main .isi-in-page-header');
    if (inPage) {
      new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting) showStickySubnav = true;
        else if (entry.boundingClientRect.top < 0) showStickySubnav = false;
      }, { threshold: 1 }).observe(inPage);
    }

    // side rail = first .hero-box height (live resizeFloatingMenu sets it inline)
    const rail = block.querySelector('.hpp-dtc-m-sidebar');
    const heroBox = document.querySelector('main .hero-box');
    if (rail && heroBox) {
      const fit = () => { rail.style.height = `${heroBox.offsetHeight}px`; };
      fit();
      setTimeout(fit, 1000);
      if (window.matchMedia('(min-width: 768px)').matches) window.addEventListener('resize', fit);
    }
  });

  // cookie-disclaimer bar ("Cookie Code", live scripts/main.js)
  const bars = [...block.querySelectorAll('.cookie-disclaimer')];
  if (bars.length) {
    const main = document.querySelector('main');
    const flagged = () => block.querySelectorAll('.navbar-toggle, .site-header .get-cta');
    const hideBars = () => {
      bars.forEach((b) => { b.style.display = 'none'; });
      if (main) main.style.marginTop = '0';
    };
    if (document.cookie.split('; ').some((row) => row.startsWith('cookieDisclaimer='))) {
      hideBars();
    } else {
      bars.forEach((b) => { b.style.display = 'block'; });
      if (main) main.style.marginTop = `${bars[0].offsetHeight}px`;
      if (window.matchMedia(MOBILE).matches) {
        flagged().forEach((n) => n.classList.toggle('no-cookie'));
      }
    }
    block.addEventListener('click', (e) => {
      if (!e.target.closest('[data-cookie]')) return;
      e.preventDefault();
      document.cookie = 'cookieDisclaimer=true; path=/';
      hideBars();
      flagged().forEach((n) => n.classList.remove('no-cookie'));
    });
  }
}

export default async function decorate(block) {
  const navMeta = getMetadata('nav');
  const navPath = navMeta ? new URL(navMeta, window.location).pathname : '/nav';
  const fragment = await loadFragment(navPath);
  if (!fragment) return;

  const sections = [...fragment.querySelectorAll(':scope > .section')];
  const wrap = (i) => sections[i]?.querySelector('.default-content-wrapper') || sections[i];
  const list = (i) => {
    const ul = wrap(i)?.querySelector('ul');
    return ul ? unwrapItems(ul) : null;
  };
  iconize(fragment);

  const roles = {
    brand: wrap(0)?.querySelector('a'),
    utility: list(1),
    nav: list(2),
    sidenav: list(3),
    tools: [...(list(4)?.querySelectorAll('a') || [])],
    floating: wrap(5),
    rail: list(6),
    cookie: wrap(7)?.textContent.trim() ? wrap(7) : null,
  };

  const mobile = buildMobileHeader(roles);
  const site = buildSiteHeader(roles);
  const floating = buildFloatingSubnav(roles.floating, roles.tools);
  const rail = el('nav', 'hpp-dtc-m-sidebar', { 'aria-label': 'Quick links' });
  if (roles.rail) {
    roles.rail.removeAttribute('class');
    rail.append(roles.rail);
  }
  const cookie = buildCookieBar(roles.cookie);
  if (cookie) {
    mobile.prepend(cookie);
    site.prepend(cookie.cloneNode(true));
  }

  block.replaceChildren(mobile, site, floating, rail);
  markActive(block);
  initBehaviour(block);
}
