-- Form 1 freemium policy. Existing content, flags and learner evidence are unchanged.
-- The same predicate governs RLS, quiz writes, retries and UI access metadata.
create or replace function private.lesson_is_free(p_lesson_id uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select exists (
  select 1 from public.lessons l join public.topics t on t.id=l.topic_id
  join public.subjects s on s.id=t.subject_id
  where l.id=p_lesson_id and case
   when t.education_level_code='F1' and s.code='MAT' then true
   when t.education_level_code='F1' and s.code in ('PHY','BIO','CHE','CIV') then
    l.published and t.published and not exists (
     select 1 from public.lessons earlier join public.topics et on et.id=earlier.topic_id
     where et.subject_id=t.subject_id and et.education_level_code=t.education_level_code
      and et.published and earlier.published
      and (et.sort_order,et.id,earlier.lesson_number,earlier.id)<(t.sort_order,t.id,l.lesson_number,l.id)
    )
   else l.is_free end
 );
$$;
revoke all on function private.lesson_is_free(uuid) from public,anon,authenticated;
grant execute on function private.lesson_is_free(uuid) to authenticated;

create or replace function private.can_access_lesson(p_lesson_id uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select (select auth.uid()) is not null and (
  exists(select 1 from public.lessons l join public.topics t on t.id=l.topic_id
   where l.id=p_lesson_id and l.published and t.published
    and private.learner_has_level(t.education_level_code)
    and (private.lesson_is_free(l.id) or public.has_access()))
  or private.can_preview_lesson(p_lesson_id)
 );
$$;
revoke all on function private.can_access_lesson(uuid) from public,anon,authenticated;
grant execute on function private.can_access_lesson(uuid) to authenticated;

-- No anonymous access or answer material. Match the visible lesson catalogue.
create or replace function public.get_lesson_access(p_lesson_ids uuid[])
returns table(lesson_id uuid,is_free boolean,can_access boolean)
language sql stable security definer set search_path='' as $$
 select l.id,private.lesson_is_free(l.id),private.can_access_lesson(l.id)
 from public.lessons l join public.topics t on t.id=l.topic_id
 where l.id=any(p_lesson_ids) and (select auth.uid()) is not null
  and ((l.published and t.published and private.learner_has_level(t.education_level_code))
   or private.can_preview_lesson(l.id));
$$;
revoke all on function public.get_lesson_access(uuid[]) from public,anon,authenticated;
grant execute on function public.get_lesson_access(uuid[]) to authenticated;

drop policy accessible_content_read on public.lesson_content;
create policy accessible_content_read on public.lesson_content for select to authenticated
 using(private.can_access_lesson(lesson_id));
drop policy accessible_questions_read on public.questions;
create policy accessible_questions_read on public.questions for select to authenticated
 using((published and private.can_access_lesson(lesson_id)) or private.can_preview_question(id));

create or replace function public.mark_lesson_started(p_lesson_id uuid) returns void
language plpgsql security definer set search_path='' as $$
declare learner_id uuid := (select auth.uid());
begin
 if learner_id is null then raise exception 'Authentication required'; end if;
 insert into public.lesson_activity(user_id,lesson_id,topic_id,education_level_code,subject_id,last_activity_at)
 select learner_id,l.id,t.id,t.education_level_code,t.subject_id,now()
 from public.lessons l join public.topics t on t.id=l.topic_id
 where l.id=p_lesson_id and private.can_access_lesson(l.id)
 on conflict(user_id,lesson_id) do update set last_activity_at=excluded.last_activity_at;
 if not found then raise exception 'Lesson unavailable'; end if;
end; $$;
revoke all on function public.mark_lesson_started(uuid) from public,anon;
grant execute on function public.mark_lesson_started(uuid) to authenticated;
-- Precise retry scope for native practice; no existing rows are changed.
create or replace function public.start_lesson_quiz(
 p_lesson_id uuid,p_client_request_key text,p_retry_of uuid,p_question_ids uuid[]
) returns uuid language plpgsql security definer set search_path='' as $$
declare
 v_user uuid := (select auth.uid()); v_lesson record;
 v_prior public.quiz_attempts%rowtype; v_parent public.quiz_attempts%rowtype;
 v_existing public.quiz_attempts%rowtype; v_ids uuid[]; v_requested uuid[];
 v_seen uuid[] := '{}'::uuid[]; v_attempt uuid;
begin
 if v_user is null then raise exception 'Authentication required'; end if;
 if p_client_request_key is null or length(p_client_request_key) not between 8 and 100 then raise exception 'Invalid request'; end if;
 perform pg_advisory_xact_lock(hashtextextended(v_user::text,0));
 select l.id,l.topic_id,t.education_level_code,t.subject_id into v_lesson
 from public.lessons l join public.topics t on t.id=l.topic_id where l.id=p_lesson_id
 and private.can_access_lesson(l.id);
 if not found then raise exception 'Lesson unavailable'; end if;
 if p_question_ids is not null then
  if p_retry_of is null or cardinality(p_question_ids)=0 or array_position(p_question_ids,null) is not null
     or cardinality(p_question_ids)<>(select count(distinct q) from unnest(p_question_ids) q)
  then raise exception 'A nonempty, unique missed-question subset requires a completed retry source'; end if;
 end if;
 if p_retry_of is not null then
  select * into v_prior from public.quiz_attempts where id=p_retry_of and user_id=v_user and lesson_id=p_lesson_id and status='completed';
  if not found then raise exception 'Completed lesson result required for retry'; end if;
  -- Verify every ancestor belongs to this learner and lesson and ends at a full quiz.
  v_parent := v_prior;
  loop
   if v_parent.id=any(v_seen) then raise exception 'Invalid retry lineage'; end if;
   v_seen := array_append(v_seen,v_parent.id);
   if not v_parent.is_retry then
    if v_parent.retry_of_attempt_id is not null then raise exception 'Invalid retry lineage'; end if;
    exit;
   end if;
   select * into v_parent from public.quiz_attempts where id=v_parent.retry_of_attempt_id
    and user_id=v_user and lesson_id=p_lesson_id and status='completed';
   if not found then raise exception 'Invalid retry lineage'; end if;
  end loop;
  select array_agg(a.question_id order by aq.sort_order) into v_ids
   from public.quiz_answers a join public.quiz_attempt_questions aq using(quiz_attempt_id,question_id)
   join public.questions q on q.id=a.question_id and q.lesson_id=p_lesson_id
   where a.quiz_attempt_id=p_retry_of and not a.is_correct;
  if p_question_ids is not null then
   if not p_question_ids <@ coalesce(v_ids,'{}'::uuid[]) then raise exception 'Retry subset must contain only missed questions from this result'; end if;
   select array_agg(q order by n) into v_ids from unnest(v_ids) with ordinality ids(q,n) where q=any(p_question_ids);
  end if;
 else
  select array_agg(q.id order by q.question_number) into v_ids from public.questions q
   where q.lesson_id=p_lesson_id and q.included_in_quiz and (q.published or private.can_preview_question(q.id));
 end if;
 if coalesce(cardinality(v_ids),0)=0 then raise exception 'No questions available'; end if;
 select * into v_existing from public.quiz_attempts where user_id=v_user and client_request_key=p_client_request_key;
 if found then
  select array_agg(question_id order by sort_order) into v_requested from public.quiz_attempt_questions where quiz_attempt_id=v_existing.id;
  if v_existing.lesson_id<>p_lesson_id or v_existing.retry_of_attempt_id is distinct from p_retry_of
    or (p_retry_of is not null and v_requested is distinct from v_ids)
   then raise exception 'Request key already used for a different quiz scope'; end if;
  return v_existing.id;
 end if;
 select a.* into v_existing from public.quiz_attempts a where a.user_id=v_user and a.lesson_id=p_lesson_id and a.status='in_progress'
  and a.retry_of_attempt_id is not distinct from p_retry_of and a.is_retry=(p_retry_of is not null)
  and (p_retry_of is null or (select array_agg(q.question_id order by q.sort_order) from public.quiz_attempt_questions q where q.quiz_attempt_id=a.id)=v_ids)
  order by a.created_at desc limit 1;
 if found then return v_existing.id; end if;
 insert into public.quiz_attempts(user_id,lesson_id,topic_id,education_level_code,subject_id,is_retry,retry_of_attempt_id,client_request_key,total_questions)
 values(v_user,p_lesson_id,v_lesson.topic_id,v_lesson.education_level_code,v_lesson.subject_id,p_retry_of is not null,p_retry_of,p_client_request_key,cardinality(v_ids)) returning id into v_attempt;
 insert into public.quiz_attempt_questions(quiz_attempt_id,question_id,lesson_id,sort_order)
 select v_attempt,q.id,p_lesson_id,ids.n::integer from unnest(v_ids) with ordinality ids(id,n)
 join public.questions q on q.id=ids.id and q.lesson_id=p_lesson_id;
 perform public.mark_lesson_started(p_lesson_id);
 return v_attempt;
end; $$;
revoke all on function public.start_lesson_quiz(uuid,text,uuid,uuid[]) from public,anon;
grant execute on function public.start_lesson_quiz(uuid,text,uuid,uuid[]) to authenticated;

-- Preserve the original signature for installed clients and the legacy wrapper.
create or replace function public.start_lesson_quiz(p_lesson_id uuid,p_client_request_key text,p_retry_of uuid default null)
returns uuid language sql security definer set search_path='' as $$
 select public.start_lesson_quiz(p_lesson_id,p_client_request_key,p_retry_of,null::uuid[]);
$$;
revoke all on function public.start_lesson_quiz(uuid,text,uuid) from public,anon;
grant execute on function public.start_lesson_quiz(uuid,text,uuid) to authenticated;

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
      (q.published and private.can_access_lesson(l.id))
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


revoke all on function public.submit_answer(uuid,uuid,text) from public,anon;
grant execute on function public.submit_answer(uuid,uuid,text) to authenticated;
