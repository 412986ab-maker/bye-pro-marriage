# PRIVACY, FIELD VISIBILITY & MEDIA ACCESS GRANTS CONTRACT

Version: 0.1-draft  
Date: 2026-12-05  
Status: normative design contract; no migration, endpoint, UI, consent capture, media grant or feature enablement  
Applies to: shared backend, Next.js web, Flutter Android, Supabase Storage and authorized operations

## 1. Purpose and authority

Define one server-authoritative model for member privacy, field-level visibility, photo access, explicit grants, consent withdrawal, media delivery and deletion. The same rules apply to web and Android.

Read with:
- `PHASE2_FIELD_DICTIONARY.md`
- `PROFILE_VISIBILITY_AND_LIFECYCLE_MATRIX.md`
- `PROFILE_PUBLICATION_AND_DISCOVERY_CONTRACT.md`
- `IDENTITY_AND_AGE_VERIFICATION_CONTRACT.md`
- `SAFETY_REPORTS_BLOCKS_AND_MODERATION_CONTRACT.md`
- `MARRIAGE_REQUEST_AND_CONVERSATION_CONTRACT.md`
- `PROFILE_PREFERENCES_PRIVACY_SPEC.md`
- `DATABASE_ERD.md`
- `PHASE2_SCHEMA_FREEZE.md`
- `ACCESS_CONTROL_MATRIX.md`
- `COUNTRY_LAUNCH_READINESS_GATE.md`
- `DECISION_LOG.md`

This contract is design-only. It does not approve any new field, consent record, media grant, storage policy, API route, retention period or country feature.

## 2. Non-negotiable privacy rules

1. Private is the default audience for every profile field and media object unless a field-specific approved policy explicitly says otherwise.
2. Profile publication is not blanket consent to disclose all profile fields, photos, metadata or later edits.
3. The owner controls each field's audience and each photo's sharing decision independently, subject to mandatory legal, safety and country gates.
4. A marriage request, its acceptance, conversation creation or message exchange does not automatically grant photo access or broaden field visibility.
5. A photo grant is explicit, specific to the authenticated recipient and selected media, purpose-limited, and independently revocable.
6. No public bucket, permanent public media URL, predictable public path or unauthenticated media endpoint is permitted.
7. Hiding a button, obscuring an object key or filtering a client response is not authorization. Every media and field read is checked server-side.
8. Every response is a purpose-built allowlist. Do not return raw database rows, storage metadata, private preferences, internal IDs or consent evidence unless the caller is authorized for that exact purpose.
9. The server derives actor identity from the validated JWT. A client cannot nominate the owner, recipient, grantor, account or verification outcome.
10. Blocks, account restrictions, profile lifecycle, country/feature policy, consent, media moderation status and grant validity are re-evaluated at access time.
11. A grant does not create permission to access unrelated profile fields, other photos, private preferences, identity evidence, reports or conversations.
12. No consent or grant is inferred from silence, account creation, profile publication, a paid status, or a mutual marriage-request state.
13. No retention duration, link TTL, grant expiry, rate limit or legal deadline is invented here.

## 3. Data classification and field-level audience

Each proposed profile field must be classified in the field dictionary and have an explicit audience rule. Conceptual audiences:
- `owner_only`: the account owner and narrowly authorized system processes for their purpose;
- `published_members`: eligible authenticated members only, and only when the profile is published and every discovery gate passes;
- `specific_grantee`: a specific authenticated member with a current, explicit grant for that field/resource;
- `case_scoped`: an assigned and authorized reviewer only for the relevant case;
- `never_member_visible`: identity evidence, full date of birth, contact credentials, partner preferences, private notes, risk signals, audit records, provider payloads and other explicitly excluded data.

These are conceptual policy labels, not approved database enum values. The final field dictionary must define the audience, sensitivity, writer, purpose, country gate, DTO projection, retention/deletion and correction path for every field.

A broad profile audience never overrides a narrower field-level audience. A hidden profile is not discoverable even if an individual field is marked for members. A field marked private remains private after publication.

## 4. Member privacy controls

The member privacy experience must eventually provide a clear way to:
- see the audience currently selected for each supported field;
- change an audience only among options permitted for that field and country;
- see which specific members currently hold media grants, and which media are included;
- grant access to selected photos for a selected member;
- revoke an existing grant;
- understand that revocation prevents future authorization but cannot retrieve a copy or screenshot already made by a recipient;
- request correction, export or deletion under the approved data-rights workflow.

