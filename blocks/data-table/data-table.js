/**
 * data-table — the clinical data tables of /what-is-strensiq/how-strensiq-helps (live: the
 * "STRENSIQ SIDE EFFECTS" adverse-reaction table and the "STUDIED IN ALL AGES" study chart,
 * both shipped as outlined-text SVG images on the source). Reconstructive: a genuine
 * <table> built from the authored rows (D10 exception — a data table may run past 4 columns),
 * the caption and footnotes stay default content around the block. Built from the sibling
 * capture (stardust/current/pages/what-is-strensiq-how-strensiq-helps.html + the two SVGs),
 * there is no gated prototype for it.
 *
 * Authored rows — one block row per table row, one cell per column:
 *   - header rows = the LEADING rows whose every non-empty cell is entirely bold (<strong>);
 *     they become <thead> rows of <th scope="col">
 *   - in a header row an EMPTY cell right of a filled one widens that header (colspan) — the
 *     live "Perinatal/Infantile-onset HPP" group header; a leading empty header cell stays an
 *     empty corner cell
 *   - body rows: the first cell is the row label (<th scope="row">), the rest are <td>
 *   - cell content moves as authored (<p>, <strong> for the bold runs, <sup> footnote marks)
 * The table lays out at the source artwork's width (1160 px; `studies` 1158 px) and is scaled
 * to its column with CSS zoom below that, as the live image scales.
 *
 * @variants block class: studies (default none) — default = the side-effects table look
 *   (green header band, alternating lime rows); studies = one colour per study column
 */

const DESIGN_WIDTH = { default: 1160, studies: 1158 };
// the artwork's column count — a table of that shape gets the artwork's column widths (CSS)
const COLUMN_COUNT = 5;

const isBoldOnly = (cell) => {
  const text = cell.textContent.replace(/\s+/g, '');
  if (!text) return true;
  const bold = [...cell.querySelectorAll('strong, b')]
    .filter((el) => !el.parentElement.closest('strong, b'))
    .map((el) => el.textContent)
    .join('')
    .replace(/\s+/g, '');
  return bold === text;
};

const isEmpty = (cell) => !cell.textContent.trim() && !cell.querySelector('picture, img');

function makeCell(tag, cell, scope) {
  const el = document.createElement(tag);
  if (scope) el.scope = scope;
  el.append(...cell.childNodes); // EW1: the authored nodes move, never copied
  return el;
}

export default function decorate(block) {
  if (block.querySelector(':scope > .data-table-frame')) return; // EW9: already decorated

  const rows = [...block.children].map((row) => [...row.children]);
  if (!rows.length) return;

  let headCount = 0;
  while (headCount < rows.length
    && rows[headCount].some((c) => !isEmpty(c))
    && rows[headCount].every(isBoldOnly)) {
    headCount += 1;
  }
  if (headCount === rows.length) headCount = 1;

  const variant = block.classList.contains('studies') ? 'studies' : 'default';
  const table = document.createElement('table');
  const columnCount = Math.max(...rows.map((r) => r.length));
  if (columnCount === COLUMN_COUNT) {
    const colgroup = document.createElement('colgroup');
    for (let i = 1; i <= columnCount; i += 1) {
      const col = document.createElement('col');
      col.className = `col-${i}`;
      colgroup.append(col);
    }
    table.append(colgroup);
    table.classList.add('artwork-columns');
  }

  const thead = document.createElement('thead');
  const tbody = document.createElement('tbody');
  rows.forEach((cells, r) => {
    const tr = document.createElement('tr');
    if (r < headCount) {
      let last = null;
      cells.forEach((cell) => {
        if (last && isEmpty(cell)) {
          last.colSpan += 1;
          return;
        }
        last = makeCell('th', cell, 'col');
        tr.append(last);
      });
      thead.append(tr);
    } else {
      cells.forEach((cell, c) => tr.append(c === 0 ? makeCell('th', cell, 'row') : makeCell('td', cell)));
      tbody.append(tr);
    }
  });
  if (thead.children.length) table.append(thead);
  table.append(tbody);

  const frame = document.createElement('div');
  frame.className = 'data-table-frame';
  frame.append(table);
  block.replaceChildren(frame);

  // scale the artwork-width table to its column, as the live image does (measured, never authored)
  const design = DESIGN_WIDTH[variant];
  const fit = () => {
    const zoom = Math.min(1, frame.clientWidth / design);
    table.style.zoom = zoom < 1 ? zoom.toFixed(4) : '';
  };
  if ('ResizeObserver' in window) new ResizeObserver(fit).observe(frame);
  fit();
}
