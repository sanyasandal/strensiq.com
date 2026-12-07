/*
 * /what-is-strensiq/how-strensiq-works — page behaviour, cloned from the observed live state machines
 * (stardust/replica/motion/what-is-strensiq-how-strensiq-works*.json) and the source logic in core.bundle.min.js
 * ("Page Subnav Scroll Functions" / "Sticky Header Nav"):
 *  - scroll-spy: a subnav link gets .active when its target section crosses the viewport's middle line
 *    (in-view offset = half the window height on top and bottom); the floating sub-nav links mirror it
 *  - sticky subnav (>= 1024): .pagesubnavstickpoint gets .scrolled (position: fixed) from subnav top + 60 px until
 *    the in-page ISI header; past the ISI it is display:none; above the subnav it is back in flow
 *  - < 1024: the subnav section's min-height is pinned to its own outer height (inline style, as live)
 * Chrome behaviour (mobile header morph, floating sub-nav, ISI tray, exit modal) is canon.js.
 */
(() => {
  const subNav = document.querySelector('.pagesubnav');
  const stick = document.querySelector('.pagesubnav > .pagesubnavstickpoint');
  const isiHeader = document.querySelector('.isi-inPageHeader');
  const links = [...document.querySelectorAll('.pagesubnavcntr .js-accordion__panel a, .floating-subnav .floating-subnav__menu a')];

  const pageTop = (el) => el.getBoundingClientRect().top + window.scrollY;

  // scroll-spy (in-view 'enter' with a half-window offset = the element intersects the middle line)
  const targets = [...new Set(links.map((a) => a.getAttribute('href')))].map((h) => [h, document.querySelector(h)]).filter(([, el]) => el);
  if (targets.length && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        const href = `#${e.target.id}`;
        document.querySelectorAll('.pagesubnavcntr a').forEach((a) => a.classList.toggle('active', a.getAttribute('href') === href));
        document.querySelectorAll('.floating-subnav .floating-subnav__menu a').forEach((a) => a.classList.toggle('active', a.getAttribute('href') === href));
      });
    }, { rootMargin: '-50% 0px -50% 0px' });
    targets.forEach(([, el]) => io.observe(el));
  }

  if (subNav && window.innerWidth <= 1023) {
    subNav.style.minHeight = `${subNav.offsetHeight}px`;
    subNav.style.transition = '.3s ease all';
  }

  // sticky subnav (desktop only)
  if (subNav && stick && isiHeader) {
    window.addEventListener('scroll', () => {
      if (window.innerWidth < 1024) return;
      const y = window.scrollY;
      const scrollToSubnav = pageTop(subNav) + 60;
      const isiTop = pageTop(isiHeader);
      if (y < scrollToSubnav) {
        stick.style.display = 'block';
        stick.classList.remove('scrolled');
      } else if (y < isiTop) {
        stick.style.display = 'block';
        stick.classList.add('scrolled');
      } else {
        stick.style.display = 'none';
        stick.classList.remove('scrolled');
      }
    }, { passive: true });
  }
})();

/* side rail height = the first .hero-box outer height (scripts/main.js resizeFloatingMenu: on ready, again after
   1000 ms, and on resize at >= 768 px) — canon.js does not carry it (home has no .hero-box, the rail keeps 548 px) */
(() => {
  const rail = document.querySelector('.hpp-dtc-m-sidebar');
  const box = document.querySelector('.hero-box');
  if (!rail || !box) return;
  const fit = () => { rail.style.height = `${box.offsetHeight}px`; };
  fit();
  setTimeout(fit, 1000);
  if (window.matchMedia('(min-width: 768px)').matches) window.addEventListener('resize', fit);
})();
