create extension if not exists pgcrypto;

create table if not exists public.topics (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  sort_order integer not null default 0,
  published boolean not null default false
);

create table if not exists public.lessons (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid not null references public.topics(id) on delete cascade,
  title text not null,
  lesson_number integer not null,
  is_free boolean not null default false,
  published boolean not null default false,
  unique (topic_id, lesson_number)
);

alter table public.lessons
  add column if not exists topic_id uuid references public.topics(id) on delete cascade,
  add column if not exists lesson_number integer,
  add column if not exists is_free boolean not null default false,
  add column if not exists published boolean not null default false;

alter table public.lessons drop column if exists notes_md;
alter table public.lessons drop column if exists summary_md;

create table if not exists public.lesson_content (
  lesson_id uuid primary key references public.lessons(id) on delete cascade,
  notes_md text not null,
  summary_md text not null
);

create table if not exists public.questions (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  prompt_md text not null,
  option_a text not null,
  option_b text not null,
  option_c text not null,
  option_d text not null,
  correct_option text not null check (correct_option in ('A', 'B', 'C', 'D')),
  worked_solution_md text not null,
  published boolean not null default false
);

alter table public.questions add column if not exists question_number integer not null default 1;

create index if not exists questions_lesson_question_number_idx
  on public.questions(lesson_id, question_number);

create table if not exists public.attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete cascade,
  selected_option text not null check (selected_option in ('A', 'B', 'C', 'D')),
  is_correct boolean not null,
  created_at timestamptz not null default now()
);

create table if not exists public.lesson_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  completed_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);

create table if not exists public.lesson_activity (
  user_id uuid not null references auth.users(id) on delete cascade,
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  last_activity_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);

create table if not exists public.subscriptions (
  user_id uuid primary key references auth.users(id) on delete cascade,
  status text not null default 'inactive'
    check (status in ('inactive', 'pending', 'active', 'cancelled', 'expired')),
  plan_name text,
  active_until timestamptz,
  updated_at timestamptz not null default now()
);

create or replace function public.has_access()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.subscriptions s
    where s.user_id = auth.uid()
      and s.status = 'active'
      and (s.active_until is null or s.active_until > now())
  );
$$;

alter table public.topics enable row level security;
alter table public.lessons enable row level security;
alter table public.lesson_content enable row level security;
alter table public.questions enable row level security;
alter table public.attempts enable row level security;
alter table public.lesson_progress enable row level security;
alter table public.lesson_activity enable row level security;
alter table public.subscriptions enable row level security;

drop policy if exists "Published topics are readable" on public.topics;
create policy "Published topics are readable"
  on public.topics for select to anon, authenticated
  using (published);

drop policy if exists "Published lessons are readable" on public.lessons;
create policy "Published lessons are readable"
  on public.lessons for select to anon, authenticated
  using (published);

drop policy if exists "Lesson content requires access" on public.lesson_content;
create policy "Lesson content requires access"
  on public.lesson_content for select to authenticated
  using (
    exists (
      select 1 from public.lessons l
      where l.id = lesson_content.lesson_id
        and l.published
        and (l.is_free or public.has_access())
    )
  );

drop policy if exists "Published questions require access or a free lesson" on public.questions;
create policy "Published questions require access or a free lesson"
  on public.questions for select to authenticated
  using (
    published
    and exists (
      select 1 from public.lessons l
      where l.id = questions.lesson_id
        and l.published
        and (l.is_free or public.has_access())
    )
  );

drop policy if exists "Learners read their own attempts" on public.attempts;
create policy "Learners read their own attempts"
  on public.attempts for select to authenticated
  using (user_id = auth.uid());

drop policy if exists "Learners read their own lesson progress" on public.lesson_progress;
create policy "Learners read their own lesson progress"
  on public.lesson_progress for select to authenticated
  using (user_id = auth.uid());

drop policy if exists "Learners insert their own lesson progress" on public.lesson_progress;
create policy "Learners insert their own lesson progress"
  on public.lesson_progress for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists "Learners read their own lesson activity" on public.lesson_activity;
