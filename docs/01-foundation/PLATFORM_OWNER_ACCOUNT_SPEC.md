# PLATFORM OWNER ACCOUNT — SPECIAL IDENTITY & CONTROL PLANE

Version: 1.0-draft  
Date: 2026-12-05  
Status: owner foundation is migrated and tested; the owner account is provisioned in Supabase Preview. Owner client UI, public page endpoint, console and privileged APIs are not deployed.

## 1. Owner account

Initial owner contact email: `ab.alsaleh0@gmail.com`.

This email identifies the intended account during the one-time bootstrap only. It is not a role key, permanent identifier, permission check, or membership-code source.

The authoritative identity is the immutable Supabase Auth UUID stored in `public.platform_owner_registry`. Changing the email on that same Auth account must not change the UUID, owner registry row, role, membership code, owner page, settings, or audit history.

Never grant or remove owner permissions by comparing an incoming email address, JWT email claim, display name, profile field, or membership code.

## 2. Reserved owner membership code

The designated code is:

`MRG-PRO-0000`

Migration `20261205000700_numeric_membership_codes_and_owner_code.sql` reserves this exact code in `membership_codes` as an ownerless tombstone. Ordinary member codes contain digits only, so the member-code generator cannot generate or claim the owner's alphabetic code.

During trusted owner provisioning:
1. The regular random code created at signup for the owner account is detached and permanently reserved.
2. The reserved `MRG-PRO-0000` row is linked to the verified owner account and becomes active.
3. The owner registry and dedicated owner-page record are inserted in the same database transaction.

The distinguished code is an identifier only. It is not a password, OTP, login token, proof of identity, or authorization secret. Support and lookup APIs must still rate-limit access and must not reveal private account details.

## 3. Dedicated official owner page

`platform_owner_public_profile` is separate from `user_profiles` and ordinary matrimonial discovery.

Default title: **مالك ومدير المنصة**.

The future official page is intended to have:
- a unique official-owner presentation and platform identity;
- the reserved membership code;
- a non-purchasable “مالك المنصة” / “الإدارة الرسمية” badge;
- a clear distinction between platform ownership and personal identity verification;
- a dedicated page address and profile layout;
- owner-controlled public title, biography and page visibility, validated by the shared backend.

The owner page must not automatically enter marriage discovery, become eligible for matchmaking, or receive marriage requests. That behavior requires an explicit product decision later. The official role badge confirms platform authority only; it does not certify character, marriage suitability, or every personal claim.

No raw database row is exposed to the website or Android app. A future public page endpoint must return an explicit allowlisted projection, and private owner settings remain server-only.

## 4. Owner console and platform privileges

The detailed control-plane contract, capability matrix, MFA/step-up gates, audit requirements, API route boundaries, public DTO and acceptance tests are maintained in `docs/01-foundation/OWNER_CONTROL_PLANE_SPEC.md`. This document is normative for future implementation; no owner console route or privileged mutation is deployed yet.

The owner console is a distinct protected application area, not merely a differently colored member screen. Its planned control areas include:
- member accounts and account-state operations;
- identity/age verification workflows and review queues;
- reports, moderation decisions and appeals;
- country/city catalogues and supported-language settings;
- platform configuration, feature switches and policy versions;
- notifications, operational health, quality gates and audit history;
- role administration and controlled owner-transfer procedures.

The owner has the platform's highest administrative authority, but sensitive actions remain attributable and auditable. Do not implement a hidden “skip all checks” path. Permanent suspension, deletion, exceptional private-data access and ownership transfer must record an actor, purpose, target, timestamp and reason, with safeguards against accidental or unauthorized changes.

AI signals can prioritize review; they must not independently impose consequential sanctions. Ordinary moderators must not inherit owner capabilities or routine access to private conversations.

## 5. Email change policy

The owner may change the login/contact email at any time through the authenticated account-security workflow.

Required behavior:
1. Require a recent authenticated session and explicit reauthentication to the current email/phone using Supabase Auth nonce; require MFA/AAL2 step-up for the owner before production.
2. Submit the new email through the Supabase Auth email-change flow.
3. Confirm the new address (and any additional confirmation required by the configured Auth policy).
4. Notify the previous address about the change where the provider supports it.
5. Keep the same Auth UUID throughout the change.
6. Do not update, recreate, rotate or detach the owner registry, reserved membership code, owner page, preferences or audit history.
7. Never expose the new email on the public owner page unless the owner separately chooses to publish a contact address.

