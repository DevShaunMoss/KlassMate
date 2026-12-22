> Historical implementation notes. The five-subject implementation is now the official KlassMate MVP. Current deployment and database safety instructions are in [MVP-OPERATIONS.md](MVP-OPERATIONS.md). Separate-pilot rollout instructions below are superseded.

## Form 1 five-subject learner pilot

Learners can select Mathematics, Physics, Biology, Chemistry or Civic Education, study a free opening lesson, finish its quiz, review objective-based feedback, retry exactly the missed questions and reopen their saved results. Starting or abandoning a quiz leaves the lesson in progress; completion and assessment performance are shown separately.

The forward schema upgrade preserves existing accounts, legacy individual answers, activity and completion history. Completion without full-quiz evidence remains historical rather than implying achievement. The original migration is unchanged. The Numbers lesson and its IDs are reused; its broader draft is archived, historical questions remain intact, and the labelled sample Fractions unit is retired without deleting learner records. Subject discovery is data driven.

Validation: `npm run check` passed (35 unit tests, 3 PostgreSQL/PGlite database tests, typecheck, lint and generated content consistency). Web export and `git diff --check` passed. Database tests cover all five opening quizzes, original-schema upgrades, seed idempotency, lesson scoping, abandoned/resumed quizzes, wrong-answer feedback, exact retries, repeated submissions, close/reopen persistence and isolation between learners and subjects.

See [PILOT-REVIEW.md](PILOT-REVIEW.md) for all five Ministry source documents/pages, migration order and the moderated learner test. Content sources were checked through indexed official-document extracts; direct PDF downloads were unavailable. Teacher review, live catalogue/schema inspection and hosted signup/device validation remain pending. No real-learner feedback has been collected.

This review includes the unfinished learner foundation already present in the checkout, with its screens/design preserved and completed for the pilot. No production deployment or database changes were made. The user excluded section 5: no KlassMate Legacy implementation, analytics, deployment or pull request is included.
