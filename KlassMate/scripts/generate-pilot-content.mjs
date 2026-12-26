import { readFileSync, writeFileSync } from 'node:fs';
const lessons = JSON.parse(readFileSync(new URL('../supabase/pilot-lessons.json', import.meta.url), 'utf8'));
const sql = `-- Generated from supabase/pilot-lessons.json; run npm run content:generate after editing.
-- Stable natural keys reuse Numbers and never replace historical question rows.
create table public.lesson_sources (
  lesson_id uuid primary key references public.lessons(id), document text not null,
  url text not null, pages text not null, competence text not null
);
alter table public.lesson_sources enable row level security;
create policy readable_lesson_sources on public.lesson_sources for select to authenticated
using(exists(select 1 from public.lessons l where l.id=lesson_sources.lesson_id));
grant select on public.lesson_sources to authenticated;
create table private.lesson_content_revisions (
  lesson_id uuid not null references public.lessons(id), revision text not null,
  title text not null, notes_md text not null, summary_md text not null,
  primary key(lesson_id,revision)
);
revoke all on private.lesson_content_revisions from public,anon,authenticated;

-- Installation state is independent of editable catalogue rows and source metadata.
-- A new content release must use a new version and an explicit forward migration.
create table private.content_installations (
  version text primary key, installed_at timestamptz not null default now()
);
revoke all on private.content_installations from public,anon,authenticated;

create or replace function private.install_form1_pilot_content() returns void
language plpgsql security definer set search_path='' as $install$
declare item jsonb; question jsonb; v_subject uuid; v_topic uuid; v_lesson uuid; v_question uuid; n integer;
begin
-- Claim the version atomically. Concurrent seed calls wait for this transaction;
-- an installation failure rolls back the claim along with all content changes.
insert into private.content_installations(version) values('form1-pilot-v1')
on conflict(version) do nothing;
if not found then return; end if;
for item in select * from jsonb_array_elements($content$${JSON.stringify(lessons)}$content$::jsonb) loop
  insert into public.subjects(code,title) values(item->>'code',item->>'subject')
  on conflict(code) do update set title=excluded.title returning id into v_subject;
  insert into public.topics(education_level_code,subject_id,title,description,sort_order,published)
  values('F1',v_subject,item->>'topic',item->>'competence',(item->>'order')::integer,true)
  on conflict(education_level_code,subject_id,title) do update set published=true returning id into v_topic;
  insert into public.lessons(topic_id,title,lesson_number,is_free,published)
  values(v_topic,item->>'title',1,true,true)
  on conflict(topic_id,lesson_number) do update set is_free=true,published=true returning id into v_lesson;
  -- Preserve the complete pre-pilot Numbers draft, including broader curriculum content.
  -- Only the first install replaces its opening explanation; reseeding preserves editor changes.
  if item->>'code'='MAT' and not exists(select 1 from private.lesson_content_revisions where lesson_id=v_lesson and revision='before-five-subject-pilot') then
    insert into private.lesson_content_revisions(lesson_id,revision,title,notes_md,summary_md)
    select v_lesson,'before-five-subject-pilot',l.title,c.notes_md,c.summary_md
    from public.lessons l join public.lesson_content c on c.lesson_id=l.id where l.id=v_lesson;
    update public.lesson_content set notes_md=item->>'notes',summary_md=item->>'summary' where lesson_id=v_lesson;
    update public.lessons set title=item->>'title' where id=v_lesson;
  end if;
  insert into public.lesson_content(lesson_id,notes_md,summary_md) values(v_lesson,item->>'notes',item->>'summary') on conflict(lesson_id) do nothing;
  insert into public.lesson_sources(lesson_id,document,url,pages,competence)
  values(v_lesson,item->>'source',item->>'url',item->>'pages',item->>'competence') on conflict(lesson_id) do nothing;
  -- Old questions stay available for existing attempts/reviews. New starts use only this short quiz.
  update public.questions set included_in_quiz=false where lesson_id=v_lesson
    and id not in(select md5('klassmate-pilot-v1:'||(item->>'code')||':'||x)::uuid from generate_series(1,4) x);
  n:=0;
  for question in select * from jsonb_array_elements(item->'questions') loop
    n:=n+1; v_question:=md5('klassmate-pilot-v1:'||(item->>'code')||':'||n)::uuid;
    insert into public.questions(id,lesson_id,question_number,prompt_md,option_a,option_b,option_c,option_d,learning_objective,published,included_in_quiz)
    values(v_question,v_lesson,(select coalesce(max(question_number),0)+1 from public.questions where lesson_id=v_lesson),question->>'prompt',question->'options'->>0,question->'options'->>1,
      question->'options'->>2,question->'options'->>3,question->>'objective',true,true) on conflict(id) do nothing;
    insert into private.question_answer_keys(question_id,correct_option,worked_solution_md)
    values(v_question,question->>'answer',question->>'explanation') on conflict(question_id) do nothing;
  end loop;
end loop;
end; $install$;
revoke all on function private.install_form1_pilot_content() from public,anon,authenticated;
select private.install_form1_pilot_content();
`;
const destination = new URL('../supabase/migrations/20261212010000_five_subject_opening_lessons.sql', import.meta.url);
if (process.argv.includes('--check')) {
  if (readFileSync(destination, 'utf8').replace(/\r\n/g, '\n') !== sql.replace(/\r\n/g, '\n')) throw new Error('Regenerate the pilot content migration');
} else writeFileSync(destination, sql);
