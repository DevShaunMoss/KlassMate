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
 and ((l.published and t.published and private.learner_has_level(t.education_level_code) and (l.is_free or public.has_access()))
   or private.can_preview_lesson(l.id));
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
