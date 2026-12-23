-- Align hosted Supabase's default table grants with the app's RLS/RPC model.
-- In particular TRUNCATE bypasses RLS and must never be a learner privilege.
revoke all on public.education_levels,public.subjects,public.topics,public.lessons,
  public.lesson_content,public.questions,public.learner_profiles,public.subscriptions,
  public.lesson_activity,public.lesson_progress,public.quiz_attempts,
  public.quiz_attempt_questions,public.quiz_answers,public.topic_progress,public.lesson_sources
  from public,anon,authenticated;
grant select on public.education_levels to anon;
grant select on public.education_levels,public.subjects,public.topics,public.lessons,
  public.lesson_content,public.questions,public.learner_profiles,public.subscriptions,
  public.lesson_activity,public.lesson_progress,public.quiz_attempts,
  public.quiz_attempt_questions,public.quiz_answers,public.topic_progress,public.lesson_sources
  to authenticated;
grant update(education_level_code) on public.learner_profiles to authenticated;
do $history$ begin
  if to_regclass('public.attempts') is not null then
    revoke all on public.attempts from public,anon,authenticated;
    grant select on public.attempts to authenticated;
  end if;
end; $history$;
revoke all on private.question_answer_keys,private.username_login_buckets,
  private.lesson_content_revisions,private.content_installations from public,anon,authenticated;
alter table private.lesson_content_revisions enable row level security;
alter table private.content_installations enable row level security;
alter default privileges for role postgres in schema public
  revoke all on tables from public,anon,authenticated;
