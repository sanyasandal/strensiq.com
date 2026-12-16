import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPilot } from './core.mjs';
import { fixturePack, scriptedClient } from './fixture.mjs';
import { validatePack } from '../shared/validate.mjs';

const act = async (script, body, opts = {}) => {
  const pack = fixturePack();
  const client = scriptedClient(script);
  const gaps = [];
  const pilot = createPilot({
    getPack: () => pack, client, logGap: (g) => gaps.push(g), ...opts,
  });
  const r = await pilot.act({ page: '/', ...body });
  return {
    ...r, client, gaps, pilot,
  };
};

test('fixture pack is valid', () => {
  const v = validatePack(fixturePack());
  assert.deepEqual(v.errors, []);
});

test('a clear pick on another page: navigate, then act there', async () => {
  const r = await act({ pick: { 'MEDICAL ALERT CARD': 0.9 } }, { utterance: 'show me the medical alert card' });
  assert.equal(r.body.action, 'plan');
  assert.deepEqual(r.body.steps.map((s) => s.do), ['navigate', 'expand']);
  assert.equal(r.body.steps[0].href, '/kit');
});

test('"close" verbs collapse instead of expanding', async () => {
  const r = await act({ pick: { 'MEDICAL ALERT CARD': 0.9 } }, { utterance: 'close the medical alert card', page: '/kit' });
  assert.deepEqual(r.body.steps.map((s) => s.do), ['collapse']);
});

test('options that land in the same place add up (form + its heading)', async () => {
  const r = await act({ pick: { 'Sign-up form': 0.35, 'Take the next step': 0.3 } }, { utterance: 'how do I request a kit', page: '/kit' });
  assert.equal(r.body.action, 'plan');
  assert.equal(r.body.steps[0].do, 'scroll');
  assert.equal(r.body.steps[0].target, 's2-b0|form|sign-up');
  assert.equal(r.body.steps.at(-1).do, 'focus');
  assert.equal(r.body.steps.at(-1).target, 's2-b0|field|first-name');
});

test('two good options on the same other page: open that page at the likelier one', async () => {
  const r = await act({ pick: { 'MEDICAL ALERT CARD': 0.3, 'What’s inside': 0.28 } }, { utterance: 'tell me about the kit' });
  assert.equal(r.body.action, 'plan');
  assert.deepEqual(r.body.steps.map((s) => s.do), ['navigate', 'expand']);
});

test('a link to a page plus targets on that page: open the page at the most likely section', async () => {
  const r = await act({ pick: { 'Request a starter kit': 0.4, 'Sign-up form': 0.2 } }, { utterance: 'request a starter kit' });
  assert.equal(r.body.action, 'plan');
  assert.deepEqual(r.body.steps.map((s) => s.do), ['navigate', 'scroll', 'focus']);
});

test('hidden menu links are revealed first', async () => {
  const r = await act({ pick: { 'Request a starter kit': 0.9 } }, { utterance: 'request a starter kit', visible: ['header|menu|getting-started'] });
  // a clear link pick on this page navigates (deepest target on the destination page has p=0)
  assert.deepEqual(r.body.steps.map((s) => s.do), ['reveal', 'highlight', 'navigate']);
  assert.equal(r.body.steps[0].target, 'header|menu|getting-started');
});

test('unsure: offers the close options; nothing fits: none and a redacted gap', async () => {
  const unsure = await act({ pick: { 'MEDICAL ALERT CARD': 0.3, 'section "Welcome"': 0.25, 'Prescribing Info': 0.2 } }, { utterance: 'tell me about the kit' });
  assert.equal(unsure.body.action, 'choose');
  assert.ok(unsure.body.options.length >= 2 && unsure.body.options.every((o) => o.steps.length));
  const none = await act({ pick: {} }, { utterance: 'what is the weather, call me at +1 555 123 4567' });
  assert.equal(none.body.action, 'none');
  assert.equal(none.gaps.length, 1);
  assert.ok(!none.gaps[0].said.includes('555 123 4567'));
});

test('details to type: fill only what was said, choose by the model, never consent or submit', async () => {
  const r = await act({
    pick: { 'Sign-up form': 0.9 },
    typing: 0.95,
    choices: { 'Which answer to the form question "I am a" did the visitor give in visitor_said? Choose "not_stated" when they did not say.': { Caregiver: 0.9 } },
  }, { utterance: "I'm a caregiver, my name is Jane Doe, jane@example.com, zip 10001", page: '/kit' });
  assert.equal(r.body.action, 'plan');
  assert.equal(r.body.fill, true);
  const fills = Object.fromEntries(r.body.steps.filter((s) => s.do === 'fill').map((s) => [s.target, s.value]));
  assert.deepEqual(fills, {
    's2-b0|field|first-name': 'Jane', 's2-b0|field|last-name': 'Doe', 's2-b0|field|email': 'jane@example.com', 's2-b0|field|zip': '10001',
  });
  assert.ok(r.body.steps.some((s) => s.do === 'choose' && s.option === 'Caregiver'));
  assert.ok(!r.body.steps.some((s) => ['check', 'click'].includes(s.do)), 'never ticks or submits');
  assert.equal(r.body.steps.at(-1).do, 'focus');
  assert.equal(r.body.steps.at(-1).target, 's2-b0|checkbox|18-or-older', 'the visitor takes over at the required consent box');
});

