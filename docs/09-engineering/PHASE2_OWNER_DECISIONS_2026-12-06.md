# Phase 2 — Product-owner decision addendum
Date: 2026-12-06
Branch: implementation/phase-2-field-governance
Status: approved product/security directions recorded from the product owner's explicit message in this conversation. This addendum narrows open decisions; it does not authorize migrations, endpoints, UI, data collection, production activation or legal claims.

## Authority and interpretation
The product owner asked to implement the previously listed decisions. The following records distinguish decisions approved at policy level from implementation prerequisites that remain open. Where a decision requires country-specific legal evidence, a provider, retention schedule, operational staffing or verified database evidence, that residual scope remains blocked. This addendum is to be reconciled into the decision log and owning contracts before implementation.

## Decisions approved or partially resolved

| ID | Product-owner decision | Recorded outcome | Remaining blocker |
|---|---|---|---|
| D-018 | Marriage requests have no fixed numerical maximum. | No hard total/active-request count cap is imposed as a product rule. Every request still requires server authorization and abuse prevention. | Expiry, duplicate/opposite-direction behavior, cooldown and risk-based rate limits remain undefined; request creation stays disabled until those are specified and tested. |
| D-019 | Adopt the recommended block behavior. | A block immediately suppresses mutual discovery and prevents new requests/interactions. Pending requests between the pair become non-actionable. Existing conversation/message access is denied while the block is active; no automatic deletion of historical evidence is implied. | Exact terminal state/event for pending requests, post-unblock behavior, and retention/legal-hold treatment require contract reconciliation. |
| D-020 | Message and conversation history deletion within 24 hours. | On an authenticated participant request to delete that conversation, hide it from both participants immediately and remove messages/history/attachments from active systems within 24 hours. Audit, report, safety evidence, legal records and backups are separate categories governed by D-039 and country/category schedules. | Provider deletion, backup expiry and restore/replay evidence; narrowly scoped safety/legal holds only. |
| D-021 | Photo sharing is controlled by the member's own choice. | Owner-controlled, explicit, recipient-specific photo sharing; private by default; owner can revoke future access. Marriage-request acceptance does not grant photo access. | Exact audience choices, grant expiry, download behavior, signed-URL revocation guarantee and delivery controls remain to be specified and tested. |
| D-022 | Adopt case-scoped moderator access. | No routine moderator browsing of private conversations, photos or identity evidence. Exceptional access must be purpose-bound, assigned to a case, least-privilege, time-limited, audited and reviewable. | Operational approver roles, emergency escalation and audit retention remain subject to D-039/D-045 and operational readiness. |
| D-025 | Member submits a photo of personal identity proof and the platform verifies its data. | Product direction approved for identity-document capture and verification, subject to secure isolated handling and minimum-data processing. Provider output is evidence, not the platform's final eligibility decision. | Country-specific age/identity requirements, provider coverage, document storage vs provider-only processing, retention/deletion, manual review and appeals must be approved before collection or activation. No biometric template collection is authorized by this decision. |
| D-029 | Adopt the recommended report and safety handling. | A report is an allegation, not proof. AI may triage; consequential sanctions require human review. Provide an appeal path. Evidence and reporter identity remain confidential and case-scoped. | Report taxonomy, staffed language coverage, legal duties, emergency escalation, appeal deadlines and evidence retention remain open. |
| D-034 | Fields and information are controlled by the member's own choice. | Each eligible field has its own audience setting; private is the default. The member may choose among supported audiences and change the setting. Identity, contact, credentials, birth date, preferences, reports, risk and internal fields cannot be made public/member-visible. | Final field-by-field supported audiences and any mandatory disclosure requirements require field-dictionary and country review. |
| D-051 | Adopt the recommended fraud controls. | Fraud signals are advisory; AI/risk scores, shared networks/devices or report counts are not proof and cannot independently cause a consequential penalty. Human review and appeal are required. | Signal catalogue, telemetry minimization, thresholds, bias/false-positive assessment and retention remain open. |
| D-056 | Adopt the recommended authentication and recovery safeguards. | Auth UUID remains account identity; email verification is not MFA; privileged owner/moderator operations require MFA/step-up; recovery and contact changes must not be weaker than primary authentication. | Session/token lifetimes, retry limits, provider-specific assurance and recovery flows require verified Supabase/provider behavior and security tests. No hosted Auth settings change is authorized. |
| D-061 | Adopt the recommended account capability model. | Account state is enforced server-side. Active accounts receive eligible capabilities; restricted accounts lose only named capabilities; suspended accounts cannot discover or initiate interactions; closed accounts cannot use member features. | Exact capability matrix, current physical-state mapping, session behavior and endpoint/RLS enforcement tests remain required before runtime changes. |
| D-062 | Adopt the recommended published-version behavior. | While an edit is under review, the previously approved/published version remains visible, unless the owner hides it or a safety/legal gate suppresses it. The pending version is never exposed before approval. | Immutable snapshot/versioning and concurrency model must be reconciled with the ERD/API and tested before implementation. |
| D-064 | Adopt the recommended closure/deletion flow. | Closure immediately stops publication/discovery and new member interactions. Deletion proceeds through a controlled workflow; only narrowly scoped, legally required or security-evidence records may remain under an approved retention/legal-hold basis. | Exact deletion sequence, Auth-user handling, processor/cache/backup purge evidence, membership-code tombstone and country-specific exceptions remain open. No deletion SLA is inferred. |
| D-067 | Adopt a controlled countries/cities catalogue. | Country/city values must come from a centrally managed controlled catalogue with localization and alias support. Nationality and residence remain distinct. Unmatched legacy values must be reviewed, not silently discarded or guessed. | Catalogue authority/source, update owner, localization coverage and legacy mapping must be selected and evidenced before city_id migration. |
| D-069 | Adopt the clean-replay and rollback gate. | No schema migration is proposed until hosted/local parity is rechecked, all migrations replay cleanly from an empty local database, compatibility is assessed and rollback evidence exists. | This is an evidence gate, not a completed decision: fresh hosted catalog inspection, replay evidence and rollback rehearsal must still be performed before any migration. |

