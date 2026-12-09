# PHASE 2 — PHYSICAL / CONCEPTUAL SCHEMA RECONCILIATION

Version: 0.1-draft  
Date: 2026-12-09  
Status: updated 2026-12-09 after approved Supabase Preview migration and API deployment; reconciliation evidence only; no Production authorization

## 1. Purpose and authority

This document reconciles three different things that must never be conflated:

1. **Physical repository schema** — SQL migrations and Storage policies actually committed on the inspected branch.
2. **Conceptual target model** — candidate entities and relationships in `DATABASE_ERD.md`, field dictionary and domain contracts.
3. **Live hosted schema** — read-only catalog evidence from the configured Supabase Preview project, rechecked on 2026-12-07.

The 2026-12-09 Preview recheck reports six public tables and 13 applied migrations. All 13 repository migrations are now applied on the dedicated Preview project. The three member-block migrations were applied with Supabase-assigned versions `20261209172944`, `20261209173021`, and `20261209173024`; the corresponding repository filenames below use these exact versions so future CLI pushes will skip them. This remains Preview-only evidence and makes no Production claim.

This is a reconciliation record, not a schema freeze approval, implementation instruction, migration, or authorization to collect data.

## 2. Verified migration inventory on this branch

The implementation branch contains 13 SQL migrations, all represented in the dedicated Supabase Preview migration history. The three member-block filenames use the exact timestamps assigned by Supabase when these migrations were successfully applied.

| Migration | Verified responsibility | Resulting physical surface |
|---|---|---|
| `20261205180249_initial_identity_and_profiles.sql` | Initial identity/profile tables, code generator, Auth trigger, RLS and column grants | `user_accounts`, `membership_codes`, `user_profiles` |
| `20261205180251_reserve_membership_codes_on_delete.sql` | Reserve a member code before account deletion | Membership-code lifecycle trigger |
| `20261205180254_harden_membership_code_concurrency.sql` | Collision-safe code allocation | Replaced Auth signup trigger function |
| `20261205180256_bound_membership_code_retries.sql` | Bounded generation/allocation retries | Replaced generator and signup trigger |
| `20261205180301_enforce_identity_data_invariants.sql` | Code format/lifecycle checks and city constraints | Membership-code constraints; city-name length and country dependency |
| `20261205180303_platform_owner_foundation.sql` | Private owner registry and separate owner public-page metadata | `platform_owner_registry`, `platform_owner_public_profile` |
| `20261205180305_numeric_membership_codes_and_owner_code.sql` | Numeric ordinary member codes and reserved `MRG-PRO-0000` exception | Replaced membership-code constraint and generator |
| `20261205180718_private_profile_photo_storage.sql` | Private profile-photo bucket and owner-only object policies | Storage bucket `profile-photos`; not a relational photo metadata table |
| `20261206152640_restrict_profile_client_update_scope.sql` | Revoke legacy direct UPDATE grants and require active account state in the owner profile UPDATE policy | `user_profiles` column grants and RLS update policy; no new table or column |
| `20261206153503_account_capability_helpers_private_schema.sql` | Move account capability RLS helpers into `app_private` as SECURITY INVOKER routines | Private account-status helpers and narrow schema/function grants |
| `20261209172944_member_blocks.sql` | Add active outgoing block-edge table, pair index, RLS and private bilateral boolean predicate | Preview-applied `public.member_blocks` and `app_private.member_pair_is_blocked(uuid)` |
| `20261209173021_member_block_code_visibility.sql` | Intermediate policy to resolve the target's public membership code from an owner's outgoing block | Superseded by the final narrow RPC projection; applied on Preview as an ordered intermediate migration |
| `20261209173024_secure_member_block_rpc_access.sql` | Remove raw member table grants and target-code direct policy; add guarded private list/create/remove routines and authenticated invoker wrappers | Preview-applied own-block RPC boundary; raw block UUIDs remain private |

The last three migrations are now applied to the dedicated hosted Preview project. Their active versions in `supabase_migrations.schema_migrations` are `20261209172944`, `20261209173021`, and `20261209173024`; the repository filenames were aligned to those versions. `public.member_blocks` has RLS enabled and was empty at the post-deployment check. The change is Preview-only; it does not imply Production deployment.

## 3. Physical schema facts extracted from migrations

### 3.1 Relational tables

