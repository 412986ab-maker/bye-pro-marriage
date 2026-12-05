# NOTIFICATION DELIVERY, PREFERENCES & PRIVACY CONTRACT

Version: 0.1-draft  
Date: 2026-12-05  
Status: normative design contract; no schema, provider integration, tokens or delivery endpoints approved  
Applies to: web, Android, shared backend, push/email channels and future notification workers

## 1. Purpose and authority

Define a shared, privacy-safe notification system. Web and Android are independent clients of the same backend and must receive consistent event semantics and preference enforcement.

Read with:
- `PHASE2_FIELD_DICTIONARY.md`
- `MARRIAGE_REQUEST_AND_CONVERSATION_CONTRACT.md`
- `SAFETY_REPORTS_BLOCKS_AND_MODERATION_CONTRACT.md`
- `PRIVACY_AND_MEDIA_ACCESS_GRANTS_CONTRACT.md`
- `DATA_RIGHTS_RETENTION_AND_DELETION_CONTRACT.md`
- `SHARED_BACKEND_API_CONTRACT.md`
- `SECURITY_ARCHITECTURE.md`
- `DECISION_LOG.md`

This document defines design requirements only. It does not select a push vendor, enable a provider, authorize collecting device tokens, or create delivery jobs.

## 2. Core rules

1. Notifications are derived from authoritative server-side domain events, never trusted client claims.
2. The backend is the source of truth for notification existence, recipient, type, status and preferences. Push is a best-effort delivery channel, not the record of truth.
3. Web and Android use the same event IDs, notification semantics, authorization rules and preference model.
4. Notification content is private by default. Lock-screen payloads must not reveal names, photos, message text, membership codes, country/city, request details or other sensitive content unless a separate explicit privacy setting and threat review approve a narrowly scoped exception.
5. Default push payloads contain only an opaque event/notification identifier and generic safe text. The app fetches the authorized detail after authentication.
6. A push payload is untrusted input. Opening it must authenticate, fetch current state and re-check recipient ownership, account status, request/conversation state, block and feature policy.
7. Do not place access tokens, signed media URLs, private message text, profile details, verification data, report evidence or internal risk signals in push/email payloads.
8. User preferences can suppress optional categories/channels but cannot suppress critical security notices or legally required service notices where applicable. These exceptions must be defined by approved country policy and clearly explained.
9. Notification delivery never changes the underlying request, consent, verification or moderation state. A notification saying "request received" does not accept it.
10. No notification may reveal that a hidden/restricted account exists to an unauthorized recipient.
11. Delivery failures must not cause duplicate domain actions or change state.
12. No arbitrary retry count, TTL, retention period, rate limit or legal deadline is assumed here.

## 3. Event taxonomy and boundaries

Candidate categories, pending approval:
- account_security: sign-in/security alerts, recovery and credential changes;
- account_service: verification progress, required account actions and service notices;
- marriage_request: received, accepted, declined, withdrawn, expired where policy permits;
- conversation_activity: new message indicators, not message contents by default;
- privacy_consent: photo/field access grant, revocation and consent changes;
- safety_case: only safe status updates appropriate to the affected party; never reveal reporter identity or confidential evidence;
- product_updates: optional product announcements, separately consented where required.

Every event type must specify:
- authoritative domain event and server producer;
- recipient eligibility and current authorization check;
- allowed channels;
- safe generic title/body templates and localization keys;
- whether a lock-screen notification is allowed;
- preference category and whether it is optional or mandatory;
- deduplication/idempotency key;
- collapse/grouping behavior;
- deep-link target and server-side revalidation;
- retry/failure behavior;
- audit event and retention category.

Do not send "new message from [name]" or message preview by default. Do not send a photo thumbnail or private profile image as notification artwork. Do not notify a user about a report in a way that exposes reporter identity or investigation details.

## 4. Preferences and consent

The future preference experience must:
- clearly distinguish channel permission granted by the OS/browser from in-product category preferences;
- explain that denying browser/Android push permission does not disable in-app notifications;
- allow optional categories to be disabled independently where legally/product-appropriate;
- avoid preselected marketing/promotional consent;
- store preference changes server-side with authenticated actor and timestamp;
- make the same preference state effective on web and Android;
- show the effective state, including mandatory security/service notices that cannot be disabled;
- support withdrawal and change without dark patterns.

OS permission is not consent to every notification category. In-product consent is not equivalent to OS/browser permission. A provider delivery token is not proof of consent.

## 5. Device and browser endpoints

If push delivery is later approved:
- register device/browser endpoints only after authenticated user action and appropriate platform permission;
- bind each endpoint to the authenticated account and installation/browser context server-side;
- never accept account ownership from client parameters;
- store provider tokens as sensitive secrets, encrypted/restricted and never return them to clients;
- support endpoint rotation, invalidation, logout/account switch and compromised endpoint revocation;
- do not assume one account has only one device or one token;
- avoid fingerprinting; collect only endpoint metadata needed for delivery/security;
- do not expose endpoints to support or other members;
- ensure logout/account switch cannot continue showing another member's notifications on a shared device.

Token retention, encryption implementation, device limits and endpoint lifecycle remain decisions for the selected provider/security design.

