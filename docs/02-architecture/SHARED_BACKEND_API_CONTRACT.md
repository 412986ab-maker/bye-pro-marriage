# SHARED BACKEND API CONTRACT
Version: 0.1-draft | Base path: /api/v1 | Status: contract proposal, no endpoints deployed

## 1. Purpose
The website (Next.js) and Android application (Flutter) must call the same versioned backend contract. They must not implement separate privacy, matching, membership, or authorization rules.

## 2. Proposed deployment boundary
- Supabase Auth issues access tokens.
- A shared server-side API layer (initial candidate: Supabase Edge Functions) validates the bearer token and resolves the authenticated account UUID.
- PostgreSQL is the source of truth; RLS remains enabled.
- Service-role credentials are never shipped to browser/mobile clients. Any privileged function using them must independently validate identity, role, purpose, ownership, block state and consent, and must emit an audit event.
- Public client access to profile, verification, photos, requests and messages is denied until the corresponding endpoint and policy are implemented.
- API responses use explicit response DTOs; never serialize database rows directly.

## 3. Common request rules
- Authorization: Bearer access token for all member endpoints.
- Content-Type: application/json; UTF-8.
- UUIDs are internal resource identifiers; membership codes are never bearer tokens.
- Pagination uses opaque cursor tokens, with a bounded page size.
- Mutating requests accept Idempotency-Key where retries could duplicate a state transition.
- Server timestamps are UTC ISO-8601.
- Clients must not submit owner_id, account_id, verification status, moderation status, publication status, or message sender identity as authoritative values. The server derives them from the authenticated context.
- Reject unknown privileged fields rather than silently accepting them.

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

## 5. Endpoint catalogue — staged, not yet implemented

### Account and own profile
- GET /me — current account summary, membership code, safe verification state.
- GET /me/profile — owner's complete editable profile projection.
- PUT /me/profile — replace editable profile fields; server allowlist and validation.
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
- GET /me/membership-code — return only the caller's own permanent code.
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

- Every `/owner/*` operation requires the backend to resolve the current authenticated Auth UUID and match it against the private singleton `platform_owner_registry`.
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
- Verification: pending -> approved | rejected | needs_more_information; only trusted verification workflow can set outcomes.

## 7. Security and abuse controls
- Rate limits by account, IP/network signal and endpoint risk; avoid treating a shared IP as proof of multiple accounts.
- Enumeration-resistant lookup and generic 404 responses where disclosure is unsafe.
- Server-side validation and authorization on every request; never trust UI state.
- Idempotency for create/accept/decline/send operations.
- Audit sensitive administrative actions and exceptional access.
- Do not expose raw verification data, private preferences, hidden profile fields or internal risk scores.
- AI-assisted safety signals are triage only; consequential actions require evidence, human review and appeal.

## 8. Contract acceptance gates
- [ ] OpenAPI 3.1 document generated from the agreed schema.
- [ ] Auth token validation and account mapping tested.
- [ ] Request/response DTOs shared by web and Android.
- [ ] Authorization matrix tested for every endpoint and role.
- [ ] Rate limits, idempotency and cursor pagination tested.
- [ ] State machine concurrency tests completed.
- [ ] No endpoint returns unrestricted database rows.
- [ ] API contract tests run in CI before client integration.
