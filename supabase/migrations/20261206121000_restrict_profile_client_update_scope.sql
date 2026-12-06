-- Narrow direct client writes to the private display name only.
-- The legacy geography and global visibility columns are retained for owner
-- correction/migration planning, but are no longer writable through PostgREST.
revoke update (country_code, city_name, visibility)
  on table public.user_profiles from authenticated;

-- Match the shared API's D-061 capability gate at the RLS boundary as well.
drop policy if exists "profile owner can update own profile" on public.user_profiles;

create policy "active profile owner can update own profile"
  on public.user_profiles for update
  to authenticated
  using (
    account_id = (select auth.uid())
    and exists (
      select 1
        from public.user_accounts account
       where account.id = user_profiles.account_id
         and account.account_status = 'active'
    )
  )
  with check (
    account_id = (select auth.uid())
    and exists (
      select 1
        from public.user_accounts account
       where account.id = user_profiles.account_id
         and account.account_status = 'active'
    )
  );
