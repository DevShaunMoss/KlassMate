import { Buffer } from 'node:buffer';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { compileBundle, validateBundle } from './content-import.mjs';

const topicId='90000000-0000-4000-8000-000000000001';
const lessonId='90000000-0000-4000-8000-000000000002';
const questionId='90000000-0000-4000-8000-000000000003';
const fixture=()=>({schemaVersion:1,packageId:'synthetic-import-fixture-v1',educationLevelCode:'F1',topics:[{id:topicId,subjectCode:'MAT',title:'Synthetic fixture topic',description:'Import test fixture only.',sortOrder:999,lessons:[{id:lessonId,number:1,title:"Synthetic learner's fixture",notesMd:'## Learning objective\nFixture only.\n\n## Explanation\nValidate import behaviour.',summaryMd:'Fixture summary.',source:{document:'Internal synthetic import test',url:'https://example.invalid/fixture',pages:'Fixture page 1',competence:'Import test only'},questions:[{id:questionId,number:1,promptMd:'Synthetic fixture choice?',options:{A:'Fixture alpha',B:'Fixture beta',C:'Fixture gamma',D:'Fixture delta'},correctOption:'B',workedSolutionMd:'Synthetic fixture explanation.',learningObjective:'Validate the import mechanism.'}]}]}]});
const clone=value=>structuredClone(value);

test('bundle is draft by default, keeps stable IDs and deterministically emits private answer keys',()=>{
 const a=compileBundle(fixture()), b=compileBundle(fixture());
 assert.equal(a.sql,b.sql); assert.deepEqual(a.manifest,b.manifest);
 assert.equal(a.bundle.topics[0].published,false);assert.equal(a.bundle.topics[0].lessons[0].published,false);
 assert.equal(a.bundle.topics[0].lessons[0].questions[0].published,false);
 assert.match(a.sql,/insert into private\.question_answer_keys/);
 assert.doesNotMatch(JSON.stringify(a.manifest),/Fixture beta|Synthetic fixture explanation|correctOption/);
 assert.doesNotMatch(a.sql,/\b(?:delete from|update public|truncate|drop table)\b/i);
 assert.match(a.sql,/Synthetic learner''s fixture/);
});

test('validation rejects duplicate IDs, prompts/options, positions, unknown fields, missing explanations and unsupported markup',()=>{
 const changes=[
 b=>{b.topics[0].lessons[0].id=topicId;},
 b=>{b.topics.push(clone(b.topics[0]));},
 b=>{b.topics[0].lessons.push(clone(b.topics[0].lessons[0]));},
 b=>{b.topics[0].lessons[0].questions.push({...clone(b.topics[0].lessons[0].questions[0]),id:'90000000-0000-4000-8000-000000000004',number:2});},
 b=>{b.topics[0].lessons[0].questions[0].options.D=' fixture ALPHA ';},
 b=>{b.topics[0].lessons[0].questions[0].workedSolutionMd='';},
 b=>{b.topics[0].lessons[0].isFree=true;},
 b=>{b.topics[0].lessons[0].notesMd='<img src=x onerror=alert(1)>';},
 b=>{b.topics[0].lessons[0].notesMd='![hidden](https://example.invalid/image.png)';},
 b=>{b.topics[0].subjectCode='UNREVIEWED';},
 b=>{b.topics[0].sortOrder=0;},
 b=>{b.topics[0].lessons[0].source.url='https://user:password@example.invalid/';},
 ];
 for(const change of changes){const b=fixture();change(b);assert.throws(()=>validateBundle(b));}
});

test('publication is explicit, reviewed and consistent with the whole parent/quiz chain',()=>{
 const b=fixture(), l=b.topics[0].lessons[0];
 b.topics[0].published=true;l.published=true;l.questions[0].published=true;
 assert.throws(()=>compileBundle(b),/publishing requires/);
 assert.throws(()=>compileBundle(b,{allowPublished:true}),/review metadata/);
 b.review={reviewedBy:'Test reviewer',reviewedOn:'2026-12-26',reference:'Synthetic review fixture',rightsConfirmed:true};
 assert.doesNotThrow(()=>compileBundle(b,{allowPublished:true}));
 l.questions[0].published=false;
 assert.throws(()=>compileBundle(b,{allowPublished:true}),/included, published quiz/);
 l.questions[0].published=true;b.topics[0].published=false;
 assert.throws(()=>compileBundle(b,{allowPublished:true}),/published parent topic/);
});

