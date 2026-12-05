# SHARED BACKEND API CONTRACT
Version: 0.3-draft | Base path: /api/v1 | Status: authenticated account and private own-profile routes implemented locally; remaining routes are staged

## 1. Purpose
The website (Next.js) and Android application (Flutter) must call the same versioned backend contract. They must not implement separate privacy, matching, membership, or authorization rules.

## 2. Proposed deployment boundary
- Supabase Auth issues access tokens.
- Supabase Edge Functions host the shared server-side API. Each `api-v1` request creates a fresh, user-scoped `@supabase/supabase-js` client using the caller's bearer token.
- The implemented member routes validate the bearer token with `supabase.auth.getUser(accessToken)` against the Supabase Auth service, then use that same token in the request-scoped Postgres client. PostgreSQL RLS remains the row-level authorization boundary.
- The current function does not instantiate a service-role/admin client and does not need a service-role key. The publishable key (or legacy anon key) only identifies the project; the user's access token provides the database role and row-level identity.
- Service-role/secret keys must never be shipped to browser/mobile clients. Any future privileged function must independently validate identity, role, purpose, ownership, block state and consent, and emit audit events.
- Public client access to profile, verification, photos, requests and messages is denied until the corresponding endpoint and policy are implemented.
- API responses use explicit DTO projections; never serialize whole database rows.

## 3. Common request rules
- Authorization: Bearer access token for all member endpoints.
- Content-Type: application/json; UTF-8.
- UUIDs are internal resource identifiers; membership codes are never bearer tokens.
- Pagination uses opaque cursor tokens, with a bounded page size.
- Mutating requests accept Idempotency-Key where retries could duplicate a state transition.
- Server timestamps are UTC ISO-8601.
- Clients must not submit owner_id, account_id, verification status, moderation status, publication status, or message sender identity as authoritative values.
- The server derives account identity from the verified Auth JWT subject, never from email, profile fields, or a submitted account selector.
- Reject unknown privileged fields rather than silently accepting them.
- Responses use `Cache-Control: no-store` and a server-generated request ID.

## 4. Standard response and error envelope
Success:
~~~json
{
  "data": {},
  "meta": {
    "request_id": "server-generated",
    "next_cursor": null
  }
}
~~~
Error:
~~~json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "The request could not be processed.",
    "field_errors": {},
    "request_id": "server-generated"
  }
}
~~~
Do not return stack traces, SQL errors, provider secrets, private account existence, or moderation heuristics.

Standard status mapping:
- 400 malformed request
- 401 missing/invalid/expired authentication
- 403 authenticated but not authorized
- 404 absent or intentionally undiscoverable resource
- 409 state conflict / idempotency conflict
- 422 field validation failure
- 429 rate limit
- 500 generic unexpected failure with request ID only

## 5. Implemented endpoint catalogue

### GET /me
- Returns the caller's current account status, account creation timestamp and own active membership code.
- Account UUID is resolved only from the verified JWT subject.
- Query uses the caller's RLS-scoped context and an explicit response projection.
- Does not expose email, legal identity, private profile fields, verification evidence, owner registry or admin metadata.

### GET /me/membership-code
- Returns only the caller's active permanent membership code.
- Ordinary-member codes follow `MRG-NNNN-NNNN` using decimal digits; the reserved platform-owner exception is `MRG-PRO-0000`.
- Codes are identifiers, never passwords or bearer tokens, and are never reissued after account deletion.
- No account ID, email or another member's code can be supplied as a selector.

### GET /me/profile
- Returns only the current member's own profile fields: display name, country code, city name, publication state, visibility and update timestamp.
- Requires the verified JWT subject and uses the caller's RLS-scoped client.
- Default visibility is `private`; choosing another visibility does not publish a draft profile or enable discovery.

### PUT /me/profile
- Updates only `display_name`, `country_code`, `city_name` and `visibility`.
- Unknown fields, account IDs, publication state, verification state and moderation fields are rejected.
- Display name and city are bounded to 100 characters; country uses a two-letter code; a city requires a country.
- The profile remains in its current lifecycle state; this route cannot submit for review or publish.

## 6. Staged routes — not implemented
The following routes are contract proposals only. They return 404 until separately implemented and tested.

