-- Run only in the disposable full native restore; every fixture is rolled back.
begin;
set local statement_timeout='120s';
do $guard$ begin
 if current_database()<>'klassmate_rehearsal' then raise exception 'Local rehearsal database required'; end if;
 if to_regprocedure('public.get_lesson_access(uuid[])') is null then raise exception 'Final access migration required'; end if;
end; $guard$;
insert into auth.users(id,email,raw_user_meta_data) values
 ('eeeeeeee-cccc-4ccc-8ccc-eeeeeeeeeeee','final-native-one@example.invalid','{"username":"final_native_one","education_level_code":"F1"}');
insert into public.subscriptions(user_id,status) values ('eeeeeeee-cccc-4ccc-8ccc-eeeeeeeeeeee','inactive');
do $final_checks$
declare
 learner uuid:='eeeeeeee-cccc-4ccc-8ccc-eeeeeeeeeeee';
 s record; t uuid; l uuid; q uuid; math_lesson uuid; premium_lesson uuid;
 ids uuid[]:='{}'; full_id uuid; one_id uuid; both_id uuid; result record;
 before_answers jsonb; after_answers jsonb; i integer;
begin
 for s in select id,code from public.subjects where code in ('MAT','PHY','BIO','CHE','CIV') loop
  t:=gen_random_uuid();l:=gen_random_uuid();q:=gen_random_uuid();
  insert into public.topics(id,education_level_code,subject_id,title,sort_order,published)
   values(t,'F1',s.id,'Native policy fixture '||t,9000,true);
  insert into public.lessons(id,topic_id,title,lesson_number,is_free,published)
   values(l,t,'Native policy fixture',1,true,true);
  insert into public.lesson_content(lesson_id,notes_md,summary_md) values(l,'Native fixture notes','Summary');
  if s.code='MAT' then
   math_lesson:=l;
   update public.lessons set is_free=false where id=l;
   for i in 1..4 loop
    q:=gen_random_uuid();ids:=array_append(ids,q);
    insert into public.questions(id,lesson_id,question_number,prompt_md,option_a,option_b,option_c,option_d,learning_objective,published,included_in_quiz)
     values(q,l,i,'Native fixture '||i,'One','Two','Three','Four','Native fixture',true,true);
    insert into private.question_answer_keys(question_id,correct_option,worked_solution_md) values(q,'A','Native fixture explanation');
   end loop;
  else
   if s.code='PHY' then premium_lesson:=l; end if;
  end if;
  perform set_config('request.jwt.claim.sub',learner::text,true);
  set local role authenticated;
  if (select can_access from public.get_lesson_access(array[l]))<>(s.code='MAT') then raise exception 'Incorrect future access for %',s.code; end if;
  if (select is_free from public.get_lesson_access(array[l]))<>(s.code='MAT') then raise exception 'Incorrect free metadata for %',s.code; end if;
  if (select count(*) from public.lesson_content where lesson_id=l)<>(case when s.code='MAT' then 1 else 0 end) then raise exception 'Content RLS failed'; end if;
  if s.code<>'MAT' then
   begin
    perform public.start_lesson_quiz(l,'native-denied-'||s.code,null);
    raise exception 'Premium lesson incorrectly started';
   exception when others then if sqlerrm<>'Lesson unavailable' then raise; end if; end;
  end if;
  reset role;
 end loop;
 update public.subscriptions set status='expired',active_until=now()-interval '1 day' where user_id=learner;
 perform set_config('request.jwt.claim.sub',learner::text,true);
 set local role authenticated;
 full_id:=public.start_lesson_quiz(math_lesson,'native-math-full',null);
 for i in 1..4 loop
  perform public.submit_answer(full_id,ids[i],case when i%2=0 then 'B' else 'A' end);
 end loop;
 select * into result from public.finish_quiz_attempt(full_id);
 if result.score<>2 or result.total_questions<>4 then raise exception 'Expected full 2/4'; end if;
 select jsonb_agg(to_jsonb(r) order by r.question_number) into before_answers from public.get_quiz_attempt_review(full_id) r;
 one_id:=public.start_lesson_quiz(math_lesson,'native-single-math',full_id,array[ids[2]]);
 if (select total_questions from public.quiz_attempts where id=one_id)<>1 then raise exception 'Subset scope incorrect'; end if;
 perform public.submit_answer(one_id,ids[2],'A');
 perform public.finish_quiz_attempt(one_id);
 both_id:=public.start_lesson_quiz(math_lesson,'native-both-math',full_id);
 if both_id=one_id then raise exception 'Retry scope collision'; end if;
 perform public.submit_answer(both_id,ids[2],'A');perform public.submit_answer(both_id,ids[4],'A');
 select * into result from public.finish_quiz_attempt(both_id);
 if result.score<>2 or result.total_questions<>2 then raise exception 'Expected retry 2/2'; end if;
 select jsonb_agg(to_jsonb(r) order by r.question_number) into after_answers from public.get_quiz_attempt_review(full_id) r;
 if before_answers is distinct from after_answers then raise exception 'Original history changed'; end if;
 if (select score from public.quiz_attempts where id=full_id)<>2 then raise exception 'Original score changed'; end if;
 if (select count(*) from public.lesson_progress where lesson_id=math_lesson)<>1 then raise exception 'Completion duplicated'; end if;
 reset role;
 update public.subscriptions set status='active',active_until=now()+interval '1 day' where user_id=learner;
 set local role authenticated;
 if not (select can_access from public.get_lesson_access(array[premium_lesson])) then raise exception 'Active subscriber denied'; end if;
 reset role;
end; $final_checks$;
rollback;
select 'native_final_math_subscription_subset_history_checks_passed' as result;

