export type TopicRow = {
  id: string;
  title: string;
  description: string | null;
  sort_order: number;
  published: boolean;
};

export type LessonRow = {
  id: string;
  topic_id: string;
  title: string;
  lesson_number: number;
  is_free: boolean;
  published: boolean;
};

export type LessonContentRow = {
  lesson_id: string;
  notes_md: string;
  summary_md: string;
};

export type QuestionRow = {
  id: string;
  lesson_id: string;
  question_number: number;
  prompt_md: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  correct_option: string;
  worked_solution_md: string;
  published: boolean;
};

export type AttemptRow = {
  id: string;
  user_id: string;
  question_id: string;
  selected_option: string;
  is_correct: boolean;
  created_at: string;
};

export type LessonProgressRow = {
  user_id: string;
  lesson_id: string;
  completed_at: string;
};

export type LessonActivityRow = {
  user_id: string;
  lesson_id: string;
  last_activity_at: string;
};

export type SubscriptionRow = {
  user_id: string;
  status: 'inactive' | 'pending' | 'active' | 'cancelled' | 'expired';
  plan_name: string | null;
  active_until: string | null;
  updated_at: string;
};

type Table<Row, Insert> = {
  Row: Row;
  Insert: Insert;
  Update: Partial<Row>;
  Relationships: [];
};

export type Database = {
  public: {
    Tables: {
      topics: Table<TopicRow, Omit<TopicRow, 'id'> & { id?: string }>;
      lessons: Table<LessonRow, Omit<LessonRow, 'id'> & { id?: string }>;
      lesson_content: Table<LessonContentRow, LessonContentRow>;
      questions: Table<QuestionRow, Omit<QuestionRow, 'id'> & { id?: string }>;
      attempts: Table<AttemptRow, Omit<AttemptRow, 'id' | 'created_at'> & { id?: string; created_at?: string }>;
      lesson_progress: Table<LessonProgressRow, Omit<LessonProgressRow, 'completed_at'> & { completed_at?: string }>;
      lesson_activity: Table<LessonActivityRow, Omit<LessonActivityRow, 'last_activity_at'> & { last_activity_at?: string }>;
      subscriptions: Table<SubscriptionRow, Omit<SubscriptionRow, 'updated_at'> & { updated_at?: string }>;
    };
    Views: {
      topic_progress: {
        Row: {
          topic_id: string;
          completed_lessons: number;
          total_lessons: number;
          percent_complete: number;
        };
        Relationships: [];
      };
    };
    Functions: {
      has_access: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
      submit_answer: {
        Args: { p_question_id: string; p_selected_option: string };
        Returns: { is_correct: boolean; correct_option: string; worked_solution_md: string }[];
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};