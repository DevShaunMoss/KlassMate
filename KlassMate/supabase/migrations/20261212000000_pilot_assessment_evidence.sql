-- Preserve pre-pilot completion history without treating a Start-quiz tap as completion.
alter table public.lesson_progress add column if not exists verified_attempt_id uuid references public.quiz_attempts(id);
update public.lesson_progress p set verified_attempt_id=(
  select a.id from public.quiz_attempts a where a.user_id=p.user_id and a.lesson_id=p.lesson_id
  and a.status='completed' and not a.is_retry
  and a.total_questions=(select count(*) from public.quiz_answers qa where qa.quiz_attempt_id=a.id)
  order by a.completed_at limit 1
) where p.verified_attempt_id is null;

alter table public.questions add column if not exists learning_objective text not null default '',
  add column if not exists included_in_quiz boolean not null default true;
alter table public.quiz_attempts add column if not exists retry_of_attempt_id uuid references public.quiz_attempts(id);

create or replace view public.topic_progress with (security_invoker=true) as
select t.id as topic_id,count(lp.verified_attempt_id)::integer as completed_lessons,count(l.id)::integer as total_lessons,
case when count(l.id)=0 then 0 else round(100.0*count(lp.verified_attempt_id)/count(l.id))::integer end as percent_complete
from public.topics t left join public.lessons l on l.topic_id=t.id and l.published
left join public.lesson_progress lp on lp.lesson_id=l.id and lp.user_id=(select auth.uid())
  and lp.education_level_code=t.education_level_code and lp.subject_id=t.subject_id
where t.published group by t.id;

-- A result's question text and feedback are historical evidence. Content edits must
-- use a new question row once a question has been assigned to an attempt.
create or replace function private.protect_assessed_question() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if exists(select 1 from public.quiz_attempt_questions aq where aq.question_id=old.id)
  and (new.lesson_id,new.question_number,new.prompt_md,new.option_a,new.option_b,new.option_c,new.option_d,new.learning_objective)
    is distinct from (old.lesson_id,old.question_number,old.prompt_md,old.option_a,old.option_b,old.option_c,old.option_d,old.learning_objective)
  then raise exception 'Create a new question version to preserve assessment history'; end if;
  return new;
end; $$;
create trigger preserve_assessed_question before update on public.questions for each row execute function private.protect_assessed_question();
create or replace function private.protect_assessed_answer_key() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if exists(select 1 from public.quiz_attempt_questions aq where aq.question_id=old.question_id)
  and (new.correct_option,new.worked_solution_md) is distinct from (old.correct_option,old.worked_solution_md)
  then raise exception 'Create a new question version to preserve assessment feedback'; end if;
  return new;
end; $$;
create trigger preserve_assessed_key before update on private.question_answer_keys for each row execute function private.protect_assessed_answer_key();

create or replace function public.start_lesson_quiz(p_lesson_id uuid,p_client_request_key text,p_retry_of uuid default null) returns uuid
language plpgsql security definer set search_path='' as $$
declare v_user uuid:=(select auth.uid()); v_lesson record; v_prior public.quiz_attempts%rowtype;
  v_existing public.quiz_attempts%rowtype; v_ids uuid[]; v_attempt uuid;
begin
  if v_user is null then raise exception 'Authentication required'; end if;
  if p_client_request_key is null or length(p_client_request_key) not between 8 and 100 then raise exception 'Invalid request'; end if;
  -- Serialise starts by learner so a lost response/repeated tap resumes the same active quiz.
  perform pg_advisory_xact_lock(hashtextextended(v_user::text,0));
  select * into v_existing from public.quiz_attempts where user_id=v_user and client_request_key=p_client_request_key;
  if found then
    if v_existing.lesson_id<>p_lesson_id or v_existing.retry_of_attempt_id is distinct from p_retry_of
    then raise exception 'Request key already used'; end if;
    return v_existing.id;
  end if;
  select l.id,l.topic_id,t.education_level_code,t.subject_id into v_lesson
  from public.lessons l join public.topics t on t.id=l.topic_id where l.id=p_lesson_id
  and ((l.published and t.published and private.learner_has_level(t.education_level_code) and (l.is_free or public.has_access()))
    or private.can_preview_lesson(l.id));
  if not found then raise exception 'Lesson unavailable'; end if;
  if p_retry_of is not null then
    select * into v_prior from public.quiz_attempts where id=p_retry_of and user_id=v_user and lesson_id=p_lesson_id and status='completed';
    if not found then raise exception 'Completed lesson result required for retry'; end if;
    select array_agg(a.question_id order by aq.sort_order) into v_ids
    from public.quiz_answers a join public.quiz_attempt_questions aq using(quiz_attempt_id,question_id)
    where a.quiz_attempt_id=p_retry_of and not a.is_correct;
  else
    select array_agg(q.id order by q.question_number) into v_ids from public.questions q where q.lesson_id=p_lesson_id
    and q.included_in_quiz and (q.published or private.can_preview_question(q.id));
  end if;
  if coalesce(cardinality(v_ids),0)=0 then raise exception 'No questions available'; end if;
  select * into v_existing from public.quiz_attempts where user_id=v_user and lesson_id=p_lesson_id and status='in_progress'
    and retry_of_attempt_id is not distinct from p_retry_of and is_retry=(p_retry_of is not null)
    order by created_at desc limit 1;
  if found then return v_existing.id; end if;
  insert into public.quiz_attempts(user_id,lesson_id,topic_id,education_level_code,subject_id,is_retry,retry_of_attempt_id,client_request_key,total_questions)
  values(v_user,p_lesson_id,v_lesson.topic_id,v_lesson.education_level_code,v_lesson.subject_id,p_retry_of is not null,p_retry_of,p_client_request_key,cardinality(v_ids)) returning id into v_attempt;
  insert into public.quiz_attempt_questions(quiz_attempt_id,question_id,lesson_id,sort_order)
  select v_attempt,q.id,p_lesson_id,ids.n::integer from unnest(v_ids) with ordinality ids(id,n)
  join public.questions q on q.id=ids.id and q.lesson_id=p_lesson_id;
  perform public.mark_lesson_started(p_lesson_id);
  return v_attempt;
