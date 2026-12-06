# PROFILE PUBLICATION AND MEMBER DISCOVERY CONTRACT

Version: 0.1-draft  
Status: normative design contract; no migration, data collection or feature enablement  
Applies to: shared backend, Next.js web and Flutter Android

## 1. Purpose

Define one server-authoritative lifecycle for a member profile from private draft through review, publication, discovery, hiding, suspension and deletion. Define the narrow discovery projection returned identically to web and Android.

This contract must be read with:
- `PHASE2_FIELD_DICTIONARY.md`
- `PROFILE_VISIBILITY_AND_LIFECYCLE_MATRIX.md`
- `PHASE2_SCHEMA_FREEZE.md`
- `COUNTRY_LAUNCH_READINESS_GATE.md`
- `SHARED_BACKEND_API_CONTRACT.md`
- `DATABASE_ERD.md`
- `PHASE2_IMPLEMENTATION_READINESS_GAP_REGISTER.md`

It is design-only. It does not approve a field, launch country, schema, endpoint or UI.

## 2. Security invariants

1. The server and database decide eligibility and visibility. Client-side hiding is not authorization.
2. A new profile starts private and unpublished.
3. A profile is discoverable only when every required gate passes: authenticated eligible member, active account, approved age/identity outcome under the launch-country policy, country feature enabled, publication review passed, owner publication action recorded, and no block or restriction that suppresses discovery.
4. An unassessed, unavailable or inconsistent country/policy result fails closed. Do not fall back to a global default.
5. The caller's identity comes from the verified JWT. Client-supplied owner IDs, verification flags, publication states, moderation states and timestamps are never authority.
6. Every response is a purpose-built DTO allowlist. Never serialize a database row or return private profile/preferences/identity data.
7. The same API contract and authorization rules apply to web and Android.
8. Search results must not reveal whether an undiscoverable account exists.
9. Membership code is not a discovery credential and must not be used as a substitute for authentication.
10. AI ranking or safety signals cannot override eligibility, owner visibility, blocks, or a human moderation decision.

## 3. Profile lifecycle

The candidate lifecycle below is the required design shape; exact transitions, publication requirements and reviewer workflow remain subject to product/security approval.

| State | Meaning | Discovery | Permitted transition authority |
|---|---|---|---|
| `draft` | Private profile being prepared | Never | Owner edits; owner submits when all gates pass |
| `pending_review` | Submitted and awaiting required review | Never | Trusted review workflow |
| `changes_requested` | Owner action required before review can continue | Never | Assigned reviewer requests; owner edits/resubmits |
| `approved_unpublished` | Review passed, owner has not published | Never | Owner explicitly publishes; server rechecks all gates |
| `published` | Eligible, owner-published profile | Conditional | Owner hides/edits; trusted workflow may restrict/suspend |
| `hidden` | Owner has withdrawn discovery visibility | Never | Owner may request publication again, subject to policy |
| `suspended` | Restricted by authorized safety/moderation workflow | Never | Authorized case-scoped workflow only |
| `rejected` | Publication rejected under a recorded reason/category | Never | Owner may appeal or correct only where policy permits |
| `deletion_pending` | Account/profile deletion workflow underway | Never | Trusted deletion workflow |
| `deleted` | Profile data deleted/de-identified under approved schedule | Never | Terminal except legally approved retained records |

No client can directly set any lifecycle state. State changes must be validated, timestamped by the server, attributable and auditable. The exact appeal, resubmission and deletion semantics must be reconciled with the moderation and retention contracts before implementation.

## 4. Publication gates

Before a server may move a profile to `published`, it must evaluate all of the following in one authoritative policy decision:

- Account is authenticated, active and not suspended/restricted from publication.
- Country is selected from the approved controlled catalogue.
- Country is `approved_for_launch` for the relevant feature, not merely present in a list.
- Country policy service is available and returns the current approved policy version.
- Age eligibility is confirmed by the trusted workflow for that jurisdiction; the raw date of birth is not returned to clients or discovery.
- Required identity/verification checks for that jurisdiction are complete.
- Profile contains only fields that are approved for collection and publication in that country.
- Every field has an explicit permitted audience; private remains the default.
- Required moderation/review is complete.
- Owner has explicitly requested publication after seeing the applicable notice/consent version.
- No active block, safety restriction or policy denial prevents publication.

If any dependency is unavailable, missing, stale or contradictory, publication is denied with a safe actionable status. Do not partially publish.

## 5. Owner edit and re-review behavior

- Owner edits can only target explicitly allowlisted owner-editable fields.
- Owner cannot edit verification outcomes, moderation state, publication timestamps, internal risk indicators, reviewer identity, country approval or audit metadata.
- Edits to a published profile must not silently broaden visibility.
- The product must decide which edits require re-review. Until that policy is approved, edits to any field that can affect eligibility, identity, safety or public representation must not be automatically republished.
- D-062 is approved: while a replacement edit is under review, the last approved/published projection remains visible. The pending edit and any changed field values remain private until the exact snapshot is approved. The owner may hide the published profile at any time; an authorized safety/legal decision may also suppress it immediately. Approval of the pending snapshot does not publish it automatically unless the separate publication gate is satisfied.
- A profile version or equivalent immutable review snapshot is required conceptually so a reviewer evaluates the exact submitted content, not a moving live record.

