import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validatePack, computePackVersion } from './validate.mjs';
import { fixturePack } from '../service/fixture.mjs';

const withChange = (fn) => { const p = fixturePack(); fn(p); p.packVersion = computePackVersion(p); return validatePack(p); };

test('safety rules: submit and consent boxes are visitor-only; off-site links need confirmation', () => {
  assert.ok(withChange((p) => { delete p.pages[1].affordances.find((a) => a.kind === 'submit').visitorOnly; }).errors.some((e) => /submit/.test(e)));
  assert.ok(withChange((p) => { delete p.pages[1].affordances.find((a) => a.kind === 'checkbox').visitorOnly; }).errors.some((e) => /consent/.test(e)));
  assert.ok(withChange((p) => { p.pages[0].affordances.push({ ...p.pages[0].affordances[2], id: 'header|link|x', file: false }); }).errors.some((e) => /confirmation/.test(e)));
});

test('drafts and excluded paths never enter a pack; intents must quote the page', () => {
  assert.ok(withChange((p) => { p.pages[1].path = '/drafts/kit'; }).errors.some((e) => /excluded/.test(e)));
  assert.ok(withChange((p) => { p.intents.push({ page: '/kit', target: 's1-b0|dialog|medical-alert-card', text: 'emergency card', quote: 'not on the page' }); }).errors.some((e) => /verbatim/.test(e)));
  assert.deepEqual(withChange((p) => { p.intents.push({ page: '/kit', target: 's1-b0|dialog|medical-alert-card', text: 'emergency card', quote: 'wallet-sized card' }); }).errors, []);
});

test('a tampered pack fails its version check', () => {
  const p = fixturePack();
  p.pages[0].title = 'changed';
  assert.ok(validatePack(p).errors.some((e) => /packVersion/.test(e)));
});
