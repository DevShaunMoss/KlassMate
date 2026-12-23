-- Additive upgrade: original 20261112 migration remains unchanged.
-- Fresh baseline schema for the KlassMate pilot (new database; no DROP statements).
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to anon, authenticated;
grant usage on schema private to service_role;

create table if not exists public.education_levels (
  code text primary key check (code in ('G4','G5','G6','F1','F2','F3','F4')),
  name text not null unique,
  sort_order smallint not null unique check (sort_order > 0)
);
create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  title text not null unique,
  created_at timestamptz not null default now()
);

-- Forward upgrade from the original learner schema; IDs and all history survive.
insert into public.education_levels(code,name,sort_order) values
('G4','Grade 4',1),('G5','Grade 5',2),('G6','Grade 6',3),('F1','Form 1',4),('F2','Form 2',5),('F3','Form 3',6),('F4','Form 4',7)
on conflict(code) do nothing;
insert into public.subjects(id,code,title) values
('11111111-1111-4111-8111-111111111110','MAT','Mathematics') on conflict(code) do nothing;
alter table public.topics add column if not exists education_level_code text references public.education_levels(code),
  add column if not exists subject_id uuid references public.subjects(id), add column if not exists created_at timestamptz not null default now();
update public.topics set education_level_code='F1' where education_level_code is null;
update public.topics set subject_id=(select id from public.subjects where code='MAT') where subject_id is null;
alter table public.topics alter column education_level_code set not null, alter column subject_id set not null;
create unique index if not exists topics_level_subject_title_upgrade on public.topics(education_level_code,subject_id,title);
create unique index if not exists topics_scope_upgrade on public.topics(id,education_level_code,subject_id);
alter table public.lessons add column if not exists created_at timestamptz not null default now();
create unique index if not exists lessons_scope_upgrade on public.lessons(id,topic_id);
alter table public.lesson_content add column if not exists updated_at timestamptz not null default now();
alter table public.questions add column if not exists created_at timestamptz not null default now();
-- Older questions defaulted to number 1. Reorder only lessons with duplicate numbers.
with duplicates as (select lesson_id from public.questions group by lesson_id having count(*)<>count(distinct question_number)),
numbered as (select q.id,row_number() over(partition by q.lesson_id order by q.question_number,q.id)::integer n
from public.questions q join duplicates d on d.lesson_id=q.lesson_id)
update public.questions q set question_number=n.n from numbered n where q.id=n.id;
create unique index if not exists questions_order_upgrade on public.questions(lesson_id,question_number);
create unique index if not exists questions_scope_upgrade on public.questions(id,lesson_id);
alter table public.lesson_activity add column if not exists topic_id uuid, add column if not exists education_level_code text,
  add column if not exists subject_id uuid;
alter table public.lesson_progress add column if not exists topic_id uuid, add column if not exists education_level_code text,
  add column if not exists subject_id uuid;
update public.lesson_activity p set topic_id=t.id,education_level_code=t.education_level_code,subject_id=t.subject_id
from public.lessons l join public.topics t on t.id=l.topic_id where l.id=p.lesson_id and p.topic_id is null;
update public.lesson_progress p set topic_id=t.id,education_level_code=t.education_level_code,subject_id=t.subject_id
from public.lessons l join public.topics t on t.id=l.topic_id where l.id=p.lesson_id and p.topic_id is null;
alter table public.lesson_activity alter column topic_id set not null, alter column education_level_code set not null, alter column subject_id set not null;
alter table public.lesson_progress alter column topic_id set not null, alter column education_level_code set not null, alter column subject_id set not null;
create table if not exists public.topics (
  id uuid primary key default gen_random_uuid(),
  education_level_code text not null references public.education_levels(code),
  subject_id uuid not null references public.subjects(id),
  title text not null, description text, sort_order integer not null default 1 check (sort_order > 0),
  published boolean not null default false, created_at timestamptz not null default now(),
  unique (education_level_code, subject_id, title),
  unique (id, education_level_code, subject_id)
);
create index if not exists topics_published_level_subject_idx on public.topics (education_level_code, subject_id, sort_order) where published;
create table if not exists public.lessons (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid not null references public.topics(id), title text not null,
  lesson_number integer not null check (lesson_number > 0),
  is_free boolean not null default false, published boolean not null default false,
  created_at timestamptz not null default now(),
  unique (topic_id, lesson_number), unique (id, topic_id)
);
create index if not exists lessons_published_topic_idx on public.lessons (topic_id, lesson_number) where published;
create table if not exists public.lesson_content (
  lesson_id uuid primary key references public.lessons(id) on delete cascade,
  notes_md text not null, summary_md text not null, updated_at timestamptz not null default now()
);
create table if not exists public.questions (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.lessons(id), question_number integer not null check (question_number > 0),
  prompt_md text not null, option_a text not null, option_b text not null, option_c text not null, option_d text not null,
  published boolean not null default false, created_at timestamptz not null default now(),
  unique (lesson_id, question_number), unique (id, lesson_id)
);
create index if not exists questions_published_lesson_idx on public.questions (lesson_id, question_number) where published;
create table if not exists private.question_answer_keys (
  question_id uuid primary key references public.questions(id) on delete cascade,
  correct_option text not null check (correct_option in ('A','B','C','D')),
  worked_solution_md text not null
);
alter table private.question_answer_keys enable row level security;
revoke all on private.question_answer_keys from public, anon, authenticated;
grant select, insert, update, delete on private.question_answer_keys to service_role;

