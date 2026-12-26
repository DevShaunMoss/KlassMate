# Approved native design implementation

The owner has physically tested and accepted the MVP UI/UX (reported 26 December 2026). Final launcher/startup branding, Form 1 freemium policy and content-ingestion preparation are tracked in [the persistent checkpoint](MVP-FINAL-CHECKPOINT.md). The owner subsequently approved the reviewed production migrations and exactly one free consolidated APK build; both migrations are deployed/verified and the APK is finished. PR #2 remains draft/unmerged, requiring separate approval.

For the current consolidated APK download, explicit permission to use the unified official backend, and migration/build evidence, see [Android acceptance testing](ANDROID-ACCEPTANCE-TESTING.md). The report below is historical: it records the original 24 December implementation run and its then-outstanding blockers. Current checkpoints supersede those historical statuses and the former isolated-hosted-project recommendation; one official hosted database is retained.

24 December 2026 · local branch `codex/approved-native-design`

The approved learner experience is implemented in the existing Expo Router / React Native application. Production release and full visual acceptance are **not complete**. The application checks and Android JavaScript export pass; interactive verification is limited by the local preview and Android environment described below.

## Scope and design review

- Verified remote: `https://github.com/DevShaunMoss/KlassMate.git`. App root: `KlassMate/`. KlassMate Legacy was not modified.
- Read the complete extracted `PROMPT.md` and inspected all 58 states in `Design-reference.html` before implementation. The handoff remains outside the repository.
- Implemented native views, text, inputs, scroll views, buttons, Lucide outlines and SVG progress rings. No WebView, screenshot UI, simulated login, sample learner account, demonstration subscription, score or extra curriculum was added to the application.
- Centralised the specified light/dark palette, Plus Jakarta Sans weights, 12–14 dp corners, 46 dp icon buttons, responsive side insets, shared rows and Learn / Progress / Account navigation. Existing artwork and mathematical content rendering are reused.
- Existing identity, Expo project, update channel, signing configuration, Supabase backend, account eligibility, RLS and assessment evidence remain in place. The pre-existing untracked `supabase/production_publish_topic_1_1_numbers.sql` was left untouched.

## Coverage by reference group

