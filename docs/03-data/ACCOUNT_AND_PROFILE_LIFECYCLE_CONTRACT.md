# ACCOUNT AND PROFILE LIFECYCLE CONTRACT

Version: 0.1-draft  
Date: 2026-12-05  
Status: normative lifecycle design; no schema migration, endpoint, UI or feature activation authorized  
Applies to: shared backend, Next.js web, Flutter Android, member accounts and platform operations

## 1. Purpose and source of truth

This contract defines the conceptual lifecycle boundaries for an account and its member profile. It resolves terminology drift between the profile visibility matrix and publication/discovery contract.

Read with:
- `PROFILE_VISIBILITY_AND_LIFECYCLE_MATRIX.md`
- `PROFILE_PUBLICATION_AND_DISCOVERY_CONTRACT.md`
- `PHASE2_FIELD_DICTIONARY.md`
- `PHASE2_SCHEMA_FREEZE.md`
- `IDENTITY_AND_AGE_VERIFICATION_CONTRACT.md`
- `SAFETY_REPORTS_BLOCKS_AND_MODERATION_CONTRACT.md`
- `PRIVACY_AND_MEDIA_ACCESS_GRANTS_CONTRACT.md`
- `MARRIAGE_REQUEST_AND_CONVERSATION_CONTRACT.md`
- `DATA_RIGHTS_RETENTION_AND_DELETION_CONTRACT.md`
- `../04-security/ACCOUNT_SESSION_AND_RECOVERY_CONTRACT.md`
- `../04-security/AUDIT_AND_CONSENT_LEDGER_CONTRACT.md`
- `../01-foundation/COUNTRY_LAUNCH_READINESS_GATE.md`
- `../01-foundation/DECISION_LOG.md`

This contract is design-only. It does not approve database enums, columns, transitions, retention periods, operational moderation, country launch or member-facing workflows.

## 2. Three independent lifecycle dimensions

Never collapse these into one status field:

1. **Account lifecycle** — whether the authenticated account can access the service and which capabilities are restricted.
2. **Profile publication lifecycle** — whether a particular profile version is private, under review, approved, published, hidden or removed from discovery.
3. **Verification lifecycle** — whether the required age/identity assurance evidence is pending, valid, expired or requires review.

Media, photo grants, marriage requests, conversations, reports, rights requests and country feature approvals have their own lifecycles. A transition in one domain triggers re-evaluation of dependent permissions; it does not silently rewrite every other domain.

A status is not authorization by itself. Every read and mutation re-checks actor, account, resource, country/feature gate, block, consent, review state and grant as applicable.

## 3. Account lifecycle — conceptual states

| State | Meaning | Baseline access | Who may transition |
|---|---|---|---|
| `pending_confirmation` | Signup started; required contact confirmation incomplete | Auth flow only; no member discovery or publication | Trusted Auth workflow |
| `active` | Account is in good standing | Own account and eligible features, subject to all gates | Trusted account workflow |
| `restricted` | One or more named capabilities are limited | Only capabilities not included in the explicit restriction | Authorized policy/moderation workflow |
| `suspended` | Account access is suspended under an authorized decision | No discovery or new interactions; session handling follows security policy | Authorized case-scoped workflow |
| `closure_pending` | Member requested account closure/deletion and workflow is processing | No publication/discovery; rights workflow only as approved | Trusted deletion workflow |
| `closed` | Member-facing account access is closed; residual records follow retention/legal-hold policy | No normal member capabilities | Trusted deletion/closure workflow |

These are conceptual labels, not approved enum values. The exact distinction between closure and deletion, including Auth-user deletion timing and membership-code tombstone handling, remains subject to the data-rights and membership contracts.

### 3.1 Account invariants

- Auth UUID remains the stable account identity across email/phone changes and recovery.
- A membership code is a permanent identifier, not an authentication factor.
- A member cannot set or clear account status from a client.
- `restricted` must resolve to a named capability matrix; it must never mean an undocumented partial suspension.
- `suspended` and `closed` deny discovery and new interactions server-side, independent of stale client state.
- Account state changes must not expose reporter identity, internal evidence or risk heuristics.
- A restored account does not automatically republish its profile, restore photo grants or reopen terminal requests.
- Account deletion/closure must not recycle a membership code. The retained tombstone and personal-link deletion follow the approved membership/data-rights policy.

