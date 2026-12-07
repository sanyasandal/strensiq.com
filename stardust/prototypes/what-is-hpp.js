/*
 * strensiq.com replica — "What is HPP?" page behaviour, cloned from the live sources (scripts/what-is-hpp.js,
 * js/core.bundle.min.js, scripts/main.js) and limited to what fired in stardust/replica/motion/what-is-hpp*.json:
 *  - skeleton hotspots: a callout click shows its symptom panel and activates the scrim + modal; × closes it
 *  - page sub-nav: in-view "enter" at the viewport's middle line marks the matching jump link .active (sub-nav and
 *    floating sub-nav); a same-page link click clears .active and animates the scroll (1000 ms, jQuery swing) to
 *    the target − 130 px (≥ 1024) / − 56 px (< 1024)
 *  - sticky sub-nav (≥ 1024): .pagesubnavstickpoint gets .scrolled between sub-nav top + 60 and the in-page ISI
 *    header, and is hidden below it
 *  - floating sub-nav (< 1024): opens on scroll-down past 150 px once the sub-nav has scrolled out of view (the
 *    page's .subnav-intersected observer, sharing one flag with the in-page ISI observer as on live)
 *  - video band: the Wistia popover (media 1ydl2nws1m) opens on click
 */
(() => {
  /* ---------- skeleton hotspots ---------- */
  const area = document.querySelector('.skeletonarea');
  const modal = area?.querySelector('.skeletonmodal');
  if (area && modal) {
    const panels = [...modal.querySelectorAll(':scope > div')];
    area.querySelectorAll('.spancallout').forEach((callout, i) => {
      callout.addEventListener('click', () => {
        area.classList.add('active');
        modal.classList.add('active');
        panels.forEach((p, j) => { p.hidden = j !== i; });
      });
    });
    modal.querySelector('legend')?.addEventListener('click', () => {
      area.classList.remove('active');
      modal.classList.remove('active');
    });
  }

  /* ---------- jump links: active state on in-view enter ---------- */
  const linkSets = [...document.querySelectorAll('.pagesubnavcntr .accordion__panel a, .floating-subnav__menu a')];
  const subnavLinks = [...document.querySelectorAll('.pagesubnav a')];
  const hrefs = [...new Set(linkSets.map((a) => a.getAttribute('href')))];
  const targets = hrefs.map((h) => ({ h, el: document.querySelector(h), inView: false })).filter((t) => t.el);
  const setActive = (h) => {
    linkSets.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === h));
  };
  const checkInView = () => {
    const mid = window.innerHeight / 2;
    targets.forEach((t) => {
      const r = t.el.getBoundingClientRect();
      const now = r.top < mid && r.bottom > mid;
      if (now && !t.inView) setActive(t.h);
      t.inView = now;
    });
  };
  // in-view.js checks through a 100 ms leading + trailing throttle
  let ivLast = 0; let ivTimer = null;
  const throttled = () => {
    const wait = 100 - (Date.now() - ivLast);
    if (wait <= 0) { clearTimeout(ivTimer); ivTimer = null; ivLast = Date.now(); checkInView(); }
    else if (!ivTimer) ivTimer = setTimeout(() => { ivLast = Date.now(); ivTimer = null; checkInView(); }, wait);
  };
  window.addEventListener('scroll', throttled, { passive: true });
  window.addEventListener('resize', throttled);
  window.addEventListener('load', checkInView);

  /* ---------- same-page links: clear .active, animated scroll ---------- */
  const clearActive = () => subnavLinks.forEach((a) => a.classList.remove('active'));
  const swing = (p) => 0.5 - Math.cos(p * Math.PI) / 2;
  const animateTo = (top) => {
    const from = window.scrollY; const t0 = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - t0) / 1000);
      window.scrollTo(0, from + (top - from) * swing(p));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a');
    if (!a) return;
    clearActive();
    const href = a.getAttribute('href') || '';
    if (!href.startsWith('#') || href === '#' || href === '#0') return;
    const target = document.querySelector(href);
    if (!target) return;
    e.preventDefault();
    const offset = target.id === 'ISI' ? 0 : (window.innerWidth <= 1023 ? 56 : 130);
    animateTo(target.getBoundingClientRect().top + window.scrollY - offset);
  });

  /* ---------- sticky sub-nav (≥ 1024) ---------- */
  const subnav = document.querySelector('.pagesubnav');
  const stick = subnav?.querySelector(':scope > .pagesubnavstickpoint');
  const isiHeader = document.querySelector('.isi-inPageHeader');
  const pageTop = (el) => el.getBoundingClientRect().top + window.scrollY;
  window.addEventListener('scroll', () => {
    if (!isiHeader || !stick || window.innerWidth < 1024) return;
    const y = window.scrollY;
    const toSubnav = pageTop(subnav) + 60;
    const toIsi = pageTop(isiHeader);
    if (y < toSubnav) { stick.style.display = 'block'; stick.classList.remove('scrolled'); }
    else if (y < toIsi) { stick.style.display = 'block'; stick.classList.add('scrolled'); }
    else { stick.style.display = 'none'; stick.classList.remove('scrolled'); }
  }, { passive: true });

  /* ---------- floating sub-nav (< 1024): the live page's shared showStikySubnav flag ---------- */
  const floating = document.querySelector('.floating-subnav');
  const intersected = document.querySelector('.subnav-intersected');
  let showSticky = false;
  let lastScroll = window.scrollY;
  if (intersected) {
    new IntersectionObserver(([entry]) => {
      showSticky = !entry.isIntersecting && entry.boundingClientRect.top < 0;
    }, { rootMargin: '10px', threshold: 0 }).observe(intersected);
  }
  if (isiHeader) {
    new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) showSticky = true;
      else if (entry.boundingClientRect.top < 0) showSticky = false;
    }, { threshold: 1 }).observe(isiHeader);
  }
  window.addEventListener('scroll', () => {
    const y = window.scrollY;
    if (floating && window.matchMedia('(max-width: 1023px)').matches) {
      floating.classList.toggle('floating-subnav--opened', showSticky && y > lastScroll && y > 150);
    }
    lastScroll = y <= 0 ? 0 : y;
  }, { passive: true });

  /* ---------- video band: Wistia popover ---------- */
  const videoLink = document.querySelector('.live-with-confidence-hero .video-link-container');
  if (videoLink) {
    const id = [...videoLink.classList].find((c) => c.startsWith('wistia_async_'))?.slice(13);
    let pop = null;
    const close = () => { pop?.remove(); pop = null; document.removeEventListener('keydown', onKey); };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    videoLink.addEventListener('click', () => {
      if (pop || !id) return;
      pop = document.createElement('div');
      pop.className = 'wistia-popover';
      pop.setAttribute('role', 'dialog');
      pop.setAttribute('aria-modal', 'true');
      pop.innerHTML = `<div class="wistia-popover__frame"><iframe src="https://fast.wistia.net/embed/iframe/${id}?autoPlay=true" title="Video" allow="autoplay; fullscreen" allowfullscreen></iframe><button type="button" class="wistia-popover__close" aria-label="Close">×</button></div>`;
      pop.addEventListener('click', (e) => { if (e.target === pop || e.target.closest('.wistia-popover__close')) close(); });
      document.addEventListener('keydown', onKey);
      document.body.append(pop);
    });
  }
})();
