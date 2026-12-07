# PHASE 2 — IMPLEMENTATION READINESS GAP REGISTER

Version: 0.1-draft  
Date: 2026-12-07  
Status: evidence-based engineering assessment; not an implementation or release approval

## 1. Purpose

This register separates verified repository implementation from approved design and unresolved decisions. It is the hand-off gate between Phase 1 account/profile foundations and Phase 2 member-facing capabilities.

Evidence reviewed on this branch:
- `docs/02-architecture/OPENAPI.yaml`
- `supabase/functions/api-v1/index.ts`
- `supabase/functions/api-v1/integration_test.sh`
- `supabase/tests/identity_and_rls.test.sql`
- `docs/03-data/PHASE2_SCHEMA_FREEZE.md`
- `docs/03-data/PHASE2_FIELD_DICTIONARY.md`
- `docs/03-data/PROFILE_VISIBILITY_AND_LIFECYCLE_MATRIX.md`
- `docs/03-data/MARRIAGE_REQUEST_AND_CONVERSATION_CONTRACT.md`
- `docs/01-foundation/COUNTRY_LAUNCH_READINESS_GATE.md`

This is a repository/hosted-Preview evidence register, not a live penetration test, legal review, Production verification or release approval.

## 2. Verified implementation boundary

### Implemented in repository source

- Supabase Auth-backed account identity.
- Private account and membership-code reads.
- Owner-scoped private profile read/update through `GET/PUT /me/profile`.
- API derives account identity from the validated JWT subject.
- Profile mutation has an explicit field allowlist and rejects unknown fields.
- Existing RLS/integration tests cover account/profile isolation between two authenticated users.
- OpenAPI and `api-v1` also document/implement member-owned `GET /me/blocks`, `POST /me/blocks` and `DELETE /me/blocks/{target_membership_code}`. These routes use guarded private RPCs; member clients cannot read or mutate raw `member_blocks` rows or internal account UUIDs.

### Not implemented

- Public/member discovery and persisted profile publication/review remain unimplemented. The branch contains pure publication-policy guards only; there is no review snapshot persistence, review queue, discovery route or owner publish endpoint.
- Country/feature policy service consumed by API routes.
- Identity/age verification provider workflow.
- Marriage-request storage, endpoints, UI or notifications.
- Conversation storage, endpoints, UI or message delivery.
- Message attachments, media grants or moderator case-scoped message access.
- Report intake, case/evidence handling, moderator access, appeals and restriction-enforcement workflows. Member-owned block list/create/remove storage/API is implemented, but bilateral block enforcement is not yet connected to discovery, request, conversation, message, media, notification or deep-link paths.
- Owner control-plane runtime and MFA enforcement.

No Phase 2 request or message data is currently authorized to be collected.

## 3. Confirmed design-to-code gaps

