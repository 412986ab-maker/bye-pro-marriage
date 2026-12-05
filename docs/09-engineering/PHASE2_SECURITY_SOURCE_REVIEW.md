# PHASE 2 — SECURITY SOURCE REVIEW

Date: 2026-12-05  
Branch: `implementation/phase-2-field-governance`  
Status: read-only source review; one authorization gap requiring decision closure; no runtime behavior changed.

## 1. Scope inspected

Reviewed the current branch sources:
- `supabase/functions/api-v1/index.ts`
- `supabase/functions/_shared/http.ts`
- `supabase/functions/_shared/http_test.ts`
- `supabase/migrations/20261205180249_initial_identity_and_profiles.sql`
- `supabase/migrations/20261205180303_platform_owner_foundation.sql`
- `supabase/migrations/20261205180718_private_profile_photo_storage.sql`
- `supabase/tests/identity_and_rls.test.sql`
- `docs/01-foundation/OWNER_CONTROL_PLANE_SPEC.md`
- `docs/03-data/ACCOUNT_AND_PROFILE_LIFECYCLE_CONTRACT.md`
- `docs/04-security/SECURITY_ARCHITECTURE.md`
- `docs/04-security/ACCESS_CONTROL_MATRIX.md`
- `docs/04-security/ACCOUNT_SESSION_AND_RECOVERY_CONTRACT.md`

The review used source and migration files only. No member rows, private profile values, credentials, or hosted configuration were read or changed.

## 2. Finding

### SEC-F-001 — Account status is not enforced by the current member API or owner RLS policies

**Evidence**
- `api-v1` validates the bearer token with Supabase Auth and derives `accountId` from the validated Auth user.
- After authentication, the function does not load or check `user_accounts.account_status` before serving `GET /me`, `GET /me/membership-code`, `GET /me/profile`, or `PUT /me/profile`.
- The current RLS policies on `user_accounts`, `membership_codes`, and `user_profiles` scope rows to `auth.uid()`, but do not include an account-status predicate.
- The profile update grant is correctly limited to `display_name`, `country_code`, `city_name`, and `visibility`; clients cannot directly update `account_status` or `profile_status`.
- Existing pgTAP coverage proves owner-row isolation and column grants, but does not exercise API/RLS behavior for each account status.

**Impact**
A still-authenticated account whose status is `restricted` or `suspended` may continue using the current self-service read/profile-update routes. The `closed` state also has no explicit route-level denial in this API, although account deletion and Auth/session behavior may affect reachability.

This is an authorization-policy gap in the current implementation boundary, not evidence of cross-account data access or privilege escalation. The exact capabilities permitted for `restricted`, `suspended`, and `closed` accounts are not yet approved.

**Decision dependency**
The lifecycle contract explicitly leaves capability-level semantics for `restricted`, `suspended` and `closed` open (D-061), and requires account-state effects to be reconciled with sessions, profile access, requests, conversations, media grants and notifications. Do not invent a blanket denial or a partial-access policy before that decision is approved.

**Required closure**
1. Approve a state-by-capability matrix for all member routes and client capabilities, including behavior during session refresh and after status changes.
2. Define whether status checks belong in a shared server authorization gate, database policy helper, or both; preserve defense in depth without duplicating inconsistent rules.
3. Add positive and negative tests for every physical account status across API routes and direct PostgREST/RLS access.
4. Verify that a status change takes effect on already-issued sessions and does not leave cached or derived access paths usable.
5. Document safe member-facing errors and audit requirements.

**Current action:** documentation only. No API, RLS, migration, client, or hosted setting was changed.

## 3. Controls verified in the inspected sources

### Authentication and actor derivation
- API accepts only a bearer token and calls Supabase Auth `getUser(accessToken)`.
- The actor UUID is derived from the validated Auth user; request-body account IDs and client role flags are not used.
- The API uses a request-scoped user client with the same bearer token and publishable/anon key, not a service-role client.

### Database boundaries
- Account, membership-code and profile tables have RLS enabled.
- Account and membership-code reads are owner-scoped; profile reads and updates are owner-scoped.
- Authenticated clients cannot insert/delete account/profile rows or update account status, profile status, or membership-code values.
- The owner registry and owner public-profile tables have RLS enabled, no direct anon/authenticated grants, and service-role grants only. No owner console/API is implemented in the inspected member API.
- Profile-photo Storage is private and has four owner-path policies bound to `auth.uid()`; no cross-member read policy exists.

### HTTP boundary
- CORS removes the SDK wildcard and permits only exact configured browser origins; requests without Origin remain eligible for bearer-authenticated native clients.
- Route extraction rejects traversal and malformed encoded path segments.
- Responses set `Cache-Control: no-store`.
- HTTP tests cover exact-origin allowlisting, rejection, native requests without Origin, supported methods and path traversal.

## 4. Review limits and next gates

- This source review is not a penetration test, legal assessment, hosted-production audit or proof of provider-wide session revocation.
- The hosted Preview catalog was previously inspected read-only; this review did not repeat hosted catalog queries.
- No decision was closed. D-061 remains an explicit blocker for account-status capability semantics; D-062 concerns published-version behavior during review and is separate.
- No Phase 2 tables, endpoints, UI, SDKs, telemetry, device tokens, personal-data collection or hosted changes were introduced.
- No APK was built; no PR was opened; no merge or deployment occurred.

## 5. Conclusion

The existing implementation has sound baseline boundaries for Auth UUID derivation, owner-scoped RLS, restricted column grants, private owner tables, private owner-only photo storage and exact-origin CORS. The key actionable gap is the absence of an explicit account-status authorization gate on the current self-service API and corresponding status-specific tests. Resolve D-061 before implementing the gate so the behavior is deliberate, consistent and testable rather than guessed.
