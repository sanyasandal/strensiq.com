// Contract test for the JAM client, using a response recorded from the hosted JAM API
// (2026-11-30, Qwen/Qwen3.6-27B). No network: fetch is stubbed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createJamClient } from './jam.mjs';

const RECORDED = {
  model: 'Qwen/Qwen3.6-27B',
  answers: {
    pick: { type: 'choice', choice: 'o2', probabilities: { o1: 0.06, o2: 0.92, none: 0.02 }, confidence: 0.87 },
    answers_spec: { type: 'noul', noul: 0.87 },
  },
  usage: { input_tokens: 1948, output_tokens: 0 },
};

const env = { JAM_ENDPOINT: 'https://jam.example/', JAM_API_KEY: 'jam_test' };

test('sends a System One request with only state + questions and bearer auth', async () => {
  let seen;
  const client = createJamClient({
    env: { ...env, JAM_PRIORITY: 'low' },
    fetchImpl: async (url, init) => { seen = { url, init }; return new Response(JSON.stringify(RECORDED), { status: 200 }); },
  });
  const out = await client.evaluate({ state: { visitor_message: 'x' }, questions: { pick: { type: 'choice', instructions: 'i', criteria: { o1: 'a', o2: 'b' } } } });
  assert.equal(seen.url, 'https://jam.example/v1/systemone');
  assert.equal(seen.init.headers.authorization, 'Bearer jam_test');
  assert.equal(seen.init.headers['x-jam-priority'], 'low');
  assert.deepEqual(Object.keys(JSON.parse(seen.init.body)).sort(), ['questions', 'state']);
  assert.equal(out.answers.pick.probabilities.o2, 0.92);
  assert.equal(out.answers.answers_spec.noul, 0.87);
  assert.equal(out.model, 'Qwen/Qwen3.6-27B');
});

test('accepts an endpoint given with /v1/systemone already appended', async () => {
  let url;
  const client = createJamClient({ env: { ...env, JAM_ENDPOINT: 'https://jam.example/v1/systemone' }, fetchImpl: async (u) => { url = u; return new Response(JSON.stringify(RECORDED)); } });
  await client.evaluate({ state: 's', questions: {} });
  assert.equal(url, 'https://jam.example/v1/systemone');
});

test('errors carry status, type and request id (the core then fails closed)', async () => {
  const client = createJamClient({
    env,
    fetchImpl: async () => new Response(JSON.stringify({ error: { type: 'rate_limit_error', message: 'slow down' }, request_id: 'r1' }), { status: 429, headers: { 'x-request-id': 'r1' } }),
  });
  await assert.rejects(() => client.evaluate({ state: 's', questions: {} }), (e) => e.status === 429 && /rate_limit_error/.test(e.message) && e.requestId === 'r1');
});

test('refuses to start without endpoint or key', () => {
  assert.throws(() => createJamClient({ env: {} }), /JAM is not configured/);
});
