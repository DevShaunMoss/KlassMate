# Official MVP backup and migration status

26 December 2026. Scope: official KlassMate Supabase project `uccycvuumjhfrxfnvyzo` only. KlassMate Legacy is excluded.

## Current result

A fresh backup connection was attempted using the official session pooler, database-password authentication and `sslmode=verify-full` with the documented Supabase CA certificate. TLS verification succeeded, but database authentication failed (`password authentication failed for user postgres`). The available secure local credential source did not provide a usable single database password. Further credential attempts were stopped.

No fresh archive was created, so archive verification and full native restore verification have **not** passed. No production migration, content update, account change, EAS build or merge was performed by this backup task. Previous backups are retained but do not satisfy the fresh-backup requirement for the current deployment.

## Secure next step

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
