# PHASE 2 — PROFILE, IDENTITY & PRIVACY SCHEMA FREEZE

Version: 0.1-draft  
Date: 2026-12-05  
Status: architecture decision record; design only; no Phase 2 migration is authorized by this document.

## 1. Purpose

This document is the mandatory design gate between the tested Phase 1 identity foundation and any new profile, preference, identity, geography or photo tables. It prevents the website and Android app from acquiring different rules and prevents sensitive data from being added before its purpose, visibility and retention are defined.

## 2. Phase 1 physical schema — verified Preview source of truth (2026-12-07)

The dedicated Supabase Preview database currently contains five relational tables:

- `user_accounts`: Auth UUID, private account status and timestamps.
- `membership_codes`: permanent unique numeric member identifier `MRG-NNNN-NNNN` (with the reserved platform-owner exception `MRG-PRO-0000`), owner reference and reserved tombstone state.
- `user_profiles`: private owner profile with `display_name`, legacy `country_code char(2)`, legacy free-form `city_name`, `profile_status`, legacy global `visibility` and timestamps.
- `platform_owner_registry`: private singleton owner authority bound to Auth UUID.
- `platform_owner_public_profile`: separate owner-page metadata; not a matrimonial member profile.

All five tables have RLS enabled. Member account/profile/membership reads are owner-scoped. The owner registry and owner-page tables have no anon/authenticated grants and remain service-role-only.

The private Storage bucket `profile-photos` is also part of the physical baseline: 10 MiB limit, JPEG/PNG/WebP/AVIF allowlist and four active-account owner-folder policies. It does **not** provide member-to-member sharing, consent grants or public URLs.

Preview has 10 applied migrations through `20261206153503_account_capability_helpers_private_schema`. The branch contains 13 migrations; its three additional `member_blocks` migrations are branch-only and are recorded separately in `PHASE2_SCHEMA_RECONCILIATION.md`. They are not part of this Preview snapshot.

There is no public discovery policy, member-to-member photo grant, marriage-request, conversation or messaging access in this physical baseline. The current profile columns must not be silently treated as the final Phase 2 profile schema.

## 2A. Mandatory field visibility, lifecycle and dictionary control

Before finalizing this schema, apply both:
- `docs/03-data/PROFILE_VISIBILITY_AND_LIFECYCLE_MATRIX.md` to every profile, identity, verification, photo, request and conversation field/state. It sets the private-by-default baseline, actor scopes, lifecycle transitions and required negative tests.
- `docs/03-data/PHASE2_FIELD_DICTIONARY.md` to every proposed field. It requires a documented purpose, type, sensitivity, audience, writer, API projection, retention/deletion rule, country gate and approval record.

Any conflict must be resolved in the final decision log before a migration is authorized. A field absent from the approved dictionary is not permitted in a migration or API DTO.

Country-specific legal, privacy and operational readiness is governed by `docs/01-foundation/COUNTRY_LAUNCH_READINESS_GATE.md`. Under D-070, basic account registration remains open across all Arab countries from the beginning. Publication, discovery, marriage requests, messaging, identity processing and other affected features are enabled only after their own country/feature readiness gates pass. Nationality and residence remain separate; residence is never inferred.

## 3. Reconciliation decisions required

### 3.1 Geographic catalogue

**Current mismatch:** the physical profile row stores a two-character country code and a free-form city name; the proposed dictionary and ERD expect controlled country/city identifiers.

**Target design:**
- A central `countries` catalogue keyed by ISO 3166-1 alpha-2 code, with localized Arabic and English labels and an enabled/launch status.
- A `cities` catalogue keyed by stable UUID, linked to one country, with localized names and controlled aliases where needed.
- The profile references a country code and nullable city ID; it never stores a street address or precise home location for discovery.
- Discovery filters use catalogue identifiers, not user-entered city strings.
- A migration must validate and map legacy `city_name` values before replacing or removing that column. Unmatched values remain owner-visible for correction and are not silently assigned.

No city dataset or geographic provider is approved yet. The catalog seeding source and refresh process must be documented before production.

### 3.2 Real identity and public profile name

- The legal identity record is a separate private domain; it is never queried through discovery or returned in ordinary profile DTOs.
- The platform's real-name requirement must be satisfied by an explicit identity policy and a verification process, not by labeling an unverified display string as a legal name.
- The profile display-name rule must be finalized: whether the verified full name, a verified name form, or a user-selected limited form is displayed, and to which audience.
- Identity-document images should remain with a suitable verification provider where possible. Store only the minimum verification result, provider reference and timestamps needed for the workflow.
- Never expose date of birth. Prefer a verified age-eligibility result and only a coarse age value/range needed for discovery.
- Do not allow signup or profile publication below 18. For a launch country whose applicable legal marriage/service age is higher, the higher threshold applies. Do not launch in a jurisdiction whose applicable age rule cannot be established.
- Verification status is not purchasable and must be set only by the trusted verification workflow. AI may prioritize review but must not declare identity verified or impose a consequential sanction by itself.

