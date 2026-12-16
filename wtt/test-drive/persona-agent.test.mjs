import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  mulberry32, sampleIndex, optionsFor, personaQuestion,
} from './persona-agent.mjs';
import { diffReports, summarize, renderHtml } from './report.mjs';

test('seeded sampling follows the probabilities and repeats with the same seed', () => {
  const r = mulberry32(7);
  const n = [0, 0, 0];
  for (let i = 0; i < 5000; i += 1) n[sampleIndex([0.7, 0.2, 0.1], r)] += 1;
  assert.ok(n[0] > 3300 && n[0] < 3700, `~70% (${n[0]})`);
  const a = mulberry32(3); const b = mulberry32(3);
  assert.equal(sampleIndex([1, 1, 1], a), sampleIndex([1, 1, 1], b));
  assert.equal(sampleIndex([0, 0], mulberry32(1)), 0);
});

test('a persona sees controls in view and the navigation; never forms or visitor-only controls', () => {
  const scan = {
    affordances: [
      { id: 'h|link|a', unit: 'header', kind: 'link', name: 'About', href: '/about', visible: true, inView: false },
      { id: 'h|link|a|2', unit: 'header', kind: 'link', name: 'About us', href: '/about', visible: true, inView: true },
      { id: 's1|toggle|faq', unit: 's1-b0', kind: 'toggle', name: 'FAQ 1', visible: true, inView: true, state: { expanded: false } },
      { id: 's2|button|far', unit: 's2-b0', kind: 'button', name: 'Below the fold', visible: true, inView: false },
      { id: 's3|field|x', unit: 's3-b0', kind: 'field', name: 'Email', visible: true, inView: true },
      { id: 's3|submit|x', unit: 's3-b0', kind: 'submit', name: 'Send', visible: true, inView: true, visitorOnly: true },
    ],
  };
  const o = optionsFor(scan, { atTop: true, atBottom: false, canBack: false });
  const labels = o.map((x) => x.label);
  assert.equal(labels.filter((l) => l.includes('About')).length, 1, 'same target once');
  assert.ok(!labels.some((l) => l.includes('/about')), 'personas never see URLs');
  assert.ok(labels.some((l) => l.startsWith('Open "FAQ 1"')));
  assert.ok(!labels.some((l) => /Below the fold|Email|Send/.test(l)));
  assert.ok(labels.some((l) => l.startsWith('Scroll down')));
  assert.ok(!labels.some((l) => l.startsWith('Go back')));
  assert.equal(o.at(-1).kind, 'give-up');
  const q = personaQuestion({ persona: 'P', task: 'T', device: 'desktop' }, { title: 'Home', path: '/', headings: [], history: [] }, o);
  assert.equal(Object.keys(q.question.criteria).length, o.length);
});

test('report: success rates, where they got lost, and alerts when a task gets harder', () => {
  const personas = [{ id: 'a', persona: 'P', task: 'T', device: 'desktop', start: '/', successPage: '/x' }];
  const runs = (ok, n) => Array.from({ length: n }, (_, i) => ({
    outcome: i < ok ? 'success' : 'gave-up', steps: 3, path: ['/', i < ok ? '/x' : '/nav'], actions: [], mustSeen: i < ok, lostAt: i < ok ? null : '/nav',
  }));
  const mk = (ok) => summarize({
    env: 'local', origin: 'o', personas, results: new Map([['a', runs(ok, 10)]]), metrics: {}, usage: { calls: 1, cacheHits: 0 }, model: 'm', settings: { runs: 10, maxSteps: 12, seed: 7 }, ms: 1,
  });
  const before = mk(7);
  const after = mk(4);
  assert.equal(after.personas[0].successRate, 0.4);
  assert.equal(after.personas[0].topLostAt, '/nav');
  const d = diffReports(before, after);
  assert.equal(d.alerts.length, 2, 'success and must-see both dropped');
  assert.match(d.alerts[0], /7\/10 -> 4\/10/);
  assert.match(renderHtml({ ...after, compare: d }), /Alerts/);
  assert.ok(!renderHtml({ ...after, origin: '<script>' }).includes('<script>'), 'escaped');
});
