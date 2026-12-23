import test from 'node:test';
import assert from 'node:assert/strict';
import { isMvpTopic } from './product-scope.ts';

test('pilot scope includes Form 1 subjects without a hard-coded subject allowlist', () => {
  assert.equal(isMvpTopic({ education_level_code: 'F1', subjectCode: 'MAT' }), true);
  assert.equal(isMvpTopic({ education_level_code: 'F2', subjectCode: 'MAT' }), false);
  for (const subjectCode of ['PHY', 'BIO', 'CHE', 'CIV', 'FRE']) {
    assert.equal(isMvpTopic({ education_level_code: 'F1', subjectCode }), true);
  }
});
