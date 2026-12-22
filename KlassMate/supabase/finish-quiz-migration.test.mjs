import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const migration = readFileSync(
  new URL('./migrations/20261204000000_fix_finish_quiz_attempt_learner_id_ambiguity.sql', import.meta.url),
  'utf8',
);

test('finish_quiz_attempt uses an unambiguous learner variable and preserves completion rules', () => {
  assert.match(migration, /create or replace function public\.finish_quiz_attempt\(p_quiz_attempt_id uuid\)/i);
  assert.match(migration, /v_learner_id uuid := \(select auth\.uid\(\)\)/);
  assert.doesNotMatch(migration, /\blearner_id\b(?!\s*\s*uuid)/);
  assert.match(migration, /if v_learner_id is null then raise exception 'Authentication required'/);
  assert.match(migration, /a\.user_id = v_learner_id/);
  assert.match(migration, /select count\(qa\.question_id\), count\(qa\.question_id\) filter \(where qa\.is_correct\)/);
  assert.match(migration, /if answered_count <> attempt_record\.total_questions then/);
  assert.match(migration, /set status = 'completed', score = correct_count, completed_at = now\(\)/);
  assert.match(migration, /if not attempt_record\.is_retry then/);
  assert.match(migration, /insert into public\.lesson_progress\(user_id, lesson_id, topic_id, education_level_code, subject_id\)/);
  assert.match(migration, /values \(v_learner_id, attempt_record\.lesson_id/);
  assert.match(migration, /on conflict \(user_id, lesson_id\) do nothing/);
  assert.doesNotMatch(migration, /alter table|create policy|grant .*question_answer_keys/i);
});
