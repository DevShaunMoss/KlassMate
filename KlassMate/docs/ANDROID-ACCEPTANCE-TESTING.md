# Android acceptance testing — approved native redesign

25 December 2026. Branch: `codex/approved-native-design`. This document distinguishes automated evidence from device acceptance. A checked item means it was executed; unchecked items remain outstanding.

## Build and environment

- APK download: **build pending**. Do not substitute the previous production APK for this acceptance build.
- Expo: `@shaunmosss/KlassMate`, project `42ae4415-7f36-47b8-b820-4f1d6c69fba4`.
- Android identity: `com.shaunmosss.KlassMate`; official remote JKS credentials `RHKi9dzzRe`.
- EAS profile: `acceptance`, internal standalone release APK, medium Android worker, `preview` environment, `acceptance` channel. OTA updates are disabled for this profile so the installed acceptance bundle stays fixed. Expo Go and Metro are not required.
- Backend: official KlassMate `uccycvuumjhfrxfnvyzo`, explicitly authorised by the owner on 25 December. No separate project or hosted test database is being created. KlassMate Legacy is excluded.
- Testing writes real records to the official database. Use only a designated test learner. Existing learner accounts are not test fixtures. The app continues to enforce server grading, access rules and RLS.
- Facebook stays disabled. No payment, plan upgrade, Play Store submission or PR merge is authorised.
- EAS allowance checked on 25 December: Free plan, 2/15 Android builds used, 13 remaining, estimated charges zero. Recheck immediately before submission and after completion.

## Installation and compatibility

The previous official APK's SHA-256 signing-certificate digest matches EAS:
`d3b18395ee09382959c3e62d4b85bcc30c5713c5ac4dc1f32f221c3671115a7a`.

The acceptance APK retains the same package and key, so it replaces the installed official KlassMate application; it is not a side-by-side app. The particular APK on your phone has not been inspected. A debug-signed or differently signed installation may be incompatible.

Once the verified link is present:

1. Save the current APK/build link and note whether your current learner has any unsent work.
2. Download the acceptance APK on your Android phone. Allow APK installation from your browser if Android asks, then install over KlassMate.
3. **Do not uninstall or clear storage** to work around a signature error. Report the error first.
4. Open KlassMate from its icon with internet available. No computer or local server is needed.
5. If an existing learner session is restored, sign out before testing. Register a clearly labelled test learner or sign in to the designated acceptance learner.
6. Run the functional and visual checks below and record the phone model, Android version and screenshot evidence.

A fresh APK is necessary because native SVG and appearance configuration changed. The previous APK cannot receive these native changes through an Expo JavaScript update.

## Database migration safeguards

Required migration: `supabase/migrations/20261224000000_precise_question_retries.sql`.

It adds the four-argument `start_lesson_quiz` overload for an exact subset of missed questions, keeps the three-argument RPC used by existing APKs, verifies ownership/access/lineage, and retains original answers, scores and completion evidence. It contains no content rewrite or existing-row update/delete. Local database tests verify compatibility and preservation.

Hosted migration status: **pending verified fresh backup and native restore rehearsal**. The hosted ledger inspection confirmed the new version is absent; historical `20261112`/`20261113` baseline ledger entries also remain absent. Do not replay those historical migrations or use `db push --include-all`, `db reset`, or a seed against the official project.

The forward deployment must stop if the backup/restore verification fails, if the reviewed schema changes, or if a destructive operation becomes necessary. Apply only the reviewed retry migration in a guarded transaction after successful local rehearsal. Preserve and compare existing data before and after.

## Executed checks

- [x] Git remote, branch, main comparison and official project identity inspected.
- [x] Original 58 reference states reviewed during implementation; reference HTML is still accessible locally.
- [x] TypeScript, lint, content consistency and isolated unit/database checks passed during this run; final counts are recorded below when the final check finishes.
- [x] Expo Doctor retry passed **20/20**. The initial attempt passed 18/20 because two Expo API requests timed out.
- [x] Existing APK signature verified against the official EAS keystore; no credentials were replaced or downloaded.
- [x] Hosted migration history inspected without applying migrations.
- [ ] Fresh backup restored and compared.
- [ ] Retry migration applied to official database.
- [ ] Designated hosted learner workflow executed after migration.
- [ ] New APK cloud build, artifact inspection and signature verification.
- [ ] Actual Android UI journey and screenshot comparison.

Local database tests execute all five opening subjects, four-question quizzes, pause/resume, immutable answers, 2/4 full result and 2/2 retry, exact one-question retry, duplicate-request handling, unchanged original score, one completion, account isolation and upgrade preservation. These are PostgreSQL/PGlite tests; they do not establish native UI behaviour or hosted Auth behaviour.

## Screen-by-screen visual checklist

Compare against the approved `Design-reference.html` in the extracted handoff, not against a newly designed mockup. Capture both themes at the phone's actual dimensions; 320, 360 and 396 dp layouts and large text need coverage where devices permit. Record any untested width instead of marking it passed.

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

Actual native screenshots, keyboard/safe-area behaviour, process restart and physical-phone journey are not yet verified. Prior preview launches were blocked by automatic approval review; that restriction was respected. The old emulator was unresponsive and local Gradle downloading timed out. EAS cloud compilation is used for this request.

The static preview includes demonstration learners, extra lessons and subscription details. Only genuine authorised content appears in the app. Review notes may show the complete source lesson rather than the preview's short excerpt. Teacher/content approval remains separate from UI acceptance.
