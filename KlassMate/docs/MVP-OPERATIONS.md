# KlassMate MVP operations

This is the official five-subject Form 1 MVP, using the existing KlassMate application and database. Historical filenames and SQL installation version identifiers containing `pilot` remain stable to preserve migration history and regression coverage; they do not represent another application.

## Verified identities

- Supabase: `KlassMate`, reference `uccycvuumjhfrxfnvyzo`, organization `Klassmate` (`rcawdksdbrhpmxiciaot`), verified through the authenticated CLI. KlassMate Legacy is excluded.
- Expo: `@shaunmosss/KlassMate`, project `42ae4415-7f36-47b8-b820-4f1d6c69fba4`.
- Android package: `com.shaunmosss.KlassMate`; name KlassMate; scheme `klassmate`. Existing icons and splash assets are retained. Signing credentials must be reused.

## Database safety checkpoint

Read-only inspection on 22 December 2026 found 1 auth account, 4 quiz attempts, 21 quiz answers, 5 lessons and 28 questions. No learner data was changed. The remote ledger contains only `20261211164257` (`fix_finish_quiz_attempt_learner_id_ambiguity`), while the repository has eight migrations. The dry run stopped with `DbPushMissingLocalError`. Do not mark that migration reverted or replay the foundation against this existing schema.

The schema backup attempt failed because neither Docker nor Podman is available. No verified database backup exists from this task. Consequently hosted migrations and main integration are blocked. Before proceeding: provide Docker Desktop/Podman or a supported PostgreSQL 17 dump tool; take a protected complete logical backup including auth/public/private data and migration history; verify a local restore; compare the actual schema and stored remote migration with the repository; create and rehearse an explicit forward upgrade against that restored database. Compare account, answer, attempt and content IDs/counts and editor settings before/after. Never reset the hosted database or disable RLS. Keep backups outside Git and restrict filesystem access. The ignored `tmp/mvp-review/` contains schema metadata and diagnostics, not a complete backup.

## Android build and updates

The `preview` EAS profile produces a standalone internal APK, using the official identity, EAS preview environment and `preview` update channel. No separate app variant or database-reference environment variable is required. Set only `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in EAS preview to the official project's public settings. Never use a service-role key. Release builds validate these settings after dependency installation. No Google Play submission is configured by this workflow.

After database safety and compatibility have passed, verify the current free allowance and run `npx eas-cli@28.5.0 build --platform android --profile preview --freeze-credentials`. Monitor it to completion. Do not replace signing credentials, upgrade the account or purchase credits. The installation URL is available only after a successful build.

The manual `.github/workflows/preview-update.yml` publishes Android updates from `main` only. Create GitHub environment `preview`, restrict it to main, store `EXPO_TOKEN` in its Secrets through the secure UI, and add variables with the two public Supabase settings. Configure the same settings in EAS preview. This workflow becomes available after safe integration into main; do not merge while database safety is blocked. It runs the complete checks and validates the official backend before publishing. It never runs on each commit. In Actions, choose Publish KlassMate preview update, Run workflow, main.

The fingerprint runtime policy prevents incompatible updates from loading. Compatible JS/assets download on launch and are normally used on a subsequent restart. Changes to native dependencies, Expo/React Native, permissions, native plugins or app identity require a new APK. Database updates remain separately reviewed operations.

## Phone installation and acceptance checks

Open the completed build's installation link on Android, download the APK, allow installation from your browser when prompted, and install KlassMate. Existing installations require the same signing key. Open the launcher icon; Expo Go, Metro and a running computer are unnecessary. Internet is required for the hosted service.

Create an account, confirm email if required, then sign in and choose Form 1. For each of Mathematics, Physics, Biology, Chemistry and Civic Education: open its published free opening lesson, read objectives/content, start its four-question quiz, leave and resume, deliberately miss one question, finish and inspect feedback, retry missed questions, and check the full versus retry scores. Starting alone must not mark completion. Close/reopen and sign out/in to verify progress persists. Use a second learner to verify isolation. Check keyboard, back navigation and scrolling on the phone. Genuine Numbers/Integers content and retired sample history must remain preserved.

Local database tests use PGlite with simulated Supabase identity. They do not establish hosted Auth or device correctness. Until the database upgrade is verified, a build alone is not a working MVP release.

## Latest validation and release status

On 22 December 2026, `npm run check` passed content validation, TypeScript, lint, 36 unit tests and five database tests. Expo Doctor passed 20/20, Android Hermes export succeeded, and `git diff --check` passed. The authenticated EAS CLI created the official `preview` channel/branch and configured both public Supabase variables in the preview environment. The current Free allowance shows 1 of 15 Android builds used. No new APK was started because hosted database compatibility remains blocked. Existing signing credentials were not modified. No database migrations, Google Play submissions, paid operations or main-branch merges were performed.

Native PostgreSQL investigation: see [NATIVE-BACKUP-CHECKPOINT.md](NATIVE-BACKUP-CHECKPOINT.md). Trusted 17.12 client/server tools now run locally, but the CLI-generated pooler credentials failed and the direct endpoint could not resolve through libpq. Secure interactive backup tooling is available. A full backup and compatible restore are still unverified, so the release gate remains closed.
