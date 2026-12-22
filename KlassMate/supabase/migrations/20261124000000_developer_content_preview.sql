-- Developer-only preview of unpublished Form 1 Mathematics content.
-- The grant is driven only by server-managed app_metadata, remains scoped to F1/MAT,
-- and never grants direct access to private answer keys.

create or replace function private.can_preview_form1_math() returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce((select auth.jwt() -> 'app_metadata' ->> 'klassmate_content_preview') = 'true', false)
    and private.learner_has_level('F1');
$$;
revoke all on function private.can_preview_form1_math() from public;
grant execute on function private.can_preview_form1_math() to anon, authenticated;

create or replace function private.is_form1_math_scope(p_education_level_code text, p_subject_id uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select p_education_level_code = 'F1' and exists (
    select 1 from public.subjects s where s.id = p_subject_id and s.code = 'MAT'
  );
$$;
revoke all on function private.is_form1_math_scope(text, uuid) from public, anon;
grant execute on function private.is_form1_math_scope(text, uuid) to authenticated;

create or replace function private.can_preview_lesson(p_lesson_id uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select private.can_preview_form1_math() and exists (
    select 1 from public.lessons l join public.topics t on t.id = l.topic_id
    where l.id = p_lesson_id
      and private.is_form1_math_scope(t.education_level_code, t.subject_id)
      and (not l.published or not t.published)
  );
$$;
revoke all on function private.can_preview_lesson(uuid) from public, anon;
grant execute on function private.can_preview_lesson(uuid) to authenticated;

create or replace function private.can_preview_question(p_question_id uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select private.can_preview_form1_math() and exists (
    select 1 from public.questions q
    join public.lessons l on l.id = q.lesson_id
    join public.topics t on t.id = l.topic_id
    where q.id = p_question_id
      and private.is_form1_math_scope(t.education_level_code, t.subject_id)
      and (not q.published or not l.published or not t.published)
  );
$$;
revoke all on function private.can_preview_question(uuid) from public, anon;
grant execute on function private.can_preview_question(uuid) to authenticated;

drop policy published_levels_read on public.education_levels;
create policy published_levels_read on public.education_levels for select to anon, authenticated using (
  private.level_has_published_content(education_levels.code)
  or (education_levels.code = 'F1' and private.can_preview_form1_math())
);

drop policy published_subjects_read on public.subjects;
create policy published_subjects_read on public.subjects for select to authenticated using (
  exists (select 1 from public.topics t where t.subject_id = subjects.id and t.published
    and private.learner_has_level(t.education_level_code))
  or (subjects.code = 'MAT' and private.can_preview_form1_math())
);

drop policy published_topics_read on public.topics;
create policy published_topics_read on public.topics for select to authenticated using (
  (published and private.learner_has_level(education_level_code))
  or (not published and private.can_preview_form1_math()
    and private.is_form1_math_scope(education_level_code, subject_id))
);

drop policy published_lessons_read on public.lessons;
create policy published_lessons_read on public.lessons for select to authenticated using (
  (published and exists (select 1 from public.topics t where t.id = lessons.topic_id and t.published
    and private.learner_has_level(t.education_level_code)))
  or private.can_preview_lesson(lessons.id)
);

drop policy accessible_content_read on public.lesson_content;
create policy accessible_content_read on public.lesson_content for select to authenticated using (
  exists (
    select 1 from public.lessons l join public.topics t on t.id = l.topic_id
    where l.id = lesson_content.lesson_id
      and l.published and t.published and private.learner_has_level(t.education_level_code)
      and (l.is_free or public.has_access())
  )
  or private.can_preview_lesson(lesson_content.lesson_id)
);

drop policy accessible_questions_read on public.questions;
create policy accessible_questions_read on public.questions for select to authenticated using (
  (published and exists (
    select 1 from public.lessons l join public.topics t on t.id = l.topic_id
    where l.id = questions.lesson_id and l.published and t.published
      and private.learner_has_level(t.education_level_code) and (l.is_free or public.has_access())
  ))
  or private.can_preview_question(questions.id)
);

create or replace function public.mark_lesson_started(p_lesson_id uuid) returns void
language plpgsql security definer set search_path = ''
as $$
declare learner_id uuid := (select auth.uid());
begin
  if learner_id is null then raise exception 'Authentication required'; end if;
  insert into public.lesson_activity(user_id, lesson_id, topic_id, education_level_code, subject_id, last_activity_at)
  select learner_id, l.id, t.id, t.education_level_code, t.subject_id, now()
  from public.lessons l join public.topics t on t.id = l.topic_id
  where l.id = p_lesson_id and (
    (l.published and t.published and private.learner_has_level(t.education_level_code)
      and (l.is_free or public.has_access()))
    or private.can_preview_lesson(l.id)
  )
  on conflict (user_id, lesson_id) do update set last_activity_at = excluded.last_activity_at;
  if not found then raise exception 'Lesson unavailable'; end if;
end;
$$;

create or replace function public.start_quiz_attempt(p_lesson_id uuid, p_question_ids uuid[], p_client_request_key text) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare learner_id uuid := (select auth.uid()); lesson_record record; attempt_id uuid; requested_count integer;
        inserted_count integer; subset_was_requested boolean := p_question_ids is not null; retry_attempt boolean;
begin
  if learner_id is null then raise exception 'Authentication required'; end if;
  if p_client_request_key is null or length(p_client_request_key) not between 8 and 100 then raise exception 'Invalid request'; end if;
  select l.id, l.topic_id, l.is_free, t.education_level_code, t.subject_id into lesson_record
    from public.lessons l join public.topics t on t.id = l.topic_id
    where l.id = p_lesson_id and (
      (l.published and t.published and private.learner_has_level(t.education_level_code)
        and (l.is_free or public.has_access()))
      or private.can_preview_lesson(l.id)
    );
  if not found then raise exception 'Lesson unavailable'; end if;
  if p_question_ids is null then
    select array_agg(q.id order by q.question_number) into p_question_ids
      from public.questions q where q.lesson_id = p_lesson_id
        and (q.published or private.can_preview_question(q.id));
  end if;
  requested_count := coalesce(cardinality(p_question_ids), 0);
  if requested_count = 0 or (select count(distinct id) from unnest(p_question_ids) as requested_id(id)) <> requested_count then
    raise exception 'Invalid quiz questions';
  end if;
  if exists (select 1 from unnest(p_question_ids) requested(id)
    left join public.questions q on q.id = requested.id and q.lesson_id = p_lesson_id
      and (q.published or private.can_preview_question(q.id)) where q.id is null) then
    raise exception 'Quiz questions unavailable';
  end if;
  retry_attempt := false;
  if subset_was_requested then
    retry_attempt := exists (
      select 1 from public.quiz_attempts prior
      where prior.user_id = learner_id and prior.lesson_id = p_lesson_id and prior.status = 'completed'
        and (select count(distinct qa.question_id) from public.quiz_answers qa
          where qa.quiz_attempt_id = prior.id and not qa.is_correct and qa.question_id = any(p_question_ids)) = requested_count
    );
    if not retry_attempt then raise exception 'Retry questions must have been missed in a completed quiz'; end if;
  end if;
  if subset_was_requested and not retry_attempt and requested_count <> (
    select count(*) from public.questions q where q.lesson_id = p_lesson_id
      and (q.published or private.can_preview_question(q.id))
  ) then raise exception 'Complete the lesson quiz before retrying selected questions'; end if;
  insert into public.quiz_attempts(user_id, lesson_id, topic_id, education_level_code, subject_id, is_retry, client_request_key, total_questions)
  values (learner_id, lesson_record.id, lesson_record.topic_id, lesson_record.education_level_code, lesson_record.subject_id, retry_attempt, p_client_request_key, requested_count)
  on conflict (user_id, client_request_key) do nothing returning id into attempt_id;
  if attempt_id is null then
    select a.id into attempt_id from public.quiz_attempts a where a.user_id = learner_id and a.client_request_key = p_client_request_key;
    if not exists (
      select 1 from public.quiz_attempts a where a.id = attempt_id and a.lesson_id = p_lesson_id and a.total_questions = requested_count
        and (select array_agg(aq.question_id order by aq.question_id) from public.quiz_attempt_questions aq where aq.quiz_attempt_id = a.id)
          = (select array_agg(chosen.id order by chosen.id) from unnest(p_question_ids) as chosen(id))
    ) then raise exception 'Request key already used'; end if;
    return attempt_id;
  end if;
  insert into public.quiz_attempt_questions(quiz_attempt_id, question_id, lesson_id, sort_order)
  select attempt_id, q.id, p_lesson_id, row_number() over (order by q.question_number)::integer
    from public.questions q join unnest(p_question_ids) requested(id) on requested.id = q.id
    where q.lesson_id = p_lesson_id and (q.published or private.can_preview_question(q.id));
  get diagnostics inserted_count = row_count;
  if inserted_count <> requested_count then raise exception 'Quiz questions unavailable'; end if;
  return attempt_id;
end;
$$;

create or replace function public.submit_answer(p_quiz_attempt_id uuid, p_question_id uuid, p_selected_option text)
returns table(is_correct boolean, correct_option text, worked_solution_md text)
language plpgsql security definer set search_path = ''
as $$
declare learner_id uuid := (select auth.uid()); key_record record; saved_record record;
begin
  if learner_id is null then raise exception 'Authentication required'; end if;
  if p_selected_option is null or p_selected_option not in ('A', 'B', 'C', 'D') then raise exception 'Invalid answer'; end if;
  select k.correct_option, k.worked_solution_md into key_record
  from public.quiz_attempts a join public.quiz_attempt_questions aq on aq.quiz_attempt_id = a.id and aq.question_id = p_question_id
  join public.questions q on q.id = aq.question_id
  join public.lessons l on l.id = q.lesson_id
  join public.topics t on t.id = l.topic_id
  join private.question_answer_keys k on k.question_id = q.id
  where a.id = p_quiz_attempt_id and a.user_id = learner_id and a.status = 'in_progress'
    and (
      (q.published and l.published and t.published and private.learner_has_level(t.education_level_code)
        and (l.is_free or public.has_access()))
      or private.can_preview_question(q.id)
    );
  if not found then raise exception 'Question is not part of this active quiz'; end if;
  insert into public.quiz_answers(quiz_attempt_id, question_id, lesson_id, selected_option, is_correct)
  select p_quiz_attempt_id, p_question_id, aq.lesson_id, p_selected_option, p_selected_option = key_record.correct_option
    from public.quiz_attempt_questions aq where aq.quiz_attempt_id = p_quiz_attempt_id and aq.question_id = p_question_id
    on conflict (quiz_attempt_id, question_id) do nothing;
  select qa.selected_option = key_record.correct_option as is_correct into saved_record from public.quiz_answers qa
    where qa.quiz_attempt_id = p_quiz_attempt_id and qa.question_id = p_question_id;
  return query select saved_record.is_correct, key_record.correct_option, key_record.worked_solution_md;
end;
$$;

revoke all on function public.mark_lesson_started(uuid) from public, anon;
revoke all on function public.start_quiz_attempt(uuid, uuid[], text) from public, anon;
revoke all on function public.submit_answer(uuid, uuid, text) from public, anon;
grant execute on function public.mark_lesson_started(uuid) to authenticated;
grant execute on function public.start_quiz_attempt(uuid, uuid[], text) to authenticated;
grant execute on function public.submit_answer(uuid, uuid, text) to authenticated;
