# PROFILE VISIBILITY & LIFECYCLE MATRIX
Version: 0.1-draft
Status: mandatory design control for Phase 2; not a database migration

## 1. Purpose and scope

This document joins three questions that must never be designed independently:

1. What state is the account, profile, verification case, photo, request or conversation in?
2. Which actor may perform the next state transition?
3. Which data projection may each actor read while that state is active?

The matrix is a product/security baseline. It does not authorize database changes until the final ERD, field dictionary, retention schedule, jurisdiction gates and API contract are approved.

## 2. Non-negotiable access principles

- The database and shared backend are the authority. Hiding a button or a field in a client is not access control.
- Default visibility is **private**. A field becomes discoverable only after the owner explicitly selects a supported audience and the server confirms that the field is eligible for that audience.
- The legal identity record, date of birth, contact details, verification evidence, partner preferences, reports, internal risk signals and audit records are never part of the public/discovery profile projection.
- A published profile is not permission to disclose every field, every image or every subsequent edit.
- A membership code identifies an account for support. It is not a login credential and does not grant another member access.
- A block suppresses discovery and interaction in both directions. Existing grants and pending requests must be re-evaluated.
- Moderator access is case-scoped and purpose-bound. It does not provide routine access to private conversations, identity documents or unrelated profile data.
- Every privileged read, grant, revocation, moderation decision and state transition is attributable and auditable.

## 3. Actor definitions

| Actor | Meaning | Baseline authority |
|---|---|---|
| Visitor | No authenticated session | Public landing and policy pages only |
| Member | Authenticated, active and eligible | Own account; explicit discovery projection for published eligible profiles |
| Profile owner | Owner of the resource | Full own editable projection and own privacy controls |
| Approved connection | Member with a current, specific grant | Only the fields/media included in the grant |
| Verification service | Trusted backend workflow | Minimal identity/eligibility inputs required for a case |
| Assigned moderator | Human reviewer assigned to a moderation case | Only the evidence and metadata required for that case |
| Platform owner | UUID-bound platform authority | Administrative operations through audited owner routes; no implicit access to routine private content |
| System service | Narrow backend process | Only its documented purpose and resources |

A role label alone is insufficient. Each operation also checks current account state, resource ownership, block state, consent, grant scope, case assignment and jurisdiction eligibility as applicable.

## 4. Field visibility matrix

Visibility values:
- `owner_only`: the owner and narrowly authorized backend services.
- `members_opt_in`: eligible members only after the owner explicitly enables the field.
- `granted_connection`: only the specific recipient with a current grant.
- `case_scoped`: an assigned reviewer for the minimum case purpose.
- `never_discovery`: never returned by profile search or profile cards.

| Field/domain | Default | Allowed audience | Conditions |
|---|---|---|---|
| Legal name / identity document | owner_only | case_scoped where strictly necessary | Verified workflow; raw documents should remain with provider where possible |
| Full date of birth | owner_only | never_discovery | Used only for age-eligibility check; never sent in profile DTO |
| Age-eligibility outcome | owner_only | eligibility service only | Return only a boolean/eligibility state needed for gating, not birth date |
| Auth email / phone / credentials | owner_only | never_discovery | Supabase Auth/security flows only |
| Account UUID and internal status | owner_only | authorized services | Never a client-selected identity |
| Membership code | owner_only | never_discovery by default | Owner's own code only; support lookup is a separate rate-limited audited workflow |
| Display name | owner_only | members_opt_in | Only after profile publication; never label it a verified legal name without a separate verification result |
| Country | owner_only | members_opt_in | Controlled catalogue value and owner opt-in |
| City | owner_only | members_opt_in or remain hidden | Coarse catalogue city only; no street, building or precise location |
| Marital status | owner_only | members_opt_in | Optional; controlled value and country-aware policy |
| Education / occupation category | owner_only | members_opt_in | Optional; no employer, school or contact details |
| Biography / marriage intentions | owner_only | members_opt_in | Owner-authored, length-limited, moderation and edit history |
| Lifestyle / appearance attributes | owner_only | members_opt_in | Optional; no sensitive inference or mandatory completion |
| Partner preferences | owner_only | never_discovery | Matching service receives only the minimum criteria necessary |
| Photo metadata and objects | owner_only | granted_connection | Private bucket; each grant is photo-specific, revocable and time-bounded |
| Verification provider case / evidence | owner_only | case_scoped | Minimum necessary data; no moderator-wide browsing |
| Reports and evidence | owner_only | case_scoped | Reporter sees only their own report status; reported member does not receive reporter identity |
| Messages | conversation participants | never_discovery | No routine moderator access; exceptional access requires separate legal/safety purpose and audited escalation |
| Audit/security events | owner_only | assigned security role | No secrets, passwords, tokens or routine message bodies |

