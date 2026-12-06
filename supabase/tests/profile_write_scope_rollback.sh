#!/usr/bin/env bash
set -euo pipefail

DB_URL="${SUPABASE_DB_URL:-postgresql://postgres:postgres@127.0.0.1:54322/postgres}"
MIGRATION_SCOPE="supabase/migrations/20261206152640_restrict_profile_client_update_scope.sql"
ROLLBACK_SCOPE="supabase/rollback/20261206152640_restrict_profile_client_update_scope.down.sql"
MIGRATION_PRIVATE="supabase/migrations/20261206153503_account_capability_helpers_private_schema.sql"
ROLLBACK_PRIVATE="supabase/rollback/20261206153503_account_capability_helpers_private_schema.down.sql"
MIGRATION_BLOCKS="supabase/migrations/20261206154000_member_blocks.sql"
ROLLBACK_BLOCKS="supabase/rollback/20261206154000_member_blocks.down.sql"
MIGRATION_BLOCK_CODES="supabase/migrations/20261206154200_member_block_code_visibility.sql"
ROLLBACK_BLOCK_CODES="supabase/rollback/20261206154200_member_block_code_visibility.down.sql"

for file in "$MIGRATION_SCOPE" "$ROLLBACK_SCOPE" "$MIGRATION_PRIVATE" "$ROLLBACK_PRIVATE" "$MIGRATION_BLOCKS" "$ROLLBACK_BLOCKS" "$MIGRATION_BLOCK_CODES" "$ROLLBACK_BLOCK_CODES"; do
  test -s "$file"
done
command -v psql >/dev/null

