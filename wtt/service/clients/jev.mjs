// Jev (TypeSafe AI "System One") client. Facts from docs.typesafe.ai (OpenAPI v0.2.0),
// recorded in wtt/NOTES.md; re-check them there before changing anything:
//   POST {TYPESAFE_BASE_URL or https://api.typesafe.ai}/v1/systemone
//   Authorization: Bearer <TYPESAFE_API_KEY>, Content-Type: application/json
//   body { model, state, questions }  ->  { model, answers, usage }
//   Choice: <=255 criteria; Score: <=10 levels; Noul answer is a probability (no confidence)
//   Context: 32k tokens per question (state + one question), 64k per request
//   Errors: 400 max_tokens_exceeded, 401, 413, 422, 429, 529 (retry 429/529 with backoff)
// Runtime policy: no retries inside a visitor request (latency budget); the core fails
// closed on any error. Pin a versioned model (e.g. jev-1.14.0) once thresholds are tuned.

export function createJevClient({ env, defaultModel = 'jev-latest', fetchImpl = fetch }) {
  const key = env.TYPESAFE_API_KEY;
  if (!key) throw new Error('TYPESAFE_API_KEY is not set');
  const base = (env.TYPESAFE_BASE_URL || 'https://api.typesafe.ai').replace(/\/+$/, '');
  const model = env.TYPESAFE_DEFAULT_MODEL || defaultModel;
  return {
    name: 'jev',
    model,
    async evaluate({ state, questions }, { signal } = {}) {
      const res = await fetchImpl(`${base}/v1/systemone`, {
        method: 'POST',
        headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
        body: JSON.stringify({ model, state, questions }),
        signal,
      });
      if (!res.ok) {
        const err = new Error(`jev ${res.status}`);
        err.status = res.status;
        err.requestId = res.headers.get('x-typesafe-request-id');
        throw err;
      }
      const j = await res.json();
      return { answers: j.answers, usage: j.usage || {}, model: j.model };
    },
  };
}
