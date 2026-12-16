// DecisionClient interface + factory. Every client takes a TypeSafe-shaped request and
// returns TypeSafe-shaped answers, so the core and evaluation are model-agnostic:
//
//   evaluate({ state, questions }, { signal }) -> Promise<{ answers, usage, model }>
//     questions: { [id]: { type: 'choice', instructions, criteria: {name: description|null} }
//                        | { type: 'score',  instructions, criteria: string[] }   // level i = index i
//                        | { type: 'noul',   instructions } }
//     answers:   { [id]: { type:'choice', choice, probabilities:{name:p}, confidence }
//                       | { type:'score', score, probabilities, confidence }
//                       | { type:'noul', noul } }          // noul = P(true), 0..1
//
// Select with WTT_DECISION_MODEL = jev | jam | llm-baseline | mock (default from config).
// "mock" is word overlap for wiring tests only; never report its numbers.

// Clients are imported lazily so a project only needs the client files it uses
// (scaffold adds jam.mjs only when JAM was chosen).
export async function createDecisionClient(env, { model = 'jev', jevModel } = {}) {
  const which = env.WTT_DECISION_MODEL || model;
  switch (which) {
    case 'jev': return (await import('./jev.mjs')).createJevClient({ env, defaultModel: jevModel });
    case 'jam': return (await import('./jam.mjs')).createJamClient({ env });
    case 'llm-baseline': return (await import('./llm-baseline.mjs')).createLlmBaselineClient({ env });
    case 'mock': return (await import('./mock.mjs')).createMockClient(); // wiring/smoke tests only
    default: throw new Error(`unknown WTT_DECISION_MODEL "${which}" (jev | jam | llm-baseline | mock)`);
  }
}

/**
 * The pilot's second look (core.mjs): an LLM that answers the same choice question when the
 * choice model cannot decide. WTT_SECOND_* or else WTT_LLM_* (ENDPOINT, API_KEY, AUTH_HEADER,
 * MODEL, JSON_MODE, HEADERS), any OpenAI-compatible chat endpoint (JAM's host serves one at
 * /v1/chat/completions). Returns null when none is configured: the pilot then works as before.
 */
export async function createSecondLook(env) {
  const pick = (k) => env[`WTT_SECOND_${k}`] || env[`WTT_LLM_${k}`] || '';
  if (!pick('ENDPOINT') || !pick('API_KEY')) return null;
  const { createLlmBaselineClient } = await import('./llm-baseline.mjs');
  const c = createLlmBaselineClient({
    sparse: true,
    env: {
      WTT_BASELINE_ENDPOINT: pick('ENDPOINT'),
      WTT_BASELINE_API_KEY: pick('API_KEY'),
      WTT_BASELINE_AUTH_HEADER: pick('AUTH_HEADER'),
      WTT_BASELINE_MODEL: pick('MODEL'),
      WTT_BASELINE_JSON_MODE: pick('JSON_MODE'),
      WTT_BASELINE_HEADERS: pick('HEADERS'),
    },
  });
  return { ...c, name: 'second-look' };
}
