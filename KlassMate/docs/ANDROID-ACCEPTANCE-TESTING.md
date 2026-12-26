# Android acceptance testing — approved native redesign

Updated 26 December 2026. Branch: `codex/approved-native-design`. This document distinguishes automated evidence from device acceptance. A checked item means it was executed; unchecked items remain outstanding.

## Owner acceptance and final follow-up

On 26 December 2026 the owner reported physical testing of prior APK `275bb278-5caf-4a2d-9226-80313cd818f8` and approved the redesigned UI/UX and MVP learner experience. This is recorded as owner acceptance, not an additional agent screenshot run. The final original launcher/startup branding and Form 1 access policy are included in the consolidated APK below; they still need owner phone confirmation.

Final status: [MVP checkpoint](MVP-FINAL-CHECKPOINT.md), [branding](BRANDING.md), [backup and migration rehearsal](MVP-BACKUP-STATUS.md), [content ingestion](CONTENT-INGESTION.md). Existing learner layouts/interactions are preserved. The deployed backend makes all published Form 1 Mathematics content free automatically, including future content; only the first published ordered lesson/quiz across each of PHY/BIO/CHE/CIV is free. Remaining content in those subjects requires the existing active/unexpired subscription. The new client uses the deployed `get_lesson_access` RPC.

The owner approved and this task completed both reviewed production migrations and exactly one free consolidated EAS build. No further build, migration or merge is authorised; PR #2 remains draft and unmerged. Facebook remains disabled. No new hosted project, paid resource or production content import was used. Historical prior-build evidence is labelled below.

## Build and environment

