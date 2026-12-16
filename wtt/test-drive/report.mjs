// Test Drive report: per-persona success, where personas got lost, must-see content, page
// accessibility and speed, and the comparison with a baseline or the live site. Pure.

const pct = (x) => (x === null || x === undefined ? '-' : `${Math.round(x * 100)}%`);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[c]));

export function summarize({
  env, origin, personas, results, metrics, usage, model, settings, ms,
}) {
  return {
    generatedAt: new Date().toISOString(),
    env,
    origin,
    model,
    settings,
    durationMs: ms,
    usage,
    personas: personas.map((p) => {
      const runs = results.get(p.id) || [];
      const successes = runs.filter((r) => r.outcome === 'success');
      const lost = {};
      runs.filter((r) => r.outcome !== 'success').forEach((r) => { lost[r.lostAt] = (lost[r.lostAt] || 0) + 1; });
      const topLostAt = Object.entries(lost).sort((a, b) => b[1] - a[1])[0]?.[0] || null;
      const outcomes = {};
      runs.forEach((r) => { outcomes[r.outcome] = (outcomes[r.outcome] || 0) + 1; });
      const steps = successes.map((r) => r.steps).sort((a, b) => a - b);
      const seen = runs.filter((r) => r.mustSeen !== null);
      return {
        ...p,
        runCount: runs.length,
        successes: successes.length,
        successRate: runs.length ? successes.length / runs.length : 0,
        medianSteps: steps.length ? steps[Math.floor(steps.length / 2)] : null,
        outcomes,
        lostAt: lost,
        topLostAt,
        mustSeenRate: seen.length ? seen.filter((r) => r.mustSeen).length / seen.length : null,
        runs,
      };
    }),
    pages: metrics,
  };
}

