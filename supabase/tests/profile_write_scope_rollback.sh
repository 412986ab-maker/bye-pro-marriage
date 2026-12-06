#!/usr/bin/env bash
set -euo pipefail

DB_URL="${SUPABASE_DB_URL:-postgresql://postgres:postgres@127.0.0.1:54322/postgres}"
MIGRATION="supabase/migrations/20261206121000_restrict_profile_client_update_scope.sql"
ROLLBACK="supabase/rollback/20261206121000_restrict_profile_client_update_scope.down.sql"

test -s "$MIGRATION"
test -s "$ROLLBACK"
command -v psql >/dev/null

assert_new_state() {
  psql "$DB_URL" -v ON_ERROR_STOP=1 <<'SQL'
do $$
begin
  if not has_column_privilege('authenticated', 'public.user_profiles', 'display_name', 'UPDATE')
     or has_column_privilege('authenticated', 'public.user_profiles', 'country_code', 'UPDATE')
     or has_column_privilege('authenticated', 'public.user_profiles', 'city_name', 'UPDATE')
     or has_column_privilege('authenticated', 'public.user_profiles', 'visibility', 'UPDATE') then
    raise exception 'new profile column grants are incorrect';
  end if;
  if not exists (
    select 1 from pg_policies
     where schemaname = 'public'
       and tablename = 'user_profiles'
       and policyname = 'active profile owner can update own profile'
       and coalesce(qual, '') like '%account_status%'
       and coalesce(with_check, '') like '%account_status%'
  ) then
    raise exception 'active-account RLS policy is missing';
  end if;
end
$$;
SQL
}

assert_old_state() {
  psql "$DB_URL" -v ON_ERROR_STOP=1 <<'SQL'
do $$
begin
  if not has_column_privilege('authenticated', 'public.user_profiles', 'display_name', 'UPDATE')
     or not has_column_privilege('authenticated', 'public.user_profiles', 'country_code', 'UPDATE')
     or not has_column_privilege('authenticated', 'public.user_profiles', 'city_name', 'UPDATE')
     or not has_column_privilege('authenticated', 'public.user_profiles', 'visibility', 'UPDATE') then
    raise exception 'rollback did not restore the previous profile column grants';
  end if;
  if not exists (
    select 1 from pg_policies
     where schemaname = 'public'
       and tablename = 'user_profiles'
       and policyname = 'profile owner can update own profile'
       and coalesce(qual, '') not like '%account_status%'
  ) then
    raise exception 'rollback did not restore the previous owner update policy';
  end if;
end
$$;
SQL
}

# Confirm migration state, roll it back, assert the prior state, then re-apply it.
assert_new_state
psql "$DB_URL" -v ON_ERROR_STOP=1 -f "$ROLLBACK"
assert_old_state
psql "$DB_URL" -v ON_ERROR_STOP=1 -f "$MIGRATION"
assert_new_state

echo "Profile write-scope migration rollback/reapply rehearsal passed."
