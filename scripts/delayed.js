/*
 * Delayed chrome behaviour (loaded by loadDelayed in scripts.js):
 *  - exit-link interstitial: every https link that is not a PDF, not on this site and not on
 *    the live site's ignore-popup list opens the "You are leaving Strensiq.com" dialog
 *    (canon.js / live scripts/main.js). Third-party hosts (the live `external-social-link`
 *    class) show the third-party copy; every other host shows the HCP copy — as live.
 *  - external-link targets: live authors target="_blank" on off-site links; DA cannot carry
 *    the attribute, so it is applied at click time from the same rules.
 * Copy comes from the authored /fragments/exit-modal document (section 1: h3 title, the HCP
 * copy, the third-party copy; section 2: the Continue label, the Stay label).
 * The live ignore-popup / external-social-link classes are author-side classes DA strips,
 * so they are re-derived from the href (stardust/eds-block-library.md § Chrome runtime).
 */
// eslint-disable-next-line import/no-cycle
import { loadFragment } from '../blocks/fragment/fragment.js';

const SITE_HOSTS = ['strensiq.com', 'www.strensiq.com'];

// live `ignore-popup` links (captured on all 20 pages)
const IGNORE_HOSTS = [
  'alexiononesource.com',
  'www.alexiononesource.com',
  'policy.cookiereports.com',
  'hppregistry.com',
  'www.hppregistry.com',
];

// live `external-social-link` hosts → third-party copy
const THIRD_PARTY_HOSTS = [
  'facebook.com',
  'instagram.com',
  'youtube.com',
  'softbones.org',
  'rarediseases.org',
  'kidscaringforkids.org',
  'globalgenes.org',
];

// live off-site links without target="_blank"
const SAME_TAB = [/^https:\/\/policy\.cookiereports\.com\//i, /^https:\/\/alexion\.com$/i];

const bare = (host) => host.replace(/^www\./, '');

function parse(a) {
  try {
    return new URL(a.href);
  } catch (e) {
    return null;
  }
}

function isOffSite(url) {
  return url.hostname !== window.location.hostname && !SITE_HOSTS.includes(url.hostname);
}

function ignoresPopup(a, url) {
  if (IGNORE_HOSTS.includes(url.hostname)) return true;
  if (bare(url.hostname) !== 'alexion.com') return false;
  const path = url.pathname.toLowerCase();
  // alexion.com/Legal…, /contact-alexion and the trailing-slash home link are ignore-popup;
  // the footer logo's bare https://alexion.com is not (live)
  return path.startsWith('/legal') || path.startsWith('/contact-alexion')
    || a.getAttribute('href') === 'https://alexion.com/';
}

function applyTarget(a, url) {
  if (a.hasAttribute('target') || !isOffSite(url)) return;
  const href = a.getAttribute('href') || '';
  if (SAME_TAB.some((re) => re.test(href))) return;
  a.target = '_blank';
  a.rel = 'noopener';
}

let modalPromise;

async function buildModal() {
  const fragment = await loadFragment('/fragments/exit-modal');
  if (!fragment) return null;
  const [copy, actions] = [...fragment.querySelectorAll('.default-content-wrapper')];
  if (!copy) return null;

  const dialog = document.createElement('dialog');
  dialog.className = 'exit-modal';
  dialog.id = 'cookieModal';
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'exit-modal-close';
  close.dataset.dismiss = '';
  close.setAttribute('aria-label', 'Close');
  const glyph = document.createElement('span');
  glyph.setAttribute('aria-hidden', 'true');
  glyph.textContent = '×';
  close.append(glyph);

  const body = document.createElement('div');
  body.className = 'exit-modal-body';
  const title = copy.querySelector('h1, h2, h3, h4');
  const texts = [...copy.children].filter((el) => el !== title);
  if (title) {
    title.id = 'exit-modal-title';
    dialog.setAttribute('aria-labelledby', title.id);
    body.append(title);
  }
  const [internal, external] = texts;
  if (internal) internal.classList.add('internal-modal-content');
  if (external) external.classList.add('external-modal-content');
  body.append(...texts);

  const footer = document.createElement('div');
  footer.className = 'exit-modal-footer';
  const confirm = document.createElement('a');
  confirm.className = 'btn confirm-button';
  confirm.rel = 'noopener';
  const stay = document.createElement('button');
  stay.type = 'button';
  stay.className = 'btn';
  stay.dataset.dismiss = '';
  const labels = actions ? [...actions.querySelectorAll('p')] : [];
  if (labels[0]) confirm.append(...labels[0].childNodes);
  if (labels[1]) stay.append(...labels[1].childNodes);
  footer.append(confirm, stay);

  dialog.append(close, body, footer);
  dialog.addEventListener('click', (e) => {
    if (e.target.closest('[data-dismiss]')) dialog.close();
  });
  confirm.addEventListener('click', () => dialog.close());
  document.body.append(dialog);
  return dialog;
}

function getModal() {
  if (!modalPromise) modalPromise = buildModal().catch(() => null);
  return modalPromise;
}

document.addEventListener('click', async (e) => {
  const a = e.target.closest('a[href^="https://"]');
  if (!a || a.closest('.exit-modal')) return;
  const url = parse(a);
  if (!url) return;
  applyTarget(a, url);
  if (!isOffSite(url) || /\.pdf($|\?)/i.test(url.pathname) || ignoresPopup(a, url)) return;
  e.preventDefault();
  const modal = await getModal();
  if (!modal) {
    window.open(a.href, a.target || '_self');
    return;
  }
  const thirdParty = THIRD_PARTY_HOSTS.includes(bare(url.hostname));
  const internal = modal.querySelector('.internal-modal-content');
  const external = modal.querySelector('.external-modal-content');
  if (external) external.hidden = !thirdParty;
  if (internal) internal.hidden = thirdParty;
  const confirm = modal.querySelector('.confirm-button');
  confirm.href = a.href;
  confirm.target = a.target || '_self';
  modal.showModal();
});

// warm the dialog so the first click opens it without a fetch
getModal();
