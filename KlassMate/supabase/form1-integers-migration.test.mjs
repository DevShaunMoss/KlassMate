import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const migration = readFileSync(
  new URL('./migrations/20261204171040_form1_integers_and_sample_fraction_cleanup.sql', import.meta.url),
  'utf8',
);
const seed = readFileSync(new URL('./seed.sql', import.meta.url), 'utf8');

test('Integers migration adds one syllabus-ordered topic and four complete lessons', () => {
  assert.match(migration, /'Integers',[\s\S]*?, 12, true/);
  assert.match(migration, /existing Numbers topic and its attempt history untouched/);
  for (const title of [
    'Representing and Comparing Integers',
    'Adding and Subtracting Integers',
    'Multiplying and Dividing Integers',
    'Using Integers in Real-Life Situations',
  ]) assert.ok(migration.includes(title), `missing lesson ${title}`);

  const lessonContent = [...migration.matchAll(/\$lesson[1-4]\$([\s\S]*?)\$lesson[1-4]\$/g)];
  assert.equal(lessonContent.length, 4);
  for (const [, content] of lessonContent) {
    assert.match(content, /## Learning objectives/);
    assert.match(content, /## Prerequisite knowledge/);
    assert.match(content, /### Worked example/);
    assert.match(content, /## Common mistakes/);
    assert.match(content, /## Lesson summary/);
  }
});

test('each Integers lesson has ten four-option questions and one private explanation key per question', () => {
  const questionSection = migration.split('insert into public.questions')[1]?.split('on conflict (lesson_id, question_number)')[0] ?? '';
  const questionRows = [...questionSection.matchAll(/\('(44444444-4444-4444-8444-444444444\d{3})','(44444444-4444-4444-8444-44444444440[1-4])',(\d+),'([^']*)','([^']*)','([^']*)','([^']*)','([^']*)',true\)/g)];
  assert.equal(questionRows.length, 40);
  const keySection = migration.split('insert into private.question_answer_keys')[1]?.split('on conflict (question_id)')[0] ?? '';
  const keyRows = [...keySection.matchAll(/\('(44444444-4444-4444-8444-444444444\d{3})','([A-D])','/g)];
  assert.equal(keyRows.length, 40);
  assert.deepEqual(keyRows.map(([, id]) => id).sort(), questionRows.map(([, id]) => id).sort());
  const perLesson = new Map();
  for (const [, questionId, lessonId, number, prompt, optionA, optionB, optionC, optionD] of questionRows) {
    assert.ok(prompt.length > 0, `question ${questionId} has no prompt`);
    assert.equal(new Set([optionA, optionB, optionC, optionD]).size, 4, `question ${questionId} must have four distinct options`);
    const numbers = perLesson.get(lessonId) ?? [];
    numbers.push(Number(number));
    perLesson.set(lessonId, numbers);
    assert.equal(new Set(questionRows.map(([, id]) => id)).size, 40);
  }
  assert.equal(perLesson.size, 4);
  for (const numbers of perLesson.values()) assert.deepEqual(numbers.sort((a, b) => a - b), [1,2,3,4,5,6,7,8,9,10]);
  assert.match(migration, /insert into private\.question_answer_keys/);
  assert.doesNotMatch(migration, /grant .*question_answer_keys|create policy .*question_answer_keys/i);
});

test('Fractions cleanup unpublishes the labelled sample and preserves all records', () => {
  assert.match(migration, /update public\.topics set published=false where title='\[SAMPLE\] Fractions'/);
  assert.match(migration, /update public\.lessons l set published=false/);
  assert.match(migration, /update public\.questions q set published=false/);
  assert.doesNotMatch(migration, /delete from/i);
  assert.doesNotMatch(migration, /drop policy|alter table|truncate|delete from public\.learner_profiles/i);
  assert.doesNotMatch(seed, /\[SAMPLE\] Fractions|22222222-2222-4222-8222-2222222222/i);
});