create table if not exists public.learner_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique check (username = lower(username) and username ~ '^[a-z][a-z0-9_]{2,23}$'),
  education_level_code text not null references public.education_levels(code),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.subscriptions (
  user_id uuid primary key references auth.users(id) on delete cascade,
  status text not null default 'inactive' check (status in ('inactive','pending','active','cancelled','expired')),
  plan_name text, active_until timestamptz, updated_at timestamptz not null default now()
);
create table if not exists public.lesson_activity (
  user_id uuid not null references auth.users(id) on delete cascade, lesson_id uuid not null, topic_id uuid not null,
  education_level_code text not null references public.education_levels(code), subject_id uuid not null references public.subjects(id),
  last_activity_at timestamptz not null default now(), primary key (user_id, lesson_id),
  foreign key (lesson_id, topic_id) references public.lessons(id, topic_id),
  foreign key (topic_id, education_level_code, subject_id) references public.topics(id, education_level_code, subject_id)
);
create index if not exists lesson_activity_user_recent_idx on public.lesson_activity (user_id, last_activity_at desc);
create table if not exists public.lesson_progress (
  user_id uuid not null references auth.users(id) on delete cascade, lesson_id uuid not null, topic_id uuid not null,
  education_level_code text not null references public.education_levels(code), subject_id uuid not null references public.subjects(id),
  completed_at timestamptz not null default now(), primary key (user_id, lesson_id),
  foreign key (lesson_id, topic_id) references public.lessons(id, topic_id),
  foreign key (topic_id, education_level_code, subject_id) references public.topics(id, education_level_code, subject_id)
);
create index if not exists lesson_progress_user_level_idx on public.lesson_progress (user_id, education_level_code, completed_at desc);
create table if not exists public.quiz_attempts (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  lesson_id uuid not null, topic_id uuid not null, education_level_code text not null references public.education_levels(code),
  subject_id uuid not null references public.subjects(id),
  status text not null default 'in_progress' check (status in ('in_progress','completed')),
  is_retry boolean not null default false, client_request_key text not null check (length(client_request_key) between 8 and 100),
  score integer, total_questions integer not null check (total_questions > 0),
  created_at timestamptz not null default now(), completed_at timestamptz,
  unique (user_id, client_request_key), unique (id, lesson_id),
  foreign key (lesson_id, topic_id) references public.lessons(id, topic_id),
  foreign key (topic_id, education_level_code, subject_id) references public.topics(id, education_level_code, subject_id),
  check ((status = 'in_progress' and completed_at is null and score is null) or (status = 'completed' and completed_at is not null and score is not null and score between 0 and total_questions))
);
create index if not exists quiz_attempts_user_history_idx on public.quiz_attempts (user_id, created_at desc) where status = 'completed';
create index if not exists quiz_attempts_user_topic_idx on public.quiz_attempts (user_id, topic_id, created_at desc);
create table if not exists public.quiz_attempt_questions (
  quiz_attempt_id uuid not null, question_id uuid not null, lesson_id uuid not null, sort_order integer not null check (sort_order > 0),
  primary key (quiz_attempt_id, question_id), unique (quiz_attempt_id, question_id, lesson_id),
  foreign key (quiz_attempt_id, lesson_id) references public.quiz_attempts(id, lesson_id) on delete cascade,
  foreign key (question_id, lesson_id) references public.questions(id, lesson_id)
);
create table if not exists public.quiz_answers (
  quiz_attempt_id uuid not null, question_id uuid not null, lesson_id uuid not null,
  selected_option text not null check (selected_option in ('A','B','C','D')), is_correct boolean not null,
  answered_at timestamptz not null default now(), primary key (quiz_attempt_id, question_id),
  foreign key (quiz_attempt_id, question_id, lesson_id) references public.quiz_attempt_questions(quiz_attempt_id, question_id, lesson_id) on delete cascade
);
create index if not exists quiz_answers_question_idx on public.quiz_answers (question_id, answered_at desc);