assert_profile_private_state() {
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

assert_current_state() {
  assert_profile_private_state
  psql "$DB_URL" -v ON_ERROR_STOP=1 <<'SQL'
do $$
begin
  if to_regclass('public.member_blocks') is null then
    raise exception 'member_blocks table is missing';
  end if;
  if to_regprocedure('app_private.member_pair_is_blocked(uuid)') is null
     or to_regprocedure('public.member_pair_is_blocked(uuid)') is not null then
    raise exception 'private bilateral block-check function is missing or publicly exposed';
  end if;
  if not (select prosecdef from pg_proc
    where oid='app_private.member_pair_is_blocked(uuid)'::regprocedure) then
    raise exception 'private bilateral block-check function must use SECURITY DEFINER';
  end if;
  if not (select relrowsecurity from pg_class where oid='public.member_blocks'::regclass) then
    raise exception 'member_blocks RLS is not enabled';
  end if;
  if (
    select count(*) from pg_policies
     where schemaname='public' and tablename='member_blocks'
  ) <> 3 then
    raise exception 'member_blocks must have exactly three owner-scoped policies';
  end if;
  if not exists (
    select 1 from pg_policies
     where schemaname='public' and tablename='membership_codes'
       and policyname='members can read codes for own outgoing blocks'
       and coalesce(qual,'') like '%member_blocks%'
  ) then
    raise exception 'outgoing-block membership code visibility policy is missing';
  end if;
  if has_table_privilege('authenticated','public.member_blocks','UPDATE')
     or has_table_privilege('anon','public.member_blocks','SELECT') then
    raise exception 'member_blocks grants are too broad';
  end if;
end
$$;
SQL
}

assert_block_storage_state() {
  assert_profile_private_state

  local table_exists
  local helper_exists
  local code_policy_exists

  table_exists="$(psql "$DB_URL" -Atqc "select (to_regclass('public.member_blocks') is not null)::text")"
  helper_exists="$(psql "$DB_URL" -Atqc "select (to_regprocedure('app_private.member_pair_is_blocked(uuid)') is not null)::text")"
  code_policy_exists="$(psql "$DB_URL" -Atqc "select exists (select 1 from pg_policies where schemaname='public' and tablename='membership_codes' and policyname='members can read codes for own outgoing blocks')::text")"

  test "$table_exists" = "true" || {
    echo "member_blocks table should exist while block storage is applied" >&2
    return 1
  }
  test "$helper_exists" = "true" || {
    echo "private bilateral block helper must remain while member_blocks exists" >&2
    return 1
  }
  test "$code_policy_exists" = "false" || {
    echo "blocked-member code visibility policy should be absent in the storage-only state" >&2
    return 1
  }
}

assert_private_scope_state() {
  assert_profile_private_state
  psql "$DB_URL" -v ON_ERROR_STOP=1 <<'SQL'
do $$
begin
  if to_regclass('public.member_blocks') is not null then
    raise exception 'member_blocks should be absent after its rollback';
  end if;
  if exists (
    select 1 from pg_policies
     where schemaname='public' and tablename='membership_codes'
       and policyname='members can read codes for own outgoing blocks'
  ) then
    raise exception 'outgoing-block membership code policy should be absent after rollback';
  end if;
  if to_regprocedure('app_private.member_pair_is_blocked(uuid)') is not null
     or to_regprocedure('public.member_pair_is_blocked(uuid)') is not null then
    raise exception 'bilateral block-check helper should be absent after member-block rollback';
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
  if to_regclass('public.member_blocks') is not null then
    raise exception 'member_blocks should be absent before account helper migration';
  end if;
  if exists (
    select 1 from pg_policies
     where schemaname='public' and tablename='membership_codes'
       and policyname='members can read codes for own outgoing blocks'
  ) then
    raise exception 'outgoing-block membership code policy must be absent before private helper migration';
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
     or to_regnamespace('app_private') is not null
     or to_regclass('public.member_blocks') is not null
     or exists (
       select 1 from pg_policies
        where schemaname='public' and tablename='membership_codes'
          and policyname='members can read codes for own outgoing blocks'
     ) then
    raise exception 'rollback left account helpers or member block table behind';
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

# Verify the full chain, rehearse the code-visibility policy independently,
# then block storage, private helpers and profile write-scope in dependency order.
assert_current_state
psql "$DB_URL" -v ON_ERROR_STOP=1 -f "$ROLLBACK_BLOCK_CODES"
assert_block_storage_state
psql "$DB_URL" -v ON_ERROR_STOP=1 -f "$MIGRATION_BLOCK_CODES"
assert_current_state

# Rehearse the member-block table down/up separately from its dependent code policy.
psql "$DB_URL" -v ON_ERROR_STOP=1 -f "$ROLLBACK_BLOCK_CODES"
assert_block_storage_state
psql "$DB_URL" -v ON_ERROR_STOP=1 -f "$ROLLBACK_BLOCKS"
assert_private_scope_state
psql "$DB_URL" -v ON_ERROR_STOP=1 -f "$MIGRATION_BLOCKS"
assert_block_storage_state
psql "$DB_URL" -v ON_ERROR_STOP=1 -f "$MIGRATION_BLOCK_CODES"
assert_current_state

# Remove both dependent objects before rolling back the private helper schema.
psql "$DB_URL" -v ON_ERROR_STOP=1 -f "$ROLLBACK_BLOCK_CODES"
assert_block_storage_state
psql "$DB_URL" -v ON_ERROR_STOP=1 -f "$ROLLBACK_BLOCKS"
assert_private_scope_state

psql "$DB_URL" -v ON_ERROR_STOP=1 -f "$ROLLBACK_PRIVATE"
assert_scope_migration_state
psql "$DB_URL" -v ON_ERROR_STOP=1 -f "$MIGRATION_PRIVATE"
assert_private_scope_state

# Restore the public-helper migration state before rolling back the profile
# write-scope migration, whose down script removes those public helpers.
psql "$DB_URL" -v ON_ERROR_STOP=1 -f "$ROLLBACK_PRIVATE"
assert_scope_migration_state

psql "$DB_URL" -v ON_ERROR_STOP=1 -f "$ROLLBACK_SCOPE"
assert_base_state
psql "$DB_URL" -v ON_ERROR_STOP=1 -f "$MIGRATION_SCOPE"
assert_scope_migration_state
psql "$DB_URL" -v ON_ERROR_STOP=1 -f "$MIGRATION_PRIVATE"
assert_private_scope_state
psql "$DB_URL" -v ON_ERROR_STOP=1 -f "$MIGRATION_BLOCKS"
assert_block_storage_state
psql "$DB_URL" -v ON_ERROR_STOP=1 -f "$MIGRATION_BLOCK_CODES"
assert_current_state

echo "Profile scope, private helper and member block migrations rollback/reapply rehearsal passed."
