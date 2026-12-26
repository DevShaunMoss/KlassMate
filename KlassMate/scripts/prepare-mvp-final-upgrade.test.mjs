import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { prepareMvpFinalUpgrade } from './prepare-mvp-final-upgrade.mjs';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8').replaceAll('\r\n', '\n');
const sql = name => read('../supabase/migrations/' + name).replace('create extension if not exists pgcrypto;', '');
const retryFile = '20261224000000_precise_question_retries.sql';
const freemiumFile = '20261226000000_form1_freemium_access.sql';
const baselineVersion = '20261223000000';
const retryVersion = retryFile.slice(0, 14);
const freemiumVersion = freemiumFile.slice(0, 14);
const schema = read('./database-schema-signature.sql');
const snapshot = read('./database-snapshot.sql');
async function database() {
 const db = new PGlite();
 await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
 create schema auth;
 create table auth.users(id uuid primary key,phone text,email text,raw_user_meta_data jsonb default '{}',raw_app_meta_data jsonb default '{}');
 create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
 create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb $$;
 grant usage on schema auth to anon,authenticated;
 grant execute on function auth.uid(),auth.jwt() to anon,authenticated;`);
 for (const name of readdirSync(new URL('../supabase/migrations/', import.meta.url)).filter(name => name.endsWith('.sql') && name.slice(0, 14) <= baselineVersion).sort()) await db.exec(sql(name));
 await db.exec(`create schema supabase_migrations;
 create table supabase_migrations.schema_migrations(version text primary key,name text,statements text[]);
 insert into supabase_migrations.schema_migrations values ('${baselineVersion}','official_mvp_permissions',array['existing ledger evidence must stay exact']);
 insert into auth.users(id,raw_user_meta_data) values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','{"username":"upgrade_test","education_level_code":"F1"}');`);
 const lesson = (await db.query('select lesson_id from public.lesson_sources order by lesson_id limit 1')).rows[0].lesson_id;
 const keys = (await db.query('select q.id,k.correct_option from public.questions q join private.question_answer_keys k on k.question_id=q.id where q.lesson_id=$1 and q.included_in_quiz order by q.question_number', [lesson])).rows;
 await db.exec("select set_config('request.jwt.claim.sub','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',false);set role authenticated");
 const attempt = (await db.query('select public.start_lesson_quiz($1,$2,null) id', [lesson, 'forward-upgrade-test'])).rows[0].id;
 for (const [i, key] of keys.entries()) await db.query('select public.submit_answer($1,$2,$3)', [attempt, key.id, i < 2 ? key.correct_option : key.correct_option === 'A' ? 'B' : 'A']);
 await db.query('select public.finish_quiz_attempt($1)', [attempt]);
 await db.exec('reset role');
 return db;
}
const hash = async db => (await db.query(schema)).rows[0].schema_sha256;
const rows = async db => (await db.query(snapshot)).rows[0].snapshot.filter(row => row.table !== 'supabase_migrations.schema_migrations');
const ledger = async db => (await db.query('select * from supabase_migrations.schema_migrations order by version')).rows;
const rollback = db => db.exec('rollback');

test('final MVP forward transaction rejects drift/tampering, preserves learner evidence and records only executed migrations', async () => {
 const db = await database();
 try {
  const beforeRows = await rows(db), beforeLedger = await ledger(db);
  const baselineSchemaSha256 = await hash(db);
  const prepared = prepareMvpFinalUpgrade({ baselineSchemaSha256, appliedVersions: [baselineVersion] });
  assert.deepEqual(prepared.manifest.migrations.map(m => m.file), [retryFile, freemiumFile]);
  await assert.rejects(db.exec(prepared.sql.replace(baselineSchemaSha256, '0'.repeat(64))), /Schema differs/); await rollback(db);
  const mismatchedPlan = prepareMvpFinalUpgrade({ baselineSchemaSha256, appliedVersions: [baselineVersion, retryVersion] });
  await assert.rejects(db.exec(mismatchedPlan.sql), /ledger differs/); await rollback(db);
  const tampered = prepared.sql.replace('do $preserve$', 'update public.quiz_attempts set score=0;\ndo $preserve$');
  await assert.rejects(db.exec(tampered), /Existing database records changed/); await rollback(db);
  assert.deepEqual(await rows(db), beforeRows);
  await db.exec(prepared.sql);
  assert.deepEqual(await rows(db), beforeRows, 'accounts, content, answers, scores and completion stay byte-equivalent');
  const afterLedger = await ledger(db);
  assert.deepEqual(afterLedger.filter(row => row.version === baselineVersion), beforeLedger);
  assert.deepEqual(afterLedger.map(row => row.version), [baselineVersion, retryVersion, freemiumVersion]);
  assert.equal(afterLedger.find(row => row.version === retryVersion).statements[0], read('../supabase/migrations/' + retryFile));
  assert.equal(afterLedger.find(row => row.version === freemiumVersion).statements[0], read('../supabase/migrations/' + freemiumFile));
  await assert.rejects(db.exec(prepared.sql), /Schema differs|ledger differs/); await rollback(db);
  assert.deepEqual(await ledger(db), afterLedger);
 } finally { await db.close(); }
});

test('partial retry deployment emits only freemium and preserves existing retry ledger evidence', async () => {
 const db = await database();
 try {
  await db.exec(sql(retryFile));
  await db.query('insert into supabase_migrations.schema_migrations values ($1,$2,$3)', [retryVersion, 'precise_question_retries', ['existing original retry migration evidence']]);
  const beforeLedger = await ledger(db), beforeRows = await rows(db);
  const prepared = prepareMvpFinalUpgrade({ baselineSchemaSha256: await hash(db), appliedVersions: [baselineVersion, retryVersion] });
  assert.deepEqual(prepared.manifest.migrations.map(m => m.file), [freemiumFile]);
  assert.ok(!prepared.sql.includes('-- BEGIN ' + retryFile));
  assert.ok(!prepared.sql.includes("values ('" + retryVersion + "','precise_question_retries'"));
  await db.exec(prepared.sql);
  assert.deepEqual(await rows(db), beforeRows);
  const afterLedger = await ledger(db);
  assert.deepEqual(afterLedger.filter(row => row.version !== freemiumVersion), beforeLedger);
  const currentHash = await hash(db);
  assert.throws(() => prepareMvpFinalUpgrade({ baselineSchemaSha256: currentHash, appliedVersions: [baselineVersion, retryVersion, freemiumVersion] }), /No final MVP migrations remain/);
  assert.throws(() => prepareMvpFinalUpgrade({ baselineSchemaSha256: currentHash, appliedVersions: [baselineVersion, freemiumVersion] }), /Invalid partial migration order/);
  assert.throws(() => prepareMvpFinalUpgrade({ baselineSchemaSha256: 'invalid', appliedVersions: [baselineVersion] }), /Verified restored schema/);
 } finally { await db.close(); }
});