create table if not exists private.username_login_buckets (
  bucket_key text not null, bucket_start timestamptz not null, attempt_count integer not null check (attempt_count > 0),
  primary key (bucket_key, bucket_start)
);
create index if not exists username_login_buckets_expiry_idx on private.username_login_buckets (bucket_start);
alter table private.username_login_buckets enable row level security;
revoke all on private.username_login_buckets from public, anon, authenticated;
grant select, insert, update, delete on private.username_login_buckets to service_role;


-- Copy answer keys before removing their public-table columns. Never discard answers.
do $$ begin
if exists (select 1 from information_schema.columns where table_schema='public' and table_name='questions' and column_name='correct_option') then
  insert into private.question_answer_keys(question_id,correct_option,worked_solution_md)
  select id,correct_option,worked_solution_md from public.questions on conflict(question_id) do nothing;
  alter table public.questions drop column correct_option, drop column worked_solution_md;
end if;
end $$;
-- Existing accounts without profiles receive a stable private display name; Auth credentials stay unchanged.
insert into public.learner_profiles(user_id,username,education_level_code)
select u.id,'learner_'||substr(replace(u.id::text,'-',''),1,16),'F1' from auth.users u
where not exists(select 1 from public.learner_profiles p where p.user_id=u.id);
-- Remove legacy direct-write grants/policies; new assessment RPCs own all writes.
do $$ declare p record; begin
for p in select schemaname,tablename,policyname from pg_policies
where schemaname='public' and tablename in ('topics','lessons','lesson_content','questions','lesson_progress','lesson_activity','subscriptions')
loop execute format('drop policy %I on %I.%I',p.policyname,p.schemaname,p.tablename); end loop;
end $$;
revoke all on public.topics,public.lessons,public.lesson_content,public.questions,public.lesson_progress,public.lesson_activity,public.subscriptions from anon,authenticated;
create or replace function public.submit_answer(p_question_id uuid,p_selected_option text)
returns table(is_correct boolean,correct_option text,worked_solution_md text)
language plpgsql security definer set search_path='' as $$
begin raise exception 'Update KlassMate to use lesson quizzes'; end; $$;
revoke all on function public.submit_answer(uuid,text) from public,anon,authenticated;
create or replace function public.has_access() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.subscriptions s where s.user_id = (select auth.uid())
    and s.status = 'active' and (s.active_until is null or s.active_until > now()));
$$;
revoke all on function public.has_access() from public, anon;
grant execute on function public.has_access() to authenticated;

-- RLS uses these narrowly-scoped helpers to avoid exposing other grades/forms.
-- The security-definer owner can read profile/topic rows without recursive RLS checks.
create or replace function private.learner_has_level(p_level_code text) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.learner_profiles p
    where p.user_id = (select auth.uid()) and p.education_level_code = p_level_code
  );
$$;
revoke all on function private.learner_has_level(text) from public, anon, authenticated;
grant execute on function private.learner_has_level(text) to authenticated;

-- Registration may list only level names that currently have published content;
-- this helper does not expose topic names or IDs to anonymous callers.
create or replace function private.level_has_published_content(p_level_code text) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.topics t where t.education_level_code = p_level_code and t.published);
$$;
revoke all on function private.level_has_published_content(text) from public;
grant execute on function private.level_has_published_content(text) to anon, authenticated;

create or replace function private.handle_new_learner() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare requested_username text := lower(trim(coalesce(new.raw_user_meta_data ->> 'username', '')));
        requested_level text := coalesce(new.raw_user_meta_data ->> 'education_level_code', '');
