/*
 * strensiq.com replica — STRENSIQ Videos page behaviour. Only what fired in
 * stardust/replica/motion/getting-started-on-strensiq-strensiq-videos{,-360}.json, with the live triggers and
 * values (core.bundle.min.js "Page Subnav Scroll Functions" + scripts/main.js pageSubnavObserver):
 *  - scroll-spy: a sub-nav link turns .active when its section crosses the viewport's middle line (inView, offset ½ vh)
 *  - in-page anchor links animate to target − 130px (≤1023: − 56px; #ISI: 0) over 1000 ms, jQuery "swing"
 *  - >=1024: .pagesubnavstickpoint gets .scrolled (fixed top) from subnav top + 60 until the in-page ISI header,
 *    then display:none
 *  - <1024: the floating sub-nav also opens once the page sub-nav is scrolled past (live shares one flag between
 *    the .subnav-intersected observer and the in-page ISI observer; canon.js only carries the ISI half)
 *  - Wistia popover: E-v1.js refuses this origin ("not authorized to be embedded here" — the account's domain
 *    allowlist), so the thumbnails are the harvested deliveries and the click opens the observed lightbox around
 *    Wistia's own iframe player (same media ids) — no player code here.
 */
(() => {
  const links = [...document.querySelectorAll('.pagesubnavcntr .accordion__panel a')];
  const setActive = (href) => {
    links.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === href));
  };
  const spy = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) setActive(`#${e.target.id}`); });
  }, { rootMargin: '-50% 0px -50% 0px', threshold: 0 });
  links.forEach((a) => {
    const t = document.querySelector(a.getAttribute('href'));
    if (t) spy.observe(t);
  });

  const swing = (p) => 0.5 - Math.cos(p * Math.PI) / 2;
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href*="#"]');
    if (!a || a.getAttribute('href') === '#' || a.getAttribute('href') === '#0') return;
    if (a.pathname.replace(/^\//, '') !== location.pathname.replace(/^\//, '') || a.hostname !== location.hostname) return;
    const target = a.hash && document.getElementById(a.hash.slice(1));
    if (!target) return;
    e.preventDefault();
    let offset = window.innerWidth <= 1023 ? 56 : 130;
    if (target.id === 'ISI') offset = 0;
    const from = window.scrollY;
    const to = target.getBoundingClientRect().top + window.scrollY - offset;
    const t0 = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - t0) / 1000);
      window.scrollTo(0, from + (to - from) * swing(p));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });

  const subNav = document.querySelector('.pagesubnav');
  const stick = subNav?.querySelector(':scope > .pagesubnavstickpoint');
  const isiHeader = document.querySelector('.isi-inPageHeader');
  const top = (el) => el.getBoundingClientRect().top + window.scrollY;
  const floating = document.querySelector('.floating-subnav');
  let sticky = false;
  let last = window.scrollY;
  window.addEventListener('scroll', () => {
    const y = window.scrollY;
    if (stick && isiHeader && window.innerWidth >= 1024) {
      const from = top(subNav) + 60;
      const until = top(isiHeader);
      stick.style.display = y < until || y < from ? 'block' : 'none';
      stick.classList.toggle('scrolled', y >= from && y < until);
    }
    if (floating && window.matchMedia('(max-width: 1023px)').matches) {
      if (y > last && y > 150) floating.classList.toggle('floating-subnav--opened', sticky);
    }
    last = y <= 0 ? 0 : y;
  }, { passive: true });

  if (subNav) {
    new IntersectionObserver(([e]) => {
      sticky = !e.isIntersecting && e.boundingClientRect.top < 0;
    }, { rootMargin: '10px', threshold: 0 }).observe(subNav);
  }
  if (isiHeader) {
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting) sticky = true;
      else if (e.boundingClientRect.top < 0) sticky = false;
    }, { threshold: 1 }).observe(isiHeader);
  }
})();

/* Wistia popover: thumbnail click / Enter / Space opens the lightbox around Wistia's own iframe player */
(() => {
  const dlg = document.querySelector('.wistia-popover');
  if (!dlg) return;
  const frame = dlg.querySelector('.wistia-popover__frame');
  const close = () => { dlg.close(); frame.replaceChildren(); };
  const open = (id) => {
    const f = document.createElement('iframe');
    f.src = `https://fast.wistia.net/embed/iframe/${id}?autoPlay=true&videoFoam=true`;
    f.allow = 'autoplay; fullscreen';
    f.title = 'Wistia video player';
    frame.replaceChildren(f);
    dlg.showModal();
  };
  document.querySelectorAll('.story__video [data-wistia-id]').forEach((el) => {
    const thumb = el.querySelector('.wistia_thumbnail');
    thumb.addEventListener('click', () => open(el.dataset.wistiaId));
    thumb.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(el.dataset.wistiaId); } });
  });
  dlg.querySelector('.wistia-popover__close').addEventListener('click', close);
  dlg.addEventListener('click', (e) => { if (e.target === dlg) close(); });
  dlg.addEventListener('cancel', () => frame.replaceChildren());
})();
