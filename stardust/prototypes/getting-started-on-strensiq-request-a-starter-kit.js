/*
 * strensiq.com replica — request-a-starter-kit page behaviour. Every behaviour below fired on live
 * (stardust/replica/motion/getting-started-on-strensiq-request-a-starter-kit{,-360,-b}.json) and is cloned
 * from the source state machines (core.bundle.min.js, scripts/main.js, the page's inline form script):
 *  - page sub-nav (>= 1024): .pagesubnavstickpoint gets .scrolled (position: fixed) from sub-nav top + 60 px
 *    until the in-page ISI header, display:none past it
 *  - sub-nav scroll-spy: a link turns .active when its section crosses the viewport middle (inView, offset h/2)
 *  - floating sub-nav (< 1024): the live flag is also raised once the page sub-nav is scrolled past
 *    (main.js pageSubnavObserver, rootMargin 10px) — canon.js only knows the ISI half of it
 *  - starter-kit hotspots: click → .boxActive on the button, .active on the matching modal entry, the modal
 *    and the area (white 50 % veil); the modal's × removes both
 *  - Sitecore Experience Form: SUBMISSION BLOCKED (regulated PII, dynamic-features.md row 5) — never posts.
 *    The empty-submit validation UI observed on live is mirrored: each invalid text field gets
 *    .form-control-invalid + its .invalid-feedback shown + focus (the last invalid field keeps it); an
 *    unchecked required checkbox gets .form-checkbox-invalid on its label and colour #dc3545.
 */
(() => {
  const desktop = () => window.matchMedia('(min-width: 1024px)').matches;
  const subNav = document.querySelector('.pagesubnav');
  const stick = subNav?.querySelector('.pagesubnavstickpoint');
  const isiHeader = document.querySelector('.isi-inPageHeader');
  const pageTop = (el) => el.getBoundingClientRect().top + window.scrollY;

  /* sticky sub-nav — source: core.bundle.min.js "Sticky Header Nav" */
  const stickUpdate = () => {
    if (!stick || !isiHeader || !desktop()) return;
    const y = window.scrollY;
    const from = pageTop(subNav) + 60;
    const until = pageTop(isiHeader);
    if (y < from) { stick.style.display = 'block'; stick.classList.remove('scrolled'); }
    else if (y < until) { stick.style.display = 'block'; stick.classList.add('scrolled'); }
    else { stick.style.display = 'none'; stick.classList.remove('scrolled'); }
  };

  /* scroll-spy — source: core.bundle.min.js subNavFunction (inView offset = half the window height) */
  const links = [...document.querySelectorAll('.pagesubnavcntr .accordion__panel a, .floating-subnav .floating-subnav__menu a')];
  const inside = new Map();
  const spy = () => {
    const mid = window.innerHeight / 2;
    links.forEach((a) => {
      const href = a.getAttribute('href');
      const target = href && href.startsWith('#') ? document.querySelector(href) : null;
      if (!target) return;
      const r = target.getBoundingClientRect();
      const now = r.top <= mid && r.bottom >= mid;
      if (now && !inside.get(a)) {
        document.querySelectorAll('.pagesubnavcntr a').forEach((l) => l.classList.toggle('active', l.getAttribute('href') === href));
        document.querySelectorAll('.floating-subnav .floating-subnav__menu a').forEach((l) => l.classList.toggle('active', l.getAttribute('href') === href));
      }
      inside.set(a, now);
    });
  };

  /* floating sub-nav flag — source: main.js showStikySubnav (page sub-nav + in-page ISI observers) */
  const floating = document.querySelector('.floating-subnav');
  let showSticky = false;
  let last = window.scrollY;
  if (subNav) {
    new IntersectionObserver(([e]) => { showSticky = !e.isIntersecting && e.boundingClientRect.top < 0; }, { rootMargin: '10px', threshold: 0 }).observe(subNav);
  }
  if (isiHeader) {
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting) showSticky = true;
      else if (e.boundingClientRect.top < 0) showSticky = false;
    }, { threshold: 1 }).observe(isiHeader);
  }
  const floatUpdate = () => {
    const y = window.scrollY;
    if (floating && !desktop() && y > last && y > 150) floating.classList.toggle('floating-subnav--opened', showSticky);
    last = y <= 0 ? 0 : y;
  };

  window.addEventListener('scroll', () => { stickUpdate(); spy(); floatUpdate(); }, { passive: true });
  window.addEventListener('resize', () => { stickUpdate(); spy(); });
  stickUpdate();

  /* starter-kit hotspots — source: main.js module 7 */
  const area = document.querySelector('.starter-kit__area');
  const modal = area?.querySelector('.starter-kit__modal');
  if (area && modal) {
    const entries = [...modal.querySelectorAll(':scope > div')];
    const btns = [...area.querySelectorAll('.starter-kit-btns')];
    btns.forEach((btn) => btn.addEventListener('click', (e) => {
      e.preventDefault();
      btns.forEach((b) => b.classList.remove('boxActive'));
      btn.classList.add('boxActive');
      entries.forEach((d) => d.classList.toggle('active', d.classList.value.includes(btn.id)));
      modal.classList.add('active');
      area.classList.add('active');
    }));
    const close = (e) => { e.preventDefault(); modal.classList.remove('active'); area.classList.remove('active'); };
    const x = modal.querySelector('.close');
    x?.addEventListener('click', close);
    x?.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') close(e); });
  }

  /* Sitecore Experience Form — blocked submission + the observed empty-submit validation states.
     Data-driven so the sign-up / peer-connects / hpp-star siblings (same field signature, plus a select
     and an optional phone) reuse it: data-validate = required | email | zip5 | phone10 | checked. */
  const RULES = {
    required: (el) => el.value.trim() !== '',
    email: (el) => /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/.test(el.value),
    zip5: (el) => /^\d{5}$/.test(el.value),
    phone10: (el) => el.value === '' || /^\d{10}$/.test(el.value.replace(/\D/g, '')),
  };
  document.querySelectorAll('form.sc-form[data-submission="blocked"]').forEach((form) => {
    const check = () => {
      form.querySelectorAll('[data-validate]').forEach((el) => {
        const rule = el.dataset.validate;
        if (rule === 'checked') {
          const label = el.closest('label');
          label?.classList.toggle('form-checkbox-invalid', !el.checked);
          if (label) label.style.color = el.checked ? '#000' : '#dc3545';
          return;
        }
        const ok = (RULES[rule] || RULES.required)(el);
        const msg = el.parentElement.querySelector('.invalid-feedback');
        el.classList.toggle('form-control-invalid', !ok);
        el.classList.toggle('form-control-valid', ok);
        if (msg) msg.style.display = ok ? 'none' : 'block';
        if (!ok) el.focus();
      });
    };
    form.querySelector('.submit-btn')?.addEventListener('click', (e) => { e.preventDefault(); check(); });
    form.addEventListener('submit', (e) => e.preventDefault());
  });
})();
