> Historical implementation notes. The five-subject implementation is now the official KlassMate MVP. Current deployment and database safety instructions are in [MVP-OPERATIONS.md](MVP-OPERATIONS.md). Separate-pilot rollout instructions below are superseded.

# Form 1 five-subject pilot review

Scope: KlassMate app only. Section 5 (Legacy link, referral tracking and Legacy deployment) is excluded at the user's direction. No production database or deployment was changed.

## Learner behaviour

- Learn and Progress offer subjects from the published Form 1 catalogue. A sixth subject needs content rows, not a new app allowlist.
- Mathematics, Physics, Biology, Chemistry and Civic Education each have a free opening lesson with an objective, explanation, example/scenario, practice with a check, summary and four-question quiz.
- Opening a lesson records activity. Starting/resuming or abandoning a quiz does not complete it. Only finishing every assigned question in a regular quiz verifies completion, even with incorrect answers.
- Feedback explains recorded answers and names the question's learning objective. A retry is linked to its source result and contains exactly its missed questions, selected by the server.
- Full results and retry results remain separate. Progress uses the latest completed full result per lesson for assessment totals. Unassessed learners see “Not yet assessed”.
- Lesson and Progress screens reopen saved feedback. An interrupted quiz recovers its saved answers and continues at the first unanswered question. A completed quiz URL reopens its result.
- RLS and authenticated RPCs protect each learner's records. Repeated starts resume the active quiz; answer submissions preserve the first recorded answer; repeated finishes return the existing result and do not duplicate progress.
- Old Start-quiz completion rows remain intact. Rows without a completed full quiz are shown as older history, count as activity, and do not count toward verified completion. Existing individual-answer attempts remain readable as private historical records, without inventing full-quiz scores.

## Curriculum sources

The following Ministry of Education source pages were checked through indexed document extracts. Direct PDF downloads were unavailable from the execution environment; a teacher should review the full documents and learner wording before a real-learner pilot. All learner explanations and questions in `supabase/pilot-lessons.json` are original.

