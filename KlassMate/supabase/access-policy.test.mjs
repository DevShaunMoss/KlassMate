import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import { PGlite } from '@electric-sql/pglite';

const policy = '20261226000000_form1_freemium_access.sql';
const user = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const otherLevelUser = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const scalar = async (db, text, args = []) => Object.values((await db.query(text, args)).rows[0])[0];
async function asUser(db, id, role = 'authenticated') {
  await db.exec('reset role');
  await db.query("select set_config('request.jwt.claim.sub',$1,false)", [id ?? '']);
  await db.exec(`set role ${role}`);
}
async function database() {
  const db = new PGlite();
  await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth;
    create table auth.users(id uuid primary key,phone text,email text,raw_user_meta_data jsonb default '{}',raw_app_meta_data jsonb default '{}');
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb $$;
    grant usage on schema auth to anon,authenticated;
    grant execute on function auth.uid(),auth.jwt() to anon,authenticated;`);
  for (const file of readdirSync(new URL('./migrations/', import.meta.url)).filter(f => f.endsWith('.sql') && f !== policy).sort()) {
    await db.exec(readFileSync(new URL('./migrations/' + file, import.meta.url), 'utf8').replace('create extension if not exists pgcrypto;', ''));
  }
  return db;
}
async function lessonFixture(db, subjectId, level, published = true) {
  const topicId = randomUUID(), lessonId = randomUUID(), questionId = randomUUID();
  await db.query('insert into public.topics(id,education_level_code,subject_id,title,sort_order,published) values($1,$2,$3,$4,500,$5)', [topicId, level, subjectId, 'Future topic ' + topicId, published]);
  // A later topic's lesson 1 must not become another free opening lesson.
  await db.query('insert into public.lessons(id,topic_id,title,lesson_number,is_free,published) values($1,$2,$3,1,false,$4)', [lessonId, topicId, 'Future lesson ' + lessonId, published]);
  await db.query('insert into public.lesson_content(lesson_id,notes_md,summary_md) values($1,$2,$3)', [lessonId, 'Approved fixture notes', 'Fixture summary']);
  await db.query("insert into public.questions(id,lesson_id,question_number,prompt_md,option_a,option_b,option_c,option_d,learning_objective,published,included_in_quiz) values($1,$2,1,'Fixture question','One','Two','Three','Four','Fixture skill',true,true)", [questionId, lessonId]);
  await db.query("insert into private.question_answer_keys(question_id,correct_option,worked_solution_md) values($1,'A','Fixture explanation')", [questionId]);
  return { topicId, lessonId, questionId };
}
async function snapshot(db) {
  const tables = (await db.query("select schemaname,tablename from pg_tables where schemaname in ('auth','public','private') order by 1,2")).rows;
  const rows = [];
  for (const { schemaname, tablename } of tables) rows.push({ table: `${schemaname}.${tablename}`, data: (await db.query(`select to_jsonb(t) value from ${schemaname}.${tablename} t order by to_jsonb(t)::text`)).rows });
  return rows;
}

test('Form 1 policy preserves records and enforces free Mathematics, one opening lesson and subscriptions end to end', async () => {
  const db = await database();
  try {
    const subjects = (await db.query('select id,code from public.subjects order by code')).rows;
    const fixtures = new Map();
    for (const subject of subjects) fixtures.set(subject.code, await lessonFixture(db, subject.id, 'F1'));
    const math = subjects.find(s => s.code === 'MAT');
    const draft = await lessonFixture(db, math.id, 'F1', false);
    const f2 = await lessonFixture(db, math.id, 'F2');
    await db.exec(`insert into auth.users(id,raw_user_meta_data) values
      ('${user}','{"username":"policy_learner","education_level_code":"F1"}'),
      ('${otherLevelUser}','{"username":"policy_other","education_level_code":"F2"}');`);
    await db.query("insert into public.subscriptions(user_id,status) values($1,'inactive')", [user]);
    // Legacy/manual is_free cannot bypass the four-subject policy.
    await db.query('update public.lessons set is_free=true where id=$1', [fixtures.get('PHY').lessonId]);
    const before = await snapshot(db);
    await db.exec(readFileSync(new URL('./migrations/' + policy, import.meta.url), 'utf8'));
    assert.deepEqual(await snapshot(db), before, 'policy migration changes no accounts, content, flags or assessment evidence');

    await asUser(db, null, 'anon');
    await assert.rejects(db.query('select * from public.get_lesson_access($1)', [[fixtures.get('MAT').lessonId]]), /permission denied/);
    await assert.rejects(db.query('select count(*)::integer from public.lesson_content'), /permission denied/);
    await asUser(db, user);
    const start = (id, key, parent = null, subset) => scalar(db, subset ? 'select public.start_lesson_quiz($1,$2,$3,$4)' : 'select public.start_lesson_quiz($1,$2,$3)', subset ? [id, key, parent, subset] : [id, key, parent]);
    for (const { lessonId, questionId } of fixtures.values()) {
      const access = (await db.query('select * from public.get_lesson_access($1)', [[lessonId]])).rows[0];
      const isMath = lessonId === fixtures.get('MAT').lessonId;
      assert.equal(access.is_free, isMath);
      assert.equal(access.can_access, isMath);
      assert.equal(await scalar(db, 'select count(*)::integer from public.lesson_content where lesson_id=$1', [lessonId]), isMath ? 1 : 0);
      assert.equal(await scalar(db, 'select count(*)::integer from public.questions where id=$1', [questionId]), isMath ? 1 : 0);
      if (!isMath) {
        await assert.rejects(start(lessonId, 'denied-' + lessonId), /Lesson unavailable/);
        await assert.rejects(db.query('select public.mark_lesson_started($1)', [lessonId]), /Lesson unavailable/);
      }
    }
    const opening = (await db.query(`select src.lesson_id,s.code from public.lesson_sources src join public.lessons l on l.id=src.lesson_id join public.topics t on t.id=l.topic_id join public.subjects s on s.id=t.subject_id`)).rows;
    assert.equal(opening.length, 5);
    for (const { lesson_id } of opening) {
      assert.equal((await db.query('select * from public.get_lesson_access($1)', [[lesson_id]])).rows[0].is_free, true);
      assert.equal(await scalar(db, 'select count(*)::integer from public.lesson_content where lesson_id=$1', [lesson_id]), 1);
    }
    assert.equal((await db.query('select * from public.get_lesson_access($1)', [[draft.lessonId, f2.lessonId]])).rows.length, 0);
    await assert.rejects(start(draft.lessonId, 'draft-math'), /Lesson unavailable/);
    await assert.rejects(start(f2.lessonId, 'wrong-level'), /Lesson unavailable/);
    await db.exec('reset role');
    await db.query("update public.subscriptions set status='expired',active_until=now()-interval '1 day' where user_id=$1", [user]);
    await asUser(db, user);
    const futureMath = fixtures.get('MAT');
    const attempt = await start(futureMath.lessonId, 'future-math-full');
    await db.query("select public.submit_answer($1,$2,'B')", [attempt, futureMath.questionId]);
    assert.equal((await db.query('select * from public.finish_quiz_attempt($1)', [attempt])).rows[0].score, 0);
    const original = (await db.query('select * from public.get_quiz_attempt_review($1)', [attempt])).rows;
    const retry = await start(futureMath.lessonId, 'future-math-subset', attempt, [futureMath.questionId]);
    await db.query("select public.submit_answer($1,$2,'A')", [retry, futureMath.questionId]);
    assert.equal((await db.query('select * from public.finish_quiz_attempt($1)', [retry])).rows[0].score, 1);
    assert.deepEqual((await db.query('select * from public.get_quiz_attempt_review($1)', [attempt])).rows, original);
    assert.equal(await scalar(db, 'select score from public.quiz_attempts where id=$1', [attempt]), 0);
    assert.equal(await scalar(db, 'select count(*)::integer from public.lesson_progress where lesson_id=$1', [futureMath.lessonId]), 1);

    for (const status of ['inactive', 'pending', 'cancelled', 'expired']) {
      await db.exec('reset role'); await db.query('update public.subscriptions set status=$1,active_until=null where user_id=$2', [status, user]); await asUser(db, user);
      await assert.rejects(start(fixtures.get('PHY').lessonId, 'status-' + status), /Lesson unavailable/);
    }
    await db.exec('reset role');
    await db.query("update public.subscriptions set status='active',active_until=now()-interval '1 day' where user_id=$1", [user]);
    await asUser(db, user);
    await assert.rejects(start(fixtures.get('PHY').lessonId, 'active-expired-date'), /Lesson unavailable/);
    await db.exec('reset role');
    await db.query("update public.subscriptions set status='active',active_until=now()+interval '1 day' where user_id=$1", [user]);
    await asUser(db, user);
    let premiumAttempt;
    for (const code of ['PHY', 'BIO', 'CHE', 'CIV']) {
      const f = fixtures.get(code);
      assert.equal((await db.query('select * from public.get_lesson_access($1)', [[f.lessonId]])).rows[0].can_access, true);
      assert.equal(await scalar(db, 'select count(*)::integer from public.lesson_content where lesson_id=$1', [f.lessonId]), 1);
      const id = await start(f.lessonId, 'subscriber-' + code);
      if (code === 'PHY') premiumAttempt = id;
      else {
        await db.query("select public.submit_answer($1,$2,'A')", [id, f.questionId]);
        await db.query('select public.finish_quiz_attempt($1)', [id]);
      }
    }
    await db.exec('reset role'); await db.query("update public.subscriptions set status='expired' where user_id=$1", [user]); await asUser(db, user);
    await assert.rejects(db.query("select public.submit_answer($1,$2,'A')", [premiumAttempt, fixtures.get('PHY').questionId]), /not part/);
    await assert.rejects(start(fixtures.get('CHE').lessonId, 'expired-full'), /Lesson unavailable/);
    const completed = (await db.query("select id from public.quiz_attempts where lesson_id=$1 and status='completed'", [fixtures.get('CHE').lessonId])).rows[0].id;
    assert.equal((await db.query('select * from public.get_quiz_attempt_review($1)', [completed])).rows.length, 1, 'historical evidence remains readable after subscription expiry');
    await assert.rejects(start(fixtures.get('CHE').lessonId, 'expired-retry', completed, [fixtures.get('CHE').questionId]), /Lesson unavailable/);
    await asUser(db, otherLevelUser);
    assert.equal((await db.query('select * from public.get_lesson_access($1)', [[futureMath.lessonId]])).rows.length, 0);
    assert.equal(await scalar(db, 'select count(*)::integer from public.quiz_attempts where id=$1', [attempt]), 0);
    await assert.rejects(start(futureMath.lessonId, 'other-level-math'), /Lesson unavailable/);
  } finally { await db.close(); }
});
