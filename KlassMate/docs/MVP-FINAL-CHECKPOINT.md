# Final MVP checkpoint

Updated 26 December 2026. Branch `codex/approved-native-design`; [PR #2](https://github.com/DevShaunMoss/KlassMate/pull/2) remains open, draft and unmerged.

## Current state — do not repeat completed actions

The owner approved production migration deployment and exactly one free EAS build. Both reviewed migrations are applied and verified on official KlassMate. The consolidated APK is **FINISHED**. Do not run the transaction again, create another build, publish an OTA update or merge the PR without further approval.

- Build: `a8edc232-db4c-4477-85bf-672ef326a594`, source `6f3b488dd9bcabc4a2695252bf661fd48f3d0554`.
- [Download consolidated APK](https://expo.dev/artifacts/eas/3ejG8pjjYVzocEswUEjNncNQT8ME_q0oUKOGoOPiqhU.apk) · [EAS build](https://expo.dev/accounts/shaunmosss/projects/KlassMate/builds/a8edc232-db4c-4477-85bf-672ef326a594).
- Free-plan usage after completion: 4/15 Android builds used, **11 remaining**, estimated total/overage **0 cents**. Exactly one build consumed by this approval. An initial source upload failed before job creation; build records and unchanged usage were verified before retry.
- Downloaded artifact verification PASS: official package/release signature/backend, final access RPC/wordmark assets, adaptive background/foreground/monochrome links, native themed splash and OTA disabled. Extracted launcher/adaptive/splash images visually inspected. APK SHA-256 `3da202d7c5610b6a1a3bbcc214dfc78519e598569e4c612bc2b247f4fd6799bf`, 109,779,189 bytes; receipt `tmp/design-review/consolidated-apk-verification.json`.

## Owner decisions and implementation

The owner physically tested and accepted the redesigned learner UI/UX in prior APK `275bb278-5caf-4a2d-9226-80313cd818f8` (source `110bb6e`). Accepted learner layouts/interactions remain preserved. Final app implementation is `e655e29`; later source commits add operational tests/evidence/docs.

- Original high-quality KlassMate artwork reused with provenance; standard, adaptive foreground/background and monochrome launcher icons; circular safe-zone checks pass. Default Expo artwork is excluded from the build upload.
- Transparent official mark/wordmark, themed native splash and one-time 220 ms React Native fade/scale handoff, with reduced motion and image/layout/font/session readiness.
- All published Form 1 Mathematics content and associated quizzes/practice automatically free to registered learners at the correct level, including future lessons. PHY/BIO/CHE/CIV each have only the first published ordered lesson/quiz free; remaining content requires an active/unexpired existing subscription.
- One canonical backend predicate governs content/question RLS, activity, quiz starts/submissions/retries and `get_lesson_access`. Three-argument old-client RPC remains compatible; exact four-argument retry is deployed. Old UI raw-flag lock labels need the new APK.
- Offline draft-first content validator/compiler supports stable IDs, ordering, duplicates, publication gates and safe append-only incremental imports. No curriculum generated, imported or published. Diagram publication waits for protected Storage and native rendering integration.

Official Supabase `uccycvuumjhfrxfnvyzo` and official Expo package/key only. KlassMate Legacy untouched; no new hosted project; Facebook disabled. No payment, plan upgrade, production content import or merge performed.

## Backup and production execution — complete

Protected backup `C:\Users\ADMIN\.klassmate-backups\20261226-150110`, archive SHA-256 `bf869e5133ffde667c878c70a4b32741b5752c7380731fa1fd5a5d41730459ab`. Complete native PostgreSQL 17.12 / actual Supabase Vault 0.3.1 restore passed without exclusions/substitutes: all 60 table fingerprints, 724 application schema/permission objects, 16 roles and 25 memberships matched. Exact transaction and old/new client workflows rehearsed; fixtures rolled back; temporary local database/VM stopped.

Immediately before deployment, all 60 live table fingerprints, schema, actual ledger, archive and reviewed SQL hashes matched the verified baseline. Only `20261224000000_precise_question_retries.sql` and `20261226000000_form1_freemium_access.sql` executed, in the exact guarded transaction SHA-256 `16851d7271ebd2bc85eb44de4fe06db29000da9c8a5f03b8f9d29d8489142cbd`. Production post-schema matches rehearsal: `857caea3867ceb6ebfcba79b5285243dcc03bf4aecc6e51a89407fa25056012b`. All 59 non-ledger tables unchanged; exactly two intended ledger rows added. Historical baseline ledger gaps remain untouched.

A first management API request returned a transport error. Read-only checks established no active migration and unchanged schema/ledger before retrying the exact transaction successfully. Never blindly retry SQL after a transport error. Never run `db reset`, seed, replay historical foundation migrations or use `db push --include-all` against official KlassMate.

## Verification — complete except final phone checks

- `npm run check`: PASS, 51 unit/tooling + 10 isolated database tests, TypeScript, lint and content consistency. Final startup TypeScript/lint PASS. CI passed for implementation and build source.
- Expo Doctor PASS 20/20, native config introspection and final Android/Hermes export PASS (3813 modules, 6.8 MB bundle). Archive review excludes secrets, backups, backend SQL, authored curriculum and starter artwork.
- Future Mathematics, four-subject subscription enforcement/expiry, anonymous/wrong-level/draft denial, exact retry/history/one-completion/privacy, forward-SQL drift/replay/tamper and content-import preservation tests PASS.
- Native full-restore old-client/new-policy checks PASS; fixtures rolled back.
- Live hosted designated-test-learner checks PASS in MAT/PHY/BIO/CHE/CIV: signup, access map, pause/resume, full 2/4 → exact one-question 1/1 → separate missed-set 2/2, immutable original answers/scores, one completion, learner isolation and password sign-out/in persistence. Both temporary learners removed; post-cleanup table fingerprints matched post-migration state.

## Resume and delivery

Inspect git status first; preserve pre-existing untracked `supabase/production_publish_topic_1_1_numbers.sql`. Read [release report](MVP-FINAL-RELEASE.md), [Android acceptance](ANDROID-ACCEPTANCE-TESTING.md), [backup status](MVP-BACKUP-STATUS.md), [branding](BRANDING.md) and [content workflow](CONTENT-INGESTION.md).

Receipts in ignored `tmp/design-review/`: `approved-freshness-receipt.json`, `approved-production-migration-receipt.json`, `approved-hosted-final-verification.json`, `approved-post-smoke-preservation.json`, `approved-build-final.json`, `approved-eas-usage-after.json`, `consolidated-apk-verification.json`. Protected backup, SQL and connection material stay outside Git. Never log credentials.

Delivery evidence and APK link are recorded in the release/acceptance documents and PR #2. Remaining: owner confirms final launcher masks, cold/warm startup, reduced motion, light/dark and access presentation on the phone. Native changes require this fresh APK; no OTA was published, and acceptance OTA is disabled. Install over the official APK with the same key; do not uninstall or clear data. PR merge requires separate approval.
