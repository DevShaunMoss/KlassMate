# Native PostgreSQL backup investigation — 22 December 2026

Historical checkpoint, superseded by the successful [23 December restore, rehearsal and official deployment](DEPLOYMENT-2026-12-23.md). The backup, Vault compatibility and hosted rollout blockers below have been resolved.

## Completed evidence

- Reverified official KlassMate project `uccycvuumjhfrxfnvyzo` through authenticated Supabase CLI. KlassMate Legacy was not queried or changed.
- Downloaded PostgreSQL 17.12-4 Windows binaries from the EDB distribution linked by PostgreSQL.org. Archive SHA-256 matched EDB's published `a8cc32b7b87f849fe02f53a07a08f5f3fea1941bd607d347f1454e0502806a08`. `pg_dump.exe` had a valid EnterpriseDB Corporation Authenticode signature. pg_dump, pg_restore and psql reported 17.12.
- Tools are available under ignored `KlassMate/tmp/native-pg17/pgsql/bin/`. No permanent Windows service was installed.
- Started a temporary password-authenticated PostgreSQL 17.12 cluster bound only to 127.0.0.1:55439. Authenticated SQL confirmed pgcrypto, uuid-ossp and pg_stat_statements are available. The server was stopped cleanly. No hosted backup was restored into this cluster.
- Recovered remote migration `20261211164257` directly from its stored `statements`. See `supabase/history/README.md` for provenance/hash and the recovered SQL. Its normalized definition matches the repository's finish-quiz RPC repair. This evidence is outside executable migrations; the hosted ledger is unchanged.
- Captured read-only metadata for columns, functions, policies and extensions in ignored diagnostics. This is inspection evidence, not a schema-equivalence proof or a backup.
- Protected directory `C:\Users\ADMIN\.klassmate-backups\20261222-native` has inheritance disabled and only the current Windows user's explicit Full Control entry. It contains connection diagnostics and the temporary local cluster, not a verified hosted backup. Local administrative credentials are protected with Windows DPAPI. Never commit this directory.

## Remaining blockers

The CLI-generated native dump connection failed at the Supabase session pooler with `(EINVALIDUSERINFO) Invalid format for user or db_name`, despite the generated tenant-qualified CLI login and database format matching expectations. Retrying the direct database endpoint failed native hostname resolution; Windows DNS returns only an IPv6 address. Management-API queries still work, but are not a substitute for a complete pg_dump backup.

No complete logical backup was produced. Consequently no backup restore, real-data forward migration rehearsal, hosted migration, main merge or APK release has been performed. Never repair the ledger merely to bypass this condition.

The standard EDB Windows distribution lacks `supabase_vault`, installed as version 0.3.1 remotely. Hosted Vault has zero stored secrets, but that alone does not justify silently omitting the extension from a full restore. A compatible restore environment or an explicitly reviewed application-scope dependency plan is still needed. Do not claim the local server probe verifies Supabase Auth service behavior.

## Exact manual backup step

From PowerShell, using the existing official KlassMate database password from your secure records (never chat):

```powershell
Set-Location 'C:\Users\ADMIN\Desktop\Projects\Klassmate\KlassMate'
.\scripts\backup-official-database.ps1 -PostgresBin '.\tmp\native-pg17\pgsql\bin'
```

The script prompts with secure input, fixes the target to `postgres.uccycvuumjhfrxfnvyzo` on the existing session pooler, requires verified TLS, restricts the output folder, saves a full custom database archive and role definitions without role passwords, and lists/hashes the archive. Auth user records, application data, functions, policies and migration history are part of the full database dump. A successful archive listing is not restore verification. If system CA lookup fails, supply `-RootCertificate` with a trusted CA bundle obtained from the verified Supabase connection settings; do not disable verification. Inspect errors only inside the protected output directory. Do not share logs or backup files publicly. The script was syntax-checked; successful hosted execution still requires the owner's secure password input.

After a successful backup, report only its directory and success status. The next step is a compatible local restore. One supported route to investigate is an official Supabase local Linux stack via Docker Desktop/WSL2, using the current machine only, with the required extension versions. Do not create another hosted project. Alternatively supply a supported native build of every required dependency. Verify restored table/row identities, schema/functions/policies, auth and assessment history before preparing a forward migration. The original foundation contains column drops, so it must not be blindly replayed.

## Validation

`npm run check` passed content validation, TypeScript, lint, 36 unit tests and five database tests. Expo Doctor passed 20/20. Android Hermes export and git diff whitespace checks passed. These local tests do not verify hosted authentication or real-data migration safety. No paid operation, new hosted project, new Expo identity, signing change or Google Play submission occurred.
