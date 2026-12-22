import assert from 'node:assert/strict';
import test from 'node:test';

import {
  createEmailPasswordRequest, createRegistrationRequest, normalizeEmail, normalizeUsername, registrationFailure,
  safeAuthError, safeRegistrationError, validateEmail, validatePasswordPair, validateUsername,
} from './auth-logic.ts';

test('normalizes email input and validates email addresses and usernames', () => {
  assert.equal(normalizeEmail(' Learner@Example.COM '), 'learner@example.com');
  assert.equal(validateEmail('learner@example.com'), null);
  assert.notEqual(validateEmail('not-an-email'), null);
  assert.equal(validateUsername('Learner_12'), null);
  assert.equal(normalizeUsername(' Learner_12 '), 'learner_12');
  assert.notEqual(validateUsername('1learner'), null);
  assert.notEqual(validateUsername('tw'), null);
});
test('validates password confirmation and returns generic account errors', () => {
  assert.match(validatePasswordPair('short', 'short') ?? '', /8 characters/);
  assert.match(validatePasswordPair('long-password', 'different') ?? '', /do not match/);
  assert.equal(validatePasswordPair('long-password', 'long-password'), null);
  assert.doesNotMatch(safeAuthError(), /phone|username|exist/i);
  assert.doesNotMatch(safeRegistrationError(), /already registered|exists|phone/i);
});
test('builds the email signup request with required trigger metadata', () => {
  assert.deepEqual(createRegistrationRequest({
    email: ' Learner@Example.COM ', password: 'private-password', username: ' Learner_12 ', educationLevelCode: 'F1',
  }), {
    email: 'learner@example.com',
    password: 'private-password',
    options: { data: { username: 'learner_12', education_level_code: 'F1' } },
  });
});
test('builds sign-in credentials using email and password only', () => {
  assert.deepEqual(createEmailPasswordRequest(' Learner@Example.COM ', 'private-password'), {
    email: 'learner@example.com', password: 'private-password',
  });
});
test('maps known signup errors to safe, actionable messages', () => {
  assert.equal(registrationFailure({ code: 'email_exists', status: 400 }).diagnostic.category, 'account_conflict');
  assert.match(registrationFailure({ code: 'email_exists', status: 400 }).message, /already use this email or username/);
  assert.equal(registrationFailure({
    code: 'P0001', status: 400, message: 'Database error saving new user',
    details: 'Selected grade or form does not have published content',
  }).diagnostic.category, 'level_unavailable');
});
test('unknown signup errors expose only safe diagnostics, never server details', () => {
  const report = registrationFailure({
    code: '23599', status: 400, message: 'Database error saving new user',
    details: 'sensitive username and internal database details',
  });
  assert.equal(report.message, safeRegistrationError());
  assert.deepEqual(report.diagnostic, { category: 'unknown', code: '23599', status: 400 });
  assert.doesNotMatch(JSON.stringify(report), /sensitive username|internal database details/);
});
