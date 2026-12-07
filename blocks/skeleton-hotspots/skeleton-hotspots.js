/**
 * skeleton-hotspots — "HPP signs and symptoms": the section copy on the left, a skeleton
 * diagram on the right with six labelled hotspots; a hotspot click dims the diagram and opens a
 * yellow panel with that body part's symptoms (dynamics #12). Reconstructive
 * (stardust/eds-schema/what-is-hpp.json; prototype #signsandsymptoms).
 *
 * Authored rows:
 *   - the row holding the diagram image (<picture>/<img>, no text) — normally the first
 *   - one row per hotspot: cell 1 = the label (<p>, "SKULL AND BRAIN" — not a heading, as live),
 *     cell 2 = the panel copy (<p><strong>Skull and brain</strong></p> + <ul> of symptoms)
 *   - the section's default content (heading, paragraphs, a <strong>-only prompt paragraph,
 *     an <em>-only note paragraph) is reabsorbed into the left column (EW8 — moved, never copied)
 * Hotspot positions are bound to the diagram, so they follow the row order (1–6 — skull, teeth,
 * ribs, kidneys, muscles, bones), as the live nth-of-type rules; extra rows alternate sides.
 * Behaviour (live scripts/what-is-hpp.js): click / Enter / Space on a label shows its panel and
 * the scrim; the close control (glyph drawn in CSS) hides it.
 */

const SIDES = ['left', 'right', 'right', 'left', 'right', 'left'];

function wrap(className, ...nodes) {
  const w = document.createElement('div');
  w.className = className;
  w.append(...nodes);
  return w;
}

const mediaOf = (el) => (el.matches('picture, img') ? el : el.querySelector('picture, img'));

function reabsorbHead(block) {
  const prev = block.parentElement?.previousElementSibling;
  if (!prev || !prev.classList.contains('default-content-wrapper')) return null;
  const copy = wrap('signs-copy');
  // a paragraph that is only <em> = the italic note, only <strong> = the bold prompt
  const only = (el, tag) => el.matches('p') && el.children.length === 1
    && el.firstElementChild.matches(tag)
    && el.textContent.trim() === el.firstElementChild.textContent.trim();
  [...prev.children].forEach((el) => {
    if (only(el, 'em')) copy.append(wrap('signs-note', el));
    else if (only(el, 'strong')) copy.append(wrap('signs-impact', el));
    else copy.append(el);
  });
  prev.remove();
  return copy;
}

export default function decorate(block) {
  if (block.querySelector('.skeletonarea')) return; // EW9

  let diagram = null;
  const spots = [];
  [...block.children].forEach((row) => {
    const cells = [...row.children];
    const textCells = cells.filter((c) => c.textContent.trim());
    const media = cells.map((c) => mediaOf(c)).find(Boolean);
    if (!textCells.length && media) {
      if (!diagram) diagram = media.closest('picture') || media;
      return;
    }
    const [labelCell, ...copyCells] = textCells;
    if (!labelCell) return;
    const label = [...labelCell.children];
    const copy = copyCells.flatMap((c) => [...c.children]);
    spots.push({ label, copy });
  });

  const area = wrap('skeletonarea');
  const modal = wrap('skeletonmodal');
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'skeletonmodal-close';
  close.setAttribute('aria-label', 'Close');
  modal.append(close);

  const panels = spots.map(({ copy }) => {
    const panel = wrap('skeletonmodal-panel', ...copy);
    panel.hidden = true;
    modal.append(panel);
    return panel;
  });

  const open = (i) => {
    area.classList.add('active');
    modal.classList.add('active');
    panels.forEach((p, j) => {
      p.hidden = j !== i;
    });
  };

  spots.forEach(({ label }, i) => {
    const side = SIDES[i] || (i % 2 ? 'right' : 'left');
    const callout = wrap(`spancallout span${side} spancallout-${i + 1}`, ...label);
    callout.setAttribute('role', 'button');
    callout.tabIndex = 0;
    callout.addEventListener('click', () => open(i));
    callout.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        open(i);
      }
    });
    area.append(callout);
  });

  if (diagram) area.append(wrap('skeleton-diagram', diagram));
  area.append(modal);

  close.addEventListener('click', () => {
    area.classList.remove('active');
    modal.classList.remove('active');
  });

  const row = wrap('signs-row');
  const head = reabsorbHead(block);
  if (head) row.append(head);
  row.append(wrap('skeletonsection', area));
  block.replaceChildren(wrap('signs-container', row));
}
