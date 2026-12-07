/*
 * strensiq.com replica — chrome behaviour, cloned from the observed live state machines
 * (stardust/replica/motion/index*.json + scripts/main.js / core.bundle.min.js):
 *  - mobile header (<1024): down past 150px → --hidden; scrolling up (y > 0) → --visible; otherwise neither
 *  - mobile menu toggle: --opened on toggle + sidenav, --menu-opened on container; any scroll closes it
 *  - ISI tray: --hidden once the in-page ISI header is reached; +/- toggles --full and locks the page
 *  - floating sub-nav (<1024): opens on scroll-down past 150px while the shared flag is up — set by the PageSubnav
 *    (.subnav-intersected) observer once it is scrolled past, and by the in-page ISI observer
 *  - side rail (scripts/main.js resizeFloatingMenu): height = the first .hero-box outer height (ready, +1000 ms,
 *    on resize at >= 768); pages without a .hero-box keep the CSS 366px
 *  - cookie-disclaimer bar ("Cookie Code"): shown until a [data-cookie] click sets cookieDisclaimer=true;
 *    [role=main] margin-top = the FIRST bar's outer height (the mobile header's → 0 at >= 1024)
 *  - exit interstitial on https links that are not PDFs and not .ignore-popup
 */
(() => {
  const header = document.querySelector('.mobile-header');
  const toggle = document.querySelector('.mobile-header__toggle');
  const sidenav = document.querySelector('.mobile-header__sidenav');
  const container = document.querySelector('.mobile-header__container');
  const floating = document.querySelector('.floating-subnav');
  let showStickySubnav = false;
  let lastScroll = window.scrollY;
  const closeMenu = () => {
    toggle?.setAttribute('aria-expanded', 'false');
    toggle?.classList.remove('mobile-header__toggle--opened');
    header?.classList.remove('mobile-header--menu-opened');
    sidenav?.classList.remove('mobile-header__sidenav--opened');
    container?.classList.remove('mobile-header__container--menu-opened');
  };
  toggle?.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', String(open));
    toggle.classList.toggle('mobile-header__toggle--opened', open);
    header.classList.toggle('mobile-header--menu-opened', open);
    sidenav.classList.toggle('mobile-header__sidenav--opened', open);
    container.classList.toggle('mobile-header__container--menu-opened', open);
    document.body.classList.toggle('noscroll', open);
    sidenav.style.height = `calc(100vh - ${header.offsetHeight}px)`;
  });
  window.addEventListener('scroll', () => {
    closeMenu();
    const y = window.scrollY;
    if (window.matchMedia('(max-width: 1023px)').matches && header) {
      if (!showStickySubnav) floating?.classList.remove('floating-subnav--opened');
      if (y > lastScroll && y > 150) {
        header.classList.remove('mobile-header--visible');
        header.classList.add('mobile-header--hidden');
        if (showStickySubnav) floating?.classList.add('floating-subnav--opened');
      } else if (y < lastScroll && y > 0) {
        header.classList.add('mobile-header--visible');
        header.classList.remove('mobile-header--hidden');
        floating?.classList.remove('floating-subnav--opened');
      } else {
        header.classList.remove('mobile-header--visible', 'mobile-header--hidden');
        floating?.classList.remove('floating-subnav--opened');
      }
      floating?.querySelector('.floating-subnav__menu')?.classList.remove('floating-subnav__menu--opened');
      floating?.querySelector('.dropdown-button')?.classList.remove('dropdown-button--opened');
    }
    lastScroll = y <= 0 ? 0 : y;
  }, { passive: true });

  floating?.querySelector('.dropdown-button')?.addEventListener('click', (e) => {
    floating.querySelector('.floating-subnav__menu').classList.toggle('floating-subnav__menu--opened');
    e.currentTarget.classList.toggle('dropdown-button--opened');
  });

  const tray = document.querySelector('.isi-sticky');
  const inPage = document.querySelector('.isi-inPageHeader');
  // live (scripts/main.js pageSubnavObserver): the same flag is true once the PageSubnav (.subnav-intersected) has
  // scrolled out above the viewport, false while it is in view (rootMargin 10px, threshold 0)
  const pageSubnav = document.querySelector('.subnav-intersected');
  if (pageSubnav) {
    new IntersectionObserver(([entry]) => {
      showStickySubnav = !entry.isIntersecting && entry.boundingClientRect.top < 0;
    }, { rootMargin: '10px', threshold: 0 }).observe(pageSubnav);
  }
  if (inPage) {
    // live: showStikySubnav is true while the in-page ISI header is fully in view, false once it is scrolled past
    new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) showStickySubnav = true;
      else if (entry.boundingClientRect.top < 0) showStickySubnav = false;
    }, { threshold: 1 }).observe(inPage);
  }
  if (tray && inPage) {
    new IntersectionObserver(([entry]) => {
      const reached = entry.isIntersecting || entry.boundingClientRect.top < 0;
      if (!tray.classList.contains('isi-sticky--full')) tray.classList.toggle('isi-sticky--hidden', reached);
    }).observe(inPage);
    tray.querySelector('.isi-expand-toggle')?.addEventListener('click', (e) => {
      const full = tray.classList.toggle('isi-sticky--full');
      const chrome = [...document.querySelectorAll('.site-header, .mobile-header')].find((h) => h.offsetHeight);
      tray.style.height = full ? `calc(100vh - ${chrome ? chrome.getBoundingClientRect().height : 0}px)` : '';
      document.documentElement.classList.toggle('u-lockPage', full);
      e.currentTarget.setAttribute('aria-expanded', String(full));
    });
  }

  const modal = document.getElementById('cookieModal');
  if (modal) {
    const confirm = modal.querySelector('.confirm-button');
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[href^="https://"]');
      if (!a || modal.contains(a) || /\.pdf($|\?)/i.test(a.getAttribute('href')) || a.classList.contains('ignore-popup')) return;
      e.preventDefault();
      const external = a.classList.contains('external-social-link');
      modal.querySelector('.external-modal-content').hidden = !external;
      modal.querySelector('.internal-modal-content').hidden = external;
      confirm.href = a.href;
      confirm.target = a.target || '_self';
      modal.showModal();
    });
    modal.addEventListener('click', (e) => { if (e.target.closest('[data-dismiss]')) modal.close(); });
    confirm.addEventListener('click', () => modal.close());
  }

  // side rail = first .hero-box height (live sets it inline; the CSS value stays where there is no hero-box)
  const rail = document.querySelector('.hpp-dtc-m-sidebar');
  const heroBox = document.querySelector('.hero-box');
  if (rail && heroBox) {
    const fit = () => { rail.style.height = `${heroBox.offsetHeight}px`; };
    fit();
    setTimeout(fit, 1000);
    if (window.matchMedia('(min-width: 768px)').matches) window.addEventListener('resize', fit);
  }

  // cookie-disclaimer bar
  const bars = [...document.querySelectorAll('.cookie-disclaimer')];
  if (bars.length) {
    const main = document.querySelector('[role="main"], main');
    const flagged = () => document.querySelectorAll('.navbar-toggle, .site-header .get-cta');
    const hideBars = () => {
      bars.forEach((b) => { b.style.display = 'none'; });
      if (main) main.style.marginTop = '0';
    };
    if (document.cookie.split('; ').some((row) => row.startsWith('cookieDisclaimer='))) {
      hideBars();
    } else {
      bars.forEach((b) => { b.style.display = 'block'; });
      if (main) main.style.marginTop = `${bars[0].offsetHeight}px`;
      if (window.matchMedia('(max-width: 1023px)').matches) flagged().forEach((el) => el.classList.toggle('no-cookie'));
    }
    document.addEventListener('click', (e) => {
      if (!e.target.closest('[data-cookie]')) return;
      e.preventDefault();
      document.cookie = 'cookieDisclaimer=true; path=/';
      hideBars();
      flagged().forEach((el) => el.classList.remove('no-cookie'));
    });
  }
})();
