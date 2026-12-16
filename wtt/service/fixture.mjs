// A small interaction pack for tests: a home page with a nav menu, and a starter-kit page with
// an expandable card, a form (text fields, a select, consent box, submit) and sections.
import { computePackVersion } from '../shared/validate.mjs';

const aff = (o) => ({
  unit: 's1-b0', block: 'x', actions: ['click'], visible: true, context: '', ...o,
});

export function fixturePack() {
  const pack = {
    schema: 'wtt-pack/2',
    generatedAt: '2026-12-09T00:00:00Z',
    env: 'local',
    origin: 'http://localhost:3000',
    device: 'desktop',
    runtime: {
      allowedOrigins: ['http://localhost:3000'],
      rateLimitPerMinute: 60,
      maxBodyBytes: 32768,
      maxInputChars: 300,
      timeoutMs: 2000,
      thresholds: { act: 0.55, choose: 0.15, fill: 0.6 },
      topK: 40,
    },
    pages: [
      {
        path: '/',
        title: 'Brand | Home',
        units: [{ id: 's0', block: null, text: 'Welcome' }],
        passages: [{
          id: 's0~welcome', unit: 's0', block: null, level: 1, heading: 'Welcome', text: 'Start here', visible: true,
        }],
        affordances: [
          aff({
            id: 'header|menu|getting-started', unit: 'header', block: 'header', kind: 'menu', name: 'GETTING STARTED', actions: ['hover'],
          }),
          aff({
            id: 'header|link|request-a-starter-kit', unit: 'header', block: 'header', kind: 'link', name: 'Request a starter kit', href: '/kit', visible: false, via: 'header|menu|getting-started', actions: ['navigate'],
          }),
          aff({
            id: 'header|link|prescribing-info', unit: 'header', block: 'header', kind: 'link', name: 'Prescribing Info', href: 'https://example.com/pi.pdf', external: true, file: true, actions: ['navigate'],
          }),
        ],
        forms: [],
      },
      {
        path: '/kit',
        title: 'Brand | Request a Starter Kit',
        units: [{ id: 's1-b0', block: 'starter-kit', text: 'Kit' }],
        passages: [
          {
            id: 's1-b0~whats-inside', unit: 's1-b0', block: 'starter-kit', level: 2, heading: 'What’s inside', text: 'Brochure, tracker, alert card', visible: true,
          },
          {
            id: 's2-b0~take-the-next-step', unit: 's2-b0', block: 'sign-up-form', level: 2, heading: 'Take the next step', text: 'Fill out the form', visible: true,
          },
        ],
        affordances: [
          aff({
            id: 's1-b0|dialog|medical-alert-card', kind: 'dialog', name: 'MEDICAL ALERT CARD', reveals: 'A wallet-sized card for emergency staff', actions: ['expand', 'collapse'], state: { expanded: false },
          }),
          aff({
            id: 's2-b0|field|first-name', unit: 's2-b0', kind: 'field', name: 'First name*', form: 's2-b0|form|sign-up', field: {
              type: 'text', name: 'firstName', autocomplete: '', required: true, pattern: '', maxLength: null,
            },
          }),
          aff({
            id: 's2-b0|field|last-name', unit: 's2-b0', kind: 'field', name: 'Last name*', form: 's2-b0|form|sign-up', field: {
              type: 'text', name: 'lastName', autocomplete: '', required: true, pattern: '', maxLength: null,
            },
          }),
          aff({
            id: 's2-b0|field|email', unit: 's2-b0', kind: 'field', name: 'Email*', form: 's2-b0|form|sign-up', field: {
              type: 'email', name: 'email', autocomplete: '', required: true, pattern: '', maxLength: null,
            },
          }),
          aff({
            id: 's2-b0|field|zip', unit: 's2-b0', kind: 'field', name: 'ZIP code*', form: 's2-b0|form|sign-up', field: {
              type: 'text', name: 'zip', autocomplete: '', required: true, pattern: '', maxLength: null,
            },
          }),
          aff({
            id: 's2-b0|select|i-am-a', unit: 's2-b0', kind: 'select', name: 'I am a', form: 's2-b0|form|sign-up', options: ['Caregiver', 'Someone living with HPP'],
          }),
          aff({
            id: 's2-b0|checkbox|18-or-older', unit: 's2-b0', kind: 'checkbox', name: '18 or older*: I confirm I am 18', form: 's2-b0|form|sign-up', visitorOnly: true, actions: ['check', 'uncheck'],
          }),
          aff({
            id: 's2-b0|submit|request', unit: 's2-b0', kind: 'submit', name: 'REQUEST A KIT', form: 's2-b0|form|sign-up', visitorOnly: true,
          }),
        ],
        forms: [{
          id: 's2-b0|form|sign-up', unit: 's2-b0', block: 'sign-up-form', name: 'Sign-up form', fields: ['s2-b0|field|first-name', 's2-b0|field|last-name', 's2-b0|field|email', 's2-b0|field|zip', 's2-b0|select|i-am-a', 's2-b0|checkbox|18-or-older'], submit: 's2-b0|submit|request',
        }],
      },
    ],
    intents: [],
  };
  pack.packVersion = computePackVersion(pack);
  return pack;
}

/** A decision client that answers from a table: { pick: label -> p | (criteria) -> probs, typing, choices }. */
export function scriptedClient(script) {
  const calls = [];
  return {
    name: 'scripted',
    calls,
    async evaluate({ state, questions }) {
      calls.push({ state, questions });
      const answers = {};
      Object.entries(questions).forEach(([id, q]) => {
        if (q.type === 'noul') { answers[id] = { type: 'noul', noul: script.typing ?? 0 }; return; }
        const labels = Object.keys(q.criteria);
        const probs = Object.fromEntries(labels.map((l) => [l, 0]));
        const want = id === 'pick' ? script.pick : script.choices?.[q.instructions];
        Object.entries(typeof want === 'function' ? want(q.criteria) : (want || {})).forEach(([text, p]) => {
          const l = labels.find((x) => q.criteria[x]?.includes(text));
          if (l) probs[l] = p;
        });
        const left = 1 - Object.values(probs).reduce((a, b) => a + b, 0);
        if (left > 0) probs[labels.includes('none') ? 'none' : labels[labels.length - 1]] += left;
        const choice = Object.entries(probs).sort((a, b) => b[1] - a[1])[0][0];
        answers[id] = { type: 'choice', choice, probabilities: probs };
      });
      return { answers, usage: { input_tokens: 10 }, model: 'scripted' };
    },
  };
}
