# SAFETY, REPORTS, BLOCKS & MODERATION CONTRACT

Version: 0.1-draft  
Date: 2026-12-05  
Status: normative product/security design contract; no migration, endpoint, UI, evidence collection or feature enablement  
Applies to: shared backend, Next.js web, Flutter Android and authorized human-review operations

## 1. Purpose and authority

Define a consistent safety workflow for member reports, bilateral interaction blocking, case review, protective restrictions, appeals and account/profile enforcement.

This contract is subordinate to:
- `COUNTRY_LAUNCH_READINESS_GATE.md`
- `SECURITY_ARCHITECTURE.md`
- `PHASE2_FIELD_DICTIONARY.md`
- `PROFILE_VISIBILITY_AND_LIFECYCLE_MATRIX.md`
- `PROFILE_PUBLICATION_AND_DISCOVERY_CONTRACT.md`
- `IDENTITY_AND_AGE_VERIFICATION_CONTRACT.md`
- `MARRIAGE_REQUEST_AND_CONVERSATION_CONTRACT.md`
- `PHASE2_SCHEMA_FREEZE.md`
- `SHARED_BACKEND_API_CONTRACT.md`
- `DECISION_LOG.md`

This is a design-only contract. It does not establish legal reporting duties, emergency response coverage, moderator staffing, evidence retention periods or a launch-country approval.

## 2. Core safety principles

1. Member safety, confidentiality, data minimization, due process and consistent enforcement are mandatory.
2. A report is a request for review, not proof of misconduct and not an automatic finding.
3. A block is an immediate member-controlled boundary for future discovery and interactions; it is not a substitute for reporting or an adjudication.
4. Client-side hiding is never authorization. The shared backend and database enforce every block, report-access and restriction rule.
5. The reporter's identity, private notes and report contents are never disclosed to the reported member through ordinary product flows.
6. No member may search, enumerate or browse reports or moderation cases that do not belong to them.
7. No AI-only signal or automated classifier may independently impose a consequential suspension, identity rejection or other severe penalty. AI may prioritize/triage only under a documented human-governed process.
8. Moderators receive least-privilege, case-scoped access. A role label or platform-owner status does not grant unrestricted access to private profiles, identity evidence, photos or conversations.
9. All sensitive reads, evidence access, case assignments, decisions, appeals and enforcement transitions are attributable and audited.
10. Unknown policy, unavailable safety dependencies or ambiguous authority must fail closed for the sensitive operation, without exposing private case details.
11. Web and Android use the same server decisions, DTO allowlists and state transitions.
12. No retention period, rate threshold, review SLA or legal deadline is invented in this contract.

## 3. Safety events and report scope

A report may concern, where the feature is enabled and local policy permits:
- suspected impersonation or identity misrepresentation;
- suspected underage use or age/identity inconsistency;
- harassment, threats, coercion, stalking or unwanted contact;
- fraud, financial solicitation, blackmail or extortion;
- sexual exploitation, trafficking indicators or other severe exploitation concerns;
- abusive, hateful or prohibited profile content;
- privacy violations, non-consensual image sharing or misuse of private photos;
- spam, scraping, automated account abuse or platform manipulation;
- a safety concern arising from a marriage request or an authorized conversation;
- another narrowly defined policy category approved for the relevant country.

The category catalogue must be controlled, localized and versioned. Do not invite a reporter to submit unnecessary sensitive details or illegal material. The UI must explain what information is useful, what not to upload, and the confidentiality limits that apply under local law.

A report must identify a target through a server-resolved resource the reporter is currently authorized to reference. Membership codes are not credentials and must not be used as a way to bypass privacy or reveal hidden account existence.

## 4. Report creation and member-facing behavior

A future report creation flow must:
- require an authenticated, eligible reporter unless a separately approved public-report channel is justified;
- derive reporter identity from the verified JWT, never from request JSON;
- bind the report to a server-resolved target/resource and the relevant feature context;
- accept only an allowlisted category and bounded optional narrative;
- validate text and attachment metadata, and apply anti-spam/rate controls without blocking legitimate urgent safety reports;
- avoid asking for full identity documents, passwords, payment details or unrelated third-party personal data;
- return a neutral receipt/reference visible only to the reporter, not a public case identifier;
- prevent duplicate submission abuse without revealing whether another person has reported the same target;
- avoid confirming hidden-account existence through error differences.

