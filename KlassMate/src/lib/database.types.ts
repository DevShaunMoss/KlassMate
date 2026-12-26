export type EducationLevelCode = 'G4' | 'G5' | 'G6' | 'F1' | 'F2' | 'F3' | 'F4';
export type AnswerOptionKey = 'A' | 'B' | 'C' | 'D';
export type EducationLevelRow = { code: EducationLevelCode; name: string; sort_order: number };
export type SubjectRow = { id: string; code: string; title: string; created_at: string };
export type TopicRow = { id: string; education_level_code: EducationLevelCode; subject_id: string; title: string; description: string | null; sort_order: number; published: boolean; created_at: string };
export type LessonRow = { id: string; topic_id: string; title: string; lesson_number: number; is_free: boolean; published: boolean; created_at: string };
export type LessonContentRow = { lesson_id: string; notes_md: string; summary_md: string; updated_at: string };
export type QuestionRow = { id: string; lesson_id: string; question_number: number; prompt_md: string; option_a: string; option_b: string; option_c: string; option_d: string; published: boolean; created_at: string; learning_objective: string; included_in_quiz: boolean };
export type LearnerProfileRow = { user_id: string; username: string; education_level_code: EducationLevelCode; created_at: string; updated_at: string };
export type LessonProgressRow = { user_id: string; lesson_id: string; topic_id: string; education_level_code: EducationLevelCode; subject_id: string; verified_attempt_id: string | null; completed_at: string };
export type LessonActivityRow = { user_id: string; lesson_id: string; topic_id: string; education_level_code: EducationLevelCode; subject_id: string; last_activity_at: string };
export type QuizAttemptRow = { id: string; user_id: string; lesson_id: string; topic_id: string; education_level_code: EducationLevelCode; subject_id: string; status: 'in_progress' | 'completed'; is_retry: boolean; retry_of_attempt_id: string | null; client_request_key: string; score: number | null; total_questions: number; created_at: string; completed_at: string | null };
export type SubscriptionRow = { user_id: string; status: 'inactive' | 'pending' | 'active' | 'cancelled' | 'expired'; plan_name: string | null; active_until: string | null; updated_at: string };
type Table<Row> = { Row: Row; Insert: Partial<Row>; Update: Partial<Row>; Relationships: [] };
type View<Row> = { Row: Row; Relationships: [] };
export type Database = {
 public: {
  Tables: {
   education_levels: Table<EducationLevelRow>; subjects: Table<SubjectRow>; topics: Table<TopicRow>; lessons: Table<LessonRow>;
   lesson_content: Table<LessonContentRow>; questions: Table<QuestionRow>; learner_profiles: Table<LearnerProfileRow>;
   subscriptions: Table<SubscriptionRow>; lesson_progress: Table<LessonProgressRow>; lesson_activity: Table<LessonActivityRow>;
   quiz_attempts: Table<QuizAttemptRow>;
   quiz_attempt_questions: Table<{ quiz_attempt_id: string; question_id: string; lesson_id: string; sort_order: number }>;
   quiz_answers: Table<{ quiz_attempt_id: string; question_id: string; lesson_id: string; selected_option: string; is_correct: boolean; answered_at: string }>;
  };
  Views: { topic_progress: View<{ topic_id: string; completed_lessons: number; total_lessons: number; percent_complete: number }> };
  Functions: {
   start_lesson_quiz: { Args: { p_lesson_id: string; p_client_request_key: string; p_retry_of: string | null; p_question_ids?: string[] }; Returns: string };
   get_saved_quiz_answers: { Args: { p_quiz_attempt_id: string }; Returns: { question_id: string; selected_option: string; is_correct: boolean; correct_option: string; worked_solution_md: string; learning_objective: string }[] };
   get_lesson_access: { Args: { p_lesson_ids: string[] }; Returns: { lesson_id: string; is_free: boolean; can_access: boolean }[] };
   has_access: { Args: Record<PropertyKey, never>; Returns: boolean };
   lookup_learner_phone: { Args: { p_username: string }; Returns: { phone: string }[] };
   consume_username_login_attempt: { Args: { p_username_key: string; p_ip_key: string }; Returns: boolean };
   mark_lesson_started: { Args: { p_lesson_id: string }; Returns: undefined };
   start_quiz_attempt: { Args: { p_lesson_id: string; p_question_ids: string[] | null; p_client_request_key: string }; Returns: string };
   submit_answer: { Args: { p_quiz_attempt_id: string; p_question_id: string; p_selected_option: string }; Returns: { is_correct: boolean; correct_option: string; worked_solution_md: string }[] };
   finish_quiz_attempt: { Args: { p_quiz_attempt_id: string }; Returns: { score: number; total_questions: number; lesson_id: string }[] };
   get_quiz_attempt_review: { Args: { p_quiz_attempt_id: string }; Returns: { question_id: string; question_number: number; prompt_md: string; option_a: string; option_b: string; option_c: string; option_d: string; selected_option: string; is_correct: boolean; correct_option: string; worked_solution_md: string }[] };
  };
  Enums: Record<string, never>; CompositeTypes: Record<string, never>;
 };
};
