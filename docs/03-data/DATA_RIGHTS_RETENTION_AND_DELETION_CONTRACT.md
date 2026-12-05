# DATA RIGHTS, RETENTION, EXPORT & DELETION CONTRACT

Version: 0.1-draft  
Date: 2026-12-05  
Status: normative governance design; no retention periods, migrations, endpoints, UI or deletion jobs approved  
Applies to: shared backend, Next.js web, Flutter Android, Supabase data/storage, providers, backups and authorized operations

## 1. Purpose and authority

Define a single lifecycle for personal data from collection through use, access, correction, export, restriction, retention, deletion, backup expiry and legally permitted preservation.

Read with:
- `DATA_GOVERNANCE.md`
- `PHASE2_FIELD_DICTIONARY.md`
- `PHASE2_SCHEMA_FREEZE.md`
- `PROFILE_VISIBILITY_AND_LIFECYCLE_MATRIX.md`
- `IDENTITY_AND_AGE_VERIFICATION_CONTRACT.md`
- `SAFETY_REPORTS_BLOCKS_AND_MODERATION_CONTRACT.md`
- `PRIVACY_AND_MEDIA_ACCESS_GRANTS_CONTRACT.md`
- `MARRIAGE_REQUEST_AND_CONVERSATION_CONTRACT.md`
- `DATABASE_ERD.md`
- `COUNTRY_LAUNCH_READINESS_GATE.md`
- `SHARED_BACKEND_API_CONTRACT.md`
- `DECISION_LOG.md`

This contract does not provide legal advice, declare which rights apply in a country, set retention durations or authorize collecting data. Country-specific legal/privacy review remains mandatory.

## 2. Core rules

1. Every data item must have a documented purpose, owner, sensitivity, country/feature scope, authorized readers/writers, retention trigger, deletion behavior and audit requirement before collection.
2. Collect the minimum data needed for the approved purpose. Do not collect data merely because it may be useful later.
3. Access, correction, export, deletion and restriction requests must be authenticated, attributable and handled through a consistent server-side workflow.
4. A requester's identity is derived from the validated session; client-supplied account IDs never establish ownership.
5. A member may not access or export another member's data by changing identifiers, membership codes, object paths or request parameters.
6. Legal hold is a narrow, documented exception, not a general reason to retain all account data indefinitely.
7. Deletion must propagate to primary records, derived data, object storage, search indexes, caches, analytics destinations and processors where applicable.
8. Backups must have a defined expiry and restore/replay procedure that prevents deleted data from silently reappearing.
9. Data needed for a valid safety/legal purpose must be separated and access-restricted; it must not be retained in the ordinary profile domain by default.
10. No retention duration, legal deadline, response SLA or backup period is invented in this contract.
11. No system may claim that a deletion is complete while known copies or processor obligations remain unresolved.
12. Web and Android expose the same rights and status semantics through the shared backend.

## 3. Data inventory and retention schedule

Before collection, every category must have a row in a centrally maintained retention schedule, linked to the field dictionary. At minimum, assess:
- Auth credentials and verified contact identifiers;
- account and membership-code records;
- profile fields and publication/review snapshots;
- partner preferences and matching inputs;
- identity/age verification outcomes and provider references;
- raw identity evidence, if exceptionally approved;
- photo originals, derivatives, thumbnails and grants;
- consent and notice-version evidence;
- marriage requests, request events, conversations and messages;
- reports, moderation cases, evidence, actions and appeals;
- notifications and delivery metadata;
- security, access and audit events;
- support cases and operational logs;
- analytics, telemetry and crash reports;
- provider-side copies and subprocessors;
- database backups, object-storage backups and disaster-recovery copies.

