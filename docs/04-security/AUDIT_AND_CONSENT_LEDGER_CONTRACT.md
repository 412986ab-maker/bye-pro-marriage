# AUDIT EVENTS & CONSENT LEDGER CONTRACT

Version: 0.1-draft  
Date: 2026-12-05  
Status: normative security/privacy design; no audit schema, consent capture, privileged UI or ledger migration approved  
Applies to: shared backend, web, Android, Supabase, owner/support/moderation operations and consent-dependent features

## 1. Purpose and authority

Define a trustworthy, privacy-minimizing record of sensitive actions and explicit member choices. Audit events explain who or what performed an action, against which resource, under which authority and with what result. Consent records capture a specific affirmative choice and must never be confused with authorization itself.

Read with:
- `SECURITY_ARCHITECTURE.md`
- `ACCESS_CONTROL_MATRIX.md`
- `OWNER_CONTROL_PLANE_SPEC.md`
- `PHASE2_FIELD_DICTIONARY.md`
- `IDENTITY_AND_AGE_VERIFICATION_CONTRACT.md`
- `SAFETY_REPORTS_BLOCKS_AND_MODERATION_CONTRACT.md`
- `PRIVACY_AND_MEDIA_ACCESS_GRANTS_CONTRACT.md`
- `DATA_RIGHTS_RETENTION_AND_DELETION_CONTRACT.md`
- `NOTIFICATION_DELIVERY_AND_PREFERENCES_CONTRACT.md`
- `DECISION_LOG.md`

This is a design contract, not a claim that a database is technically immutable or legally compliant. No collection or retention is approved by its existence.

## 2. Audit event principles

1. Audit only security-, privacy-, safety-, consent- and governance-relevant actions for a documented purpose.
2. Derive the actor from validated server authentication or a trusted service identity; never accept actor identity/role from the client.
3. Record the authorization context and outcome, not the sensitive content being accessed or changed.
4. Use server-generated event IDs and timestamps; client clocks and client-provided audit payloads are untrusted.
5. A failed or denied sensitive operation may need a security event, but must not leak whether a hidden account or protected resource exists.
6. Audit records are not a replacement for domain event history, operational logs, analytics or legal evidence.
7. Audit access is itself auditable and least-privilege.
8. Do not log passwords, OTPs, access/refresh tokens, cookies, signed URLs, private message bodies, raw identity documents, biometric data, image bytes, report narratives or full export payloads.
9. Do not allow ordinary app roles, members, support or moderators to edit/delete audit records.
10. Retention, legal hold, deletion and export treatment follow the data-rights contract and approved country schedule.
11. An append-only application interface is not proof of tamper-proof storage; integrity controls require separate threat review.
12. No indefinite retention or blanket platform-owner access is implied.

## 3. Event envelope (conceptual, not schema)

Each approved audit event should contain only what is necessary:
- server-generated event identifier;
- server timestamp and correlation/request identifier;
- actor principal category and stable internal actor reference where justified;
- actor role/capability and authentication strength relevant to the action;
- action name from a controlled catalogue;
- resource category and opaque internal reference, minimized;
- target/subject reference only where necessary and authorized;
- purpose/case/approval reference where applicable;
- decision outcome (allowed, denied, failed, completed, partial);
- policy/version reference used for the decision;
- source channel (web, Android, backend, scheduled service) at coarse granularity;
- safe reason/error category, not raw request/response content;
- integrity metadata required by the approved storage design.

Do not include full profile snapshots, request bodies, old/new sensitive values, access tokens, media URLs or message contents. If a before/after comparison is essential, store a narrowly scoped protected domain event with a separately approved retention and access policy rather than dumping values into generic audit.

## 4. Action catalogue and coverage

