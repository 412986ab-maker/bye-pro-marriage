# PHASE 1 — SECURITY REVIEW

Review date: 2026-12-05  
Scope: static review of the three identity migrations, the 27-assertion pgTAP suite, and the Phase 1 GitHub Actions run.  
Status: Phase 1 database quality gate passed. This is not a production security certification.

## 1. CI evidence

- GitHub Actions workflow run: 47523915419.
- Tested commit: a15ed6606f18303b3bf91454d53b32ac63d5d148.
- `repository-checks`: PASS.
- `database-tests`: PASS.
- Supabase local stack started successfully.
- All migrations applied to a clean local database.
- pgTAP output: `All tests successful`, `Files=1, Tests=27`, `Result: PASS`.
- The expanded suite includes deterministic membership-code collision retry and signup rollback assertions.

## 2. Verified by source inspection

- `user_accounts`, `membership_codes` and `user_profiles` have RLS enabled.
- There is no public/member-wide profile-discovery policy in Phase 1.
- Client grants are narrow: account and membership rows are read-only; profile updates are column-limited.
- Account/profile/code creation is trigger-driven; clients cannot insert or delete these rows directly.
- Membership codes have a database UNIQUE constraint; collision retry is enforced by `ON CONFLICT (code) DO NOTHING` in the signup trigger.
- On account deletion, the membership code becomes ownerless and reserved; the tombstone prevents code reuse.
- SECURITY DEFINER functions use an empty `search_path` and schema-qualified object references.
- Execution on privileged helper/trigger functions is revoked from PUBLIC, anon and authenticated.
- The code alphabet contains 32 symbols. Eight symbols provide 40 random bits; uniqueness is enforced by the database constraint and retry loop, not probability alone.
- Membership codes remain identifiers only; they are not authentication credentials.

## 3. Test coverage confirmed

The 27 assertions cover:
- Auth signup creates the application account, profile and membership code.
- Membership-code format and uniqueness across fixture accounts.
- Owner-only reads under authenticated RLS.
- Cross-account profile/account/code isolation.
- Allowed owner profile update and denial of cross-account update.
- Client grants do not permit privileged account, status or membership-code mutation.
- Anonymous access is not granted.
- Account deletion reserves the existing membership code.
- A deterministic collision forces the allocation retry branch and assigns a fresh unique code.
- A forced generator error rolls back the Auth user, application account and profile rows.

## 4. Remaining security and production gaps

1. No hosted Supabase project or production database is configured or approved.
2. Hosted Auth settings, OTP provider, redirect allowlists, password policy, rate limits and abuse controls have not been verified.
3. Storage buckets, upload validation, malware/content scanning, private object policies and signed URL expiry are not implemented.
4. Profile discovery, private identity, partner preferences, verification, marriage requests, conversations, messages, reports and moderator workflows are design-only.
5. Membership-code lookup must be implemented through a rate-limited server-side operation. It must not reveal private profile or account-existence details.
6. The profile dictionary, ERD, retention schedule, jurisdiction rules and API DTOs still need product/legal/security approval before further domain migrations.
7. Backup expiry, deletion replay, incident response, monitoring, key rotation and operational access controls remain unverified.
8. A passing local CI suite proves the tested migration and assertions work in that runner; it does not certify all hosted configuration or production operation.

## 5. Gate decision

- Phase 1 database CI: **PASS** for commit `a15ed6606f18303b3bf91454d53b32ac63d5d148`.
- Preliminary static SQL review: no immediate broad client grant or unsafe SECURITY DEFINER search_path found in the reviewed migrations.
- Production readiness: **NOT APPROVED**.
- Next engineering task: resolve the documented profile/identity/privacy decisions and reconcile controlled geography, field visibility, retention and API contracts before writing new migrations.
- Do not expose profile discovery, photo access or private interactions until their dedicated authorization and negative tests pass.