**Unresolved before implementation:** public full-name display rule, verification-provider coverage for target countries, and jurisdiction-specific identity/age obligations.

### 3.3 Profile fields and visibility

Profile data is split into separate domains:

- `user_profiles`: publication state and small profile header only.
- `profile_details`: approved, typed profile attributes.
- `profile_field_visibility` or equivalent explicit per-field settings: visibility for each approved field, selected from the platform's supported audience rules.
- `partner_preferences`: private matching criteria, not part of any profile projection.
- Controlled lookup catalogues for values such as marital status, education level and occupation category when approved.

Do not create an unbounded JSON field for data that needs validation, filtering, visibility, or a retention rule. Do not expose the whole row: every discovery response must use an explicit allowlisted projection.

Baseline visibility:
- Draft, pending-review, hidden and suspended profiles are excluded from discovery.
- Private fields are owner-only.
- Member-visible fields appear only to eligible authenticated members under discovery rules.
- Approved-connection fields require a current explicit grant.
- Blocks suppress discovery and interaction in both directions.
- Every field defaults to private until the owner selects a permitted audience and the server confirms that the field is allowed to use that audience.

**Unresolved before implementation:** exact required publication fields, controlled values per country, and whether any sensitive attribute is collected at all. Religion, health, political beliefs and other sensitive attributes are not collected by default.

### 3.4 Partner preferences and matching

- Preferences are stored separately from profile details and are private to the owner and the trusted matching service.
- A member cannot query another member's criteria or use them to infer sensitive traits.
- Matching results must explain the non-sensitive criteria used; no score may be described as a guarantee of compatibility or character.
- Hard eligibility rules are separated from soft preferences.
- The matching service cannot override legal-age, block, account-state or publication restrictions.

### 3.5 Photos and media

- Store files in a private bucket only. Database rows contain object metadata, not binary data or permanent public URLs.
- The server creates object paths and upload intents; clients cannot choose another user's path.
- Validate actual file signature, size, checksum and ownership; do not trust the supplied extension or MIME type.
- Uploaded media remains unavailable until malware/content checks and the required moderation state pass.
- Access is granted through an authorized server operation or a short-lived signed URL after checking owner/grant, profile state, block state, moderation approval and expiry.
- Deletion revokes all active grants and removes the object according to the approved retention policy.

**Unresolved before implementation:** whether photo visibility is granted independently, by approved connection, or only after mutual marriage-request acceptance; grant scope and expiry; provider and moderation operations.

## 4. Proposed next-domain tables — not yet migrations

| Domain | Candidate tables | Mandatory boundary |
|---|---|---|
| Geography | `countries`, `cities` | Controlled IDs; no precise home address |
| Profile | `profile_details`, field visibility metadata | Typed, allowlisted and owner-correctable |
| Preferences | `partner_preferences` and normalized criteria | Private to owner and matching service |
| Private identity | `private_identity_records` | Isolated from member discovery |
| Verification | `verification_cases` | Provider references and status, not raw documents by default |
| Consent | `consent_records` | Purpose, notice version, time, withdrawal and source |
| Photos | `profile_photos`, `photo_access_grants` | Private storage, short-lived access and revocation |

These names are conceptual. Final names, columns, constraints, foreign keys, delete behavior and indexes must be approved in the final ERD before migrations.

## 5. Authorization and test matrix required before each domain migration

Every domain must include positive and negative tests for:

1. Unauthenticated visitor.
2. Authenticated unrelated member.
3. Resource owner.
4. Approved connection with an active grant.
5. Blocked pair in both directions.
6. Suspended/restricted account.
7. Moderator without an assigned case.
8. Assigned moderator with least-privilege case scope.
9. Trusted service operation with narrowly scoped authority.

Tests must prove unauthorized reads and writes fail, not merely prove that the UI hides controls. Any service-role path must independently validate actor, purpose, ownership, consent and state, and record sensitive administrative access.

## 6. Shared API contract gates