begin
  if requested_username !~ '^[a-z][a-z0-9_]{2,23}$' then raise exception 'A valid learner username is required'; end if;
  if not exists (select 1 from public.education_levels el join public.topics t on t.education_level_code = el.code and t.published where el.code = requested_level) then
    raise exception 'Selected grade or form does not have published content';
  end if;
  insert into public.learner_profiles(user_id, username, education_level_code) values (new.id, requested_username, requested_level);
  return new;
end;
$$;
revoke all on function private.handle_new_learner() from public, anon, authenticated;
drop trigger if exists on_auth_user_created_learner on auth.users;
create trigger on_auth_user_created_learner after insert on auth.users for each row execute function private.handle_new_learner();

create or replace function private.touch_updated_at() returns trigger
language plpgsql set search_path = ''
as $$ begin new.updated_at := now(); return new; end; $$;
revoke all on function private.touch_updated_at() from public, anon, authenticated;
drop trigger if exists learner_profiles_touch_updated_at on public.learner_profiles;
create trigger learner_profiles_touch_updated_at before update on public.learner_profiles for each row execute function private.touch_updated_at();
drop trigger if exists subscriptions_touch_updated_at on public.subscriptions;
create trigger subscriptions_touch_updated_at before update on public.subscriptions for each row execute function private.touch_updated_at();
drop trigger if exists lesson_content_touch_updated_at on public.lesson_content;
create trigger lesson_content_touch_updated_at before update on public.lesson_content for each row execute function private.touch_updated_at();

-- Service-role-only username lookup. The Edge Function converts this phone into a normal password sign-in.
create or replace function public.lookup_learner_phone(p_username text) returns table(phone text)
language sql stable security definer set search_path = ''
as $$
  select u.phone from public.learner_profiles p join auth.users u on u.id = p.user_id
  where p.username = lower(trim(p_username)) and u.phone is not null limit 1;
$$;
revoke all on function public.lookup_learner_phone(text) from public, anon, authenticated;
grant execute on function public.lookup_learner_phone(text) to service_role;

-- Atomic database-backed throttling; the Edge Function stores HMACs, never usernames or IP addresses.
create or replace function public.consume_username_login_attempt(p_username_key text, p_ip_key text) returns boolean
language plpgsql security definer set search_path = ''
as $$
declare current_bucket timestamptz := date_trunc('minute', now()); username_count integer; ip_count integer;
begin
  insert into private.username_login_buckets values ('u:' || p_username_key, current_bucket, 1)
    on conflict (bucket_key, bucket_start) do update set attempt_count = private.username_login_buckets.attempt_count + 1 returning attempt_count into username_count;
  insert into private.username_login_buckets values ('i:' || p_ip_key, current_bucket, 1)
    on conflict (bucket_key, bucket_start) do update set attempt_count = private.username_login_buckets.attempt_count + 1 returning attempt_count into ip_count;
  delete from private.username_login_buckets where bucket_start < now() - interval '2 hours';
  return username_count <= 10 and ip_count <= 60;
end;
$$;
revoke all on function public.consume_username_login_attempt(text, text) from public, anon, authenticated;
grant execute on function public.consume_username_login_attempt(text, text) to service_role;

