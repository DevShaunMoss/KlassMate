# Official MVP backup and migration status

26 December 2026. Scope: official KlassMate Supabase project `uccycvuumjhfrxfnvyzo` only. KlassMate Legacy is excluded.

## Approved production result — 26 December 2026

The owner approved the exact reviewed transaction and one free EAS build. Backup freshness was rechecked immediately before deployment: all 60 live table fingerprints, baseline schema, ledger and SQL checksums matched. Both migrations applied successfully to official KlassMate; production schema matches the rehearsed `857caea3867ceb6ebfcba79b5285243dcc03bf4aecc6e51a89407fa25056012b`. All 59 non-ledger tables remained unchanged; exactly two ledger rows were added. Live final access/quiz/subset/retry/persistence/privacy checks passed across all five subjects, and temporary learners were removed. No content or existing learner records were changed.

## Restore rehearsal result

The owner successfully created a fresh protected backup at `C:\Users\ADMIN\.klassmate-backups\20261226-150110`. Independent archive verification passed: SHA-256 `bf869e5133ffde667c878c70a4b32741b5752c7380731fa1fd5a5d41730459ab`, empty dump/role error logs, required archived table data, password-free role definitions, readable catalogue and complete stream decompression.

Full native PostgreSQL 17.12 / real Supabase Vault 0.3.1 restore rehearsal **passed**. The complete archive restored with `--exit-on-error`, without exclusions or substitutes. All 60 table fingerprints, 724 application schema/permission entries, 16 roles and 25 memberships match the official read-only snapshots. The initial comparison helper treated JSON key order as a difference; semantic deep comparison confirmed identical values and the schema SHA-256 matched exactly. No production settings or data were changed.

The earlier automatic password-authentication attempt failed and was stopped. The successful owner-created backup supersedes that earlier credential blocker; a new backup is not currently requested.

## Backup procedure for future refreshes

Enter the current official database password only at the local secure PowerShell prompt. Do not paste it into chat, a command argument, a committed file or a log.

```powershell
cd C:\Users\ADMIN\Desktop\Projects\Klassmate\KlassMate
.\scripts\backup-official-database.ps1 -PostgresBin .\tmp\native-pg17\pgsql\bin -RootCertificate C:\Users\ADMIN\Desktop\Projects\Klassmate\KlassMate\tmp\design-review\supabase-ca.crt
```

The script uses only the official project pooler identity, protects the backup directory with the current Windows user's ACL, takes a complete custom archive and password-free role backup, and records a SHA-256 checksum. It keeps the entered password in process memory and restores the prior environment afterwards. If authentication or any backup stage fails, stop and review the protected log; do not reset credentials or weaken TLS automatically.

After successful completion, supply the protected backup directory path. Verify its checksum, required table data, complete archive decompression and password-free role definitions with `scripts/verify-database-backup.ps1`. Then perform a complete local PostgreSQL 17 restore with the actual Supabase Vault extension and compare every table fingerprint, application schema/permission signature and role/membership snapshot against the official database. No production migration may run until these checks pass.

## Existing local verification tools

- PostgreSQL 17 client tools: ignored `tmp/native-pg17/pgsql/bin/`.
- Previously verified QEMU/Alpine and Vault source: ignored `tmp/local-linux/` and the protected backup inputs. These support a local restore without creating another hosted project.
- Read-only comparison queries: `scripts/database-snapshot.sql`, `scripts/database-schema-signature.sql`, `scripts/database-roles.sql`.
- Backup verification script: `scripts/verify-database-backup.ps1`.
- Consolidated forward-SQL preparation: `scripts/prepare-mvp-final-upgrade.mjs`. Supply the verified restored schema SHA-256 and actual comma-separated applied ledger versions. It emits only missing precise-retry and Form 1 freemium migrations, checks the reviewed schema and ledger state, verifies unchanged full row fingerprints before adding only newly executed ledger versions, and produces a transaction checksum manifest. It never connects to production. Existing `scripts/prepare-retry-upgrade.mjs` remains available for retry-only review.
- Nonsensitive status receipt: ignored `tmp/design-review/final-backup-blocker.json`. Protected connection logs and backup paths remain outside the repository.

## Approval gates

The owner requires explicit approval before applying production migrations, consuming the consolidated EAS build, or merging PR #2. Backup/restore success is a prerequisite to migration approval, not a replacement for it. Do not use `db reset`, replay historical foundation migrations, or run `db push --include-all` against the official project. Deploy only the reviewed forward migration set after approval. Preserve learner accounts, original answers/scores, progress, completion records and content.


## Exact local migration rehearsal — passed

The combined transaction executed only against the disposable `klassmate_rehearsal` database. Both missing migration versions committed locally. Existing learner/content/platform rows in all 59 non-ledger tables stayed byte-for-byte equivalent under canonical row fingerprints; every pre-existing ledger entry was preserved and exactly two ledger rows were added.

- Verified baseline schema SHA-256: `ab5480ce704323facaf2e1520e5965b99576198bea4924dc7f41cf5f99e7c692`.
- Rehearsed transaction SHA-256: `16851d7271ebd2bc85eb44de4fe06db29000da9c8a5f03b8f9d29d8489142cbd`.
- Expected post-migration schema SHA-256: `857caea3867ceb6ebfcba79b5285243dcc03bf4aecc6e51a89407fa25056012b`.
- Reviewed SQL/manifest: protected backup directory `mvp-final-forward.sql` / `.manifest.json`.
- Existing three-argument/five-subject quiz, missed retry, saved history, completion and privacy checks passed before and after the local migration.
- `scripts/verify-restored-final-mvp.sql` passed future Mathematics with expired subscription, later-topic lesson-one premium denial in all four other subjects despite raw free flags, active-subscriber access, exact one-question and full-missed retries, unchanged original 2/4 history after 2/2 retry and one completion. All fixtures rolled back.
- Evidence: ignored `tmp/design-review/final-restore-comparison.json`, `final-native-rehearsal-receipt.json`, native SQL outputs and protected restore logs.

Production migrations are **applied and verified** after the approved immediate freshness recheck; see the current result above. The consolidated free EAS build is finished and PR #2 remains unmerged. Future migrations require renewed backup/freshness verification, rehearsal and approval; unexpected changes require a refreshed backup/rehearsal.