Before client integration:
- Generate an OpenAPI 3.1 contract from approved request/response DTOs.
- Use the same versioned API for Next.js and Flutter.
- Derive account identity from the verified access token; never accept a client-supplied owner ID as authority.
- Validate each state transition server-side and use idempotency keys for retriable mutations.
- Apply cursor pagination, bounded filters, rate limits and enumeration-resistant responses.
- Never return unrestricted database rows, private preferences, raw identity evidence, hidden fields or internal risk scores.
- Create conversations only after valid mutual acceptance of a marriage request.

## 7. Retention, deletion and legal launch gate

No arbitrary retention duration is declared here. Before production, create a jurisdiction-reviewed schedule for:
- account/contact metadata;
- identity and verification outcomes/evidence;
- profile details and photos;
- membership-code tombstones;
- marriage requests and messages;
- reports, moderation cases and appeals;
- audit/security events;
- backups and deletion replay after restore.

The schedule must state purpose, owner, retention period or triggering event, deletion/de-identification method, legal-hold rule and responsible role. Collect no field that lacks this record.

Country launch approval requires confirmation of applicable age rules, privacy/data-protection duties, identity verification constraints, content obligations and required user rights. This document is an engineering baseline, not legal advice or a country-by-country legal clearance.

## 8. Migration acceptance checklist

- [ ] Geographic catalogue source and maintenance method approved.
- [ ] Legacy country/city values mapped without silent data loss.
- [ ] Real-name and public-display policy approved.
- [ ] Age eligibility rules established for each launch country.
- [ ] Profile field dictionary approved.
- [ ] Per-field visibility and audience rules approved.
- [ ] Sensitive-field collection explicitly approved or excluded.
- [ ] Preferences remain isolated from discovery DTOs.
- [ ] Photo grant rules, private storage and expiry behavior approved.
- [ ] Retention/deletion/legal-hold schedule approved.
- [ ] ERD and shared API DTOs finalized.
- [ ] RLS, Storage and API negative tests included in CI from an empty database.

**Gate:** Until these items are resolved, continue documentation and non-sensitive engineering only. Do not add public discovery, private identity, preferences, photo access or messaging migrations.
## 9. Marriage requests and conversations — additional freeze gate

Apply `docs/03-data/MARRIAGE_REQUEST_AND_CONVERSATION_CONTRACT.md` together with the field dictionary and visibility/lifecycle matrix before proposing any request, conversation, message, attachment or related audit schema.

The D-018 request lifecycle and D-019 block behavior are now approved at product-policy level and are recorded in the owning contract. This approval does not authorize tables, migrations, API endpoints, client screens or data collection. Request creation and all conversation/message functionality remain disabled until each proposed field has an approved dictionary record, category/country retention and deletion behavior are defined, country/eligibility gates are evidenced, API DTOs and transactional concurrency rules are tested, and the release checklist passes.

In particular, no client conversation-creation endpoint is permitted; a conversation may be created only server-side in the same atomic successful recipient-acceptance operation. Country/policy gate failures must deny the operation. The approved request expiry is 30 days. A declined/expired pair cooldown must be supplied by the central server-owned configuration; no fixed numeric default is assumed, and missing/invalid configuration fails closed. Adaptive abuse thresholds remain separately governed. Do not invent retention periods, request/message field permissions or backup/legal-hold behavior.


## 10. Implementation-readiness evidence gate
Before any Phase 2 implementation, reconcile the source-code boundary against `docs/09-engineering/PHASE2_IMPLEMENTATION_READINESS_GAP_REGISTER.md`. The register is an evidence-based gap assessment, not permission to implement. In particular:
- Existing account/profile routes do not imply discovery, publication, verification, requests, conversations or messaging support.
- The current free-form `city_name` field must not be silently treated as a controlled city catalogue reference.
- Country policy, identity/age eligibility, request rules, conversation lifecycle, retention and safety workflows must be approved and implemented server-side before clients expose the features.
- Any discrepancy between the register, ERD, field dictionary, lifecycle matrix, OpenAPI and source code blocks schema/API work until reconciled.

## 11. Profile publication and discovery freeze gate

Apply `docs/03-data/PROFILE_PUBLICATION_AND_DISCOVERY_CONTRACT.md` with the field dictionary, visibility/lifecycle matrix and country readiness gate before proposing profile publication or discovery schema/API/UI.

The contract is design-only. It does not authorize publication tables, review snapshots, search indexes, discovery endpoints, client forms or collection of search telemetry. The exact required fields, re-review behavior, public name policy, search filters/ranking, pagination/rate limits, telemetry retention, geography source and country feature split remain decisions required before implementation.

A profile must remain private and undiscoverable until every server-side eligibility, country, review, owner-publication and field-visibility gate passes. Policy-service failure, unassessed country or inconsistent state means deny.