create or replace function public.mark_lesson_started(p_lesson_id uuid) returns void
language plpgsql security definer set search_path = ''
as $$
declare learner_id uuid := (select auth.uid());
begin
  if learner_id is null then raise exception 'Authentication required'; end if;
  insert into public.lesson_activity(user_id, lesson_id, topic_id, education_level_code, subject_id, last_activity_at)
  select learner_id, l.id, t.id, t.education_level_code, t.subject_id, now()
  from public.lessons l join public.topics t on t.id = l.topic_id
  where l.id = p_lesson_id and l.published and t.published
    and private.learner_has_level(t.education_level_code) and (l.is_free or public.has_access())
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
    from public.lessons l join public.topics t on t.id=l.topic_id where l.id=p_lesson_id and l.published and t.published;
  if not found or not private.learner_has_level(lesson_record.education_level_code)
    or (not lesson_record.is_free and not public.has_access()) then raise exception 'Lesson unavailable'; end if;
  if p_question_ids is null then
    select array_agg(q.id order by q.question_number) into p_question_ids from public.questions q where q.lesson_id=p_lesson_id and q.published;
  end if;
  requested_count := coalesce(cardinality(p_question_ids), 0);
  if requested_count = 0 or (select count(distinct id) from unnest(p_question_ids) as requested_id(id)) <> requested_count then raise exception 'Invalid quiz questions'; end if;
  if exists (select 1 from unnest(p_question_ids) requested(id)
    left join public.questions q on q.id=requested.id and q.lesson_id=p_lesson_id and q.published where q.id is null) then raise exception 'Quiz questions unavailable'; end if;
  retry_attempt := false;
  if subset_was_requested then
    retry_attempt := exists (
      select 1 from public.quiz_attempts prior
      where prior.user_id=learner_id and prior.lesson_id=p_lesson_id and prior.status='completed'
        and (select count(distinct qa.question_id) from public.quiz_answers qa
          where qa.quiz_attempt_id=prior.id and not qa.is_correct and qa.question_id = any(p_question_ids)) = requested_count
    );
    if not retry_attempt then raise exception 'Retry questions must have been missed in a completed quiz'; end if;
  end if;
  if subset_was_requested and not retry_attempt and requested_count <> (select count(*) from public.questions q where q.lesson_id=p_lesson_id and q.published) then
    raise exception 'Complete the lesson quiz before retrying selected questions';
  end if;
  insert into public.quiz_attempts(user_id, lesson_id, topic_id, education_level_code, subject_id, is_retry, client_request_key, total_questions)
  values (learner_id, lesson_record.id, lesson_record.topic_id, lesson_record.education_level_code, lesson_record.subject_id, retry_attempt, p_client_request_key, requested_count)
  on conflict (user_id, client_request_key) do nothing returning id into attempt_id;
  if attempt_id is null then
    select a.id into attempt_id from public.quiz_attempts a where a.user_id=learner_id and a.client_request_key=p_client_request_key;
    if not exists (
      select 1 from public.quiz_attempts a where a.id=attempt_id and a.lesson_id=p_lesson_id and a.total_questions=requested_count
      and (select array_agg(aq.question_id order by aq.question_id) from public.quiz_attempt_questions aq where aq.quiz_attempt_id=a.id)
        = (select array_agg(chosen.id order by chosen.id) from unnest(p_question_ids) as chosen(id))
    ) then raise exception 'Request key already used'; end if;
    return attempt_id;
  end if;
  insert into public.quiz_attempt_questions(quiz_attempt_id, question_id, lesson_id, sort_order)
  select attempt_id, q.id, p_lesson_id, row_number() over (order by q.question_number)::integer
  from public.questions q join unnest(p_question_ids) requested(id) on requested.id=q.id
  where q.lesson_id=p_lesson_id and q.published;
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
  if p_selected_option is null or p_selected_option not in ('A','B','C','D') then raise exception 'Invalid answer'; end if;
  select k.correct_option, k.worked_solution_md into key_record
  from public.quiz_attempts a join public.quiz_attempt_questions aq on aq.quiz_attempt_id=a.id and aq.question_id=p_question_id
  join public.questions q on q.id=aq.question_id and q.published
  join public.lessons l on l.id=q.lesson_id and l.published join public.topics t on t.id=l.topic_id and t.published
  join private.question_answer_keys k on k.question_id=q.id
  where a.id=p_quiz_attempt_id and a.user_id=learner_id and a.status='in_progress'
    and private.learner_has_level(t.education_level_code) and (l.is_free or public.has_access());
  if not found then raise exception 'Question is not part of this active quiz'; end if;
  insert into public.quiz_answers(quiz_attempt_id, question_id, lesson_id, selected_option, is_correct)
  select p_quiz_attempt_id, p_question_id, aq.lesson_id, p_selected_option, p_selected_option=key_record.correct_option
  from public.quiz_attempt_questions aq where aq.quiz_attempt_id=p_quiz_attempt_id and aq.question_id=p_question_id
  on conflict (quiz_attempt_id, question_id) do nothing;
  select qa.selected_option=key_record.correct_option as is_correct into saved_record from public.quiz_answers qa
  where qa.quiz_attempt_id=p_quiz_attempt_id and qa.question_id=p_question_id;
  return query select saved_record.is_correct, key_record.correct_option, key_record.worked_solution_md;
end;
$$;