The initial email is used only to identify and verify the intended Auth account during one-time provisioning. All later authorization checks use the stable account UUID and private owner registry.

## 6. One-time trusted provisioning runbook

Do this only after the intended account has registered and confirmed `ab.alsaleh0@gmail.com` in the actual Supabase Auth project.

First, an authorized operator obtains the Auth UUID for the confirmed account:

~~~sql
select id, email, email_confirmed_at
from auth.users
where lower(email) = lower('ab.alsaleh0@gmail.com')
  and email_confirmed_at is not null;
~~~

The operator must verify the returned account with the owner through a separate trusted channel. Copy the exact UUID, then replace the placeholder below and execute the block once as a trusted database operator. Do not run it through a member-facing API or browser/mobile client.

~~~sql
do $$
declare
  v_owner_id uuid := 'REPLACE_WITH_VERIFIED_AUTH_USER_UUID'::uuid;
begin
  if not exists (
    select 1
    from public.user_accounts ua
    join auth.users au on au.id = ua.id
    where ua.id = v_owner_id
      and lower(au.email) = lower('ab.alsaleh0@gmail.com')
      and au.email_confirmed_at is not null
  ) then
    raise exception 'verified_initial_owner_account_not_found';
  end if;

  if exists (select 1 from public.platform_owner_registry) then
    raise exception 'platform_owner_already_provisioned';
  end if;

  update public.membership_codes
     set account_id = null,
         code_status = 'reserved',
         reserved_at = coalesce(reserved_at, now())
   where account_id = v_owner_id;

  update public.membership_codes
     set account_id = v_owner_id,
         code_status = 'active',
         reserved_at = null
   where code = 'MRG-PRO-0000'
     and account_id is null
     and code_status = 'reserved'
     and reserved_at is not null;

  if not found then
    raise exception 'reserved_platform_owner_code_not_available';
  end if;

  insert into public.platform_owner_registry (account_id)
  values (v_owner_id);

  insert into public.platform_owner_public_profile (owner_account_id)
  values (v_owner_id);
end;
$$;
~~~

The block is atomic: if any step fails, all changes roll back. Confirm afterward that exactly one registry row exists, its UUID matches the intended Auth account, the code `MRG-PRO-0000` is active and linked to that account, and the previous random code is reserved.

Do not put the owner email or UUID in client configuration, source code, screenshots, public documentation, or a public profile response.

## 7. Deletion and transfer

The owner registry references `user_accounts` with `ON DELETE RESTRICT`; normal Auth deletion therefore cannot silently remove the platform owner account. Email change remains allowed because it does not delete or replace the account UUID.

Ownership transfer is not a self-service email change and must never be inferred from a new email address. A future transfer process needs explicit re-authentication, an audited operator-approved transaction, successor verification, code transfer policy, and a recovery plan. Do not create a second owner by inserting another row.

## 8. Current implementation boundary

Implemented in the Supabase Preview project:
- single-row private owner registry keyed by the verified Auth account UUID;
- `MRG-PRO-0000` is active and linked to the owner account;
- the former ordinary code `MRG-5818-0853` is detached and permanently reserved;
- separate owner-page metadata row with the default title **مالك ومدير المنصة**;
- no direct anonymous or authenticated-client table access to owner registry or private owner-page settings;
- service-side access is reserved for a future trusted backend.

The provisioning was executed as a trusted database transaction after confirming the intended Auth account and its email. The verified account UUID is `7c52228c-bd88-4696-ae90-0c19a870c9dc`. This UUID is operationally sensitive and must not be copied into client configuration, public responses or screenshots.

Still not implemented or not verified:
- owner console and public owner page in Next.js/Flutter;
- owner capability resolver and privileged owner API routes;
- append-only audit-event infrastructure and audited ownership transfer;
- mandatory owner MFA/AAL2 and independent recovery;
- hosted Auth email/redirect configuration and end-to-end email-flow verification;
- public owner-page API projection.

The account provisioning is Preview-only. These remaining controls must be completed and tested before production launch. Passing local database tests does not mean the owner account has already been provisioned in a hosted project.
