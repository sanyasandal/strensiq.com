/**
 * video-promo-band — a full-bleed photo band with a green box: heading + a play disc and a
 * line of copy that opens a Wistia video in a popover (live `live-with-confidence-hero`,
 * dynamics #13). Template-slotted (prototype what-is-hpp section.live-with-confidence-hero).
 *
 * Authored rows (one flat node list):
 *   - 1…n images (<picture>/<img>, each in its own paragraph), WIDEST FIRST — default: item 1
 *     shows >= 768 px, item 2 below (the live <source media="(min-width: 768px)">)
 *   - the heading (<h2>) → `.hero-box .header`
 *   - the copy paragraph whose ONLY content is a link to the Wistia media
 *     (https://fast.wistia.net/embed/iframe/<id> or https://<x>.wistia.com/medias/<id>):
 *     it becomes the popover trigger — the href is read, the anchor unwrapped (EW6) and the
 *     paragraph moved into `.video-link-container` after a generated play disc
 *   - any other node after the heading → `.hero-text`
 * Behaviour: click / Enter / Space on the trigger opens the popover — overlay rgb(0 0 0 / 50%),
 * the player iframe at its 1280 x 720 media size centred, close control top-right, Esc and an
 * overlay click close it. Playback needs the media owner's Wistia domain allowlist to include
 * the delivery host (fast.wistia.net refuses unlisted origins).
 *
 * @variants block class: tips | rwm (default: the what-is-hpp band)
 */

function wrap(className, ...nodes) {
  const w = document.createElement('div');
  w.className = className;
  w.append(...nodes);
  return w;
}

function collectNodes(block) {
  const out = [];
  block.querySelectorAll(':scope > div > div').forEach((cell) => {
    let kids = [...cell.children];
    if (kids.length === 1 && kids[0].tagName === 'P' && kids[0].querySelector('picture, img')
      && kids[0].children.length > 1) {
      kids = [...kids[0].children];
    }
    if (kids.length) {
      out.push(...kids);
    } else if (cell.textContent.trim()) {
      // HARNESS-ONLY fallback (EW5): move the text nodes into a <p>, never copy them
      const p = document.createElement('p');
      p.append(...cell.childNodes);
      out.push(p);
    }
  });
  return out;
}

const WISTIA = /wistia\.(?:net|com)\/(?:embed\/iframe|medias|embed\/medias)\/([a-z0-9]+)/i;
const mediaOf = (el) => (el.matches('picture, img') ? el : el.querySelector('picture, img'));
const isHeading = (el) => /^H[1-6]$/.test(el.tagName);

function videoLink(el) {
  if (!el.matches('p')) return null;
  const a = el.querySelector('a[href]');
  if (!a || !WISTIA.test(a.href) || el.textContent.trim() !== a.textContent.trim()) return null;
  return a;
}

function openPopover(host, id) {
  if (host.querySelector('.wistia-popover')) return;
  const pop = document.createElement('div');
  pop.className = 'wistia-popover';
  pop.setAttribute('role', 'dialog');
  pop.setAttribute('aria-modal', 'true');
  pop.setAttribute('aria-label', 'Video');
  const frame = document.createElement('div');
  frame.className = 'wistia-popover-frame';
  const iframe = document.createElement('iframe');
  iframe.src = `https://fast.wistia.net/embed/iframe/${id}?autoPlay=true`;
  iframe.title = 'Video';
  iframe.allow = 'autoplay; fullscreen';
  iframe.allowFullscreen = true;
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'wistia-popover-close';
  close.setAttribute('aria-label', 'Close');
  frame.append(iframe, close);
  pop.append(frame);
  const onKey = (e) => {
    if (e.key === 'Escape') pop.dispatchEvent(new Event('close'));
  };
  pop.addEventListener('close', () => {
    pop.remove();
    document.removeEventListener('keydown', onKey);
  });
  pop.addEventListener('click', (e) => {
    if (e.target === pop || e.target.closest('.wistia-popover-close')) {
      pop.dispatchEvent(new Event('close'));
    }
  });
  document.addEventListener('keydown', onKey);
  host.append(pop);
  close.focus();
}

export default function decorate(block) {
  if (block.querySelector(':scope > .hero-row')) return; // EW9

  const pictures = [];
  const after = [];
  let heading = null;
  let trigger = null;
  let mediaId = null;

  collectNodes(block).forEach((el) => {
    const media = mediaOf(el);
    const link = videoLink(el);
    if (media && !el.textContent.trim()) {
      pictures.push(media.closest('picture') || media);
    } else if (!heading && isHeading(el)) {
      heading = el;
    } else if (link && !trigger) {
      [, mediaId] = link.href.match(WISTIA);
      link.replaceWith(...link.childNodes);
      trigger = el;
    } else {
      after.push(el);
    }
  });

  const bg = wrap(`hero-bg hero-bg-count-${pictures.length}`);
  pictures.forEach((pic, i) => bg.append(wrap(`hero-bg-item hero-bg-item-${i + 1}`, pic)));

  const box = wrap('hero-box');
  if (heading) box.append(wrap('header', heading));
  if (after.length) box.append(wrap('hero-text', ...after));
  if (trigger) {
    const btn = document.createElement('span');
    btn.className = 'video-btn';
    const container = wrap('video-link-container', btn, trigger);
    container.setAttribute('role', 'button');
    container.tabIndex = 0;
    const open = () => {
      if (mediaId) openPopover(block, mediaId);
    };
    container.addEventListener('click', open);
    container.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        open();
      }
    });
    box.append(container);
  }

  block.replaceChildren(bg, wrap('hero-row', wrap('content', box)));
}
