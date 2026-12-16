import { test } from 'node:test';
import assert from 'node:assert/strict';
import { plan, verbOf, fillSteps } from './planner.mjs';
import { indexPack } from './targets.mjs';
import { fixturePack } from './fixture.mjs';

const pack = fixturePack();
indexPack(pack);
const t = (page, id, kind) => ({ page, id, kind, key: `${page}::${id}` });

test('verbs', () => {
  assert.equal(verbOf('close the card'), 'close');
  assert.equal(verbOf('pause the video'), 'pause');
  assert.equal(verbOf('show me the card'), 'open');
});

test('passage on another page: navigate + highlight; page on this page: back to top', () => {
  assert.deepEqual(plan(pack, t('/kit', 's1-b0~whats-inside', 'passage'), { page: '/' }).map((s) => s.do), ['navigate', 'highlight']);
  assert.deepEqual(plan(pack, { page: '/', kind: 'page' }, { page: '/' }).map((s) => s.do), ['scroll']);
});

test('a visitor-only control is never pressed: focus only', () => {
  const steps = plan(pack, t('/kit', 's2-b0|submit|request', 'submit'), { page: '/kit' });
  assert.deepEqual(steps.map((s) => s.do), ['focus']);
});

test('fill steps skip visitor-only fields and hand over at the first required one left', () => {
  const page = pack.__index.pages.get('/kit');
  const ids = page.forms[0].fields;
  const field = (n) => ids.find((id) => id.endsWith(`|field|${n}`));
  // Two values: filled, then the visitor's turn on the first required field left.
  const two = fillSteps(page, page.forms[0], { [field('email')]: 'a@b.co', [field('last-name')]: 'Smith', 's2-b0|checkbox|18-or-older': 'yes' }, {});
  assert.deepEqual(two.map((s) => s.do), ['scroll', 'fill', 'fill', 'focus']);
  assert.equal(two[3].target, 's2-b0|field|first-name');
  // One value ("my email is a@b.co"): it ends on that field, the cursor does not jump away.
  const one = fillSteps(page, page.forms[0], { [field('email')]: 'a@b.co', 's2-b0|checkbox|18-or-older': 'yes' }, {});
  assert.deepEqual(one.map((s) => s.do), ['scroll', 'fill']);
});