| Physical table | Key / relation | Relevant fields and constraints | Access boundary |
|---|---|---|---|
| `public.user_accounts` | `id` PK, FK to `auth.users(id)` with cascade | `account_status`: `active`, `restricted`, `suspended`, `closed`; timestamps | RLS enabled; owner SELECT policy; no client write grant |
| `public.membership_codes` | UUID PK; unique nullable `account_id`; unique `code` | Ordinary numeric `MRG-NNNN-NNNN`; owner exception `MRG-PRO-0000`; `active/reserved` consistency; reserved code detached from account | RLS enabled; owner SELECT policy; no client write grant |
| `public.user_profiles` | `account_id` PK/FK to user account with cascade | `display_name`, `country_code`, free-form `city_name`, profile status, global visibility, timestamps; name/city length and city-requires-country checks | RLS enabled; owner SELECT/UPDATE; update grant limited to display name, country, city and visibility |
| `public.platform_owner_registry` | Singleton boolean PK; unique account FK with delete restrict | One privileged owner account and provisioning timestamp | RLS enabled; no anon/authenticated grants; service-role SELECT only |
| `public.platform_owner_public_profile` | Singleton boolean PK; unique owner account FK to registry | Display title, public bio, enabled flag and timestamps | RLS enabled; no anon/authenticated grants; service-role SELECT/UPDATE |

### 3.2 Storage

- Bucket: `profile-photos`.
- Bucket is private, with a 10 MiB file-size limit and JPEG, PNG, WebP and AVIF MIME allowlist.
- Object paths are scoped to the authenticated account UUID in the first folder segment.
- Authenticated owner-only INSERT, SELECT, UPDATE and DELETE policies exist.
- No cross-member read policy, signed-URL delivery workflow, member photo-grant service or relational photo metadata table is created by this migration.
- The bucket policy checks the owner path; it does not by itself prove malware scanning, EXIF removal, moderation, consent, grant expiry or cross-member access safety.

### 3.3 Functions and triggers

The migrations define or replace:
- `generate_membership_code()`;
- `handle_new_auth_user()` and the Auth signup trigger;
- `reserve_membership_code_on_account_delete()`;
- `set_updated_at()` and timestamp triggers for account/profile/owner public-profile records.

The migration chain bounds generation/allocation retries and reserves a member code when the account is deleted. The owner account registry uses UUID identity, not email identity.

### 3.4 Read-only Supabase Preview verification — 2026-12-05

The connected Preview project catalog reports the same five public tables and physical columns described above. All five have RLS enabled. The database migration history contains the same eight versions listed in section 2, in the same order.

The live `pg_policies` inventory confirms:
- `user_accounts`: authenticated owner SELECT only.
- `membership_codes`: authenticated owner SELECT only.
- `user_profiles`: authenticated owner SELECT and UPDATE, with ownership enforced in both `USING` and `WITH CHECK`.
- `platform_owner_registry` and `platform_owner_public_profile`: no row policies are present; RLS is enabled and the repository grants service-role-only access.
- `storage.objects`: four authenticated owner-path policies for INSERT, SELECT, UPDATE and DELETE; no cross-member read policy.

The live `profile-photos` bucket is private, has a 10 MiB limit and allows JPEG, PNG, WebP and AVIF, matching the migration. The inspected trigger inventory also matches the repository design for account deletion reservation and updated-at triggers on accounts, profiles and the owner public profile.

This verification was read-only. No SQL writes, policy changes, migrations, Storage changes or row-content reads were performed. It does not replace a clean local `supabase db reset` replay or a pre-migration recheck.

## 3.5 Column-level Preview baseline captured read-only — 2026-12-05

The following column inventory was queried from `information_schema.columns` in the configured Preview project. It is a point-in-time baseline and must be refreshed before a migration.

| Table | Columns (type; nullability; default where material) |
|---|---|
| `user_accounts` | `id uuid NOT NULL` (Auth user FK); `account_status text NOT NULL DEFAULT 'active'`; `created_at timestamptz NOT NULL DEFAULT now()`; `updated_at timestamptz NOT NULL DEFAULT now()` |
| `membership_codes` | `id uuid NOT NULL DEFAULT gen_random_uuid()`; `account_id uuid NULL`; `code text NOT NULL`; `code_status text NOT NULL DEFAULT 'active'`; `created_at timestamptz NOT NULL DEFAULT now()`; `reserved_at timestamptz NULL` |
| `user_profiles` | `account_id uuid NOT NULL`; `display_name text NULL`; `country_code char(2) NULL`; `city_name text NULL`; `profile_status text NOT NULL DEFAULT 'draft'`; `visibility text NOT NULL DEFAULT 'private'`; `created_at timestamptz NOT NULL DEFAULT now()`; `updated_at timestamptz NOT NULL DEFAULT now()` |
| `platform_owner_registry` | `owner_slot boolean NOT NULL DEFAULT true`; `account_id uuid NOT NULL`; `provisioned_at timestamptz NOT NULL DEFAULT now()` |
| `platform_owner_public_profile` | `owner_slot boolean NOT NULL DEFAULT true`; `owner_account_id uuid NOT NULL`; `display_title text NOT NULL DEFAULT 'مالك ومدير المنصة'`; `public_bio text NULL`; `page_enabled boolean NOT NULL DEFAULT true`; `created_at timestamptz NOT NULL DEFAULT now()`; `updated_at timestamptz NOT NULL DEFAULT now()` |