| ID | Area | Repository evidence | Required closure before implementation |
|---|---|---|---|
| GAP-01 | API scope | OpenAPI and Edge Function expose account/profile plus member-owned block list/create/remove routes. No public discovery, request, conversation, messaging, report, media-grant or notification routes exist. | Approved versioned DTOs, field dictionary, country/retention gates and positive/negative route tests for each domain |
| GAP-02 | Discovery/publication | No discovery route, review persistence, immutable profile snapshots or owner publish endpoint. Pure profile publication policy exists, including distinct approve-unpublished and owner-publish actions with server publication-gate proof. | Approved physical fields/snapshot retention, review authority and appeals, country/eligibility service, discovery DTO allowlist, anti-enumeration and cross-account tests |
| GAP-03 | Country policy | Pure member-eligibility guard accepts a server-owned country/feature gate, but no authoritative country-policy service is consumed by `api-v1`. | Approved country source/evidence, feature matrix, server-owned gate integration and unavailable/expired-policy tests |
| GAP-04 | Geography | Current profile API persists free-form `city_name`; target design expects controlled catalogue IDs | Approved catalogue source and a loss-aware legacy mapping plan |
| GAP-05 | Verification | No provider workflow or verified age outcome | Country-specific provider coverage, minimum-data model, validity and appeal rules |
| GAP-06 | Requests | No request-domain table, route, transaction or UI. A pure policy helper and tests exist only. D-018 product rules are selected: no numeric cap; one pending request per pair; 30-day expiry; centrally configured positive cooldown after decline/expiry with no fixed numeric default; withdrawal has no pair cooldown. | Approved per-field dictionary and country/category retention; atomic pair uniqueness, trusted expiry worker, configured cooldown/abuse controls, idempotency and race tests, bilateral block integration |
| GAP-07 | Conversations | No conversation/message tables, route, transaction or UI. A pure conversation authorization helper exists only. D-019 selected behavior is documented but is not enforced by any conversation route yet. | Approved fields/retention, atomic recipient acceptance plus one conversation, immutable membership, block/account/country checks on every read/send, concurrency and replay tests |
| GAP-08 | Messaging | No message or attachment implementation | Retention, deletion, legal hold, attachment scanning, notification privacy and moderator escalation policy |
| GAP-09 | Safety | Private active-block table, guarded own-block RPCs and own-block UI are implemented on the branch. No report intake, case/evidence store, moderation/appeal service or restriction workflow exists; bilateral D-019 checks are not yet consumed by dependent routes. | Approved report/evidence fields and retention, staffed moderator/appeal process, restriction authority, bilateral enforcement across discovery/requests/conversations/messages/media/notifications, audited negative/race tests |
| GAP-10 | Operations | No evidence here of production readiness or independent security/legal approval | Country-specific approval records, incident/support operations and independent review |

## 4. Mandatory implementation sequence

1. Keep already selected product rules (D-018/D-019/D-020/D-021/D-022/D-025/D-029/D-034/D-039/D-045/D-051/D-056/D-061/D-062/D-064/D-067/D-070) separate from their remaining evidence and implementation gates; do not reopen a selected product choice because engineering work is incomplete.
2. Complete feature-specific country/legal readiness. Registration remains open across Arab countries; do not impose a single-country or blanket signup gate. Unassessed country/feature combinations must fail closed for the affected feature.
3. Approve the exact public profile field catalogue, real-name policy, age/identity provider coverage, controlled geography source and re-review field catalogue.
4. Complete the physical/conceptual ERD, per-field dictionary, data-category retention/deletion schedule, backup/replay and legal-hold evidence. D-069 still blocks new domain migrations until parity and rollback evidence are reviewed.
5. Approve the shared API/OpenAPI DTOs and server-owned policy interfaces for each domain.
6. Implement database invariants and RLS only after the owning fields and retention have approval.
7. Implement server mutations and authorization before exposing web/Android controls; connect the bilateral block predicate to every dependent path before enabling those features.
8. Add positive, negative, cross-account, enumeration, stale-cache, race, idempotency and fail-closed tests against a clean local database.
9. Integrate web and Android against the same versioned API and prove compatibility.
10. Complete independent security, privacy/legal, operational and country-feature launch reviews before enabling any live cohort.

## 5. Release-blocking acceptance evidence

A phase is not complete because a document or UI exists. Evidence must include:
- Final ERD and approved field-level dictionary.
- Country-specific approval record and feature matrix.
- OpenAPI matching the actual server implementation.
- RLS and API tests proving horizontal isolation and role/state enforcement.
- Fail-closed tests for unavailable policy services.
- Race/replay tests proving one terminal request transition and at most one conversation per accepted request.
- Retention/deletion/legal-hold and backup-restore tests.
- Web/Android contract compatibility tests.
- Independent review sign-off.

## 6. Build and deployment constraints

- Routine quality checks may analyze and test source, validate the web app and run clean local database tests.
- Routine CI must not package or upload an APK unless the user explicitly requests that task.
- This branch remains separate. Do not open a PR, merge to `main`, deploy production, connect a production domain or change protection settings without explicit approval.

## 7. Current conclusion

Phase 1 account/profile foundations are present. The Phase 2 branch now also contains a guarded self-owned block service and tested pure security policies for eligibility, bilateral block behavior, requests, conversations, media grants, moderation access, reports, notifications, deletion and profile publication. These helpers do not equal member-facing domain features: discovery, persisted review/publication, requests, conversations, messages, grants, report/case handling, verification providers, notification outbox and deletion orchestration remain unimplemented. New physical domain fields and data collection remain blocked by the field dictionary, country/category retention and D-069 evidence gates. The immediate technical priorities are to connect the block predicate to each actual route once those routes are authorized, then implement the approved domains in dependency order without weakening the gates.


