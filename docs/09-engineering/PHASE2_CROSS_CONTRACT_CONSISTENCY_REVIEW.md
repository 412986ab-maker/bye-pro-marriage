# PHASE 2 — CROSS-CONTRACT CONSISTENCY REVIEW

Date: 2026-12-05  
Branch: `implementation/phase-2-field-governance`  
Status: source/documentation review only; no product, legal, privacy or security decision is approved.

## 1. Review scope

Read-only comparison of the current field dictionary, profile visibility/lifecycle matrix, marriage request/conversation contract, safety/block/moderation contract, privacy/media grants contract, data-rights/retention contract, account/profile lifecycle contract, audit/consent contract and decision log.

No member rows, credentials, private profile values or hosted configuration were accessed. No schema, API, UI, provider, storage policy or runtime behavior was changed.

## 2. Findings

### F-001 — D-067 was classified in two decision clusters

**Finding:** The decision closure matrix listed D-067 under both “Photo and private-field sharing” and “Geography and schema migration”. The decision log defines D-067 solely as the controlled city catalogue / `city_name` to `city_id` migration decision. Photo grant scope and delivery are D-021 and D-034.

**Risk:** Reviewers could interpret the geography decision as a photo-sharing approval dependency, obscuring the actual owner/evidence path and creating an inaccurate decision grouping.

**Resolution:** Keep D-067 only in the geography/schema migration cluster; keep D-021 and D-034 in the photo/private-field cluster. This is classification cleanup only and does not close any decision.

### F-002 — D-019 is the shared cross-domain implementation blocker

**Finding:** D-019's product behavior is selected consistently: bilateral suppression; terminal `blocked` state for pending requests; existing conversation/message reads and sends denied while blocked; media reads denied; and no restoration of old conversation or media grants after unblock. The repository currently implements private block storage and own-block management, but discovery, request, conversation, message, media and notification/deep-link paths do not yet consume the bilateral predicate or terminalize pending requests.

**Risk:** Implementing one domain in isolation could violate the selected behavior (for example, a block may deny message sends while a notification, stale cursor, cached profile or signed media URL still exposes a resource).

**Required closure evidence:** Wire the approved D-019 matrix into every future/current member-facing path and prove request terminalization, conversation/message denial, media revocation at read time, notification/deep-link re-authorization, cursor/cache invalidation, unblock non-restoration, and signed-URL residual behavior. Retention/legal-hold handling remains separate under D-020/D-039. The product behavior itself is no longer an open question.

### F-003 — Retention is consistently cross-cutting but has no approved schedule

**Finding:** D-020/D-039 remain open across messages, attachments, reports/evidence, media, notifications, consent, audit, processors and backups. The field dictionary and data-rights contract both require category-specific retention/deletion behavior before collection.

**Risk:** A domain-specific retention value could conflict with backup restore, third-party content, legal hold, export or provider deletion.

**Required closure evidence:** A country/category schedule with collection and retention triggers, approved period/event trigger, deletion/de-identification, legal hold, processor deletion, backup expiry/replay, export and named operational owner. No durations are proposed.

### F-004 — Physical profile visibility is not field-level visibility

**Finding:** The current physical schema has one `user_profiles.visibility` value. The field dictionary explicitly says this must not act as a global switch for all fields; the target model requires field-level allowlisting and audience validation.

**Risk:** Treating the existing column as sufficient for all proposed profile attributes could expose sensitive fields through discovery or profile DTOs.

**Required closure evidence:** Approved field-by-field audience catalogue, DTO allowlists, owner controls, server-side policy checks and negative cross-account tests before schema/API design. No migration is authorized.

### F-005 — Conceptual lifecycle states must not be mistaken for deployed states

**Finding:** The lifecycle contract distinguishes conceptual states and transitions from the current physical enums. Existing account/profile tables do not yet implement the full conceptual lifecycle, review snapshot, publication, closure or deletion workflows.

**Risk:** Client or API work could send states that the physical schema does not support, or assume that a profile state alone authorizes access.

**Required closure evidence:** Close D-061/D-062/D-064 together with explicit state mapping, actor authority, restricted capability matrix, D-062 immutable snapshot persistence and re-review rules, deletion sequence, API compatibility and rollback/concurrency tests. D-062's product visibility rule is already selected: last approved publication remains visible while pending edits stay private.

## 3. Consistency conclusions

- Request acceptance creates a conversation server-side; it does not grant photo access.
- Photo access requires a separate explicit grant and authorization re-check; signed URL residual lifetime must be accounted for.
- Reports are not proof and do not automatically impose sanctions; moderator access remains case-scoped and exceptional for message content.
- AI/risk signals do not independently impose consequential sanctions or grant private-content access.
- Audit/consent records do not replace authorization and are themselves subject to retention/deletion rules.
- Missing country policy, retention, provider or operational evidence remains fail-closed.

## 4. Decision and implementation boundary

This review closes no decision ID. It does not approve a launch country, retention period, provider, moderator access, field audience, request policy, photo grant policy, schema migration or feature.

Continue only with documentation/source review and non-sensitive engineering verification until the relevant owners approve the required evidence. Do not add Phase 2 tables, endpoints, UI, telemetry, SDKs, data collection or hosted changes on the basis of this review.