### Live constraints and grants

- `user_accounts.account_status`: `active | restricted | suspended | closed`; FK to `auth.users(id)`.
- `user_profiles.profile_status`: `draft | pending_review | published | hidden | suspended`; `visibility`: `private | members | approved_connections`.
- `user_profiles.country_code` is nullable and constrained to two uppercase letters; `city_name` is nullable, max 100 trimmed characters, and requires a non-null country when populated. There is no city catalogue FK.
- `membership_codes.code` is unique and constrained to numeric `MRG-NNNN-NNNN` or the reserved owner exception `MRG-PRO-0000`; status/owner/timestamp consistency is checked.
- Owner tables use singleton boolean keys and unique account references; owner deletion is restricted by FK.
- Authenticated grants: account SELECT; membership-code SELECT; profile SELECT plus UPDATE limited to `display_name`, `country_code`, `city_name`, and `visibility`. The matching RLS policies are owner-scoped.
- Owner tables have no authenticated/anon grants or row policies; service role has the intended server access.
- Storage owner-path policy set is four operations (INSERT/SELECT/UPDATE/DELETE), scoped to `auth.uid()`.

The query deliberately did not read member rows, email addresses, Auth UUIDs, identity evidence or private profile content.

## 4. Physical-to-conceptual mapping

| Conceptual domain/entity | Repository physical evidence | Reconciliation status |
|---|---|---|
| Auth identity / account | Supabase Auth plus `user_accounts` | Partial physical foundation exists |
| Membership identifier | `membership_codes` | Physical foundation exists; candidate ERD must preserve numeric format and owner exception |
| Owner authority / official owner page | `platform_owner_registry`, `platform_owner_public_profile` | Physical tables exist but are omitted from the current ERD diagram |
| Member profile header | `user_profiles` | Partial; current fields and states are narrower than target |
| Country catalogue | None | Conceptual only |
| City catalogue | None; profile stores `city_name` text | Conceptual only; migration mapping unresolved |
| Typed profile details / field visibility | None | Conceptual only |
| Partner preferences | None | Conceptual only |
| Private identity / verification cases | None | Conceptual only |
| Consent ledger / audit events | None | Conceptual only |
| Photo metadata / grants | Private Storage bucket only | Conceptual only; no relational metadata or grant rows |
| Publication review / immutable snapshots | None | Conceptual only |
| Discovery projection / search index | None | Conceptual only |
| Marriage requests / request events | None | Conceptual only |
| Conversations / members / messages | None | Conceptual only |
| Blocks / reports / moderation / appeals | None | Conceptual only |
| Notification inbox / preferences / outbox | None | Conceptual only |
| Rights requests / retention jobs / deletion orchestration | None | Conceptual only |

## 5. Reconciliation findings and implementation blockers

### R-001 — The ERD is conceptual, not a complete physical inventory
The existing ERD diagram is a candidate target and correctly labels itself as non-migration design. It omits the two physical owner tables and does not distinguish the private Storage bucket from a future relational `profile_photos` entity. The ERD must show physical inventory separately from the conceptual target.

### R-002 — The schema-freeze inventory is incomplete
The opening physical-schema section of `PHASE2_SCHEMA_FREEZE.md` lists only the three initial tables. It does not include the later owner migrations or the private Storage migration. The verified inventory in this document supersedes that abbreviated inventory for branch-source facts; it does not establish hosted database state.

### R-003 — Geography has a data migration dependency
The current `user_profiles.city_name` is free-form text and is constrained only by length and presence of a country code. The target `city_id` FK and controlled `cities` catalogue do not exist. Do not add the catalogue FK or drop `city_name` until a source, localized catalogue, alias strategy, country mapping, unmatched-value correction flow, backfill, dual-read/write period and rollback are approved.

