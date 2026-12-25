import type {
  AnswerOptionKey, EducationLevelCode, EducationLevelRow, LearnerProfileRow, LessonContentRow,
  LessonRow, QuestionRow, QuizAttemptRow, SubscriptionRow,
} from '@/lib/database.types';
import { filterQuestionsByLesson, lessonState, percentComplete } from '@/lib/learner-logic';
import { isDeveloperContentPreviewEnabled } from '@/lib/content-preview';
import { isMvpTopic, MVP_EDUCATION_LEVEL } from '@/lib/product-scope';
import { getSupabase } from '@/lib/supabase';

export type { AnswerOptionKey } from '@/lib/database.types';

export type LessonStatus = 'Not started' | 'In progress' | 'Completed';
export type LearnerProfile = LearnerProfileRow & { levelName: string };
export type Lesson = {
  id: string; topicId: string; title: string; lessonNumber: number; isFree: boolean; isLocked: boolean;
  status: LessonStatus; completedAt: string | null; lastActivityAt: string | null; hasLegacyCompletion: boolean;
};
export type Topic = {
  id: string; title: string; description: string | null; sortOrder: number; subjectId: string;
  subjectTitle: string; educationLevelCode: EducationLevelCode; lessons: Lesson[];
  completedLessons: number; totalLessons: number; percentComplete: number;
};
export type TopicProgress = {
  topicId: string; completedLessons: number; totalLessons: number; percentComplete: number;
  title: string; subjectTitle: string; educationLevelCode: EducationLevelCode;
};
export type LessonContentResult =
  | { kind: 'available'; lesson: LessonRow; content: LessonContentRow }
  | { kind: 'locked'; lesson: LessonRow }
  | { kind: 'unavailable'; lesson: LessonRow }
  | { kind: 'not_found' };