test('cache: same words on the same page cost no second model call; typed values are never cached', async () => {
  const pack = fixturePack();
  const client = scriptedClient({ pick: { 'MEDICAL ALERT CARD': 0.9 } });
  const pilot = createPilot({ getPack: () => pack, client });
  await pilot.act({ utterance: 'Show me the medical alert card', page: '/' });
  const again = await pilot.act({ utterance: 'show me the medical alert card', page: '/' });
  assert.equal(again.body.cached, true);
  assert.equal(client.calls.length, 1);
  const filler = scriptedClient({ pick: { 'Sign-up form': 0.9 }, typing: 0.95 });
  const p2 = createPilot({ getPack: () => pack, client: filler });
  await p2.act({ utterance: 'my email is a@b.co', page: '/kit' });
  const r2 = await p2.act({ utterance: 'my email is a@b.co', page: '/kit' });
  assert.notEqual(r2.body.cached, true);
});

test('bad requests and model errors fail closed', async () => {
  const bad = await act({}, { utterance: '', page: '/' });
  assert.equal(bad.status, 400);
  const extra = await act({}, { utterance: 'hi', page: '/', profile: { id: 1 } });
  assert.equal(extra.status, 400);
  const pack = fixturePack();
  const pilot = createPilot({ getPack: () => pack, client: { name: 'x', evaluate: async () => { throw new Error('boom'); } } });
  const r = await pilot.act({ utterance: 'medical alert card', page: '/' });
  assert.equal(r.body.action, 'none');
  assert.equal(r.body.error, 'decision_failed');
});

// ---- second look: an LLM when the choice model cannot decide --------------------------------
const withSecond = async (first, secondScript, body, secondLook = {}) => {
  const pack = fixturePack();
  const client = typeof first === 'function' ? { name: 'down', evaluate: first } : scriptedClient(first);
  const second = scriptedClient(secondScript);
  const gaps = [];
  const pilot = createPilot({
    getPack: () => pack, client, second, secondLook, logGap: (g) => gaps.push(g), cacheSize: 0,
  });
  const r = await pilot.act({ page: '/', ...body });
  return { ...r, second, gaps };
};

test('second look: "none" from the choice model, a clear LLM pick acts', async () => {
  const r = await withSecond({ pick: {} }, { pick: { 'MEDICAL ALERT CARD': 0.9 } }, { utterance: 'the thing for emergencies in my wallet' });
  assert.equal(r.body.action, 'plan');
  assert.equal(r.body.decidedBy, 'second-look');
  assert.deepEqual(r.body.steps.map((s) => s.do), ['navigate', 'expand']);
  assert.equal(r.second.calls.length, 1);
  assert.ok(Object.keys(r.second.calls[0].questions.pick.criteria).length >= 2, 'it sees the options, not free text');
  assert.equal(r.gaps.length, 0, 'no gap logged when the second look found it');
});

test('second look must be clearly sure to act; otherwise it offers options', async () => {
  // two options in different places (a menu here, a card on /kit): nothing adds up to 0.8
  const r = await withSecond({ pick: {} }, { pick: { 'GETTING STARTED': 0.55, 'MEDICAL ALERT CARD': 0.35 } }, { utterance: 'how do I begin' });
  assert.equal(r.body.action, 'choose');
  assert.equal(r.body.options.length, 2);
  assert.equal(r.body.decidedBy, 'second-look');
});

test('a clear first answer never calls the second look; "none" from both logs a gap', async () => {
  const sure = await withSecond({ pick: { 'MEDICAL ALERT CARD': 0.9 } }, { pick: {} }, { utterance: 'show me the medical alert card' });
  assert.equal(sure.second.calls.length, 0);
  assert.equal(sure.body.decidedBy, undefined);
  const neither = await withSecond({ pick: {} }, { pick: {} }, { utterance: 'book a flight to Rome' });
  assert.equal(neither.body.action, 'none');
  assert.equal(neither.gaps.length, 1);
});

test('the choice model is down: the second look still answers', async () => {
  const r = await withSecond(async () => { throw new Error('503'); }, { pick: { 'MEDICAL ALERT CARD': 0.92 } }, { utterance: 'medical alert card please' });
  assert.equal(r.body.action, 'plan');
  assert.equal(r.body.decidedBy, 'second-look');
});