test('diagram staging validates integrity, containment, accessibility and safe SVG; diagram publication fails closed',()=>{
 const dir=mkdtempSync(join(tmpdir(),'klassmate-content-import-'));
 try{
  const bytes=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16"><rect width="16" height="16" /></svg>');
  writeFileSync(join(dir,'fixture.svg'),bytes);
  const b=fixture(), l=b.topics[0].lessons[0];
  l.notesMd+='\n\n[[diagram:fixture]]';
  l.diagrams=[{key:'fixture',path:'fixture.svg',sha256:createHash('sha256').update(bytes).digest('hex'),alt:'Synthetic square used only for import tests.',caption:'Fixture diagram.',width:16,height:16,sourceUrl:'https://example.invalid/fixture',rights:'Synthetic test author.'}];
  const result=compileBundle(b,{baseDirectory:dir});
  assert.equal(result.manifest.diagrams.length,1);assert.equal(result.bundle.topics[0].lessons[0].published,false);
  const wrong=clone(b);wrong.topics[0].lessons[0].diagrams[0].sha256='0'.repeat(64);assert.throws(()=>compileBundle(wrong,{baseDirectory:dir}),/SHA-256 mismatch/);
  const traversal=clone(b);traversal.topics[0].lessons[0].diagrams[0].path='../fixture.svg';assert.throws(()=>compileBundle(traversal,{baseDirectory:dir}),/without traversal/);
  const missingAlt=clone(b);missingAlt.topics[0].lessons[0].diagrams[0].alt='';assert.throws(()=>compileBundle(missingAlt,{baseDirectory:dir}),/required text/);
  b.topics[0].published=true;l.published=true;l.questions[0].published=true;assert.throws(()=>compileBundle(b,{baseDirectory:dir,allowPublished:true}),/diagram lessons remain draft/);
  const unsafe=Buffer.from('<svg><script>alert(1)</script></svg>');writeFileSync(join(dir,'fixture.svg'),unsafe);l.published=false;l.questions[0].published=false;l.diagrams[0].sha256=createHash('sha256').update(unsafe).digest('hex');assert.throws(()=>compileBundle(b,{baseDirectory:dir}),/SVG must be self-contained/);
 }finally{rmSync(dir,{recursive:true,force:true});}
});

test('import transaction is idempotent, rejects conflicting packages/collisions, preserves editor changes and rolls back atomically',async()=>{
 const db=new PGlite();
 try{
  await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;
   create schema auth;create table auth.users(id uuid primary key,phone text,email text,raw_user_meta_data jsonb default '{}',raw_app_meta_data jsonb default '{}');
   create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
   create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb $$;
   grant usage on schema auth to anon,authenticated;grant execute on function auth.uid(),auth.jwt() to anon,authenticated;`);
  for(const name of readdirSync(new URL('../supabase/migrations/',import.meta.url)).filter(n=>n.endsWith('.sql')).sort()) await db.exec(readFileSync(new URL('../supabase/migrations/'+name,import.meta.url),'utf8').replace('create extension if not exists pgcrypto;',''));
  const evidence=async()=>Object.fromEntries(await Promise.all(['quiz_attempts','quiz_attempt_questions','quiz_answers','lesson_progress','learner_profiles'].map(async table=>[table,(await db.query(`select coalesce(jsonb_agg(to_jsonb(t)), '[]'::jsonb) data from public.${table} t`)).rows[0].data])));
  await db.exec("insert into auth.users(id,raw_user_meta_data) values('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','{\"username\":\"import_fixture\",\"education_level_code\":\"F1\"}');set request.jwt.claim.sub='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';");
  const existingLesson=(await db.query('select lesson_id from public.lesson_sources order by lesson_id limit 1')).rows[0].lesson_id;
  const attempt=(await db.query("select public.start_lesson_quiz($1,'existing-import-history',null) id",[existingLesson])).rows[0].id;
  const existingQuestion=(await db.query('select question_id from public.quiz_attempt_questions where quiz_attempt_id=$1 order by sort_order limit 1',[attempt])).rows[0].question_id;
  await db.query("select public.submit_answer($1,$2,'A')",[attempt,existingQuestion]);
  const before=await evidence();
  assert.equal(before.quiz_attempts.length,1);assert.equal(before.quiz_answers.length,1);
  const b=fixture(), compiled=compileBundle(b);
  await db.exec(compiled.sql);
  assert.equal((await db.query('select published from public.lessons where id=$1',[lessonId])).rows[0].published,false);
  assert.equal((await db.query('select correct_option from private.question_answer_keys where question_id=$1',[questionId])).rows[0].correct_option,'B');
  await db.query("update public.lesson_content set notes_md='An editor changed this draft' where lesson_id=$1",[lessonId]);
  await db.exec(compiled.sql);
  assert.equal((await db.query('select notes_md from public.lesson_content where lesson_id=$1',[lessonId])).rows[0].notes_md,'An editor changed this draft');
  const changed=clone(b);changed.topics[0].title='Different payload';
  await assert.rejects(db.exec(compileBundle(changed).sql),/Package ID already applied with a different payload/);await db.exec('rollback');
  const collision=fixture();collision.packageId='collision-fixture-v1';collision.topics[0].id='90000000-0000-4000-8000-000000000010';collision.topics[0].title='New title';collision.topics[0].sortOrder=1000;
  await assert.rejects(db.exec(compileBundle(collision).sql),/Lesson identity\/title\/order collision/);await db.exec('rollback');
  assert.equal((await db.query('select count(*)::integer n from public.topics where id=$1',[collision.topics[0].id])).rows[0].n,0);
  const incremental=fixture();incremental.packageId='incremental-fixture-v1';incremental.topics[0].operation='reference';incremental.topics[0].lessons[0].id='90000000-0000-4000-8000-000000000011';incremental.topics[0].lessons[0].number=2;incremental.topics[0].lessons[0].title='Second synthetic fixture';incremental.topics[0].lessons[0].questions[0].id='90000000-0000-4000-8000-000000000012';
  await db.exec(compileBundle(incremental).sql);
  assert.equal((await db.query('select count(*)::integer n from public.lessons where topic_id=$1',[topicId])).rows[0].n,2);
  assert.deepEqual(await evidence(),before);
  await db.exec('set role authenticated');
  assert.equal((await db.query('select count(*)::integer n from public.lessons where id=$1',[lessonId])).rows[0].n,0,'draft content must not be visible to ordinary learners');
  await assert.rejects(db.query('select * from private.question_answer_keys'),/permission denied/);
 }finally{await db.close();}
});
