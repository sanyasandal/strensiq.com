/**
 * events-list — the live /events "Upcoming Events" list (`section.event-list-section`, dynamics
 * #14 events-feed). INTERIM tier (owner decision A2): the live list is client-rendered from a
 * third-party Jitterbit API with a client-side key and was EMPTY at capture, so this block renders
 * the captured state — the header, the intro copy, the All / In-Person / Virtual filter chips and
 * the loading spinner over an empty list — and never calls that API. Template-slotted; built from
 * the events capture + live computed styles (no prototype).
 *
 * Authored rows (one flat list):
 *   - the list title (<h2> "Upcoming Events"; the page's <h1> is the hero) → `.event-list-title`
 *   - intro <p>(s) → `.event-list-text`: the live copy is one paragraph with <br>s shown at
 *     >= 1024 px only — author a paragraph per blank-line break (the live <br><br>) and a
 *     Shift+Enter line break for the single one; below 1024 px the paragraphs run on as one and
 *     the line break is hidden, as live
 *   - a <ul> of the filter labels → `.event-list-filters` (the first one is active; a click /
 *     Enter / Space moves the active state — there are no events to filter until A2)
 *   - any other node → after the intro
 * The spinner is a generated, aria-hidden, CSS-only element (the live `.loader`).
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
    const kids = [...cell.children];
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

function bindFilters(list) {
  const items = [...list.querySelectorAll(':scope > li')];
  const select = (li) => items.forEach((x) => x.setAttribute('aria-pressed', String(x === li)));
  items.forEach((li, i) => {
    li.setAttribute('role', 'button');
    li.tabIndex = 0;
    li.setAttribute('aria-pressed', String(i === 0));
    li.addEventListener('click', () => select(li));
    li.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        select(li);
      }
    });
  });
}

export default function decorate(block) {
  if (block.querySelector(':scope > .event-list-header')) return; // EW9

  let heading = null;
  let filters = null;
  const text = [];
  collectNodes(block).forEach((el) => {
    if (!heading && /^H[1-6]$/.test(el.tagName)) heading = el;
    else if (!filters && el.matches('ul, ol')) filters = el;
    else text.push(el);
  });

  const intro = wrap('event-list-intro');
  if (heading) intro.append(wrap('event-list-title', heading));
  if (text.length) intro.append(wrap('event-list-text', ...text));
  const header = wrap('event-list-header', intro);
  if (filters) {
    bindFilters(filters);
    header.append(wrap('event-list-filters', filters));
  }

  const loader = wrap('event-list-loader');
  loader.setAttribute('aria-hidden', 'true');
  block.replaceChildren(header, wrap('event-list-events', loader));
}
