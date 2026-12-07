/**
 * video-grid — the live STRENSIQ Videos card grid (`.stories__grid` of `.story-card`s,
 * dynamics #13): each card is a Wistia thumbnail over a green gradient bar, a white title strip,
 * and a description below the card; a click on the thumbnail opens the Wistia popover.
 * Reconstructive (stardust/eds-schema/getting-started-on-strensiq-strensiq-videos.json
 * § patient-stories / injection-videos / os-videos / faqs-videos: 4 / 2 / 4 / 5 units).
 * Layout is count-agnostic: 1 column, 2 from 768 px, 3 from 1100 px (a 2-video grid leaves the
 * third column empty, as live). The section head (<h2>, intro, links) is default content.
 *
 * Authored rows — one row per video (DA may flatten them; the block segments on the heading):
 *   - the thumbnail image (<picture>/<img>) — the harvested Wistia still, authored
 *   - the title heading (<h3>) → the white strip under the thumbnail
 *   - description <p>(s) → below the card
 *   - a <p> whose only content is the Wistia media link
 *     (https://fast.wistia.net/embed/iframe/<id> or https://<x>.wistia.com/medias/<id>):
 *     read for the media id and removed. A Wistia link wrapping other text (a title link) is
 *     read and unwrapped instead (EW6).
 * Behaviour: click / Enter / Space on the thumbnail opens a modal <dialog> — backdrop
 * rgb(0 0 0 / 50%), Wistia's iframe player at 16:9 (1280 px max), close control top-right;
 * Esc, the close control and a backdrop click close it and drop the iframe. Playback needs the
 * media owner's Wistia domain allowlist to include the delivery host.
 *
 * @ew-exempt metadata — the Wistia source-link paragraph (the row's video URL) is config, never
 *   displayed
 */

const WISTIA = /wistia\.(?:net|com)\/(?:embed\/iframe|medias|embed\/medias)\/([a-z0-9]+)/i;
const HEADING = /^H[1-6]$/;

function wrap(className, ...nodes) {
  const w = document.createElement('div');
  w.className = className;
  w.append(...nodes);
  return w;
}

// Every authored element, in order, with the runtime's wrapTextNodes undone (#104).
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
      // HARNESS-ONLY fallback (EW5): DA always delivers a <p>; move the text nodes, never copy
      const p = document.createElement('p');
      p.append(...cell.childNodes);
      out.push(p);
    }
  });
  return out;
}

const mediaOf = (el) => (el.matches('picture, img') ? el : el.querySelector('picture, img'));

// the Wistia link of an element: { id, solo } — solo = the paragraph holds nothing but the link
function wistiaOf(el) {
  const a = el.matches('a[href]') ? el : el.querySelector('a[href]');
  if (!a) return null;
  const m = a.href.match(WISTIA);
  if (!m) return null;
  return { a, id: m[1], solo: el.textContent.trim() === a.textContent.trim() };
}

// Segment the flat node list into videos: a heading opens a video; media and links that come
// before it are buffered for it (row order picture | title, copy, link), copy after it is its.
function segment(nodes) {
  const units = [];
  let pending = null;
  let current = null;
  const fresh = () => ({
    media: null, heading: null, id: null, body: [], config: [],
  });
  nodes.forEach((el) => {
    const media = mediaOf(el);
    const link = wistiaOf(el);
    if (media && !el.textContent.trim()) {
      if (pending && pending.media) units.push(pending);
      if (!pending || pending.media) pending = fresh();
      pending.media = media.closest('picture') || media;
    } else if (HEADING.test(el.tagName)) {
      current = pending || fresh();
      pending = null;
      current.heading = el;
      units.push(current);
    } else if (link) {
      const owner = pending || current || (pending = fresh());
      if (!owner.id) owner.id = link.id;
      if (link.solo) {
        owner.config.push(el);
      } else {
        link.a.replaceWith(...link.a.childNodes);
        owner.body.push(el);
      }
    } else {
      (pending || current || (pending = fresh())).body.push(el);
    }
  });
  if (pending && (pending.media || pending.body.length)) units.push(pending);
  return units;
}

function popoverFor(block) {
  let dlg = block.querySelector(':scope > dialog.video-popover');
  if (dlg) return dlg;
  dlg = document.createElement('dialog');
  dlg.className = 'video-popover';
  dlg.setAttribute('aria-label', 'Video player');
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'video-popover-close';
  close.setAttribute('aria-label', 'Close video');
  const frame = wrap('video-popover-frame');
  dlg.append(close, frame);
  close.addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', (e) => {
    if (e.target !== dlg) return;
    const r = frame.getBoundingClientRect();
    const inside = e.clientX >= r.left && e.clientX <= r.right
      && e.clientY >= r.top && e.clientY <= r.bottom;
    if (!inside) dlg.close();
  });
  dlg.addEventListener('close', () => frame.replaceChildren());
  block.append(dlg);
  return dlg;
}

function openVideo(block, id) {
  const dlg = popoverFor(block);
  const frame = dlg.querySelector('.video-popover-frame');
  const iframe = document.createElement('iframe');
  iframe.src = `https://fast.wistia.net/embed/iframe/${id}?autoPlay=true&videoFoam=true`;
  iframe.title = 'Wistia video player';
  iframe.allow = 'autoplay; fullscreen';
  iframe.allowFullscreen = true;
  frame.replaceChildren(iframe);
  if (!dlg.open) dlg.showModal();
}

export default function decorate(block) {
  if (block.querySelector(':scope > .story')) return; // EW9: already decorated

  const units = segment(collectNodes(block));
  const stories = units.map((u) => {
    const thumb = wrap('video-thumb');
    if (u.media) thumb.append(u.media);
    const card = wrap('story-card', wrap('story-video', thumb));
    if (u.heading) card.append(wrap('story-content', wrap('story-title', u.heading)));
    const story = wrap('story', card);
    if (u.body.length) story.append(wrap('story-paragraph', ...u.body));
    if (u.id) {
      thumb.setAttribute('role', 'button');
      thumb.tabIndex = 0;
      thumb.setAttribute('aria-haspopup', 'dialog');
      if (u.heading) thumb.setAttribute('aria-label', `Play video: ${u.heading.textContent.trim()}`);
      thumb.dataset.wistiaId = u.id;
      thumb.addEventListener('click', () => openVideo(block, u.id));
      thumb.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openVideo(block, u.id);
        }
      });
    }
    u.config.forEach((el) => el.remove());
    return story;
  });

  block.replaceChildren(...stories);
}