The controlled action catalogue should cover, where implemented:
- authentication/security: recovery, session revocation, credential/security setting changes and suspicious access outcomes;
- account lifecycle: status changes, owner registry provisioning, deletion/restriction;
- profile privacy: publication, hiding, sensitive field audience changes;
- identity/age: verification case transitions, reviewer decisions and evidence access;
- marriage workflow: request acceptance/decline/withdrawal and conversation membership changes;
- private media: consent grant/revocation and exceptional media access;
- safety: report submission receipt, block/restriction changes, case assignment, evidence access and appeal outcomes;
- data rights: export creation/access, correction, deletion and legal-hold lifecycle;
- notifications: preference/consent changes, endpoint registration/revocation and privileged delivery actions;
- owner/support/moderator: role/capability changes, break-glass use and case-scoped access.

Each action must define producer, actor authority, resource scope, expected outcome, data minimization, audit-read permission and retention class. Do not claim coverage for workflows that do not yet exist.

## 5. Consent ledger semantics

A consent record, where approved, captures an explicit member choice tied to:
- authenticated subject/actor;
- precise purpose and feature;
- specific data/resource category and scope;
- notice/terms/policy version and locale presented;
- affirmative action (grant, refuse, withdraw, change);
- server timestamp and source channel;
- consent status and linkage to superseding/withdrawal event;
- evidence integrity reference, without storing screen captures or unnecessary device fingerprints.

Consent must be granular, understandable, purpose-specific and unbundled. Silence, default toggles, app installation, profile publication, marriage-request acceptance, conversation activity or OS push permission cannot be treated as consent to unrelated processing.

A consent record alone does not authorize access. Each access operation must evaluate current feature policy, purpose, account state, country rules, resource ownership, grant scope, revocation and other authorization gates. For photos, use the specific grant model in `PRIVACY_AND_MEDIA_ACCESS_GRANTS_CONTRACT.md`.

## 6. Notice and policy versioning

Notices and consent-bearing policy texts must be versioned and immutable after publication. A version must have:
- stable identifier;
- language/locale;
- effective date and supersession relationship;
- exact content or immutable content hash and retrievable archived text;
- intended countries/features/data purposes;
- approval owner and review evidence;
- change classification (material/non-material) and whether renewed consent is required.

A changed notice must not silently rewrite historical consent. The system must be able to establish which text/version was presented at the time. Do not invent effective dates or declare legal sufficiency without review.

## 7. Withdrawal and changed choices

Withdrawal must:
- be authenticated and server-recorded;
- identify the exact purpose/resource scope being withdrawn;
- stop future processing/access where technically and legally applicable;
- invalidate dependent grants/tokens/capabilities where possible;
- trigger downstream provider/cache/derived-data handling under approved rules;
- preserve only the minimal record needed to prove the withdrawal and resolve lawful exceptions;
- explain any residual copies or already-delivered data that cannot be recalled.

Withdrawal of one optional purpose must not silently withdraw unrelated choices. A refusal must not be overridden by a client, notification token, admin role or stale cache.

## 8. Privileged access and break-glass

Owner, support, moderator, reviewer and service access must be explicit capabilities with least privilege.

Exceptional access must:
- identify the authorized actor and exact resource/case;
- require a documented purpose and approved policy;
- use step-up authentication where required;
- be time-bounded and scoped to the minimum fields/media;
- record approval and access outcome;
- create an audit event visible to authorized oversight;
- trigger review where break-glass or emergency policy requires it.

No shared admin account, invisible owner access, routine browsing of private photos/messages, or standing blanket access is permitted. Break-glass does not waive country policy or create an unrestricted export path.

## 9. Integrity, separation and access control

The implementation design must assess:
- separate write path from ordinary application CRUD;
- prevention of UPDATE/DELETE by member-facing roles;
- restricted service identity and secret management;
- database/storage privileges and RLS interaction;
- tamper detection, sequence/gap monitoring or cryptographic integrity controls where justified;
- protected backup and restore behavior;
- independent audit-read permission and audit-of-audit access;
- clock source and correlation integrity;
- handling of partial failures between domain transaction and audit event.

Critical state transitions must not silently succeed without required audit coverage. Use an atomic transaction/outbox or proven reconciliation design; never claim a generic log line is a durable audit record.

## 10. Privacy and data-rights interaction

Audit data itself is personal data and must have a purpose, access policy and retention schedule. Do not exempt all audit records from deletion automatically. Country/legal review must decide which minimal records may be retained, for how long and under which hold.