## 8. Identity and age-verification contract review

The design contract `docs/03-data/IDENTITY_AND_AGE_VERIFICATION_CONTRACT.md` now specifies the country-aware verification boundary, but repository implementation remains unchanged.

Confirmed current gaps:
- No identity/age verification provider integration or callback.
- No verification case store or platform eligibility decision service.
- No country/feature policy service consumed by the API.
- No verification route or verification DTO in the current OpenAPI.
- No manual-review assignment, evidence access or appeal workflow.

These are design-only requirements. No provider, legal threshold, evidence type, retention interval or country is approved by the contract. Do not close GAP-03/GAP-05 or authorize schema/API/UI work based on documentation alone; close them only with country-specific evidence, approved field records, server-side implementation and negative/fail-closed tests.


## 9. Safety reports, blocks and moderation contract review

The design contract `docs/03-data/SAFETY_REPORTS_BLOCKS_AND_MODERATION_CONTRACT.md` is the required reference for future safety-domain design. The API now has member-owned block list/create/remove operations backed by private RPCs; the branch includes guarded active-edge persistence. There is still no report intake, moderator case workflow, evidence storage/access, appeal route or restriction-enforcement service.

Do not close GAP-09 or authorize report/moderation activation from documentation alone. Blockers include country-specific report categories/notices, actual moderation staffing, approved evidence fields and retention, restriction/appeal authority, owner break-glass controls and cross-domain D-019 enforcement. D-019 behavior is selected: pending requests become terminal `blocked`, accepted conversations are inaccessible while blocked, and unblock does not restore prior conversations/grants. The remaining work is wiring those effects into every member route. Closure requires approved field records, country evidence, server-side enforcement, audit controls and negative/cross-account/race tests.


## 10. Privacy and media access review

The design contract `docs/03-data/PRIVACY_AND_MEDIA_ACCESS_GRANTS_CONTRACT.md` now defines field-level visibility, explicit recipient-specific photo grants, revocation, secure storage delivery and privacy test requirements.

Repository evidence:
- A private `profile-photos` bucket exists with owner-folder Storage RLS for owner upload/read/update/delete.
- There is no cross-member media grant, consent workflow, signing route or authenticated media proxy in the current API.
- There is no approved media metadata/grant/consent migration or member-facing sharing flow.

Do not close the media-access gap or authorize implementation from documentation alone. Decisions remain open for field audiences, grant scope/expiry, signed URL versus proxy, download expectations, consent evidence, moderation, retention/deletion, residency and legal hold. Preserve the private owner-only Storage baseline.


## 11. Data rights and retention contract review

`docs/03-data/DATA_RIGHTS_RETENTION_AND_DELETION_CONTRACT.md` defines the future access/export/correction/deletion and retention boundary. The current API has no rights-request workflow, export generator, deletion orchestration, legal-hold API or deletion replay process. General governance documentation is not implementation evidence.

Do not close this gap or create retention jobs until country-specific rights, category schedules, provider deletion, backup expiry/replay, legal-hold authority and domain deletion semantics are approved and tested.


## 12. Notifications, consent and audit gaps

The new design contracts are `docs/03-data/NOTIFICATION_DELIVERY_AND_PREFERENCES_CONTRACT.md` and `docs/04-security/AUDIT_AND_CONSENT_LEDGER_CONTRACT.md`. The current `api-v1` exposes only `/me`, `/me/membership-code` and `/me/profile`; it has no notification inbox/preferences/device registration/outbox/provider routes or dedicated consent ledger/audit event store.

Do not add provider SDKs, collect device tokens, request OS notification permission, capture consent, or claim immutable audit until event taxonomy, payload privacy, provider/endpoint lifecycle, audit integrity, consent versions/withdrawal, country rules and retention are approved.


## 13. Abuse, fraud and platform-integrity gap