The server validates every change. Client-provided audience labels, consent timestamps, grant status, owner IDs and reviewer flags are untrusted. A change that would expose a previously private field requires a clear, affirmative owner action and a record of the applicable notice/purpose version where consent is the legal/product basis.

No preselected broad audience, dark pattern, bundled consent or forced photo sharing is permitted. Refusal to share optional photos must not itself prevent account creation or profile publication unless a separately approved legal/product rule establishes a narrow necessity.

## 5. Photo lifecycle and eligibility

A media object must be considered unavailable to other members unless all required gates pass:
- authenticated caller is eligible for the relevant country and feature;
- owner account is active and profile/media is in a permitted lifecycle state;
- photo belongs to the owner and the storage object is correctly bound to its metadata record;
- upload has passed actual file-type, size, checksum and security validation;
- required moderation/content review is complete and approved;
- owner has explicitly selected the applicable sharing audience or issued a specific grant;
- grant is current, not revoked, not expired under its approved policy and matches the requested photo and recipient;
- no block exists in either direction;
- neither account has a relevant restriction or suspension;
- the current country/feature policy permits the operation.

Unknown, pending, rejected, deleted, quarantined, expired, mismatched or unavailable required states deny access. Do not return a placeholder URL that can bypass the gate.

A photo can be approved for storage but not for member viewing. Moderation approval is not owner consent. Owner consent is not moderation approval.

## 6. Explicit photo grants

The future grant workflow must:
- derive the grantor from the authenticated JWT and require that the grantor owns every selected photo;
- resolve the grantee as an authenticated, eligible member without revealing hidden-account existence;
- let the owner select the exact photos/resources being shared;
- state the purpose and audience in plain language before the owner confirms;
- record the affirmative action and applicable notice/purpose version;
- bind the grant to one grantor, one grantee, an explicit resource scope and the policy version;
- use server-generated identifiers and timestamps;
- prevent the grantee or any other client from creating, extending, editing or revoking a grant on the owner's behalf;
- make retries idempotent and prevent duplicate/conflicting active grants;
- return a safe receipt to the grantor and only the minimum access indication to the grantee;
- never expose another member's grant history, private notes or consent evidence.

The grant scope must not silently expand when the owner uploads new photos, changes albums, replaces an image or edits the profile. A new resource requires a new explicit grant unless a future separately approved policy defines a clearly bounded collection scope.

Grant expiry, maximum scope, renewal, re-sharing and whether a recipient may save a copy remain open decisions. Until approved, do not invent a duration or imply copy prevention.

## 7. Revocation, replacement and deletion

The owner must be able to revoke a grant. Revocation is server-authoritative and prevents future authorization after the revocation transaction commits.

On revocation, block, account restriction, photo deletion/replacement, moderation hold, profile hiding/suspension or country-policy denial, every subsequent media authorization must re-evaluate the state and deny access where required.

Important delivery limitation:
- A signed object URL is a bearer capability until it expires. Revoking the database grant does not necessarily invalidate a URL already issued by the storage service.
- If policy requires immediate revocation, use an authenticated media gateway/proxy that re-checks authorization on each read, or another delivery mechanism with equivalent revocation guarantees.
- If signed URLs are approved, their maximum TTL, cache behavior, leak response and revocation residual window must be explicitly decided and tested. Never store them as permanent records or expose them in analytics/logs.

Deleting or replacing a photo must invalidate future grants to the old object and prevent the old storage key from being reused. Deletion must coordinate metadata, object storage, derivatives/thumbnails, caches, backups and any valid legal hold. Do not promise erasure from a recipient's downloaded copy or screenshot.

## 8. Secure storage and media delivery

The existing repository migration creates a private `profile-photos` bucket with owner-folder Storage RLS for upload/read/update/delete. This is the current source baseline, not a cross-member sharing implementation.

