# MARRIAGE REQUEST & CONVERSATION SECURITY CONTRACT

Version: 0.1-draft  
Status: mandatory product/security design contract; not an implementation or migration authorization  
Scope: shared backend used by the Arabic web platform and Android application

## 1. Authority and invariants

This contract is subordinate to the country launch gate, profile visibility/lifecycle matrix, Phase 2 field dictionary, schema freeze and shared API contract. If rules conflict, implementation is blocked until the decision log resolves the conflict.

Non-negotiable invariants:

1. A marriage request is a consent request, not a chat invitation.
2. A conversation does not exist until the server has committed a valid acceptance by the request recipient.
3. No client, moderator UI or ordinary owner UI may create a conversation or choose its participants.
4. Authenticated identity comes only from the verified JWT subject. Sender, actor and participant identities are never trusted from request JSON.
5. Every operation re-evaluates account eligibility, profile discoverability, jurisdiction feature gate, block state and current request/conversation state.
6. Unknown, unavailable or errored policy/country gates fail closed. Do not fall back to permissive defaults.
7. Web and Android use the same versioned API, DTOs, state transitions and authorization rules.

## 2. Marriage-request state machine

Allowed states:

- `pending`: created by the server after all creation checks pass.
- `accepted`: recipient accepted while the request was pending; terminal.
- `declined`: recipient declined while pending; terminal.
- `withdrawn`: sender withdrew while pending; terminal.
- `expired`: trusted server process expired the request 30 days after server creation; terminal.
- `blocked`: trusted server block workflow terminalized a pending request after a bilateral block became active; terminal.

Allowed transitions:

| Current state | Command | Authorized actor | Next state |
|---|---|---|---|
| none | create | authenticated sender | pending |
| pending | accept | recipient only | accepted |
| pending | decline | recipient only | declined |
| pending | withdraw | sender only | withdrawn |
| pending | expire | trusted expiry worker only, after 30 days | expired |
| pending | block | trusted server workflow after an active bilateral block | blocked |
| terminal | any transition | nobody | denied |

Rules:

- No self-request.
- Sender and recipient are derived/validated server-side. Recipient must resolve to a currently discoverable, eligible profile; do not accept arbitrary account IDs as a way to address hidden accounts.
- The recipient cannot accept or decline a request they sent. The sender cannot accept or decline their own outgoing request.
- The sender cannot withdraw after any terminal transition.
- A terminal request is immutable. Never reopen or mutate its terminal state; any later request is a new resource subject to the approved pair-pending and cooldown rules.
- D-018 permits no fixed total or active-request quota, but permits at most one pending request for a pair in either direction.
- A pending request expires 30 days after server creation. Clients cannot supply expiry timestamps or set state fields.
- After decline or expiry, a pair cooldown applies in either direction using an explicit server-owned central configuration. No fixed numeric default is approved; missing or invalid configuration fails closed. Withdrawal does not create this pair cooldown.
- Only a trusted server workflow can set `expired` or `blocked`. Clients cannot set terminal state fields.
- Acceptance is a single atomic transition. A repeated identical command with the same idempotency key returns the original outcome; a conflicting replay returns a generic conflict without changing state.
- Concurrent accept/decline/withdraw/expire/block attempts must produce at most one committed terminal transition.
- All state changes use server timestamps and append-only transition events. Clients cannot backdate, reorder or delete events.

## 3. Request creation gate

Before creating a request, the backend must verify all of the following in one authoritative operation:

- Valid authenticated session and active account.
- Sender and recipient are distinct.
- Recipient profile is published, discoverable and eligible for the sender under the current policy.
- Both accounts pass required verification/age eligibility and country launch/feature gates.
- Neither account is suspended or subject to a restriction that prohibits requests.
- No block exists in either direction.
- No applicable safety hold or policy denial exists.
- Request rate/duplicate policy is configured and available.
- Any required consent/notice version is current.

If a required check cannot be completed, deny creation without exposing hidden-account existence or the internal reason. Do not create a partial request.

D-018 product behavior is approved and supersedes the earlier unresolved wording:

- No fixed total or active-request quota is imposed.
- Only one pending request may exist per member pair, regardless of direction.
- Each pending request expires 30 days after server creation.
- A declined or expired request starts a cooldown for both members of that pair using the central server-owned policy. No fixed numeric duration is assumed; missing or invalid configuration fails closed. A withdrawal does not start this pair cooldown.
- Adaptive anti-abuse limits remain a separate central control. Do not invent a fixed per-period rate threshold or use IP alone as a member identity.

These product rules do not approve physical request fields, event-history columns, retention periods, message storage, or API activation. The field dictionary and country/category retention gate remain mandatory before any request or conversation data is collected.

## 4. Conversation creation and membership

- A conversation is created server-side only as part of the successful, atomic `pending → accepted` transition.
- The conversation must be uniquely linked to the accepted request. The transaction must guarantee one conversation at most for that request, including retries and concurrent requests.
- There is no public/client `POST /conversations` or equivalent create endpoint.
- The participant set is exactly the sender and recipient from the accepted request. It is immutable; no client may add, remove or replace participants.
- The acceptance response may return a conversation reference only after the transaction commits.
- A failed conversation write must roll back the acceptance transition, or use an equally strong transactional/outbox design that cannot leave an accepted request without its required conversation.
- A conversation is not evidence of consent to reveal photos, contact details or any field outside the separately approved grant policy.

## 5. Read and send authorization

Every conversation list, conversation read, message list, message send, attachment read and notification deep-link resolution must re-check:

1. Verified JWT subject is one of the immutable participants.
2. Account is currently allowed to use the relevant feature.
3. Neither participant is blocked from the other under the current block policy.
4. The conversation has not been restricted, closed or placed on a safety/legal hold.
5. Country/jurisdiction policy and feature gate are available and permit the operation.
6. The requested resource belongs to that conversation and is within its approved lifecycle.

The server derives message sender identity from the JWT subject. Reject client-supplied sender, owner, participant, role, delivery/read timestamp or moderation status fields. Message mutations must be bounded, validated, rate-limited and idempotent where retries can duplicate effects.

A notification is only a pointer to re-authorize the resource. It must not contain private message text or grant access by itself.

## 6. Blocks, restrictions and suspension

- A block is mutual for interaction: it immediately suppresses discovery and prevents new requests, conversation reads, message sends and media reads in both directions.
- A pending request between newly blocked members transitions to terminal `blocked` through a trusted server workflow. It is never relabelled `declined` and cannot resume after unblock.
- An accepted conversation is inaccessible to both members while the block is active. Unblocking does not restore the old conversation, prior media grants or queued actions; a new request and fresh mutual acceptance are required for a new conversation.
- A block does not itself delete conversation content or safety evidence. Deletion and evidence retention follow the separate D-020/D-039 rules.
- Restricted accounts follow the central capability matrix. A generic `restricted=true` flag is insufficient.
- Suspended accounts cannot discover profiles, create requests, accept/decline/withdraw requests or send messages. Existing-resource access is re-evaluated through the current account and block gates; reinstatement never replays queued sends or restores access without fresh authorization.
- Deletion/closure must not cascade-delete legally required audit evidence or silently retain message content forever. The retention/legal-hold decision governs each data class.

## 7. Privacy, enumeration and API errors

- Hidden, unpublished, suspended or otherwise undiscoverable accounts must not be confirmable through request endpoints.
- Use a generic not-found/denied response where revealing resource existence is unsafe. Keep external status and response shape consistent for equivalent hidden/ineligible cases.
- Do not return private profile fields, partner preferences, verification evidence, risk scores, block reasons, reporter identity or internal policy signals.
- Error messages must not disclose whether a target account exists, is blocked, is suspended, has a pending request or failed a country gate.
- Apply per-account and risk-aware rate limiting. Do not rely on IP alone to identify a member.
- Responses are no-store and include a server request ID, not sensitive policy details.

## 8. Audit and moderator boundary

Append-only server audit/event records must capture request creation and transitions, conversation creation, authorization denials that indicate abuse, block/restriction changes, exceptional access and administrative actions. Store actor/resource/purpose/request IDs, policy version and server timestamp; do not copy message bodies, passwords, tokens or identity documents into audit metadata.