| References | Implementation | Verification / difference |
| --- | --- | --- |
| A01–A02 | Email login, registration, labelled editable fields, independent password visibility, username/level validation, confirmation-email state, session restoration, busy/error recovery, native Back to login. | Auth validation tests pass. Live signup/login, confirmation delivery and Android keyboard interaction were not exercised in this run. Inputs start empty. |
| A03 | Facebook remains disabled in `feature-flags.ts`; email auth is complete. | The reference's simulated Facebook identity is intentionally absent. Provider and native redirect prerequisites are listed below. |
| B01–B03 | First-use/returning greeting; published subjects in the approved 3+2 order where available; responsive grid/list; real activity/completion; shared layout setting. | Additional authorised subjects are retained. Actual available content determines counts, never the preview's five-by-six lesson examples. |
| C01–C02 | Subject page, numbered expandable topics, real lesson counts, saved expansion, recent-topic default, locked/in-progress/paused/completed states. | Subject navigation itself performs no activity write. Existing server completion evidence is retained. |
| C03–C10 | Real notes split at source headings; objectives, explanation, examples/scenarios, self-check reveal and summary where present; part progress, contents picker, previous/next and quiz entry. | No missing content is manufactured. Unstructured notes retain a readable fallback. The actual source can have different parts and lengths from the demonstration lessons. |
| C11–C12 | Saved reading part/offset per learner/lesson, resume quiz, completed-lesson history and rereading. | Reading cursor parsing and quiz restoration are covered by tests. Process-kill timing and native scroll restoration still need device acceptance. |
| D01–D06 | One question, outlined letter options, editable pre-submission selection, authoritative grading, feedback, pause/resume, original numbers in retries, duplicate-tap guards. | No answer key is requested before submission. Saved selection is re-read after submission so a lost response cannot display a later, unsaved choice. |
| E01–E02 | Results ring, score/miss count, question rows and complete lesson attempt history. | Full results and retries remain distinct records. |
| E03–E06 | Every question opens its own review; all/missed modes; previous/next; expandable actual lesson notes; missed-set retry. | Notes use the complete authorised source because no reliable question-to-paragraph mapping exists. They can be longer than the reference's selected excerpt. |
| E07–E10 | Perfect results, linked original/retry results, full retake, rereading and return to topics. | No empty retry button for perfect scores. Original answers and scores are preserved. |
| F01–F04 | Overall/subject completion, weighted latest-full-quiz accuracy, score explanation, recommendations, subject/topic/lesson/result drill-down. | Unassessed accuracy is an em dash. Retries never enter full-quiz accuracy or add completion. |
| F05–F08 | Outstanding and corrected practice groups, subject/skill priority, individual review, notes and exact one-question retry. | Exact subset requires the new, unapplied server migration. Until approved deployment, a recoverable message explains that this feature awaits a server update. Existing missed-set retry remains available. |
| F09–F12 | Original-versus-corrected comparison, one-question result, remaining/corrected counts and links back to practice/progress. | Latest completed retry per question is followed within the full-attempt lineage; a new full retake replaces the baseline. |
| F13 | Fresh account, zero completion, unassessed accuracy and first available lesson. | No fabricated assessment or lesson counts. All-complete and all-correct states also have explicit empty/next actions. |
| G01–G03 | Account identity, display-name/profile-icon editing, validation/save/cancel, read-only username/email/level and immediate greeting update. | Display name and icon use supported Supabase Auth user metadata; they do not change the authentication identifier or access claims. |
| G04–G05 | Actual free/pending/active/cancelled/expired subscription, plan, expiry, valid benefits and administrator-managed help. | No prices, payments, client-side access grants or assumed activation. |
| G06–G09 | System/Light/Dark, Standard/Large/Larger with live example, grid/list preference shared with Learn. | Reading sizes apply to lessons, quiz prompts/options and reviews. Full Android appearance/large-text screenshots remain outstanding. |
| G10–G11 | Help accordions, access-help path, logout confirmation and recoverable sign-out errors. | Local sign-out clears session/query state while preserving saved work and device preferences. |

All reference IDs were reviewed. The table records implementation coverage, **not** a claim that all 58 states were executed or screenshot-matched in the native app.

## Data and persistence

`getTopics`, `getLessonContent`, `getLessonAssessments`, `getQuizSession`, `getAttemptReview`, `getAssessmentHistory` and `getSubscription` remain the data interfaces. The server still owns quiz assignment, grading and completion through `start_lesson_quiz`, `submit_answer` and `finish_quiz_attempt`.

The question-list query now respects `included_in_quiz` for new quizzes; saved attempts continue to use their assigned question IDs. Review numbering uses the database question number rather than renumbering a retry as questions 1 and 2.

Preferences use an AsyncStorage key containing the authenticated user ID. Theme, reading size, subject layout, expanded topics, reading positions and quiz cursors are **device-only**. Display name and profile icon are synced in Auth user metadata. Saved answers, quiz results, completion and subscription are authoritative server records. Logout does not delete either learner's saved work. Late preference callbacks from a previous learner are ignored.

Accuracy is total correct / total questions across the latest completed full attempt for each relevant lesson. Practice groups retain original misses, find the latest completed retry for each question within the same full-attempt lineage, and separate corrected questions. Successful retries never rewrite the original full score.

## Additive migration awaiting approval

`supabase/migrations/20261224000000_precise_question_retries.sql` adds a four-argument overload with `p_question_ids`. It validates authentication, current lesson access, source ownership/completion, same-lesson ancestry, nonempty unique subsets and missed-question membership. It serialises starts per learner and resumes only the matching retry scope. A one-question attempt cannot be mistaken for a two-question retry. The existing three-argument RPC and legacy entry point remain compatible.

The migration changes no existing learner/content rows, does not expose private keys and does not relax table privileges or RLS. It was tested only in disposable PGlite PostgreSQL databases. It has **not** been applied to the hosted database.

