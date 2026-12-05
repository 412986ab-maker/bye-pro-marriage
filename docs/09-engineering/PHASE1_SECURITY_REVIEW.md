# PHASE 1 — SECURITY REVIEW

Review date: 2026-12-05  
Scope: identity, membership-code allocation, RLS, data-integrity migrations, platform-owner registry/page foundation and the verified CI runs.  
Status: earlier Phase 1 suites passed; the current 51-assertion owner-foundation suite is awaiting CI. This is not a production security certification.

## 1. CI evidence

### Previously verified baseline
- Workflow run: 47525578265.
- Commit: `d3cafd3e115508a712b5ab53fc7c3a193d066da6`.
- `repository-checks`: PASS.
- `database-tests`: PASS.
- All five migrations applied to a clean local database.
- pgTAP: `All tests successful`, `Files=1, Tests=35`, `Result: PASS`.

### Current owner-foundation revision
- Adds migration `20261205000600_platform_owner_foundation.sql` for the UUID-bound owner registry and separate official page.
- Adds migration `20261205000700_numeric_membership_codes_and_owner_code.sql` to reserve `MRG-PRO-0000` and enforce numeric-only ordinary member codes.
- Expands the suite to 51 assertions, including numeric-code lifecycle checks and a generator-independent reserved-code constraint fixture.
- Adds tests for owner-code reservation, owner-registry/page privacy, trusted-backend read grants, UUID-bound owner provisioning, owner email change stability, code assignment and singleton-owner enforcement.
- Current revision must not be treated as passed until GitHub Actions reports both jobs successful on its exact head commit.

## 2. Verified design and implementation boundaries

- `user_accounts`, `membership_codes`, `user_profiles`, `platform_owner_registry` and `platform_owner_public_profile` enable RLS.
- No public/member-wide profile-discovery policy exists.
- Account and membership rows are read-only to ordinary clients; profile updates are column-limited.
- Signup creation is trigger-driven. Membership-code generation and allocation each have a bounded retry limit of 10 and fail closed on exhaustion.
- Database constraints enforce membership-code format and active/reserved lifecycle consistency.
- Deleted accounts leave ownerless reserved membership-code tombstones.
- The code `MRG-PRO-0000` is reserved for the platform owner and cannot be allocated by the normal unique-code generator.
- Owner authority is stored against an immutable Auth UUID in a singleton registry, not against an email address.
- The owner registry has no direct anon/authenticated grants. The trusted service role has SELECT only.
- Owner public-page metadata is separate from matrimonial profile/discovery. Its table has no direct anon/authenticated grants; trusted service role has SELECT/UPDATE only.
- The owner registry references `user_accounts` with `ON DELETE RESTRICT`, preventing silent deletion of the owner account.
- Owner provisioning is a trusted operator workflow, not an email-triggered role grant or client-callable function.
- Email change is designed to retain the same Auth UUID and therefore preserve owner role, code and owner page.

## 3. Security decisions

- Initial owner email `ab.alsaleh0@gmail.com` is used only once to identify and verify the intended Auth account during provisioning.
- Never use email, JWT email claims, display names, profile fields or membership codes as owner authorization credentials.
- The unique owner code is an identifier, not a secret, password, OTP or authentication factor.
- The owner page is separate from marriage discovery by default and must use an explicit server-side output projection.
- A platform-owner badge proves only the platform role, not personal identity, character or marital suitability.
- Owner email changes require an authenticated account-security flow, new-address verification, recent-session/step-up checks and notification of the previous address where supported. Mandatory MFA is a production gate.
- Sensitive administrative actions must be audited; the owner role is not a reason to bypass evidence, safety review, or privacy controls.

## 4. Remaining verification and production gaps

1. The latest 51-assertion owner-foundation suite needs a green CI run on the exact current head.
2. No hosted Supabase project or production database is configured.
3. Owner UUID provisioning has not been run on a hosted Auth account. The email address alone must not activate privileges.
4. Web and Android provide authenticated email-change request flows. Android first calls Supabase Auth reauthenticate() and submits the resulting nonce with updateUser; hosted email policy, real redirect confirmation, delivery/rate limits and mandatory owner MFA/AAL2 still have not been configured or verified.
5. Owner console and dedicated owner page UI/API are not implemented.
6. Audit-event infrastructure, safe owner-transfer workflow and owner recovery/continuity controls are not implemented.
7. Storage buckets, upload validation, malware/content scanning, private object policies and signed URL expiry are not implemented.
8. Profile discovery, private identity, partner preferences, verification, marriage requests, conversations, messages, reports and moderator workflows remain design-only.
9. Membership-code lookup must be rate-limited and enumeration-resistant.
10. Jurisdiction-specific retention, privacy, age and verification rules remain to be reviewed before any country launch.

## 5. Gate decision

- Baseline database CI: **PASS** for commit `d3cafd3e115508a712b5ab53fc7c3a193d066da6` (35 assertions).
- Current owner-foundation database CI: **PENDING** until the latest workflow completes on the current head.
- Production readiness: **NOT APPROVED**.
- Do not deploy or merge the owner foundation until its current tests pass and the hosted provisioning, MFA, email-change and audit controls are reviewed.
