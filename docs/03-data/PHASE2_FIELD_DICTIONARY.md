# PHASE 2 — CONTROLLED FIELD DICTIONARY

Version: 0.1-draft  
Status: design contract only; this document does not authorize migrations or data collection  
Owner: product + privacy + security review

## 1. Purpose

This dictionary is the single review surface for every proposed Phase 2 field. It connects product purpose, data type, sensitivity, visibility, authorized writer, API projection and retention. A field must not be added to PostgreSQL, an API response, analytics, logs or a client form until its row is approved.

This document complements:
- `PHASE2_SCHEMA_FREEZE.md` — migration gate and domain boundaries.
- `PROFILE_VISIBILITY_AND_LIFECYCLE_MATRIX.md` — actor, state and visibility rules.
- `COUNTRY_LAUNCH_READINESS_GATE.md` — country-specific legal and operational eligibility.
- `SHARED_BACKEND_API_CONTRACT.md` — shared web/Android API boundary.
- `DATABASE_ERD.md` — candidate relationships, not a migration plan.

## 2. Mandatory field record

Every field proposal must specify all of the following:

| Attribute | Required meaning |
|---|---|
| Stable key | Immutable snake_case identifier; changing it requires a decision and migration plan |
| Domain/table | Owning domain and proposed table |
| Purpose | One specific product, safety or legal purpose; no vague "future use" |
| Type/constraints | SQL/API type, bounds, nullability, normalization and allowed values |
| Sensitivity | Public, personal, sensitive, identity, security or operational |
| Default visibility | Owner-only unless an approved narrower/broader rule is recorded |
| Allowed readers | Named actor and purpose; never just "admin" |
| Allowed writer | Owner, trusted workflow, assigned reviewer or service, with exact transition |
| API projection | Explicit DTO(s) that may include it; never raw-row serialization |
| Retention trigger | Event or period approved for the relevant jurisdiction; unresolved means do not collect |
| Deletion behavior | Delete, anonymize, tombstone, legal hold or provider-side deletion |
| Audit rule | Whether reads/writes/state changes must be recorded and what metadata is safe |
| Country gate | Countries/features where it may be collected or used |
| Tests | Positive and negative authorization, validation, lifecycle and deletion tests |
| Approval | Product, privacy/legal, security and engineering decisions with evidence/version |

A missing value is not permission to guess. Use `BLOCKED — decision required`.

## 3. Proposed account and profile fields

The following is a candidate inventory, not an approved physical schema.

### 3.1 Registration country and nationality

The registration flow asks the user to select their **nationality country**. This is not a launch-country selector and does not restrict which countries may register or which countries a member may discover. Keep nationality distinct from current country of residence; collect residence only if a concrete product feature needs it. Do not infer residence from nationality, IP address or device locale.

| Field | Candidate type | Purpose | Sensitivity / default | Writer | Retention / decision |
|---|---|---|---|---|---|
| `nationality_country_code` | ISO 3166-1 alpha-2 | Record the user's self-declared nationality selection at registration | Personal / Auth-user metadata only; not a public/profile DTO field and not proof of citizenship | User selection from the synchronized 22-country catalogue; treat Auth `raw_user_meta_data` as untrusted self-declaration | Current implementation stores it in `auth.users.raw_user_meta_data` for the Auth-account lifetime and removes it when the Auth user is deleted at final account deletion. The private account-area correction UI is now implemented on web and Android and updates only Auth metadata; jurisdiction notice and any retention/use beyond the Auth-account deletion event still require approval; never use it as residence, age/identity proof or an authorization gate |
| `residence_country_code` | ISO 3166-1 alpha-2, nullable | Current country of residence, only if a product feature requires it | Personal / owner-only | Explicit user selection; never inferred from nationality | Optional; do not collect until purpose, visibility and retention are approved |

The existing physical `user_profiles.country_code` column is not silently redefined by these candidate fields. Its current meaning and any mapping to nationality/residence must be resolved before a migration or API change.

