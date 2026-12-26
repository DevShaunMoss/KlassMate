// Emits reviewed forward SQL only. It never connects to a database.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const projectRef = 'uccycvuumjhfrxfnvyzo';
const baselineVersion = '20261223000000';
const files = [
  '20261224000000_precise_question_retries.sql',
  '20261226000000_form1_freemium_access.sql',
];
const read = path => readFileSync(new URL(path, import.meta.url), 'utf8').replaceAll('\r\n', '\n');
const digest = value => createHash('sha256').update(value).digest('hex');

export function prepareMvpFinalUpgrade({ baselineSchemaSha256, appliedVersions }) {
  if (!/^[a-f0-9]{64}$/.test(baselineSchemaSha256 ?? '') || !Array.isArray(appliedVersions) ||
      appliedVersions.some(version => !/^\d{14}$/.test(version)) || !appliedVersions.includes(baselineVersion)) {
    throw new Error('Verified restored schema hash and actual applied migration versions including the official MVP baseline are required.');
  }
  const versions = new Set(appliedVersions);
  if (versions.has(files[1].slice(0, 14)) && !versions.has(files[0].slice(0, 14))) {
    throw new Error('Invalid partial migration order: freemium requires precise retries.');
  }
  const pending = files.filter(file => !versions.has(file.slice(0, 14)));
  if (!pending.length) throw new Error('No final MVP migrations remain; do not replay.');
  const schema = read('./database-schema-signature.sql').replace(/;\s*$/, '');
  const snapshot = read('./database-snapshot.sql').replace(/;\s*$/, '');
  const manifest = {
    projectRef, baselineSchemaSha256,
    reviewedAppliedVersions: [...versions].sort(),
    migrations: pending.map(file => ({ file, version: file.slice(0, 14), sha256: digest(read('../supabase/migrations/' + file)) })),
  };
  let sql = `-- Official KlassMate ${projectRef} only. Requires explicit production approval.
-- Generate after fresh backup verification and full native restore comparison.
-- Rehearse this exact SQL locally before requesting production approval.
-- Execute only the missing reviewed migrations; never replay historical foundations.
begin isolation level repeatable read;
set local role postgres;
set local lock_timeout='5s';
set local statement_timeout='120s';
select pg_advisory_xact_lock(52343012);
do $guard$ begin
 if (select schema_sha256 from (${schema}) s) <> '${baselineSchemaSha256}' then
  raise exception 'Schema differs from verified restore; stop';
 end if;
 if not exists(select 1 from supabase_migrations.schema_migrations where version='${baselineVersion}') then
  raise exception 'Expected official MVP baseline missing';
 end if;
${files.map(file => {
    const version = file.slice(0, 14);
    return ` if exists(select 1 from supabase_migrations.schema_migrations where version='${version}') <> ${versions.has(version) ? 'true' : 'false'} then
  raise exception 'Migration ledger differs from reviewed plan (${version}); stop';
 end if;`;
  }).join('\n')}
end; $guard$;
create temporary table mvp_final_before_snapshot on commit drop as ${snapshot};
`;
  for (const file of pending) {
    const migration = read('../supabase/migrations/' + file);
    if (migration.includes('$mvp_final_migration$')) throw new Error('SQL delimiter collision');
    sql += `\n-- BEGIN ${file}\n${migration}\n-- END ${file}\n`;
  }
  // Check all records, including existing migration statements, before adding ledger rows.
  sql += `
do $preserve$ declare after_rows jsonb; begin
 select snapshot into after_rows from (${snapshot}) s;
 if after_rows is distinct from (select snapshot from mvp_final_before_snapshot) then
  raise exception 'Existing database records changed; entire MVP upgrade rolled back';
 end if;
 if to_regprocedure('public.start_lesson_quiz(uuid,text,uuid)') is null
  or to_regprocedure('public.start_lesson_quiz(uuid,text,uuid,uuid[])') is null
  or to_regprocedure('public.get_lesson_access(uuid[])') is null then
  raise exception 'Compatible learner entry points missing';
 end if;
 if has_function_privilege('anon','public.start_lesson_quiz(uuid,text,uuid,uuid[])','EXECUTE')
  or has_function_privilege('anon','public.get_lesson_access(uuid[])','EXECUTE')
  or not has_function_privilege('authenticated','public.start_lesson_quiz(uuid,text,uuid,uuid[])','EXECUTE')
  or not has_function_privilege('authenticated','public.get_lesson_access(uuid[])','EXECUTE') then
  raise exception 'Incorrect learner function permissions';
 end if;
end; $preserve$;
`;
  for (const file of pending) {
    const migration = read('../supabase/migrations/' + file);
    sql += `insert into supabase_migrations.schema_migrations(version,name,statements)
values ('${file.slice(0, 14)}','${file.slice(15, -4)}',array[$mvp_final_migration$${migration}$mvp_final_migration$]);\n`;
  }
  sql += `notify pgrst,'reload schema';
commit;
select 'mvp_final_upgrade_committed' as result;
`;
  return { sql, manifest: { ...manifest, transactionSha256: digest(sql) } };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const args = process.argv.slice(2);
  const option = name => args[args.indexOf(name) + 1];
  if (!args.includes('--schema-sha256') || !args.includes('--applied-versions') || !args.includes('--output')) {
    throw new Error('Usage: node scripts/prepare-mvp-final-upgrade.mjs --schema-sha256 <verified restore hash> --applied-versions <comma-separated actual ledger versions> --output <review SQL path>');
  }
  const { sql, manifest } = prepareMvpFinalUpgrade({
    baselineSchemaSha256: option('--schema-sha256'), appliedVersions: option('--applied-versions').split(',').filter(Boolean),
  });
  const output = resolve(option('--output'));
  writeFileSync(output, sql);
  writeFileSync(output + '.manifest.json', JSON.stringify(manifest, null, 2) + '\n');
  console.log(`Prepared ${manifest.migrations.length} missing MVP migration(s) and manifest: ${output}`);
}