## 4. Profile publication lifecycle — canonical vocabulary

Use the following canonical conceptual names across future contracts and implementation proposals:

| Canonical state | Meaning | Discovery | Transition authority |
|---|---|---|---|
| `draft` | Private owner-editable preparation | Never | Owner edits; owner submits after server checks |
| `pending_review` | Submitted snapshot awaiting required review | Never | Trusted review workflow |
| `changes_requested` | Reviewer requires specific correction | Never | Assigned reviewer requests; owner corrects/resubmits |
| `approved_unpublished` | Review passed; owner has not published | Never | Owner explicitly publishes; server rechecks gates |
| `published` | Owner-published and currently eligible | Conditional | Owner hide/edit; trusted workflow may restrict |
| `hidden` | Owner withdrew profile from discovery | Never | Owner requests publication/review |
| `suspended` | Profile blocked from discovery by authorized moderation/policy action | Never | Authorized case-scoped workflow |
| `rejected` | Submission rejected with reason/category and applicable appeal path | Never | Assigned reviewer; appeal outcome |
| `deletion_pending` | Profile deletion is being processed | Never | Trusted deletion workflow |
| `deleted` | Profile is deleted or de-identified under approved schedule | Never | Terminal except retained lawful records |

Canonical vocabulary reconciliation:
- Older `needs_changes` means `changes_requested`.
- `approved_unpublished` is distinct from `published`; approval is not publication consent.
- `hidden` is an owner visibility choice, not an account suspension.
- `suspended` is an authorized restriction, not a synonym for `rejected`.
- `deletion_pending` is a processing state; `deleted` does not mean every legally retained record or backup has already expired.

Do not create database enums or silently rename existing physical columns based on this conceptual mapping. Final physical representation requires schema freeze approval.

## 5. Allowed profile transitions

| From | To | Initiator/authority | Mandatory checks |
|---|---|---|---|
| `draft` | `pending_review` | Owner submits; server records | Account active, required fields valid, notices/current consent and country gates |
| `changes_requested` | `pending_review` | Owner resubmits | Required corrections supplied; new immutable review snapshot |
| `pending_review` | `changes_requested` | Assigned reviewer | Reason/category and actionable correction |
| `pending_review` | `approved_unpublished` | Authorized review workflow | Exact submitted snapshot approved; all required gates still valid |
| `pending_review` | `rejected` | Authorized review workflow | Recorded reason, authority and appeal eligibility |
| `approved_unpublished` | `published` | Owner explicitly publishes | Atomic re-check of all publication gates and current policy version |
| `published` | `hidden` | Owner | Immediate discovery suppression |
| `hidden` | `pending_review` | Owner resubmits where review is required | Current policy and edit-review rules |
| `published` | `suspended` | Authorized moderation/policy workflow | Case reference, proportionate action, review/appeal path |
| `suspended` | `pending_review` | Authorized reinstatement workflow | Suspension resolved; full eligibility and publication re-check |
| `rejected` | `pending_review` | Approved appeal/correction workflow | Appeal/correction eligibility and new review snapshot |
| Eligible nonterminal state | `deletion_pending` | Authenticated owner request or authorized legal workflow | Identity/step-up, scope, legal hold assessment |
| `deletion_pending` | `deleted` | Trusted deletion worker/workflow | All required primary/derived/processor steps and retained exceptions accounted for |

No other transition is implied. Terminal or disallowed transitions must be rejected server-side. Repeated requests must be idempotent and concurrency-safe. A stale client must not overwrite a newer server state.

## 6. Publication is a derived authorization decision

A stored `published` state is necessary but not sufficient for discovery. On every discovery/profile read, the server re-evaluates:
- requesting member authentication, account state and feature eligibility;
- target account state and profile state;
- country and feature launch approval and current policy version;
- current age/identity eligibility outcome and freshness;
- required moderation/review result and approved profile version;
- owner publication intent and field-level audience;
- block and safety restrictions in both directions;
- photo-specific approval and current grant for any media.

Unknown, stale, unavailable or contradictory dependencies deny the relevant access. No client-side cached state or cursor is an authorization token.

## 7. Edit, review snapshot and version behavior

