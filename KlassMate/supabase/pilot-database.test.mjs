import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { PGlite } from '@electric-sql/pglite';

const migrations = readdirSync(new URL('./migrations/', import.meta.url)).filter((name) => name.endsWith('.sql')).sort();
const sql = (name) => readFileSync(new URL('./migrations/' + name, import.meta.url), 'utf8').replace('create extension if not exists pgcrypto;', '');
const seed = readFileSync(new URL('./seed.sql', import.meta.url), 'utf8');
const user1 = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const user2 = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
async function database() {
  const db = new PGlite();
  await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth;
    create table auth.users(id uuid primary key,phone text,email text,raw_user_meta_data jsonb default '{}',raw_app_meta_data jsonb default '{}');
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb $$;
    grant usage on schema auth to anon,authenticated;
    grant execute on function auth.uid(),auth.jwt() to anon,authenticated;`);
  return db;
}
async function apply(db, names = migrations) {
  for (const name of names) {
    try { await db.exec(sql(name)); } catch (error) { throw new Error(name + ': ' + error.message.split('\n')[0]); }
  }
}
async function asUser(db, user) {
  await db.exec('reset role');
  await db.query("select set_config('request.jwt.claim.sub',$1,false)", [user]);
  await db.exec('set role authenticated');
}
const scalar = async (db, query, args = []) => Object.values((await db.query(query, args)).rows[0])[0];
const start = (db, lesson, key, retry = null) => scalar(db, 'select public.start_lesson_quiz($1,$2,$3)', [lesson,key,retry]);

test('precise retries: 2/4 → 2/2, single-question scope, lineage, access and unchanged evidence', async () => {
 const db=await database();
 try {
  await apply(db);
  await db.exec(`insert into auth.users(id,raw_user_meta_data) values
   ('${user1}','{"username":"retry_one","education_level_code":"F1"}'),
   ('${user2}','{"username":"retry_two","education_level_code":"F1"}');`);
  const lessons=(await db.query('select lesson_id from public.lesson_sources order by lesson_id')).rows;
  const lesson=lessons[0].lesson_id, other=lessons[1].lesson_id;
  const keys=(await db.query('select q.id,q.question_number,k.correct_option from public.questions q join private.question_answer_keys k on k.question_id=q.id where q.lesson_id=$1 and q.included_in_quiz order by q.question_number',[lesson])).rows;
  const subset=(key,parent,ids,lessonId=lesson)=>scalar(db,'select public.start_lesson_quiz($1,$2,$3,$4)',[lessonId,key,parent,ids]);
  await asUser(db,user1);
  const full=await start(db,lesson,'precise-full');
  for (const [i,key] of keys.entries()) await db.query('select public.submit_answer($1,$2,$3)',[full,key.id,i%2===0?key.correct_option:key.correct_option==='A'?'B':'A']);
  assert.equal((await db.query('select * from public.finish_quiz_attempt($1)',[full])).rows[0].score,2);
  const original=(await db.query('select * from public.get_quiz_attempt_review($1)',[full])).rows;
  await assert.rejects(subset('empty-set',full,[]),/nonempty/);
  await assert.rejects(subset('duplicates',full,[keys[1].id,keys[1].id]),/unique/);
  await assert.rejects(subset('correct-question',full,[keys[0].id]),/only missed/);
  await assert.rejects(subset('without-parent',null,[keys[1].id]),/completed retry source/);
  await assert.rejects(subset('wrong-lesson',full,[keys[1].id],other),/Completed lesson result/);
  const one=await subset('one-question',full,[keys[1].id]);
  assert.equal(await subset('one-question',full,[keys[1].id]),one);
  assert.equal(await subset('resume-single',full,[keys[1].id]),one);
  await assert.rejects(subset('one-question',full,[keys[3].id]),/different quiz scope/);
  const both=await start(db,lesson,'all-missed',full);
  assert.notEqual(both,one,'a full missed-set retry cannot resume a single-question retry');
  assert.equal(await scalar(db,'select total_questions from public.quiz_attempts where id=$1',[one]),1);
  assert.equal(await scalar(db,'select total_questions from public.quiz_attempts where id=$1',[both]),2);
  await assert.rejects(db.query('select public.submit_answer($1,$2,$3)',[one,keys[3].id,keys[3].correct_option]),/not part/);
  await db.query('select public.submit_answer($1,$2,$3)',[one,keys[1].id,keys[1].correct_option]);
  await db.query('select public.finish_quiz_attempt($1)',[one]);
  assert.equal(await scalar(db,'select count(*)::integer from public.quiz_answers where quiz_attempt_id=$1 and question_id=$2',[one,keys[3].id]),0);
  await db.query('select public.submit_answer($1,$2,$3)',[both,keys[1].id,keys[1].correct_option]);
  await assert.rejects(db.query('select public.finish_quiz_attempt($1)',[both]),/Answer every question/);
  await db.query('select public.submit_answer($1,$2,$3)',[both,keys[3].id,keys[3].correct_option]);
  assert.equal((await db.query('select * from public.finish_quiz_attempt($1)',[both])).rows[0].score,2);
  assert.equal((await db.query('select * from public.finish_quiz_attempt($1)',[both])).rows[0].score,2);
  assert.deepEqual((await db.query('select * from public.get_quiz_attempt_review($1)',[full])).rows,original);
  assert.deepEqual((await db.query('select question_number from public.get_quiz_attempt_review($1)',[both])).rows.map(r=>r.question_number),[keys[1].question_number,keys[3].question_number]);
  assert.equal(await scalar(db,'select score from public.quiz_attempts where id=$1',[full]),2);
  assert.equal(await scalar(db,'select count(*)::integer from public.lesson_progress'),1);
  assert.equal(await scalar(db,'select verified_attempt_id from public.lesson_progress where lesson_id=$1',[lesson]),full);
  await assert.rejects(subset('perfect-retry',both,[keys[1].id]),/only missed/);
  await asUser(db,user2);
  await assert.rejects(subset('other-learner',full,[keys[1].id]),/Completed lesson result/);
  assert.equal(await scalar(db,'select count(*)::integer from public.quiz_answers'),0);
  await db.exec('reset role');
  await db.query('update public.lessons set published=false where id=$1',[lesson]);
  await asUser(db,user1);
  await assert.rejects(subset('locked-retry',full,[keys[1].id]),/Lesson unavailable/);
  await db.exec('reset role');
  assert.equal(await scalar(db,"select has_function_privilege('anon','public.start_lesson_quiz(uuid,text,uuid,uuid[])','EXECUTE')"),false);
  assert.equal(await scalar(db,"select has_table_privilege('authenticated','private.question_answer_keys','SELECT')"),false);
 } finally { await db.close(); }
});

test('hosted default grants are reduced to learner reads, RPCs and own level updates', async () => {
  const db=await database();
  try {
    const permissionMigration='20261223000000_official_mvp_permissions.sql';
    await apply(db,migrations.filter(name=>name!==permissionMigration));
    await db.exec('grant all on all tables in schema public,private to anon,authenticated;');
    assert.equal(await scalar(db,"select has_table_privilege('authenticated','public.quiz_answers','TRUNCATE')"),true);
    await apply(db,[permissionMigration]);
    const tables=(await db.query("select schemaname,tablename from pg_tables where schemaname in ('public','private')")).rows;
    for(const table of tables){
      for(const role of ['anon','authenticated']){
        assert.equal(await scalar(db,'select has_table_privilege($1,$2,$3)',[role,`${table.schemaname}.${table.tablename}`,'TRUNCATE']),false,`${role} can truncate ${table.tablename}`);
        assert.equal(await scalar(db,'select has_table_privilege($1,$2,$3)',[role,`${table.schemaname}.${table.tablename}`,'INSERT']),false,`${role} can insert ${table.tablename}`);
      }
    }
    assert.equal(await scalar(db,"select has_column_privilege('authenticated','public.learner_profiles','education_level_code','UPDATE')"),true);
    assert.equal(await scalar(db,"select has_column_privilege('authenticated','public.learner_profiles','username','UPDATE')"),false);
    assert.equal(await scalar(db,"select has_table_privilege('authenticated','private.question_answer_keys','SELECT')"),false);
    assert.equal(await scalar(db,"select has_table_privilege('anon','public.education_levels','SELECT')"),true);
  } finally { await db.close(); }
});

test('fresh install: five subjects, source mappings, free lessons and idempotent seed', async () => {
  const db = await database();
  try {
    await apply(db);
    const catalogue = (await db.query(`select s.code,l.id,l.is_free,l.published,t.published topic_published,
      (select count(*)::integer from public.questions q where q.lesson_id=l.id and q.included_in_quiz and q.published) questions
      from public.lesson_sources src join public.lessons l on l.id=src.lesson_id join public.topics t on t.id=l.topic_id join public.subjects s on s.id=t.subject_id order by s.code`)).rows;
    assert.deepEqual(catalogue.map((row) => row.code), ['BIO','CHE','CIV','MAT','PHY']);
    assert.ok(catalogue.every((row) => row.is_free && row.published && row.topic_published && row.questions === 4));
    const counts = (await db.query('select (select count(*) from public.lessons) lessons,(select count(*) from public.questions) questions')).rows;
    await db.exec(seed); await db.exec(seed);
    assert.deepEqual((await db.query('select (select count(*) from public.lessons) lessons,(select count(*) from public.questions) questions')).rows, counts);
    assert.equal(await scalar(db,"select count(*)::integer from public.topics where title='[SAMPLE] Fractions' and published"),0);
    await db.exec(`insert into auth.users(id,raw_user_meta_data) values
      ('${user1}','{"username":"pilot_one","education_level_code":"F1"}'),
      ('${user2}','{"username":"pilot_two","education_level_code":"F1"}');`);
    // Every opening lesson is accessible to an ordinary learner with no subscription.
    await asUser(db,user1);
    assert.equal(await scalar(db,'select count(*)::integer from public.lesson_sources'),5);
    for (const lesson of catalogue) {
      assert.equal(await scalar(db,'select count(*)::integer from public.lesson_content where lesson_id=$1',[lesson.id]),1);
      const attempt=await start(db,lesson.id,'opening-'+lesson.code);
      assert.equal(await scalar(db,'select total_questions from public.quiz_attempts where id=$1',[attempt]),4);
      const assigned=(await db.query('select lesson_id from public.quiz_attempt_questions where quiz_attempt_id=$1',[attempt])).rows;
      assert.ok(assigned.every((q)=>q.lesson_id===lesson.id));
    }
    assert.equal(await scalar(db,'select sum(completed_lessons)::integer from public.topic_progress'),0);
    for (const lesson of catalogue) {
      await db.exec('reset role');
      const keys=(await db.query('select q.id,k.correct_option from public.questions q join private.question_answer_keys k on k.question_id=q.id where q.lesson_id=$1 and q.included_in_quiz order by q.question_number',[lesson.id])).rows;
      await asUser(db,user1);
      const attempt=await start(db,lesson.id,'finish-'+lesson.code);
      for (const key of keys) await db.query('select public.submit_answer($1,$2,$3)',[attempt,key.id,key.correct_option]);
      assert.equal((await db.query('select * from public.finish_quiz_attempt($1)',[attempt])).rows[0].score,4);
      assert.equal((await db.query('select * from public.get_quiz_attempt_review($1)',[attempt])).rows.length,4);
    }
    assert.equal(await scalar(db,'select sum(completed_lessons)::integer from public.topic_progress'),5);
  } finally { await db.close(); }
});

test('seed reruns preserve editor content, publication, access and question membership across all five subjects', async () => {
  const db=await database();
  try {
    await apply(db);
    const lessons=(await db.query('select lesson_id from public.lesson_sources order by lesson_id')).rows;
    for (const {lesson_id} of lessons) {
      await db.query("update public.lesson_content set notes_md='Edited notes',summary_md='Edited summary' where lesson_id=$1",[lesson_id]);
      await db.query("update public.lessons set title='Edited lesson',is_free=false,published=false where id=$1",[lesson_id]);
      await db.query("update public.topics set title=title||' edited',description='Edited description',published=false where id=(select topic_id from public.lessons where id=$1)",[lesson_id]);
      await db.query("update public.questions set included_in_quiz=false,published=false where lesson_id=$1 and included_in_quiz",[lesson_id]);
      await db.query(`insert into public.questions(lesson_id,question_number,prompt_md,option_a,option_b,option_c,option_d,learning_objective,published,included_in_quiz)
        values($1,999,'Editor question','A','B','C','D','Editor objective',true,true)`,[lesson_id]);
    }
    await db.exec("update public.subjects set title=title||' edited'; update public.lesson_sources set pages='Editor source correction'");
    const snapshot=async()=> {
      const result={};
      for (const table of ['subjects','topics','lessons','lesson_content','questions','lesson_sources']) {
        result[table]=(await db.query(`select to_jsonb(t) row from public.${table} t order by to_jsonb(t)::text`)).rows;
      }
      return result;
    };
    const before=await snapshot();
    await db.exec(seed); await db.exec(seed);
    assert.deepEqual(await snapshot(),before,'no catalogue fields, timestamps or new questions change on rerun');
    assert.equal(await scalar(db,"select count(*)::integer from public.questions where prompt_md='Editor question' and included_in_quiz and published"),5);
    assert.equal(await scalar(db,'select count(*)::integer from private.content_installations'),1);
  } finally { await db.close(); }
});

test('installation failure rolls back its version marker and allows a complete retry', async () => {
  const db=await database();
  try {
    const contentMigration='20261212010000_five_subject_opening_lessons.sql';
    await apply(db,migrations.filter(name=>name<contentMigration));
    // Install the function without invoking it, then force a failure mid-install.
    await db.exec(sql(contentMigration).replace('select private.install_form1_pilot_content();',''));
    await db.exec("alter table public.subjects add constraint reject_physics check(code<>'PHY')");
    await assert.rejects(db.exec(seed),/reject_physics/);
    assert.equal(await scalar(db,'select count(*)::integer from private.content_installations'),0);
    assert.equal(await scalar(db,'select count(*)::integer from public.lesson_sources'),0);
    await db.exec('alter table public.subjects drop constraint reject_physics');
    await db.exec(seed);
    assert.equal(await scalar(db,'select count(*)::integer from public.lesson_sources'),5);
    assert.equal(await scalar(db,'select count(*)::integer from private.content_installations'),1);
  } finally { await db.close(); }
});

test('recorded-answer journey: abandon, resume, complete, retry, reconnect and learner/subject isolation', async () => {
  let db=await database();
  try {
    await apply(db);
    await db.exec(`insert into auth.users(id,raw_user_meta_data) values
      ('${user1}','{"username":"pilot_one","education_level_code":"F1"}'),
      ('${user2}','{"username":"pilot_two","education_level_code":"F1"}');`);
    const lessons=(await db.query(`select s.code,l.id,t.id topic_id from public.lesson_sources src join public.lessons l on l.id=src.lesson_id
      join public.topics t on t.id=l.topic_id join public.subjects s on s.id=t.subject_id`)).rows;
    const math=lessons.find((l)=>l.code==='MAT'); const physics=lessons.find((l)=>l.code==='PHY');
    const keys=(await db.query('select q.id,k.correct_option from public.questions q join private.question_answer_keys k on k.question_id=q.id where q.lesson_id=$1 and q.included_in_quiz order by q.question_number',[math.id])).rows;
    await asUser(db,user1);
    await db.query('select public.mark_lesson_started($1)',[math.id]);
    assert.equal(await scalar(db,'select count(*)::integer from public.lesson_activity'),1);
    assert.equal(await scalar(db,'select count(*)::integer from public.lesson_progress'),0);
    const attempt=await start(db,math.id,'journey-original');
    assert.equal(await start(db,math.id,'journey-original'),attempt,'same request is idempotent');
    assert.equal(await start(db,math.id,'journey-reopened'),attempt,'abandoned quiz resumes');
    await assert.rejects(db.query('select public.finish_quiz_attempt($1)',[attempt]),/Answer every question/);
    await assert.rejects(start(db,physics.id,'journey-original'),/Request key/);
    const foreignQuestion=await scalar(db,'select id from public.questions where lesson_id=$1 limit 1',[physics.id]);
    await assert.rejects(db.query('select public.submit_answer($1,$2,$3)',[attempt,foreignQuestion,'A']),/not part/);
    const wrong=keys[0].correct_option==='A'?'B':'A';
    await db.query('select public.submit_answer($1,$2,$3)',[attempt,keys[0].id,wrong]);
    await db.query('select public.submit_answer($1,$2,$3)',[attempt,keys[0].id,keys[0].correct_option]);
    assert.equal(await scalar(db,'select count(*)::integer from public.quiz_answers'),1,'resubmitting does not replace or duplicate an answer');
    await asUser(db,user1);
    const saved=(await db.query('select * from public.get_saved_quiz_answers($1)',[attempt])).rows;
    assert.equal(saved.length,1); assert.equal(saved[0].selected_option,wrong); assert.equal(saved[0].is_correct,false);
    assert.ok(saved[0].learning_objective && saved[0].worked_solution_md);
    assert.equal(await scalar(db,'select completed_lessons from public.topic_progress where topic_id=$1',[math.topic_id]),0);
    for (const key of keys.slice(1)) await db.query('select public.submit_answer($1,$2,$3)',[attempt,key.id,key.correct_option]);
    const result=(await db.query('select * from public.finish_quiz_attempt($1)',[attempt])).rows;
    assert.equal(result[0].score,3);
    assert.deepEqual((await db.query('select * from public.finish_quiz_attempt($1)',[attempt])).rows,result);
    assert.equal(await scalar(db,'select count(*)::integer from public.lesson_progress'),1);
    assert.equal(await scalar(db,'select completed_lessons from public.topic_progress where topic_id=$1',[physics.topic_id]),0);
    const retry=await start(db,math.id,'journey-retry',attempt);
    assert.deepEqual((await db.query('select question_id from public.quiz_attempt_questions where quiz_attempt_id=$1',[retry])).rows,[{question_id:keys[0].id}]);
    assert.equal(await scalar(db,'select is_retry from public.quiz_attempts where id=$1',[retry]),true);
    await assert.rejects(db.query('select public.start_quiz_attempt($1,$2,$3)',[math.id,[keys[1].id],'forged-subset']),/exactly the missed/);
    await db.query('select public.submit_answer($1,$2,$3)',[retry,keys[0].id,keys[0].correct_option]);
    assert.equal((await db.query('select * from public.finish_quiz_attempt($1)',[retry])).rows[0].score,1);
    assert.equal(await scalar(db,'select score from public.quiz_attempts where id=$1',[attempt]),3);
    assert.equal(await scalar(db,'select count(*)::integer from public.lesson_progress'),1);
    await asUser(db,user2);
    assert.equal(await scalar(db,'select count(*)::integer from public.quiz_attempts'),0);
    assert.equal(await scalar(db,'select count(*)::integer from public.quiz_answers'),0);
    assert.equal((await db.query('select * from public.get_quiz_attempt_review($1)',[attempt])).rows.length,0);
    assert.equal((await db.query('select * from public.get_saved_quiz_answers($1)',[attempt])).rows.length,0);
    await assert.rejects(start(db,math.id,'stolen-retry',attempt),/Completed lesson result/);
    await assert.rejects(db.query('select public.finish_quiz_attempt($1)',[attempt]),/Quiz not found/);
    await assert.rejects(db.query('select public.submit_answer($1,$2,$3)',[retry,keys[0].id,'A']),/not part/);
    await assert.rejects(db.query('select * from private.question_answer_keys'),/permission denied/);
    await assert.rejects(db.query('insert into public.lesson_progress(user_id,lesson_id,topic_id,education_level_code,subject_id) values($1,$2,$3,\'F1\',(select subject_id from public.topics where id=$3))',[user2,math.id,math.topic_id]),/permission denied/);
    await db.exec('reset role');
    await assert.rejects(db.query("update public.questions set prompt_md='changed' where id=$1",[keys[0].id]),/new question version/);
    await assert.rejects(db.query("update private.question_answer_keys set correct_option=$2 where question_id=$1",[keys[0].id,wrong]),/new question version/);
    // Persist the real PostgreSQL database, close it, then recover the saved full result and retry.
    const dump=await db.dumpDataDir(); await db.close(); db=new PGlite({loadDataDir:dump});
    await asUser(db,user1);
    const recovered=(await db.query('select * from public.get_quiz_attempt_review($1)',[attempt])).rows;
    assert.equal(recovered.length,4); assert.equal(recovered.filter((answer)=>!answer.is_correct).length,1);
    assert.equal(await scalar(db,'select score from public.quiz_attempts where id=$1',[retry]),1);
    assert.equal(await scalar(db,'select completed_lessons from public.topic_progress where topic_id=$1',[math.topic_id]),1);
    assert.equal(await scalar(db,'select completed_lessons from public.topic_progress where topic_id=$1',[physics.topic_id]),0);
  } finally { await db.close(); }
});

test('upgrade preserves original accounts, answers, Numbers IDs, sample history and unverified completion', async () => {
  const db=await database();
  try {
    await apply(db,[migrations[0]]);
    await db.exec(`insert into auth.users(id) values('${user1}');
      insert into public.topics(id,title,published) values('11111111-1111-4111-8111-111111111111','[SAMPLE] Fractions',true),
      ('cccccccc-cccc-4ccc-8ccc-cccccccccccc','Numbers',true),('dddddddd-dddd-4ddd-8ddd-dddddddddddd','Fractions',true);
      insert into public.lessons(id,topic_id,title,lesson_number,is_free,published) values
      ('11111111-1111-4111-8111-111111111101','11111111-1111-4111-8111-111111111111','[SAMPLE] Parts',1,true,true),
      ('cccccccc-cccc-4ccc-8ccc-ccccccccccc1','cccccccc-cccc-4ccc-8ccc-cccccccccccc','Numbers',1,true,true);
      insert into public.lesson_content values('cccccccc-cccc-4ccc-8ccc-ccccccccccc1','Original broader Numbers notes','Original summary');
      insert into public.questions(id,lesson_id,prompt_md,option_a,option_b,option_c,option_d,correct_option,worked_solution_md,published) values
      ('11111111-1111-4111-8111-111111111201','11111111-1111-4111-8111-111111111101','Old sample','a','b','c','d','A','Old explanation',true);
      insert into public.attempts(user_id,question_id,selected_option,is_correct) values('${user1}','11111111-1111-4111-8111-111111111201','A',true);
      insert into public.lesson_progress(user_id,lesson_id) values('${user1}','11111111-1111-4111-8111-111111111101'),('${user1}','cccccccc-cccc-4ccc-8ccc-ccccccccccc1');`);
    await apply(db,migrations.slice(1));
    assert.equal(await scalar(db,'select count(*)::integer from public.attempts'),1);
    assert.equal(await scalar(db,'select count(*)::integer from public.lesson_progress'),2);
    assert.equal(await scalar(db,'select count(*)::integer from public.lesson_progress where verified_attempt_id is not null'),0);
    assert.equal(await scalar(db,"select count(*)::integer from public.topics where title='Numbers'"),1);
    assert.equal(await scalar(db,"select lesson_id from public.lesson_sources where document like '%Mathematics%'"),'cccccccc-cccc-4ccc-8ccc-ccccccccccc1');
    assert.equal(await scalar(db,'select notes_md from private.lesson_content_revisions'),'Original broader Numbers notes');
    assert.equal(await scalar(db,"select published from public.topics where title='Fractions'"),true);
    await db.exec(seed); await db.exec(seed);
    assert.equal(await scalar(db,"select published from public.topics where title='[SAMPLE] Fractions'"),false);
    await asUser(db,user1);
    assert.equal(await scalar(db,'select count(*)::integer from public.learner_profiles'),1);
    assert.equal(await scalar(db,'select count(*)::integer from public.attempts'),1);
    assert.equal(await scalar(db,'select sum(completed_lessons)::integer from public.topic_progress'),0);
    assert.equal(await scalar(db,"select count(*)::integer from public.topics where title='[SAMPLE] Fractions'"),0);
  } finally { await db.close(); }
});
