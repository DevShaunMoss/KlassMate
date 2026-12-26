# Form 1 content ingestion

The current app uses Supabase catalogue rows, Markdown notes and four-option quiz questions. This workflow prepares small, reviewed content packages for the later content phase. It neither generates curriculum nor connects to a database. No package has been imported or published by this work.

## Existing architecture and constraints

| Material | Existing storage / behaviour |
| --- | --- |
| Curriculum scope | `education_levels`, `subjects`; Form 1 code `F1`, subject codes `MAT`, `PHY`, `BIO`, `CHE`, `CIV` |
| Topics | `topics`, scoped by education level and subject; title natural key and positive `sort_order` |
| Lessons | `lessons`, positive `lesson_number` within a topic; draft/published boolean |
| Reading | `lesson_content.notes_md`, `summary_md`; native renderer supports headings, paragraphs, lists, bold, fractions, examples and callouts |
| Sources | `lesson_sources`: source document, HTTPS URL, pages and competence |
| Quiz text | `questions`: stable UUID, positive original question number, four options, learning objective, publication and new-quiz membership |
| Correct answers | **Only** `private.question_answer_keys`; learner feedback comes from authorised grading/review RPCs |
| Assessment evidence | Attempts, assigned question IDs, answers and verified lesson completion; assigned question text and worked answers are protected against edits |
| Existing pilot installation | `private.content_installations`; version claim is separate from editable catalogue data |
| Diagrams | No structured diagram storage or native diagram renderer exists yet. Asset staging and validation are prepared below; publication remains blocked until that integration is approved. |

The existing `pilot-lessons.json` / generator and historical migrations remain installation evidence. Do not expand the pilot generator or rewrite a deployed migration to add the full curriculum. Import new content through a new package and an explicitly reviewed forward change.

## Offline commands

From `KlassMate/`:

```powershell
# Validate only: prints counts/hash, makes no changes.
node scripts/prepare-content-import.mjs content/my-package/bundle.json

# Produce reviewable SQL plus an answer-free asset/import manifest.
node scripts/prepare-content-import.mjs content/my-package/bundle.json --output tmp/my-package-review.sql

# Explicit publication candidate: review metadata and a consistent published chain required.
node scripts/prepare-content-import.mjs content/my-package/bundle.json --allow-published --output tmp/my-package-publish-review.sql

# Regression tests; includes an isolated PostgreSQL/PGlite transaction test.
node --test scripts/content-import.test.mjs
```

Output files use exclusive creation: choose a new output filename for each review. The tool never runs SQL, uploads assets, reads environment credentials or creates a Supabase project. `--allow-published` makes a local publication candidate; it is **not** owner deployment approval. Production application requires separate approval, a fresh verified backup and a successful restore/rehearsal.

Keep authored source bundles and diagram files under `content/`, excluded from EAS upload. Keep generated SQL under ignored `tmp/` or a protected review directory. Source bundles and SQL contain private correct options and explanations; do not import them into a React Native module, commit learner data alongside them or place them in public Storage. The generated manifest omits answers and explanations but still contains draft titles/IDs/asset metadata; review before sharing.

## Bundle contract, version 1

The runtime validator in `scripts/content-import.mjs` is the executable schema. Unknown fields fail validation, including client-supplied `isFree`. The CLI accepts UTF-8 JSON only.

| Object | Required fields | Optional fields / defaults |
| --- | --- | --- |
| Bundle | `schemaVersion: 1`, stable lowercase `packageId`, `educationLevelCode: "F1"`, nonempty `topics` | `review` required for publication |
| Topic | Stable `id` UUID, `subjectCode`, `title`, `description`, positive `sortOrder`, nonempty `lessons` | `operation: "create"` or `"reference"` (default `create`); `published: false` |
| Lesson | Stable `id` UUID, positive `number`, `title`, `notesMd`, `summaryMd`, `source` | `published: false`; `questions: []` for drafts; `diagrams: []` |
| Source | `document`, HTTPS `url`, `pages`, `competence` | None |
| Question | Stable `id` UUID, positive `number`, `promptMd`, `options` object with distinct `A`, `B`, `C`, `D`, `correctOption`, `workedSolutionMd`, `learningObjective` | `published: false`, `includedInQuiz: true` |
| Review | `reviewedBy`, ISO date `reviewedOn`, review `reference`, `rightsConfirmed: true` | Required with `--allow-published` if any new topic or lesson is published |

Assign UUIDs once in the authoring system, retain them throughout draft review and record the source/curriculum mapping. Do not generate new UUIDs on each export. Use a new package ID for the next incremental batch. IDs are never derived from lesson titles, so spelling corrections cannot silently create duplicates.

A `reference` topic must already exist with the exact reviewed UUID, Form 1 subject, title, order and published state. The import only appends new lessons; it never edits that topic. Read the current catalogue through an authorised read-only export before preparing that reference. A `create` topic fails if its UUID, normalised title or curriculum order collides with existing content in that subject. Lesson UUID/title/order and question UUID/order collisions also fail. Duplicate IDs and normalised prompts/options in a bundle fail before SQL is written.

All publication flags are explicit booleans. A published question requires its lesson to be published; a published lesson requires its topic to be published and at least one published, included quiz question. Sources, worked solutions and learning objectives must be present. Draft packages can contain lessons with no questions while authoring is in progress. Do not publish a placeholder to make an incomplete package pass validation.

## Ordering and incremental safety

