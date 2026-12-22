create or replace function public.finish_quiz_attempt(p_quiz_attempt_id uuid)
returns table(score integer, total_questions integer, lesson_id uuid)
language plpgsql security definer set search_path = ''
as $$
declare
  v_learner_id uuid := (select auth.uid());
  attempt_record public.quiz_attempts%rowtype;
  answered_count integer;
  correct_count integer;
begin
  if v_learner_id is null then raise exception 'Authentication required'; end if;

  select * into attempt_record
  from public.quiz_attempts a
  where a.id = p_quiz_attempt_id and a.user_id = v_learner_id
  for update;
  if not found then raise exception 'Quiz not found'; end if;

  if attempt_record.status = 'completed' then
    return query select attempt_record.score, attempt_record.total_questions, attempt_record.lesson_id;
    return;
  end if;

  if not private.learner_has_level(attempt_record.education_level_code) then
    raise exception 'Quiz unavailable';
  end if;

  select count(qa.question_id), count(qa.question_id) filter (where qa.is_correct)
    into answered_count, correct_count
  from public.quiz_attempt_questions aq
  left join public.quiz_answers qa using (quiz_attempt_id, question_id)
  where aq.quiz_attempt_id = p_quiz_attempt_id;

  if answered_count <> attempt_record.total_questions then
    raise exception 'Answer every question before finishing';
  end if;

  update public.quiz_attempts
  set status = 'completed', score = correct_count, completed_at = now()
  where id = p_quiz_attempt_id
  returning * into attempt_record;

  if not attempt_record.is_retry then
    insert into public.lesson_progress(user_id, lesson_id, topic_id, education_level_code, subject_id)
    values (v_learner_id, attempt_record.lesson_id, attempt_record.topic_id,
      attempt_record.education_level_code, attempt_record.subject_id)
    on conflict (user_id, lesson_id) do nothing;
  end if;

  return query select attempt_record.score, attempt_record.total_questions, attempt_record.lesson_id;
end;
$$;
