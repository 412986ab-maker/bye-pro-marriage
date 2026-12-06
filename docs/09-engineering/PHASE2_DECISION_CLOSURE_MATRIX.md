# PHASE 2 — DECISION CLOSURE MATRIX

Date: 2026-12-05  
Status: governance tracker; no product, legal, privacy or security decision is implied by this document.

## 1. Purpose and rules

This matrix tracks the remaining implementation, legal, operational and schema evidence gates after the product owner selected the Phase 2 policy baseline on 2026-12-06. It is an index and closure checklist, not a substitute for the owning contract or a decision-log approval.

Rules:
- Do not infer an approval from documentation, CI success, a technical preference or silence.
- Do not invent country laws, age thresholds, retention periods, timeouts, rate limits, provider coverage, staffing or appeal deadlines.
- A decision closes only when its exact scope, rationale, evidence, accountable approvers and consequences are recorded in `docs/01-foundation/DECISION_LOG.md`, and all affected contracts/field dictionary/ERD/API are reconciled.
- If a required country, provider, operational owner or legal source is unknown, keep the affected country/feature fail-closed.
- No migration, endpoint, UI, SDK, telemetry or collection is authorized by this matrix.

## 2. Blocking decision clusters

| Cluster | Decision IDs with remaining gates | Selected policy scope and remaining decision/implementation evidence | Required evidence / review | Blocks |
|---|---|---|---|---|
| Marriage requests and conversations | D-018, D-019 | Selected: no numeric request quota; one pending request per pair in either direction; 30-day expiry; central positive cooldown after decline/expiry with no hard-coded duration; bilateral block; pending requests terminally blocked; accepted conversations inaccessible while blocked and not restored after unblock. Remaining: exact adaptive abuse controls and separately approved effects of restriction/suspension/closure/deletion. | Product policy recorded. Remaining evidence: approved request fields/retention, trusted expiry worker, configured cooldown, atomic pair constraints, idempotency/race tests, and bilateral enforcement in request/conversation/message/media/notification paths. | Request/conversation schema, mutations, UI and messaging remain gated by field/retention/country approval; cross-domain block enforcement remains an engineering gap. |
| Message, evidence and audit retention | D-020, D-039 | Category-specific retention/deletion, backups, legal hold, provider deletion, export, country-specific rights and response duties | Country legal/privacy review; processor and backup evidence; operational ownership; restore/replay design | Message/report collection, retention jobs, deletion claims, audit/consent storage |
| Photo and private-field sharing | D-021, D-034 | Whether grants are offered; audience and resource scope; expiry/revocation; delivery and download behavior; controlled geography source and legacy city mapping | Product/privacy/security review; lawful basis and consent; delivery threat model; approved catalogue source, aliases and loss-aware backfill | Cross-member media, visibility expansion, city_id migration |
| Moderator and safety operations | D-022, D-029 | Exceptional content access; report categories; evidence handling; staffing and language coverage; restrictions; appeals; emergency escalation; owner break-glass and oversight | Country-specific legal/operational evidence; separation of duties; case-scoped access and audit review | Reports, evidence intake, moderator console, enforcement |
| Verification and identity data | D-025 | Any exception to not retaining raw identity documents, full DOB or biometric templates | Demonstrated legal necessity; data minimization; isolation/access; retention/deletion; privacy/security approval | Identity evidence storage or collection beyond approved minimum |
| Abuse and fraud signals | D-051 | Signal sources, reliability, thresholds, telemetry scope, human review and retention | Threat model, false-positive/bias assessment, privacy/legal approval, operational appeal capability | Risk telemetry, scoring, anti-abuse enforcement |
| Authentication and account recovery | D-056 | Token/session policy, MFA assurance, recovery and attempt limits | Supabase/provider behavior verified; security review; web/Android cross-client tests | Hosted Auth changes, privileged step-up and new recovery flows |
| Notifications, consent and audit operations | D-045 | Provider selection; event taxonomy; audit storage and integrity; consent withdrawal; retention and country scope | Product + privacy/legal + security + engineering; provider behavior, data-flow and access/retention evidence | Push/provider SDKs, device-token collection, notification outbox, consent capture and audit-ledger implementation |
| Account/profile lifecycle | D-061, D-062, D-064 | Exact states and restricted capabilities; closure/deletion sequence; re-review field catalogue; immutable published/review snapshots; appeals; compatibility and rollback | Product-policy selection recorded; mapping of existing physical states; field dictionary/retention; ERD/API/client compatibility; reviewer operations; concurrency and rollback tests | Lifecycle migrations, review/publish/delete services and UI |
| Geography and schema migration | D-067, D-069 | Country/city catalogue, localization, update owner, aliases, legacy mapping, hosted/local parity and rollback | Approved authoritative catalogue; unmatched-value handling; pre-change hosted recheck; clean local replay; compatibility and rollback evidence | Any Phase 2 migration plan |

