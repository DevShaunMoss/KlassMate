import type { LessonContentRow, LessonRow, SubscriptionRow, TopicRow } from '@/lib/database.types';
import { getSupabase } from '@/lib/supabase';

export type LessonStatus = 'done' | 'in_progress' | 'not_started';
export type AnswerOptionKey = 'A' | 'B' | 'C' | 'D';

export type Lesson = {
  id: string;
  topicId: string;
  title: string;
  lessonNumber: number;
  isFree: boolean;
  isLocked: boolean;
  status: LessonStatus;
  completedAt: string | null;
  lastActivityAt: string | null;
};

export type Topic = {
  id: string;
  title: string;
  description: string | null;
  sortOrder: number;
  lessons: Lesson[];
  completedLessons: number;
  totalLessons: number;
  percentComplete: number;
};

export type TopicProgress = {
  topicId: string;
  completedLessons: number;
  totalLessons: number;
  percentComplete: number;
};

export type LessonContentResult =
  | { kind: 'available'; lesson: LessonRow; content: LessonContentRow }
  | { kind: 'locked'; lesson: LessonRow }
  | { kind: 'unavailable'; lesson: LessonRow }
  | { kind: 'not_found' };

export type Question = {
  id: string;
  lessonId: string;
  lessonNumber: number;
  questionNumber: number;
  prompt: string;
  options: { key: AnswerOptionKey; text: string }[];
};

export type QuestionsResult =
  | { kind: 'available'; questions: Question[] }
  | { kind: 'locked' }
  | { kind: 'empty' };

export type AttemptFeedback = {
  isCorrect: boolean;
  correctOption: AnswerOptionKey;
  workedSolution: string;
};

export type Subscription = Pick<SubscriptionRow, 'status' | 'plan_name' | 'active_until' | 'updated_at'>;

export class AuthenticationRequiredError extends Error {
  constructor() {
    super('Sign in with your learner account to continue.');
    this.name = 'AuthenticationRequiredError';
  }
}

async function requireUserId(): Promise<string> {
  const client = getSupabase();
  const { data, error } = await client.auth.getUser();

  if (error) {
    throw error;
  }

  if (!data.user) {
    throw new AuthenticationRequiredError();
  }

  return data.user.id;
}

async function hasAccess(): Promise<boolean> {
  const { data, error } = await getSupabase().rpc('has_access');

  if (error) {
    throw error;
  }

  return data === true;
}

async function getLessonStatuses(
  lessonRows: LessonRow[],
): Promise<Map<string, { status: LessonStatus; completedAt: string | null; lastActivityAt: string | null }>> {
  const lessonIds = lessonRows.map((lesson) => lesson.id);
  const statusByLesson = new Map<
    string,
    { status: LessonStatus; completedAt: string | null; lastActivityAt: string | null }
  >();

  for (const lessonId of lessonIds) {
    statusByLesson.set(lessonId, {
      status: 'not_started',
      completedAt: null,
      lastActivityAt: null,
    });
  }

  if (lessonIds.length === 0) {
    return statusByLesson;
  }

  const client = getSupabase();
  const [progressResult, activityResult, questionsResult] = await Promise.all([
    client.from('lesson_progress').select('lesson_id,completed_at').in('lesson_id', lessonIds),
    client.from('lesson_activity').select('lesson_id,last_activity_at').in('lesson_id', lessonIds),
    client.from('questions').select('id,lesson_id').in('lesson_id', lessonIds).eq('published', true),
  ]);

  if (progressResult.error) {
    throw progressResult.error;
  }
  if (activityResult.error) {
    throw activityResult.error;
  }
  if (questionsResult.error) {
    throw questionsResult.error;
  }

  const completedAtByLesson = new Map(
    (progressResult.data ?? []).map((progress) => [progress.lesson_id, progress.completed_at]),
  );
  const lastActivityAtByLesson = new Map(
    (activityResult.data ?? []).map((activity) => [activity.lesson_id, activity.last_activity_at]),
  );
  const questionIds = (questionsResult.data ?? []).map((question) => question.id);

  if (questionIds.length > 0) {
    const attemptsResult = await client
      .from('attempts')
      .select('question_id,created_at')
      .in('question_id', questionIds);

    if (attemptsResult.error) {
      throw attemptsResult.error;
    }

    const lessonIdByQuestion = new Map(
      (questionsResult.data ?? []).map((question) => [question.id, question.lesson_id]),
    );
    for (const attempt of attemptsResult.data ?? []) {
      const lessonId = lessonIdByQuestion.get(attempt.question_id);
      if (!lessonId) {
        continue;
      }

      const previousActivityAt = lastActivityAtByLesson.get(lessonId);
      if (!previousActivityAt || attempt.created_at > previousActivityAt) {
        lastActivityAtByLesson.set(lessonId, attempt.created_at);
      }
    }
  }

  for (const lessonId of lessonIds) {
    const completedAt = completedAtByLesson.get(lessonId) ?? null;
    const lastActivityAt = lastActivityAtByLesson.get(lessonId) ?? null;
    statusByLesson.set(lessonId, {
      status: completedAt ? 'done' : lastActivityAt ? 'in_progress' : 'not_started',
      completedAt,
      lastActivityAt,
    });
  }

  return statusByLesson;
}

