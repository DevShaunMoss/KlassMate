export type QuizQuestionResult = {
  questionId: string;
  isCorrect: boolean;
};

export type QuizScore = {
  correct: number;
  total: number;
  missedQuestionIds: string[];
};

export function calculateQuizScore(results: QuizQuestionResult[]): QuizScore {
  const missedQuestionIds = results
    .filter((result) => !result.isCorrect)
    .map((result) => result.questionId);

  return {
    correct: results.length - missedQuestionIds.length,
    total: results.length,
    missedQuestionIds,
  };
}

export function getWeakQuestionIds(results: QuizQuestionResult[]): string[] {
  return calculateQuizScore(results).missedQuestionIds;
}