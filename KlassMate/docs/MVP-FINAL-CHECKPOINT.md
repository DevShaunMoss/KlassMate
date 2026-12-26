# Final MVP checkpoint

Updated 26 December 2026. Branch `codex/approved-native-design`, draft PR #2.

## Owner decisions

The owner reports physical testing and approves the UI/UX in APK build `275bb278-5caf-4a2d-9226-80313cd818f8` (source `110bb6e`). The existing learner screens/interactions are accepted. Final scope: original KlassMate launcher/startup branding; all published F1 Mathematics free; first published ordered lesson only free in each of PHY/BIO/CHE/CIV; safe content-ingestion preparation.

Facebook stays disabled. Only official Supabase `uccycvuumjhfrxfnvyzo`; Legacy excluded. No new hosted project. No production migrations, PR merge or additional EAS build until explicit approval of the prepared result. Fresh verified backup and successful full restore rehearsal required before migrations. Do not reset or seed production.

## Implementation checkpoint

- Original asset source copied with hash; standard/adaptive/monochrome icons and transparent themed startup assets implemented. Circle safe-zone tests pass; native config introspection passes.
- Native splash plus one-time 220 ms React Native fade/scale transition implemented, reduced-motion and image/layout/session readiness handled. Final TypeScript/lint pass after lifecycle review fixes.
- Canonical access policy, RLS/RPC enforcement and client server-access map implemented in pending `20261226000000_form1_freemium_access.sql`. Existing three-argument RPC preserved. Updated access/subscription help copy only; accepted layouts retained.
- Offline content validator/compiler and publication/diagram staging gates implemented. No curriculum generated, imported or published.
- Combined guarded forward migration generator prepared. Both migrations pending and retry-already-applied paths tested. Existing row/ledger fingerprints preserved; drift/replay/mutation rollback tested.
- `npm run check`: PASS 51 unit/tooling tests + 10 database tests. Expo Doctor PASS 20/20. Final Android/Hermes export PASS (3813 modules, 6.8 MB bundle). Native branding/runtime acceptance awaits approved consolidated APK.
- Fresh user-created backup `20261226-150110`: archive verified, SHA-256 `bf869e5133ffde667c878c70a4b32741b5752c7380731fa1fd5a5d41730459ab`. Full native restore and exact migration rehearsal PASS: 60 tables, 724 schema/permission objects, 16 roles / 25 memberships; all existing rows preserved and two new ledger entries only. Production migrations remain unapplied; see `MVP-BACKUP-STATUS.md`.

## Resume points

Read this file plus `docs/ANDROID-ACCEPTANCE-TESTING.md`, `docs/APPROVED-DESIGN-IMPLEMENTATION.md`, `AGENTS.md`. Inspect git status without discarding changes. Existing untracked `supabase/production_publish_topic_1_1_numbers.sql` belongs to prior work and must stay untouched.

Retry migration `20261224000000` remains absent on production at task start. `scripts/prepare-mvp-final-upgrade.mjs` prepares the combined reviewed deployment from the verified restored schema hash and actual migration ledger. Historical baseline migration ledger gaps must not be repaired/replayed.

Prior build and API tests are recorded in the Android acceptance document; approval is owner's report, not a new agent screenshot run. Final branding/access build has not been requested or consumed.

Final release review packet: `docs/MVP-FINAL-RELEASE.md`. CI for `e655e29` passed. Final archive inspection: 133 files / 1,321,077 bytes, no authored curriculum/default starter artwork/secrets/backups. Independent access/startup review found no material issues. Do not start EAS or apply production SQL until approval.


Final rehearsal complete: transaction `16851d7271ebd2bc85eb44de4fe06db29000da9c8a5f03b8f9d29d8489142cbd`, post-schema `857caea3867ceb6ebfcba79b5285243dcc03bf4aecc6e51a89407fa25056012b`. Native old-client/five-subject and new access/subset/history checks PASS; all fixtures rolled back. Resume next by obtaining explicit production migration + one free EAS build approval; revalidate schema/backup freshness, deploy the exact reviewed SQL, then build once. Keep PR #2 draft pending separate merge approval.

## Approved deployment — active checkpoint

On 26 December 2026 the owner explicitly approved rechecking backup freshness, applying the reviewed retry/freemium transaction to official KlassMate, and consuming exactly one free EAS Android build. PR #2 must remain unmerged; no charges are permitted. Freshness/schema/ledger checks and archive integrity recheck are in progress. Do not start a duplicate build on resume; inspect `tmp/design-review/approved-build-submission.json` and EAS build records first.

## Approved production execution — 26 December 2026

Backup freshness recheck passed: all 60 live table fingerprints, baseline schema and exact ledger matched the verified restore. Archive and exact reviewed SQL hashes rechecked. The management API first returned a transport error; read-only inspection confirmed no active migration and unchanged schema/empty new ledger, then the exact transaction succeeded on retry. Both approved migrations are now applied to official KlassMate. Expected post-schema `857caea3867ceb6ebfcba79b5285243dcc03bf4aecc6e51a89407fa25056012b` matches production; all 59 non-ledger table fingerprints remain unchanged. Only the two intended ledger rows were added. Evidence: `tmp/design-review/approved-production-migration-receipt.json`. Live temporary-learner checks are running; no EAS build submitted yet. Free allowance check: 3/15 Android builds used, zero estimated charges.

Live hosted final verification PASS across all five subjects: access-map policy, signup, pause/resume, full 2/4 -> exact one-question 1/1 -> separate missed-set 2/2, immutable original answers/scores, one completion, account isolation and sign-out/in persistence. Both temporary learners removed; no curriculum changed. Evidence: `approved-hosted-final-verification.json`. Approved single free EAS build is next; inspect build records before submitting on resume.

## Consolidated build submitted — do not duplicate

Approved single EAS build `a8edc232-db4c-4477-85bf-672ef326a594` is submitted from source `6f3b488dd9bcabc4a2695252bf661fd48f3d0554`. Build page: https://expo.dev/accounts/shaunmosss/projects/KlassMate/builds/a8edc232-db4c-4477-85bf-672ef326a594. First upload failed before job creation; usage/build list confirmed no credit used before retry. Monitor this ID only. Production migration and hosted final tests are complete. PR stays unmerged. Resume with `approved-deployment-progress.json` and `approved-build-current.json`; verify the downloaded artifact and allowance after completion.
