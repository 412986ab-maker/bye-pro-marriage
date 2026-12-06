#!/usr/bin/env bash
set -euo pipefail

DB_URL="${SUPABASE_DB_URL:-postgresql://postgres:postgres@127.0.0.1:54322/postgres}"
MIGRATION_SCOPE="supabase/migrations/20261206152640_restrict_profile_client_update_scope.sql"
ROLLBACK_SCOPE="supabase/rollback/20261206152640_restrict_profile_client_update_scope.down.sql"
MIGRATION_PRIVATE="supabase/migrations/20261206152700_account_capability_helpers_private_schema.sql"
ROLLBACK_PRIVATE="supabase/rollback/20261206152700_account_capability_helpers_private_schema.down.sql"

for file in "$MIGRATION_SCOPE" "$ROLLBACK_SCOPE" "$MIGRATION_PRIVATE" "$ROLLBACK_PRIVATE"; do
  test -s "$file"
done
command -v psql >/dev/null

assert_current_state() {
  psql "$DB_URL" -v ON_ERROR_STOP=1 <<'SQL'
do $$
begin
  if not has_column_privilege('authenticated', 'public.user_profiles', 'display_name', 'UPDATE')
     or has_column_privilege('authenticated', 'public.user_profiles', 'country_code', 'UPDATE')
     or has_column_privilege('authenticated', 'public.user_profiles', 'city_name', 'UPDATE')
     or has_column_privilege('authenticated', 'public.user_profiles', 'visibility', 'UPDATE') then
    raise exception 'profile column grants are incorrect';
  end if;
  if to_regprocedure('app_private.current_account_is_not_closed()') is null
     or to_regprocedure('app_private.current_account_is_active()') is null then
    raise exception 'private account capability functions are missing';
  end if;
  if to_regprocedure('public.current_account_is_not_closed()') is not null
     or to_regprocedure('public.current_account_is_active()') is not null then
    raise exception 'public account capability functions must not exist';
  end if;
  if exists (
    select 1 from pg_proc
     where oid in (
       'app_private.current_account_is_not_closed()'::regprocedure,
       'app_private.current_account_is_active()'::regprocedure
     ) and prosecdef
  ) then
    raise exception 'private account capability functions must use SECURITY INVOKER';
  end if;
  if not exists (
    select 1 from pg_policies where schemaname='public' and tablename='user_profiles'
      and policyname='active profile owner can update own profile'
      and coalesce(qual,'') like '%app_private.current_account_is_active%'
      and coalesce(with_check,'') like '%app_private.current_account_is_active%'
  ) then
    raise exception 'active profile update policy does not use the private helper';
  end if;
  if not exists (
    select 1 from pg_policies where schemaname='public' and tablename='user_profiles'
      and policyname='non-closed profile owner can read own profile'
      and coalesce(qual,'') like '%app_private.current_account_is_not_closed%'
  ) or not exists (
    select 1 from pg_policies where schemaname='public' and tablename='membership_codes'
      and policyname='non-closed membership owner can read own code'
      and coalesce(qual,'') like '%app_private.current_account_is_not_closed%'
  ) then
    raise exception 'non-closed read policies do not use the private helper';
  end if;
  if (
    select count(*) from pg_policies
     where schemaname='storage' and tablename='objects'
       and policyname like 'profile photos owner can %'
       and (coalesce(qual,'') || coalesce(with_check,'')) like '%app_private.current_account_is_active%'
  ) <> 4 then
    raise exception 'all owner-only Storage policies must use the private helper';
  end if;
  if has_schema_privilege('anon','app_private','USAGE')
     or not has_schema_privilege('authenticated','app_private','USAGE') then
    raise exception 'private schema grants are incorrect';
  end if;
end
$$;
SQL
}

assert_scope_migration_state() {
  psql "$DB_URL" -v ON_ERROR_STOP=1 <<'SQL'
do $$
begin
  if to_regnamespace('app_private') is not null then
    raise exception 'private helper schema should not exist before private-schema migration';
  end if;
  if to_regprocedure('public.current_account_is_not_closed()') is null
     or to_regprocedure('public.current_account_is_active()') is null then
    raise exception 'public account capability functions are missing before private-schema migration';
  end if;
  if not exists (
    select 1 from pg_proc
     where oid in (
       'public.current_account_is_not_closed()'::regprocedure,
       'public.current_account_is_active()'::regprocedure
     )
     group by pronamespace
    having bool_and(prosecdef)
  ) then
    raise exception 'pre-private helper functions should match the first migration state';
  end if;
end
$$;
SQL
}

assert_base_state() {
  psql "$DB_URL" -v ON_ERROR_STOP=1 <<'SQL'
do $$
begin
  if not has_column_privilege('authenticated','public.user_profiles','display_name','UPDATE')
     or not has_column_privilege('authenticated','public.user_profiles','country_code','UPDATE')
     or not has_column_privilege('authenticated','public.user_profiles','city_name','UPDATE')
     or not has_column_privilege('authenticated','public.user_profiles','visibility','UPDATE') then
    raise exception 'rollback did not restore the original profile column grants';
  end if;
  if to_regprocedure('public.current_account_is_not_closed()') is not null
     or to_regprocedure('public.current_account_is_active()') is not null
     or to_regnamespace('app_private') is not null then
    raise exception 'rollback left account capability helpers or schema behind';
  end if;
  if not exists (
    select 1 from pg_policies where schemaname='public' and tablename='user_profiles'
      and policyname='profile owner can update own profile'
      and coalesce(qual,'') not like '%account_status%'
  ) then
    raise exception 'rollback did not restore original profile update policy';
  end if;
  if (
    select count(*) from pg_policies
     where schemaname='storage' and tablename='objects'
       and policyname like 'profile photos owner can %'
       and (coalesce(qual,'') || coalesce(with_check,'')) like '%current_account_is_active%'
  ) <> 0 then
    raise exception 'rollback did not restore original owner-only Storage policies';
  end if;
end
$$;
SQL
}

# Verify the latest state, roll back/reapply migration 10, then 9, then restore both.
assert_current_state
psql "$DB_URL" -v ON_ERROR_STOP=1 -f "$ROLLBACK_PRIVATE"
assert_scope_migration_state
psql "$DB_URL" -v ON_ERROR_STOP=1 -f "$MIGRATION_PRIVATE"
assert_current_state

psql "$DB_URL" -v ON_ERROR_STOP=1 -f "$ROLLBACK_SCOPE"
assert_base_state
psql "$DB_URL" -v ON_ERROR_STOP=1 -f "$MIGRATION_SCOPE"
assert_scope_migration_state
psql "$DB_URL" -v ON_ERROR_STOP=1 -f "$MIGRATION_PRIVATE"
assert_current_state

echo "Profile write-scope and private helper migrations rollback/reapply rehearsal passed."