export type Question = {
  id: string; lessonId: string; questionNumber: number; prompt: string; learningObjective: string;
  options: { key: AnswerOptionKey; text: string }[];
};
export type QuestionsResult = { kind: 'available'; questions: Question[] } | { kind: 'locked' } | { kind: 'empty' };
export type AttemptFeedback = { isCorrect: boolean; correctOption: AnswerOptionKey; workedSolution: string; learningObjective?: string };
export type AttemptReview = AttemptFeedback & {
  questionId: string; questionNumber: number; prompt: string; options: { key: AnswerOptionKey; text: string }[];
  selectedOption: AnswerOptionKey;
};
export type Subscription = Pick<SubscriptionRow, 'status' | 'plan_name' | 'active_until' | 'updated_at'>;
export class AuthenticationRequiredError extends Error {
  constructor() { super('Sign in with your learner account to continue.'); this.name = 'AuthenticationRequiredError'; }
}
async function requireUserId(): Promise<string> {
  const { data, error } = await getSupabase().auth.getUser();
  if (error) throw error;
  if (!data.user) throw new AuthenticationRequiredError();
  return data.user.id;
}
async function hasAccess(): Promise<boolean> {
  const { data, error } = await getSupabase().rpc('has_access');
  if (error) throw error;
  return data === true;
}
async function canPreviewUnpublishedContent(): Promise<boolean> {
  const { data, error } = await getSupabase().auth.getUser();
  if (error) throw error;
  return isDeveloperContentPreviewEnabled(data.user?.app_metadata);
}
export async function getAvailableEducationLevels(): Promise<EducationLevelRow[]> {
  const { data, error } = await getSupabase().from('education_levels').select('code,name,sort_order')
    .eq('code', MVP_EDUCATION_LEVEL).order('sort_order');
  if (error) throw error;
  return data ?? [];
}
export async function getLearnerProfile(): Promise<LearnerProfile> {
  await requireUserId();
  const client = getSupabase();
  const { data, error } = await client.from('learner_profiles').select('user_id,username,education_level_code,created_at,updated_at').single();
  if (error) throw error;
  const { data: level, error: levelError } = await client.from('education_levels').select('name').eq('code', data.education_level_code).single();
  if (levelError) throw levelError;
  return { ...data, levelName: level.name };
}
export async function updateLearnerLevel(code: EducationLevelCode): Promise<void> {
  const userId = await requireUserId();
  const { error } = await getSupabase().from('learner_profiles').update({ education_level_code: code }).eq('user_id', userId);
  if (error) throw error;
}
export async function getCurriculum(): Promise<Topic[]> {
  const userId = await requireUserId();
  const client = getSupabase();
  const [profile, subjectsResult, topicResult, access, previewEnabled] = await Promise.all([
    getLearnerProfile(),
    client.from('subjects').select('id,title,code'),
    client.from('topics').select('id,education_level_code,subject_id,title,description,sort_order,published,created_at').order('sort_order'),
    hasAccess(),
    canPreviewUnpublishedContent(),
  ]);
  if (subjectsResult.error) throw subjectsResult.error;
  if (topicResult.error) throw topicResult.error;
  const subjects = new Map((subjectsResult.data ?? []).map((subject) => [subject.id, subject]));
  const topics = (topicResult.data ?? []).filter((topic) => {
    if (topic.title === '[SAMPLE] Fractions') return false;
    const subject = subjects.get(topic.subject_id);
    return topic.education_level_code === profile.education_level_code && subject !== undefined
      && isMvpTopic({ education_level_code: topic.education_level_code, subjectCode: subject.code });
  });
  const ids = topics.map((topic) => topic.id);
  if (!ids.length) return [];
  const { data: lessonData, error: lessonError } = await client.from('lessons')
    .select('id,topic_id,title,lesson_number,is_free,published,created_at').in('topic_id', ids).order('lesson_number');
  if (lessonError) throw lessonError;
  const lessons = lessonData ?? [];
  const lessonIds = lessons.map((lesson) => lesson.id);
  let completionRows: { lesson_id: string; completed_at: string; verified_attempt_id: string | null }[] = [];
  let activityRows: { lesson_id: string; last_activity_at: string }[] = [];
  if (lessonIds.length) {
    const [completedResult, activityResult] = await Promise.all([
      client.from('lesson_progress').select('lesson_id,completed_at,verified_attempt_id').eq('user_id', userId).in('lesson_id', lessonIds),
      client.from('lesson_activity').select('lesson_id,last_activity_at').eq('user_id', userId).in('lesson_id', lessonIds),
    ]);
    if (completedResult.error) throw completedResult.error;
    if (activityResult.error) throw activityResult.error;
    completionRows = completedResult.data ?? [];
    activityRows = activityResult.data ?? [];
  }
  const progressResult = await client.from('topic_progress')
    .select('topic_id,completed_lessons,total_lessons,percent_complete').in('topic_id', ids);
  if (progressResult.error) throw progressResult.error;
  const completed = new Map(completionRows.filter((row) => row.verified_attempt_id).map((row) => [row.lesson_id, row.completed_at]));
  const legacy = new Map(completionRows.filter((row) => !row.verified_attempt_id).map((row) => [row.lesson_id, row.completed_at]));
  const activity = new Map(activityRows.map((row) => [row.lesson_id, row.last_activity_at]));
  const progress = new Map((progressResult.data ?? []).map((row) => [row.topic_id, row]));
  return topics.map((topic) => {
    const related = lessons.filter((lesson) => lesson.topic_id === topic.id);
    const topicLessons: Lesson[] = related.map((lesson) => {
      const completedAt = completed.get(lesson.id) ?? null;
      const lastActivityAt = activity.get(lesson.id) ?? legacy.get(lesson.id) ?? null;
      return {
        id: lesson.id, topicId: lesson.topic_id, title: lesson.title, lessonNumber: lesson.lesson_number,
        isFree: lesson.is_free, isLocked: !lesson.is_free && !access && !(previewEnabled && !lesson.published),
        status: lessonState({ completed: completedAt !== null, lastActivityAt }), completedAt, lastActivityAt, hasLegacyCompletion: legacy.has(lesson.id),
      };
    });
    const p = progress.get(topic.id);
    return {
      id: topic.id, title: topic.title, description: topic.description, sortOrder: topic.sort_order,
      subjectId: topic.subject_id, subjectTitle: subjects.get(topic.subject_id)?.title ?? 'Subject',
      educationLevelCode: topic.education_level_code, lessons: topicLessons,
      completedLessons: p?.completed_lessons ?? topicLessons.filter((lesson) => lesson.completedAt !== null).length, totalLessons: p?.total_lessons ?? topicLessons.length,
      percentComplete: p?.percent_complete ?? percentComplete(topicLessons.filter((lesson) => lesson.completedAt !== null).length, topicLessons.length),
    };
  });
}
export async function getTopics(): Promise<Topic[]> { return getCurriculum(); }
export async function getTopic(id: string): Promise<Topic | null> {
  const topics = await getCurriculum();
  return topics.find((topic) => topic.id === id) ?? null;
}
export async function getLessonContent(id: string): Promise<LessonContentResult> {
  await requireUserId();
  const client = getSupabase();
  const previewEnabled = await canPreviewUnpublishedContent();
  const { data: lesson, error } = await client.from('lessons').select('id,topic_id,title,lesson_number,is_free,published,created_at').eq('id', id).maybeSingle();
  if (error) throw error;
  if (!lesson) return { kind: 'not_found' };
  if (!lesson.is_free && !(previewEnabled && !lesson.published) && !(await hasAccess())) return { kind: 'locked', lesson };
  const { data: content, error: contentError } = await client.from('lesson_content').select('lesson_id,notes_md,summary_md,updated_at').eq('lesson_id', id).maybeSingle();
  if (contentError) throw contentError;
  return content ? { kind: 'available', lesson, content } : { kind: 'unavailable', lesson };
}
export async function getQuestions(lessonId: string, attemptId?: string): Promise<QuestionsResult> {
  const userId = await requireUserId();
  const client = getSupabase();
  const previewEnabled = await canPreviewUnpublishedContent();
  const { data: lesson, error: lessonError } = await client.from('lessons').select('id,is_free,published').eq('id', lessonId).maybeSingle();
  if (lessonError) throw lessonError;
  if (!lesson) return { kind: 'empty' };
  if (!lesson.is_free && !(previewEnabled && !lesson.published) && !(await hasAccess())) return { kind: 'locked' };
  let attemptQuestionIds: string[] | null = null;
  if (attemptId) {
    const { data: attempt, error: attemptError } = await client.from('quiz_attempts')
      .select('id,lesson_id,status').eq('id', attemptId).eq('user_id', userId).eq('status', 'in_progress').maybeSingle();
    if (attemptError) throw attemptError;
    if (!attempt || attempt.lesson_id !== lessonId) return { kind: 'empty' };
    const { data: assigned, error: assignedError } = await client.from('quiz_attempt_questions')
      .select('question_id').eq('quiz_attempt_id', attemptId);
    if (assignedError) throw assignedError;
    attemptQuestionIds = (assigned ?? []).map((row) => row.question_id);
    if (!attemptQuestionIds.length) return { kind: 'empty' };
  }
  let questionQuery = client.from('questions')
    .select('id,lesson_id,question_number,prompt_md,option_a,option_b,option_c,option_d,published,created_at,learning_objective,included_in_quiz')
    .eq('lesson_id', lessonId);
  if (attemptQuestionIds) questionQuery = questionQuery.in('id', attemptQuestionIds);
  else questionQuery = questionQuery.eq('included_in_quiz', true);
  const { data, error } = await questionQuery.order('question_number');
  if (error) throw error;
  const rows = filterQuestionsByLesson(data ?? [], lessonId);
  const questions: Question[] = rows.map((question: QuestionRow) => ({
    id: question.id, lessonId: question.lesson_id, questionNumber: question.question_number, prompt: question.prompt_md, learningObjective: question.learning_objective,
    options: [{ key: 'A', text: question.option_a }, { key: 'B', text: question.option_b },
      { key: 'C', text: question.option_c }, { key: 'D', text: question.option_d }],
  }));
  return questions.length ? { kind: 'available', questions } : { kind: 'empty' };
}
export async function startQuizAttempt(lessonId: string, retryOfAttemptId?: string, questionIds?: string[], requestKey?: string): Promise<string> {
  await requireUserId();
  const clientKey = requestKey ?? Date.now().toString() + '-' + Math.random().toString(36).slice(2, 14);
  const { data, error } = await getSupabase().rpc('start_lesson_quiz', {
    p_lesson_id: lessonId, p_retry_of: retryOfAttemptId ?? null, p_client_request_key: clientKey,
    ...(questionIds ? { p_question_ids: questionIds } : {}),
  });
  if (error) {
    if (questionIds && error.code === 'PGRST202') throw new Error('Single-question practice is awaiting a server update. Your saved result is safe; you can still review answers and retry the full missed set.');
    throw error;
  }
  return data;
}
export async function saveAttempt(attemptId: string, questionId: string, selectedOption: AnswerOptionKey): Promise<AttemptFeedback & { selectedOption: AnswerOptionKey }> {
  await requireUserId();
  const { data, error } = await getSupabase().rpc('submit_answer', {
    p_quiz_attempt_id: attemptId, p_question_id: questionId, p_selected_option: selectedOption,
  });
  if (error) throw error;
  const row = data[0];
  if (!row) throw new Error('The answer could not be saved. Please try again.');
  // A lost response followed by a changed selection must still display the first,
  // immutable server answer. Never infer the saved selection from the new request.
  const saved = await getSupabase().rpc('get_saved_quiz_answers', { p_quiz_attempt_id: attemptId });
  if (saved.error) throw saved.error;
  const answer = saved.data?.find(value => value.question_id === questionId);
  if (!answer) throw new Error('Your answer was submitted, but its saved feedback could not be loaded. Please try again.');
  return { selectedOption: answer.selected_option as AnswerOptionKey, isCorrect: answer.is_correct, correctOption: answer.correct_option as AnswerOptionKey, workedSolution: answer.worked_solution_md };
}
export async function finishQuizAttempt(attemptId: string): Promise<{ score: number; total: number; lessonId: string }> {
  await requireUserId();
  const { data, error } = await getSupabase().rpc('finish_quiz_attempt', { p_quiz_attempt_id: attemptId });
  if (error) throw error;
  const row = data[0];
  if (!row) throw new Error('The quiz could not be completed.');
  return { score: row.score, total: row.total_questions, lessonId: row.lesson_id };
}
export async function getAttemptReview(attemptId: string): Promise<{ attempt: QuizAttemptRow; reviews: AttemptReview[] } | null> {
  await requireUserId();
  const client = getSupabase();
  const [{ data: attempt, error: attemptError }, { data, error }, saved] = await Promise.all([
    client.from('quiz_attempts').select('id,user_id,lesson_id,topic_id,education_level_code,subject_id,status,is_retry,retry_of_attempt_id,client_request_key,score,total_questions,created_at,completed_at').eq('id', attemptId).eq('status', 'completed').maybeSingle(),
    client.rpc('get_quiz_attempt_review', { p_quiz_attempt_id: attemptId }),
    client.rpc('get_saved_quiz_answers', { p_quiz_attempt_id: attemptId }),
  ]);
  if (attemptError) throw attemptError;
  if (saved.error) throw saved.error;
  if (error) throw error;
  if (!attempt) return null;
  return { attempt, reviews: (data ?? []).map((row) => ({
    learningObjective: saved.data?.find((answer) => answer.question_id === row.question_id)?.learning_objective,
    questionId: row.question_id, questionNumber: row.question_number, prompt: row.prompt_md,
    options: [{ key: 'A', text: row.option_a }, { key: 'B', text: row.option_b }, { key: 'C', text: row.option_c }, { key: 'D', text: row.option_d }],
    selectedOption: row.selected_option as AnswerOptionKey, isCorrect: row.is_correct,
    correctOption: row.correct_option as AnswerOptionKey, workedSolution: row.worked_solution_md,
  })) };
}
export async function getAssessmentHistory(): Promise<QuizAttemptRow[]> {
  const userId = await requireUserId();
  const { data, error } = await getSupabase().from('quiz_attempts').select('*')
    .eq('user_id', userId).eq('status', 'completed').eq('education_level_code', MVP_EDUCATION_LEVEL)
    .order('completed_at', { ascending: false });
  if (error) throw error;
  return data ?? [];
}
export async function getLessonAssessments(lessonId: string): Promise<QuizAttemptRow[]> {
  const userId = await requireUserId();
  const { data, error } = await getSupabase().from('quiz_attempts').select('*')
    .eq('user_id', userId).eq('lesson_id', lessonId).order('created_at', { ascending: false });
  if (error) throw error;
  return data ?? [];
}
export async function getLearnerAssessments(): Promise<QuizAttemptRow[]> {
  const userId = await requireUserId();
  const { data, error } = await getSupabase().from('quiz_attempts').select('*').eq('user_id', userId).order('created_at', { ascending: false });
  if (error) throw error;
  return data ?? [];
}
export async function getQuizSession(lessonId: string, attemptId: string) {
  const userId = await requireUserId();
  const client = getSupabase();
  const { data: attempt, error } = await client.from('quiz_attempts').select('*')
    .eq('id', attemptId).eq('user_id', userId).eq('lesson_id', lessonId).single();
  if (error) throw error;
  const { data: saved, error: savedError } = await client.rpc('get_saved_quiz_answers', { p_quiz_attempt_id: attemptId });
  if (savedError) throw savedError;
  const questions = attempt.status === 'completed' ? { kind: 'empty' as const } : await getQuestions(lessonId, attemptId);
  return { attempt, questions, saved: (saved ?? []).map((row) => ({ questionId: row.question_id,
    selectedOption: row.selected_option as AnswerOptionKey, isCorrect: row.is_correct,
    correctOption: row.correct_option as AnswerOptionKey, workedSolution: row.worked_solution_md,
    learningObjective: row.learning_objective })) };
}
export async function markLessonInProgress(lessonId: string): Promise<void> {
  await requireUserId();
  const { error } = await getSupabase().rpc('mark_lesson_started', { p_lesson_id: lessonId });
  if (error) throw error;
}
export async function getTopicProgress(): Promise<TopicProgress[]> {
  await requireUserId();
  const client = getSupabase();
  const [progressResult, topicsResult, subjectsResult] = await Promise.all([
    client.from('topic_progress').select('topic_id,completed_lessons,total_lessons,percent_complete'),
    client.from('topics').select('id,title,education_level_code,subject_id').eq('published', true).eq('education_level_code', MVP_EDUCATION_LEVEL),
    client.from('subjects').select('id,title,code'),
  ]);
  if (progressResult.error) throw progressResult.error;
  if (topicsResult.error) throw topicsResult.error;
  if (subjectsResult.error) throw subjectsResult.error;
  const topicById = new Map((topicsResult.data ?? []).map((topic) => [topic.id, topic]));
  const subjectById = new Map((subjectsResult.data ?? []).map((subject) => [subject.id, subject.title]));
  return (progressResult.data ?? []).flatMap((row) => {
    const topic = topicById.get(row.topic_id);
    return topic ? [{
      topicId: row.topic_id, completedLessons: row.completed_lessons, totalLessons: row.total_lessons,
      percentComplete: row.percent_complete, title: topic.title, educationLevelCode: topic.education_level_code,
      subjectTitle: subjectById.get(topic.subject_id) ?? 'Subject',
    }] : [];
  });
}
export async function getSubscription(): Promise<Subscription | null> {
  const userId = await requireUserId();
  const { data, error } = await getSupabase().from('subscriptions').select('status,plan_name,active_until,updated_at').eq('user_id', userId).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const isExpired = data.status === 'active' && data.active_until !== null && Date.parse(data.active_until) <= Date.now();
  return { ...data, status: isExpired ? 'expired' : data.status };
}
