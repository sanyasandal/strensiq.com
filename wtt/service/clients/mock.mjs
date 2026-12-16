// MOCK client: deterministic word-overlap scoring. For wiring and smoke tests only (no
// keys needed). Never use it for evaluation reports, demos to stakeholders, or production.
import { tokenize } from '../narrow.mjs';

function overlap(a, b) {
  const A = new Set(tokenize(a));
  const B = tokenize(b);
  if (!A.size || !B.length) return 0;
  return B.filter((t) => A.has(t)).length / Math.sqrt(B.length * A.size);
}

export function createMockClient() {
  return {
    name: 'mock',
    model: 'mock-overlap',
    async evaluate({ state, questions }) {
      const msg = typeof state === 'string' ? state : JSON.stringify(state);
      const answers = {};
      Object.entries(questions).forEach(([id, q]) => {
        if (q.type === 'noul') {
          answers[id] = { type: 'noul', noul: Math.min(0.99, overlap(msg, q.instructions) * 1.6) };
        } else if (q.type === 'choice') {
          const labels = Object.keys(q.criteria);
          const scores = labels.map((l) => (l === 'none' || l === 'not_stated' ? 0.12 : overlap(msg, q.criteria[l] || l)));
          const exps = scores.map((s) => Math.exp(s * 12));
          const sum = exps.reduce((x, y) => x + y, 0);
          const probabilities = Object.fromEntries(labels.map((l, i) => [l, exps[i] / sum]));
          const choice = labels[scores.indexOf(Math.max(...scores))];
          answers[id] = { type: 'choice', choice, probabilities };
        } else {
          answers[id] = { type: 'score', score: (q.criteria.length - 1) / 2, probabilities: {} };
        }
      });
      return { answers, usage: { input_tokens: 0, output_tokens: 0 }, model: 'mock-overlap' };
    },
  };
}