## 6. Discovery query contract

Future route sketch only; not implemented:
- `GET /discovery/profiles`

The endpoint must:
- Require a valid authenticated session.
- Require the requesting account itself to pass account, age/identity, country and feature eligibility gates.
- Return only published profiles whose own eligibility and country gates pass at query time.
- Exclude self, blocked pairs in either direction, suspended/restricted accounts and profiles hidden or removed from discovery.
- Apply server-owned allowlisted filters only. No arbitrary SQL expressions, raw column names, unbounded sort keys or caller-supplied joins.
- Use bounded cursor pagination. Page-size maximum and rate thresholds remain decisions to approve; no numeric values are invented here.
- Use a stable server-defined sort order with a deterministic tie-breaker. Ranking criteria and personalization require separate approval and explainability review.
- Avoid exact counts and distinguishable error messages that reveal hidden, suspended, blocked or nonexistent account records.
- Avoid exposing internal account UUIDs, membership codes, email/phone, verification provider references, private preferences, internal risk scores, exact birth dates, photo object keys or hidden fields.
- Re-evaluate authorization on every page request; cursors are not access tokens and cannot preserve revoked eligibility.
- Reject unsupported filters and unknown query keys rather than silently accepting them.

A search response must not be interpreted as proof that no account exists. It only represents the caller's currently authorized discovery projection.

## 7. Discovery card and detail projections

The exact public fields are not yet approved. Until product and privacy review approves a field-by-field projection, discovery remains disabled.

When approved, the card DTO should be a minimal subset of:
- opaque profile reference scoped to discovery;
- owner-approved display name;
- owner-approved coarse country/city labels;
- approved optional profile attributes;
- approved biography/intent summary;
- approved photo presentation references only where a valid photo grant exists.

The detail DTO is separately allowlisted. A field appearing on a card does not automatically authorize additional detail fields.

Never return:
- Auth UUID, membership code, login email, phone or credentials;
- full date of birth, legal identity documents or provider evidence;
- private partner preferences or matching inputs;
- hidden profile fields or unpublished edits;
- report/reporter identity, moderator notes or case evidence;
- internal fraud/risk scores, model explanations containing private data, or administrative flags;
- storage object keys or permanent public media URLs.

## 8. Privacy, blocks and safety

- Blocks are symmetric for discovery suppression: each member must disappear from the other's search results and profile access.
- A block must be checked on every profile detail, photo grant, request, conversation and message operation, not only when a search query is run.
- Unblocking must not restore old photo grants or reopen terminal requests. Under approved D-019, an accepted conversation stays inaccessible while the block is active and is not restored by unblock; a new request and fresh mutual acceptance are required. Pending requests become terminal `blocked`. These selected effects still require transactional enforcement in the future request/conversation/media/notification routes.
- Account restriction, suspension or country feature disablement must take effect server-side without waiting for client refresh.
- Reports must not disclose reporter identity to the reported member.
- Moderator access to profile/identity evidence is case-scoped and logged. No broad search across private profiles.
- Search, profile-view and membership-code lookup telemetry must not become a covert way to reveal hidden members. Define purpose, access, minimization and retention before collecting it.

## 9. Country feature gates

Use explicit feature-level country status rather than one broad country-enabled flag. At minimum, the policy model must distinguish registration, profile completion, verification, publication, discovery, photo access, marriage requests and messaging.

For each country/feature, the gate must expose a server-owned decision and policy version. A country may be approved for one feature and disabled for another only if the legal and operational review explicitly supports that split.

Unknown, `not_assessed`, expired approval, policy-service timeout or missing policy version means deny. Clients may display a neutral unavailable status but must not infer the legal reason or bypass the server decision.

## 10. API and audit requirements

For every future mutation:
- Derive actor from JWT.
- Validate CSRF/origin requirements for browser sessions as applicable, without treating CORS as authorization.
- Reject unknown keys and client-supplied protected fields.
- Use server timestamps and idempotency for retriable state changes.
- Record actor, target, action, policy version, outcome and correlation reference in a privacy-minimized audit event.
- Do not log full profile bodies, identity evidence, tokens, or private search criteria.
- Return a generic non-enumerating response when a resource is not visible to the caller.

For every future read:
- Re-evaluate actor eligibility, resource state, field audience, block state, country feature gate and grant state.
- Return only the DTO allowed for that purpose.
- Apply rate controls and bounded pagination; exact thresholds remain unresolved.

## 11. Required test matrix before implementation