The reporter may see only their own submission receipt and a safe status such as received, under_review or closed, if product and legal review approve that disclosure. Do not reveal internal evidence, moderator notes, other reporters, investigative steps or another member's enforcement details.

The reported member must not be told who reported them. If notice is appropriate, it may describe the policy category or required corrective action without revealing reporter identity or sensitive evidence. Whether notice is delayed, generalized or withheld must follow country-specific legal and safety review.

## 5. Report case lifecycle (conceptual only)

The following are conceptual workflow stages, not approved database enums:
- received;
- triage_pending;
- assigned;
- under_review;
- awaiting_member_information;
- action_proposed;
- action_applied;
- no_violation_found;
- duplicate_or_merged;
- closed;
- appealed;
- reopened_for_new_evidence.

The final lifecycle must support:
- immutable event history rather than destructive overwrites;
- assignment to an authorized reviewer/team;
- separation of report intake, evidence review and enforcement approval where risk warrants;
- documented reason categories and policy version;
- safe handling of duplicates and related cases without exposing other reporters;
- closure with a member-safe outcome;
- reopening only through an authorized, reasoned workflow;
- appeal/correction where the decision is appealable.

A report itself does not automatically suspend, hide or reject a profile. Temporary protective restrictions may be used only under a separately approved risk policy with defined authority, scope, notice, expiry/review and appeal. Imminent-risk escalation must follow a country-specific, staffed operating procedure; the product must not promise emergency response it cannot provide.

## 6. Blocking contract

A member may block another member through a server-authorized action. The backend must:
- derive the blocker from the authenticated JWT;
- resolve the target without exposing hidden-account existence;
- reject self-block and invalid targets safely;
- apply the block immediately to future access checks, not merely hide a UI card;
- suppress discovery/profile access between the pair in both directions;
- deny new marriage requests and other new interactions between the pair;
- prevent new photo grants and revoke/deny access to any grant where revocation is supported by the approved media policy;
- enforce the block on profile details, discovery pagination, request creation, conversation/message operations and photo-access operations;
- make repeated block/unblock operations idempotent and race-safe;
- avoid notifying the blocked member in a way that reveals the blocker's identity or creates a safety risk.

Unblocking is an explicit action by the blocker. It must not silently restore previous photo grants, reopen terminal requests or automatically re-establish consent.

**Selected D-019 interaction-history behavior:** a pending request between the pair transitions to terminal `blocked` through a trusted workflow; it is not marked declined and cannot resume. An accepted conversation becomes inaccessible to both members while the block is active; unblocking does not restore it, prior photo grants or queued actions, and a new request plus fresh mutual acceptance is required for a new conversation. A block does not itself delete messages or evidence. These behaviors are policy-approved; the remaining work is transactional persistence and enforcement in every request/conversation/message/media/notification read path. Retention and case-evidence handling remain governed by D-020/D-039 and country-specific gates.

## 7. Protective restrictions and enforcement ladder

Enforcement must be proportionate, policy-grounded and attributable. Candidate actions may include:
- no action / close with no violation found;
- request clarification or corrective changes;
- remove or restrict a specific item;
- limit a specific capability;
- temporary feature restriction;
- profile hidden pending review;
- temporary account restriction;
- account suspension;
- account termination where policy and legal review authorize it.

These are design categories, not an approved severity ladder or enum. Before implementation, define:
- which policy violation maps to each action;
- evidence standard and reviewer authority;
- whether a second reviewer is required;
- scope and duration, including how expiry/review is handled;
- member notice and safe reason category;
- appeal eligibility and correction process;
- effect on requests, conversations, messages, photos, exports and deletion;
- urgent protective action and post-action review;
- country-specific legal constraints.

