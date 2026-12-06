-- Move account capability helpers out of the exposed public API schema.
-- SECURITY INVOKER is sufficient: authenticated owners can read only their own
-- user_accounts row under the existing RLS policy. The helper accepts no IDs.
create schema if not exists app_private;

revoke all on schema app_private from public, anon, authenticated;
grant usage on schema app_private to authenticated;

create or replace function app_private.current_account_is_not_closed()
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select exists (
    select 1
      from public.user_accounts account
     where account.id = (select auth.uid())
       and account.account_status in ('active', 'restricted', 'suspended')
  );
$$;

create or replace function app_private.current_account_is_active()
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select exists (
    select 1
      from public.user_accounts account
     where account.id = (select auth.uid())
       and account.account_status = 'active'
  );
$$;

revoke all on function app_private.current_account_is_not_closed() from public, anon, authenticated;
revoke all on function app_private.current_account_is_active() from public, anon, authenticated;
grant execute on function app_private.current_account_is_not_closed() to authenticated;
grant execute on function app_private.current_account_is_active() to authenticated;

drop policy if exists "non-closed profile owner can read own profile" on public.user_profiles;
create policy "non-closed profile owner can read own profile"
  on public.user_profiles for select
  to authenticated
  using (
    account_id = (select auth.uid())
    and (select app_private.current_account_is_not_closed())
  );

drop policy if exists "non-closed membership owner can read own code" on public.membership_codes;
create policy "non-closed membership owner can read own code"
  on public.membership_codes for select
  to authenticated
  using (
    account_id = (select auth.uid())
    and (select app_private.current_account_is_not_closed())
  );

drop policy if exists "active profile owner can update own profile" on public.user_profiles;
create policy "active profile owner can update own profile"
  on public.user_profiles for update
  to authenticated
  using (
    account_id = (select auth.uid())
    and (select app_private.current_account_is_active())
  )
  with check (
    account_id = (select auth.uid())
    and (select app_private.current_account_is_active())
  );

drop policy if exists "profile photos owner can upload" on storage.objects;
create policy "profile photos owner can upload"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'profile-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select app_private.current_account_is_active())
  );

drop policy if exists "profile photos owner can read" on storage.objects;
create policy "profile photos owner can read"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'profile-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select app_private.current_account_is_active())
  );

drop policy if exists "profile photos owner can update" on storage.objects;
create policy "profile photos owner can update"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'profile-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select app_private.current_account_is_active())
  )
  with check (
    bucket_id = 'profile-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select app_private.current_account_is_active())
  );

drop policy if exists "profile photos owner can delete" on storage.objects;
create policy "profile photos owner can delete"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'profile-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select app_private.current_account_is_active())
  );

-- No active policy references these public RPCs after the replacements above.
revoke all on function public.current_account_is_not_closed() from public, anon, authenticated;
revoke all on function public.current_account_is_active() from public, anon, authenticated;
drop function public.current_account_is_not_closed();
drop function public.current_account_is_active();