- The owner edits only explicitly allowlisted fields.
- Each submission is an immutable logical snapshot of the exact fields and media references reviewed.
- Reviewer decisions bind to that snapshot and policy version, not a mutable live profile.
- Editing a submitted snapshot must not alter the content currently under review.
- Edits must not broaden field visibility or publication audience.
- D-062 is approved: keep the last approved published snapshot visible while a replacement edit is under review; keep the pending edit private and never expose its values before approval. The owner may hide the current publication, and an authorized safety/legal action may suppress it.
- Identity, age, safety, country and public-representation changes require a policy-defined re-evaluation; exact trigger catalogue remains open.
- The owner can hide a published profile immediately; this action must not erase the underlying record or bypass retention obligations.

## 8. Cross-domain transition effects

The following are mandatory re-evaluation triggers, not a preselected outcome for every dependent domain:

| Trigger | Must re-evaluate | Do not assume |
|---|---|---|
| Account becomes restricted/suspended | Discovery, requests, conversations, photo grants, sessions and notifications | That all historical messages are deleted or every conversation is closed |
| Account becomes active again | Verification freshness, country gates, profile publication, grants and feature eligibility | Automatic republishing or restoration of grants |
| Profile hidden | Discovery, new requests and photo presentation/grants | Account closure or message deletion |
| Profile suspended/rejected | Discovery, profile detail, photo access and appeal workflow | Automatic deletion of profile or messages |
| Verification expires/revoked | Age/identity-dependent features and publication | Automatic account deletion |
| Country/feature paused | Registration, publication, discovery, requests, media and messaging according to approved feature matrix | Moving the member to another country's policy |
| Block created | Discovery, profile detail, new interactions, request state, conversation reads/sends and media reads | D-019 policy selected: pending request becomes terminal `blocked`; accepted conversation is inaccessible while blocked; unblock does not restore old conversation or grants. These effects still need wiring into each route. |
| Deletion requested | Discovery, sessions, grants, export, processors, backups and legal hold | Immediate irreversible deletion of every record |
| Deletion completed | All primary/derived/processor copies, restore replay and membership tombstone | Claiming backup expiry before it is verified |

For block behavior, apply the approved D-019 effects in the request/conversation and safety contracts. Those effects are policy-selected but not yet integrated into discovery, request, conversation, message or media routes. Suspension, closure, country pause and appeal effects remain separately gated where no approved transition/evidence exists.

## 9. Authorization and audit requirements

Every transition must be a server-side command with:
- authenticated actor derived from provider validation;
- actor capability and resource scope;
- expected current state/version to prevent lost updates;
- policy/country version and gate evaluation result;
- explicit reason/category for reviewer/moderation transitions;
- server timestamp and idempotency/replay protection;
- audit event with minimal metadata;
- safe member-facing outcome and appeal path where applicable.

Clients cannot write status columns directly. Service-role operations must validate the same invariants explicitly. No generic update endpoint may accept arbitrary status, reviewer, owner, timestamp or verification fields.

## 10. Required test matrix

Before schema/API implementation, test:
- every allowed transition and every forbidden transition;
- two concurrent transitions from the same prior state;
- stale client state and replayed mutation;
- owner cannot approve, publish on behalf of reviewer, or suspend self through profile fields;
- reviewer cannot change account owner, identity outcome or unrelated profile;
- review decision applies only to the exact immutable snapshot;
- approval alone does not publish;
- hidden/suspended/deleted profiles never appear in discovery;
- account reactivation does not republish or restore grants;
- verification expiry and country pause immediately affect gated reads;
- block rechecks both directions and does not leak target existence;
- deletion and backup restore do not resurrect deleted visibility/grants;
- web and Android receive the same authoritative state and safe error semantics;
- all transitions are audited without secrets or private message contents.

## 11. Open decisions — implementation blockers

1. Exact account state catalogue and whether `pending_confirmation` is represented by Auth only or mirrored in domain state.
2. Capability-level semantics for `restricted` and `suspended`.
3. Whether closure and deletion are distinct domain states and the Auth-user deletion sequence.
4. Exact field/change categories requiring re-review, snapshot/version persistence and optimistic concurrency, and appeal/resubmission rules by country/category. The published-version behavior itself is selected under D-062.
5. Appeal eligibility and resubmission rules by country and moderation category.
6. Effects of suspension, closure and country pause on existing requests, conversations, messages, media grants and notifications; cross-domain implementation of the already selected D-019 block effects.
7. Membership-code tombstone and personal-link retention after account deletion.
8. Exact data deletion completion evidence across processors, caches, backups and restore.
9. Country-specific retention, legal holds, notices and member rights timelines.
10. Final physical schema/ERD, state storage, event model and optimistic concurrency strategy.