Moderators have no routine access to conversation content. Any exceptional access requires a documented legal/safety purpose, case assignment, least-privilege scope, time-bounded approval, separate audit event and review. Platform-owner status alone does not grant routine message browsing. AI signals may prioritize a case but cannot independently grant content access or impose a consequential sanction.

## 9. Proposed API surface — not yet implemented

These routes are design proposals only and must remain unavailable until all gates are approved and tested:

- `POST /marriage-requests` — create a request; actor derived from JWT; recipient resolved only through an eligible discovery target.
- `GET /me/marriage-requests` — list only the caller's incoming/outgoing requests with bounded cursor pagination.
- `POST /marriage-requests/{request_id}/accept` — recipient-only atomic acceptance and server-side conversation creation.
- `POST /marriage-requests/{request_id}/decline` — recipient-only terminal decline.
- `POST /marriage-requests/{request_id}/withdraw` — sender-only withdrawal while pending.
- `GET /me/conversations` — conversations where JWT subject is an active participant.
- `GET /conversations/{conversation_id}/messages` — participant-only bounded message projection.
- `POST /conversations/{conversation_id}/messages` — participant-only send; sender derived from JWT.

There must be no client conversation-creation endpoint. The route catalogue, request/response schemas, status mapping and idempotency behavior must be reflected in the shared OpenAPI 3.1 document before client work. These proposals do not authorize exposing IDs or enabling endpoints now.

## 10. Required security and concurrency test matrix

Positive tests:

- Eligible sender creates one request to an eligible published recipient.
- Only recipient can accept or decline.
- Only sender can withdraw a pending request.
- Successful acceptance creates exactly one conversation with exactly two immutable participants.
- Both participants can read/send while all gates remain valid.
- Same idempotency key replay returns the same committed result without duplicates.

Negative tests:

- Anonymous request and every anonymous read/send.
- Self-request; sender attempts accept/decline; recipient attempts withdraw.
- Unrelated third member reads conversation/messages or sends into it.
- Client spoofs sender, recipient, actor, participant list, status, timestamps or conversation ID.
- Hidden/draft/unpublished profile, unverified/ineligible account, unapproved country, unavailable country policy service.
- Block in either direction; restricted or suspended sender/recipient.
- Terminal-state replay, conflicting idempotency key, duplicate create, expired request and stale notification link.
- Direct client conversation creation and participant mutation.
- Moderator without assignment; assigned moderator attempting routine message browsing.
- Resource-ID enumeration across unrelated accounts.

Concurrency/replay tests must race accept vs decline, accept vs withdraw, duplicate accepts, duplicate create, and concurrent conversation creation. Assert exactly one terminal transition, no orphan accepted request, no duplicate conversation and no unauthorized disclosure. Tests must run against clean local database state and authenticated API sessions for at least three unrelated users.

## 11. Decision closure status

The original open-question list for D-018 and D-019 is superseded by the product-owner-approved defaults in Section 15. D-020 is resolved by the deletion trigger and 24-hour active-system target in Section 16. These decisions are closed at product-policy level; remaining requirements for persistence, atomic state transitions, current-block rechecks, expiry workers, deletion tombstones, backup replay, audit and country-specific evidence are implementation/readiness gates, not unanswered product choices.

No request or conversation feature is considered live until the shared API, RLS, database transactions, concurrency/replay tests and web/Android integration are complete.


## 12. Release gate

Before enabling any request or conversation feature:

- [ ] All decisions in Section 11 are resolved and logged.
- [ ] Field dictionary rows for every stored field are approved.
- [ ] Final ERD and lifecycle matrix match this contract.
- [ ] Shared API and OpenAPI DTOs are versioned and reviewed.
- [ ] RLS and server authorization enforce every actor/state rule.
- [ ] Country feature gates fail closed and are tested under timeout/error.
- [ ] Positive, negative, race and replay tests pass from a clean database.
- [ ] Privacy/legal review and country launch gate are complete.
- [ ] Moderator access and audit design are independently reviewed.
- [ ] Web and Android consume the same API contract.

Documentation completion is not feature completion or production approval.


## 11. Safety report and block dependency