Required future controls:
- Keep the bucket private; never enable public access to simplify display.
- Keep object keys opaque and server-generated; never trust client paths or filenames as authorization.
- Validate the first path segment against the authenticated owner for owner operations and bind the full object key to the metadata record.
- Do not grant broad authenticated SELECT on `storage.objects` to enable recipient viewing.
- A privileged server-side signing/proxy component must independently verify JWT identity, grantor/grantee, exact photo, consent, moderation, profile lifecycle, blocks, restrictions and country gates before delivery.
- Service-role or storage-signing secrets must never reach web or Android clients.
- Responses use private/no-store cache policy unless a separately reviewed cache model proves revocation and privacy safety.
- Strip EXIF/GPS metadata from served derivatives unless a narrowly approved use requires it; never expose capture location by default.
- Create safe derivatives/thumbnails in a controlled pipeline; never let an unreviewed original become publicly retrievable.
- Apply upload limits and content-type allowlists at the server/storage boundary, and inspect actual bytes rather than trusting client MIME or extension.
- Prevent path traversal, object substitution, cross-account IDOR, content-type spoofing, oversized payload and decompression/resource-exhaustion attacks.
- Do not log signed URLs, access tokens, raw object keys where they are sensitive, or private image data.

## 9. Field and media access by actor

| Actor | Profile fields | Photos/media | Consent/grant metadata |
|---|---|---|---|
| Visitor | Public landing/policy content only; no member profile by default | None | None |
| Owner | Full own profile/privacy settings | Own media, including pending items through owner route | Own grants/receipts |
| Eligible member | Only fields permitted by published projection | Only explicitly shared media for that member | Minimal indication needed to use access; no owner's private history |
| Specific grantee | Only fields in the exact grant, if field grants are separately approved | Only selected resources in a current grant | No raw consent evidence or other grants |
| Assigned moderator | Minimum case evidence under separate case authorization | Only evidence specifically assigned to the case; not routine profile galleries | Case-relevant audit only |
| Support | Safe account/workflow status | No private media | No grant details except safe support status |
| Platform owner | Operational metadata through explicit owner capability | No routine private media access | No blanket consent/grant access |
| System service | Narrow purpose-bound access | Only objects required for its documented operation | Minimum processing metadata |

No role gains broad access merely because it is called admin, moderator, support or owner. Every exceptional access must be purpose-bound, case-scoped where relevant, time-limited, attributable and audited.

## 10. Consent and audit record boundaries

If consent records are approved, they must preserve only the minimum evidence needed to demonstrate:
- which authenticated member acted;
- which specific purpose, resource scope and notice/policy version was presented;
- the affirmative action and server timestamp;
- the channel/client context needed for integrity and dispute review;
- withdrawal/revocation time and the resulting server state.

Do not store raw biometric data, identity documents, full request payloads, screenshots of consent screens or unnecessary device fingerprints as consent evidence. A consent record is not itself an access grant; the current grant and all current policy gates must still be checked.

Audit events must not contain image bytes, signed URLs, access tokens, private message contents, full identity data or unredacted provider payloads. Audit access is restricted and retention remains country-specific/open.

## 11. Relationship to requests, conversations and safety

- Acceptance of a marriage request permits only the conversation behavior defined in the request/conversation contract. It does not create a photo grant.
- A message such as "send me your photos" is not a machine-verifiable grant.
- The owner must use a distinct affirmative sharing action for selected media.
- A block prevents new media authorization and denies subsequent access under the block policy. The behavior for already issued signed URLs follows the delivery limitations in section 7.
- Reports or moderation cases do not automatically grant moderators access to galleries or identity media.
- A safety reviewer may access only evidence specifically authorized for their assigned case; this does not permit browsing unrelated photos.
- Profile hiding, suspension, deletion or country-feature disablement must be reflected in every future field/media authorization.

## 12. Privacy and security test matrix

Before implementation approval, test:
- private-by-default for every field and media item;
- owner can access own media while another authenticated member cannot access it directly;
- no public/anonymous access, public bucket URL or guessed storage key access;
- member A cannot use member B's object key, photo ID, grant ID or signed URL request;
- grantor must own every selected photo; grantee cannot self-grant or change scope;
- request acceptance and conversation creation do not grant photo access;
- grant is bound to exact recipient and exact media; newly uploaded photos are not added;
- revoked, expired, deleted, replaced, quarantined or moderated media denies subsequent reads;
- block in either direction, account restriction, profile suspension and country gate deny access;
- stale cursors, cached DTOs, retries and concurrent grant/revoke/read races;
- signed URL leakage, TTL boundary, cache-control and residual access after revocation; or proxy authorization on every read;
- original image EXIF/GPS leakage and derivative/original separation;
- upload MIME spoofing, malformed images, path traversal, oversized file and object substitution;
- no private fields, preferences, grants, object keys or consent records in discovery/member DTOs;
- moderator/support/owner role cannot access unrelated private media;
- consent withdrawal, account deletion, backup restore and legal-hold interactions;
- web and Android use identical server authorization decisions.

## 13. Decisions required before implementation