create or replace function public.finish_quiz_attempt(p_quiz_attempt_id uuid) returns table(score integer, total_questions integer, lesson_id uuid)
language plpgsql security definer set search_path = ''
as $$
declare learner_id uuid := (select auth.uid()); attempt_record public.quiz_attempts%rowtype; answered_count integer; correct_count integer;
begin
  if learner_id is null then raise exception 'Authentication required'; end if;
  select * into attempt_record from public.quiz_attempts a where a.id=p_quiz_attempt_id and a.user_id=learner_id for update;
  if not found then raise exception 'Quiz not found'; end if;
  if attempt_record.status='completed' then return query select attempt_record.score, attempt_record.total_questions, attempt_record.lesson_id; return; end if;
  if not private.learner_has_level(attempt_record.education_level_code) then raise exception 'Quiz unavailable'; end if;
  select count(qa.question_id), count(qa.question_id) filter (where qa.is_correct) into answered_count, correct_count
    from public.quiz_attempt_questions aq left join public.quiz_answers qa using (quiz_attempt_id, question_id)
    where aq.quiz_attempt_id=p_quiz_attempt_id;
  if answered_count <> attempt_record.total_questions then raise exception 'Answer every question before finishing'; end if;
  update public.quiz_attempts set status='completed', score=correct_count, completed_at=now()
    where id=p_quiz_attempt_id returning * into attempt_record;
  if not attempt_record.is_retry then
    insert into public.lesson_progress(user_id, lesson_id, topic_id, education_level_code, subject_id)
    values (learner_id, attempt_record.lesson_id, attempt_record.topic_id, attempt_record.education_level_code, attempt_record.subject_id)
    on conflict (user_id, lesson_id) do nothing;
  end if;
  return query select attempt_record.score, attempt_record.total_questions, attempt_record.lesson_id;
end;
$$;

create or replace function public.get_quiz_attempt_review(p_quiz_attempt_id uuid)
returns table(question_id uuid, question_number integer, prompt_md text, option_a text, option_b text, option_c text, option_d text, selected_option text, is_correct boolean, correct_option text, worked_solution_md text)
language sql stable security definer set search_path = ''
as $$
  select q.id, q.question_number, q.prompt_md, q.option_a, q.option_b, q.option_c, q.option_d,
    qa.selected_option, qa.is_correct, k.correct_option, k.worked_solution_md
  from public.quiz_attempts a join public.quiz_attempt_questions aq on aq.quiz_attempt_id=a.id
  join public.questions q on q.id=aq.question_id
  join public.quiz_answers qa on qa.quiz_attempt_id=a.id and qa.question_id=q.id
  join private.question_answer_keys k on k.question_id=q.id
  where a.id=p_quiz_attempt_id and a.user_id=(select auth.uid()) and a.status='completed'
    and private.learner_has_level(a.education_level_code)
  order by aq.sort_order;
$$;

create or replace view public.topic_progress with (security_invoker = true) as
select t.id as topic_id, count(lp.lesson_id)::integer as completed_lessons, count(l.id)::integer as total_lessons,
  case when count(l.id)=0 then 0 else round(100.0*count(lp.lesson_id)/count(l.id))::integer end as percent_complete
from public.topics t left join public.lessons l on l.topic_id=t.id and l.published
left join public.lesson_progress lp on lp.lesson_id=l.id and lp.user_id=(select auth.uid())
  and lp.education_level_code=t.education_level_code and lp.subject_id=t.subject_id
where t.published group by t.id;

alter table public.education_levels enable row level security;
alter table public.subjects enable row level security;
alter table public.topics enable row level security;
alter table public.lessons enable row level security;
alter table public.lesson_content enable row level security;
alter table public.questions enable row level security;
alter table public.learner_profiles enable row level security;
alter table public.subscriptions enable row level security;
alter table public.lesson_activity enable row level security;
alter table public.lesson_progress enable row level security;
alter table public.quiz_attempts enable row level security;
alter table public.quiz_attempt_questions enable row level security;
alter table public.quiz_answers enable row level security;
drop policy if exists published_levels_read on public.education_levels;
create policy published_levels_read on public.education_levels for select to anon, authenticated using (
  private.level_has_published_content(education_levels.code));
drop policy if exists published_subjects_read on public.subjects;
create policy published_subjects_read on public.subjects for select to authenticated using (
  exists (select 1 from public.topics t where t.subject_id=subjects.id and t.published
    and private.learner_has_level(t.education_level_code)));