Deployment must follow the existing backup, rehearsal and reviewed forward-migration process in `MVP-OPERATIONS.md`. Do not replay historical migrations, run `db reset` or use `db push --include-all` against the official project.

## Test evidence

| Check | Result |
| --- | --- |
| `npm run check` | PASS: generated content consistency, TypeScript, ESLint, 43 unit tests and 7 isolated database tests. |
| `npx expo-doctor` | PASS: 20/20 checks. |
| Android export | PASS: `npx expo export --platform android --output-dir tmp/design-review/android-export-final`; Hermes bundle and assets generated locally. |
| `git diff --check` | PASS. |
| Expo prebuild | PASS: generated ignored `android/` directory. No native source was edited by hand. |
| Native APK compilation / interactive device acceptance | See environment limitations below; not claimed as passed. |

Database tests exercise all five opening subjects, fresh accounts, start/abandon/resume, immutable answer feedback, incomplete-finish rejection, completed result/retry/reconnect, learner isolation, source preservation and upgrade history. The new exact-subset test verifies:

1. A full result of 2/4, with original questions 2 and 4 missed.
2. A one-question retry assigns only question 2 and cannot accept question 4.
3. A concurrent full missed-set retry assigns both misses and does not resume the single-question attempt.
4. Completing the two-question retry at 2/2 leaves the original at 2/4, preserves its answers and retains exactly one verified completion.
5. Duplicate, empty, correct-answer, wrong-source, wrong-lesson and other-learner subsets are rejected; locked access is rejected; repeated start/finish requests are safe.

Unit tests cover weighted accuracy, retry ancestry, later failed/correct retries, new full baselines, question cursor restoration, theme/layout/read-size round trips, corrupt settings, per-account storage keys, display-name validation, content preservation and subscription states.

Baseline: TypeScript/lint and the original six database tests passed. The original aggregate check failed because the generated SQL comparison treated CRLF as a content change; one original seed test similarly split only LF text and accidentally included the private answer section. Both checks now normalise line endings. No shipped migration was rewritten to fix these tests.

Local evidence files are in the ignored `tmp/design-review/` directory: `final-check-results.txt`, `doctor-results.txt`, `android-export-results.txt`, `native-build-results.txt`, `gradle-build-results.txt`, and baseline/current fingerprint JSON. These logs contain no learner credentials or production learner records.

After the unsuccessful native build, its generated directory was moved into `tmp/design-review/generated-android` so the app continues to use its original Continuous Native Generation architecture. The original package scripts were restored after Expo prebuild's automatic script adjustment.

## Remaining acceptance work and limitations