Access/export workflows must exclude internal security details and third-party data where required while providing any legally required information about processing. Deletion must distinguish operational logs, security audit, consent proof and legally held records. Restore must not resurrect revoked consent, stale grants or invalid privileged roles.

## 11. Required test matrix

Before implementation approval, test:
- actor/role cannot be forged through request payloads;
- server timestamp and event ID are authoritative;
- member cannot insert/update/delete or read another member's audit events;
- support/moderator cannot browse audit events outside assigned purpose;
- audit-of-audit reads are recorded;
- no tokens, OTPs, cookies, signed URLs, image bytes, private message bodies or report narratives appear in audit;
- denied attempts do not reveal hidden account existence;
- critical domain state and audit event cannot diverge silently;
- retry/duplicate/out-of-order events are reconciled;
- consent version and exact locale/text can be reconstructed;
- withdrawal blocks subsequent processing and invalidates dependent capabilities;
- marriage request acceptance and OS notification permission do not create unrelated consent;
- policy changes do not rewrite historical consent;
- backup restore preserves integrity and does not reinstate withdrawn grants;
- country-specific retention/legal hold and export behavior are enforced.

## 12. Decisions required before implementation

1. Audit action catalogue and event coverage for each launch workflow.
2. Which events require atomic transaction/outbox guarantees.
3. Audit store architecture, integrity/tamper detection and independent oversight.
4. Actor/resource identifiers and minimization rules.
5. Audit read roles, approval path and audit-of-audit coverage.
6. Retention, export, deletion and legal-hold treatment per country/category.
7. Consent categories, purposes, notices and localization.
8. Notice versioning, material-change classification and renewed-consent rules.
9. Withdrawal semantics and downstream processor/cache invalidation.
10. Step-up authentication and break-glass authority/review.
11. Clock/correlation strategy and incident response for audit gaps.
12. Owner, support, moderator and service-principal separation.

No storage technology, retention duration, legal conclusion or blanket privileged role is assumed.

## 13. Implementation boundary and completion rule

The current repository documents general audit requirements but does not provide a dedicated immutable audit event store, consent ledger, versioned consent capture workflow or audit-of-audit endpoint. Existing owner control-plane requirements remain a design dependency and must be reconciled with this contract.

Until decisions are approved:
- do not add audit/consent migrations or endpoints;
- do not capture new consent or policy acceptance data;
- do not claim append-only or tamper-proof guarantees;
- do not give owner/support/moderator broad audit access;
- do not place sensitive payloads in logs;
- do not enable break-glass operations or claim audit coverage.

This contract is complete only when the action catalogue, consent purposes/notices, storage integrity, role separation, retention/legal rules and atomic audit coverage are approved, field dictionary/ERD/API align, and tamper/IDOR/withdrawal/restore tests pass.


## 14. Authentication and recovery audit linkage

Credential recovery, contact-method changes, factor enrollment/removal, session revocation, role changes and privileged step-up outcomes must be included in the approved security action catalogue. Record server-derived actor, safe outcome and policy reference only; never log passwords, OTPs, reset tokens, cookies, access tokens or full authorization headers. Apply `ACCOUNT_SESSION_AND_RECOVERY_CONTRACT.md`.



## 15. Selected audit/consent retention policy — D-039 / D-045 (2026-12-06)

Audit and consent records are not retained forever by default and are not automatically erased by the 24-hour conversation deletion rule. Each event class requires a documented purpose, minimum fields, access roles, country/category retention period, deletion/de-identification trigger, backup behavior and legal-hold authority before collection. Generic audit must never contain message bodies, report narratives, raw identity documents, biometric data, image bytes, signed URLs, credentials or tokens. A hold is limited to specifically identified evidence, has an owner and review/release condition, and does not authorize broad access.

For notifications, in-app inbox is the primary channel. OS push is optional and uses generic payloads only; no provider or device-token collection is authorized until provider/subprocessor, residency, cross-border transfer, deletion, security and country approvals are complete. Consent to OS notifications is distinct from consent to any processing purpose.
