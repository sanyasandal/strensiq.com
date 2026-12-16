// JAM client (Adobe-internal System One model, Qwen3.6-27B with calibrated readouts).
// Facts from Research-Adobe/jam docs/api.md (record re-checks in wtt/NOTES.md):
//   POST {JAM_ENDPOINT}/v1/systemone   Authorization: Bearer <JAM_API_KEY>   Content-Type: application/json
//   Hosted endpoint (Adobe network/VPN): https://pluto-prod-xingyul-jam-0-8000.jobs.colligo.dev
//   (the .../jam site is the demo + self-serve key page behind IMS sign-in, not the API)
//   Request/response match TypeSafe's System One API: body { state, questions } -> { model, answers, usage }.
//   `model` in the body is ignored; any OTHER extra field is rejected (422), so we send only state+questions.
//   Choice 2..255 options; Score 2..10 levels; each question's prompt (state + question + ~800 tokens of
//   Jam instructions) must fit 32,768 tokens (else 422); up to 256 questions/request; body <= 32 MB.
//   Probabilities are calibrated and rounded to 0.01. Noul answers are P(yes) with no confidence field.
//   Rate limits (hosted defaults): 600 requests/min per key, 16 running per person; 429 with Retry-After.
//   Headers: X-Jam-Priority: low for batch work (evals, backfills); X-Jam-Calibration: on|off.
//   Errors: { error: { type, message }, request_id } and an X-Request-ID header on every response.
// Runtime policy: no retries inside a visitor request (latency budget); the core fails closed.

export function createJamClient({ env, fetchImpl = fetch }) {
  const base = (env.JAM_ENDPOINT || '').replace(/\/+$/, '').replace(/\/v1\/systemone$/, '');
  const key = env.JAM_API_KEY;
  if (!base || !key) {
    throw new Error('JAM is not configured: set JAM_ENDPOINT (API host, not the /jam demo site) and JAM_API_KEY (from the JAM key page).');
  }
  const priority = env.JAM_PRIORITY === 'low' ? 'low' : null;
  return {
    name: 'jam',
    model: 'jam',
    async evaluate({ state, questions }, { signal } = {}) {
      const headers = { authorization: `Bearer ${key}`, 'content-type': 'application/json' };
      if (priority) headers['x-jam-priority'] = priority;
      const res = await fetchImpl(`${base}/v1/systemone`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ state, questions }),
        signal,
      });
      if (!res.ok) {
        let type = '';
        try { type = (await res.json())?.error?.type || ''; } catch { /* non-JSON error */ }
        const err = new Error(`jam ${res.status}${type ? ` ${type}` : ''}`);
        err.status = res.status;
        err.requestId = res.headers.get('x-request-id');
        throw err;
      }
      const j = await res.json();
      return { answers: j.answers, usage: j.usage || {}, model: j.model };
    },
  };
}
