/*
 * Sidekick palette: the latest Walk the Talk Test Drive report for the page the author is on.
 * The Sidekick passes the page URL as ?referrer= (plugin option "passReferrer": true).
 * Reads the report from the Walk the Talk service (scripts/wtt-config.js service.urls);
 * "Run again" works only when the service allows it (testDrive.panelRuns).
 * Everything is written with textContent.
 */
import config from '../../scripts/wtt-config.js';

const params = new URLSearchParams(window.location.search);
const referrer = params.get('referrer');
const pagePath = (() => {
  try {
    const p = new URL(referrer).pathname.replace(/\.html$/, '').replace(/\/index$/, '/');
    return p.length > 1 ? p.replace(/\/$/, '') : p;
  } catch (e) { return null; }
})();
const urls = config.service?.urls || {};
const base = (urls[window.location.origin] || urls['*'] || '').replace(/\/+$/, '');

const $ = (id) => document.getElementById(id);
const el = (tag, text, cls) => {
  const e = document.createElement(tag);
  if (text !== undefined && text !== null) e.textContent = text;
  if (cls) e.className = cls;
  return e;
};
const pct = (x) => (x === null || x === undefined ? '-' : `${Math.round(x * 100)}%`);

function meter(rate) {
  const m = el('span', null, 'meter');
  const fill = el('span');
  fill.style.width = `${Math.round((rate || 0) * 100)}%`;
  m.append(fill);
  return m;
}

function render(r) {
  $('for-page').textContent = r.filteredBy ? `Tasks that pass through ${r.filteredBy}.` : 'All tasks.';
  const alerts = r.compare?.alerts || [];
  $('alerts').hidden = !alerts.length;
  $('alerts').replaceChildren(el('b', 'Got worse'), ...alerts.map((a) => el('p', a)));
  const list = r.personas.map((p) => {
    const cmp = r.compare?.rows?.find((x) => x.id === p.id);
    const box = el('article', null, `task${cmp && cmp.delta <= -0.2 ? ' alert' : ''}`);
    box.append(el('h2', p.task), el('p', `${p.persona} · ${p.device}`));
    const line = el('p');
    line.append(meter(p.successRate), `${p.successes} of ${p.runCount} found it`);
    if (cmp && cmp.before !== null && cmp.before !== undefined) {
      const d = Math.round((cmp.after - cmp.before) * 100);
      let cls = '';
      if (d < 0) cls = 'down';
      else if (d > 0) cls = 'up';
      line.append(' ', el('span', `(before ${cmp.beforeCount}${d ? `, ${d > 0 ? '+' : ''}${d} pts` : ''})`, cls));
    }
    box.append(line);
    if (p.topLostAt) box.append(el('p', `Most got lost at ${p.topLostAt}`));
    if (p.mustSeenRate !== null && p.mustSeenRate !== undefined) box.append(el('p', `Required content seen: ${pct(p.mustSeenRate)}`));
    const ok = p.runs.find((x) => x.outcome === 'success');
    if (ok) box.append(el('small', `A path that worked: ${ok.actions.join(' → ')}`));
    return box;
  });
  $('tasks').replaceChildren(...(list.length ? list : [el('p', 'No persona task passes through this page.')]));
  $('status').textContent = `Report from ${new Date(r.generatedAt).toLocaleString()} · ${r.origin}${r.compare ? ` · compared with ${r.compare.against.label || r.compare.against.origin}` : ''}`;
}

async function load() {
  if (!base) { $('status').textContent = 'No Walk the Talk service is configured for this origin.'; return; }
  $('status').textContent = 'Loading…';
  try {
    const res = await fetch(`${base}/test-drive/report${pagePath ? `?path=${encodeURIComponent(pagePath)}` : ''}`, { credentials: 'omit' });
    const body = await res.json();
    if (!res.ok) { $('status').textContent = body.hint || body.error || `Error ${res.status}`; return; }
    render(body);
  } catch (e) {
    $('status').textContent = 'The Walk the Talk service is not reachable (is it running?).';
  }
}

async function runAgain() {
  $('status').textContent = 'Starting a run…';
  try {
    const res = await fetch(`${base}/test-drive/run`, { method: 'POST', credentials: 'omit' });
    const body = await res.json();
    if (!res.ok) { $('status').textContent = body.hint || body.error; return; }
    $('status').textContent = 'Running: personas are trying their tasks. This takes a few minutes.';
    const poll = async () => {
      const s = await (await fetch(`${base}/test-drive/status`, { credentials: 'omit' })).json();
      if (s.running) setTimeout(poll, 5000); else load();
    };
    setTimeout(poll, 5000);
  } catch (e) { $('status').textContent = 'Could not start a run.'; }
}

$('refresh').addEventListener('click', load);
$('run').addEventListener('click', runAgain);
load();
