# Recovered hosted migration evidence

`20261211164257_fix_finish_quiz_attempt_learner_id_ambiguity.sql` was recovered read-only from the `statements` column of `supabase_migrations.schema_migrations` in the verified official KlassMate project `uccycvuumjhfrxfnvyzo` on 22 December 2026. Its stored SQL matches repository migration `20261204000000_fix_finish_quiz_attempt_learner_id_ambiguity.sql` after removing comments and normalizing whitespace/trailing semicolons.

SHA-256 of the recovered stored SQL: `5880312eb863ef09434f68582e8752b094713741440dd10dea908f73747e28b9`.

Repository `.gitattributes` enforces LF for both recovered SQL copies so Windows checkouts retain this exact evidence checksum.

On 23 December 2026 the repository's duplicate `20261204000000` migration was replaced with the exact recovered SQL under the actual hosted version `20261211164257` in `supabase/migrations`. The evidence copy remains here unchanged. Both copies have the SHA-256 above. No hosted ledger entry was renamed, removed, marked reverted or replayed. Earlier repository migrations still describe fresh-install history; their absent hosted ledger entries must never be inferred to mean the foundation should be replayed. The explicit official forward-upgrade procedure compares the restored schema and records only SQL actually executed.
