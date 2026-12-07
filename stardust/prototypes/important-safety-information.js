/*
 * strensiq.com replica — /important-safety-information page behaviour.
 * Cookie disclaimer bar, ported from the source's scripts/main.js "Cookie Code" (observed live: the bar is
 * shown on a fresh visit, [role=main] gets margin-top = the FIRST .cookie-disclaimer's outer height — the
 * mobile header's, so 0 at >= 1024 where that header is hidden — and a [data-cookie] click sets the
 * cookieDisclaimer cookie and hides the bar).
 */
(() => {
  const bars = [...document.querySelectorAll('.cookie-disclaimer')];
  const main = document.querySelector('[role="main"]');
  const flagged = () => document.querySelectorAll('.navbar-toggle, .site-header .get-cta');
  const hide = () => {
    bars.forEach((b) => { b.style.display = 'none'; });
    if (main) main.style.marginTop = '0';
  };
  if (document.cookie.split('; ').some((row) => row.startsWith('cookieDisclaimer='))) {
    hide();
  } else {
    bars.forEach((b) => { b.style.display = 'block'; });
    if (main) main.style.marginTop = `${bars[0] ? bars[0].offsetHeight : 0}px`;
    if (window.matchMedia('(max-width: 1023px)').matches) flagged().forEach((el) => el.classList.toggle('no-cookie'));
  }
  document.addEventListener('click', (e) => {
    if (!e.target.closest('[data-cookie]')) return;
    e.preventDefault();
    document.cookie = 'cookieDisclaimer=true; path=/';
    hide();
    flagged().forEach((el) => el.classList.remove('no-cookie'));
  });
})();
