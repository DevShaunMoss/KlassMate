# Official MVP deployment evidence — 23 December 2026

Scope: the official KlassMate application and Supabase project `uccycvuumjhfrxfnvyzo`. No hosted database, Expo project or application identity was created. KlassMate Legacy was not modified.

## Backup and restore

The existing backup at `C:\Users\ADMIN\.klassmate-backups\20261223-121225` was used. Archive SHA-256: `d7643b5eb5573d31fbadb2e2816f494a13ba60574d662325bf39f2b0a235a58d`. Its checksum matched, dump/role logs were empty, required table data was present and all streams decompressed. Roles contain no role passwords. The manual PowerShell `-f (Join-Path ...)` correction was reviewed, syntax-checked and committed as `e258888`; backups and the `.bak` file were excluded.

A temporary local QEMU 11.2.0 / Alpine 3.22.8 VM supplied PostgreSQL 17.12 and unmodified upstream Supabase Vault v0.3.1. QEMU and Alpine matched published checksums. Database forwarding bound only to `127.0.0.1`; the backup stayed protected outside Git.

The cluster used Supabase's bootstrap identity `supabase_admin` to preserve PostgreSQL 17 grantors. Only its already-created `CREATE ROLE supabase_admin` declaration was omitted from the local roles input; all attributes, settings and memberships were restored. No extension was stubbed or excluded. Full `pg_restore --exit-on-error` completed without ignored errors.

Read-only hosted comparisons matched all **57 tables**, **883 application schema/permission entries**, **16 roles**, and **25 memberships**, including Auth, private keys, public records and all platform/application migration data.

| Existing records | Preserved count |
| --- | ---: |
| Auth accounts / learner profiles | 1 / 1 |
| Original lessons / questions | 5 / 28 original IDs |
| Quiz attempts / assigned questions | 4 / 42 |
| Recorded answers / activity rows | 21 / 2 |

## Reconciliation and rehearsal

Recovered hosted version `20261211164257` has SQL SHA-256 `5880312eb863ef09434f68582e8752b094713741440dd10dea908f73747e28b9`. Its exact SQL replaced the duplicate repository `20261204000000` filename under the actual hosted version. The evidence copy and hosted ledger row remain unchanged; no baseline versions were fabricated, repaired or reverted.

The forward transaction executes only missing preview support, Integers content, the conditional Numbers import, assessment evidence, five opening lessons and explicit learner permissions. Those six scripts are recorded because they actually execute. The original foundation and learner-schema baseline are never replayed.

Pre-upgrade schema signature: `4ac7b1f31c7e279eebd722e9a6725c9e404e12e1eab55c0254577961ce373492`.

Rehearsed transaction SHA-256: `1effdff7670e8b59e7f0735f47a1eb306783dbcd31598dc1ebcdf14276e17756`.

A deliberately wrong schema signature was rejected before changes. The valid transaction committed locally with record/content-preservation assertions. Native PostgreSQL passed five-subject quizzes, incomplete-quiz rejection, resume, feedback, exact retries, separate scores, idempotent completion, private-key denial and second-learner isolation. Its fixtures were rolled back.

## Hosted result

The exact rehearsed SQL committed to the official project. Hosted schema and permissions match local post-upgrade signature `ab5480ce704323facaf2e1520e5965b99576198bea4924dc7f41cf5f99e7c692`.

The catalogue has 13 lessons and 88 questions, including every original ID. Original Numbers notes/title/summary are archived privately. Learners retain reads and their own level-update column; direct assessment writes, TRUNCATE and private-key access are denied. RLS remains enabled.

Two temporary users registered through public email signup. Hosted tests passed all five free lessons, 3/4 full results, 1/1 exact retries, saved-answer recovery in a new client, refresh, password sign-in after sign-out, persisted progress and learner isolation. Both temporary users and their assessment rows were removed using only their new IDs. Existing accounts and assessments were not edited.

Logs, manifests and detailed comparisons remain in the protected backup directory or ignored `KlassMate/tmp/`; do not commit them. See [MVP operations](MVP-OPERATIONS.md) for release configuration, dependency advisories and phone acceptance.

## Android release

[Standalone APK](https://expo.dev/artifacts/eas/QqxMo-xL673laW0oTtyd3MQpw6nNrekmrsJk0gdA-W8.apk) · [finished Expo build](https://expo.dev/accounts/shaunmosss/projects/KlassMate/builds/a99ba0d0-7f4e-46d2-9740-80a844e27232) · [successful update workflow](https://github.com/DevShaunMoss/KlassMate/actions/runs/51322616281).

Build `a99ba0d0-7f4e-46d2-9740-80a844e27232` finished successfully as an internal release APK, version `1.0.0` / code `1`, from commit `b5ce6390efe89e6681d7918317e7d3efcd1edc0c`. Android release lint and Gradle assembly passed. Existing remote keystore `RHKi9dzzRe` was reused with frozen credentials. Application code and native configuration remain identical in the subsequent main commits, which contain checkout/upload rules and evidence documentation.

The inspected upload contained 102 files / 2,117,893 uncompressed bytes, with local tooling, environment files, backups and Git metadata excluded. A large initial upload was stopped before cloud build submission; only one new Android build was consumed.

The preview update group `34efbd8d-3000-456c-bd47-1924040e5f3f` and APK share runtime `ac5fdd967a5143d45bc9f000feba99bf87d545c0`. The initial Windows/Linux fingerprint difference was exclusively `.gitignore` line endings; `.gitattributes` now guarantees the same checkout bytes without excluding native inputs from the fingerprint guard.

Post-build Expo usage confirms Free plan, 2 of 15 Android builds used, **13 remaining**, and **0 estimated charge cents** through 1 January 2027. PR #1 is merged into main. Installation and actual phone acceptance remain user actions; see the linked operations guide.
