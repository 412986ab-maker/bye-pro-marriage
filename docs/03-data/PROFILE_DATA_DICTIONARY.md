# PROFILE DATA DICTIONARY & FIELD ACCESS MATRIX
Version: 0.1-draft | Status: design baseline, not a database migration

## 1. Design rules
- Keep legal identity and verification evidence outside the discoverable profile domain.
- Store internal account UUIDs; never use membership codes as credentials.
- Do not collect a field unless its product purpose, sensitivity, visibility, retention and correction path are documented.
- Optional fields remain nullable and must not block account creation unless a documented legal or safety requirement says otherwise.
- No sensitive attribute is inferred from text, photos, location, or behavior.
- Every visibility decision is enforced by the shared backend, never only by hiding UI controls.
- All timestamps are timestamptz in UTC. Country and city references use controlled identifiers, not free-form strings once the geographic catalogue exists.

## 2. Proposed domain boundaries

The mandatory actor/visibility and lifecycle matrix is `PROFILE_VISIBILITY_AND_LIFECYCLE_MATRIX.md`; field rows below remain candidates until they match that matrix.
1. Account/auth: Supabase Auth identity and private application account.
2. Private identity: legal name and age-eligibility result; isolated from profile reads.
3. Marriage profile: user-authored and user-controlled fields intended for approved discovery.
4. Partner preferences: private search criteria; never exposed as another member's profile.
5. Media: private object storage plus metadata and access grants.
6. Consent: purpose/version/time/withdrawal records.
7. Verification: case state and provider references; raw identity documents are not profile fields.

## 3. Candidate field dictionary
| Domain | Field | Required | Sensitivity | Default visibility | Notes |
|---|---|---:|---|---|---|
| Profile | display_name | No | Personal | members only after publication | Not a verified legal name |
| Profile | country_id | No | Personal | members | Controlled country catalogue |
| Profile | city_id | No | Personal | hidden until user chooses | Avoid precise address |
| Profile | marital_status_code | No | Personal | private until explicitly enabled | Country-aware approved vocabulary |
| Profile | education_level_code | No | Personal | private | Optional |
| Profile | occupation_category_id | No | Personal | private | Avoid employer/contact details |
| Profile | biography | No | Personal | private | Length limits, safety moderation |
| Profile | marriage_intentions | No | Personal | private | User-authored, no generated claims |
| Profile | lifestyle_attributes | No | Personal | private | Only explicitly selected values |
| Profile | appearance_attributes | No | Personal | private | Optional; never required for publication |
| Preferences | age_min / age_max | No | Private | private | Validate against legal eligibility policy |
| Preferences | accepted_country_ids | No | Private | private | Many-to-many relation |
| Preferences | accepted_city_ids | No | Private | private | Optional, avoid over-precision |
| Preferences | relocation_willingness | No | Private | private | Controlled enum |
| Preferences | marital_status_codes | No | Private | private | User criteria, not public profile |
| Preferences | education_preferences | No | Private | private | Optional |
| Preferences | lifestyle_preferences | No | Private | private | No sensitive inference |
| Media | photo metadata | System | Personal | private | No public permanent URL |
| Identity | legal_name | Conditional | Highly sensitive | private | Only if legally/operationally necessary |
| Identity | birth_date | Conditional | Highly sensitive | private | Do not expose full date; validate eligibility |
| Verification | provider_case_reference | Conditional | Highly sensitive | private | Minimize; provider-hosted evidence preferred |
| Consent | consent_version / purpose / granted_at | System | Personal | private | Immutable event history; withdrawal supported |

This table is a candidate dictionary, not approval to collect every field. The legal-name, birth-date, marital-status, gender, children, religious, health and other sensitive-field decisions require explicit product/legal review before schema creation.

## 4. Field-level access baseline
Roles:
- visitor: unauthenticated.
- member: authenticated and not blocked/suspended.
- profile_owner: the owner of the record.
- approved_connection: a member with an explicit, current grant.
- moderator: limited case access for an assigned moderation purpose.
- service: narrowly scoped backend operation.

| Data class | Visitor | Member | Owner | Approved connection | Moderator |
|---|---|---|---|---|---|
| Auth credentials/contact | None | None | Auth settings only | None | None |
| Legal identity / DOB | None | None | Own private workflow | None | Only when assigned and necessary |
| Membership code | None | No bulk lookup | Own code | None | Support workflow with audit |
| Draft profile | None | None | Full | None | Only assigned review |
| Published profile fields | None | Explicit discovery projection only | Full | Allowed projection | Only assigned case |
| Partner preferences | None | None | Full | None | None by default |
| Private photo objects | None | None | Own | Only valid grant | Only assigned safety case |
| Verification evidence | None | None | Status/limited outcome | None | Assigned case, least privilege |
| Messages | None | None | Conversation members only | Conversation members only | No routine access |
| Reports / appeals | None | Submitter's own status only | Own report status | None | Assigned case only |
| Audit/security events | None | None | Own user-facing security history only | None | Authorized security role |

Moderator access is not a universal superuser permission. Every exceptional read must be purpose-bound, scoped, logged and reviewable. Routine moderator access to private conversations is prohibited.

## 5. Publication and discovery projection
- Draft and pending-review profiles are never returned by discovery.
- Hidden/suspended profiles are excluded server-side.
- Discovery returns an explicit allowlisted projection, not unrestricted database rows.
- Each field is independently checked against its visibility rule and any relationship grant.
- Block relationships suppress discovery and interactions in both directions.
- Search endpoints are authenticated, rate-limited, paginated, and protected against enumeration.
- Do not reveal whether an undiscoverable account exists.

## 6. Retention schedule — decision framework
No arbitrary final retention period is set in this draft. Before production, each category must receive a jurisdiction-reviewed duration and deletion trigger:
- Auth/contact: provider lifecycle and account closure policy.
- Identity/verification evidence: shortest legally sufficient period; prefer provider-side retention and store only outcome/reference.
- Profile/media: delete or de-identify after account deletion, subject to narrowly documented legal holds.
- Membership code: retain only code + reserved status + timestamps after account deletion; no personal link.
- Reports/moderation/appeals: documented safety/legal purpose, restricted access and scheduled review.
- Audit logs: integrity-protected, minimized and time-limited; exclude secrets and message contents.
- Backups: documented expiry window and restore-time deletion replay procedure.

## 7. Schema acceptance checklist
- [ ] Every field has purpose, type, nullability, sensitivity, visibility, retention and correction semantics.
- [ ] Legal review completed for launch countries and age eligibility.
- [ ] ERD and FK delete behavior approved.
- [ ] RLS matrix implemented and tested with owner, other member, visitor, approved connection and moderator roles.
- [ ] Storage policies and signed URL expiry tested.
- [ ] No raw identity documents or permanent public media URLs.
- [ ] Data export, correction, account deletion and legal-hold flows specified.
- [ ] API contract and error model approved.
- [ ] Negative tests prove unauthorized reads/writes fail.