async function getTopicData(topicRows: TopicRow[], progressRows: TopicProgress[]): Promise<Topic[]> {
  if (topicRows.length === 0) {
    return [];
  }

  const client = getSupabase();
  const topicIds = topicRows.map((topic) => topic.id);
  const lessonsResult = await client
    .from('lessons')
    .select('id,topic_id,title,lesson_number,is_free,published')
    .in('topic_id', topicIds)
    .eq('published', true)
    .order('lesson_number');

  if (lessonsResult.error) {
    throw lessonsResult.error;
  }

  const lessonRows = lessonsResult.data ?? [];
  const lessonStatuses = await getLessonStatuses(lessonRows);
  const access = await hasAccess();
  const progressByTopic = new Map(progressRows.map((progress) => [progress.topicId, progress]));

  return topicRows.map((topic) => {
    const topicLessons = lessonRows
      .filter((lesson) => lesson.topic_id === topic.id)
      .map((lesson) => ({
        id: lesson.id,
        topicId: lesson.topic_id,
        title: lesson.title,
        lessonNumber: lesson.lesson_number,
        isFree: lesson.is_free,
        isLocked: !lesson.is_free && !access,
        status: lessonStatuses.get(lesson.id)?.status ?? 'not_started',
        completedAt: lessonStatuses.get(lesson.id)?.completedAt ?? null,
        lastActivityAt: lessonStatuses.get(lesson.id)?.lastActivityAt ?? null,
      }));
    const progress = progressByTopic.get(topic.id);

    return {
      id: topic.id,
      title: topic.title,
      description: topic.description,
      sortOrder: topic.sort_order,
      lessons: topicLessons,
      completedLessons: progress?.completedLessons ?? 0,
      totalLessons: progress?.totalLessons ?? topicLessons.length,
      percentComplete: progress?.percentComplete ?? 0,
    };
  });
}

export async function getTopics(): Promise<Topic[]> {
  await requireUserId();
  const client = getSupabase();
  const [topicsResult, progressRows] = await Promise.all([
    client
      .from('topics')
      .select('id,title,description,sort_order,published')
      .eq('published', true)
      .order('sort_order'),
    getTopicProgress(),
  ]);

  if (topicsResult.error) {
    throw topicsResult.error;
  }

  return getTopicData(topicsResult.data ?? [], progressRows);
}

export async function getTopic(id: string): Promise<Topic | null> {
  const topics = await getTopics();
  return topics.find((topic) => topic.id === id) ?? null;
}

export async function getLessonContent(id: string): Promise<LessonContentResult> {
  await requireUserId();
  const client = getSupabase();
  const lessonResult = await client
    .from('lessons')
    .select('id,topic_id,title,lesson_number,is_free,published')
    .eq('id', id)
    .eq('published', true)
    .maybeSingle();

  if (lessonResult.error) {
    throw lessonResult.error;
  }
  if (!lessonResult.data) {
    return { kind: 'not_found' };
  }

  const lesson = lessonResult.data;
  if (!lesson.is_free && !(await hasAccess())) {
    return { kind: 'locked', lesson };
  }

  const contentResult = await client
    .from('lesson_content')
    .select('lesson_id,notes_md,summary_md')
    .eq('lesson_id', id)
    .maybeSingle();

  if (contentResult.error) {
    throw contentResult.error;
  }
  if (!contentResult.data) {
    return { kind: 'unavailable', lesson };
  }

  return { kind: 'available', lesson, content: contentResult.data };
}

