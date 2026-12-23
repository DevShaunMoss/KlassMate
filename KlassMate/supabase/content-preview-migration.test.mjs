import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const migration = readFileSync(new URL('./migrations/20261124000000_developer_content_preview.sql', import.meta.url), 'utf8');

test('preview access is based on server-managed metadata and limited to the learner’s F1 Mathematics profile', () => {
  assert.match(migration, /auth\.jwt\(\).*app_metadata.*klassmate_content_preview/s);
  assert.match(migration, /private\.learner_has_level\('F1'\)/);
  assert.match(migration, /p_education_level_code = 'F1'/);
  assert.match(migration, /s\.code = 'MAT'/);
  assert.doesNotMatch(migration, /user_metadata/);
});

test('RLS and quiz RPCs permit only unpublished in-scope preview content', () => {
  assert.match(migration, /create policy published_topics_read[\s\S]*?not published and private\.can_preview_form1_math\(\)[\s\S]*?private\.is_form1_math_scope/);
  assert.match(migration, /create policy published_lessons_read[\s\S]*?private\.can_preview_lesson\(lessons\.id\)/);
  assert.match(migration, /create policy accessible_content_read[\s\S]*?private\.can_preview_lesson\(lesson_content\.lesson_id\)/);
  assert.match(migration, /create policy accessible_questions_read[\s\S]*?private\.can_preview_question\(questions\.id\)/);
  assert.match(migration, /not q\.published or not l\.published or not t\.published/);
  assert.match(migration, /private\.can_preview_question\(q\.id\)/);
  assert.match(migration, /private\.question_answer_keys k on k\.question_id = q\.id/);
  assert.doesNotMatch(migration, /grant .*private\.question_answer_keys/i);
});
