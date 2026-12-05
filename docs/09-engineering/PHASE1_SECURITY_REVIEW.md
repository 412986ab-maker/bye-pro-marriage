# PHASE 1 — SECURITY REVIEW NOTES
Review date: 2026-12-05
Scope: static review of the three identity migrations, the earlier 23-assertion pgTAP suite, and the subsequently added 27-assertion test changes. The expanded suite is awaiting CI; do not treat its new assertions as passed until the latest workflow is green.
Status: preliminary review; not a production security certification.

## Verified by source inspection
- All three application tables enable row-level security.
- No public/member-wide profile discovery policy exists in this phase.
- Client grants are narrower than table ownership: account and membership rows are read-only; profile updates are column-limited.
- Account/profile creation is trigger-driven; clients receive no INSERT or DELETE grants on these tables.
- Membership code has a UNIQUE constraint and its account reference uses ON DELETE SET NULL.
- The account deletion trigger marks the code reserved before the FK action detaches it.
- The SECURITY DEFINER functions use an empty search_path and schema-qualified object references.
- Execution on the trigger/helper functions is revoked from PUBLIC, anon and authenticated.
- The code alphabet contains 32 symbols, so byte modulo 32 introduces no modulo bias. Eight symbols provide 40 random bits; uniqueness is enforced by the database, not by probability alone.
- GitHub Actions run 47521880033 completed successfully for the earlier 23-assertion suite. The expanded 27-assertion suite is under a new workflow run and has not yet been confirmed green.

## Remaining verification gaps
1. The expanded 27-assertion suite now forces a deterministic membership-code collision and verifies the retry branch assigns the next unique candidate.
2. The suite now forces a membership-code generator failure during signup and verifies the Auth user, application account and profile rows all roll back. The test also exercises transaction atomicity; the code row is never inserted because failure occurs before allocation completes.
3. A local CI pass is not a substitute for review of the eventual hosted project's grants, Auth settings, Storage policies, network restrictions, backups, and secrets.
4. Membership-code lookup must be implemented behind a rate-limited server-side endpoint. The code is an identifier, never an authentication factor; responses must not expose private profile or account-existence details.
5. No discovery, photo, verification, marriage-request, conversation, or messaging permissions are implemented. Do not add client-facing access until each domain has its own threat model, RLS matrix and negative tests.
6. Review deletion/retention obligations by target jurisdiction before retaining any verification, report, or audit metadata.

## Gate decision
Phase 1 database CI: PASS for commit 716df3255f41a7855018b4f23223399c48439ad4.
Preliminary static SQL review: no immediate unsafe search_path or broad client grant found in the reviewed migrations.
Production readiness: NOT APPROVED. No hosted database has been configured, and the verification gaps above remain open.
Next engineering task: finalize the profile/preferences/photo ERD, field-level visibility matrix, retention schedule and shared API contract before writing the next migration. Re-run CI after the new deterministic collision and rollback tests before accepting the expanded suite.