export async function getQuestions(topicId: string): Promise<QuestionsResult> {
  await requireUserId();
  const client = getSupabase();
  const lessonsResult = await client
    .from('lessons')
    .select('id,lesson_number,is_free')
    .eq('topic_id', topicId)
    .eq('published', true)
    .order('lesson_number');

  if (lessonsResult.error) {
    throw lessonsResult.error;
  }

  const lessons = lessonsResult.data ?? [];
  if (lessons.length === 0) {
    return { kind: 'empty' };
  }

  const access = await hasAccess();
  const accessibleLessons = lessons.filter((lesson) => lesson.is_free || access);
  if (accessibleLessons.length === 0) {
    return { kind: 'locked' };
  }

  const lessonNumberById = new Map(lessons.map((lesson) => [lesson.id, lesson.lesson_number]));
  const questionsResult = await client
    .from('questions')
    .select('id,lesson_id,question_number,prompt_md,option_a,option_b,option_c,option_d')
    .in('lesson_id', accessibleLessons.map((lesson) => lesson.id))
    .eq('published', true);

  if (questionsResult.error) {
    throw questionsResult.error;
  }

  const questions: Question[] = (questionsResult.data ?? []).map((question) => ({
    id: question.id,
    lessonId: question.lesson_id,
    lessonNumber: lessonNumberById.get(question.lesson_id) ?? 0,
    questionNumber: question.question_number,
    prompt: question.prompt_md,
    options: [
      { key: 'A', text: question.option_a },
      { key: 'B', text: question.option_b },
      { key: 'C', text: question.option_c },
      { key: 'D', text: question.option_d },
    ],
  }));

  questions.sort((first, second) => first.lessonNumber - second.lessonNumber || first.questionNumber - second.questionNumber);

  return questions.length > 0 ? { kind: 'available', questions } : { kind: 'empty' };
}

export async function saveAttempt(
  questionId: string,
  selectedOption: AnswerOptionKey,
): Promise<AttemptFeedback> {
  await requireUserId();
  const { data, error } = await getSupabase().rpc('submit_answer', {
    p_question_id: questionId,
    p_selected_option: selectedOption,
  });

  if (error) {
    throw error;
  }

  const result = data[0];
  if (!result) {
    throw new Error('The answer could not be saved. Please try again.');
  }

  return {
    isCorrect: result.is_correct,
    correctOption: result.correct_option as AnswerOptionKey,
    workedSolution: result.worked_solution_md,
  };
}

export async function markLessonInProgress(lessonId: string): Promise<void> {
  const userId = await requireUserId();
  const { error } = await getSupabase()
    .from('lesson_activity')
    .upsert(
      {
        user_id: userId,
        lesson_id: lessonId,
        last_activity_at: new Date().toISOString(),
      },
      { onConflict: 'user_id,lesson_id' },
    );

  if (error) {
    throw error;
  }
}
export async function markLessonComplete(lessonId: string): Promise<void> {
  const userId = await requireUserId();
  const { error } = await getSupabase()
    .from('lesson_progress')
    .insert({ user_id: userId, lesson_id: lessonId });

  if (error && error.code !== '23505') {
    throw error;
  }
}

export async function getTopicProgress(): Promise<TopicProgress[]> {
  await requireUserId();
  const { data, error } = await getSupabase()
    .from('topic_progress')
    .select('topic_id,completed_lessons,total_lessons,percent_complete');

  if (error) {
    throw error;
  }

  return (data ?? []).map((progress) => ({
    topicId: progress.topic_id,
    completedLessons: progress.completed_lessons,
    totalLessons: progress.total_lessons,
    percentComplete: progress.percent_complete,
  }));
}

export async function getSubscription(): Promise<Subscription | null> {
  const userId = await requireUserId();
  const { data, error } = await getSupabase()
    .from('subscriptions')
    .select('status,plan_name,active_until,updated_at')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data;
}
