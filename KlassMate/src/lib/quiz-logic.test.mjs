import assert from 'node:assert/strict';
import test from 'node:test';

import { calculateQuizScore, getWeakQuestionIds } from './quiz-logic.ts';

test('calculates the score and returns only missed question IDs', () => {
  const results = [
    { questionId: 'q1', isCorrect: true },
    { questionId: 'q2', isCorrect: false },
    { questionId: 'q3', isCorrect: true },
    { questionId: 'q4', isCorrect: false },
  ];

  assert.deepEqual(calculateQuizScore(results), {
    correct: 2,
    total: 4,
    missedQuestionIds: ['q2', 'q4'],
  });
  assert.deepEqual(getWeakQuestionIds(results), ['q2', 'q4']);
});

test('an all-correct quiz has no weak questions', () => {
  const results = [
    { questionId: 'q1', isCorrect: true },
    { questionId: 'q2', isCorrect: true },
  ];

  assert.deepEqual(calculateQuizScore(results), {
    correct: 2,
    total: 2,
    missedQuestionIds: [],
  });
});

test('an empty quiz has a zero score', () => {
  assert.deepEqual(calculateQuizScore([]), {
    correct: 0,
    total: 0,
    missedQuestionIds: [],
  });
});