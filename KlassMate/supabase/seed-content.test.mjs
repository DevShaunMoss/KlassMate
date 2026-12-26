import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const seed = readFileSync(new URL('./migrations/20261204180000_preserve_numbers_draft.sql', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const block = seed.split('-- BEGIN FORM 1 MATHEMATICS TOPIC 1.1 NUMBERS (UNPUBLISHED CURRICULUM DRAFT)')[1]
  ?.split('-- END FORM 1 MATHEMATICS TOPIC 1.1 NUMBERS (UNPUBLISHED CURRICULUM DRAFT)')[0];

test('Topic 1.1 Numbers seed stays unpublished and updates stable curriculum rows', () => {
  assert.ok(block, 'the Topic 1.1 Numbers seed block exists');
  assert.match(block, /'Numbers','Topic 1\.1: Numbers',11,false/);
  assert.match(block, /'Numbers',1,true,false/);
  assert.match(block, /q\.option_d,false/);
  assert.match(block, /on conflict \(education_level_code,subject_id,title\) do update/i);
  assert.match(block, /on conflict \(topic_id,lesson_number\) do update/i);
  assert.match(block, /on conflict \(lesson_id,question_number\) do update/i);
  assert.match(block, /where not exists \(\s*select 1 from public\.quiz_attempt_questions aq where aq\.question_id=existing_question\.id/is);
  assert.match(block, /on conflict \(lesson_id\) do update/i);
  assert.match(block, /published=false/g);
});

test('all 18 draft practice questions have ordered MCQ rows and private explanations', () => {
  assert.ok(block, 'the Topic 1.1 Numbers seed block exists');
  const questionData = block.split('question_data(id,question_number,prompt_md,option_a,option_b,option_c,option_d) as (values')[1]
    ?.split('\n)\ninsert into public.questions')[0];
  const answerData = block.split('answer_data(question_number,correct_option,worked_solution_md) as (values')[1]
    ?.split('\n)\ninsert into private.question_answer_keys')[0];
  assert.ok(questionData);
  assert.ok(answerData);
  const questionNumbers = [...questionData.matchAll(/\('33333333-3333-4333-8333-3333333334(?:0[1-9]|1[0-8])'::uuid,(\d+),\$q\$/g)]
    .map((match) => Number(match[1]));
  const answerNumbers = [...answerData.matchAll(/^\((\d+),'[A-D]',\$solution\$/gm)].map((match) => Number(match[1]));
  assert.deepEqual(questionNumbers, Array.from({ length: 18 }, (_item, index) => index + 1));
  assert.deepEqual(answerNumbers, Array.from({ length: 18 }, (_item, index) => index + 1));
  const answerLetters = [...answerData.matchAll(/^\(\d+,'([A-D])',\$solution\$/gm)].map((match) => match[1]);
  assert.deepEqual(Object.fromEntries(['A', 'B', 'C', 'D'].map((letter) => [letter, answerLetters.filter((item) => item === letter).length])),
    { A: 4, B: 5, C: 5, D: 4 });
  assert.doesNotMatch(questionData, /correct_option|worked_solution_md/i);
  assert.match(block, /insert into private\.question_answer_keys as existing_key\(question_id,correct_option,worked_solution_md\)/i);
  assert.match(block, /where not exists \(\s*select 1 from public\.quiz_attempt_questions aq where aq\.question_id=existing_key\.question_id/is);
  assert.match(block, /join public\.questions q on q\.lesson_id=t\.id and q\.question_number=a\.question_number/i);
});