Apply `SAFETY_REPORTS_BLOCKS_AND_MODERATION_CONTRACT.md` to report intake, bilateral block enforcement, restriction gates, case-scoped moderation and appeals.

Every request, acceptance, decline, withdrawal, conversation read and message send must re-check current block and restriction state on the server. D-019's effect on existing resources is selected: pending requests become terminal `blocked`; accepted conversations and their messages become inaccessible while the block is active; unblock does not restore the old conversation or media grants, and a new request/fresh acceptance is required. The remaining gap is integration of those checks and transitions in the future transactional routes. A report is not proof and does not automatically change request or conversation state. No moderator receives routine message access by virtue of a report.


## 12. Independent photo consent

Photo and private-field sharing are governed by `PRIVACY_AND_MEDIA_ACCESS_GRANTS_CONTRACT.md`. Sending, receiving or accepting a marriage request, creating a conversation or exchanging messages does not grant access to any photo or private profile field. The owner must explicitly select the media and recipient and confirm a separate sharing action. A message requesting photos is not a grant. Every media read re-checks current grant, block and policy state.


## 13. Requests and conversation data lifecycle dependency

Request events, conversation membership, messages and attachments must follow `DATA_RIGHTS_RETENTION_AND_DELETION_CONTRACT.md`. Their deletion, de-identification, export and legal-hold effects remain explicit decisions; do not infer cascade behavior or retention periods from account deletion.


## 14. Notification and audit dependency

Notifications may be emitted only from authoritative server-side request/conversation state transitions under `NOTIFICATION_DELIVERY_AND_PREFERENCES_CONTRACT.md`. A notification or deep link never accepts/declines a request or authorizes a conversation read; current recipient, relationship, block and account state must be revalidated. Sensitive transitions and access are governed by `../04-security/AUDIT_AND_CONSENT_LEDGER_CONTRACT.md`.



## 15. Product policy selected for D-018 and D-019 (2026-12-06)

The following product defaults supersede the earlier unresolved wording in this design contract. They are approved as policy only; no request/conversation feature is implemented or enabled by this section.

### Request lifecycle (D-018)
- No fixed total or active-request quota applies to a member.
- At most one pending request may exist for a pair of members, regardless of direction. A reverse-direction attempt while one is pending is treated as a duplicate and cannot create a second request.
- A pending request expires 30 days after server creation. The sender may withdraw it before a recipient decision.
- After decline or expiry, a centrally configured pair cooldown applies in either direction. No fixed numeric duration is assumed until the central policy explicitly supplies one. A withdrawal does not create this pair cooldown; independent adaptive abuse controls may still apply.
- Server-side adaptive abuse controls remain mandatory and may temporarily slow or block creation based on repeated behavior; they must be proportionate, explainable at a safe level and appealable where consequential.
- Only the recipient may accept or decline. Acceptance creates exactly one conversation atomically; retries cannot create duplicates.

### Block behavior (D-019)
- A block immediately hides each member from the other and denies new requests, conversation reads, message sends and media reads in both directions.
- A pending request between the pair transitions to a terminal blocked outcome and cannot resume after unblock.
- An accepted conversation is inaccessible to both parties while the block is active. Unblocking does not restore conversation access, prior media grants or pending requests automatically; a new request and fresh mutual acceptance are required to establish a new conversation.
- A block does not itself delete messages or safety evidence. Deletion follows the explicit conversation-deletion request policy and the separate safety/legal retention rules.

## 16. Conversation deletion policy (D-020)

A participant may submit an authenticated request to delete a conversation. Once accepted by the server, the conversation is hidden from both participants immediately and the 24-hour deletion clock starts. Message bodies, conversation history and associated attachments/derivatives must be removed from active systems within 24 hours. This rule does not apply to audit records, reports, safety-case evidence, consent proof, legal records or backups; those follow D-039 and the country/category retention schedule. A specific safety/legal hold may preserve only the minimum identified evidence under documented authority and review, not the full conversation by default.

End-to-end deletion is not yet implemented. Do not create a job, endpoint, migration or UI until storage/provider deletion, backup expiry and restore/replay behavior are proven and country requirements are reviewed.