Current implementation boundary: web and Android send the selected `nationality_country_code` in Supabase Auth signup metadata. The Auth signup trigger creates the account/profile/membership-code rows but does not copy nationality into `user_profiles.country_code`. This value remains self-declared and user-controlled; never trust it for legal eligibility, age/identity assurance, matching authorization, residence or country-feature decisions. No residence field is collected by this registration flow.

### 3.2 Profile header

| Field | Candidate type | Purpose | Sensitivity / default | Writer | Retention / decision |
|---|---|---|---|---|---|
| `display_name` | text, bounded | Member-facing identity label | Personal / owner-only until publication and opt-in | Owner; moderation may request correction | Public-name policy unresolved; never claim it is a verified legal name without separate proof |
| `country_code` | ISO 3166-1 alpha-2 | Select country policy and coarse profile location | Personal / owner-only | Owner selection validated against server catalogue | Country source, policy and correction workflow required |
| `city_id` | UUID FK to controlled city | Optional coarse city display/filter | Personal / owner-only | Owner selection from approved catalogue | City catalogue/source and country mapping required; no free-form precise location |
| `profile_status` | controlled enum | Lifecycle and publication eligibility | Operational / never discovery | Trusted server workflow only | State transition and audit matrix required |
| `visibility` | controlled enum or field-level settings | Owner-selected audience within allowed policy | Personal / private by default | Owner request; server validates field eligibility | Must not act as one global switch for all fields |
| `submitted_at` | timestamptz | Review workflow | Operational / owner and assigned reviewer | Server only | Retention tied to profile/review policy |
| `published_at` | timestamptz nullable | Publication history | Operational / server only | Server only | Retention tied to profile lifecycle |
| `updated_at` | timestamptz | Synchronization and audit support | Operational / owner and authorized service | Server only | Retention tied to account/profile record |

### 3.3 Optional profile details

No optional attribute below is approved for collection merely because it appears in this inventory. Each requires a stated purpose, country vocabulary, owner choice, visibility rule and moderation policy.

| Field group | Candidate representation | Default | Key restriction |
|---|---|---|---|
| Marital status | Controlled catalogue ID | Owner-only | Country-aware values; do not infer from other data |
| Education | Controlled catalogue ID | Owner-only | Optional; avoid institution name unless separately justified |
| Occupation category | Controlled catalogue ID | Owner-only | No employer, workplace address or income by default |
| Biography | Bounded text | Owner-only | Moderated, versioned and field-level visibility |
| Marriage intentions | Controlled values + bounded optional text | Owner-only | No sensitive inference; explain purpose |
| Lifestyle/appearance | Individually reviewed optional fields | Owner-only | No broad catch-all field; no sensitive trait collection by default |

Do not introduce religion, health, political beliefs, ethnicity, sexual life, exact income or similarly sensitive attributes by default. Any proposal to collect such a field requires a separate necessity, legality, minimization, visibility and retention review before it can be considered.

## 4. Private identity and age eligibility

| Field | Candidate type | Purpose | Access | Decision |
|---|---|---|---|---|
| `age_eligibility_status` | controlled enum / boolean outcome | Gate registration/publication under approved rule | Owner may see outcome; eligibility service; case-scoped reviewer where needed | Exact states, validity and appeal required |
| `verification_provider` | bounded provider key | Identify trusted verification source | Verification service and assigned reviewer | Provider coverage/security review required |
| `provider_case_reference` | opaque reference | Resolve case with provider | Verification service only | Never expose in member DTO |
| `verified_at` / `expires_at` | timestamptz | Validity and re-check | Verification service; minimal owner-facing status | Period must come from provider and country policy |
| `policy_version` | immutable version key | Explain which age/identity rule was applied | Authorized reviewer/audit | Required for every decision |

Do not store full date of birth or raw identity documents in the general profile domain. Prefer provider-side evidence handling and retain only the minimum verification result/reference needed. If a country requires local evidence retention, that must be separately approved and isolated.

## 5. Preferences and matching

Candidate private fields may include only approved criteria with a defined matching purpose. They belong in a separate owner-private domain, not in profile details.