export function diffReports(before, after, { dropAlert = 0.2 } = {}) {
  const rows = after.personas.map((a) => {
    const b = before.personas.find((x) => x.id === a.id);
    if (!b) return { id: a.id, before: null, after: a.successRate, delta: null };
    const delta = a.successRate - b.successRate;
    return {
      id: a.id,
      persona: a.persona,
      task: a.task,
      before: b.successRate,
      after: a.successRate,
      beforeCount: `${b.successes}/${b.runCount}`,
      afterCount: `${a.successes}/${a.runCount}`,
      delta,
      stepsBefore: b.medianSteps,
      stepsAfter: a.medianSteps,
      lostAtBefore: b.topLostAt,
      lostAtAfter: a.topLostAt,
      mustSeenBefore: b.mustSeenRate,
      mustSeenAfter: a.mustSeenRate,
    };
  });
  const alerts = [];
  rows.forEach((r) => {
    if (r.delta !== null && r.delta <= -dropAlert) {
      alerts.push(`${r.id}: "${r.task}" ${r.beforeCount} -> ${r.afterCount}${r.lostAtAfter ? ` (now lost at ${r.lostAtAfter})` : ''}`);
    }
    if (r.mustSeenBefore !== null && r.mustSeenAfter !== null && r.mustSeenAfter < r.mustSeenBefore - dropAlert) {
      alerts.push(`${r.id}: must-see content seen ${pct(r.mustSeenBefore)} -> ${pct(r.mustSeenAfter)}`);
    }
  });
  const pages = [];
  Object.entries(after.pages || {}).forEach(([p, m]) => {
    const b = before.pages?.[p];
    if (!b || !m.a11y || !b.a11y || m.a11y.error || b.a11y.error) return;
    // Counts move with page state (scroll, open trays); a rule that was not failing before is a real change.
    const ids = (x) => new Set((x.a11y.rules || []).filter((r) => /\((serious|critical)/.test(r)).map((r) => r.split(' ')[0]));
    const was = ids(b);
    const fresh = [...ids(m)].filter((r) => !was.has(r));
    if (fresh.length) {
      pages.push({ path: p, newRules: fresh });
      alerts.push(`${p}: new accessibility failures: ${fresh.join(', ')}`);
    }
  });
  return {
    against: { env: before.env, origin: before.origin, generatedAt: before.generatedAt, label: before.label || null },
    rows,
    pages,
    alerts,
  };
}

export function renderHtml(r) {
  const bar = (x) => `<span class="bar"><span style="width:${Math.round((x || 0) * 100)}%"></span></span>`;
  const personas = r.personas.map((p) => {
    const cmp = r.compare?.rows.find((x) => x.id === p.id);
    const lost = Object.entries(p.lostAt).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${esc(k)} (${v})`).join(', ');
    const sample = p.runs.slice(0, 3).map((run) => `<li>${esc(run.outcome)}: ${esc(run.actions.join(' → '))}</li>`).join('');
    return `<tr${cmp && cmp.delta !== null && cmp.delta <= -0.2 ? ' class="alert"' : ''}>
<td><b>${esc(p.persona)}</b><br><small>${esc(p.device)} · starts ${esc(p.start)}</small></td>
<td>${esc(p.task)}<br><small>success: ${esc(p.successPage)}${p.successText ? ` · “${esc(p.successText)}”` : ''}</small></td>
<td>${bar(p.successRate)} ${p.successes}/${p.runCount}${cmp && cmp.before !== null ? `<br><small>before ${esc(cmp.beforeCount)}</small>` : ''}</td>
<td>${p.medianSteps ?? '-'}</td>
<td>${lost || '-'}</td>
<td>${pct(p.mustSeenRate)}${cmp && cmp.mustSeenBefore !== null && cmp.mustSeenBefore !== undefined ? `<br><small>before ${pct(cmp.mustSeenBefore)}</small>` : ''}</td>
<td><details><summary>paths</summary><ul>${sample}</ul></details></td></tr>`;
  }).join('\n');
  const pages = Object.entries(r.pages || {}).map(([p, m]) => `<tr><td>${esc(p)}</td><td>${m.lcp ?? '-'} ms</td><td>${m.cls ?? '-'}</td><td>${m.a11y ? (m.a11y.error ? esc(m.a11y.error) : `${m.a11y.critical || 0} critical, ${m.a11y.serious || 0} serious<br><small>${esc((m.a11y.rules || []).join(', '))}</small>`) : '-'}</td></tr>`).join('\n');
  const alerts = (r.compare?.alerts || []).map((a) => `<li>${esc(a)}</li>`).join('');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Walk the Talk Test Drive · ${esc(r.origin)}</title>
<style>body{font:15px/1.45 system-ui,sans-serif;margin:24px;color:#1d1d1f}table{border-collapse:collapse;width:100%;margin:12px 0 28px}td,th{border-bottom:1px solid #ddd;padding:8px;text-align:left;vertical-align:top}th{background:#f4f4f6}
.bar{display:inline-block;width:90px;height:10px;background:#eee;border-radius:5px;vertical-align:middle}.bar span{display:block;height:100%;background:#2b8a3e;border-radius:5px}
tr.alert td{background:#fff4f4}.alerts{background:#fff4f4;border:1px solid #e5a0a0;padding:10px 16px;border-radius:8px}small{color:#5c5c66}</style></head><body>
<h1>Walk the Talk Test Drive</h1>
<p>${esc(r.origin)} (${esc(r.env)}) · ${esc(r.generatedAt)} · ${r.settings.runs} runs per persona, up to ${r.settings.maxSteps} steps · model ${esc(r.model)} (${r.usage.calls} calls, ${r.usage.cacheHits} cached)</p>
${r.compare ? `<p>Compared with ${esc(r.compare.against.label || r.compare.against.origin)} (${esc(r.compare.against.generatedAt)})</p>` : ''}
${alerts ? `<div class="alerts"><b>Alerts</b><ul>${alerts}</ul></div>` : ''}
<h2>Tasks</h2><table><tr><th>Persona</th><th>Task</th><th>Succeeded</th><th>Median steps</th><th>Lost at</th><th>Must-see seen</th><th></th></tr>${personas}</table>
<h2>Pages visited</h2><table><tr><th>Page</th><th>LCP</th><th>CLS</th><th>Accessibility (axe)</th></tr>${pages}</table>
<p><small>Synthetic visitors are a signal, not proof: confirm important findings with real-user testing.</small></p>
</body></html>
`;
}