A restriction must be scoped to the least capability necessary to manage the risk. Do not impose a platform-wide permanent penalty where a narrower action is sufficient. A temporary restriction cannot become indefinite through a missing review job; every time-bound action requires a defined owner and expiry/reassessment behavior before it is implemented.

## 8. Evidence handling and privacy

- Collect the minimum evidence needed to assess the reported policy issue.
- Separate report metadata from sensitive evidence objects. Evidence must not be stored in general profile, chat or analytics tables by default.
- Use private storage, encryption, malware/content scanning, access controls and short-lived access where evidence storage is approved.
- Do not accept arbitrary executable files or unrestricted public URLs as evidence.
- Avoid copying entire conversations or identity documents when a narrower message/resource reference is sufficient.
- Never expose evidence to the reported member or unrelated members by default.
- Report attachments and notes must not be sent to external AI services by default. Any future AI-assisted processing requires a separate privacy/security/provider review, purpose limitation and explicit field-level controls.
- Redact credentials, access tokens, payment information and unnecessary third-party data from evidence and reviewer notes.
- Define retention, deletion, legal hold, backup expiry and provider deletion by country and evidence class before collecting any report evidence.
- Preserve only records required for a documented safety, legal or appeal purpose; do not retain indefinitely by default.
- A deletion request does not authorize destruction of a record under a valid documented legal hold; the hold itself must be scoped, reviewed and auditable.

## 9. Moderator and owner access control

Moderator access must be:
- authenticated with strong account security and MFA/step-up for sensitive actions;
- granted through an explicit role/capability matrix, not broad implicit admin access;
- limited to assigned cases and the minimum evidence required;
- time-bounded where access is exceptional;
- logged on every case read, evidence view/download, assignment, export and decision;
- revocable and periodically reviewed;
- separated from ordinary member and owner-facing APIs.

The platform owner does not receive routine access to private conversations, identity documents, private photos or all reports merely by being the owner. Exceptional access requires a documented operational/legal purpose, case reference, explicit authorization, least privilege and immutable audit. Break-glass access must alert the appropriate security owner and be reviewed after use.

Support agents may receive safe status and workflow metadata but not raw evidence unless separately assigned and authorized. Moderator notes, reporter identity, internal risk signals and investigative evidence are never returned through member APIs.

## 10. Appeals, corrections and fairness

- Consequential enforcement decisions must have a documented basis and policy version.
- Members must receive a comprehensible safe notice when notice is permitted and does not increase risk or violate law.
- Provide a correction/appeal path for eligible decisions; do not require a member to disclose unnecessary sensitive data to appeal.
- The original decision-maker should not be the sole reviewer of an appeal where staffing and risk require separation.
- Appeal evidence and reviewer notes remain case-scoped.
- Reversal must update the authoritative restriction state and all dependent feature gates; client refresh alone is insufficient.
- A reversed action must not erase the audit trail or silently reinstate revoked consent/photo grants.
- Do not reveal the reporter's identity or another member's report history during an appeal.
- Appeal windows, service levels, legal rights and required notices are country-specific open decisions, not invented defaults.

## 11. Relationship to verification, publication and conversations

- Suspected underage use or identity fraud must route to the verification contract and the approved country-specific safeguarding workflow. Moderators must not invent age thresholds or independently inspect identity documents without authorization.
- Profile publication/discovery must consume the current server-side restriction decision. A profile under an authorized publication hold is not discoverable.
- Marriage-request and conversation operations must re-check block, account restriction, country gate and current relationship state at operation time.
- A report must not automatically grant a moderator access to private messages. Message access, where legally and operationally justified, requires a separate case-scoped policy and audited authorization.
- A block or report must not be used as a shortcut to create, accept, decline or alter a marriage request or conversation.
- AI fraud/safety scores may prioritize review but cannot override explicit consent, eligibility gates or a human decision.

## 12. Security and abuse-resistance requirements