Each schedule row must state:
- data category and field/table/object references;
- exact purpose and lawful/product basis reviewed for each country;
- collection trigger and retention start trigger;
- approved retention period or event-based deletion trigger;
- whether the record can be minimized, anonymized or pseudonymized;
- deletion method and processor/provider action;
- backup expiry and restore suppression behavior;
- legal-hold eligibility, authority, scope and review/release process;
- authorized access roles and audit requirement;
- country, data residency and cross-border transfer constraints;
- accountable owner and approval evidence/version.

If any required item is unknown, mark the category blocked from collection or feature activation. Do not substitute an arbitrary global duration.

## 4. Member rights request lifecycle (conceptual only)

A future workflow may need to represent:
- received;
- identity_check_pending;
- scope_assessment;
- awaiting_clarification;
- in_progress;
- partially_completed;
- completed;
- denied_or_limited_with_reason;
- closed;
- reopened.

These labels are conceptual only, not approved enum values or database schema.

The workflow must:
- authenticate the requester and verify account control without collecting excess identity data;
- identify the country and applicable legal/policy rules;
- define the scope (access, correction, export, deletion, restriction or objection where applicable);
- preserve a request receipt and auditable event history;
- distinguish data that can be fulfilled from data subject to a valid exception or legal hold;
- provide a safe, understandable outcome and next steps;
- avoid disclosing another person's personal data embedded in messages, reports or shared content;
- support partial fulfillment where law/policy requires or permits it;
- record the policy version and reviewer/automation authority for each decision.

Do not invent legal deadlines, response windows or appeal rights. These must be approved per country.

## 5. Access and export

An access/export process must:
- include only data associated with the authenticated requester and permitted to be disclosed;
- exclude credentials, password hashes, access tokens, service secrets, internal risk heuristics, private third-party data and privileged reviewer notes;
- separate raw identity evidence from ordinary account exports; do not export such evidence unless a specific legal/privacy review authorizes it;
- explain data categories and, where approved, purposes, recipients/processors and retention information;
- protect the export as sensitive data, use short-lived authenticated delivery, prevent public links and avoid email attachments by default;
- log request lifecycle and export creation/access without logging the export contents;
- expire the export artifact under a documented schedule and delete temporary copies;
- ensure export generation does not expose hidden account existence or other members' data.

Export must be generated server-side from allowlisted domain projections, never by dumping database rows or object storage buckets.

## 6. Correction and account data integrity

A correction workflow must:
- allow the member to propose correction of data they own, subject to validation and verification where needed;
- preserve the distinction between member-provided claims and independently verified facts;
- prevent the member from editing trusted verification outcomes, moderation decisions, audit events, membership-code history or server timestamps;
- update downstream projections, search indexes and caches where appropriate;
- trigger re-review where a changed field affects identity, age, safety, country eligibility or public representation;
- record the old/new values only where justified and protected; avoid duplicating sensitive values in logs;
- provide a safe result and explain any fields that cannot be changed directly.

Correction must not silently change account ownership, Auth UUID, permanent membership-code assignment or platform-owner privileges.

## 7. Deletion and de-identification workflow

Account/profile deletion must be a controlled server-side workflow, not a client-side cascade or direct table delete.

Before deletion:
- authenticate and confirm the requester controls the account;
- explain the scope and consequences, including content that may be removed, de-identified or retained under an approved exception;
- check active safety/legal holds and country-specific requirements;
- determine effects on requests, conversations, messages, reports, grants, photos and audit events using approved domain policies;
- revoke sessions and future access as required by the approved security design;
- prevent new publication, discovery, requests, messages and media access once deletion is pending.

Deletion processing must:
- remove or de-identify profile fields and preferences according to the approved schedule;
- revoke photo grants and delete media objects, derivatives and thumbnails when eligible;
- remove the account from discovery, caches and search indexes;
- delete or minimize provider-side data under applicable contracts and legal rules;
- preserve only the minimum lawful safety/audit records under a separate restricted domain;
- reserve the permanent membership code without retaining a personal link to the deleted account, consistent with the existing membership-code rule;
- record completion state and outstanding processor/backup tasks without retaining deleted content in the status record.

