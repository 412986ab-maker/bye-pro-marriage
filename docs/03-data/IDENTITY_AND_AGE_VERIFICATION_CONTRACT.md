# IDENTITY & AGE-ELIGIBILITY VERIFICATION CONTRACT

Version: 0.1-draft  
Date: 2026-12-05  
Status: normative design contract; no migration, provider integration, data collection, endpoint or feature enablement  
Applies to: shared backend, Next.js web, Flutter Android and assigned human-review operations

## 1. Purpose and scope

Define one country-aware, server-authoritative process for determining whether an account satisfies the platform's age and identity requirements. The contract separates legal/product eligibility, identity assurance, provider evidence, platform decisions and human review.

This is a design control only. It does not select a verification vendor, establish the law of any country, authorize collection of identity documents or approve implementation.

Read with:
- `PHASE2_FIELD_DICTIONARY.md`
- `PROFILE_VISIBILITY_AND_LIFECYCLE_MATRIX.md`
- `PROFILE_PUBLICATION_AND_DISCOVERY_CONTRACT.md`
- `PHASE2_SCHEMA_FREEZE.md`
- `COUNTRY_LAUNCH_READINESS_GATE.md`
- `DECISION_LOG.md`
- `PHASE2_IMPLEMENTATION_READINESS_GAP_REGISTER.md`
- `OPENAPI.yaml`

## 2. Non-negotiable principles

1. Eligibility is evaluated on the server using an approved, versioned policy for the member's relevant country and requested feature.
2. The platform minimum is 18. If the applicable country rule or an approved platform rule requires a higher threshold, apply the higher threshold. Never infer or invent a country's legal threshold.
3. If the applicable age rule, authoritative source, verification method, country approval or current policy version is missing, unknown, expired or unavailable, the operation fails closed.
4. Age eligibility and identity verification are separate outcomes. A successful identity match does not by itself prove the member meets the required age threshold.
5. Liveness/anti-spoofing is a separate assurance control. It is required only where the approved country/provider threat assessment and policy require it; it must not be silently assumed or represented as legal necessity.
6. A provider reports evidence and technical outcomes. The platform policy engine makes the platform decision. A provider result alone never enables publication, discovery, requests or messaging.
7. No client may submit, overwrite or promote its own verification outcome, provider result, reviewer decision, policy version or verification timestamp.
8. No AI model may approve identity, determine legal age, or impose a consequential restriction. AI may only assist triage under an approved human-governed process.
9. Raw identity documents, selfies, biometric templates, full birth dates and provider evidence must never enter ordinary profile DTOs, discovery, analytics, general logs, AI prompts or client crash reports.
10. Apply data minimization, purpose limitation, least privilege, case-scoped review and auditable access.

## 3. Separate verification dimensions

| Dimension | Question answered | What it does not prove |
|---|---|---|
| Age eligibility | Does the evidence establish that the member meets the approved minimum age for this country/feature? | Legal identity by itself, relationship suitability or character |
| Identity verification | Does the submitted evidence sufficiently bind the account to the claimed identity under the approved assurance level? | Age eligibility unless the age check is separately completed |
| Liveness / anti-spoofing | Is the presented person/evidence sufficiently resistant to replay, substitution or presentation attacks? | Identity or age by itself |
| Provider assessment | What technical/evidence result did the contracted provider return? | The platform's final permission decision |
| Platform decision | Does the current country/feature policy permit the requested action? | Permission for unrelated features or future policy versions |
| Human review | Can an assigned reviewer resolve a permitted exception, mismatch or appeal? | General access to identity records or authority to bypass country law |

The policy must explicitly state which dimensions are required for registration, profile publication, discovery, requests, messaging and photo access in each approved country. Do not assume every feature has identical requirements.

## 4. Country policy and authoritative sources