## 10. Identity and age verification design gate

`IDENTITY_AND_AGE_VERIFICATION_CONTRACT.md` is a required companion to this freeze. It separates age eligibility, identity assurance, liveness, provider evidence, platform policy decisions and human review.

No verification schema may be finalized until country-specific legal age sources/thresholds, provider coverage, accepted evidence, data minimization, validity, appeals, retention/deletion, residency and reviewer access are approved. The provider's result is not itself the platform decision. Unknown country policy or unavailable policy evaluation fails closed.

The contract is design-only: it authorizes no migration, verification endpoint, callback, client form, identity-document collection or biometric processing. Any proposed field must first be approved in the field dictionary and reconciled with the lifecycle matrix, country gate, ERD and OpenAPI.


## 12. Safety, reports, blocks and moderation freeze gate

`SAFETY_REPORTS_BLOCKS_AND_MODERATION_CONTRACT.md` is a required design companion before proposing safety-domain schema or API work. It defines reporter confidentiality, block enforcement, case-scoped evidence access, proportionate restrictions, appeals and audit requirements.

No report, block, case, evidence, restriction or appeal migration/endpoint/UI is authorized until country-specific categories and notice rules, moderator staffing, evidence/retention/deletion/legal-hold policy, restriction authority/expiry, appeals, block effects on existing requests/conversations and operational escalation are approved. A report is not an automatic finding; AI triage cannot independently impose severe penalties.


## 13. Privacy, consent and media-grant freeze gate

`PRIVACY_AND_MEDIA_ACCESS_GRANTS_CONTRACT.md` is a required companion to this freeze. Before schema/API/UI work, decide field-level audiences, per-photo versus collection scope, grant expiry/renewal/revocation, signed URL versus proxy delivery, download expectations, consent evidence, moderation, retention/deletion, backups, residency and legal hold.

No cross-member Storage SELECT policy, public bucket, media metadata/grant/consent migration, signed-media route or proxy endpoint is authorized by this contract. The existing private owner-only Storage policy remains the baseline. A marriage request or acceptance never implies photo consent.


## 14. Data rights, retention and deletion freeze gate

`DATA_RIGHTS_RETENTION_AND_DELETION_CONTRACT.md` is required before any new domain schema is approved. Each field/object must have a country-reviewed retention schedule, deletion/cascade semantics, export/correction rules, processor deletion, backup restore suppression and narrowly scoped legal-hold behavior. Do not create scheduled deletion jobs or retention defaults from guesses.


## 7. Account/profile lifecycle schema dependency

Before approving any physical state column, enum, event table or transition function, reconcile it with `ACCOUNT_AND_PROFILE_LIFECYCLE_CONTRACT.md`. Account, profile publication, verification, media, requests, conversations and deletion are separate lifecycle domains. Do not collapse them into a single status or infer cross-domain side effects from one status change. The canonical state vocabulary is conceptual until the final ERD and decision log approve its physical representation.

## 15. Repository migration inventory reconciliation — 2026-12-05

The earlier three-table summary in section 2 describes the initial identity migration only; it is not the complete migration-derived physical inventory on the current implementation branch.

The branch contains eight migrations. In addition to `user_accounts`, `membership_codes` and `user_profiles`, later migrations create `platform_owner_registry` and `platform_owner_public_profile`, enforce numeric member codes and reserve `MRG-PRO-0000`, and create a private owner-only `profile-photos` Storage bucket. The bucket is not a relational photo metadata table or a member-sharing workflow.

Use `PHASE2_SCHEMA_RECONCILIATION.md` as the detailed evidence-based inventory and mapping between physical repository schema, conceptual ERD and the unverified live hosted schema. It supersedes the abbreviated table inventory for repository-source facts only. It does not prove hosted Supabase parity.

No Phase 2 migration is authorized. Before planning one, capture a read-only hosted catalog snapshot, compare it with a clean local migration replay, and resolve the reconciliation checklist. In particular, preserve the current free-form `city_name`, global profile `visibility`, physical lifecycle constraints, private owner registry and owner-only Storage policy until approved compatibility and rollback plans exist.



## D-062 selected profile revision visibility — policy only (2026-12-06)

While a new edit is under review, the last approved publication remains visible and the pending revision remains private. Owner hide and authorized safety/legal suppression can remove the current publication. This policy does not authorize immutable snapshot fields, review persistence, discovery endpoints, publication APIs or collection of profile-version history. Those remain blocked until the field dictionary, retention/deletion, reviewer authority, country readiness, concurrency and rollback gates pass.
