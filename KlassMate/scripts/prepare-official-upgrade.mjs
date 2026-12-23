import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
const args=process.argv.slice(2);
const option=name=>args[args.indexOf(name)+1];
if(!args.includes('--schema-sha256')||!args.includes('--output')||!/^[a-f0-9]{64}$/.test(option('--schema-sha256')||'')) {
  throw new Error('Usage: node scripts/prepare-official-upgrade.mjs --schema-sha256 <verified restored schema hash> --output <review SQL path>');
}
const migrations=[
  '20261124000000_developer_content_preview.sql',
  '20261204171040_form1_integers_and_sample_fraction_cleanup.sql',
  '20261204180000_preserve_numbers_draft.sql',
  '20261212000000_pilot_assessment_evidence.sql',
  '20261212010000_five_subject_opening_lessons.sql',
  '20261223000000_official_mvp_permissions.sql',
];
const schemaQuery=readFileSync(new URL('./database-schema-signature.sql',import.meta.url),'utf8').replace(/;\s*$/,'');
const recovered=readFileSync(new URL('../supabase/history/20261211164257_fix_finish_quiz_attempt_learner_id_ambiguity.sql',import.meta.url),'utf8');
const recoveredHash=createHash('sha256').update(recovered).digest('hex');
if(recoveredHash!=='5880312eb863ef09434f68582e8752b094713741440dd10dea908f73747e28b9')throw new Error('Recovered migration evidence changed');
const preserved=[
  ['auth.users',[]],['auth.identities',[]],['public.learner_profiles',[]],['public.subscriptions',[]],
  ['public.quiz_attempts',['retry_of_attempt_id']],['public.quiz_attempt_questions',[]],['public.quiz_answers',[]],
  ['public.lesson_activity',[]],['public.lesson_progress',['verified_attempt_id']],['private.question_answer_keys',[]],
  ['public.questions',['published','learning_objective','included_in_quiz']],
  ['public.topics',['published']],['public.lessons',['title','is_free','published']],['public.subjects',['title']],
];
const literal=s=>"'"+s.replaceAll("'","''")+"'";
let sql=`-- Official KlassMate only. Generated for an exact verified restored schema.
-- Execute on the local restored copy first. Never run the original foundation on an existing database.
begin;
set local role postgres;
set local lock_timeout='5s';
set local statement_timeout='120s';
select pg_advisory_xact_lock(52343012);
do $guard$ begin
  if (select schema_sha256 from (${schemaQuery}) signature) <> '${option('--schema-sha256')}' then
    raise exception 'Application schema differs from the verified restore; stop and review';
  end if;
  if not exists(select 1 from supabase_migrations.schema_migrations where version='20261211164257'
    and encode(sha256(convert_to(array_to_string(statements,''),'UTF8')),'hex')='${recoveredHash}') then
    raise exception 'Recovered hosted migration does not match the reviewed evidence';
  end if;
  if to_regclass('public.lesson_sources') is not null then raise exception 'MVP content already exists; do not replay installation'; end if;
end; $guard$;
create temporary table klassmate_preserve_config(table_name text primary key,ignored text[]) on commit drop;
insert into klassmate_preserve_config values
${preserved.map(([name,ignored])=>`(${literal(name)},array[${ignored.map(literal).join(',')}]::text[])`).join(',\n')};
create temporary table klassmate_before_rows(table_name text,row_data jsonb) on commit drop;
do $capture$ declare r record; begin
  for r in select * from klassmate_preserve_config loop
    execute format('insert into klassmate_before_rows select %L,to_jsonb(t)-$1 from %s t',r.table_name,r.table_name::regclass) using r.ignored;
  end loop;
end; $capture$;
create temporary table klassmate_before_content on commit drop as
select l.id,l.title,c.notes_md,c.summary_md,(t.education_level_code='F1' and s.code='MAT' and t.title='Numbers' and l.lesson_number=1) opening_numbers
from public.lessons l join public.lesson_content c on c.lesson_id=l.id
join public.topics t on t.id=l.topic_id join public.subjects s on s.id=t.subject_id;
`;
const manifest=[];
for(const file of migrations){
  const text=readFileSync(new URL('../supabase/migrations/'+file,import.meta.url),'utf8');
  const version=file.slice(0,14),name=file.slice(15,-4);
  if(text.includes('$klassmate_migration$'))throw new Error('Unsafe SQL delimiter collision');
  sql+=`\ndo $ledger_guard$ begin if exists(select 1 from supabase_migrations.schema_migrations where version='${version}') then raise exception 'Migration ${version} is already recorded; stop'; end if; end; $ledger_guard$;\n`;
  sql+=`-- BEGIN ${file}\n${text}\n-- END ${file}\n`;
  sql+=`insert into supabase_migrations.schema_migrations(version,name,statements) values ('${version}','${name}',array[$klassmate_migration$${text}$klassmate_migration$]);\n`;
  manifest.push({file,sha256:createHash('sha256').update(text).digest('hex')});
}
sql+=`
do $verify$ declare r record; changed boolean; begin
  for r in select * from klassmate_preserve_config loop
    execute format('select exists((select row_data from klassmate_before_rows where table_name=$1) except (select to_jsonb(t)-$2 from %s t))',r.table_name::regclass)
      into changed using r.table_name,r.ignored;
    if changed then raise exception 'Existing records changed in %; entire upgrade rolled back',r.table_name; end if;
  end loop;
  if exists(select 1 from klassmate_before_content b where not exists(
    select 1 from public.lesson_content c join public.lessons l on l.id=c.lesson_id where c.lesson_id=b.id and
    ((c.notes_md=b.notes_md and c.summary_md=b.summary_md and l.title=b.title)
    or (b.opening_numbers and exists(select 1 from private.lesson_content_revisions rev where rev.lesson_id=b.id
      and rev.revision='before-five-subject-pilot' and rev.title=b.title and rev.notes_md=b.notes_md and rev.summary_md=b.summary_md)))
  )) then raise exception 'Existing lesson content was not preserved'; end if;
  if (select count(distinct s.code) from public.lesson_sources src join public.lessons l on l.id=src.lesson_id
    join public.topics t on t.id=l.topic_id join public.subjects s on s.id=t.subject_id
    where t.education_level_code='F1' and t.published and l.published and l.is_free and s.code in ('MAT','PHY','BIO','CHE','CIV')
    and (select count(*) from public.questions q where q.lesson_id=l.id and q.included_in_quiz and q.published)=4)<>5
    then raise exception 'Five free opening lessons and four-question quizzes required'; end if;
  if exists(select 1 from pg_tables where schemaname in ('public','private') and not rowsecurity) then raise exception 'RLS missing'; end if;
  if exists(select 1 from pg_tables where schemaname in ('public','private') and
    (has_table_privilege('anon',format('%I.%I',schemaname,tablename),'TRUNCATE') or has_table_privilege('authenticated',format('%I.%I',schemaname,tablename),'TRUNCATE')))
    then raise exception 'Learner roles retain unsafe table privileges'; end if;
end; $verify$;
notify pgrst,'reload schema';
commit;
select 'official_mvp_upgrade_committed' as result;
`;
const output=resolve(option('--output'));
writeFileSync(output,sql);
writeFileSync(output+'.manifest.json',JSON.stringify({projectRef:'uccycvuumjhfrxfnvyzo',baselineSchemaSha256:option('--schema-sha256'),recoveredMigrationSha256:recoveredHash,migrations:manifest,upgradeSha256:createHash('sha256').update(sql).digest('hex')},null,2)+'\n');
console.log('Prepared guarded upgrade and manifest: '+output);