drop policy if exists published_topics_read on public.topics;
create policy published_topics_read on public.topics for select to authenticated using (
  published and private.learner_has_level(education_level_code));
drop policy if exists published_lessons_read on public.lessons;
create policy published_lessons_read on public.lessons for select to authenticated using (published and exists (
  select 1 from public.topics t where t.id=lessons.topic_id and t.published
    and private.learner_has_level(t.education_level_code)));
drop policy if exists accessible_content_read on public.lesson_content;
create policy accessible_content_read on public.lesson_content for select to authenticated using (exists (
  select 1 from public.lessons l join public.topics t on t.id=l.topic_id
  where l.id=lesson_content.lesson_id and l.published and t.published
    and private.learner_has_level(t.education_level_code) and (l.is_free or public.has_access())));
drop policy if exists accessible_questions_read on public.questions;
create policy accessible_questions_read on public.questions for select to authenticated using (published and exists (
  select 1 from public.lessons l join public.topics t on t.id=l.topic_id
  where l.id=questions.lesson_id and l.published and t.published
    and private.learner_has_level(t.education_level_code) and (l.is_free or public.has_access())));
drop policy if exists own_profile_read on public.learner_profiles;
create policy own_profile_read on public.learner_profiles for select to authenticated using (user_id=(select auth.uid()));
drop policy if exists own_profile_level_update on public.learner_profiles;
create policy own_profile_level_update on public.learner_profiles for update to authenticated using (user_id=(select auth.uid())) with check (
  user_id=(select auth.uid()) and private.level_has_published_content(learner_profiles.education_level_code));
drop policy if exists own_subscription_read on public.subscriptions;
create policy own_subscription_read on public.subscriptions for select to authenticated using (user_id=(select auth.uid()));
drop policy if exists own_activity_read on public.lesson_activity;
create policy own_activity_read on public.lesson_activity for select to authenticated using (user_id=(select auth.uid()));
drop policy if exists own_progress_read on public.lesson_progress;
create policy own_progress_read on public.lesson_progress for select to authenticated using (user_id=(select auth.uid()));
drop policy if exists own_attempts_read on public.quiz_attempts;
create policy own_attempts_read on public.quiz_attempts for select to authenticated using (user_id=(select auth.uid()));
drop policy if exists own_attempt_questions_read on public.quiz_attempt_questions;
create policy own_attempt_questions_read on public.quiz_attempt_questions for select to authenticated using (exists (
  select 1 from public.quiz_attempts a where a.id=quiz_attempt_questions.quiz_attempt_id and a.user_id=(select auth.uid())));
drop policy if exists own_answers_read on public.quiz_answers;
create policy own_answers_read on public.quiz_answers for select to authenticated using (exists (
  select 1 from public.quiz_attempts a where a.id=quiz_answers.quiz_attempt_id and a.user_id=(select auth.uid())));

grant select on public.education_levels, public.subjects, public.topics, public.lessons, public.lesson_content, public.questions,
  public.learner_profiles, public.subscriptions, public.lesson_activity, public.lesson_progress, public.quiz_attempts,
  public.quiz_attempt_questions, public.quiz_answers, public.topic_progress to authenticated;
grant select on public.education_levels to anon;
grant update (education_level_code) on public.learner_profiles to authenticated;
revoke insert, update, delete on public.education_levels, public.subjects, public.topics, public.lessons,
  public.lesson_content, public.questions, public.subscriptions, public.lesson_activity, public.lesson_progress,
  public.quiz_attempts, public.quiz_attempt_questions, public.quiz_answers from anon, authenticated;
revoke all on function public.mark_lesson_started(uuid) from public, anon;
revoke all on function public.start_quiz_attempt(uuid, uuid[], text) from public, anon;
revoke all on function public.submit_answer(uuid, uuid, text) from public, anon;
revoke all on function public.finish_quiz_attempt(uuid) from public, anon;
revoke all on function public.get_quiz_attempt_review(uuid) from public, anon;
grant execute on function public.mark_lesson_started(uuid) to authenticated;
grant execute on function public.start_quiz_attempt(uuid, uuid[], text) to authenticated;
grant execute on function public.submit_answer(uuid, uuid, text) to authenticated;
grant execute on function public.finish_quiz_attempt(uuid) to authenticated;
grant execute on function public.get_quiz_attempt_review(uuid) to authenticated;
