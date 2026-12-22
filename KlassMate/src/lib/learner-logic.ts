import type { EducationLevelCode } from '@/lib/database.types';
export type LessonState = 'Not started' | 'In progress' | 'Completed';
export function lessonState(value: { completed: boolean; lastActivityAt: string | null }): LessonState {
 return value.completed ? 'Completed' : value.lastActivityAt ? 'In progress' : 'Not started';
}
export function percentComplete(completed: number, total: number): number {
 return total <= 0 ? 0 : Math.round((completed / total) * 100);
}
export function overallProgress(rows: { completedLessons: number; totalLessons: number }[]) {
 const completed = rows.reduce((sum, row) => sum + row.completedLessons, 0);
 const total = rows.reduce((sum, row) => sum + row.totalLessons, 0);
 return { completed, total, percent: percentComplete(completed, total) };
}
export function availableLevelCodes(rows: { code: EducationLevelCode }[]): EducationLevelCode[] {
 return rows.map((row) => row.code);
}
export function filterQuestionsByLesson<T extends { lesson_id: string }>(rows: T[], lessonId: string): T[] {
 return rows.filter((row) => row.lesson_id === lessonId);
}
export function shouldCompleteLesson(value: { allQuestionsAnswered: boolean; isRetry: boolean }): boolean {
 return value.allQuestionsAnswered && !value.isRetry;
}
export function getAssessmentSummary(attempts: { score: number | null; total_questions: number }[]) {
 const rows = attempts.filter((row) => row.score !== null && row.total_questions > 0);
 const correct = rows.reduce((sum, row) => sum + (row.score ?? 0), 0);
 const total = rows.reduce((sum, row) => sum + row.total_questions, 0);
 return { attempts: rows.length, correct, total, percent: total ? Math.round((correct / total) * 100) : null };
}
export function assessmentStanding(summary: { attempts: number; percent: number | null }): 'Not started' | 'Strong' | 'Needs work' {
 if (!summary.attempts || summary.percent === null) return 'Not started';
 return summary.percent >= 70 ? 'Strong' : 'Needs work';
}
export function latestFullQuizResults<T extends { lesson_id: string; is_retry: boolean; status: string; completed_at: string | null }>(attempts: T[]): T[] {
 const latest = new Map<string, T>();
 for (const attempt of attempts) {
  if (attempt.is_retry || attempt.status !== 'completed') continue;
  const previous = latest.get(attempt.lesson_id);
  if (!previous || (attempt.completed_at ?? '') > (previous.completed_at ?? '')) latest.set(attempt.lesson_id, attempt);
 }
 return [...latest.values()];
}