Topic order is per subject and Form 1; lesson numbers are per topic; question numbers are per lesson. Gaps are valid for planned additions. The importer rejects colliding topic order even though the older database did not enforce that position as unique. Existing published order must be reviewed before filling a gap, especially the opening lesson that determines free access in the four freemium subjects.

The generated SQL uses one transaction, a shared import advisory lock and the existing private installation ledger. A package ID plus canonical SHA-256 identifies an exact payload. Replaying the identical package is a no-op even if an editor subsequently changed the imported draft; it does not overwrite the editor's work. Reusing a package ID with a different payload is rejected. All collisions or other errors roll back the entire package and its version claim.

This first workflow is deliberately **append-only**. It cannot patch an existing lesson or question, delete rows, reseed the catalogue or change another package's content. To revise existing material, prepare a separate reviewed forward migration with an expected prior-content hash, source revision/backup and assessment-history checks. Once a question has ever been assigned, create a new question UUID and unused original number; keep the old question and key for history. Retire it from future starts using an explicit `included_in_quiz=false` change in that separate review, never by replacing its text/key. Merely changing the bundle package ID does not authorise an overwrite.

Access follows the central backend policy: Form 1 Mathematics is free to eligible registered learners, while only the subject's opening lesson is free in Physics, Biology, Chemistry and Civic Education. Imported lessons are not manually marked free. An import must not modify subscription rows, RLS or grading functions.

## Diagrams: prepared staging, publication gate

Each diagram has `key`, relative `path`, SHA-256 `sha256`, meaningful `alt`, `caption`, positive pixel `width`/`height`, HTTPS `sourceUrl` and a `rights` statement. Place `[[diagram:key]]` on its own line at the intended location in `notesMd`. Use an explicit diagram key for each placement and provide matching metadata. Every marker must resolve, and every diagram must be placed.

Supported staging files are PNG, JPEG, WebP and self-contained SVG, at most 10 MB each. Validation checks path traversal, real-path containment including symlinks, file signature, SHA-256, accessibility/source metadata and basic SVG script/external-reference rejection. Declared dimensions must be positive; raster dimensions and complete SVG security/content review still need the asset-review stage. Do not treat the lightweight checks as a sanitiser for untrusted third-party files.

The importer emits asset metadata in the review manifest. It does **not** upload a file or put diagram metadata in the live database. Diagram-bearing lessons must remain draft: publication is rejected because the current native reader does not render these markers as images. This prevents silent loss of educational information. Do not put these drafts into developer learner-preview circulation until the renderer exists.

Before a diagram-bearing publication in the content phase, implement and review: stable structured metadata linked to lesson/version, private Storage policies and signed retrieval enforcing the same lesson entitlement, an accessible native renderer with captions/alt text and responsive dimensions, offline/error behaviour, SVG/raster validation, and approved asset uploads. Publish text, metadata and verified asset references together in the rehearsed release. A public asset bucket would bypass premium content protection and is not appropriate.

## Content review and release workflow

1. **Inventory:** authorised read-only catalogue export with UUIDs, subject/topic/lesson/question ordering and source references. Identify the existing opening lessons and preserve their IDs. No learner values are needed in authoring exports.
2. **Author a small batch:** one source area/topic at a time; explicit UUIDs, competence and rights. Keep diagrams separate from notes and answer keys separate from client assets. Start draft.
3. **Validate:** run the offline CLI and review errors. Human review covers subject accuracy, curriculum mapping, teaching quality, ambiguity/distractors, worked solutions, image labels, accessibility and source rights.
4. **Inspect SQL/manifest:** expected IDs/counts, order, draft/published flags, backend policy and private key placement. The generated SQL must contain only the intended additions and its installation claim. A second reviewer checks the payload/SQL hashes.
5. **Rehearse:** obtain a fresh protected backup, verify its archive, restore successfully and compare records/schema. Apply the exact candidate to that disposable restore; run existing regression tests plus representative reading/quiz/retry/account-isolation checks. Test a duplicate run and a deliberate collision; verify rollback and original evidence.
6. **Request production approval:** provide package ID, hashes, sources/rights, curriculum diff, affected counts, rehearsal evidence and rollback plan. No automated import runs from CI and no hosted project is created.
7. **Approved deployment:** apply only the reviewed forward transaction to official KlassMate, never Legacy. Do not run `db reset`, replay historical foundation migrations or use `db push --include-all` against the official project. Compare pre-existing rows and test using designated learners.
8. **Record evidence:** release manifest/hash, ledger version, approval reference, preserved row/schema comparisons and executed tests. Keep credentials/backups/learner data outside Git. A rollback normally unpublishes only the new batch through a separately approved change; never delete assigned questions or assessment rows.

## Verification performed for the preparation tooling

`content-import.test.mjs` validates draft defaults, deterministic output, private answer placement, duplicate/ordering/option/markup rejection, explicit review/publication gates, asset integrity/traversal/accessibility/SVG gates and blocked diagram publication. Its executable PostgreSQL/PGlite test verifies atomic application, exact replay, conflicting-payload rejection, a rolled-back mid-import collision, incremental appends to an explicitly referenced topic, preservation of later editor changes, unchanged assessment/profile tables, hidden drafts and private-key denial.

These are isolated tooling/database tests. No full educational content package was generated, no diagram was deployed and no production content was imported or published. Teacher acceptance, protected diagram storage/rendering and production rehearsal remain work for the content phase.