- The owner can read and edit their own preferences.
- The matching service receives only the minimum criteria needed for a specific match operation.
- Other members, discovery endpoints, moderators and ordinary support cannot query preferences.
- Matching outputs must not reveal hidden criteria or infer sensitive traits.
- Hard eligibility constraints are distinct from soft preferences and cannot be overridden by a score.
- Each criterion needs a controlled type, range, supported-country policy and deletion rule before implementation.

## 6. Photos and access grants

Candidate metadata only; binary files remain in private object storage.

| Field | Candidate type | Purpose | Access / restriction |
|---|---|---|---|
| `owner_account_id` | UUID FK | Object ownership | Server-derived; client cannot choose |
| `object_key` | opaque storage key | Locate private object | Never returned as a public URL |
| `media_state` | controlled enum | Quarantine, scan, approval and deletion | Trusted media workflow only |
| `content_type` / `byte_size` | validated metadata | Enforce safe media constraints | Server derives/checks actual bytes |
| `checksum` | digest | Integrity and duplicate handling | Backend only |
| `grant_recipient_id` | UUID FK | Identify one recipient | Server-created after approved consent action |
| `grant_scope` | controlled enum | Specify exactly which photo/operation is allowed | No broad profile-wide grant by default |
| `expires_at` / `revoked_at` | timestamptz | Time-bound access and revocation | Server only |

Photo access between members remains disabled until the product decision is made about whether it is available only after mutual marriage-request acceptance. Any future read must re-check grant, recipient, owner, block state, account state, media approval and expiry before issuing a short-lived URL. A signed URL cannot revoke a copy already downloaded; the consent UX must say so.

## 7. Marriage requests and conversations

Candidate records must be event-driven and server-authoritative.

- Request identity: sender and recipient are derived/validated from the authenticated actor and server-side target.
- State: only the recipient accepts/declines; only the sender withdraws a pending request; the server expires requests.
- Every transition is idempotent, timestamped and appended to request history.
- A conversation is created only after a valid mutual acceptance.
- Conversation participants are immutable through member-facing APIs.
- Message sender is always derived from the authenticated session.
- Block, suspension, request state and country feature gates are checked on every relevant operation.
- Message retention, export, deletion, legal hold and exceptional safety access remain blocked pending jurisdiction review.

## 8. Fields prohibited from ordinary DTOs and logs

Never serialize or log:
- Auth credentials, password hashes, access/refresh tokens, OTPs or service keys.
- Raw identity documents, full date of birth or provider evidence.
- Private partner preferences or internal match/risk scores.
- Hidden profile fields or private photo object keys.
- Reporter identity to the reported member.
- Moderator-only evidence, private owner registry fields or audit secrets.
- Routine message bodies in audit events or analytics.

Support workflows may use the membership code for a rate-limited lookup, but the code is an identifier, not proof of identity or authority.

## 9. API DTO allowlist rules

Each endpoint must define separate request and response DTOs. A database row is never an API contract.

Minimum rules:
1. Derive the caller UUID from the validated access token.
2. Reject unknown request keys for sensitive mutations.
3. Reject client writes to lifecycle, verification, moderation, owner, grantor, sender, audit and timestamp fields.
4. Return only fields approved for the actor, resource state, field audience, country and purpose.
5. Use cursor pagination and bounded filters for discovery/queues.
6. Make retries safe with idempotency keys for state-changing operations.
7. Use non-enumerating responses where account/resource existence is private.
8. Version DTO changes and keep web and Android on the same API contract.

## 10. Retention and deletion gate

No fixed retention duration is invented in this dictionary. Before collection, each field must be assigned:
- purpose and accountable data owner;
- country/jurisdiction scope;
- retention duration or triggering event;
- deletion/anonymization method;
- legal-hold exception and release process;
- backup deletion/replay behavior;
- provider-side deletion responsibility, where applicable.

If the retention value is unknown, the field remains unimplemented and uncollected. The membership-code tombstone is the existing explicit exception governed by the Phase 1 membership lifecycle rules; it must not be generalized to other personal data.

## 11. Approval checklist before any Phase 2 migration