### Account and own profile
- GET /me/preferences — own private partner preferences.
- PUT /me/preferences — update own preferences.
- POST /me/profile/submit-review — request review/publication; server validates required legal and safety gates.
- POST /me/profile/hide — hide own profile.
- POST /me/account/export — create authenticated export job.
- POST /me/account/deletion-request — start deletion confirmation workflow.

### Membership code
- Format for ordinary members: `MRG-NNNN-NNNN`, with decimal digits only; example: `MRG-4827-1936`.
- Reserved owner exception: `MRG-PRO-0000`; it is never generated or allocated to an ordinary member.
- Codes are globally unique, permanent, and never reissued after account deletion. A code is an identifier only, not an authentication credential.
- POST /membership-code/lookup — future authenticated, rate-limited lookup; response must be minimal and must not expose private profile or confirm sensitive account state. Not available in Phase 1.

### Discovery
- GET /discovery/profiles — authenticated search over published, eligible profiles only.
- Query filters are allowlisted, validated, bounded and rate-limited.
- Response is an explicit field projection honoring per-field visibility, blocks and eligibility.
- No raw table access, unrestricted search, or arbitrary sorting/filter expressions.

### Photos
- POST /me/photos/upload-intent — issue constrained upload intent for a private object path.
- POST /me/photos/{photo_id}/complete — server verifies object ownership, actual file signature, size, checksum and moderation state.
- DELETE /me/photos/{photo_id} — owner deletion and grant revocation.
- POST /profiles/{profile_id}/photos/access — request or grant access only under approved product policy.
- GET /profiles/{profile_id}/photos/{photo_id}/access — short-lived authorized access; no permanent public URL.

### Marriage requests and conversations
- POST /marriage-requests — create request to an eligible profile; server blocks self-request, duplicates, blocked pairs, rate abuse and ineligible states.
- GET /me/marriage-requests — own incoming/outgoing requests with cursor pagination.
- POST /marriage-requests/{id}/accept
- POST /marriage-requests/{id}/decline
- POST /marriage-requests/{id}/withdraw
- GET /me/conversations — conversations for current participant only.
- GET /conversations/{id}/messages — verify membership and relationship state.
- POST /conversations/{id}/messages — verify mutual acceptance, membership, block state and safety limits.
- Conversation creation is a server-side consequence of valid mutual acceptance, not a client-created resource.

### Platform owner control plane

Implementation and security gates are governed by `docs/01-foundation/OWNER_CONTROL_PLANE_SPEC.md`. The route list below is a future contract only; it does not indicate that any owner endpoint currently exists.

- No owner route is implemented by this member API yet.
- Every future `/owner/*` operation requires the backend to resolve the current authenticated Auth UUID and match it against the private singleton `platform_owner_registry`.
- Never authorize through an email address, JWT email claim, display name, client-provided role, profile flag, or membership code.
- `GET /owner/console` — owner-only dashboard summary and operational queues.
- `GET /owner/public-profile` and `PUT /owner/public-profile` — retrieve/update the dedicated official owner page, with server-side field allowlists.
- `POST /owner/security/email-change` — start the Supabase Auth email-change flow; confirm the new address and keep the same Auth UUID and owner state.
- `GET /owner/audit-events` — retrieve scoped owner-visible audit events; the endpoint must not reveal secrets or routine private message contents.
- Future account, verification, moderation, catalog and platform-configuration operations must be separately scoped and audited. Ownership does not remove the need for purpose, reason, state validation, and traceable records.
- The `service_role` key is server-only and must never be shipped to Next.js browser bundles, Flutter builds, or user devices.
- The owner public page is a separate official identity, not automatically a matrimonial discovery profile. It uses an explicit public DTO; owner settings and the registry remain private.

### Safety
- POST /reports — submit a report with category and optional evidence reference.
- POST /blocks and DELETE /blocks/{target_id} — manage blocks.
- POST /appeals — appeal an eligible moderation decision.
- Moderator endpoints are separate, privileged and audit-logged; never exposed to ordinary member tokens.

