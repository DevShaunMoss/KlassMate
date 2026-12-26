# Final MVP release review

26 December 2026 · `codex/approved-native-design` · draft [PR #2](https://github.com/DevShaunMoss/KlassMate/pull/2).

The owner physically tested and accepted the redesigned learner UI/UX in build `275bb278-5caf-4a2d-9226-80313cd818f8`. Final implementation checkpoint: `e655e29` (subsequent evidence/docs do not change app behaviour). The final branding/access changes are prepared; no production migration, consolidated EAS build or merge has occurred.

## Prepared changes

| Area | Result |
| --- | --- |
| Launcher | Existing original artwork, standard icon, adaptive foreground/background and monochrome; safe circular padding verified; starter artwork excluded from upload |
| Startup | Transparent mark/official wordmark, native light/dark splash, one-time 220 ms fade/scale, image/layout/font/session readiness, reduced-motion support |
| Form 1 Mathematics | Every published topic/lesson/quiz and associated practice free for registered learners; automatically applies to future lessons through backend policy |
| Physics/Biology/Chemistry/Civic Education | Only the first published lesson/quiz across the whole subject free; remaining content requires the existing active/unexpired subscription |
| Security/history | Canonical RLS/RPC access; no raw-flag bypass; exact missed-question retries; original answers, scores and one completion preserved |
| Content phase | Offline draft/default validator and append-only SQL compiler, stable IDs, ordering/duplicate/publication/replay gates, source/worked-answer validation and diagram asset staging; no curriculum generated or published |

Accepted learner layouts/interactions are preserved; subscription/help text explains the new policy. Facebook stays disabled. The official Supabase/Expo identities and Android signing key are retained. KlassMate Legacy is excluded.

## Verification

- PASS: `npm run check`, 51 unit/tooling tests and 10 isolated database tests, content consistency, TypeScript and ESLint. Final TypeScript/lint also passed after startup lifecycle fixes.
- PASS: Expo Doctor 20/20; Expo native configuration introspection.
- PASS: Android/Hermes export, 3813 modules, 6.8 MB bundle.
- PASS: launcher safe-circle and monochrome alpha checks; opaque standard/background and transparent startup asset checks.
- PASS: final EAS archive inspection, 133 files / 1,321,077 bytes; no secrets/environment files/backups/backend SQL/authored curriculum/default starter artwork (placeholder `.env.example` only).
- PASS: future free Mathematics, all four premium subjects, drafts/anonymous/wrong-level denial, inactive/pending/cancelled/expired subscriptions, answer/retry/history preservation, one completion and learner isolation.
- PASS: combined forward SQL drift/ledger/replay/tamper guards and partial-deployment path; content import atomicity, no-overwrite/replay and preservation tests.

These do not claim that new native launcher, animation, reduced-motion or final access UI has run on a physical device. That needs the approved consolidated APK. The owner's prior learner UI/UX acceptance remains recorded separately.

## Database approval scope

Only the missing reviewed migrations may execute:

1. `20261224000000_precise_question_retries.sql`.
2. `20261226000000_form1_freemium_access.sql`.

Neither changes existing learner/content rows. The forward wrapper verifies the restored schema and reviewed ledger state, checks unchanged full table fingerprints before recording newly executed versions, reloads the API schema and commits atomically. Do not replay historical migrations or run `db reset` / `db push --include-all`.

Fresh backup supplied by the owner: protected `20261226-150110`, SHA-256 `bf869e5133ffde667c878c70a4b32741b5752c7380731fa1fd5a5d41730459ab`. Its checksum, required tables, complete archive streams and password-free roles passed. Native restore comparison and exact forward transaction rehearsal **passed**; see [MVP-BACKUP-STATUS.md](MVP-BACKUP-STATUS.md). All 60 tables, 724 schema/permission objects, 16 roles and 25 memberships matched. Existing records and ledger evidence were preserved; native old-client and new-policy checks passed with rolled-back fixtures. Reviewed transaction SHA-256: `16851d7271ebd2bc85eb44de4fe06db29000da9c8a5f03b8f9d29d8489142cbd`. Expected post-schema: `857caea3867ceb6ebfcba79b5285243dcc03bf4aecc6e51a89407fa25056012b`.

## Consolidated build approval scope

After successful rehearsal and approved migration deployment, request exactly one Android cloud build using the existing `acceptance` internal APK profile, official package/signing credentials and `preview` backend environment. Recheck the Free-plan allowance and zero-charge conditions immediately before submission; stop rather than purchase/upgrade. Last verified after the prior build: 12 of 15 Android builds remained, zero estimated charges.

The new app uses `get_lesson_access`, so deploy/verify the approved migration before distributing its APK. Older APKs retain compatible three-argument quiz RPCs, though old UI lock labels can remain stale because they read legacy flags. A fresh binary is needed for launcher/native splash changes; no OTA was published. The acceptance build pins its bundle with OTA disabled.

## Remaining release checks

1. **Complete:** native restore/schema/data/roles comparison and exact migration rehearsal. Recheck freshness/schema immediately before approved deployment.
2. Obtain explicit production migration approval; deploy only the reviewed transaction, then verify with designated learners.
3. Obtain approval for one free EAS build; verify its artifact, package, certificate, backend and startup assets.
4. Owner confirms final launcher masks, cold/warm startup, reduced motion, light/dark transitions, free Mathematics and premium enforcement on the phone.
5. Obtain separate merge approval. PR #2 stays draft until then.

Content generation/publication is a separate phase. Diagram-bearing lessons remain draft until protected Storage and accessible native rendering are implemented/reviewed. Existing assessed content edits require a separate reviewed forward change. See [CONTENT-INGESTION.md](CONTENT-INGESTION.md) and [BRANDING.md](BRANDING.md).
