import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  extractDeterministic, extractValues, grounded, fieldSemantic,
} from './fill.mjs';

const f = (id, name, type = 'text', extra = {}) => ({
  id, name, kind: 'field', field: {
    type, name: id, autocomplete: '', required: true, pattern: '', maxLength: null, ...extra,
  },
});

test('deterministic extractors: email, phone, ZIP, names', () => {
  const x = extractDeterministic('My name is Jane Doe and my email is jane@example.com, zip 10001, phone (415) 555-0100');
  assert.equal(x.email, 'jane@example.com');
  assert.equal(x.postal, '10001');
  assert.equal(x['given-name'], 'Jane');
  assert.equal(x['family-name'], 'Doe');
  assert.match(x.tel, /415/);
  assert.equal(extractDeterministic('jane dot doe at example dot com').email, 'jane.doe@example.com');
  assert.equal(extractDeterministic("I'm a caregiver").name, undefined, '"I am a caregiver" is not a name');
});

test('field semantics from type, name and label', () => {
  assert.equal(fieldSemantic(f('firstName', 'First name*')), 'given-name');
  assert.equal(fieldSemantic(f('lastName', 'Last name*')), 'family-name');
  assert.equal(fieldSemantic(f('e', 'Email*', 'email')), 'email');
  assert.equal(fieldSemantic(f('zip', 'ZIP code*')), 'postal');
  assert.equal(fieldSemantic(f('notes', 'Anything else?')), 'other');
});

test('LLM values are kept only when the visitor said them', async () => {
  const llm = { json: async () => ({ json: { values: { city: 'Boston', notes: 'invented text' } } }) };
  const fields = [f('city', 'City'), f('notes', 'Anything else?')];
  const r = await extractValues('I live in Boston', fields, { llm });
  assert.deepEqual(r.values, { city: 'Boston' });
  assert.ok(grounded('jane.doe@example.com', 'jane dot doe at example dot com'));
  assert.ok(!grounded('Smith', 'my name is Jane'));
});

test('names said without "my name is" go to the LLM, and only words the visitor said are kept', async () => {
  const llm = { json: async () => ({ json: { values: { first: 'Maria', last: 'Garcia', zip: '99999' } } }) };
  const fields = [f('first', 'First name*'), f('last', 'Last name*'), f('email', 'Email*', 'email'), f('zip', 'ZIP code*')];
  const r = await extractValues('sign me up: Maria Garcia, maria.garcia@gmail.com, 60614', fields, { llm });
  assert.deepEqual(r.values, {
    first: 'Maria', last: 'Garcia', email: 'maria.garcia@gmail.com', zip: '60614',
  }, 'the pattern value wins for ZIP; the invented 99999 is never used');
});