`docs/03-data/ABUSE_FRAUD_AND_PLATFORM_INTEGRITY_CONTRACT.md` defines threat classes, privacy-safe signals, anti-enumeration, proportionate enforcement, human review and appeal requirements. The current `api-v1` does not implement identity verification, discovery, messaging, reports, moderation, risk scoring, anti-scraping or enforcement workflows.

Do not close this gap by adding unapproved telemetry, device fingerprinting, risk scores, hidden restrictions, AI-only penalties or migrations. Country policy, evidence standards, operational staffing, retention and appeals must be approved first.


## 14. Account session and recovery gap

`docs/04-security/ACCOUNT_SESSION_AND_RECOVERY_CONTRACT.md` defines authentication assurance, session lifecycle, account recovery, contact changes and privileged MFA boundaries. The current API validates Supabase bearer sessions and derives the authenticated subject, but repository documentation does not establish production MFA enrollment, session inventory UI, global logout workflow, hardened lost-factor recovery or step-up enforcement for all sensitive member actions.

Do not claim these capabilities or alter hosted Auth configuration until provider behavior, country requirements and cross-client tests are approved.


## 15. Account and profile lifecycle gap

`docs/03-data/ACCOUNT_AND_PROFILE_LIFECYCLE_CONTRACT.md` reconciles conceptual account and profile states and separates them from verification, media, request and conversation lifecycles. Current documentation does not prove implementation of state-transition services, immutable review snapshots, review queues, account restriction matrices, deletion workers, cross-domain side effects or full audit coverage.

No lifecycle status schema, review/deletion orchestration or UI should be added until the remaining state/appeal decisions, field dictionary, retention, ERD and API compatibility gates are approved. D-019 product behavior is selected; its cross-domain enforcement is still an engineering gap and must be integrated before related features are enabled.


## 16. Verified lifecycle schema/API reconciliation

Inspection of the initial migration confirms the current constrained account states are `active/restricted/suspended/closed`, while profile states are `draft/pending_review/published/hidden/suspended`. The conceptual lifecycle target includes additional states not represented in the current schema. The current API only reads account/membership/profile and updates owner profile basics; no review/publication/deletion orchestration was found in the inspected Edge Function.

This is a documented gap, not permission to extend the schema. Any future migration must include a backward-compatible data mapping, client/API versioning, rollback plan and approved ERD. Until then, preserve the existing physical constraints and do not surface proposed states as implemented UI.

## 17. Physical / conceptual schema reconciliation

`docs/03-data/PHASE2_SCHEMA_RECONCILIATION.md` records the migration-derived physical inventory and separates the hosted Preview baseline from the branch candidate and the conceptual target. The fresh 2026-12-06 read-only Preview check found 10 applied migrations and five public tables. The branch contains 13 migrations; the three `member_blocks`/guarded-RPC migrations remain branch-only. The private owner tables and private `profile-photos` bucket are explicitly documented in the physical baseline.

The branch's 13-migration chain passed a clean local replay, pgTAP/RLS, rollback/reapply, authenticated integration, API, web, Android and repository checks in GitHub Actions run [47683250437](https://github.com/412986ab-maker/bye-pro-marriage/actions/runs/47683250437) on commit `2b7844a25f1834cccb5acb28eb37249a092daf5e`; subsequent commits have their own CI evidence. This remains point-in-time Preview evidence only. Production parity, country/city source and backfill, field-level profile model, retention, media grants, lifecycle persistence and country/legal/operational approvals remain outstanding. No hosted database or configuration was changed.

## 18. Storage policy regression coverage

Four pgTAP assertions cover the private `profile-photos` bucket configuration, exact owner-policy count, owner-path predicates and absence of anonymous policies. The corresponding read-only Preview catalog expression returned the expected values on 2026-12-05. The full 55-assertion pgTAP identity/RLS suite passed in CI run 47569961527 after a clean local migration replay. No member-to-member photo sharing is implemented or authorized.



## 19. Current CI verification evidence — 2026-12-05