## Still open and not approved by this addendum
- D-020: product scope and trigger are selected; end-to-end deletion remains blocked on provider, backup, legal-hold and restore/replay evidence.
- D-039: audit-log retention and integrity/oversight requirements.
- D-045: notification provider, event taxonomy, consent operations and audit storage/retention.
- Residual portions explicitly listed in the table above, including D-018, D-021, D-025, D-029, D-034, D-051, D-056, D-061, D-062, D-064, D-067 and D-069.

## Implementation boundary
This addendum authorizes documentation reconciliation only. It does not authorize:
- identity-document capture, upload or verification-provider calls;
- member-to-member photo delivery or grants;
- marriage requests, conversations, messages, reports or moderator console;
- notification SDKs, device-token collection, telemetry or fraud scoring;
- account lifecycle migrations, deletion jobs, city catalogue migrations or hosted configuration changes.

Before implementation, reconcile the decision log, field dictionary, privacy/visibility matrix, request/safety/identity/retention/lifecycle contracts, access-control matrix, ERD and API/OpenAPI. Add tests for every authorization, revocation, concurrency, replay and lifecycle rule. Re-check hosted/local database parity. Do not open a PR, merge, deploy or package an APK without separate authorization.



## 24-hour conversation deletion — product-owner clarification and selected trigger

The product owner clarified that the 24-hour rule applies to **message and conversation history**, not generic records. The selected trigger is an authenticated request by either participant to delete that conversation.

- The conversation is hidden from both participants immediately when the server accepts the request.
- A deletion workflow must remove message bodies, conversation history and attached media/derivatives from active systems within 24 hours of that accepted request.
- This does not automatically delete security audit records, reports, case evidence, consent proof, legal records or backups. Those categories follow D-039 and the country/category retention schedule.
- A narrowly scoped safety/legal hold may preserve only specifically identified evidence for a documented purpose and approved period. It must not preserve the entire conversation by default or grant routine moderator access.
- No deletion worker, schema, endpoint, storage policy or UI is authorized. Provider deletion, backup expiry and restore/replay evidence must be designed and tested before claiming end-to-end deletion.

## Consolidated status

The selected defaults are product-policy decisions, not runtime capabilities. The canonical decision log and owning contracts carry the selected policy. External evidence and implementation gates remain mandatory before activating affected features.
