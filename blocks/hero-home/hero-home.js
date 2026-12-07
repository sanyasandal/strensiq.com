/**
 * hero-home — the home "anniversary" hero (live section#anniversary): the yellow promo box,
 * the headline + intro + video link, the footnote and the approval code over the green
 * gradient and the 11th-anniversary artwork. Template-slotted (stardust/eds-schema/index.json,
 * section home-hero): the prototype's inner DOM with empty slots, authored nodes MOVED in.
 *
 * Authoring — ONE cell, flat siblings in this order:
 *   p            promo badge ("Celebrating")            — text before the heading, 1st
 *   p            promo years ("Eleven Years*")          — text before the heading, 2nd
 *   h1-h6        headline (the source keeps an <h2>; the quiz owns the page <h1>)
 *   p            intro copy (a "®" is superscripted by the block, text unchanged)
 *   p > a        video line — the link text is the caption, its href the Wistia player
 *                (…/embed/iframe/<id> or …/medias/<id>); opens a player dialog
 *   p            footnote ("*Since FDA approval")
 *   p            approval code ("US/STQ-H/0855 V1 07/2026")
 *   img/picture  artwork, desktop first, mobile second (alt describes it)
 *
 * Both hero cells carry .hero-box (chrome contract: the side rail sizes to the first one).
 * The intro + video line sit in the copy column at >= 661px and below the grid under it —
 * the same nodes are moved between the two slots (no duplicate copy).
 */

const DESKTOP = '(min-width: 661px)';

function wrap(node, className) {
  const w = document.createElement('div');
  w.className = className;
  if (node) w.append(node);
  return w;
}

// Superscript "®" without changing the authored text (split the text node, wrap the glyph).
function supRegistered(el) {
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const hits = [];
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (n.textContent.includes('®') && !n.parentElement.closest('sup')) hits.push(n);
  }
  hits.forEach((textNode) => {
    let node = textNode;
    let i = node.textContent.indexOf('®');
    while (i >= 0) {
      const glyph = node.splitText(i);
      const rest = glyph.splitText(1);
      const sup = document.createElement('sup');
      glyph.replaceWith(sup);
      sup.append(glyph);
      node = rest;
      i = node.textContent.indexOf('®');
    }
  });
}

function mediaOf(el) {
  if (el.matches('picture, img')) return el.closest('picture') || el;
  return el.querySelector('picture') || el.querySelector('img');
}

function wistiaId(href) {
  const m = (href || '').match(/(?:medias|iframe)\/([a-z0-9]+)/i);
  return m ? m[1] : '';
}

function openPlayer(id) {
  let dialog = document.querySelector('dialog.hero-home-player');
  if (!dialog) {
    dialog = document.createElement('dialog');
    dialog.className = 'hero-home-player';
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'hero-home-player-close';
    close.setAttribute('aria-label', 'Close video');
    close.addEventListener('click', () => dialog.close());
    const frame = document.createElement('div');
    frame.className = 'hero-home-player-frame';
    dialog.append(close, frame);
    dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
    dialog.addEventListener('close', () => frame.replaceChildren());
    document.body.append(dialog);
  }
  const frame = dialog.querySelector('.hero-home-player-frame');
  const iframe = document.createElement('iframe');
  iframe.src = `https://fast.wistia.net/embed/iframe/${id}?autoPlay=true`;
  iframe.title = 'Video player';
  iframe.allow = 'autoplay; fullscreen';
  iframe.allowFullscreen = true;
  frame.replaceChildren(iframe);
  dialog.showModal();
}

export default async function decorate(block) {
  if (block.querySelector(':scope > .hero-grid')) return; // re-entrant (EW9)
  const nodes = [];
  [...block.querySelectorAll(':scope > div > div')].forEach((cell) => {
    [...cell.children].forEach((child) => {
      // runtime wrapTextNodes may fold a media-led cell into one <p> — expand it
      if (child.tagName === 'P' && child.querySelector('picture, img') && child.children.length > 1) {
        nodes.push(...child.children);
      } else nodes.push(child);
    });
  });

  const heading = nodes.find((n) => /^H[1-6]$/.test(n.tagName));
  const media = [];
  const before = [];
  const after = [];
  nodes.forEach((n) => {
    if (n === heading) return;
    const m = mediaOf(n);
    if (m && !n.textContent.trim()) {
      media.push(m);
      return;
    }
    if (!heading || nodes.indexOf(n) < nodes.indexOf(heading)) before.push(n);
    else after.push(n);
  });
  const videoP = after.find((n) => n.querySelector('a'));
  const texts = after.filter((n) => n !== videoP);
  const [lede, fda, approval, ...rest] = texts;

  const grid = wrap(null, 'hero-grid');
  const bg = wrap(null, 'hero-bg');
  media.forEach((m, i) => {
    bg.append(wrap(m, i === 0 ? 'hero-bg-desktop' : 'hero-bg-mobile'));
    const img = m.tagName === 'IMG' ? m : m.querySelector('img');
    if (img) {
      img.loading = 'eager';
      img.setAttribute('fetchpriority', 'high');
    }
  });

  const promoInner = wrap(null, 'hero-promo-inner');
  if (before[0]) promoInner.append(wrap(before[0], 'hero-promo-badge'));
  if (before[1]) promoInner.append(wrap(before[1], 'hero-promo-years'));
  before.slice(2).forEach((n) => promoInner.append(n));
  const promo = wrap(promoInner, 'hero-box hero-promo');

  const copy = wrap(null, 'hero-box hero-copy');
  if (heading) copy.append(wrap(heading, 'hero-headline'));
  const desktopSlot = wrap(null, 'hero-desktop-slot');
  copy.append(desktopSlot);
  grid.append(bg, promo, copy);

  const mobileSlot = wrap(null, 'hero-mobile-content');
  const moving = [];
  if (lede) {
    supRegistered(lede);
    moving.push(wrap(lede, 'hero-lede'));
  }
  if (videoP) {
    const link = videoP.querySelector('a');
    const id = wistiaId(link.getAttribute('href'));
    link.replaceWith(...link.childNodes); // EW6: the caption <p> stays, the link is the container
    const video = document.createElement('div');
    video.className = 'video-link-container';
    video.setAttribute('role', 'button');
    video.tabIndex = 0;
    if (id) video.dataset.wistiaId = id;
    const disc = document.createElement('span');
    disc.className = 'video-btn';
    disc.setAttribute('aria-hidden', 'true');
    video.append(disc, wrap(videoP, 'video-desc'));
    const play = () => { if (id) openPlayer(id); };
    video.addEventListener('click', play);
    video.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        play();
      }
    });
    moving.push(video);
  }

  const children = [grid, mobileSlot];
  if (fda) children.push(wrap(fda, 'fda-text'));
  if (approval) children.push(wrap(approval, 'approval-date'));
  rest.forEach((n) => children.push(n));
  block.replaceChildren(...children);

  const mq = window.matchMedia(DESKTOP);
  const place = () => (mq.matches ? desktopSlot : mobileSlot).append(...moving);
  place();
  mq.addEventListener('change', place);
}