- Automatic approval review rejected local Expo preview-server launches with the reason **“blocked by policy”**, including a loopback-only attempt. No more specific reason was supplied. The restriction was not bypassed.
- The available `Pixel_5` emulator exceeded Expo's startup timeout and made the host unresponsive during inspection. It was closed after the attempted verification. No working physical Android device was connected.
- Native compilation was attempted separately after successful prebuild. Gradle stalled downloading `gradle-9.4.1-bin.zip` from `services.gradle.org`; its partial file remained at zero bytes, and a separate 20-second connectivity check also timed out. No native APK was produced. A working Gradle download/cache and responsive emulator or test device are required to finish native acceptance.
- Consequently, live registration/login, profile writes, subscription transitions, complete UI navigation, relaunch, keyboard behaviour, TalkBack, large system text, partial network failure and screenshot comparison of the implemented screens at **320, 360 and 396 dp in both themes remain unverified**. Backend and pure-state tests do not substitute for that acceptance run.
- Source/style comparison was completed against the reference. Platform font rasterisation, safe-area/keyboard sizes, real lesson content and source-note lengths can differ from the static previews. Exact pixel fidelity is not asserted without device captures.
- Facebook is deliberately unavailable. It requires a configured Meta Facebook app, credentials entered in the official Supabase provider settings, the Supabase OAuth callback allowlisted in Meta, an allowed native app redirect, a real browser-session callback/PKCE implementation and tested learner-profile onboarding. Do not enable the flag until those dependencies and device tests are complete. See the [Supabase Facebook guide](https://supabase.com/docs/guides/auth/social-sign-in/auth-facebook).

## APK versus Expo update

**Plan a fresh signed Android APK for this release.** This change adds `react-native-svg`, which was absent from the recorded baseline native fingerprint, and changes native appearance configuration from `light` to `automatic`. An OTA update cannot install that native module or alter the old APK's native configuration. The existing fingerprint runtime policy should prevent incompatible delivery. The installed phone APK was not inspected directly, so its exact runtime is not inferred merely from the channel name. [Expo runtime compatibility](https://docs.expo.dev/eas-update/runtime-versions/)

The local Android fingerprint changed from `ac5fdd967a5143d45bc9f000feba99bf87d545c0` to `79b4745413565798fdec4e7e87ec4c789bdc6e09`. The new fingerprint includes native SVG; the baseline does not. These are local project fingerprints, not a claim to have read the installed phone's manifest.

Keep package `com.shaunmosss.KlassMate`, Expo project `42ae4415-7f36-47b8-b820-4f1d6c69fba4`, the existing keystore, official public backend and `preview` channel. A correctly signed replacement APK installs over the existing app. Do not uninstall the existing installation or replace signing credentials to work around a signing mismatch.

No update was published, EAS build consumed, release pushed/merged, database deployed or paid resource used by this task. A production migration and a fresh signed build require your explicit approval.

## Local Android testing steps

1. From PowerShell, change to `C:\Users\ADMIN\Desktop\Projects\Klassmate\KlassMate` and run `npm ci`, then `npm run check`.
2. For a safe UI acceptance run, use an isolated Supabase test environment with the repository migrations and synthetic test learners. Set its public URL and publishable key only in the development shell; do not replace the official release environment. Never place a service-role key in an Expo public variable.
3. With a working Android SDK/JDK, start an emulator through Android Studio, or connect a dedicated test phone with USB debugging and authorise the computer. Confirm it is listed by `adb devices`.
4. Run `npx expo run:android --device` to create/install a local development build, then use its Metro connection. This is a local build, not an EAS build. An existing production-signed installation may reject a debug-signed replacement; use the emulator/test device instead of deleting that installation. [Expo local build guide](https://docs.expo.dev/guides/local-app-development/)
5. Exercise the reference-group journey above with two test learners. Capture light/dark 320/360/396 dp views, large text and keyboard states; verify Back/scroll restoration and a killed/reopened app. Repeat the 2/4 → 2/2 and single-question scenarios through the UI and check their history/progress screens.
6. For the installed standalone APK on your everyday phone, wait for an approved fresh build signed with the existing key, install over the current APK and run the same acceptance checklist. The existing APK cannot receive this native dependency through an Expo update alone.

## Main changed files

- Routes: `src/app/auth.tsx`, `_layout.tsx`, `index.tsx`, `(tabs)/{index,progress,account,_layout}.tsx`, `subject/[id].tsx`, `topic/[id].tsx`, `lesson/[id].tsx`, `quiz/{[lessonId],result,review,history}.tsx`, `practice.tsx`, `progress/[subjectId].tsx`, `account/[page].tsx`.
- Shared native UI: `src/components/learner/{screen,button,field,icon,ui,navigation,avatar,answer-feedback,lesson-notes,progress-overview,math-text}.tsx`, `src/components/themed-text.tsx`, `src/constants/theme.ts`.
- State/data: `src/hooks/{learner-provider,use-theme,use-learner-query,use-practice,use-start-quiz}.tsx` / `.ts`, `src/lib/{queries,database.types,design-logic,preferences,subscription-logic,feature-flags}.ts`.
- Regression/migration: `src/lib/design-logic.test.mjs`, `supabase/pilot-database.test.mjs`, the new precise-retry migration, `supabase/seed-content.test.mjs`, `scripts/generate-pilot-content.mjs`.
- Configuration/dependencies: `app.json`, `package.json`, `package-lock.json`, `tsconfig.json`.
