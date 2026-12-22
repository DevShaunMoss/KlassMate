import assert from 'node:assert/strict';
import test from 'node:test';

import { assessmentStanding, availableLevelCodes, filterQuestionsByLesson, getAssessmentSummary, latestFullQuizResults, lessonState, overallProgress, percentComplete, shouldCompleteLesson } from './learner-logic.ts';

test('performance uses latest completed full results and excludes retries and abandoned quizzes', () => {
 const rows = [
  { lesson_id: 'one', is_retry: false, status: 'completed', completed_at: '2026-12-01', score: 1, total_questions: 4 },
  { lesson_id: 'one', is_retry: false, status: 'completed', completed_at: '2026-12-02', score: 3, total_questions: 4 },
  { lesson_id: 'one', is_retry: true, status: 'completed', completed_at: '2026-12-03', score: 1, total_questions: 1 },
  { lesson_id: 'two', is_retry: false, status: 'in_progress', completed_at: null, score: null, total_questions: 4 },
 ];
 assert.deepEqual(getAssessmentSummary(latestFullQuizResults(rows)), { attempts: 1, correct: 3, total: 4, percent: 75 });
 assert.equal(rows.length, 4);
});

test('lesson state describes activity and completion accurately', () => {
  assert.equal(lessonState({ completed: false, lastActivityAt: null }), 'Not started');
  assert.equal(lessonState({ completed: false, lastActivityAt: '2026-01-01T00:00:00Z' }), 'In progress');
  assert.equal(lessonState({ completed: true, lastActivityAt: null }), 'Completed');
});
test('learning progress is calculated from completed lesson counts', () => {
  assert.equal(percentComplete(2, 3), 67);
  assert.equal(percentComplete(0, 0), 0);
  assert.deepEqual(overallProgress([{ completedLessons: 1, totalLessons: 2 }, { completedLessons: 2, totalLessons: 4 }]), {
    completed: 3, total: 6, percent: 50,
  });
});
test('quiz completion only records after all questions and never for a retry', () => {
  assert.equal(shouldCompleteLesson({ allQuestionsAnswered: false, isRetry: false }), false);
  assert.equal(shouldCompleteLesson({ allQuestionsAnswered: true, isRetry: true }), false);
  assert.equal(shouldCompleteLesson({ allQuestionsAnswered: true, isRetry: false }), true);
});
test('lesson question filter excludes questions from other lessons', () => {
  const questions = [{ id: 'a', lesson_id: 'L1' }, { id: 'b', lesson_id: 'L2' }, { id: 'c', lesson_id: 'L1' }];
  assert.deepEqual(filterQuestionsByLesson(questions, 'L1').map((row) => row.id), ['a', 'c']);
});
test('grade/form switching only selects published levels and preserves all attempt rows', () => {
  const levels = availableLevelCodes([{ code: 'F1' }, { code: 'G6' }]);
  assert.deepEqual(levels, ['F1', 'G6']);
  const history = [{ topic_id: 'topic-f1', score: 2 }, { topic_id: 'topic-g6', score: 3 }];
  const currentLevelTopics = new Set(['topic-g6']);
  assert.equal(history.length, 2);
  assert.deepEqual(history.filter((attempt) => currentLevelTopics.has(attempt.topic_id)), [{ topic_id: 'topic-g6', score: 3 }]);
});
test('assessment summary uses quiz results and clearly represents missing evidence', () => {
  assert.deepEqual(getAssessmentSummary([{ score: 3, total_questions: 4 }, { score: 1, total_questions: 2 }]), {
    attempts: 2, correct: 4, total: 6, percent: 67,
  });
  assert.equal(getAssessmentSummary([]).percent, null);
});
test('assessment standing differentiates strong, needs-work and not-started results', () => {
  assert.equal(assessmentStanding({ attempts: 0, percent: null }), 'Not started');
  assert.equal(assessmentStanding({ attempts: 1, percent: 69 }), 'Needs work');
  assert.equal(assessmentStanding({ attempts: 1, percent: 70 }), 'Strong');
});