GitHub Actions run [47569961527](https://github.com/412986ab-maker/bye-pro-marriage/actions/runs/47569961527), commit `3ce97a39c858c9e875ba9be1d268fe6f7ccf64b9`, completed successfully across all five jobs: repository, API, web, Android and database. The database job completed a clean local Supabase migration replay, pgTAP identity/RLS tests and authenticated Edge Function integration. Android analyze/tests and web type-check/build passed. No APK was packaged or uploaded. This is CI evidence for this commit only; it does not close any Phase 2 product-domain gap, certify Production, or authorize deployment/hosted schema changes.


## 20. Consolidated decision closure tracking

`docs/09-engineering/PHASE2_DECISION_CLOSURE_MATRIX.md` consolidates open decision clusters, cross-contract dependencies, required approvers/evidence and the implementation scope each cluster blocks. It is a governance index only. It does not approve any decision, close a readiness gap, authorize data collection, or permit schema/API/UI work. The owning decision log and domain contracts remain authoritative.


## 21. Latest CI verification — 2026-12-05

GitHub Actions run [47569961527](https://github.com/412986ab-maker/bye-pro-marriage/actions/runs/47569961527), commit `3ce97a39c858c9e875ba9be1d268fe6f7ccf64b9`, completed all five jobs successfully. Repository checks confirmed the decision-closure matrix is present; API checks, web type-check/build, Flutter analyze/tests, clean local Supabase migration replay, pgTAP identity/RLS tests and authenticated Edge Function integration all passed. No APK packaging/artifact upload occurred. This validates the current workflow commit only; it does not prove hosted Production parity or authorize Phase 2 features, hosted changes, PR, merge or deployment.

## 22. Decision-closure automation and first-launch jurisdiction

- Added `scripts/validate_phase2_decision_matrix.py` and wired it into the repository quality gate. The validator checks that every open decision-log ID is represented in the closure matrix, that matrix references exist in the decision log, and that duplicate decision-log IDs are rejected.
- The validator passed in GitHub Actions run 47572125711 (commit `fac47048a44068bff4898d2bf793433559723db0`); all five jobs in that run completed successfully. This is documentation-consistency evidence, not a decision approval.
- D-070 was subsequently resolved by the product owner on 2026-12-06: basic registration is open across all Arab countries from the initial release; nationality and residence remain separate; no single launch country or blanket signup gate applies. Local evidence gates only the affected feature/data flow.
- The closure matrix marks D-070 resolved. Country feature readiness is assessed independently; no country is treated as legally approved for every feature.
- The remaining readiness inventory contains 17 decision IDs with technical, legal, country or operational evidence gates. D-018, D-019, D-021 and D-062 product behavior is selected; their persistence/enforcement and other residual evidence requirements remain open.
- No schema, API, UI, provider, telemetry, notification permission, data collection, hosted Supabase configuration or migration was changed. No APK was packaged; no PR, merge or deployment occurred.


## 23. D-070 geographic registration decision reconciliation — 2026-12-06

D-070 is closed in the decision log and decision-closure matrix. Basic account registration must be available across all Arab countries from the first release. Nationality is a registration field; residence, if required, is separate. There is no single first-launch country and no blanket signup restriction by nationality or country. Local legal, age, identity, privacy and safety readiness remains feature/data-flow specific: a member may hold a private account/draft while publication, discovery, requests, conversations or a particular data-processing feature stays disabled until its own gate passes. A country-specific registration restriction requires a documented rule that explicitly applies to registration, not a generalized feature-readiness status.


## 24. Member-block persistence and direct UUID privacy — 2026-12-06

D-019 now has a branch-only storage and self-management API increment. The active outgoing edge is private: member and anonymous roles have no direct table privileges, and target membership-code visibility is delivered only by a guarded server-side RPC returning the public code and timestamp. Authenticated list/create/remove wrappers are SECURITY INVOKER; their private routines enforce the caller identity, account state and verified-email boundary. Raw account UUIDs are not returned by the list or mutation responses.

The candidate migration chain replayed cleanly from an empty local database. All 115 pgTAP/RLS tests passed. Migration down/up and full rollback-order rehearsal passed, as did authenticated API integration and all API/web/Android/repository checks. Exact evidence: commit `04662cfca90fd20da10cfdabd0994f9d5a4bf927`, GitHub Actions run [47675148619](https://github.com/412986ab-maker/bye-pro-marriage/actions/runs/47675148619).

Remaining D-019 implementation gap: the private bilateral predicate is not yet wired into discovery, marriage-request, conversation, message or media routes because those transactional domains are not implemented. The UI only lists and unblocks; add-block creation awaits a protected profile/discovery target context and anti-enumeration controls. The migration remains branch-only and has not been applied to Supabase Preview/Production. No PR, merge or production deployment occurred.


## 25. D-018/D-019/D-021 policy closure versus engineering activation — 2026-12-06

The older gap entries that described request limits/cooldown, existing-resource block behavior or pre-acceptance photo sharing as unanswered product choices are superseded by the owner-approved policy sections in the owning contracts. The current product choices are: D-018 one pending request per pair, 30-day expiry, centrally configured positive cooldown after decline/expiry with no hard-coded duration; D-019 bilateral block barrier, terminal blocked pending request, inaccessible accepted conversation while blocked and no restoration after unblock; D-021 exact-photo/exact-recipient grant only after mutual acceptance, 7-day expiry and revocation. The remaining work is implementation, country/field/retention approval, operational readiness and cross-domain tests. Product policy approval does not authorize data collection or member-facing activation.


## 26. Verified branch capability inventory — 2026-12-06

- API source implements `/me`, `/me/membership-code`, `/me/profile`, plus member-owned `GET/POST/DELETE /me/blocks`. The latter do not constitute discovery, arbitrary member search or full bilateral block enforcement.
- Branch-only block migrations store the active outgoing edge and route member operations through guarded private RPCs. They have passed clean local replay, 115 pgTAP/RLS assertions, down/up rollback rehearsal and authenticated integration. They remain unapplied to hosted Preview/Production.
- Pure policy/test modules cover account capabilities, eligibility, requests, transitions, conversation access, bilateral blocks, field visibility, media grants, moderator content access, reports, notification privacy, account closure/deletion, and profile revision approval/publication.
- Profile revision approval is distinct from publication: a reviewer can only approve the exact submitted snapshot to `approved_unpublished`; the previous visible snapshot remains unchanged (or hidden if the owner/safety/legal already hid it). The owner must explicitly publish the exact approved revision after a fresh server-side publication-gate check.
- Current fully verified CI evidence includes [run 47684453395](https://github.com/412986ab-maker/bye-pro-marriage/actions/runs/47684453395) on commit `4a4da2a3196fc916ef34ecc1e9d9aa5d1505b83d`; docs/readiness reconciliation is verified by [run 47684836528](https://github.com/412986ab-maker/bye-pro-marriage/actions/runs/47684836528) on commit `65a5095e33b66be64fbf31bdd30dea48f0f9c9bc`. Each subsequent commit requires its own CI evidence.



## 27. Latest verified implementation state — 2026-12-07

The latest confirmed branch head is `d58432fa1ea3a67bbe52ab3c3cd7e85c7d67c570`. GitHub Actions run [47689140681](https://github.com/412986ab-maker/bye-pro-marriage/actions/runs/47689140681) completed all five jobs successfully: database, API, web, Android and repository checks. The database job cleanly replayed all 13 branch migrations, passed all 117 pgTAP/RLS assertions, completed migration down/up and rollback-order rehearsal, and passed authenticated Edge Function integration. API policy suites, web type-check/build, Flutter analysis/tests and repository validation also passed.

A read-only Supabase Preview recheck on 2026-12-07 still shows 10 applied migrations and five public tables. The three member-block migrations remain branch-only. Production parity has not been established. No hosted schema, Auth, Storage or Edge Function changes were made.

**Stage 1–3 closure status remains incomplete.** The latest CI pass verifies the implemented foundation and branch candidates; it does not create the missing persisted request/conversation/message/publication/media domains. The approved field dictionary and country/category retention approvals are still not complete, so those domains cannot safely acquire physical fields or collect data. The bilateral block predicate and member-owned block API exist, but discovery, requests, conversations, messages, media grants, notification/deep-link and stale-cache paths do not yet consume it. Do not advance to stages 4–5 or declare stages 1–3 complete until these dependencies are actually implemented and verified.