## 6. State transition rules
- Profile: draft -> pending_review -> published; owner may hide; moderation may suspend with reason and appeal path.
- Marriage request: pending -> accepted | declined | withdrawn | expired. Only recipient can accept/decline; only sender can withdraw. Terminal states cannot be silently reopened.
- Conversation: created only after valid mutual acceptance; access requires current membership and no blocking/termination condition.
- Photo: pending_upload -> pending_scan -> approved | rejected; only approved media can be considered for display, and access still requires authorization.
- Verification is governed by `docs/03-data/IDENTITY_AND_AGE_VERIFICATION_CONTRACT.md`: provider case status and platform eligibility decision are separate; only the trusted server policy workflow can record a platform decision. No verification route is implemented.

## 7. Authentication, CORS and abuse controls
- The Edge Function keeps Supabase JWT verification enabled and creates a user-authenticated Supabase context.
- All database reads use the caller's RLS-scoped client; the API never trusts a client-supplied account UUID.
- The Edge Function applies an exact-origin allowlist from `APP_ALLOWED_ORIGINS` before authentication or data access; an unconfigured browser origin receives `403 ORIGIN_NOT_ALLOWED` and no data DTO. Native clients without an Origin header still require a valid bearer token.
- CORS is defence-in-depth, not authentication or authorization. The local Supabase Kong gateway may append its default permissive `Access-Control-Allow-Origin: *` header even to the function's 403 response; this does not grant account data because the function has already rejected the request. JWT validation and PostgreSQL RLS remain the security boundary.
- The local default function allowlist is localhost only. Before production, verify the deployed gateway's actual CORS behavior and configure the intended HTTPS website origins where the hosting platform supports it. Never rely on CORS instead of bearer validation, RLS, resource ownership and consent checks.
- Rate limits by account, IP/network signal and endpoint risk; avoid treating a shared IP as proof of multiple accounts.
- Enumeration-resistant lookup and generic 404 responses where disclosure is unsafe.
- Server-side validation and authorization on every request; never trust UI state.
- Idempotency for create/accept/decline/send operations.
- Audit sensitive administrative actions and exceptional access.
- Do not expose raw verification data, private preferences, hidden profile fields or internal risk scores.
- AI-assisted safety signals are triage only; consequential actions require evidence, human review and appeal.

## 8. Contract acceptance gates
- [ ] OpenAPI 3.1 document generated from the agreed schema.
- [x] Auth JWT validation for the two local read routes.
- [x] Current account and own membership code use the same RLS-scoped backend contract.
- [x] Request/response DTOs defined for implemented routes.
- [ ] Authorization matrix tested for every endpoint and role.
- [ ] Rate limits, idempotency and cursor pagination tested.
- [ ] State machine concurrency tests completed.
- [ ] No endpoint returns unrestricted database rows.
- [ ] API contract tests run in CI before client integration.
## 9. Marriage requests and conversations — binding security contract

The detailed authoritative design is `docs/03-data/MARRIAGE_REQUEST_AND_CONVERSATION_CONTRACT.md`. It governs all future request/conversation endpoints and overrides any looser interpretation of the route sketches in Section 6.

The route sketches remain unimplemented and unavailable. In particular:
- `POST /conversations` is prohibited.
- The server creates exactly one conversation only as part of the atomic `pending → accepted` recipient transition.
- Sender/actor/participant/message-sender identity is derived from the verified JWT and trusted request state, never from client-supplied IDs.
- Every read/send rechecks participant membership, account status, block state and country/policy feature gates; unavailable policy checks fail closed.
- Request mutations are server-authorized, idempotent, timestamped and append-only audited. Terminal states cannot be reopened.
- Hidden-account enumeration is prevented through generic responses.
- All request, conversation, message and attachment fields remain blocked from migrations/DTOs until individually approved in the field dictionary and the contract's open decisions are resolved.

Do not implement these endpoints or expose client functionality until the contract release gate, final ERD, OpenAPI 3.1 DTOs and positive/negative/concurrency tests are approved.

## 8. Identity and age-verification API boundary

