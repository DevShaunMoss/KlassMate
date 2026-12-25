import type { QuizAttemptRow } from './database.types';
import type { AttemptReview, Topic } from './queries';
import { latestFullQuizResults, overallProgress } from './learner-logic.ts';

// This is a display order, never an availability filter.
const subjectOrder = ['Physics', 'Biology', 'Chemistry', 'Mathematics', 'Civic Education'];
export function subjectsFromTopics(topics: Topic[]) {
  return [...new Map(topics.map(t => [t.subjectId, { id: t.subjectId, title: t.subjectTitle }])).values()]
    .sort((a, b) => (subjectOrder.indexOf(a.title) < 0 ? 999 : subjectOrder.indexOf(a.title)) - (subjectOrder.indexOf(b.title) < 0 ? 999 : subjectOrder.indexOf(b.title)) || a.title.localeCompare(b.title));
}
export function subjectState(topics: Topic[]) {
  const progress = overallProgress(topics);
  return progress.total && progress.completed === progress.total ? 'Completed' : topics.some(t => t.lessons.some(l => l.lastActivityAt || l.completedAt)) ? 'In progress' : '';
}
export type ReviewedAttempt = { attempt: QuizAttemptRow; reviews: AttemptReview[] };
export type PracticeItem = { baseline: QuizAttemptRow; original: AttemptReview; latest: AttemptReview; retry: QuizAttemptRow | null; corrected: boolean; subjectTitle: string; lessonTitle: string };
export function fullAttemptRoot(attempt: QuizAttemptRow, attempts: QuizAttemptRow[]): string | null {
  const map = new Map(attempts.map(a => [a.id, a])); const seen = new Set<string>(); let current: QuizAttemptRow | undefined = attempt;
  while (current?.is_retry) {
    if (seen.has(current.id)) return null;
    seen.add(current.id); const parent: QuizAttemptRow | undefined = map.get(current.retry_of_attempt_id ?? '');
    if (!parent || parent.user_id !== attempt.user_id || parent.lesson_id !== attempt.lesson_id || parent.status !== 'completed') return null;
    current = parent;
  }
  return current?.status === 'completed' ? current.id : null;
}
export function buildPractice(results: ReviewedAttempt[], topics: Topic[]): PracticeItem[] {
  const attempts = results.map(r => r.attempt);
  const baselines = latestFullQuizResults(attempts);
  const rows: PracticeItem[] = [];
  for (const baseline of baselines) {
    const topic = topics.find(t => t.id === baseline.topic_id);
    const lesson = topic?.lessons.find(l => l.id === baseline.lesson_id);
    if (!topic || !lesson) continue;
    const original = results.find(r => r.attempt.id === baseline.id)!;
    const retries = results.filter(r => r.attempt.is_retry && r.attempt.status === 'completed' && fullAttemptRoot(r.attempt, attempts) === baseline.id)
      .sort((a, b) => (b.attempt.completed_at ?? '').localeCompare(a.attempt.completed_at ?? '') || b.attempt.id.localeCompare(a.attempt.id));
    for (const question of new Map(original.reviews.filter(r => !r.isCorrect).map(r => [r.questionId, r])).values()) {
      const retry = retries.find(r => r.reviews.some(q => q.questionId === question.questionId));
      const latest = retry?.reviews.find(q => q.questionId === question.questionId) ?? question;
      rows.push({ baseline, original: question, latest, retry: retry?.attempt ?? null, corrected: !!retry && latest.isCorrect, subjectTitle: topic.subjectTitle, lessonTitle: lesson.title });
    }
  }
  return rows;
}
export function groupPractice(items: PracticeItem[], corrected: boolean) {
  const groups = new Map<string, PracticeItem[]>();
  for (const item of items.filter(i => i.corrected === corrected)) {
    const key = item.baseline.subject_id;
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }
  return [...groups.values()].map(group => group.sort((a, b) => {
    const objective = (q: PracticeItem) => q.original.learningObjective || q.lessonTitle;
    const size = (q: PracticeItem) => group.filter(i => objective(i) === objective(q)).length;
    return size(b) - size(a) || objective(a).localeCompare(objective(b)) || a.original.questionNumber - b.original.questionNumber;
  })).sort((a, b) => b.length - a.length || a[0].subjectTitle.localeCompare(b[0].subjectTitle));
}
export function restoredQuizIndex(questionIds: string[], savedIds: string[], cursor?: string) {
  if (cursor && questionIds.includes(cursor)) return questionIds.indexOf(cursor);
  // Restore the last feedback, including after a lost network response.
  const lastSaved = questionIds.findLastIndex(id => savedIds.includes(id));
  return Math.max(0, lastSaved);
}
export type LessonPart = { title: string; markdown: string; answer?: string; kind: 'objective' | 'ideas' | 'example' | 'practice' | 'notes' };
export function lessonParts(markdown: string): LessonPart[] {
  const chunks = markdown.replace(/\r\n/g, '\n').split(/(?=^## )/m).filter(s => s.trim());
  return chunks.map(chunk => {
    const heading = chunk.match(/^## (.+)\n/); const title = heading?.[1] ?? 'Lesson notes';
    const body = heading ? chunk.slice(heading[0].length).trim() : chunk.trim();
    const lower = title.toLowerCase();
    const kind = /learning objective|what you.*learn/.test(lower) ? 'objective' : /explanation|key ideas/.test(lower) ? 'ideas' : /example|scenario/.test(lower) ? 'example' : /practice|try it|self.check/.test(lower) ? 'practice' : 'notes';
    const check = kind === 'practice' ? body.search(/^Check:\s*/m) : -1;
    return { title: kind === 'objective' ? 'What you’ll learn' : kind === 'ideas' ? 'Key ideas' : kind === 'practice' ? 'Try it yourself' : title,
      markdown: check < 0 ? body : body.slice(0, check).trim(), answer: check < 0 ? undefined : body.slice(check).trim(), kind };
  });
}