The following remain explicit blockers:
1. Which profile fields may be shown to all eligible members, which stay private and which may be shared with a specific member.
2. Whether a photo grant is per-photo only or whether a narrowly bounded album/collection scope is permitted.
3. Whether grant expiry is mandatory, and the approved maximum lifetime/renewal rules.
4. Whether a grant can be revoked at any time and any legally required exceptions.
5. Whether media delivery uses a short-lived signed URL or an authenticated proxy requiring authorization on every read.
6. If signed URLs are used, maximum TTL, caching behavior and accepted post-revocation exposure window.
7. Whether a grantee may download/save media and the exact user notice; no technical design can prevent screenshots or external capture.
8. Whether accepted marriage requests affect any non-photo field visibility; photo access remains separate unless explicitly decided otherwise.
9. Required consent evidence, notice versions, localization and withdrawal behavior by country.
10. Image moderation, malware/content scanning, derivative generation and operational ownership.
11. Retention/deletion of originals, derivatives, thumbnails, storage backups, access/audit events and legal holds by country.
12. Data residency and cross-border processing/storage approval.
13. Whether moderator case evidence may include a photo and the exact assignment/approval process.
14. Member export/correction/deletion behavior and response to previously issued media capabilities.

No TTL, retention period, album semantics, download permission or country rule is assumed by this contract.

## 14. Implementation boundary and completion rule

Repository inspection confirms that the existing `profile-photos` bucket is private and the current Storage RLS allows owner-folder operations only. The current `api-v1` implementation has no cross-member photo grant, consent, signed-media or proxy-delivery route. No approved media metadata/grant tables or photo-sharing workflow are implemented.

Until the decisions above are approved and reconciled:
- do not create media metadata/grant/consent migrations;
- do not add cross-member Storage SELECT policies;
- do not enable public bucket access;
- do not add signing, proxy, grant or consent endpoints;
- do not add UI that implies sharing is operational;
- do not treat marriage-request acceptance as photo consent;
- do not collect additional privacy/consent data.

This contract is complete only when field-level audiences are approved, grant and revocation semantics are decided, storage delivery is proven secure under revocation, country/retention/residency approvals are evidenced, field dictionary/ERD/OpenAPI match the approved design, and positive/negative cross-account tests pass from a clean environment.


## 15. Retention and deletion dependency

Photo originals, derivatives, thumbnails, grant/consent metadata, access events, caches and backups must follow `DATA_RIGHTS_RETENTION_AND_DELETION_CONTRACT.md`. Deleting a grant or account does not by itself prove all media copies have been deleted. Retention, legal hold, provider deletion and restore replay remain blockers until approved by country and data category.


## 16. Consent ledger and audit dependency

Explicit media grants and revocations must be represented consistently with `../04-security/AUDIT_AND_CONSENT_LEDGER_CONTRACT.md`. A consent record is not sufficient authorization by itself; every media read still re-evaluates the current grant and all policy gates. Grant, revoke and exceptional media access events require purpose-limited audit coverage without logging URLs, object secrets or image content.



## 17. Selected member-controlled visibility and photo-sharing defaults — D-021 / D-034 (2026-12-06)

### Field visibility (D-034)
- Every eligible profile field has its own audience setting; private is the default.
- The controlled audience choices are: private; verified eligible members; or a member with whom the owner has a mutually accepted marriage request. A field may expose only the subset explicitly allowed by its field-dictionary classification.
- Identity documents, full birth date, contact details, credentials, reports, risk signals, moderation notes and internal/system fields are never exposed to other members. No setting can override this deny-list.
- Changing an audience affects future reads immediately after server authorization state is updated; cached projections must be invalidated or re-authorized.

### Photo grants (D-021)
- Photos are private by default. The owner selects exact photo resources and exact recipients and confirms a separate explicit grant.
- A grant expires 7 days after creation and may be revoked at any time. Revocation must prevent new reads immediately; therefore delivery must use a per-read authorization proxy or equivalent mechanism, not a long-lived signed URL that remains usable after revocation.
- In-product downloading is disabled. The platform cannot guarantee prevention of screenshots, screen capture or copying after an authorized display; explain this limitation to members.
- A marriage request, acceptance or conversation does not grant photo access. Replacing or deleting a photo invalidates grants to the old resource.

These defaults are product policy only. The current private owner-only Storage policy remains unchanged. Do not enable cross-member access until delivery, consent, audit, retention, country and negative cross-account tests are complete.