## 5. References

- `docs/01-foundation/DECISION_LOG.md`
- `docs/09-engineering/PHASE2_DECISION_CLOSURE_MATRIX.md`
- `docs/03-data/PHASE2_FIELD_DICTIONARY.md`
- `docs/03-data/PROFILE_VISIBILITY_AND_LIFECYCLE_MATRIX.md`
- `docs/03-data/MARRIAGE_REQUEST_AND_CONVERSATION_CONTRACT.md`
- `docs/03-data/SAFETY_REPORTS_BLOCKS_AND_MODERATION_CONTRACT.md`
- `docs/03-data/PRIVACY_AND_MEDIA_ACCESS_GRANTS_CONTRACT.md`
- `docs/03-data/DATA_RIGHTS_RETENTION_AND_DELETION_CONTRACT.md`
- `docs/03-data/ACCOUNT_AND_PROFILE_LIFECYCLE_CONTRACT.md`
- `docs/04-security/AUDIT_AND_CONSENT_LEDGER_CONTRACT.md`



## 6. Follow-up verification — 2026-12-06

A read-only follow-up compared the current `docs/01-foundation/DECISION_LOG.md` against the current `docs/09-engineering/PHASE2_DECISION_CLOSURE_MATRIX.md`.

Verified result:
- The readiness inventory contains 17 decision IDs with remaining evidence gates: D-018, D-019, D-020, D-021, D-022, D-025, D-029, D-034, D-039, D-045, D-051, D-056, D-061, D-062, D-064, D-067 and D-069. D-062's published-version choice is resolved; its snapshot/re-review/appeal implementation evidence remains open.
- The closure matrix contains the same 17 open IDs across its blocking clusters.
- No open decision ID is missing from the matrix, and no additional ID appears in the matrix's blocking clusters.
- The earlier F-001 classification correction is present: D-067 appears only in the geography/schema migration cluster; the photo/private-field cluster contains D-021 and D-034.
- CI run 203 validated the matrix and repository checks successfully; its evidence is recorded in `docs/09-engineering/CI_RUN_203_EVIDENCE.md`.

This is an inventory and classification verification only. It closes no decision, grants no approval, and authorizes no migration, API, UI, data collection or feature activation. The remaining 17 decisions still require their designated product, legal/privacy, security and operational evidence and approvals as applicable.


## 7. Product clarification — open Arab registration and nationality — 2026-12-06

The product owner clarified that Mithaq is a pan-Arab service, not a country-specific pilot: users from all Arab countries can register from the beginning. The user selects their nationality during registration; residence is a distinct field and is collected only if the product needs it. There is no single launch country and no blanket country-based signup gate.

D-070 is therefore resolved in `docs/01-foundation/DECISION_LOG.md` and removed from the blocking decision clusters. D-016 was clarified to keep local legal/privacy/age/identity requirements scoped to the specific feature or data flow where they apply, rather than treating them as an automatic global registration lock. This records product scope only; it does not invent country laws, provider choices, age thresholds or retention periods, and it does not authorize migrations, endpoints, UI or collection of new data.


## 8. Owner approval reconciliation — 2026-12-06

The subsequent product-owner approval and the later selected-policy sections of the owning contracts supersede the earlier "unresolved" wording for D-018 and D-019:

- D-018 now defines no numeric request quota, at most one pending request per pair in either direction, 30-day expiry, a centrally configured cooldown after decline/expiry with no fixed numeric default, and no pair cooldown after withdrawal. Missing cooldown configuration fails closed; adaptive abuse controls remain separate.
- D-019 now defines bilateral immediate suppression, terminal `blocked` transition for pending requests, denial of existing conversation reads/sends and media reads while blocked, and no automatic restoration of old conversations or media grants after unblock.
- These decisions close product-policy ambiguity only. The field dictionary still does not approve request, conversation, message, event or audit columns. Retention/deletion/legal-hold schedules, country feature gates, transactional concurrency, provider behavior and operational readiness remain implementation gates.
- The block table/private RPC branch implementation is separately documented and verified, but discovery, request, conversation, messaging and media endpoints do not yet consume the bilateral block predicate. No cross-domain feature is considered activated until each route has its own authorization and negative tests.


## 9. D-062 approved policy binding — 2026-12-06

The last approved published snapshot remains visible during review of a replacement edit; the pending edit is private. The owner can hide the publication, and an authorized safety/legal decision can suppress it. This closes the D-062 product visibility question. It does not authorize the snapshot/version fields, reviewer queue, publication endpoint, discovery surface or profile-version telemetry. Those require individual field records, retention/deletion approval, country readiness, API/ERD reconciliation, concurrency and rollback evidence.


## 10. D-019 block implementation binding — 2026-12-06

The selected D-019 behavior is no longer an open product decision. The current implementation includes a private active-edge table, narrow authenticated own-block RPCs and an owner-only management surface. The bilateral block predicate is available in the private schema but is not yet consumed by all dependent member routes. The next implementation gate is transactional integration and negative tests across discovery, request create/transition, conversation read/send, message/attachment reads, media grants, notification/deep-link resolution and cursor/session/cache invalidation. No block action deletes content or evidence; D-020/D-039 govern deletion and retention separately.