create policy "Learners read their own lesson activity"
  on public.lesson_activity for select to authenticated
  using (user_id = auth.uid());

drop policy if exists "Learners insert their own lesson activity" on public.lesson_activity;
create policy "Learners insert their own lesson activity"
  on public.lesson_activity for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists "Learners update their own lesson activity" on public.lesson_activity;
create policy "Learners update their own lesson activity"
  on public.lesson_activity for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "Learners read their own subscription" on public.subscriptions;
create policy "Learners read their own subscription"
  on public.subscriptions for select to authenticated
  using (user_id = auth.uid());

revoke all on public.topics, public.lessons, public.lesson_content,
  public.questions, public.attempts, public.lesson_progress, public.lesson_activity, public.subscriptions
  from anon, authenticated;

grant select on public.topics, public.lessons to anon, authenticated;
grant select on public.lesson_content to authenticated;
grant select (id, lesson_id, question_number, prompt_md, option_a, option_b, option_c, option_d, published)
  on public.questions to authenticated;
grant select on public.attempts, public.lesson_progress, public.lesson_activity, public.subscriptions to authenticated;
grant insert (user_id, lesson_id, last_activity_at) on public.lesson_activity to authenticated;
grant update (last_activity_at) on public.lesson_activity to authenticated;
grant insert (user_id, lesson_id) on public.lesson_progress to authenticated;

create or replace function public.submit_answer(p_question_id uuid, p_selected_option text)
returns table (is_correct boolean, correct_option text, worked_solution_md text)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  current_user_id uuid := auth.uid();
  stored_option text;
  solution text;
  lesson_is_free boolean;
  question_is_published boolean;
  lesson_is_published boolean;
  answer_is_correct boolean;
begin
  if current_user_id is null then
    raise exception 'Authentication required';
  end if;
  if p_selected_option not in ('A', 'B', 'C', 'D') then
    raise exception 'Invalid selected option';
  end if;

  select q.correct_option, q.worked_solution_md, l.is_free, q.published, l.published
    into stored_option, solution, lesson_is_free, question_is_published, lesson_is_published
  from public.questions q
  join public.lessons l on l.id = q.lesson_id
  where q.id = p_question_id;

  if stored_option is null or not question_is_published or not lesson_is_published then
    raise exception 'Question is unavailable';
  end if;
  if not lesson_is_free and not public.has_access() then
    raise exception 'Access required';
  end if;

  answer_is_correct := stored_option = p_selected_option;

  insert into public.attempts (user_id, question_id, selected_option, is_correct)
  values (current_user_id, p_question_id, p_selected_option, answer_is_correct);

  return query select answer_is_correct, stored_option, solution;
end;
$$;

revoke all on function public.submit_answer(uuid, text) from public, anon;
grant execute on function public.submit_answer(uuid, text) to authenticated;

create or replace view public.topic_progress
with (security_invoker = true)
as
select
  t.id as topic_id,
  count(lp.lesson_id)::integer as completed_lessons,
  count(l.id)::integer as total_lessons,
  case
    when count(l.id) = 0 then 0
    else round(100.0 * count(lp.lesson_id) / count(l.id))::integer
  end as percent_complete
from public.topics t
left join public.lessons l
  on l.topic_id = t.id and l.published
left join public.lesson_progress lp
  on lp.lesson_id = l.id and lp.user_id = auth.uid()
where t.published
group by t.id;

grant select on public.topic_progress to authenticated;

create index if not exists lessons_topic_order_idx
  on public.lessons(topic_id, lesson_number);
create index if not exists questions_lesson_idx
  on public.questions(lesson_id);
create index if not exists attempts_user_created_idx
  on public.attempts(user_id, created_at desc);
create index if not exists lesson_activity_user_idx
  on public.lesson_activity(user_id, last_activity_at desc);
create index if not exists lesson_progress_user_idx
  on public.lesson_progress(user_id);