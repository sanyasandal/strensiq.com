/**
 * faq — the FAQ list of /life-with-strensiq/faqs (live section.hpp-dtc-faqs-textContent):
 * question/answer groups, all expanded at rest as live, separated by thin rules. Reconstructive
 * (one row per Q/A; built from the capture stardust/current/pages/life-with-strensiq-faqs.*,
 * values from the live computed styles at 1440 / 360).
 *
 * Authored rows: one row per Q/A — cell 1 = the question (<h2>, as live; a <p> also works),
 * cell 2 = the answer (one or more <p>/<ul>). A one-cell row is read as heading-then-answer.
 * A section head above the block stays default content.
 * Links inside answers stay plain links; a link to a Wistia media
 * (https://fast.wistia.net/embed/iframe/<id> or https://<x>.wistia.com/medias/<id>) opens the
 * video popover instead of navigating (live `wistia_embed … popoverContent=link`). Playback
 * needs the media owner's Wistia domain allowlist to include the delivery host.
 * The separators between groups are generated <hr> elements (presentational, never authored).
 */

function wrap(className, ...nodes) {
  const w = document.createElement('div');
  w.className = className;
  w.append(...nodes);
  return w;
}

const WISTIA = /wistia\.(?:net|com)\/(?:embed\/iframe|medias|embed\/medias)\/([a-z0-9]+)/i;
const isHeading = (el) => /^H[1-6]$/.test(el.tagName);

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
  if (block.querySelector(':scope > .faq-grid')) return; // EW9

  const groups = [];
  [...block.children].forEach((row) => {
    const cells = [...row.children].filter((c) => c.textContent.trim());
    if (!cells.length) return;
    let question = [];
    let answer = [];
    if (cells.length > 1) {
      question = [...cells[0].children];
      answer = cells.slice(1).flatMap((c) => [...c.children]);
    } else {
      const nodes = [...cells[0].children];
      const h = nodes.find(isHeading) || nodes[0];
      question = h ? [h] : [];
      answer = nodes.filter((n) => n !== h);
    }
    const group = wrap('faq-group');
    if (question.length) group.append(wrap('faq-question', ...question));
    if (answer.length) group.append(wrap('faq-answer', ...answer));
    groups.push(group);
  });

  const container = wrap('faq-container');
  groups.forEach((group, i) => {
    if (i) {
      const hr = document.createElement('hr');
      hr.className = 'faq-separator';
      container.append(hr);
    }
    container.append(group);
  });

  container.querySelectorAll('.faq-answer a[href]').forEach((a) => {
    const m = a.href.match(WISTIA);
    if (!m) return;
    a.addEventListener('click', (e) => {
      e.preventDefault();
      openPopover(block, m[1]);
    });
  });

  block.replaceChildren(wrap('faq-grid', wrap('faq-row', container)));
}
