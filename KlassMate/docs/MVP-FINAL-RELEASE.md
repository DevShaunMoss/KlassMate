# Final MVP release review

26 December 2026 · `codex/approved-native-design` · draft [PR #2](https://github.com/DevShaunMoss/KlassMate/pull/2).

The owner physically tested and accepted the redesigned learner UI/UX in build `275bb278-5caf-4a2d-9226-80313cd818f8`. Final implementation checkpoint: `e655e29` (subsequent operational tests/evidence/docs do not change app behaviour). The owner approved production migration and one free EAS build. Both migrations are applied and verified; the consolidated APK is **FINISHED**. PR #2 remains draft and unmerged.

[Download consolidated KlassMate APK](https://expo.dev/artifacts/eas/3ejG8pjjYVzocEswUEjNncNQT8ME_q0oUKOGoOPiqhU.apk) · [EAS build record](https://expo.dev/accounts/shaunmosss/projects/KlassMate/builds/a8edc232-db4c-4477-85bf-672ef326a594).

Build `a8edc232-db4c-4477-85bf-672ef326a594`, source `6f3b488dd9bcabc4a2695252bf661fd48f3d0554`, finished 26 December at 16:17 Africa/Lusaka. Version `1.0.0` / code `1`. Exactly one free Android build consumed: **11/15 remain; zero estimated charges**. Install over the existing official APK; do not uninstall or clear storage. No Expo Go, Metro or running computer is required.

## Delivered changes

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
- PASS: hosted access map and full learner journeys in all five subjects after migration, including exact subset retries, separate missed-set retries, saved scores/completion and account isolation. Both temporary learners removed; existing table fingerprints unchanged after cleanup.
- PASS: downloaded consolidated APK signature matches the official key; official package/label, release mode, embedded official backend/final access/brand markers and OTA disabled. Compiled native resource inspection confirms adaptive background/foreground/monochrome links and correctly themed native splash/wordmarks; extracted launcher/adaptive/splash images visually inspected.

APK: 109,779,189 bytes; SHA-256 `3da202d7c5610b6a1a3bbcc214dfc78519e598569e4c612bc2b247f4fd6799bf`. Signing certificate SHA-256 `d3b18395ee09382959c3e62d4b85bcc30c5713c5ac4dc1f32f221c3671115a7a`. Artifact/build/usage receipts are retained in ignored `tmp/design-review/`; package integrity inspection does not establish phone animation or lifecycle behaviour.

These do not claim that new native launcher, animation, reduced-motion or final access UI has run on a physical device. The owner can verify those using the consolidated APK above. The owner's prior learner UI/UX acceptance remains recorded separately.

## Approved database deployment

Only the following missing reviewed migrations executed:

1. `20261224000000_precise_question_retries.sql`.
2. `20261226000000_form1_freemium_access.sql`.

Neither changes existing learner/content rows. The forward wrapper verified the restored schema and reviewed ledger state, checked unchanged full table fingerprints before recording newly executed versions, reloaded the API schema and committed atomically. Production schema matches rehearsal and all 59 non-ledger tables remained unchanged. Do not replay historical migrations or run `db reset` / `db push --include-all`.

Fresh backup supplied by the owner: protected `20261226-150110`, SHA-256 `bf869e5133ffde667c878c70a4b32741b5752c7380731fa1fd5a5d41730459ab`. Its checksum, required tables, complete archive streams and password-free roles passed. Native restore comparison and exact forward transaction rehearsal **passed**; see [MVP-BACKUP-STATUS.md](MVP-BACKUP-STATUS.md). All 60 tables, 724 schema/permission objects, 16 roles and 25 memberships matched. Existing records and ledger evidence were preserved; native old-client and new-policy checks passed with rolled-back fixtures. Reviewed transaction SHA-256: `16851d7271ebd2bc85eb44de4fe06db29000da9c8a5f03b8f9d29d8489142cbd`. Expected post-schema: `857caea3867ceb6ebfcba79b5285243dcc03bf4aecc6e51a89407fa25056012b`.

## Consolidated build delivery

After successful rehearsal and approved migration deployment, exactly one Android cloud build completed using the existing `acceptance` internal APK profile, official package/signing credentials and `preview` backend environment. The Free-plan allowance and zero-charge conditions were checked before and after submission: usage increased from 3 to 4 of 15 Android builds; 11 remain and estimated total/overage is zero. The first source upload failed before job creation; build history and unchanged usage were confirmed before retry. Do not submit another build without approval.

The new app uses the now-deployed `get_lesson_access` RPC. Older APKs retain compatible three-argument quiz RPCs, though old UI lock labels can remain stale because they read legacy flags. A fresh binary is needed for launcher/native splash changes; no OTA was published. The acceptance build pins its bundle with OTA disabled.

## Remaining release checks

1. **Complete:** native restore/schema/data/roles comparison, exact migration rehearsal and immediate pre-deployment freshness recheck.
2. **Complete:** owner approved; exact transaction applied to official KlassMate, post-schema matched the rehearsal, 59 non-ledger tables unchanged. Live final checks passed across all five subjects; temporary learners removed.
3. **Complete:** exactly one free EAS build using existing signing credentials; downloaded artifact/package/certificate/backend/native branding inspection passed, APK link and hash recorded.
4. Owner confirms final launcher masks, cold/warm startup, reduced motion, light/dark transitions, free Mathematics and premium enforcement on the phone.
5. Obtain separate merge approval. PR #2 stays draft until then.

Content generation/publication is a separate phase. Diagram-bearing lessons remain draft until protected Storage and accessible native rendering are implemented/reviewed. Existing assessed content edits require a separate reviewed forward change. See [CONTENT-INGESTION.md](CONTENT-INGESTION.md) and [BRANDING.md](BRANDING.md).

The access policy creates no new curriculum: existing published content and IDs are unchanged, and demonstration lessons/scores/subscriptions were not imported. Teacher/content approval remains separate. Native Android splash selects the OS appearance before JavaScript can restore a different per-user theme; that explicit OS/app mismatch can change the background during handoff. Final animation, launcher masks, reduced motion and theme handoff require phone confirmation rather than a static asset test.

Approved deployment receipts are retained in ignored `tmp/design-review/approved-freshness-receipt.json`, `approved-production-migration-receipt.json` and `approved-hosted-final-verification.json`. New full results were 2/4, exact single retries 1/1 and separate missed-set retries 2/2 in every subject; original answers/scores and one completion stayed intact. Post-cleanup table fingerprints matched the post-migration state.
