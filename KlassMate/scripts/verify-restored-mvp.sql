-- Local restored database only. Every fixture and assessment is rolled back.
begin;
set local statement_timeout='120s';
do $local_only$ begin
  if current_database()<>'klassmate_rehearsal' then raise exception 'Run only against the local klassmate_rehearsal database'; end if;
end; $local_only$;
insert into auth.users(id,email,raw_user_meta_data) values
('eeeeeeee-aaaa-4aaa-8aaa-eeeeeeeeeeee','restore-one@example.invalid','{"username":"restore_check_one","education_level_code":"F1"}'),
('eeeeeeee-bbbb-4bbb-8bbb-eeeeeeeeeeee','restore-two@example.invalid','{"username":"restore_check_two","education_level_code":"F1"}');
do $journey$
declare opening record; ids uuid[]; answers text[]; attempt uuid; first_attempt uuid; retry uuid;
  result record; i integer; n integer:=0;
begin
  for opening in
    select src.lesson_id,s.code from public.lesson_sources src join public.lessons l on l.id=src.lesson_id
    join public.topics t on t.id=l.topic_id join public.subjects s on s.id=t.subject_id order by s.code
  loop
    select array_agg(q.id order by q.question_number),array_agg(k.correct_option order by q.question_number)
      into ids,answers from public.questions q join private.question_answer_keys k on k.question_id=q.id
      where q.lesson_id=opening.lesson_id and q.included_in_quiz and q.published;
    if cardinality(ids)<>4 then raise exception 'Opening quiz must contain four questions'; end if;
    perform set_config('request.jwt.claim.sub','eeeeeeee-aaaa-4aaa-8aaa-eeeeeeeeeeee',true);
    set local role authenticated;
    perform public.mark_lesson_started(opening.lesson_id);
    attempt:=public.start_lesson_quiz(opening.lesson_id,'restore-full-'||opening.code,null);
    first_attempt:=coalesce(first_attempt,attempt);
    if exists(select 1 from public.lesson_progress where lesson_id=opening.lesson_id) then raise exception 'Starting completed a lesson'; end if;
    perform public.submit_answer(attempt,ids[1],case when answers[1]='A' then 'B' else 'A' end);
    begin
      perform public.finish_quiz_attempt(attempt);
      raise exception 'Incomplete quiz was accepted';
    exception when others then
      if sqlerrm<>'Answer every question before finishing' then raise; end if;
    end;
    if (select count(*) from public.get_saved_quiz_answers(attempt))<>1 then raise exception 'Saved answer missing'; end if;
    if public.start_lesson_quiz(opening.lesson_id,'restore-resume-'||opening.code,null)<>attempt then raise exception 'Quiz did not resume'; end if;
    for i in 2..4 loop perform public.submit_answer(attempt,ids[i],answers[i]); end loop;
    select * into result from public.finish_quiz_attempt(attempt);
    if result.score<>3 or result.total_questions<>4 then raise exception 'Incorrect full quiz score'; end if;
    perform public.finish_quiz_attempt(attempt);
    if (select count(*) from public.get_quiz_attempt_review(attempt))<>4 then raise exception 'Saved review missing'; end if;
    retry:=public.start_lesson_quiz(opening.lesson_id,'restore-retry-'||opening.code,attempt);
    if (select array_agg(question_id) from public.quiz_attempt_questions where quiz_attempt_id=retry)<>array[ids[1]] then
      raise exception 'Retry assignment differs from missed question'; end if;
    perform public.submit_answer(retry,ids[1],answers[1]);
    select * into result from public.finish_quiz_attempt(retry);
    if result.score<>1 or result.total_questions<>1 then raise exception 'Incorrect retry score'; end if;
    if (select score from public.quiz_attempts where id=attempt)<>3 then raise exception 'Retry overwrote full score'; end if;
    if (select count(*) from public.lesson_progress where lesson_id=opening.lesson_id)<>1 then raise exception 'Completion duplicated'; end if;
    reset role;
    n:=n+1;
  end loop;
  if n<>5 then raise exception 'Five subjects required'; end if;
  perform set_config('request.jwt.claim.sub','eeeeeeee-aaaa-4aaa-8aaa-eeeeeeeeeeee',true);
  set local role authenticated;
  if (select count(*) from public.lesson_progress)<>5 then raise exception 'Progress missing'; end if;
  begin
    perform * from private.question_answer_keys;
    raise exception 'Learner read private answer keys';
  exception when insufficient_privilege then null; end;
  perform set_config('request.jwt.claim.sub','eeeeeeee-bbbb-4bbb-8bbb-eeeeeeeeeeee',true);
  if exists(select 1 from public.quiz_attempts) or exists(select 1 from public.lesson_progress) then raise exception 'Learner records leaked'; end if;
  if exists(select 1 from public.get_quiz_attempt_review(first_attempt)) then raise exception 'Another learner read the review'; end if;
  reset role;
end; $journey$;
rollback;
select 'native_five_subject_quiz_retry_privacy_checks_passed' as result;