Tests and implementation must cover:
- horizontal isolation: one member cannot read another member's reports, blocks, case notes or evidence;
- reporter identity and evidence confidentiality from the reported member;
- non-enumeration for hidden, blocked, suspended and nonexistent targets;
- JWT-derived reporter/blocker identity and rejection of forged actor/target ownership;
- block enforcement across discovery, detail, requests, conversations, messages and photo grants;
- block/unblock idempotency, concurrent operations and stale cursor/access-token scenarios;
- duplicate report handling, rate abuse, spam and malicious narrative/attachment inputs;
- unauthorized moderator, cross-case access, expired assignment and break-glass misuse;
- evidence object IDOR, public URL leakage, malware and content-type spoofing;
- AI triage failure, false positives and proof that automated scores cannot independently impose severe penalties;
- restriction expiry, reassessment, appeal reversal and propagation to all feature gates;
- deletion, legal hold, backup restoration and evidence retention behavior;
- audit integrity and proof that sensitive reads/exports are recorded;
- web/Android DTO parity and safe generic error behavior.

## 13. Decisions required before schema/API/UI work

The following remain blockers:
1. Country-specific report categories, prohibited conduct definitions, notice rules and mandatory escalation duties.
2. Moderator staffing, operating hours, language coverage, training, escalation and independent review capacity.
3. Report evidence types, attachment limits, scanning provider, storage location and access model.
4. Retention/deletion/legal-hold periods for report metadata, evidence, moderator notes and audit events by country.
5. D-019 block effects are selected in the linked marriage-request contract; the remaining work is implementing and testing the block state and enforcing it across each member-facing domain.
6. Restriction/severity matrix, authority, durations, review/expiry behavior and second-review requirements.
7. Reporter receipt/status and reported-member notice policy.
8. Appeals eligibility, reviewer separation, correction route and country-specific timelines.
9. Emergency/imminent-risk escalation process and what the platform can truthfully promise.
10. Whether any AI-assisted triage is permitted, which data may be processed, vendor/transfer controls and human oversight.
11. Owner break-glass authority, alerting, audit review and separation of duties.
12. Evidence deletion, backup expiry, provider deletion and legal-hold release process.

No numeric rate threshold, review SLA, retention period, appeal deadline, staffing commitment or legal duty is assumed here.

## 14. Implementation boundary and completion rule

Repository inspection for this branch confirms authenticated account/private-profile operations and a member-owned block service (`GET/POST/DELETE /me/blocks`) backed by private RPCs. Raw block-table UUID rows are not directly accessible to member clients. There is still no report intake, moderator case workflow, evidence service, appeal route or cross-domain discovery/request/conversation/media enforcement in the current API implementation/OpenAPI.

Until the remaining report/moderation decisions and operational evidence above are satisfied:
- do not add report/case/evidence/moderation tables or migrations;
- do not add report, appeal or moderator endpoints;
- do not collect report evidence or enable member-facing report/moderation workflows;
- D-019 owner-only block storage and self-management are present on the Phase 2 branch. Do not claim full bilateral enforcement until discovery, profile detail, requests, conversations, messages, photo reads, notification/deep-link resolution and stale-session paths all consume both block directions;
- do not grant owner/moderator access to private content;
- do not enable AI processing of reports or identity evidence;
- do not claim operational moderation coverage or emergency response.

This contract is complete only when country policy and staffing are evidenced, decisions are closed, proposed fields are approved in the field dictionary, lifecycle/visibility and retention rules are reconciled, ERD/OpenAPI match the approved design, server-side authorization exists, and positive/negative security tests pass from a clean environment.


## 15. Private media and case-scoped evidence linkage

Apply `PRIVACY_AND_MEDIA_ACCESS_GRANTS_CONTRACT.md` to profile photos and media delivery. A report or moderation assignment does not create general gallery access. If a specific photo is necessary evidence for an assigned case, the evidence-access policy must separately authorize that exact resource, purpose and reviewer, record the access and respect the evidence retention/deletion rules. Moderator, support and owner roles have no routine access to private member galleries.


## 16. Reports and evidence retention dependency

Report metadata, attachments, moderator notes, actions, appeals and audit events follow `DATA_RIGHTS_RETENTION_AND_DELETION_CONTRACT.md`. A valid scoped legal hold may preserve only the identified records; it does not authorize broad moderator access or indefinite retention of all account data. Country-specific retention and appeal timelines remain open until approved.


