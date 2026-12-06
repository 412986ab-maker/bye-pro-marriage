-- Restore the preceding public helper implementation for emergency rollback.
create or replace function public.current_account_is_not_closed()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
      from public.user_accounts account
     where account.id = (select auth.uid())
       and account.account_status in ('active', 'restricted', 'suspended')
  );
$$;

create or replace function public.current_account_is_active()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
      from public.user_accounts account
     where account.id = (select auth.uid())
       and account.account_status = 'active'
  );
$$;

revoke all on function public.current_account_is_not_closed() from public, anon, authenticated;
revoke all on function public.current_account_is_active() from public, anon, authenticated;
grant execute on function public.current_account_is_not_closed() to authenticated;
grant execute on function public.current_account_is_active() to authenticated;

drop policy if exists "non-closed profile owner can read own profile" on public.user_profiles;
create policy "non-closed profile owner can read own profile"
  on public.user_profiles for select
  to authenticated
  using (
    account_id = (select auth.uid())
    and (select public.current_account_is_not_closed())
  );

drop policy if exists "non-closed membership owner can read own code" on public.membership_codes;
create policy "non-closed membership owner can read own code"
  on public.membership_codes for select
  to authenticated
  using (
    account_id = (select auth.uid())
    and (select public.current_account_is_not_closed())
  );

drop policy if exists "active profile owner can update own profile" on public.user_profiles;
create policy "active profile owner can update own profile"
  on public.user_profiles for update
  to authenticated
  using (
    account_id = (select auth.uid())
    and (select public.current_account_is_active())
  )
  with check (
    account_id = (select auth.uid())
    and (select public.current_account_is_active())
  );

drop policy if exists "profile photos owner can upload" on storage.objects;
create policy "profile photos owner can upload"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'profile-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select public.current_account_is_active())
  );

drop policy if exists "profile photos owner can read" on storage.objects;
create policy "profile photos owner can read"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'profile-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select public.current_account_is_active())
  );

drop policy if exists "profile photos owner can update" on storage.objects;
create policy "profile photos owner can update"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'profile-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select public.current_account_is_active())
  )
  with check (
    bucket_id = 'profile-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select public.current_account_is_active())
  );

drop policy if exists "profile photos owner can delete" on storage.objects;
create policy "profile photos owner can delete"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'profile-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select public.current_account_is_active())
  );

drop function if exists app_private.current_account_is_not_closed();
drop function if exists app_private.current_account_is_active();
drop schema if exists app_private;