### Field-rule enforcement

- Do not persist one global `is_public` flag for an entire profile.
- Every field exposed to discovery must be allowlisted in a DTO and checked against its own visibility setting.
- Clients cannot submit `verification_status`, `publication_status`, `moderation_status`, owner IDs, message sender IDs or grantor IDs as authoritative values.
- Visibility setting changes must be validated against the supported audience set for that field. For example, identity, date of birth, preferences and internal statuses cannot be made member-visible.
- A field defaults back to private if its type, policy version or supported audience is unknown.

## 5. Profile lifecycle

Candidate state machine:

`draft → pending_review → published`

Additional owner/moderation transitions:

- `draft → deleted`: owner abandons an unpublished profile.
- `pending_review → needs_changes`: reviewer asks for a correction with a reason.
- `needs_changes → pending_review`: owner resubmits.
- `pending_review → rejected`: reviewer rejects with reason and eligible appeal path.
- `published → hidden`: owner pauses discovery.
- `hidden → pending_review`: owner requests republication where review is required.
- `published → suspended`: authorized moderation decision with evidence, reason and appeal path.
- `suspended → pending_review`: reinstatement after review, never by client status update.
- `published/hidden/rejected → deleted`: account deletion workflow, subject to legal holds and retention rules.

### Publication preconditions

The server must verify all applicable conditions before a profile becomes discoverable:

1. Account is active and the required contact method is confirmed.
2. Age eligibility has been verified against the approved launch-country rule. No profile is published below 18; a higher applicable local threshold takes precedence.
3. The country is explicitly approved for launch and its current legal/privacy/support policies are available.
4. Required identity and verification gates are complete; the display name is not treated as verified solely because the user typed it.
5. Required profile fields pass server validation and content/safety review.
6. The owner has accepted the current relevant notices and explicitly selected visibility.
7. No suspension, block or unresolved integrity restriction prevents publication.

A missing or unavailable jurisdiction rule means **not eligible for publication**, not a guessed fallback threshold.

## 6. Verification lifecycle

Candidate states:

`not_started → pending → needs_more_information → pending`

Terminal or outcome states:
- `approved`: trusted provider/workflow returned a valid result for the required purpose.
- `rejected`: trusted workflow failed the required verification; provide a correction or appeal path where appropriate.
- `expired`: provider evidence or eligibility result is no longer valid under the approved policy.
- `cancelled`: user withdrew before completion, where allowed.

Only the trusted verification workflow can set an approved result. Support staff and platform-owner UI cannot manually mark an identity verified by changing a profile field. Every result records source, purpose, timestamps, provider reference and policy version. AI may triage or prioritize cases but cannot decide verification by itself.

## 7. Photo lifecycle and grants

Candidate media lifecycle:

`pending_upload → quarantined → scanning → approved | rejected`

Additional transitions:
- `approved → hidden`: owner removes the photo from display without deleting it.
- `approved/hidden → deleted`: owner deletes the photo; all grants are revoked.
- `approved → expired`: system expires media under the approved retention or consent policy.

Access baseline:
- A photo is private and owner-only unless the owner creates a specific grant.
- A grant identifies one photo, one recipient, a scope, grantor, purpose, expiry and revocation state.
- The server checks current grant, photo approval, owner account state, recipient account state, blocks, profile status and expiry on every access.
- Hiding a profile, blocking a member, deleting a photo, suspending an account or withdrawing consent triggers grant re-evaluation or revocation.
- Use a short-lived signed URL only after authorization. Do not store a permanent public URL.
- The exact product rule for whether a grant is available only after mutual marriage-request acceptance remains a Phase 2 decision; until approved, member-to-member photo access stays disabled.