The normative design is `docs/03-data/IDENTITY_AND_AGE_VERIFICATION_CONTRACT.md`. No verification endpoint or provider callback is implemented in the current API. Any future route must:
- derive the account from the validated JWT and bind provider cases server-side;
- never accept a client-supplied verification outcome, policy version, provider case identity or reviewer decision;
- keep provider evidence and secrets server-side and return only a minimal member-safe status;
- distinguish provider processing status from the platform's country/feature eligibility decision;
- fail closed on unknown/stale policy, country mismatch, provider outage or inconclusive required evidence;
- pass country-specific privacy, retention, deletion, residency, security and appeal approvals before being added to OpenAPI.

The staged route list above is not permission to implement verification before those approvals.


## 9. Safety reports, blocks and moderation API boundary

The normative design is `docs/03-data/SAFETY_REPORTS_BLOCKS_AND_MODERATION_CONTRACT.md`. The current API has no report, block, case-management, evidence, appeal or moderation-enforcement endpoint. Future routes must derive the reporter/blocker from the verified JWT, enforce bilateral blocks and current restrictions server-side, return only the caller's safe report receipt/status, and never expose reporter identity, evidence or moderator notes to the reported member.

Any moderator operation requires a separately authorized, case-scoped capability and immutable audit. A report does not itself prove a violation or automatically suspend an account. Do not add routes or DTOs until country categories, staffing, evidence lifecycle, block effects, restrictions and appeal decisions are approved.


## 10. Privacy and media API boundary

The normative design is `docs/03-data/PRIVACY_AND_MEDIA_ACCESS_GRANTS_CONTRACT.md`. The current API does not implement field-level audience management, consent capture, photo grants, signed media delivery or an authenticated media proxy.

Future endpoints must derive owner/grantor/grantee from the validated JWT and server-resolve exact media resources. They must never accept a client-selected owner, grantor, grant status, consent timestamp, storage path or verification flag as authority. Every media read must re-check current grant, profile/media lifecycle, moderation, block, account restriction and country-feature policy. Do not expose signed URLs or object keys in discovery DTOs or persist them as durable grant records.


## 11. Data rights and deletion API boundary

The normative design is `docs/03-data/DATA_RIGHTS_RETENTION_AND_DELETION_CONTRACT.md`. No rights-request, export, correction, deletion orchestration or legal-hold API is implemented. Future routes must derive the subject from the validated JWT, return allowlisted data only, prevent cross-account export, keep legal-hold operations separately privileged and never claim completion before eligible primary/processor/backup work is reconciled.


## 12. Notification and audit API boundary

Notification preferences, inbox, device endpoint registration, durable outbox and provider delivery are not implemented in the current API. Any future notification is derived from committed server-side domain events; push payloads are generic, and deep links resolve through authenticated server-side authorization. Apply `docs/03-data/NOTIFICATION_DELIVERY_AND_PREFERENCES_CONTRACT.md`.

Sensitive state transitions, consent and privileged reads require the actor/resource/purpose/outcome audit semantics in `docs/04-security/AUDIT_AND_CONSENT_LEDGER_CONTRACT.md`. No client may submit an authoritative audit event, actor role, consent timestamp or provider token owner.


## 13. Abuse prevention and enforcement boundary

Future anti-abuse controls must be enforced server-side and derive actor identity from validated authentication. Client-supplied risk scores, verification flags, device identities or moderator decisions are never authoritative. Anti-enumeration responses must not disclose hidden-account existence. Apply `docs/03-data/ABUSE_FRAUD_AND_PLATFORM_INTEGRITY_CONTRACT.md`; this reference does not authorize risk fields, telemetry, enforcement endpoints or automated penalties.


## 14. Authentication and session boundary

Every protected route validates the provider session and derives the Auth UUID server-side. Client-supplied subject, role, MFA flag, verification flag or membership code is never authoritative. Sensitive routes re-check current account state and required assurance. Apply `../04-security/ACCOUNT_SESSION_AND_RECOVERY_CONTRACT.md`; do not add custom recovery/session routes before provider behavior and policy are approved.


## 15. Lifecycle mutation boundary

Future lifecycle mutations must be explicit server-side commands, not generic row updates. Derive actor from validated JWT, validate current/expected state and resource scope, re-evaluate policy and country gates, apply idempotency/concurrency controls, and emit minimized audit events. Apply `docs/03-data/ACCOUNT_AND_PROFILE_LIFECYCLE_CONTRACT.md`; no lifecycle endpoint is authorized by this reference.
