/*
 * strensiq.com replica — chrome behaviour, cloned from the observed live state machines
 * (stardust/replica/motion/index*.json + scripts/main.js / core.bundle.min.js):
 *  - mobile header (<1024): down past 150px → --hidden; scrolling up (y > 0) → --visible; otherwise neither
 *  - mobile menu toggle: --opened on toggle + sidenav, --menu-opened on container; any scroll closes it
 *  - ISI tray: --hidden once the in-page ISI header is reached; +/- toggles --full and locks the page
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
})();