### R-004 — Profile visibility is currently one global field
The physical `user_profiles.visibility` check allows `private`, `members`, `approved_connections`. The target field-level visibility model is not implemented. Do not interpret the current global value as per-field consent or as permission to publish every profile field.

### R-005 — Lifecycle target exceeds physical constraints
Physical account states are `active/restricted/suspended/closed`; physical profile states are `draft/pending_review/published/hidden/suspended`. Proposed states such as `pending_confirmation`, `closure_pending`, `changes_requested`, `approved_unpublished`, `rejected` and `deletion_pending` are not physical states in this migration chain. Do not expose or persist them as if implemented.

### R-006 — Photo Storage is not photo sharing
The private bucket is an owner-only upload/read foundation. It is not a member-facing photo album, metadata model, consent ledger or cross-member grant mechanism. Do not loosen Storage policies or issue signed URLs to other members before the privacy/media contract and its unresolved decisions are approved.

### R-007 — Owner registry must remain outside member discovery
Owner authority and the official owner-page record are separate from matrimonial member profiles. Their private RLS and service-role-only grants must not be weakened or folded into public discovery. Any future public owner-page projection requires a separate explicit server-side contract.

### R-008 — Hosted schema parity is verified at a point in time; clean local replay passed
The read-only Supabase Preview catalog and migration history matched the eight repository migrations on 2026-12-05, including tables, columns, constraints, RLS policies and Storage bucket configuration. A clean local `supabase db reset` replay, the pgTAP identity/RLS suite and the authenticated Edge Function integration test passed in GitHub Actions run [47568525488](https://github.com/412986ab-maker/bye-pro-marriage/actions/runs/47568525488), commit `0a8669207d51a70a6914a6c82db5c1dc69e4a51e`. This validates the committed migration chain in the CI local stack only; it does not prove Production parity or authorize hosted changes. Do not apply, repair or alter the hosted database during evidence gathering.

## 6. Required canonical ERD structure

The next ERD revision must contain two separately labeled views:

1. **Current physical baseline** — only entities, fields, constraints, triggers, grants and Storage rules established by committed migrations.
2. **Conceptual target** — candidate domains and relationships, each marked design-only and linked to the owning contract.

Every conceptual entity must carry a status marker:
- `implemented` — backed by migration and tests;
- `partial` — only a limited foundation exists;
- `design_only` — no physical schema exists;
- `blocked` — unresolved decision prevents implementation.

No conceptual entity may be promoted to implemented based solely on a Mermaid relationship or a contract document.

## 7. Migration planning gates

Before a Phase 2 migration plan can be reviewed:

- [x] Read-only Supabase Preview catalog and migration history captured and compared with repository migrations on 2026-12-05.
- [x] Clean local migration replay completed successfully in CI run 47568525488; hosted Preview remains a point-in-time read-only comparison.
- [ ] Physical ERD checked against every migration, trigger, grant, RLS policy and Storage policy.
- [ ] Conceptual ERD linked to the approved field dictionary and domain contracts.
- [ ] Country and city catalogue source, localization, update owner and alias strategy approved.
- [ ] Legacy city backfill and unmatched-value handling approved.
- [ ] Field-level visibility and publication policy approved.
- [ ] Account/profile lifecycle representation and compatibility mapping approved.
- [ ] Photo metadata, consent, grant, expiry and revocation model approved.
- [ ] Owner registry/public-page boundary preserved and tested.
- [ ] Retention, deletion, legal hold, backup restore and data residency approved.
- [ ] RLS, Storage, API, lifecycle and negative tests specified.
- [ ] Backward-compatible rollout, client/API compatibility and rollback plan reviewed.
- [ ] Product, privacy/legal, security and engineering approvals recorded.

Until these gates are satisfied, the safe scope remains documentation, source inspection and non-sensitive engineering only.

## 8. Decision-log links

This reconciliation adds or clarifies:
- D-065 — repository physical inventory is migration-derived and distinct from live hosted schema.
- D-066 — ERD must separate physical baseline from conceptual target and mark implementation status.
- D-067 — city catalogue/backfill and legacy free-form city mapping remain blocked.
- D-068 — private owner tables and Storage bucket must appear in the physical inventory without implying public member access.
- D-069 — no Phase 2 migration plan until hosted/local schema parity and rollback evidence are reviewed.

These decisions are governance-only unless explicitly marked otherwise in the decision log. They do not authorize schema or runtime changes.


## 3.6 Applied Preview hardening — profile write boundary (2026-12-06)

A read-only catalog recheck of the dedicated `bye-pro-marriage-preview` project found that authenticated clients still had direct UPDATE grants for `country_code`, `city_name` and the legacy global `visibility` column. The current API accepts only `display_name` for profile writes.

The repository migration `20261206152640_restrict_profile_client_update_scope.sql` was applied to the Preview project after clean local migration replay, pgTAP/RLS tests, authenticated API integration and explicit down/up rollback rehearsal passed in CI.

Post-application read-only verification confirmed:
- Authenticated UPDATE remains available only for `display_name`; UPDATE for country, city and global visibility is revoked.
- Active-account owner profile UPDATE policy is present.
- Non-closed profile and membership-code read policies are present.
- All four private profile-photo Storage policies require an active account.
- Anonymous callers cannot execute the account capability helpers.

The applied migration is recorded in Preview as version `20261206152640`; the repository migration and rollback filenames are aligned to that exact version. This is Preview only, not Production.

## 3.7 Private-schema account capability helpers — follow-up

Supabase security advisors flagged the initial no-argument account capability helpers because they were `SECURITY DEFINER` functions in the exposed `public` schema. A follow-up migration `20261206153503_account_capability_helpers_private_schema.sql` moves them to the non-exposed `app_private` schema and changes them to `SECURITY INVOKER`. The existing authenticated owner SELECT RLS policy on `user_accounts` remains the only account row visible to the helper.

The follow-up migration was applied to the dedicated Preview project and is recorded there as version `20261206153503`. Read-only verification confirmed both helpers exist only in `app_private`, both are `SECURITY INVOKER`, authenticated has only the schema/function privileges needed for RLS evaluation, anon has neither, and all seven profile/membership/Storage policies reference the private helpers. The Supabase advisor no longer reports the two exposed SECURITY DEFINER functions. The migration introduces no member data, Phase 2 domain table, member-facing route, photo-sharing permission or messaging permission. Repository CI/rollback rehearsal remains the final code-chain verification.


## 3.8 Member block storage and guarded RPC boundary — branch-only, CI verified

The selected D-019 block policy has an implementation candidate in the development branch: `public.member_blocks` stores only the active outgoing edge, with blocker UUID, blocked UUID and server-generated creation time. It contains no reason text, attachment, message content or historical block/unblock ledger. Unblocking deletes only the actor's outgoing edge.

The follow-up migration `20261209173024_secure_member_block_rpc_access.sql` revokes direct table privileges from member/anonymous roles and removes the direct membership-code visibility policy. Private `app_private` SECURITY DEFINER functions perform own-list, create and remove operations; public SECURITY INVOKER wrappers expose only public membership code, server timestamp or mutation booleans. Authenticated users cannot read raw block rows or internal account UUIDs through PostgREST.

The API exposes authenticated list/create/remove operations under `/me/blocks`. The account screens show the own outgoing list and allow the owner to unblock. Creating a block from the UI remains tied to a future protected discovery/profile context; a free-form code lookup is not added before anti-enumeration/rate-control infrastructure exists.

Commit `04662cfca90fd20da10cfdabd0994f9d5a4bf927` passed all five GitHub Actions jobs in run [47675148619](https://github.com/412986ab-maker/bye-pro-marriage/actions/runs/47675148619), including clean migration replay, 115 pgTAP/RLS assertions, rollback/reapply rehearsal and authenticated API integration.

These migrations remain branch-only and have not been applied to Preview. The active block edge and private bilateral predicate are not yet consumed by discovery, request, conversation or media endpoints; each future route must check both directions before allowing an interaction. No report-evidence or moderation table is introduced.


## 3.9 Fresh read-only Preview baseline and branch delta — 2026-12-06

A fresh read-only check of the dedicated Supabase Preview project was performed on 2026-12-06. The project was healthy and running PostgreSQL 17.12. No SQL DDL, migration, edge-function deployment, Auth setting or Storage setting was changed during this inspection.

### Hosted Preview migration history

Preview records 10 applied migrations, ending at `20261206153503_account_capability_helpers_private_schema`:

- `20261205180249_initial_identity_and_profiles`
- `20261205180251_reserve_membership_codes_on_delete`
- `20261205180254_harden_membership_code_concurrency`
- `20261205180256_bound_membership_code_retries`
- `20261205180301_enforce_identity_data_invariants`
- `20261205180303_platform_owner_foundation`
- `20261205180305_numeric_membership_codes_and_owner_code`
- `20261205180718_private_profile_photo_storage`
- `20261206152640_restrict_profile_client_update_scope`
- `20261206153503_account_capability_helpers_private_schema`

The current development branch contains 13 migrations. The following three block-domain migrations exist only on the branch and are **not** applied to Preview:

- `20261206154000_member_blocks`
- `20261206154200_member_block_code_visibility`
- `20261206190000_secure_member_block_rpc_access`

The hosted Preview catalog confirms that `public.member_blocks`, `public.member_blocks_list()` and `app_private.member_pair_is_blocked(uuid)` do not exist there. This is the expected branch/Preview delta; do not treat it as accidental drift or apply those migrations without D-069 approval.

### Physical objects and access boundary

The Preview public schema contains five physical tables:

- `user_accounts`
- `membership_codes`
- `user_profiles`
- `platform_owner_registry`
- `platform_owner_public_profile`

The current physical schema still uses a free-form `user_profiles.city_name`, the original constrained profile lifecycle values, and one legacy global `visibility` column. No request, conversation, message, report, verification, photo-grant, notification-outbox or review-snapshot domain tables were found.

Read-only grants inspection confirmed that `anon` has no direct table grants on these member/owner tables. `authenticated` has table-level SELECT grants on `user_accounts`, `user_profiles` and `membership_codes`; it has no direct table grant on either owner table. The owner registry and owner public-profile tables have RLS enabled and intentionally have no member-facing policies. Their Supabase linter `RLS enabled, no policy` informational findings therefore correspond to a locked-down boundary, not public/member read access.

The five-member table RLS policy inventory remains limited to self-account read, non-closed self-profile read, active-owner self-profile update, and non-closed self-membership-code read. The private Storage bucket `profile-photos` is not public, has a 10 MB object limit and allows JPEG, PNG, WebP and AVIF. Its four object policies restrict upload/read/update/delete to the authenticated active account's own folder. No cross-member media grant exists in Preview.

### Current advisor findings

The complete Supabase issue scan returned one security warning: leaked-password protection is disabled. It also returned two informational RLS/no-policy findings for the two private owner tables described above. The warning remains a documented security-hardening item; this repository change did not alter Auth settings or trigger a paid-plan upgrade. Performance and health checks completed.

### D-069 conclusion

The 2026-12-06 read-only Preview check confirms the exact hosted baseline and the three-migration branch delta. It does not close D-069: Production parity has not been inspected, and the Phase 2 field dictionary, jurisdiction-specific retention, ERD, country catalogue, publication/version schema, media-grant schema and lifecycle compatibility gates remain open. The clean local replay and rollback evidence for the 13-migration branch was verified separately in GitHub Actions run [47683250437](https://github.com/412986ab-maker/bye-pro-marriage/actions/runs/47683250437), commit `2b7844a25f1834cccb5acb28eb37249a092daf5e`. No hosted change was made.


## 3.10 Fresh read-only Preview and latest branch CI recheck — 2026-12-07

A further read-only check on 2026-12-07 confirmed that the dedicated `bye-pro-marriage-preview` project is healthy and still records exactly 10 applied migrations, ending at `20261206153503_account_capability_helpers_private_schema`. Its public schema still contains the five tables `user_accounts`, `membership_codes`, `user_profiles`, `platform_owner_registry` and `platform_owner_public_profile`. The three member-block migrations remain absent from Preview. No SQL writes, schema migrations, Edge Function deploys, Auth changes or Storage changes were made.

The exact branch head `d58432fa1ea3a67bbe52ab3c3cd7e85c7d67c570` passed GitHub Actions run [47689140681](https://github.com/412986ab-maker/bye-pro-marriage/actions/runs/47689140681). All five jobs completed successfully:
- `database-tests`: clean local replay of all 13 branch migrations, 117 pgTAP/RLS assertions, down/up rollback and rollback-order rehearsal, authenticated Edge Function integration.
- `api-checks`: Edge Function type-check and all central authorization/policy test suites.
- `web-checks`: web type-check and production build.
- `android-checks`: Flutter analysis and tests.
- `repository-checks`: foundation-file, decision-matrix, country-catalogue, migration and secret checks.

This evidence closes the latest source/CI verification pass only. It does not close D-069: Production parity remains unverified; the branch still differs from Preview by the three member-block migrations; country/catalogue, field dictionary, category retention, publication/version, media-grant, lifecycle and independent approval gates remain open. No hosted change or deployment was made.