Every launch-country verification policy must record, at minimum:
- ISO country code and the country/feature scope to which it applies;
- approved platform minimum and applicable legal threshold, with the higher threshold controlling;
- authoritative legal source reference, jurisdiction, relevant section, publication/effective date and reviewer decision;
- policy version, approval date, accountable legal/privacy reviewer and next review date;
- accepted verification methods and evidence classes;
- provider coverage and tested operating region;
- required identity assurance and whether liveness is required;
- policy validity/reassessment trigger;
- correction, manual review and appeal route;
- retention, deletion, legal-hold, residency and cross-border transfer decisions.

A URL or vendor marketing claim alone is not legal approval or evidence of operational coverage. The source and interpretation must be reviewed for the actual service model and country.

Country policy is server-owned. Country values supplied by clients are input only and must be reconciled against the approved account/country rule. A country change triggers a fresh policy evaluation; it must not carry forward an approval from another jurisdiction without an explicitly approved equivalence rule.

## 5. Country-feature decision gate

The policy engine must evaluate each feature separately, including at least:
- registration / account activation;
- profile completion;
- identity and age verification;
- profile publication;
- discovery and profile detail access;
- marriage requests;
- messaging after mutual acceptance;
- photo access and grants.

Each decision is based on the current account state, verified country context, country readiness, feature status, current policy version, required verification dimensions, validity and any active restriction.

Unknown country, `not_assessed`, missing policy, stale approval, unsupported provider coverage, provider outage, conflicting evidence or policy-service timeout means deny the sensitive action. Do not fall back to a global rule or a cached positive decision beyond its approved validity.

## 6. Provider integration boundary

The provider integration, if approved, must:
- use a server-to-server authenticated channel with verified callback signatures, replay protection and strict event/schema validation;
- bind every provider case to the correct internal account and purpose using server-generated opaque correlation, never a client-selected account identifier;
- verify callback authenticity, timestamp/nonce or equivalent anti-replay controls, provider environment and expected case state;
- treat duplicate callbacks idempotently and reject out-of-order or mismatched account/case events;
- distinguish provider technical states (for example, unavailable, inconclusive, review required, passed or failed) from platform eligibility decisions;
- fail closed when the provider is unavailable or returns an unknown result;
- avoid placing document images, full identity values or secrets in callback logs;
- support provider-side deletion and evidence lifecycle obligations where contractually and legally available.

Provider credentials and raw provider payloads are server-only. The web and Android clients communicate only with the platform API and receive a minimal member-safe status.

## 7. Data minimization and proposed record boundaries

Do not finalize physical fields or enum values from this section. Candidate information is subject to the field dictionary and approval process.

Prefer retaining only:
- the minimum outcome needed to gate the feature;
- verification dimension(s) completed and assurance/policy level;
- country and immutable policy version applied;
- server decision time and, only where justified, expiry/recheck trigger;
- a minimal provider identifier and opaque case reference if operationally necessary;
- a minimal reason category suitable for the member or assigned reviewer;
- audit correlation metadata that does not reproduce the evidence.

Do not collect or retain by default:
- raw identity-document images or document numbers;
- full date of birth;
- biometric templates, face embeddings or reusable biometric artifacts;
- raw selfie/video/liveness recordings;
- full provider request/response payloads;
- identity details in general account/profile tables;
- identity data in logs, analytics, notifications, AI context or discovery.

If local law or an approved provider arrangement requires evidence retention, isolate it in a separately governed security domain with a documented purpose, country scope, encryption/key access model, residency/transfer assessment, narrow access policy, deletion schedule and legal-hold process. It must not be added to the general profile domain.

## 8. Conceptual lifecycle (not a database enum)

The workflow may need to represent concepts such as:
- not_started;
- submitted / pending;
- provider_processing;
- provider_review;
- manual_review;
- verified;
- rejected;
- expired;
- revoked;
- unavailable / inconclusive.

These labels are explanatory only. They are not an approved enum, schema or API contract. The final model must distinguish a provider's case status from the platform's decision and from feature eligibility.