No numeric thresholds, deadlines, retention durations, legal interpretations, automatic outcomes or country rules are invented here.

## 12. Implementation boundary and completion rule

The current implementation status and API must be inspected before any claim of lifecycle capability. Existing documentation describes conceptual states; it does not prove that database constraints, state-transition services, review queues, deletion workers, audit coverage or member UI exist.

Until open decisions are approved:
- do not add enum values, columns, migrations, endpoints, jobs or UI for these states;
- do not collect new lifecycle evidence or personal data;
- do not implement account suspension side effects or conversation closure by assumption;
- do not automatically republish profiles or restore photo grants;
- do not claim deletion is complete while processor/backup behavior is unverified.

This contract is complete only when the state catalogue, transition authority, dependent-domain effects, field dictionary, ERD, country rules, rights/retention, API and audit design are approved together and transition/race/authorization tests pass.

## 13. Current repository implementation — verified boundary

The following is the current code/schema snapshot inspected on this branch; it is not the target design above:

### Physical database states

The initial migration `supabase/migrations/20261205180249_initial_identity_and_profiles.sql` currently constrains:
- `user_accounts.account_status`: `active | restricted | suspended | closed`.
- `user_profiles.profile_status`: `draft | pending_review | published | hidden | suspended`.
- `user_profiles.visibility`: `private | members | approved_connections`.

The physical schema does **not** currently include `pending_confirmation`, `closure_pending`, `changes_requested`, `approved_unpublished`, `rejected` or `deletion_pending` as profile/account enum/check values. These remain proposed conceptual states only. Auth confirmation is handled by Supabase Auth; do not infer a domain `pending_confirmation` row from the conceptual model.

### Current API and clients

- `supabase/functions/api-v1/index.ts` currently exposes only authenticated `GET /me`, `GET /me/membership-code`, `GET /me/profile` and `PUT /me/profile`.
- The API derives the actor from `supabase.auth.getUser(accessToken)` and uses a user-scoped Supabase client.
- The web account page and Flutter account screen display the four current account labels `active`, `restricted`, `suspended`, `closed`.
- The web and Flutter profile editors update only owner-editable basics and visibility. The web UI explicitly says the profile remains a private draft and that choosing an audience does not publish it.
- No review queue, reviewer decision API, immutable review snapshot service, publication command, profile suspension workflow, account closure workflow, deletion worker or cross-domain lifecycle orchestration was found in the inspected API/schema files.

Therefore the existing profile editor and account status display are not evidence that the proposed lifecycle is implemented. Preserve current physical constraints until a separately approved ERD/migration plan reconciles the target state model. Do not change existing rows or client mappings as part of documentation-only governance.



## Selected account-closure policy — D-064 (2026-12-06)

Account closure immediately suppresses publication/discovery and denies new requests, conversations, messages and member-to-member media reads/grants. A legal hold must never delay this immediate access shutdown or profile hiding; it applies only to the specifically held data during destructive deletion stages. Closure and deletion remain distinct: closure is the immediate access/lifecycle stop; deletion is a separately authenticated, idempotent orchestration across profile data, preferences, media, derived copies, processors, caches and backups. Retain only narrowly scoped records where a documented legal/security basis requires it; each retained record needs a purpose, owner, access scope, review/release condition and category-specific schedule. Membership codes are never reused; a minimal tombstone may be retained solely to prevent reuse and must not expose the former member. No deletion SLA or backup lifetime is inferred. Auth-user removal, provider/cache purge and restore/replay must be proven before claiming completion.


## D-062 approved published-version behavior — 2026-12-06

During review of a replacement edit, the last approved/published snapshot remains the member-facing version. The submitted replacement is private until approved. The owner may hide the currently published snapshot immediately; a documented authorized safety/legal action may also suppress it. This is a policy decision only: the immutable snapshot table/fields, reviewer assignment/decision persistence, publication transaction, optimistic concurrency, appeal timing, retention and deletion remain blocked by the field dictionary and country/operational evidence gates.