Do not define cascade behavior until each domain contract specifies whether records are deleted, anonymized, retained under hold or detached from the account.

## 8. Legal holds and restricted retention

A legal hold may be applied only when:
- an authorized legal/privacy owner records the basis and jurisdiction;
- the scope identifies exact categories/resources and affected period;
- the hold has an accountable owner, review date and release condition;
- access is restricted and every read/export is audited;
- the hold is not broader or longer than necessary;
- the hold is reviewed and released when the basis ends.

A legal hold must not automatically freeze an entire account or unrelated data. A hold does not authorize ordinary product access, discovery, moderator browsing or reuse for analytics/AI.

If a deletion request intersects a hold, the platform must separate held records from ordinary data, complete eligible deletion elsewhere where lawful, and explain the limitation without exposing confidential legal strategy.

## 9. Backups, restores and derived copies

Every database/object backup system and disaster-recovery process must define:
- backup creation scope and encryption/access controls;
- retention and expiry approved for the relevant jurisdiction;
- restore authorization, audit and environment isolation;
- how deletion/revocation/hold events are replayed after restore;
- how deleted data is prevented from re-entering active production;
- treatment of search indexes, CDN/object caches, thumbnails, analytics, exports and temporary files;
- provider/subprocessor deletion confirmation and failure handling.

A restore must not make a deleted account discoverable, reactivate a revoked photo grant, restore a deleted photo to member access, reinstate a closed account or reverse a block/restriction without an explicit authorized reconciliation process.

## 10. Processor and cross-border governance

Before sending personal data to a provider, document:
- purpose and minimum fields sent;
- provider role and subprocessor chain;
- security and confidentiality commitments;
- processing/storage locations;
- cross-border transfer assessment and country approval;
- retention, deletion and backup behavior;
- incident notification and audit evidence;
- support access model and contractual exit/deletion process.

Do not send identity evidence, private photos, messages, report narratives or partner preferences to AI/analytics providers by default. Any exception requires separate purpose, security, privacy/legal and country review.

## 11. Security, authorization and audit

- Rights requests and deletion actions require authenticated, server-derived account identity.
- Sensitive requests require step-up authentication where the approved threat model demands it.
- Apply idempotency and race protection to repeated submissions and concurrent changes.
- Prevent IDOR, cross-account exports, replay, privilege escalation and unauthorized legal-hold changes.
- Audit request creation, identity checks, scope decisions, exports, correction, deletion transitions, hold changes and privileged reads.
- Audit records must not contain passwords, tokens, raw documents, private message contents, full export payloads or unnecessary sensitive values.
- Separate operational status from content; support staff should see only safe status and approved next steps.
- Restrict access to legal-hold metadata and sensitive deletion exceptions.
- Test deletion and restore behavior in isolated environments using synthetic data.

## 12. Required test matrix

Before implementation approval, test:
- owner access/export succeeds while cross-account access/export fails;
- membership code cannot authenticate or authorize a rights request;
- export excludes credentials, secrets, internal risk data, private third-party content and unauthorized evidence;
- correction cannot modify trusted verification, moderation, owner registry or audit fields;
- deletion pending blocks discovery, requests, messaging and media access;
- deletion propagates to profile, preferences, photos, derivatives, grants, search/cache and approved processors;
- legal hold preserves only scoped records and does not restore unrelated data;
- partial deletion and member-safe explanation where exceptions apply;
- backup restore followed by deletion-event replay prevents resurrection;
- retries, duplicate requests, concurrent export/deletion and account state races;
- provider deletion failure is tracked without falsely claiming completion;
- country policy missing/expired blocks collection or fulfillment where required;
- audit logs exclude secrets and sensitive content;
- web and Android display consistent status and use the same server decisions.

## 13. Decisions required before implementation

