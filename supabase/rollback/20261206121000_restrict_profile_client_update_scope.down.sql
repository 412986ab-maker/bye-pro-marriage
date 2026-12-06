-- Rollback for 20261206121000_restrict_profile_client_update_scope.sql.
-- Restores the prior owner-only write surface and owner update policy.
drop policy if exists "active profile owner can update own profile" on public.user_profiles;

create policy "profile owner can update own profile"
  on public.user_profiles for update
  to authenticated
  using (account_id = (select auth.uid()))
  with check (account_id = (select auth.uid()));

grant update (display_name, country_code, city_name, visibility)
  on table public.user_profiles to authenticated;