## Resolved product scope

- **D-070 — Resolved (2026-12-06):** Mيثاق is open to users across all Arab countries from the beginning; there is no single launch country or country-based registration gate. The user selects nationality during registration. Residence, if needed, is a separate field and must not be conflated with nationality. Local requirements are assessed for the specific feature/data flow where relevant; they do not automatically become a blanket signup restriction.

## 3. Cross-contract dependencies

The following dependencies must be checked together; closing one decision does not silently close another:

1. D-019's selected behavior is reconciled across the owning contracts. The remaining task is engineering integration and negative tests across request/conversation, safety/block, account/profile lifecycle, media grants, notifications/deep links and data-rights enforcement.
2. D-020 and D-039 must align across messages, reports, media, notifications, consent, audit, processors and backups.
3. D-021 and D-034 must align with field-level visibility, explicit consent, grant revocation, block checks and the actual media delivery guarantee.
4. D-022 and D-029 must align with case-scoped access, evidence storage, moderator staffing, audit oversight and appeals.
5. D-061/D-062/D-064 must align with physical database states, conceptual lifecycle, API versioning, client compatibility and deletion semantics. D-062's visible-version rule is already selected; its snapshot persistence, re-review field catalogue and appeal workflow remain implementation/evidence gates.
6. D-067/D-069 must be closed before proposing a city-catalogue or other Phase 2 schema migration.

## 4. Evidence required to close a decision

For each decision-log entry, record:
- exact decision text and bounded scope (country, feature, data category and actor);
- alternatives considered and reason for selection;
- authoritative source or operational evidence, with date and reviewer where applicable;
- explicit product, privacy/legal, security and engineering approvals as relevant;
- effects on field dictionary, lifecycle/visibility matrix, ERD, API/OpenAPI, tests and user notices;
- unresolved exceptions and fail-closed behavior;
- migration compatibility, rollback and deployment gate where schema/runtime changes are later proposed.

A decision may be marked partially resolved only if the remaining scope is explicit and still blocks the affected feature. Do not relabel an open decision as approved merely because a generic contract exists.

## 5. Current safe implementation boundary