- APK download: [consolidated KlassMate APK](https://expo.dev/artifacts/eas/3ejG8pjjYVzocEswUEjNncNQT8ME_q0oUKOGoOPiqhU.apk). [Finished EAS build](https://expo.dev/accounts/shaunmosss/projects/KlassMate/builds/a8edc232-db4c-4477-85bf-672ef326a594), source commit `6f3b488dd9bcabc4a2695252bf661fd48f3d0554`, version `1.0.0` / code `1`. Finished 26 December at 16:17 Africa/Lusaka. Downloaded artifact inspection passed.
- Expo: `@shaunmosss/KlassMate`, project `42ae4415-7f36-47b8-b820-4f1d6c69fba4`.
- Android identity: `com.shaunmosss.KlassMate`; official remote JKS credentials `RHKi9dzzRe`.
- EAS profile: `acceptance`, internal standalone release APK, medium Android worker, `preview` environment, `acceptance` channel. OTA updates are disabled for this profile so the installed acceptance bundle stays fixed. Expo Go and Metro are not required.
- Backend: official KlassMate `uccycvuumjhfrxfnvyzo`, explicitly authorised by the owner on 25 December. No separate project or hosted test database is being created. KlassMate Legacy is excluded.
- Testing writes real records to the official database. Use only a designated test learner. Existing learner accounts are not test fixtures. The app continues to enforce server grading, access rules and RLS.
- Facebook stays disabled. No payment, plan upgrade, Play Store submission or PR merge is authorised.
- EAS allowance checked after this build on 26 December: Free plan, **4/15 Android builds used, 11 remaining, estimated charges zero**, period ending 1 January 2027. Exactly one additional build consumed by the final approval (3 → 4). The first source upload failed before job creation; unchanged usage/build history was checked before retry.

## Installation and compatibility

The previous official APK's SHA-256 signing-certificate digest matches EAS:
`d3b18395ee09382959c3e62d4b85bcc30c5713c5ac4dc1f32f221c3671115a7a`.

The acceptance APK retains the same package and key, so it replaces the installed official KlassMate application; it is not a side-by-side app. The particular APK on your phone has not been inspected. A debug-signed or differently signed installation may be incompatible.

Install the linked consolidated APK:

1. Save the current APK/build link and note whether your current learner has any unsent work.
2. Download the acceptance APK on your Android phone. Allow APK installation from your browser if Android asks, then install over KlassMate.
3. **Do not uninstall or clear storage** to work around a signature error. Report the error first.
4. Open KlassMate from its icon with internet available. No computer or local server is needed.
5. If an existing learner session is restored, sign out before testing. Register a clearly labelled test learner or sign in to the designated acceptance learner.
6. Run the functional and visual checks below and record the phone model, Android version and screenshot evidence.

A fresh APK is necessary for native launcher/adaptive/monochrome icons, splash and appearance/native dependency configuration. The previous APK cannot receive these native changes through an Expo JavaScript update. No OTA was published; acceptance OTA stays disabled.

## Database migration safeguards

Applied migrations: `supabase/migrations/20261224000000_precise_question_retries.sql` and `20261226000000_form1_freemium_access.sql`.

It adds the four-argument `start_lesson_quiz` overload for an exact subset of missed questions, keeps the three-argument RPC used by existing APKs, verifies ownership/access/lineage, and retains original answers, scores and completion evidence. It contains no content rewrite or existing-row update/delete. Local database tests verify compatibility and preservation.

Hosted migration status: **owner-approved, applied and verified**. A fresh protected backup, complete native PostgreSQL/Vault restore and exact transaction rehearsal passed. Immediately before deployment, all 60 live table fingerprints, baseline schema and actual ledger matched the verified backup. Both reviewed versions were applied atomically; all 59 non-ledger tables remained unchanged and only two intended ledger entries were added. Production schema matches the rehearsal. Historical `20261112`/`20261113` baseline ledger gaps remain untouched. Do not replay them or use `db push --include-all`, `db reset`, or a seed against the official project.

The deployed freemium migration centralises content, questions, activity and quiz/retry access and adds the client access-map RPC. No raw free-flag updates or existing content/learner rewrites were performed. Future deployments must repeat backup/restore, freshness/schema, explicit approval and before/after preservation checks. See [backup evidence](MVP-BACKUP-STATUS.md).

## Executed checks

- [x] Git remote, branch, main comparison and official project identity inspected.
- [x] Original 58 reference states reviewed during implementation; reference HTML is still accessible locally.
- [x] Final TypeScript, lint, content consistency, **51 unit/tooling tests and 10 isolated database tests passed**. GitHub CI also passed for implementation and build source.
- [x] Expo Doctor retry passed **20/20**. The initial attempt passed 18/20 because two Expo API requests timed out.
- [x] Existing APK signature verified against the official EAS keystore; no credentials were replaced or downloaded.
- [x] Actual hosted migration history inspected; historical baseline gaps preserved.
- [x] Fresh backup restored and compared: 60 tables, matching schema/permissions/roles; exact combined migration rehearsed locally.
- [x] Both reviewed retry and freemium migrations applied to the official database after approval and freshness checks; schema/data preservation verified.
- [x] Hosted baseline workflow passed on 26 December for all five subjects: signup, 3/4 full scores, 1/1 missed-set retries, refresh, sign-out/in persistence and learner isolation. Both temporary test learners were removed. This used the existing three-argument RPC, not the new subset overload.
- [x] Hosted final five-subject journey after migration: access RPC, full 2/4 → exact one-question 1/1 → separate missed-set 2/2, pause/resume, immutable original answers/scores, one completion, account isolation and sign-out/in persistence. Both temporary learners removed; post-cleanup fingerprints match.
- [x] Future Mathematics, all four later freemium subjects, active/expired/pending/cancelled subscription, wrong-level/draft/anonymous denial and old-client compatibility regressions in isolated/native restored databases. No production lesson fixtures or subscription changes used for these cases.
- [x] Consolidated cloud build finished using official identity and frozen existing signing credentials; exactly one free build consumed.
- [x] Consolidated downloaded APK verification: official package/certificate/release mode, embedded final backend/access/branding markers, OTA disabled; native adaptive/monochrome/splash resources and compiled layer links verified, extracted launcher/adaptive/splash images visually inspected. See current receipt below.
- [x] Owner reports physical-device testing and accepts the previous redesigned MVP UI/UX. Consolidated branding/access phone confirmation remains outstanding.

Local database tests execute all five opening subjects, four-question quizzes, pause/resume, immutable answers, 2/4 full result and 2/2 retry, exact one-question retry, duplicate-request handling, unchanged original score, one completion, account isolation and upgrade preservation. These are PostgreSQL/PGlite tests; they do not establish native UI behaviour or hosted Auth behaviour.

## Screen-by-screen visual checklist

Compare against the approved `Design-reference.html` in the extracted handoff, not against a newly designed mockup. Capture both themes at the phone's actual dimensions; 320, 360 and 396 dp layouts and large text need coverage where devices permit. Record any untested width instead of marking it passed. The owner's overall prior UI/UX acceptance is recorded above; the table tracks individual screenshot/agent evidence, which was not supplied per state.

| Reference | Screen / state | Expected result | Native verification |
| --- | --- | --- | --- |
| A01–A02 | Login, registration and Form 1 selection | Logo, Plus Jakarta Sans, labelled fields, independent password eyes, keyboard visibility, clear validation and loading | Pending |
| A03 | Facebook | Provider remains unavailable; no simulated login | Pending |
| B01–B03 | First use, returning dashboard, subject grid/list | Real greeting/activity, approved subject order, correct grid proportions and shared preference | Pending |
| C01–C02 | Topics and lessons | Expand/collapse, numbering, locked/in-progress/completed/paused labels and scores | Pending |
| C03–C10 | Reading and contents | Real notes, headings, examples, hidden self-check answers, parts, previous/next, quiz entry | Pending |
| C11–C12 | Resume/reread/completed lesson | Correct part/scroll position, paused quiz, history access | Pending |
| D01–D06 | Quiz and feedback | One assigned question, selectable options, correct letter/outline, server feedback, original retry numbers | Pending |
| E01–E02 | Result/history | Ring/score proportions, real full/retry rows, pause/resume | Pending |
| E03–E06 | Answer and missed reviews | Right question/answer, explanation, notes, previous/next, missed-only retry | Pending |
| E07–E10 | Perfect result and linked retries | No empty retry button; original/full/retry scores remain distinct | Pending |
| F01–F04 | Overall/subject progress | Weighted latest-full accuracy, one completion per lesson, correct drill-down | Pending |
| F05–F08 | Outstanding practice | Real misses grouped by subject/skill; exact individual retry | Pending |
| F09–F12 | Corrected practice/retry | Before/after answers, unchanged full score, corrected count and navigation | Pending |
| F13 | Fresh learner | Zero completed, unassessed accuracy, genuine available lessons | Pending |
| G01–G03 | Account/profile | Identity, editable display name/icon, save/cancel/error, immediate greeting update | Pending |
| G04–G05 | Subscription | Actual server status/expiry/benefits; no client access grants or demo price | Pending |
| G06–G09 | Appearance/read size/layout | System/light/dark, reading example, grid/list sync and per-user persistence | Pending |
| G10–G11 | Help/logout | Accordions, access-help path, confirmation/cancel, preserved saved work | Pending |

For every screen inspect colours, typography/weight, spacing, borders, radius, icons, cards, button dimensions, alignment and navigation. Check status/navigation bars, safe areas, long content, keyboard overlap, Android Back, scroll reachability, large system text and theme contrast. The implementation report records content-related reference differences.

## Functional phone checklist

Use a designated test learner and repeat steps 3–11 for **Physics, Biology, Chemistry, Mathematics and Civic Education**.

1. [ ] Register with a unique test email/username and select Form 1. Expected: real Auth account/profile, correct home; errors are readable and retryable. If confirmation is required, complete email confirmation before sign-in.
2. [ ] Sign out/in and try one wrong password. Expected: wrong password fails without exposing credentials; valid login restores the learner.
3. [ ] Open the subject, topic and opening lesson. Expected: correct content; opening alone does not count completion.
4. [ ] Read, open contents, reveal self-check, move between parts. Leave/reopen. Expected: saved part/offset, readable math and working Back.
5. [ ] Start a four-question quiz. Choose/change an option before checking; double-tap Check. Expected: one immutable saved answer and authoritative feedback.
6. [ ] Answer two questions incorrectly and two correctly. Leave mid-quiz and reopen. Expected: same assigned attempt and saved answers; incomplete quiz cannot finish.
7. [ ] Finish. Expected: 2/4 full result; original questions/answers visible in history.
8. [ ] Review misses. Retry both correctly. Expected: separate 2/2 retry; full result remains 2/4 and original answers remain unchanged.
9. [ ] From outstanding practice, perform a one-question retry in a fresh missed baseline. Expected: exactly that question assigned, its original number preserved, other misses remain outstanding.
10. [ ] Check subject/overall progress and corrected practice. Expected: lesson completed once; retries do not increase completion or full-quiz accuracy.
11. [ ] Retake a full quiz if needed. Expected: new full baseline, separate history; weighted accuracy uses the latest full attempt.
12. [ ] Force-close/reopen. Expected: persisted results and settings; no Metro connection needed.
13. [ ] Sign out/in. Expected: server progress retained. A second newly created test learner sees none of the first learner's assessments.
14. [ ] Switch System/Light/Dark, reading sizes and grid/list; restart. Expected: settings persist for that learner and match approved themes.
15. [ ] Edit profile, save and cancel. Expected: validated name/icon sync; email/username/level unchanged.
16. [ ] Inspect subscription and help. Expected: actual status, correct free-lesson access; no fabricated activation or Facebook action.
17. [ ] Disable network before a read, answer submission and finish; reconnect. Expected: recoverable errors, no duplicate answers/results and no false completion. Record exactly when connection was lost.
18. [ ] Test empty, loading and invalid-auth states. Expected: no crash, stale cross-account data or misleading success.

Subscription activation/expiry fixtures require controlled changes **only to the designated test learner**. Do not edit another learner or make a payment. These server-state cases remain pending unless separately recorded as executed.

## Bug reports and screenshot differences

Record build ID/commit, Android version/model, display size/font scale, theme, screen/reference ID, reproduction steps, expected/actual result and frequency. Attach an uncropped screenshot (plus a cropped detail if useful). Hide personal emails and never include passwords, tokens or administrative keys. For quiz bugs include the test subject/lesson and full/retry scores; keep any learner UUID in private reports.

## Rollback

Do not reset the database, delete learner history or reverse the additive migration to roll back the interface. The old three-argument RPC remains compatible. Retain the previous official APK. If its version code is accepted by Android and its certificate matches, install it over the acceptance APK; otherwise request a new build of the previous source with an acceptable version code. Never uninstall/clear storage as a routine rollback. Server progress remains in the unified backend; device-only preferences can be lost by uninstalling.

## Known limitations

The owner has accepted the prior redesigned learner UI/UX on their phone. Individual screenshots/widths were not supplied, and the final launcher masks, startup animation, reduced motion, theme handoff and free/premium presentation still need confirmation on this consolidated APK. Prior local preview launches were blocked by automatic approval review; that restriction was respected. The old emulator was unresponsive and local Gradle downloading timed out. The consolidated EAS cloud build succeeded.

The static preview includes demonstration learners, extra lessons and subscription details. Only genuine authorised content appears in the app. Review notes may show the complete source lesson rather than the preview's short excerpt. Teacher/content approval remains separate from UI acceptance.

## Historical backup blocker before the final follow-up

The fresh backup could not connect with the CLI temporary database login. Full TLS verification succeeded after configuring the documented Supabase CA, but the session pooler rejected that login with `EINVALIDUSERINFO`. The direct database hostname did not resolve. No migration was applied. A database-password-authenticated backup is required; do not paste the password into chat.

From local PowerShell in the app directory:

```powershell
.\scripts\backup-official-database.ps1 -PostgresBin .\tmp\native-pg17\pgsql\bin -RootCertificate C:\Users\ADMIN\Desktop\Projects\Klassmate\KlassMate\tmp\design-review\supabase-ca.crt
```

The owner subsequently provided a fresh backup at `C:\Users\ADMIN\.klassmate-backups\20261226-150110`. Archive verification, complete native restore, schema/data comparison and exact combined migration rehearsal passed; the approved production transaction then completed as recorded above. The earlier isolated PGlite checks were supplemented by the successful full native restore and hosted verification.

That historical migration blocker is resolved: the exact subset and freemium migrations are now deployed and hosted checks pass. Subscription transitions were tested locally/native restored; their physical-phone presentation still needs final confirmation. The prior learner UI/UX acceptance remains recorded separately.


## Verified consolidated APK receipt

- Build `a8edc232-db4c-4477-85bf-672ef326a594`, source `6f3b488dd9bcabc4a2695252bf661fd48f3d0554`, finished 26 December 2026 at 16:17 Africa/Lusaka.
- Version `1.0.0` / code `1`, standalone internal release, **109,779,189 bytes**.
- APK SHA-256: `3da202d7c5610b6a1a3bbcc214dfc78519e598569e4c612bc2b247f4fd6799bf`.
- Official package/label, non-debuggable mode and matching signing certificate verified with Android SDK `aapt` / `apksigner`. Embedded Hermes bundle has official Supabase URL, final access RPC and final brand asset markers. Manifest confirms OTA disabled.
- `aapt2` compiled resources confirm standard/round/adaptive icons, background/foreground/monochrome layer links, native light/dark splash and React Native mark/wordmarks. Extracted launcher, adaptive foreground and native splash visually inspected; this is asset inspection, not phone execution.
- Evidence: ignored `consolidated-apk-verification.json`, `consolidated-apk-signature.txt`, `consolidated-apk-manifest.txt`, `consolidated-apk-resources-values.txt`, `consolidated-adaptive-xml.txt`, `approved-build-final.json`, `approved-eas-usage-after.json` in `tmp/design-review/`.
- Exactly one free build consumed by the final approval, **11 Android builds remaining; zero estimated charges**.

## Historical previous APK receipt — owner accepted UI/UX

- Build: `275bb278-5caf-4a2d-9226-80313cd818f8`, finished 26 December 2026 at 12:08 Africa/Lusaka.
- Application source: `110bb6eecaeacc8796bc3bec7db5e196f2aefa9b`; subsequent documentation commits do not change the APK.
- Version: `1.0.0`, version code `1`; internal standalone release, 110,265,249 bytes.
- APK SHA-256: `ba7205b72dc5f5f579fbfd721c170b0d3f2b5f2b0d347839d84135c881316073`.
- Package, label, release mode and matching official certificate were verified with Android SDK `aapt` / `apksigner`.
- The embedded Hermes bundle contains the official Supabase URL. Manifest verification confirms OTA updates are disabled for this acceptance APK.
- Evidence is retained in ignored `tmp/design-review/acceptance-apk-verification.json`, `acceptance-apk-signature.txt`, `acceptance-apk-manifest.txt`, `cloud-final.txt`, `hosted-acceptance-baseline.json` and `usage-after-build.json`.
- This inspection establishes artifact integrity and configuration. Actual application launch, screens, touch interactions and Android lifecycle remain phone acceptance work.