A positive result is valid only for its approved purpose, country, policy version and validity window. A revoked, expired, stale or mismatched result is not positive. Reverification must be triggered when required by a policy change, country change, expiry, credible fraud signal, material evidence mismatch or provider assurance change.

## 9. Manual review, access and appeals

- Manual review is available only when the country policy defines a staffed, trained and operationally supported process.
- Reviewers are assigned to a specific case and receive the minimum evidence necessary for that case.
- No broad moderator browsing of identity documents or verification histories is permitted.
- Exceptional access requires a recorded purpose, case assignment, time-bounded authorization and immutable audit event; sensitive document access must be separately authorized.
- Support staff receive status and safe next-step information, not raw evidence.
- Members must receive a clear, non-revealing status and an accessible route to correct inaccurate data, request review or appeal a decision.
- Do not invent appeal deadlines, review SLAs or legal rights. These must be set by the country-specific legal/operational review.
- Reviewer decisions must record the applicable policy version, decision category, reviewer identity, timestamp and rationale in a protected audit record. Avoid copying identity evidence into the rationale.
- Conflicts of interest, reviewer reassignment and second-review requirements must be defined before live operation.

## 10. Publication and interaction enforcement

Verification is a prerequisite only where the approved country/feature policy says it is required. Where required:
- registration cannot become eligible for member-facing use until the required age gate passes;
- a profile cannot be published or discovered while required age/identity checks are pending, rejected, expired, revoked or inconclusive;
- requests, conversations, messaging and photo access re-evaluate the relevant actor and target gates at operation time;
- a previously verified account does not bypass a changed country policy, account restriction, block or feature disablement;
- clients cannot infer or expose another member's detailed verification reason;
- search must not reveal whether a hidden, rejected or ineligible account exists.

The publication contract remains authoritative for profile publication and discovery. This contract supplies the verification decision input; it does not independently publish a profile.

## 11. Security, privacy and operational controls

- TLS in transit and approved encryption at rest are mandatory for any permitted evidence store.
- Provider secrets, signing keys and decryption keys are never shipped to clients or logged.
- Separate production and staging provider projects/credentials and prohibit real identity documents in routine development fixtures.
- Use synthetic test identities only in CI/staging unless a separately approved secure test process explicitly requires otherwise.
- Apply least-privilege database and object-storage access, short-lived evidence access where needed, and access logging.
- Prevent IDOR/account substitution by binding cases to the authenticated account and verifying ownership on every operation.
- Protect callbacks against forgery, replay, duplicate processing and state regression.
- Do not expose internal risk signals, provider references or sensitive rejection reasons to other members.
- Define incident response, provider outage behavior, manual fallback capacity and country pause controls before launch.
- Define provider deletion, platform deletion, backup expiry/replay and legal-hold release together; no evidence collection until all are known.

## 12. Required test matrix

Before implementation approval, tests must cover:
- below-minimum age, exact threshold boundary, higher country threshold and unknown threshold;
- identity pass with age fail, age pass with identity inconclusive, and each dimension independently pending/expired/revoked;
- country mismatch, country change and attempt to reuse a result from another jurisdiction;
- missing, stale, expired or superseded policy version;
- country not assessed, feature disabled and policy-service/provider outage;
- provider callback signature failure, replay, duplicate, out-of-order event and wrong provider environment;
- account/case substitution, client attempt to set outcome, and forged provider reference;
- liveness required vs not required under the approved policy;
- inconclusive evidence, manual review assignment, unauthorized reviewer and reviewer access after case closure;
- appeal/correction and re-review without exposing evidence to support or other members;
- raw document, date of birth, biometric and provider payload leakage tests across DTOs, logs, analytics, notifications, AI context and discovery;
- expiry/revocation race against publication, request, message and photo-access operations;
- deletion, provider-side deletion, backup replay and legal-hold behavior;
- identical eligibility fixtures across web and Android clients, with decisions made by the shared server.

