// Prepare only the additive retry migration for a verified official backup.
// This script creates reviewable SQL; it never connects to a database.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const args = process.argv.slice(2);
const option = name => args[args.indexOf(name) + 1];
const baseline = option('--schema-sha256');
if (!args.includes('--schema-sha256') || !/^[a-f0-9]{64}$/.test(baseline ?? '') || !args.includes('--output')) {
  throw new Error('Usage: node scripts/prepare-retry-upgrade.mjs --schema-sha256 <verified restore hash> --output <review SQL path>');
}
const read = path => readFileSync(new URL(path, import.meta.url), 'utf8').replaceAll('\r\n', '\n');
const schema = read('./database-schema-signature.sql').replace(/;\s*$/, '');
const snapshot = read('./database-snapshot.sql').replace(/;\s*$/, '');
const file = '20261224000000_precise_question_retries.sql';
const migration = read('../supabase/migrations/' + file);
if (migration.includes('$retry_migration$')) throw new Error('SQL delimiter collision');
const sql = `-- Official KlassMate uccycvuumjhfrxfnvyzo only, after verified backup/restore.
-- Apply this exact file locally first. Do not replay historical migrations.
begin isolation level repeatable read;
set local role postgres;
set local lock_timeout='5s';
set local statement_timeout='120s';
select pg_advisory_xact_lock(52343012);
do $guard$ begin
 if (select schema_sha256 from (${schema}) s) <> '${baseline}' then
  raise exception 'Schema differs from verified restore; stop';
 end if;
 if exists(select 1 from supabase_migrations.schema_migrations where version='20261224000000') then
  raise exception 'Retry migration already recorded; do not replay';
 end if;
 if not exists(select 1 from supabase_migrations.schema_migrations where version='20261223000000') then
  raise exception 'Expected official MVP baseline missing';
 end if;
end; $guard$;
create temporary table retry_before_snapshot on commit drop as ${snapshot};
${migration}
do $preserve$ declare after_rows jsonb; begin
 select snapshot into after_rows from (${snapshot}) s;
 if after_rows is distinct from (select snapshot from retry_before_snapshot) then
  raise exception 'Existing database records changed; retry migration rolled back';
 end if;
 if to_regprocedure('public.start_lesson_quiz(uuid,text,uuid)') is null
  or to_regprocedure('public.start_lesson_quiz(uuid,text,uuid,uuid[])') is null then
  raise exception 'Compatible quiz entry points missing';
 end if;
 if has_function_privilege('anon','public.start_lesson_quiz(uuid,text,uuid,uuid[])','EXECUTE')
  or not has_function_privilege('authenticated','public.start_lesson_quiz(uuid,text,uuid,uuid[])','EXECUTE') then
  raise exception 'Incorrect retry permissions';
 end if;
end; $preserve$;
insert into supabase_migrations.schema_migrations(version,name,statements)
values ('20261224000000','precise_question_retries',array[$retry_migration$${migration}$retry_migration$]);
notify pgrst,'reload schema';
commit;
select 'precise_retry_upgrade_committed' as result;
`;
const hash = s => createHash('sha256').update(s).digest('hex');
const output = resolve(option('--output'));
writeFileSync(output, sql);
writeFileSync(output + '.manifest.json', JSON.stringify({ projectRef: 'uccycvuumjhfrxfnvyzo', baselineSchemaSha256: baseline, file, migrationSha256: hash(migration), transactionSha256: hash(sql) }, null, 2) + '\n');
console.log('Prepared retry transaction and manifest: ' + output);