The latest recorded GitHub Actions verification is run [47581447289](https://github.com/412986ab-maker/bye-pro-marriage/actions/runs/47581447289) (run 243) on commit `3f116847fcf8cbecff74b71bf59cbec52953fd6`. All five jobs completed successfully:
- `repository-checks`: required foundation files, Phase 2 decision-validator unit tests and matrix validation, migration naming/non-empty checks, and committed-secret guard.
- `api-checks`: Edge Function type-check, owner authorization gate tests, HTTP routing/CORS tests, and authenticated integration-script syntax validation.
- `web-checks`: web type-check and production build.
- `android-checks`: Flutter analysis and tests, with Android platform shell generation; no APK packaging.
- `database-tests`: local Supabase startup, clean migration replay, pgTAP identity/RLS tests, and authenticated Edge Function integration test.

Detailed evidence: `docs/09-engineering/CI_RUN_243_EVIDENCE.md` (latest), with earlier run 203 evidence retained in `docs/09-engineering/CI_RUN_203_EVIDENCE.md`.

This run validates the listed commit in CI only. It does not prove hosted Production parity, close any decision in this matrix, approve a launch country, or authorize Phase 2 data collection. No APK was packaged or uploaded; no hosted database change, PR, merge or deployment was performed.

Until the relevant decision cluster is closed:
- preserve the current physical schema and owner-only photo Storage policies;
- keep discovery, publication, verification, requests, conversations, messaging, reports and cross-member media sharing unimplemented;
- keep countries/features unassessed or disabled unless independently approved;
- continue only documentation, source inspection and non-sensitive engineering verification.

## 6. Owning references

- `docs/01-foundation/DECISION_LOG.md`
- `docs/09-engineering/PHASE2_SECURITY_SOURCE_REVIEW.md`
- `docs/04-security/ACCESS_CONTROL_MATRIX.md`
- `docs/09-engineering/CI_RUN_203_EVIDENCE.md`
- `docs/09-engineering/CI_RUN_192_EVIDENCE.md`
- `docs/09-engineering/PHASE2_CROSS_CONTRACT_CONSISTENCY_REVIEW.md`
- `docs/09-engineering/CI_RUN_190_EVIDENCE.md`
- `docs/01-foundation/COUNTRY_LAUNCH_READINESS_GATE.md`
- `docs/03-data/PHASE2_FIELD_DICTIONARY.md`
- `docs/03-data/PHASE2_SCHEMA_FREEZE.md`
- `docs/03-data/PHASE2_SCHEMA_RECONCILIATION.md`
- `docs/03-data/MARRIAGE_REQUEST_AND_CONVERSATION_CONTRACT.md`
- `docs/03-data/SAFETY_REPORTS_BLOCKS_AND_MODERATION_CONTRACT.md`
- `docs/03-data/PRIVACY_AND_MEDIA_ACCESS_GRANTS_CONTRACT.md`
- `docs/03-data/DATA_RIGHTS_RETENTION_AND_DELETION_CONTRACT.md`
- `docs/03-data/IDENTITY_AND_AGE_VERIFICATION_CONTRACT.md`
- `docs/03-data/ABUSE_FRAUD_AND_PLATFORM_INTEGRITY_CONTRACT.md`
- `docs/03-data/ACCOUNT_AND_PROFILE_LIFECYCLE_CONTRACT.md`
- `docs/04-security/ACCOUNT_SESSION_AND_RECOVERY_CONTRACT.md`
- `docs/04-security/AUDIT_AND_CONSENT_LEDGER_CONTRACT.md`


## 7. Owner-exclusive Mithaq AI administration — D-072

D-072 is approved as a governance direction: only the verified platform owner may administer Mithaq AI integrations and their MCP/provider scopes. The detailed owner control-plane design is `docs/05-ai/MITHAQ_AI_OWNER_CONTROL_PLANE.md`; the central runtime direction remains `docs/05-ai/MITHAQ_AI_CENTRAL_ARCHITECTURE.md` (D-071).

This approval does not close unrelated Phase 2 data/security decisions and does not authorize external provider calls, paid API usage, member-data transfer, or production activation. External providers remain disconnected by default; the internal AI and deterministic safety path remain primary. Owner content access is not blanket access; exceptional access remains purpose-bound, case-scoped and audited. No implementation or CI success is implied.


## 8. Owner-selected policy reconciliation — 2026-12-06

The product owner delegated selection of suitable defaults for the Phase 2 decision set. The canonical choices are recorded in `docs/01-foundation/DECISION_LOG.md` and the owning contracts. The following table distinguishes product-policy resolution from remaining activation blockers.

| Decision | Product-policy status | Remaining closure evidence / feature gate |
|---|---|---|
| D-018 request limits/lifecycle | Selected: no fixed total quota; one pending request per pair; 30-day expiry; centrally configured cooldown after decline/expiry with no hard-coded duration/default; duplicate/opposite-direction prevention; adaptive server abuse controls. | Concurrency/race/idempotency tests, abuse-control tuning and privacy review before request creation. |
| D-019 block effects | Selected: immediate bilateral discovery/interactions denial; pending request terminally blocked; accepted conversation inaccessible during block and not auto-restored after unblock. | Cross-domain state transition and cache/session/media tests; evidence retention rules. |
| D-020 message/conversation deletion | Selected: authenticated participant deletion request hides conversation immediately; active messages/history/attachments removed within 24 hours. | Provider/object/cache/backup deletion, restore replay, safety hold and country-specific evidence. |
| D-039 audit retention | Selected: purpose-minimized, category-specific schedules; no indefinite default; narrowly scoped legal hold. | Actual per-country/category schedules, integrity design, backup expiry and named operational owner. |
| D-021 photo sharing | Selected: explicit exact-photo/exact-recipient grant; 7-day expiry; revocable; in-product download disabled; no promise against screenshots. | Per-read revocation architecture, consent/audit and country/retention review. |
| D-034 field visibility | Selected: per-field audience, private default; allowlisted audiences only; immutable deny-list for identity/contact/credentials/full DOB/reports/risk/internal data. | Complete field-by-field dictionary and country-required disclosure review. |
| D-022 moderator access | Selected: no routine private-content browsing; case/resource/purpose scoped, two-person approval, step-up, max 30-minute session, audited review. | Staff roles, separation-of-duties, emergency operations and audit integrity. |
| D-029 reports/safety | Selected taxonomy and human review for consequential actions; AI triage only; reporter/evidence confidentiality and appeal. | Country duties, language staffing, emergency escalation, evidence schedule and appeal timelines. |
| D-025 identity verification | Selected: official document photo and data verification; provider-side/minimal processing preferred; no default biometric templates or raw-document retention by Mithaq. | Provider/country coverage, cross-border/legal review, retention, manual review and appeals before collection. |
| D-051 fraud controls | Selected: minimized event-linked signals; no hidden device fingerprinting or continuous location; no single-signal/AI-only sanctions. | Signal catalogue, thresholds, bias/false-positive tests and retention before telemetry/scoring. |
| D-056 authentication/recovery | Selected: immutable Auth UUID; privileged MFA/step-up; recovery/contact change no weaker than primary auth. | Verify Supabase assurance, token/session behavior, retries and cross-client tests before Auth changes. |
| D-061 account capabilities | Selected target matrix for active/restricted/suspended/closed; server-owned central gate. | Endpoint × RLS/Storage × session capability matrix and negative tests before runtime changes. |
| D-062 profile edits | Selected: last approved version remains published during review; pending edit private; owner/safety/legal may hide current version. | Immutable snapshots, concurrency and rollback tests. |
| D-064 account deletion | Selected: closure immediately disables discovery/interactions; centralized idempotent deletion; only narrow evidenced legal/security retention; membership-code tombstone. | Auth/cache/provider/backup sequence, country exceptions and restore evidence. |
| D-067 geography | Selected: controlled localized country/city catalogue; nationality separate from residence; unmatched legacy values reviewed, never guessed/deleted. | Select authoritative source/licence/update owner and legacy mapping before city migration. |
| D-069 schema migration | Selected mandatory gate: hosted/local parity, clean replay, API/client compatibility, rehearsed rollback and restore evidence. | Fresh pre-migration evidence is still outstanding; no migration may proceed until then. |
| D-045 notifications | Selected: in-app primary; optional generic OS push only; no provider/device-token transfer before assessment. | Provider/subprocessor, residency, cross-border transfer, deletion, consent and country approval. |

### Closure classification

- **Product policy selected:** the 17 decision topics above have a recorded default and rationale.
- **Not yet legally/operationally closed:** country-specific retention, verification, report duties, staffing, provider contracts, cross-border transfers and appeal timelines remain evidence blockers.
- **Not implemented:** no migration, endpoint, UI, provider SDK, telemetry, deletion job, notification token collection or member-data collection is authorized by these policy choices.
- **Schema gate:** D-069 remains open as an evidence gate until a fresh hosted catalog inspection, clean local replay, compatibility review and rollback rehearsal are attached for the proposed migration.
- **CI evidence:** the earlier run 243 validates its recorded code commit only; documentation-only commits after it have not been represented as a fresh CI pass.

This section supersedes the earlier generic “all decisions open” wording only for the selected product-policy scope above. It does not close the listed evidence gates or authorize feature activation.


## 2026-12-06 product-owner approval — policy baseline

The product owner approved the policy directions for all 17 decisions. The detailed authoritative choices and residual gates are recorded in the Phase 2 owner-decision addendum under “Explicit product-owner approval and superseding policy baseline”. Therefore the decision selection is closed; this matrix tracks implementation/readiness evidence, not unanswered product preference.

- D-018: 30-day request expiry, no numeric cap, one pending request per pair, no duplicate opposite-direction request, and a centrally configured cooldown after decline/expiry with no fixed default.
- D-019: immediate block barrier; no automatic conversation restoration after unblock.
- D-020: active-system conversation/message deletion within 24 hours after authenticated request; backup and legal-hold caveats apply.
- D-021: explicit recipient-specific photo grants, 7-day expiry, revocable, no downloads by default.
- D-022/D-029: case-scoped two-person moderator access, report taxonomy, human review and appeals.
- D-025: photo identity proof, provider/manual verification, no default raw-document or biometric retention.
- D-034: per-field audience controls, private by default.
- D-039/D-045: minimized country-scoped audit retention and provider-neutral notification outbox; provider/retention readiness still gated.
- D-051/D-056/D-061/D-062/D-064: advisory fraud controls, strong MFA/recovery, central capability gate, immutable published snapshots, phased account deletion.
- D-067/D-069: controlled geography catalogue and clean-replay/rollback gate.

The approved policy baseline does not close external legal, provider, staffing, backup, or hosted-schema evidence. Do not activate a feature or perform a migration while its corresponding readiness gate is unmet.


## D-062 policy/evidence split — 2026-12-06

D-062's product choice is resolved: the last approved published snapshot remains visible during review of a replacement; the pending edit stays private; owner hide and authorized safety/legal suppression remain available. The remaining D-062 closure evidence is technical/operational: immutable snapshots, concurrency control, exact re-review field catalogue, reviewer authorization/audit, appeal/resubmission rules by country/category, retention/deletion and rollback. The decision remains in the blocking lifecycle cluster only for those residual gates; do not describe the visibility preference itself as unanswered.