| Subject and opening lesson | Ministry source and page | Alignment |
| --- | --- | --- |
| Mathematics: Classifying numbers in everyday situations | [Mathematics I, Ordinary Level Forms 1–4 (2024)](https://www.edu.gov.zm/wp-content/uploads/2025/04/MATHEMATICS-O-LEVEL-FORMS-1-4.pdf#page=16), printed p. 2 / PDF p. 16 | 1.1.1.1, classification in real-life contexts |
| Physics: Laboratory safety | [Physics Teaching Module Form 1 Term 1 (2025)](https://www.edu.gov.zm/wp-content/uploads/2025/02/Physics-Teaching-Module-Form-1Highridge-Feb-2025-1.pdf#page=13), pp. 13–16 | 1.1, practising laboratory safety and identifying hazards |
| Biology: Scientific inquiry with bean seedlings | [Biology Syllabus, Ordinary Level Forms 1–4 (2024)](https://www.edu.gov.zm/wp-content/uploads/2025/04/BIOLOGY-SYLABUS-O-LEVEL-FORM-1-4.pdf#page=15), PDF p. 15, Form 1 content table | 1.1.1.1, scientific inquiry; bean comparison is an original introductory example |
| Chemistry: What chemists study | [Chemistry Teaching Module Form 1 Term 1 (2025)](https://www.edu.gov.zm/wp-content/uploads/2025/02/Chemistry-Teaching-Module-Form-1-final-version-3.pdf#page=15), pp. 15–16 | Introduction to chemistry and its five main branches |
| Civic Education: Civic participation in our community | [Civic Education Teaching Module Form 1 Term One (2025)](https://www.edu.gov.zm/wp-content/uploads/2025/02/CIVIC_EDUCATION_TEACHING_MODULE-PDF.pdf#page=11), printed pp. 10–14 / PDF pp. 11–15 | 1.1.1, rights, responsibilities and participation in community affairs |

Repository inspection found the existing Numbers draft and stable topic/lesson IDs. The pilot reuses the first Numbers lesson, archives its broader notes privately before shortening the opening material, and retains its old question rows for existing attempts. New starts use a four-question classification quiz. Genuine Integers content is retained. The explicitly labelled `[SAMPLE] Fractions` topic and its lessons/questions are unpublished without deleting historical references. Fresh seeds contain no sample content.

## Database rollout for review

Back up and rehearse on a separate development database first. Apply files in timestamp order. Keep the app update together with these migrations; old direct-write completion and old unscoped answer calls are intentionally disabled by the forward upgrade.

| Order | Migration | Purpose |
| --- | --- | --- |
| 1 | `20261112000000_learner_experience.sql` | Original committed baseline restored unchanged; already-applied databases must not rerun it |
| 2 | `20261113000000_preserve_learner_history_upgrade.sql` | Add subject/level relationships and scoped quiz tables; copy private answer keys, preserve legacy attempts and completion/activity rows; create profiles for existing Auth accounts; replace legacy direct-write policies |
| 3 | `20261124000000_developer_content_preview.sql` | Retain server-authorized Form 1 Mathematics draft preview |
| 4 | `20261211164257_fix_finish_quiz_attempt_learner_id_ambiguity.sql` | Exact recovered hosted finish RPC repair; timestamp reconciled without changing the hosted ledger |
| 5 | `20261204171040_form1_integers_and_sample_fraction_cleanup.sql` | Preserve genuine Integers content; retire sample through publication flags; repair its SQL syntax/ambiguous title |
| 6 | `20261204180000_preserve_numbers_draft.sql` | Import repository Numbers draft only if no Numbers topic already exists |
| 7 | `20261212000000_pilot_assessment_evidence.sql` | Verified completion evidence, exact missed-question retries, resuming/idempotency, question-history protection and saved-answer recovery |
| 8 | `20261212010000_five_subject_opening_lessons.sql` | Five opening lessons, private keys, objectives, sources and idempotent administrative content installer |

After migrations, `supabase/seed.sql` calls the versioned installer. Repeating it cannot duplicate lessons/questions or republish the sample. Edit `supabase/pilot-lessons.json`, then run `npm run content:generate` before review. Already-assessed questions are immutable; future content revisions need new question IDs instead of editing historical evidence. The installer preserves subsequent editor changes and does not serve as an overwrite mechanism for content revisions.

The installer claims `form1-pilot-v1` in the private `content_installations` table in the same transaction as installation. Later seeds are no-ops, preserving editor changes to names, notes, summaries, sources, publication, access and question membership, including new questions. The marker survives catalogue renames or deletions; reseeding does not restore intentionally removed content. A failed install rolls back the marker and can be retried. New content releases require an explicit forward migration/version. This correction updates the draft's generator and generated migration; it does not patch an already-deployed database.

If a shared database already applied later migrations while missing the new `20261113` or `20261204180000` versions, inspect its migration ledger and review the missing forward upgrades explicitly; do not reset, replay all files, or blindly repair ledger entries. If the locally rewritten foundation had already been deployed, rehearse the upgrade against a schema-only clone as well. The automated upgrade fixture covers the original committed schema, not every possible manually modified live schema.

The old standalone `production_publish_topic_1_1_numbers.sql` helper is not part of this rollout. Do not run it for the pilot.

## Verification and limits

Automated/developer checks are listed in the handoff and executable with `npm run check`. The database suite executes PostgreSQL through PGlite, stubbing only Supabase Auth identity functions and roles. It tests fresh installation, upgrading original records, seed reruns, all five free lesson quizzes, lesson-only assignment, abandonment/resume, repeated submissions, completion with a wrong answer, exact missed-question retry, separate scores, dump/close/reopen persistence, and two-learner/subject isolation. These are developer tests, not actual learner feedback or a hosted Supabase/GoTrue test.

Checks completed on 22 December 2026: `npm run check` passed (generated-content check, TypeScript, Expo lint, 35 unit tests and 3 executable database tests); `npx expo export --platform web --output-dir tmp/pilot-web` passed; `git diff --check` passed. Web export also exposed and verified the repair for AsyncStorage being accessed during server rendering. Existing Node module-format notices are informational. The installed dependency audit reported 12 advisories during installation; dependency upgrades were not mixed into this pilot. Review the current audit before release.

No separate test Supabase environment or test learner credentials were identified. Do not assume the `.env` linked project is disposable. Pending before release: inspect the live Numbers catalogue for additional genuine lessons/IDs and any manually changed schema; rehearse migrations against a copy; verify signup/email confirmation and the full normal-screen journey on a test device connected to that test project; check all five subjects, sign-out/sign-in as another learner, and small-screen reading/scrolling. No real learners have been observed or interviewed.

## Moderated learner test (15–20 minutes)

Use a test environment and school-approved participation/consent arrangements. Explain: “We are testing the app, not you. You may stop at any time.” Use a participant code in notes; do not record contact details, passwords or detailed answer histories.

1. Ask the learner to create/sign in to a test account and find a subject of their choice. Observe whether they notice all five subjects without pointing to the picker.
2. Ask them to explain the lesson objective in their own words, read the example and try the practice. Note unfamiliar wording, reading difficulty and scrolling problems.
3. Ask them to start the quiz, leave before finishing and return. Ask what they expect “In progress” to mean. Check that completion has not increased.
4. Let them finish the quiz. If there are missed answers, ask what the feedback suggests practising and let them retry. For a developer's controlled wrong-answer check, use a separate test account; do not present deliberate developer mistakes as learner feedback.
5. Ask them to explain the difference between completing the lesson, the full-quiz score and the retry score. Observe whether they can find the full result again.
6. Close and reopen the app. Ask them to find their saved result and then another subject's progress. Check that the first subject's result has not appeared in the other subject.
7. Ask: “What was confusing?”, “What would you change?”, and “Would this help you revise? Why?” Rotate the starting subject across participants so all five are covered.

Record task success, help needed, approximate time, confusing phrases and optional short anonymised comments. Keep a clear distinction between observed behaviour, learner comments and the moderator's interpretations. Report findings only after sessions actually occur.