- [ ] Each proposed column has a complete field record from Section 2.
- [ ] Product purpose and required/optional status are approved.
- [ ] Privacy/legal review covers every launch country in scope.
- [ ] Sensitivity and default visibility are approved.
- [ ] Actor/read/write permissions map to the lifecycle matrix.
- [ ] Retention, deletion, legal hold and backup behavior are defined.
- [ ] Final ERD and field dictionary agree exactly.
- [ ] OpenAPI request/response DTOs are explicit and versioned.
- [ ] RLS and API negative tests cover unrelated users, blocks, grants, suspension and role boundaries.
- [ ] Storage, signed URL expiry and revocation tests exist for media.
- [ ] Migration applies from a clean database and has a safe rollback/recovery plan.
- [ ] Independent review is recorded; documentation alone is not approval.

Until all mandatory checks pass, this document remains a design inventory and no Phase 2 migration is authorized.
## 12. Marriage-request and conversation field gate

The authoritative lifecycle and actor permissions, including the approved D-018 request rules and D-019 block effects, are defined in `MARRIAGE_REQUEST_AND_CONVERSATION_CONTRACT.md`. Product-policy approval does not approve any physical field or authorize collection.

Candidate fields such as request sender/recipient references, request state, transition timestamps, idempotency keys, conversation participants, message sender references, message content, attachment metadata, delivery/read markers and audit-event metadata are not approved columns. Each must receive an individual Section 2 field record, including sensitivity, readers/writers, DTO projection, country gate, retention/deletion and tests.

Specific prohibitions:
- Never accept sender/actor/participant IDs or message sender identity from client payloads as authority.
- Never expose message content through discovery/profile DTOs or routine audit metadata.
- Never add a client-writable conversation participant list or conversation-create field.
- Do not collect or persist request/message data merely because D-018/D-019 product policies are approved. Each physical field still requires its own approved dictionary record, country gate, DTO projection and retention/deletion rule.

## 13. Profile publication and discovery field gate

The lifecycle, publication gates, discovery query constraints, DTO boundaries and required tests are defined in `PROFILE_PUBLICATION_AND_DISCOVERY_CONTRACT.md`.

Candidate fields such as publication state, review snapshot/version, country-feature policy version, discovery cursor metadata and profile projection references are not approved columns. Each needs an individual field record under Section 2. In particular:
- No profile field is discoverable by default.
- Publication state and verification/eligibility outcomes are server-owned.
- Search DTOs must never expose Auth UUID, membership code, contact details, private preferences, identity evidence or internal risk signals.
- Discovery telemetry and profile-version history remain uncollected until purpose and retention are approved.
- The current free-form city field is not interchangeable with a controlled city catalogue identifier.


## 14. Identity and age-verification contract linkage

The normative workflow boundary is defined in `IDENTITY_AND_AGE_VERIFICATION_CONTRACT.md`. This dictionary remains the approval surface for every proposed verification field.

Before any verification field is collected or persisted, its record must specify:
- whether it represents age eligibility, identity assurance, liveness, provider case metadata, platform decision or human review;
- exact purpose, country/feature scope, sensitivity, authorized reader/writer and member-safe projection;
- whether the value is derived by the trusted server/provider or supplied as untrusted input;
- policy version, validity/reverification trigger and retention/deletion/legal-hold rule;
- provider-side deletion and residency/transfer implications where applicable.

Do not add full date of birth, document number/images, biometric template or raw provider payload to the general account/profile domain by default. The new contract is design-only and does not approve any field or collection.


## 15. Safety reports, blocks and moderation linkage

The normative workflow boundary is `SAFETY_REPORTS_BLOCKS_AND_MODERATION_CONTRACT.md`. This document does not approve physical fields or evidence collection.

Every proposed report, block, case, restriction, appeal, evidence and audit field must specify purpose, sensitivity, country scope, authorized writer/reader, member-safe projection, retention/deletion/legal-hold behavior and whether it contains third-party personal data. Reporter identity, moderator notes, evidence references and internal risk signals are never discovery/member DTO fields. Do not add report narratives or evidence to general profile/chat tables by default.


## 16. Privacy and media-access grant linkage

The normative boundary is `PRIVACY_AND_MEDIA_ACCESS_GRANTS_CONTRACT.md`. This dictionary remains the only approval surface for proposed field, consent and media metadata.