## 17. Notification and audit controls

Safety notifications must follow `NOTIFICATION_DELIVERY_AND_PREFERENCES_CONTRACT.md`: no reporter identity, evidence, private narratives or internal investigation details in push payloads. Moderator/case access, block/restriction changes and exceptional reads must be covered by `../04-security/AUDIT_AND_CONSENT_LEDGER_CONTRACT.md`, with case-scoped authority and no broad audit browsing.


## 18. Abuse and fraud policy dependency

Use `ABUSE_FRAUD_AND_PLATFORM_INTEGRITY_CONTRACT.md` for threat taxonomy, signal reliability, proportionate enforcement, human review, anti-report-abuse safeguards and appeals. A report count, allegation, shared IP/device or AI score is not proof and must not independently trigger a consequential penalty. This linkage does not create operational moderation or risk-scoring capability.


## 19. Lifecycle transition dependency

Account restrictions, account suspension and profile suspension are distinct lifecycle actions. Apply `ACCOUNT_AND_PROFILE_LIFECYCLE_CONTRACT.md` for transition authority, immutable review snapshots and re-evaluation triggers. The effect on existing requests, conversations and messages remains governed by D-019 and must not be inferred from a generic suspended status.



## 20. Selected report, moderator-access and fraud safeguards — D-022 / D-029 / D-051 (2026-12-06)

### Report categories and decisions (D-029)
The initial report taxonomy is: impersonation/identity misuse; suspected underage use; financial fraud/scam; harassment/threats; inappropriate or prohibited content/behavior; spam/automation/abuse; and urgent safety concern. A report is an allegation, not proof. AI may classify and prioritize only; a human reviewer decides consequential restrictions or sanctions. Reporter identity and evidence remain confidential and case-scoped. The affected member receives a safe explanation and an appeal route, except where a narrowly documented safety/legal restriction prevents disclosure.

No universal appeal deadline or emergency response SLA is invented. Before activation, document country-specific duties, staffed language coverage, escalation coverage, evidence schedule and appeal operations.

Urgent safety reports use a separately configured priority rate-control lane. They are not subject to the ordinary report bucket, but they are never exempt from anti-abuse controls. If the urgent lane is unavailable or exhausted, the submission must fail closed with a safe escalation path; the ordinary limiter must not be silently bypassed.

### Exceptional moderator access (D-022)
There is no routine browsing of private messages, photos or identity evidence. Exceptional access must be tied to an assigned case and exact resource, a specific purpose, minimum fields, step-up authentication and approval by two authorized people. Access expires at the end of a session and no later than 30 minutes after grant. Every view/export is audited and independently reviewable. Emergency access remains narrowly scoped and receives mandatory post-event review; it does not bypass retention or country rules.

### Fraud signals (D-051)
Do not deploy hidden device fingerprinting or continuous location tracking. Use only minimized event-linked security signals needed to detect abuse. Shared IP/device, VPN, travel, accessibility tooling, report count or an AI score is never sufficient alone for a consequential penalty. Risk indicators are advisory, must be tested for false positives/bias, and any consequential restriction requires human review and an appeal path.

These decisions do not authorize report intake, telemetry, evidence collection, moderator tools or scoring until country/legal, staffing, audit, retention and implementation gates pass.


## D-019 implementation status reconciliation — 2026-12-06

D-019 is resolved at product-policy level. Its active-block behavior is bilateral: discovery/new requests/new interactions are denied; pending requests become terminal `blocked`; accepted conversations are inaccessible while blocked; unblock never restores old conversations or photo grants. The branch implements private block storage, own-list/create/remove RPCs and account management for own outgoing blocks. It does not yet connect the bilateral predicate or terminal transition to discovery, request, conversation, message, media, notification or deep-link operations. These cross-domain paths remain unavailable until each has trusted persistence, current-state checks and negative integration tests. No report/evidence/moderation collection is authorized by D-019 alone.
