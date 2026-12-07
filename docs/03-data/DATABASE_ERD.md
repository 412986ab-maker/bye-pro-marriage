# DATABASE ERD
الإصدار: 1.1-draft

هذا النموذج يحدد حدود المجالات والعلاقات المقترحة. ليس migration جاهزاً. لا تنشأ الجداول التالية قبل اعتماد قاموس الحقول ومصفوفة الصلاحيات وسياسة الاحتفاظ وعقود API.

## 1. ERD المقترح

~~~mermaid
erDiagram
  AUTH_USER ||--|| USER_ACCOUNT : provisions
  USER_ACCOUNT ||--o| USER_PROFILE : owns
  USER_ACCOUNT ||--o| MEMBERSHIP_CODE : receives
  USER_ACCOUNT ||--o| PRIVATE_IDENTITY_RECORD : controls
  USER_ACCOUNT ||--o| PARTNER_PREFERENCES : configures
  USER_ACCOUNT ||--o{ PROFILE_PHOTO : uploads
  USER_ACCOUNT ||--o{ CONSENT_RECORD : grants
  USER_ACCOUNT ||--o{ VERIFICATION_CASE : requests

  USER_PROFILE ||--o{ PROFILE_ATTRIBUTE : contains
  USER_PROFILE }o--|| COUNTRY : located_in
  USER_PROFILE }o--o| CITY : located_in
  PROFILE_PHOTO ||--o{ PHOTO_ACCESS_GRANT : governed_by
  USER_ACCOUNT ||--o{ PHOTO_ACCESS_GRANT : receives_or_grants

  USER_ACCOUNT ||--o{ MARRIAGE_REQUEST : sends
  USER_ACCOUNT ||--o{ MARRIAGE_REQUEST : receives
  MARRIAGE_REQUEST ||--o{ MARRIAGE_REQUEST_EVENT : records
  MARRIAGE_REQUEST ||--o| CONVERSATION : may_create
  CONVERSATION ||--|{ CONVERSATION_MEMBER : contains
  USER_ACCOUNT ||--o{ CONVERSATION_MEMBER : participates
  CONVERSATION ||--o{ MESSAGE : contains
  USER_ACCOUNT ||--o{ MESSAGE : authors

  USER_ACCOUNT ||--o{ USER_BLOCK : creates
  USER_ACCOUNT ||--o{ REPORT : submits
  REPORT ||--o| MODERATION_CASE : may_open
  MODERATION_CASE ||--o{ MODERATION_ACTION : records
  MODERATION_CASE ||--o{ APPEAL : may_receive
  USER_ACCOUNT ||--o{ AUDIT_EVENT : subject_or_actor
  USER_ACCOUNT ||--o{ NOTIFICATION_EVENT : receives
~~~

## 2. Domain boundaries and invariants

Before authorizing any domain migration, apply `PROFILE_VISIBILITY_AND_LIFECYCLE_MATRIX.md` for state transitions, role scopes, field visibility and negative tests.

### Account and membership
- Auth provider owns credentials and login identities.
- user_accounts is the private application account keyed by Auth UUID.
- `membership_codes` has at most one active code per account and a globally unique code.
- Ordinary member codes use exactly `MRG-NNNN-NNNN`, where each `N` is a decimal digit (`0–9`); example: `MRG-4827-1936`.
- The sole reserved platform-owner exception is `MRG-PRO-0000`; ordinary signup generation cannot produce it.
- On account deletion, the membership code becomes ownerless/reserved; retain only the code and minimum anti-reuse metadata. Never recycle a reserved code.
- Membership code is an identifier only, never an authentication secret, password, OTP, or bearer token.

### Private identity and verification
- private_identity_records is isolated from profile/discovery queries.
- Store age-eligibility outcome and minimal verification references where possible; avoid retaining raw identity-document images.
- verification_cases stores workflow state and provider reference, not public profile fields.
- Only a narrowly scoped verification service can set verified outcomes.

### Profile and preferences
- user_profiles stores publication state and owner-controlled profile summary.
- profile_attributes stores only approved optional attributes with explicit data types; avoid an unbounded JSON blob for fields requiring visibility or validation.
- partner_preferences is private to its owner and matching service; never return it as part of a profile response.
- Country/city use controlled catalog IDs; do not store precise home addresses for discovery.

### Photos and grants
- profile_photos stores object metadata, never public permanent URLs or binary payloads.
- Object storage bucket remains private.
- photo_access_grants must include grantor, grantee, scope, status, created_at, expires_at and revoked_at where the product policy requires explicit approval.
- Every photo read checks ownership or a valid grant, profile state, block state, moderation approval and expiry.
- Deleting/replacing a photo revokes outstanding grants and invalidates future access.

### Requests and conversations
- Marriage requests have sender, recipient, state and timestamps; enforce no self-request and define duplicate-active-request uniqueness.
- Request events are append-oriented history; only the server performs state transitions.
- A conversation can be created only from a valid mutually accepted request.
- Conversation membership is explicit; message reads and writes require current membership.
- Blocks and account/profile suspension are checked on every relevant operation, not only at conversation creation.

### Safety and governance
- Reports, moderation cases, actions and appeals are separate records with restricted roles.
- Admin access is permission-scoped and audited; no blanket moderator access to private conversations.
- Audit events exclude secrets and message contents.
- Consent records retain purpose, notice version, granted/withdrawn timestamps and source context.

## 3. Referential and deletion rules
- Auth deletion cascades operational account/profile data only according to the approved deletion workflow.
- Membership-code tombstone is retained without a personal account link.
- Identity and verification records follow a separate, jurisdiction-reviewed retention policy; do not cascade raw evidence into long-lived tables.
- Reports, appeals and audit records may have justified legal/safety retention; use pseudonymization and restricted access where possible.
- Photo deletion removes storage objects, metadata as policy permits, and all active grants.
- Conversation/message deletion semantics must be explicit before implementation; do not silently erase evidence needed for a valid safety process.

## 4. Constraints to define before migrations
1. One profile per account or multiple profiles (default proposal: one).
2. One permanent membership code per account (implemented in Phase 1).
3. Maximum active marriage requests per sender/recipient pair and resend cooldown.
4. Request expiry and terminal-state behavior.
5. Whether photo access requires a separate explicit grant and its scope/expiry.
6. Which fields are required for publication, if any, by launch jurisdiction.
7. Deletion and retention behavior for reports, messages, verification metadata and backups.
8. Geographic catalogue versioning and country-specific vocabularies.
9. Whether city-level discovery is available in every launch country.
10. Moderator and verification role separation.

## 5. Required gates before next migrations
- Approved field dictionary with purpose, type, nullability, sensitivity and retention.
- Field-level visibility and role matrix enforced server-side.
- Final FK/cardinality/delete behavior.
- RLS positive and negative tests for owner, other member, visitor, approved connection and privileged roles.
- Private Storage policies and signed URL expiry tests.
- Shared API DTOs and state transition contracts.
- CI tests from an empty database.


## 5. Privacy and media grant design gate

The photo, consent and grant relationships in this ERD remain conceptual only and are governed by `PRIVACY_AND_MEDIA_ACCESS_GRANTS_CONTRACT.md`. A `PHOTO_ACCESS_GRANT` must be bound to a grantor, one authenticated grantee, exact media scope, purpose/notice version and current validity/revocation state. Do not infer a grant from a marriage request or conversation.

Storage objects remain private; media metadata never stores permanent public URLs or binary payloads. Any future signed URL is a short-lived bearer capability whose residual access after grant revocation must be explicitly accepted and tested. If immediate revocation is required, use a server authorization-checking media gateway. No ERD relationship here authorizes a migration.

## 6. Physical baseline versus conceptual target (rechecked 2026-12-07)

This ERD is a conceptual target and must not be read as a single inventory of every environment. The migration-derived physical inventory is maintained separately in `PHASE2_SCHEMA_RECONCILIATION.md`.

The read-only Supabase Preview recheck on 2026-12-07 found 10 applied migrations and five public relational tables:
- `user_accounts`, `membership_codes`, `user_profiles`;
- `platform_owner_registry` and `platform_owner_public_profile`;
- private Storage bucket `profile-photos` with owner-only object policies.

The implementation branch contains 13 migrations. Its three member-block migrations are branch-only and are documented separately in section 8; they are not present in Preview. Do not conflate a branch candidate with a hosted table or claim Production parity.

The owner registry and owner public-page metadata are not member-discovery profile records. Preserve their private access boundary. The Storage bucket is not a relational `profile_photos` metadata table and does not implement cross-member photo grants.

All other entities in the conceptual ERD remain design-only unless backed by a migration, tests and an implementation-readiness record. Use the status labels `implemented`, `partial`, `design_only`, and `blocked` in the reconciliation document. See `PHASE2_SCHEMA_RECONCILIATION.md` for the full migration inventory, field mapping and blockers.



## 7. Current physical baseline ERD — verified Preview snapshot

This diagram is intentionally separate from the conceptual target diagram above. It contains only the five relational tables present in the read-only Supabase Preview snapshot rechecked on 2026-12-07; Preview has 10 applied migrations. Storage objects are shown as a non-relational boundary, not as a foreign-key table. The separate 13-migration branch candidate is not represented in this hosted snapshot.

```mermaid
erDiagram
    AUTH_USERS ||--o| USER_ACCOUNTS : "id"
    USER_ACCOUNTS ||--o| USER_PROFILES : "account_id"
    USER_ACCOUNTS ||--o| MEMBERSHIP_CODES : "account_id nullable"
    USER_ACCOUNTS ||--o| PLATFORM_OWNER_REGISTRY : "account_id unique"
    PLATFORM_OWNER_REGISTRY ||--o| PLATFORM_OWNER_PUBLIC_PROFILE : "owner_account_id"

    AUTH_USERS {
        uuid id PK
    }
    USER_ACCOUNTS {
        uuid id PK_FK
        text account_status
        timestamptz created_at
        timestamptz updated_at
    }
    MEMBERSHIP_CODES {
        uuid id PK
        uuid account_id FK_UQ_NULL
        text code UQ
        text code_status
        timestamptz created_at
        timestamptz reserved_at_NULL
    }
    USER_PROFILES {
        uuid account_id PK_FK
        text display_name_NULL
        char2 country_code_NULL
        text city_name_NULL
        text profile_status
        text visibility
        timestamptz created_at
        timestamptz updated_at
    }
    PLATFORM_OWNER_REGISTRY {
        boolean owner_slot PK
        uuid account_id FK_UQ
        timestamptz provisioned_at
    }
    PLATFORM_OWNER_PUBLIC_PROFILE {
        boolean owner_slot PK
        uuid owner_account_id FK_UQ
        text display_title
        text public_bio_NULL
        boolean page_enabled
        timestamptz created_at
        timestamptz updated_at
    }
```

**Storage boundary (not a relational entity):** private bucket `profile-photos`; object path begins with the authenticated account UUID; owner-only INSERT/SELECT/UPDATE/DELETE policies. No member-to-member grant or signed-URL workflow exists.

The owner registry/public-page relationship is private server-side infrastructure and is not a member-discovery relationship. The conceptual entities in sections 1–6 remain design-only unless separately backed by reviewed migrations and tests. The authoritative field and constraint snapshot is in `PHASE2_SCHEMA_RECONCILIATION.md`.


## 8. Branch-only member-block schema candidate — not deployed to Preview

The implementation branch contains three additional member-block migrations that are not applied to Preview:
- `20261206154000_member_blocks.sql` creates the active outgoing block-edge table and private bilateral boolean predicate.
- `20261206154200_member_block_code_visibility.sql` was an intermediate target-code visibility policy; the final branch migration below removes that direct visibility path.
- `20261206190000_secure_member_block_rpc_access.sql` removes raw member table grants and replaces direct code visibility with narrow private routines and authenticated SECURITY INVOKER RPC wrappers.

The resulting branch-only relational shape is:

```mermaid
erDiagram
    USER_ACCOUNTS ||--o{ MEMBER_BLOCKS : initiates
    USER_ACCOUNTS ||--o{ MEMBER_BLOCKS : is_target_of

    MEMBER_BLOCKS {
        uuid blocker_account_id PK_FK
        uuid blocked_account_id PK_FK
        timestamptz created_at
    }
```

The pair of account IDs is the composite primary key. The table stores active edges only; it contains no reason, message content or historical unblock ledger. Authenticated member clients cannot read or mutate its raw rows. The own-block API returns only the target's public membership code and server timestamp. The private bilateral predicate returns a boolean and is not yet consumed by discovery, request, conversation, messaging or media routes.

This is a branch-source inventory, not a Preview/Production deployment or permission to apply migrations. D-069 and the environment-specific migration gates remain in force.