end; $$;
revoke all on function public.start_lesson_quiz(uuid,text,uuid) from public,anon;
grant execute on function public.start_lesson_quiz(uuid,text,uuid) to authenticated;

-- Compatible entry point for older clients: a supplied subset must match an actual
-- result's missed set. New clients identify the result, never choose question IDs.
create or replace function public.start_quiz_attempt(p_lesson_id uuid,p_question_ids uuid[],p_client_request_key text) returns uuid
language plpgsql security definer set search_path='' as $$
declare v_prior uuid;
begin
  if p_question_ids is not null then
    select a.id into v_prior from public.quiz_attempts a where a.user_id=(select auth.uid())
    and a.lesson_id=p_lesson_id and a.status='completed'
    and (select array_agg(qa.question_id order by qa.question_id) from public.quiz_answers qa where qa.quiz_attempt_id=a.id and not qa.is_correct)
      =(select array_agg(x order by x) from unnest(p_question_ids) x)
    order by a.completed_at desc limit 1;
    if v_prior is null then raise exception 'Retry must include exactly the missed questions from a completed result'; end if;
  end if;
  return public.start_lesson_quiz(p_lesson_id,p_client_request_key,v_prior);
end; $$;

create or replace function public.finish_quiz_attempt(p_quiz_attempt_id uuid)
returns table(score integer,total_questions integer,lesson_id uuid)
language plpgsql security definer set search_path='' as $$
declare v_user uuid:=(select auth.uid()); a public.quiz_attempts%rowtype; v_count integer; v_correct integer;
begin
  if v_user is null then raise exception 'Authentication required'; end if;
  select * into a from public.quiz_attempts q where q.id=p_quiz_attempt_id and q.user_id=v_user for update;
  if not found then raise exception 'Quiz not found'; end if;
  if a.status='completed' then return query select a.score,a.total_questions,a.lesson_id; return; end if;
  if not private.learner_has_level(a.education_level_code) then raise exception 'Quiz unavailable'; end if;
  select count(qa.question_id),count(qa.question_id) filter(where qa.is_correct) into v_count,v_correct
  from public.quiz_attempt_questions aq left join public.quiz_answers qa using(quiz_attempt_id,question_id) where aq.quiz_attempt_id=a.id;
  if v_count<>a.total_questions then raise exception 'Answer every question before finishing'; end if;
  update public.quiz_attempts set status='completed',score=v_correct,completed_at=now() where id=a.id returning * into a;
  if not a.is_retry then
    insert into public.lesson_progress as p(user_id,lesson_id,topic_id,education_level_code,subject_id,verified_attempt_id)
    values(v_user,a.lesson_id,a.topic_id,a.education_level_code,a.subject_id,a.id)
    on conflict on constraint lesson_progress_pkey do update set verified_attempt_id=coalesce(p.verified_attempt_id,excluded.verified_attempt_id);
  end if;
  return query select a.score,a.total_questions,a.lesson_id;
end; $$;

-- Answered questions can be recovered after restart without exposing unanswered keys.
create or replace function public.get_saved_quiz_answers(p_quiz_attempt_id uuid)
returns table(question_id uuid,selected_option text,is_correct boolean,correct_option text,worked_solution_md text,learning_objective text)
language sql stable security definer set search_path='' as $$
  select qa.question_id,qa.selected_option,qa.is_correct,k.correct_option,k.worked_solution_md,q.learning_objective
  from public.quiz_attempts a join public.quiz_answers qa on qa.quiz_attempt_id=a.id
  join public.questions q on q.id=qa.question_id join private.question_answer_keys k on k.question_id=q.id
  where a.id=p_quiz_attempt_id and a.user_id=(select auth.uid());
$$;
revoke all on function public.get_saved_quiz_answers(uuid) from public,anon;
grant execute on function public.get_saved_quiz_answers(uuid) to authenticated;

-- Retire only the explicitly labelled sample, including installations with history.
update public.topics set published=false where title='[SAMPLE] Fractions';
update public.lessons l set published=false from public.topics t where t.id=l.topic_id and t.title='[SAMPLE] Fractions';
update public.questions q set published=false from public.lessons l join public.topics t on t.id=l.topic_id
where q.lesson_id=l.id and t.title='[SAMPLE] Fractions';