Tests must include, at minimum:
- Visitor; eligible active member; ineligible member; owner; unrelated member.
- Draft, pending review, approved-unpublished, published, hidden, suspended, rejected and deletion-pending profile states.
- Country `not_assessed`, approved, disabled, expired approval and policy-service unavailable.
- Age/identity pending, approved, rejected, expired and inconsistent outcomes.
- Owner field opt-in versus private default.
- Block in both directions, unblock and stale cursor after block.
- Profile edited during review; stale review snapshot; duplicate publish/unpublish retries.
- Attempted client writes to account ID, verification, moderation, country approval, publication state and timestamps.
- Unknown query filters, arbitrary sort attempts, page bounds and cursor replay.
- Enumeration comparison: hidden, suspended, blocked and nonexistent targets produce non-disclosing behavior.
- DTO snapshots proving no private fields, UUID, membership code, identity evidence or internal risk metadata leak.
- Web and Android contract compatibility against the same fixtures.
- Race tests for concurrent hide/suspend/block and discovery reads.

## 12. Decisions required before schema/API/UI work

Record explicit product/privacy/legal/security decisions for:
1. Exact required and optional publication fields by launch country.
2. Public display-name form and name correction/appeal workflow.
3. Which exact fields/changes require re-review, how snapshots and concurrent edits are versioned, and which appeal/resubmission rules apply by country and moderation category. D-062 has already selected the visibility rule: keep the last approved publication visible while the pending edit remains private.
4. Country catalogue source, city catalogue source and correction process for legacy free-form city values.
5. Whether discovery is available in every approved country and which filters are permitted.
6. Search ordering, personalization, explanation and anti-abuse policy.
7. Pagination maximum, rate limits and anti-scraping thresholds.
8. Profile view/search telemetry purpose and retention.
9. Photo grant timing, scope, expiry and revocation.
10. Effects of block, restriction, suspension, deletion and appeal on existing requests/conversations.
11. Retention, deletion, legal hold and backup replay for profile versions, moderation evidence and discovery logs.

Until these decisions are approved and reconciled with the ERD, dictionary, lifecycle matrix, API contract and country readiness records, do not create Phase 2 tables, endpoints, forms, search screens or collect additional profile data.

## 13. Completion rule

This contract is complete only when its unresolved decisions are closed, every approved field has a dictionary record, the ERD and OpenAPI match, server-side gates exist, and positive/negative tests pass from a clean database. Documentation alone is not a launch approval.


## 14. Identity and age-verification dependency

The country-aware verification contract in `IDENTITY_AND_AGE_VERIFICATION_CONTRACT.md` defines how age eligibility, identity assurance, provider results and platform decisions are evaluated.

For every publication and discovery operation, the server must consume only the current platform decision for the relevant country, feature, policy version and validity window. A provider pass alone is not sufficient. Pending, inconclusive, rejected, expired, revoked, mismatched or unavailable required verification denies publication/discovery. No client-supplied verification state is trusted, and no verification evidence or detailed rejection reason is returned in discovery DTOs.

This linkage does not create an endpoint, field, database object or approval to enable publication.


## 15. Safety and moderation dependency

The contract `SAFETY_REPORTS_BLOCKS_AND_MODERATION_CONTRACT.md` defines block and restriction decisions consumed by publication and discovery. The server must suppress discovery for active restrictions and enforce blocks in both directions on every relevant read, cursor page and profile-detail operation. A report alone is not a finding and must not automatically suspend a profile. The exact restriction states and appeal/expiry behavior require approved policy. No report or moderation endpoint is authorized by this linkage.


## 16. Field-level privacy and media access dependency

The contract `PRIVACY_AND_MEDIA_ACCESS_GRANTS_CONTRACT.md` governs field audiences and photo grants. Publication only makes the explicitly approved discovery projection available; it does not turn private fields or private photos into member-visible data. Discovery DTOs must omit private preferences, contact/identity data, media object keys, signed URLs, grant history and consent evidence.

Photo delivery is a separate authorization operation and must re-check current grant, owner/recipient, media moderation, profile lifecycle, block, restrictions and country policy. No discovery response may contain a reusable media capability.


## 17. Platform integrity dependency

Discovery and publication must apply the abuse/anti-enumeration boundary in `ABUSE_FRAUD_AND_PLATFORM_INTEGRITY_CONTRACT.md`: minimized DTOs, server-side controls, cursor protections and non-differentiating responses for hidden/restricted/nonexistent accounts. Risk signals and internal enforcement rationale are never member discovery fields. This linkage does not authorize telemetry, risk scoring or new enforcement endpoints.


## 14. Canonical lifecycle binding

Use `ACCOUNT_AND_PROFILE_LIFECYCLE_CONTRACT.md` for the reconciled account/profile state vocabulary, allowed transitions, immutable review snapshots and cross-domain re-evaluation triggers. The `published` state alone never grants discovery: all account, country, verification, field audience, block and current policy gates are rechecked at read time. This binding does not authorize schema or endpoint implementation.


## 18. D-062 published-version policy reconciliation — 2026-12-06

The product choice is closed: preserve the last approved published projection while a new profile edit is pending review. The pending revision is private and never replaces or mutates the currently published snapshot before approval. The owner can hide the published profile immediately, and an authorized safety/legal action can suppress it. This policy does not approve the physical snapshot/version fields, reviewer workflow, public projection fields, concurrency model, rollback, appeal timelines or country retention. No discovery endpoint or profile-version migration is authorized by this clarification.