The following remain explicit blockers:
1. Launch-country legal/privacy review and the rights applicable to each category.
2. Retention period or event-based trigger for every category, processor and backup.
3. Legal-hold authority, scope, review cadence and release procedure.
4. Deletion effects on requests, conversations, messages, reports, appeals and audit events.
5. Whether and how third-party personal data in shared conversations is minimized or retained.
6. Export scope, format, delivery security and artifact expiry.
7. Identity/step-up method for rights requests and protection against account takeover.
8. Provider/subprocessor deletion commitments and failure escalation.
9. Backup/object-storage restore and deletion replay architecture.
10. Data residency and cross-border transfer approvals.
11. Country-specific notices, response timelines, exceptions and appeal routes.
12. Operational owner, staffing and evidence needed to close a request.

No retention period, deadline, backup lifetime or legal exception is assumed by this contract.

## 14. Implementation boundary and completion rule

The repository contains general data-governance principles and domain-specific deletion notes, but there is no unified rights-request, export, correction, account-deletion orchestration, legal-hold or deletion-replay API in the current implementation.

Until the decisions above are approved and reconciled:
- do not add rights-request/deletion migrations or endpoints;
- do not create retention jobs with guessed periods;
- do not promise full deletion while backups/providers are unresolved;
- do not expose raw database exports or storage buckets;
- do not collect additional data to support a hypothetical future request;
- do not close country readiness based on this document.

This contract is complete only when the country-specific retention schedule and legal decisions are approved, field dictionary and all domain contracts agree, provider/backup deletion is tested, API/ERD match the approved model, and positive/negative cross-account and restore tests pass.


## 15. Notification, audit and consent retention dependency

Notification history, device/browser endpoints, delivery metadata, audit events, consent evidence and notice versions are personal/security data. Their export, deletion, retention, legal-hold and backup behavior must be defined under the same country/category schedule. Apply `NOTIFICATION_DELIVERY_AND_PREFERENCES_CONTRACT.md` and `../04-security/AUDIT_AND_CONSENT_LEDGER_CONTRACT.md`; do not assume audit or consent records are retained indefinitely or deleted automatically.


## 13. Account and profile deletion lifecycle dependency

Use `ACCOUNT_AND_PROFILE_LIFECYCLE_CONTRACT.md` to distinguish account closure, profile `deletion_pending`, profile `deleted`, retained membership-code tombstones and legally retained records. A member-facing closed account does not prove that every processor, cache, backup or legal-hold copy has expired. Do not claim deletion completion without the evidence and restore-replay controls required by this contract.



## 16. Selected message/conversation deletion trigger — D-020 (2026-12-06)

For message and conversation history only, the selected product trigger is an authenticated deletion request submitted by either participant for that conversation. On server acceptance, hide the conversation from both participants immediately; remove message content, conversation history and attached media/derivatives from active systems within 24 hours of that acceptance.

This 24-hour target does not include audit logs, report records, safety-case evidence, consent proof, legal records or backup media. Those categories must follow their own approved purpose, country-specific retention schedule and legal-hold rules under D-039. A safety/legal hold may preserve only the specifically identified minimum evidence, with documented authority, scope, review and expiry; it must not become a blanket conversation archive. A deletion request must not silently erase evidence already attached to a valid safety case.

The target is not an end-to-end deletion guarantee until provider copies, object derivatives, caches, backups and restore/replay are implemented and tested. No migration, deletion worker, endpoint or UI is authorized by this policy section.

## 17. Selected retention governance for D-039 (2026-12-06)

Do not assign one global retention duration to audit or evidence. Classify each record by purpose and sensitivity; collect the minimum; define a country/category-specific retention schedule and named operational owner before collection; delete or de-identify when the purpose expires; and permit legal hold only for specifically identified records with documented authority, scope, reviewer and release condition. Audit events must never contain message bodies, raw identity documents, media bytes, tokens or report narratives. Backups require a separately evidenced expiry and restore/replay process. Until schedules and evidence are approved, keep the affected collection/feature disabled rather than retaining indefinitely by default.