## 6. Delivery pipeline and reliability

The future pipeline should separate:
1. committed domain state transition;
2. durable server-side notification event/outbox record;
3. recipient and preference evaluation;
4. safe localized payload construction;
5. channel delivery attempt;
6. provider response classification;
7. retry/dead-letter handling;
8. in-app notification state and read/unread tracking.

The domain transition and outbox enqueue must be atomic or use a proven recovery strategy. A provider call must not be the transaction that determines whether a marriage request or message exists.

Use idempotent event processing. Duplicate provider deliveries are possible; clients must deduplicate using stable server IDs. Retrying delivery must not create duplicate requests, messages, grants or moderation actions.

Provider outage must not lose authoritative in-app events. The system must expose operational health without exposing notification content. Retry windows, dead-letter policy, ordering guarantees and delivery SLAs remain open.

## 7. Deep links and navigation

Deep links identify a destination, not authorization. On open:
- authenticate the current account;
- resolve the opaque notification/event ID server-side;
- confirm the current user is the intended recipient;
- check account/profile status, blocks, current request/conversation state and country policy;
- route only to an authorized screen;
- show a safe unavailable state when the event is stale, withdrawn, deleted or no longer authorized.

Do not put membership codes, Auth UUIDs, private IDs or sensitive state in URLs. Do not trust route parameters to approve or decline requests. Any consequential action requires a separate authenticated in-app confirmation and server-side state transition.

## 8. Safety, privacy and account lifecycle

- A block or account restriction may suppress future notifications between parties and must be re-evaluated before any detail is shown.
- A declined, withdrawn, expired or deleted request must not be rendered as actionable because of a stale push.
- A deleted/suspended account or disabled country feature must not receive or open ineligible notification content.
- Safety case notifications must be neutral and must not reveal the reporter, evidence, reviewer or internal action rationale.
- Message notifications should be generic by default; message body is fetched only after authenticated conversation authorization.
- Notification history and provider delivery metadata follow the data-rights/retention contract.
- Account deletion must invalidate device endpoints and future delivery after the approved workflow.
- A provider token or notification ID must never be treated as authentication.

## 9. Web and Android parity

Both clients must:
- use the same backend notification list/unread state and preference categories;
- display equivalent safe content and state transitions;
- refresh current server state on open;
- handle stale/deleted/unauthorized events consistently;
- not rely on local-only preferences for server delivery;
- handle permission denied, token rotation, logout, account switch and offline recovery;
- support localization and RTL without altering the semantic meaning of actions.

Browser notifications and Android push may have different platform capabilities, but the backend policy and privacy boundary are shared.

## 10. Required test matrix

Before implementation approval, test:
- event created only after authoritative transaction commits;
- atomic outbox/recovery behavior and no lost event;
- duplicate event, retry and provider duplicate handling;
- recipient mismatch and cross-account notification IDOR;
- stale deep link after decline/withdrawal/block/deletion/suspension;
- hidden-account anti-enumeration and no reporter identity leakage;
- default lock-screen payload contains no personal or message content;
- no tokens, signed URLs, media, identity or private text in payload/logs;
- OS permission denial versus in-app inbox behavior;
- preference enforcement across web and Android;
- mandatory security notices versus optional category controls;
- logout, account switch, token rotation and endpoint revocation;
- provider outage, rate limiting, dead-letter and replay;
- localized payload correctness and RTL;
- deletion and retention of inbox/device endpoint records.

## 11. Decisions required before implementation

1. Push provider(s) and supported web/Android delivery capabilities.
2. Notification event taxonomy and which event categories are mandatory.
3. Default category/channel preferences and legal basis/consent requirements by country.
4. Lock-screen privacy mode and whether any per-user preview exception is permitted.
5. Device/browser endpoint metadata, encryption, rotation and revocation model.
6. Outbox schema/transaction strategy, ordering, deduplication and idempotency key.
7. Retry/backoff, dead-letter, replay and provider outage handling.
8. In-app notification history retention and deletion behavior.
9. Rate limits, abuse controls and user-facing delivery status.
10. Localization/template ownership and emergency service notice rules.
11. Exact safety-case notifications and non-disclosure constraints.
12. Deep-link route registry and current-state authorization contract.

No provider, retry interval, retention period, rate limit or mandatory-category list is assumed.

## 12. Implementation boundary and completion rule

Repository inspection shows that the current `api-v1` exposes only `/me`, `/me/membership-code` and `/me/profile`. No notification preferences, inbox, device endpoint registration, push outbox, provider delivery or notification deep-link authorization routes are implemented in that function.

Until decisions are approved:
- do not add notification/device-token tables or migrations;
- do not add provider SDKs, credentials or push functions;
- do not request OS/browser notification permission;
- do not send push/email messages;
- do not add UI that implies delivery is operational;
- do not store message previews or private data in payloads;
- do not claim web/Android notification parity exists.

This contract is complete only when event taxonomy, preferences, provider, endpoint lifecycle, privacy payload, outbox/retry, retention and country rules are approved, API/ERD/field dictionary agree, and cross-account/stale-event/provider-failure tests pass.
