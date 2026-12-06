-- Rollback for 20261206121000_restrict_profile_client_update_scope.sql.
-- Restore the prior owner-only read/write grants and Storage policies.

drop policy if exists "active profile owner can update own profile" on public.user_profiles;
create policy "profile owner can update own profile"
  on public.user_profiles for update
  to authenticated
  using (account_id = (select auth.uid()))
  with check (account_id = (select auth.uid()));

drop policy if exists "non-closed profile owner can read own profile" on public.user_profiles;
create policy "profile owner can read own profile"
  on public.user_profiles for select
  to authenticated
  using (account_id = (select auth.uid()));

drop policy if exists "non-closed membership owner can read own code" on public.membership_codes;
create policy "membership owner can read own code"
  on public.membership_codes for select
  to authenticated
  using (account_id = (select auth.uid()));

drop policy if exists "profile photos owner can upload" on storage.objects;
create policy "profile photos owner can upload"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'profile-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "profile photos owner can read" on storage.objects;
create policy "profile photos owner can read"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'profile-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "profile photos owner can update" on storage.objects;
create policy "profile photos owner can update"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'profile-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'profile-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "profile photos owner can delete" on storage.objects;
create policy "profile photos owner can delete"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'profile-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

revoke all on function public.current_account_is_not_closed() from public, anon, authenticated;
revoke all on function public.current_account_is_active() from public, anon, authenticated;
drop function if exists public.current_account_is_not_closed();
drop function if exists public.current_account_is_active();

grant update (display_name, country_code, city_name, visibility)
  on table public.user_profiles to authenticated;
