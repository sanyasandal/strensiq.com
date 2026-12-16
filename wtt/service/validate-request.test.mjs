import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateRequest } from './validate-request.mjs';

test('accepts the pilot request and nothing else', () => {
  const ok = validateRequest({ utterance: '  show me  the kit ', page: '/kit/', visible: ['s1-b0|dialog|x'] });
  assert.equal(ok.ok, true);
  assert.equal(ok.value.utterance, 'show me the kit');
  assert.equal(ok.value.page, '/kit');
  assert.equal(validateRequest({ utterance: 'x', page: 'kit' }).ok, false);
  assert.equal(validateRequest({ utterance: 'x', page: '/', cookie: 'a' }).ok, false);
  assert.equal(validateRequest({ utterance: 'x'.repeat(301), page: '/' }).ok, false);
  assert.equal(validateRequest({ utterance: 'x', page: '/', visible: ['<script>'] }).ok, false);
});
