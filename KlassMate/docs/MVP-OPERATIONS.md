# KlassMate MVP operations

The five-subject Form 1 MVP uses the existing official application and database. Historical filenames and SQL installation identifiers containing `pilot` remain stable migration identifiers.

## Current final MVP state — 26 December 2026

The owner accepted the redesigned learner UI/UX and explicitly approved the final retry/freemium migrations plus one free consolidated EAS build. Both migrations are now deployed to the official project, with backup freshness, full native restore/rehearsal, production schema and row preservation verified. Current policy: all published F1 Mathematics free automatically; only the first published ordered lesson/quiz in each of PHY/BIO/CHE/CIV free; remaining content uses active/unexpired subscriptions. Live final checks passed in all five subjects and temporary learners were removed.

The consolidated `acceptance` build uses the official package/key and `preview` environment, with OTA disabled to keep the reviewed bundle fixed. [Download the finished consolidated APK](https://expo.dev/artifacts/eas/3ejG8pjjYVzocEswUEjNncNQT8ME_q0oUKOGoOPiqhU.apk) · [build record](https://expo.dev/accounts/shaunmosss/projects/KlassMate/builds/a8edc232-db4c-4477-85bf-672ef326a594), source `6f3b488`. Exactly one approved free build consumed; 11/15 Android builds remain, zero estimated charges. See [final release review](MVP-FINAL-RELEASE.md) and [persistent checkpoint](MVP-FINAL-CHECKPOINT.md). Do not submit another build or merge PR #2 without further approval. The dated 23 December deployment/build evidence below remains historical.

## Official identities

- Supabase: `KlassMate`, project `uccycvuumjhfrxfnvyzo`, organization `Klassmate` (`rcawdksdbrhpmxiciaot`). KlassMate Legacy is excluded.
- Expo: `@shaunmosss/KlassMate`, project `42ae4415-7f36-47b8-b820-4f1d6c69fba4`.
- Android package `com.shaunmosss.KlassMate`, name KlassMate, scheme `klassmate`. Reuse existing signing credentials, icons and splash assets.

## Database deployment

The official database was upgraded and verified on 23 December 2026; see [deployment evidence](DEPLOYMENT-2026-12-23.md). The existing backup was restored into a temporary local Linux PostgreSQL 17 environment with the real Supabase Vault 0.3.1 extension. All 57 table fingerprints, 883 application schema/permission entries, 16 roles and 25 memberships matched before migration.

The exact guarded forward transaction was rehearsed locally, including rejection of a deliberately wrong schema signature. It preserves existing accounts and assessment history, archives the original Numbers notes, adds content and removes unsafe learner table privileges. The hosted post-upgrade schema matches the rehearsal. Hosted signup/sign-in, all five quizzes, retries, refresh, sign-out/sign-in persistence and learner isolation passed. Only the two temporary test learners were removed.

The recovered `20261211164257` migration is now the canonical repository finish-quiz repair. Its hosted ledger entry was preserved. The absent historical `20261112` and `20261113` baseline ledger entries were not fabricated or repaired. **Do not run `supabase db push --include-all`, reset the official database, or replay the original foundation against it.** Fresh-install migrations and the official project's actual execution history have different baselines. Future changes require another verified backup and an explicit reviewed forward migration.

From `KlassMate/`, validate a backup with:

```powershell
./scripts/verify-database-backup.ps1 -PostgresBin <PostgreSQL-17-bin> -BackupDirectory <protected-backup-directory>
```

`database-snapshot.sql`, `database-schema-signature.sql` and `database-roles.sql` are read-only comparison queries; they return fingerprints or metadata, never learner values or password hashes. `prepare-official-upgrade.mjs` prepares this release's transaction for its exact pre-upgrade schema and refuses replay against the deployed MVP. `verify-restored-mvp.sql` runs only in a local database named `klassmate_rehearsal` and rolls back its fixtures. `verify-hosted-mvp.mjs --run` explicitly creates and removes two temporary learners in the official project, keeping administrative credentials in memory. Never schedule it or invoke it automatically from CI.

## APK and updates

The EAS `preview` profile creates a standalone internal APK using the official identity, `preview` environment and `preview` update channel. Only `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` belong in the app environment. Release validation requires the official backend and a publishable key. Never package an administrative key.

Both public variables are configured in EAS preview. GitHub environment `preview` is restricted to `main` and contains the same variables plus an account-scoped Expo token with VIEW/RUN/PUBLISH permissions. RUN is required to read the EAS preview environment; the token was tested for that access. It expires on **23 March 2027**; rotate its environment secret before then. Its value was transferred directly into GitHub's encrypted secret storage.

`Validate KlassMate MVP` runs checks for pull requests and main changes. `Publish KlassMate preview update` is manual and main-only; it runs checks before publishing an Android update. In GitHub Actions choose that workflow, Run workflow, main. It does not migrate the database or start a paid build.

Before building, verify free allowance using `npx eas-cli@28.5.0 account:usage shaunmosss --json`. On 23 December, 1 of 15 free Android builds had been used before this release. Build with:

```sh
npx eas-cli@28.5.0 build --platform android --profile preview --freeze-credentials
```

Repository-root `.easignore` excludes local tools, dependencies, environment files, backups and database/review material from upload. Inspect any changed upload rules using `eas build:inspect --platform android --profile preview --stage archive --output <new-local-directory>` before submitting a build.

Do not replace signing credentials, purchase credits, upgrade the account or submit to Google Play. Monitor until FINISHED, then use the build's installation page. The [official Expo builds page](https://expo.dev/accounts/shaunmosss/projects/KlassMate/builds) lists release artifacts.

Fingerprint runtime policy admits compatible updates. Repository `.gitattributes` keeps the app's fingerprinted `.gitignore` at CRLF on Windows and Linux; an Expo fingerprint comparison confirmed that line endings were the only difference between the initial build/update hashes. Do not remove this rule without planning a new runtime. Updates normally download on launch and activate after a subsequent restart. Native dependency, permission, plugin or SDK changes require a new APK.

## Phone acceptance

The 23 December standalone release is ready: [download the KlassMate APK](https://expo.dev/artifacts/eas/QqxMo-xL673laW0oTtyd3MQpw6nNrekmrsJk0gdA-W8.apk) or open its [Expo build page](https://expo.dev/accounts/shaunmosss/projects/KlassMate/builds/a99ba0d0-7f4e-46d2-9740-80a844e27232). Build status is FINISHED. It uses the existing keystore, official package and preview channel. The tested GitHub update has the same runtime fingerprint. After this build, Expo reports **13 of 15 Android builds remaining** and **zero estimated charges** for the period ending 1 January 2027.

Open the successful build link on Android, download the APK, allow installation from your browser when prompted, and install KlassMate. Existing installations require the same signing key. Launch from the icon. Internet is required for Supabase; Expo Go, Metro and a running computer are unnecessary.

1. Create an account or sign in with the existing email/password account, then select Form 1.
2. Open the free opening lessons for Mathematics, Physics, Biology, Chemistry and Civic Education.
3. Start a four-question quiz, answer once, leave and resume. Starting alone must not complete the lesson.
4. Miss one answer, finish, inspect the saved 3/4 result, then retry the missed question. Its 1/1 result must stay separate.
5. Force-close/reopen and sign out/in; verify subject results and progress remain saved.
6. Check scrolling, keyboard, Android Back and small-screen reading. Another account must not see the first account's progress.

The actual phone still needs this acceptance check. Hosted/API tests do not establish visual quality or teacher/learner acceptance. Original syllabus-aligned content awaits teacher review.

## Validation and dependency limits

Release validation covers generated content, TypeScript, lint, 36 unit tests, six executable database tests, native PostgreSQL restore/rehearsal, hosted Auth/quiz tests, Expo Doctor and Android Hermes export. Nonbreaking dependency fixes removed the critical audit finding. npm still reports 14 transitive upstream tooling advisories (12 high, 2 moderate, principally `plist` and `minimatch` chains). Do not use `npm audit fix --force`: its proposed Expo downgrade crosses SDK majors. Review compatible upstream fixes separately.