## 8. Marriage requests and conversations

Marriage request states:
- `pending → accepted | declined | withdrawn | expired`.
- Only the recipient may accept or decline.
- Only the sender may withdraw while pending.
- Terminal states cannot be silently reopened; a new request must follow the product's duplicate/rate rules.
- Every transition is server-authorized, idempotent, timestamped and recorded as an event.

Conversation invariant:
- A conversation is created only as the server-side consequence of a valid mutual acceptance.
- Only current participants can read the conversation and messages.
- A client cannot create a conversation directly, assign participants, or choose the message sender.
- Block, account suspension, request termination and other approved safety states are checked before every read/send.
- Moderator access to message content is not a routine moderation capability.

## 9. Account restriction, deletion and privacy actions

- `active`: normal access subject to verification, profile and consent gates.
- `restricted`: apply an explicit restriction matrix; do not infer unrestricted access from a generic boolean.
- `suspended`: no discovery or new requests; existing conversations and grants follow the defined safety/legal hold policy and are not assumed open.
- `closed`: member-facing access is disabled; deletion and legal retention workflows govern remaining records.

Owner privacy actions:
- Hide profile: remove from discovery immediately and suppress new requests.
- Revoke photo grant: recipient loses future access immediately; already downloaded copies cannot be technically recalled and this limitation must be stated in the consent UX.
- Delete photo: revoke grants and delete the private object under the retention policy.
- Block member: suppress discovery and interactions in both directions; revoke incompatible grants and close or restrict pending request paths.
- Export/delete account: authenticated, step-up protected workflows with status tracking, legal-hold rules and reprocessing after backup restore.
- Membership code: retain only the code tombstone and minimal anti-reuse metadata after account deletion; remove the personal account link.

## 10. Audit events required

Record at least:
- Profile submit, approve, request-changes, reject, publish, hide, suspend, reinstate and delete.
- Field visibility enable/disable and any policy-driven visibility change.
- Identity verification request, result, expiry and evidence access.
- Photo upload, scan result, approve/reject, grant, read authorization, revoke and delete.
- Marriage request create/accept/decline/withdraw/expire.
- Conversation creation and exceptional access escalation.
- Block, report, moderation action and appeal decision.
- Export, deletion request, legal hold and retention purge.
- Owner/security operations and privilege changes.

Audit records use server timestamps and actor/resource/purpose/request IDs. Do not store secrets, raw tokens or message contents in audit metadata.

## 11. API and RLS acceptance suite

For every domain and endpoint, test:
- Unauthenticated visitor.
- Resource owner.
- Unrelated active member.
- Member with current grant.
- Member after grant expiry or revocation.
- Blocked pair in both directions.
- Restricted and suspended accounts.
- Unassigned moderator and assigned moderator.
- Service operation outside its stated purpose.
- Duplicate/replayed mutation and concurrent state transition.

Tests must assert that denied responses do not reveal whether an undiscoverable resource or account exists where enumeration is a risk. Test data should include at least two unrelated users and must prove horizontal isolation.

## 12. Remaining profile, safety and schema evidence gates

1. Exact public display-name policy and any legal-name display obligation by launch jurisdiction.
2. Per-country age threshold, supporting evidence, renewal/expiry and correction/appeal procedure.
3. Exact required vs optional profile fields for first release.
4. Controlled catalogues and localized values for country, city, marital status, education and occupation.
5. D-021 policy is selected: photos remain private by default and an exact-photo/exact-recipient grant is available only after mutual request acceptance; grants expire after 7 days and are revocable. Remaining gates are metadata/grant fields, read-time revocation, delivery/download residuals, moderation and country/retention evidence.
6. Which profile edits require re-review and what risk-based review is permitted.
7. Jurisdiction-reviewed retention periods for identity, media, reports, messages, audit logs and backups.
8. Verification-provider coverage, data residency, support model and fallback for each launch country.

Until these decisions are resolved, Phase 2 domain tables and production discovery/photo/request features remain unapproved.

## 13. Publication and discovery contract binding

Apply `PROFILE_PUBLICATION_AND_DISCOVERY_CONTRACT.md` to every future profile submit/review/publish/hide/suspend/delete operation and every discovery/profile read. Its publication gates and non-enumeration rules are mandatory design constraints.