Any audience, consent, photo metadata or grant field must define purpose, exact resource scope, sensitivity, country/feature gate, owner/server writer, authorized reader, member-safe DTO, audit behavior, retention/deletion and revocation semantics. No field may imply that publication or marriage-request acceptance grants photo access. Signed URLs and raw object keys are capabilities/secrets and must never be stored in member-facing fields, analytics or logs.


## 17. Data rights and retention linkage

Every field approved in this dictionary must link to `DATA_RIGHTS_RETENTION_AND_DELETION_CONTRACT.md` and specify retention start/trigger, deletion or de-identification behavior, export eligibility, correction authority, processor copies, backup expiry/replay and legal-hold scope. Missing retention/deletion decisions block collection and migration.


## 18. Notifications, consent and audit linkage

Notification endpoint/preferences/outbox fields and audit/consent ledger fields are governed by `NOTIFICATION_DELIVERY_AND_PREFERENCES_CONTRACT.md` and `../04-security/AUDIT_AND_CONSENT_LEDGER_CONTRACT.md`. No device token, preference, consent, notification, audit or outbox field is approved for collection by these references alone. Each candidate field needs purpose, sensitivity, actor/writer, readers, country scope, DTO projection, retention/deletion and access audit.


## 19. Abuse, fraud and platform-integrity linkage

The normative boundary is `ABUSE_FRAUD_AND_PLATFORM_INTEGRITY_CONTRACT.md`. No risk score, device fingerprint, behavioral telemetry, reputation field, model output or enforcement field is approved by this reference. Every future signal/evidence field requires source, purpose, reliability, country scope, sensitivity, access, member-safe projection, correction/appeal, retention/deletion and audit definition before schema approval.

## 20. Physical-schema reconciliation note — 2026-12-05

The candidate field inventory must be read alongside `PHASE2_SCHEMA_RECONCILIATION.md`. Repository migrations currently establish a free-form `user_profiles.city_name` (not `city_id`), a single profile-level `visibility` value (not per-field visibility), and only the physical account/profile states documented in the initial migration. The owner registry and owner public-page tables also exist physically, while the conceptual photo metadata/grant entities do not.

A candidate field or entity in this dictionary is not implemented merely because it appears here. No proposed field may be added to a migration, API DTO, analytics event, log or client form until its full record and approvals are complete. The Supabase Preview catalog and migration history were checked read-only on 2026-12-05 and matched the eight committed migrations. This is point-in-time Preview evidence, not Production parity; repeat the check before any migration.




## Selected field privacy and geography policy — D-034 / D-067 (2026-12-06)

Every member-visible field must have an explicit field-level audience allowlist, with private as the default. Supported audience options are private, verified eligible members, and a member with whom the owner has a mutually accepted marriage request, but only where the individual field classification allows that audience. Identity documents, full birth date, contact details, credentials, reports, risk indicators, moderation notes and internal/system fields are non-shareable and cannot be overridden by a user setting. The field dictionary must explicitly mark non-shareable fields and permitted audiences; a generic profile visibility flag is not sufficient.

Nationality and residence are separate concepts and must never be inferred from each other, IP address or device locale. Country/city values are to use a controlled, localized catalogue with stable identifiers and aliases. The authoritative catalogue provider, licence, update owner and legacy city mapping are not yet selected; do not add city identifiers or migrate free-form values until those are documented and a loss-aware backfill/rollback plan is approved.


## Nationality selection — implementation scope (2026-12-06)

- Registration collects one self-declared nationality country code from the current 22 Arab League member states using ISO 3166-1 alpha-2.
- The value is stored as Supabase Auth user metadata under `nationality_country_code`. It is user-declared and user-editable metadata, not verified citizenship, current residence, age/identity evidence, authorization state, or a country launch gate.
- Residence is not collected here and must never be inferred from nationality, IP address or device locale.
- Canonical catalogue source: `shared/catalogues/arab_countries.json`; web and Flutter assets are synchronized copies checked in CI. Source membership snapshot: Internacia League of Arab States membership map, dataset v5.3.0, CC BY 4.0: https://internacia.io/explore/map/?id=LAS.