## 13. Decisions required before implementation

The following remain explicit blockers, not defaults:
1. First launch countries and their authoritative legal age sources and approved thresholds.
2. Legal interpretation and review owner for each country and feature.
3. Identity provider(s), country coverage, assurance level, security review and contractual terms.
4. Accepted document/evidence classes and whether liveness is required per country.
5. Whether any evidence must be stored by the platform, and if so, exact data, purpose, location and access model.
6. Retention, deletion, backup expiry, legal hold and provider-side deletion periods/processes.
7. Data residency, hosting region and cross-border transfer approvals.
8. Verification validity and re-verification triggers/intervals.
9. Manual-review staffing, training, escalation and second-review requirements.
10. Member correction, appeal process, communication and legally required timelines.
11. Feature-by-feature verification requirements and outage/fallback behavior.
12. Provider callback, incident and service-continuity operating procedures.

No thresholds, provider, document type, retention period, appeal deadline or staffing commitment is assumed by this contract.

## 14. Implementation boundary and completion rule

Repository inspection on 2026-12-05 found that the current API implements only authenticated account and private-profile operations. There is no identity/age provider workflow, verification endpoint, country-policy service or verification persistence in the current API implementation/OpenAPI.

Until the decisions above are approved and reconciled:
- do not add migrations, tables, columns or seed data;
- do not add verification endpoints, callbacks or client forms;
- do not collect identity documents, birth dates, biometrics or provider evidence;
- do not enable registration, publication or discovery for an unapproved country;
- do not treat this document as legal review, provider approval or launch authorization.

This contract is complete only when country policies and decisions are evidenced, proposed fields are approved in the field dictionary, lifecycle/visibility and retention rules are reconciled, ERD/OpenAPI match the approved model, server-side policy enforcement exists, and positive/negative security tests pass from a clean environment.


## 15. Safety escalation and case access linkage

Suspected underage use, impersonation or identity fraud may be reported under `SAFETY_REPORTS_BLOCKS_AND_MODERATION_CONTRACT.md`, but a report is not proof and does not authorize unrestricted access to identity evidence. Verification decisions remain within the country-aware verification workflow. Only specifically assigned, authorized reviewers may access the minimum evidence needed for a case, with purpose-bound audit. No automated risk score or report alone may make a consequential identity decision.


## 16. Rights and evidence lifecycle dependency

Verification metadata and any exceptionally approved identity evidence must follow `DATA_RIGHTS_RETENTION_AND_DELETION_CONTRACT.md`. A deletion request, legal hold, provider-side deletion and backup restoration must be coordinated without copying raw identity evidence into general account/profile exports or audit logs. No retention interval is implied here.


## 17. Fraud and impersonation dependency

Identity misuse, duplicate evidence and impersonation triage follow `ABUSE_FRAUD_AND_PLATFORM_INTEGRITY_CONTRACT.md`. Verification provider output remains evidence input, not a guilt or fraud verdict. Shared devices, networks, VPNs, travel or privacy choices alone must not establish identity fraud or trigger consequential penalties. Identity decisions remain country-aware and appealable.



## 18. Selected identity-document verification policy — D-025 (2026-12-06)

The product requires a photo of an official identity document and verification of the relevant identity/age data before any feature that requires verified identity/age is enabled. Prefer provider-side document processing with a minimal result returned to Mithaq; do not retain raw document images in Mithaq storage by default. Do not collect biometric templates or facial-recognition embeddings as a default step. If a provider or country requires Mithaq to retain a raw document, collection remains disabled until a separate documented necessity, isolation, access, retention, deletion and appeal approval exists. Provider output is evidence input only; the platform's server-side country/feature policy makes the eligibility decision.

No identity document may be collected until provider coverage, country law, cross-border processing, contract/security review, human review, appeal and retention/deletion behavior are evidenced. This is not permission to add an upload flow or provider integration.