A profile is not discoverable merely because it has a row, a completed form, an approved verification result or an owner-selected visibility flag. The server must re-evaluate account state, country/feature eligibility, age/identity outcome, review state, owner publication intent, field-level audience and block state for every relevant read. Missing or unavailable policy decisions fail closed.

The lifecycle names in the contract remain conceptual until reconciled with the moderation workflow and approved final ERD. Do not add enum values, columns or transitions by assumption.


## 11. Identity and age verification linkage

Read `IDENTITY_AND_AGE_VERIFICATION_CONTRACT.md` for the separate age, identity, liveness, provider and platform-decision boundaries.

Verification evidence remains owner-private and, only where strictly necessary, accessible to a specifically assigned reviewer for a specific case. A provider case reference is not a member-facing identifier. Ordinary moderators, support staff, other members, discovery DTOs, analytics and general logs must not receive raw identity evidence, full birth date, biometric artifacts or provider payloads.

A verification outcome is not a client-editable profile field. The trusted server workflow alone may record the platform decision; every read/write and exceptional evidence access follows least privilege and audit requirements. No lifecycle enum or physical field is approved by this linkage.


## 12. Safety reports, blocks and moderation linkage

Read `SAFETY_REPORTS_BLOCKS_AND_MODERATION_CONTRACT.md` for report confidentiality, block enforcement, case-scoped moderator access, restrictions and appeals.

D-019 behavior is selected: a block suppresses discovery and new interactions in both directions; a pending pair request becomes terminal `blocked`; an accepted conversation is inaccessible to both members while the block is active; and unblock does not restore the old conversation, prior photo grants or queued actions. These semantics are not yet enforced across all routes: the current branch has private block storage and own-block management, but discovery, request/conversation/message/media/notification paths still need bilateral checks, terminal transitions, cache/session invalidation and negative integration tests. Report evidence, reporter identity and moderator notes remain case-scoped and never enter member/discovery projections.


## 13. Privacy and media access grant linkage

Apply `PRIVACY_AND_MEDIA_ACCESS_GRANTS_CONTRACT.md` to every field and photo. Private remains the default; publication never broadens a field or photo audience by itself. Specific-member media access requires an explicit owner action, exact resource scope and current server-side grant validation.

Every photo read re-checks owner, recipient, photo moderation/lifecycle, grant validity, block, account/profile restrictions and country/feature policy. Request acceptance is not a photo grant. Revocation prevents future authorization, subject to the documented residual lifetime of any already-issued signed URL; use an authorization-checking proxy if immediate revocation is required.


## 14. Canonical lifecycle vocabulary

For future design and implementation, use `ACCOUNT_AND_PROFILE_LIFECYCLE_CONTRACT.md` as the canonical reconciliation of account and profile states. In particular, the legacy `needs_changes` label maps conceptually to `changes_requested`; `approved_unpublished` is distinct from `published`; and account restriction/suspension is not the same as profile hiding. D-019 product behavior is selected; its cross-domain enforcement remains blocked until every dependent route and negative test is implemented. This is terminology governance only and does not authorize physical enum/column changes.



## 15. Selected publication-version policy — D-062 (2026-12-06)

When a member submits an edit while a previously approved profile version is visible, that exact last approved version remains visible with its existing field-level audience settings. The pending edit is a separate private candidate and must never leak into discovery or member DTOs before review. The owner may hide the published version immediately; an authorized safety/legal action may suppress it. Reviewer approval moves only the exact immutable submitted snapshot to `approved_unpublished` and does not publish it. The owner must explicitly publish that approved revision after the server rechecks every current publication gate. Snapshot/version persistence, concurrency and rollback must be implemented and tested before the workflow is enabled.


## 16. Selected behavior versus remaining implementation gates — 2026-12-06

D-018, D-019, D-021 and D-062 product behavior is selected in the decision log and owning contracts. This matrix retains only their remaining implementation/evidence work: transactional request persistence and idempotency, the trusted expiry and centrally configured positive cooldown, integration of bilateral block effects across every route, recipient-specific media grants with read-time revocation, and immutable profile snapshots with separate approval and owner publication. None of these selections authorizes new physical columns, collections, provider setup or member-facing activation without field-dictionary, country and retention approval.
