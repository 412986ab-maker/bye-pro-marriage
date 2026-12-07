begin;

create extension if not exists pgtap with schema extensions;

select plan(118);

-- Stable fixture IDs make failures reproducible and avoid relying on generated identities.
insert into auth.users (
  id, aud, role, email, encrypted_password,
  email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
  created_at, updated_at
) values
(
  '10000000-0000-4000-8000-000000000001',
  'authenticated', 'authenticated', 'phase1-user-one@example.invalid', '',
  now(), '{"provider":"email","providers":["email"]}'::jsonb,
  '{"nationality_country_code":"LY"}'::jsonb,
  now(), now()
),
(
  '10000000-0000-4000-8000-000000000002',
  'authenticated', 'authenticated', 'phase1-user-two@example.invalid', '',
  now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb,
  now(), now()
);


-- The platform owner has a branded membership code reserved independently
-- from the email address and before the owner account is provisioned.
select is((
  select count(*)::int
    from public.membership_codes
   where code = 'MRG-PRO-0000'
     and account_id is null
     and code_status = 'reserved'
     and reserved_at is not null
), 1, 'Distinctive platform-owner membership code is permanently reserved');

select is((select count(*)::int from public.platform_owner_registry), 0,
  'Platform owner authority is not assigned until trusted UUID provisioning');
select is((select count(*)::int from public.platform_owner_public_profile), 0,
  'Official owner page is created only after owner UUID provisioning');

select ok(not has_table_privilege('anon', 'public.platform_owner_registry', 'SELECT'),
  'Anonymous clients cannot inspect the platform-owner registry');
select ok(not has_table_privilege('authenticated', 'public.platform_owner_registry', 'SELECT'),
  'Members cannot inspect the platform-owner registry');
select ok(not has_table_privilege('authenticated', 'public.platform_owner_public_profile', 'SELECT'),
  'Members cannot query owner-page metadata directly');
select ok(has_table_privilege('service_role', 'public.platform_owner_registry', 'SELECT'),
  'Trusted backend can read the private platform-owner registry');
select ok(has_table_privilege('service_role', 'public.platform_owner_public_profile', 'SELECT'),
  'Trusted backend can read the official owner-page metadata');

select is(
  (select count(*)::int from public.user_accounts
   where id = '10000000-0000-4000-8000-000000000001'),
  1, 'Auth signup creates the application account'
);
select is(
  (select count(*)::int from public.user_profiles
   where account_id = '10000000-0000-4000-8000-000000000001'),
  1, 'Auth signup creates a private profile'
);
select is(
  (select count(*)::int from public.membership_codes
   where account_id = '10000000-0000-4000-8000-000000000001'),
  1, 'Auth signup creates one membership code'
);

select is((
  select raw_user_meta_data->>'nationality_country_code'
    from auth.users
   where id = '10000000-0000-4000-8000-000000000001'
), 'LY', 'Self-declared nationality remains in the Auth-owned metadata record');

select is((
  select country_code::text
    from public.user_profiles
   where account_id = '10000000-0000-4000-8000-000000000001'
), null::text, 'Nationality is not copied into the separate profile country/residence field');
select ok(
  (select code ~ '^MRG-[0-9]{4}-[0-9]{4}$'
   from public.membership_codes
   where account_id = '10000000-0000-4000-8000-000000000001'),
  'Membership code follows the documented format'
);
select is(
  (select count(*)::int from public.membership_codes where code_status = 'active'),
  2, 'Two signups receive two distinct active rows under the unique code constraint'
);

create temporary table phase1_saved_codes on commit drop as
select id, code
from public.membership_codes
where account_id = '10000000-0000-4000-8000-000000000002';

-- Simulate a signed-in first member. RLS must not reveal the second member.
set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000001', true);
select set_config('request.jwt.claims', '{"sub":"10000000-0000-4000-8000-000000000001","role":"authenticated"}', true);

select is((select count(*)::int from public.user_accounts), 1,
  'Member can read only their own account');
select is((select count(*)::int from public.user_profiles), 1,
  'Member can read only their own profile');
select is((select count(*)::int from public.membership_codes), 1,
  'Member can read only their own membership code');
select is((select count(*)::int from public.user_accounts
  where id = '10000000-0000-4000-8000-000000000002'), 0,
  'Member cannot read another account');
select is((select count(*)::int from public.user_profiles
  where account_id = '10000000-0000-4000-8000-000000000002'), 0,
  'Member cannot read another profile');
select is((select count(*)::int from public.membership_codes
  where account_id = '10000000-0000-4000-8000-000000000002'), 0,
  'Member cannot read another membership code');

-- An authenticated member may update only the explicitly granted fields on their own row.
update public.user_profiles
   set display_name = 'Member One'
 where account_id = '10000000-0000-4000-8000-000000000001';
update public.user_profiles
   set display_name = 'Unauthorized Change'
 where account_id = '10000000-0000-4000-8000-000000000002';

reset role;

select is((select display_name from public.user_profiles
  where account_id = '10000000-0000-4000-8000-000000000001'),
  'Member One', 'Member can update an explicitly granted field on their own profile');
select is((select display_name from public.user_profiles
  where account_id = '10000000-0000-4000-8000-000000000002'),
  null, 'RLS prevents a member from changing another profile');

select ok(not has_table_privilege('anon', 'public.user_profiles', 'SELECT'),
  'Anonymous role has no profile SELECT grant');
select ok(not has_table_privilege('authenticated', 'public.user_accounts', 'INSERT'),
  'Authenticated role cannot insert application accounts');
select ok(not has_table_privilege('authenticated', 'public.membership_codes', 'DELETE'),
  'Authenticated role cannot delete or recycle membership codes');
select ok(not has_table_privilege('authenticated', 'public.user_profiles', 'DELETE'),
  'Authenticated role cannot delete profile rows directly');
select ok(not has_table_privilege('anon', 'public.user_accounts', 'SELECT'),
  'Anonymous role cannot read application accounts');
select ok(not has_table_privilege('anon', 'public.membership_codes', 'SELECT'),
  'Anonymous role cannot read membership codes');
select ok(not has_column_privilege('authenticated', 'public.user_profiles', 'profile_status', 'UPDATE'),
  'Authenticated role cannot publish or suspend a profile directly');

select ok(has_column_privilege('authenticated', 'public.user_profiles', 'display_name', 'UPDATE'),
  'Authenticated role can update only the private display-name field');
select ok(not has_column_privilege('authenticated', 'public.user_profiles', 'country_code', 'UPDATE'),
  'Authenticated role cannot bypass the country catalogue through direct table updates');
select ok(not has_column_privilege('authenticated', 'public.user_profiles', 'city_name', 'UPDATE'),
  'Authenticated role cannot bypass the city catalogue through direct table updates');
select ok(not has_column_privilege('authenticated', 'public.user_profiles', 'visibility', 'UPDATE'),
  'Authenticated role cannot change the legacy global visibility field directly');
select ok(not has_column_privilege('authenticated', 'public.user_accounts', 'account_status', 'UPDATE'),
  'Authenticated role cannot change account status');
select ok(not has_table_privilege('authenticated', 'public.membership_codes', 'UPDATE'),
  'Authenticated role cannot modify or rotate membership codes');

-- The active-account gate must also protect direct PostgREST/SQL updates.
update public.user_accounts
   set account_status = 'restricted'
 where id = '10000000-0000-4000-8000-000000000001';
set local role authenticated;
select is((select count(*)::int from public.user_profiles), 1,
  'Restricted account retains direct read access to its own profile');
select is((select count(*)::int from public.membership_codes), 1,
  'Restricted account retains direct read access to its own membership code');
update public.user_profiles set display_name = 'Restricted Direct Bypass'
 where account_id = '10000000-0000-4000-8000-000000000001';
select is(app_private.current_account_is_active(), false,
  'Restricted account is not active for writes or media operations');
reset role;
select is((select display_name from public.user_profiles
  where account_id = '10000000-0000-4000-8000-000000000001'),
  'Member One', 'Restricted direct update left the profile unchanged');

update public.user_accounts
   set account_status = 'suspended'
 where id = '10000000-0000-4000-8000-000000000001';
set local role authenticated;
select is((select count(*)::int from public.user_profiles), 1,
  'Suspended account retains direct read access to its own profile');
select is((select count(*)::int from public.membership_codes), 1,
  'Suspended account retains direct read access to its own membership code');
update public.user_profiles set display_name = 'Suspended Direct Bypass'
 where account_id = '10000000-0000-4000-8000-000000000001';
reset role;
select is((select display_name from public.user_profiles
  where account_id = '10000000-0000-4000-8000-000000000001'),
  'Member One', 'Suspended direct update left the profile unchanged');

update public.user_accounts
   set account_status = 'closed'
 where id = '10000000-0000-4000-8000-000000000001';
set local role authenticated;
update public.user_profiles set display_name = 'Closed Direct Bypass'
 where account_id = '10000000-0000-4000-8000-000000000001';
select is((select count(*)::int from public.user_profiles
  where account_id = '10000000-0000-4000-8000-000000000001'), 0,
  'Closed account cannot read its profile through direct RLS');
select is((select count(*)::int from public.membership_codes
  where account_id = '10000000-0000-4000-8000-000000000001'), 0,
  'Closed account cannot read its membership code through direct RLS');
select is(app_private.current_account_is_not_closed(), false,
  'Closed account read capability helper returns false');
select is(app_private.current_account_is_active(), false,
  'Closed account media capability helper returns false');
reset role;
select is((select display_name from public.user_profiles
  where account_id = '10000000-0000-4000-8000-000000000001'),
  'Member One', 'Closed direct update left the profile unchanged');

update public.user_accounts
   set account_status = 'active'
 where id = '10000000-0000-4000-8000-000000000001';

-- Deleting the Auth user cascades to user_accounts. The membership code must survive,
-- become ownerless, and be marked reserved so it can never be reissued.
delete from auth.users
where id = '10000000-0000-4000-8000-000000000002';

select is(
  (select count(*)::int
   from public.membership_codes mc
   join phase1_saved_codes saved on saved.id = mc.id
   where mc.account_id is null
     and mc.code_status = 'reserved'
     and mc.reserved_at is not null),
  1, 'Deleted account leaves its membership code permanently reserved'
);


-- Deterministically exercise the collision-retry path. The first candidate is
-- an existing code; the second is a fresh code generated before replacing the
-- helper for this isolated test transaction.
create temporary table phase1_collision_candidate(code text) on commit drop;
insert into phase1_collision_candidate(code)
values (public.generate_membership_code());
create temporary sequence phase1_collision_attempts start 1;

create or replace function public.generate_membership_code()
returns text
language plpgsql
volatile
set search_path = ''
as $$
declare
  attempt_no bigint;
  result text;
begin
  attempt_no := nextval('pg_temp.phase1_collision_attempts'::regclass);
  if attempt_no = 1 then
    select mc.code into result
      from public.membership_codes mc
     order by mc.created_at, mc.id
     limit 1;
  else
    select candidate.code into result
      from pg_temp.phase1_collision_candidate candidate
     limit 1;
  end if;
  return result;
end;
$$;

insert into auth.users (
  id, aud, role, email, encrypted_password,
  email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
  created_at, updated_at
) values (
  '10000000-0000-4000-8000-000000000003',
  'authenticated', 'authenticated', 'phase1-user-three@example.invalid', '',
  now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb,
  now(), now()
);

select is(
  (select mc.code
     from public.membership_codes mc
    where mc.account_id = '10000000-0000-4000-8000-000000000003'),
  (select candidate.code from phase1_collision_candidate candidate),
  'Concurrent-code collision retries and assigns a fresh unique code'
);

-- A failure after account/profile inserts must roll back the entire Auth signup.
create or replace function public.generate_membership_code()
returns text
language plpgsql
volatile
set search_path = ''
as $$
begin
  raise exception 'phase1_forced_generator_failure';
end;
$$;

do $$
begin
  begin
    insert into auth.users (
      id, aud, role, email, encrypted_password,
      email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
      created_at, updated_at
    ) values (
      '10000000-0000-4000-8000-000000000004',
      'authenticated', 'authenticated', 'phase1-user-four@example.invalid', '',
      now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb,
      now(), now()
    );
    raise exception 'expected signup trigger failure did not occur';
  exception when others then
    if sqlerrm <> 'phase1_forced_generator_failure' then
      raise;
    end if;
  end;
end;
$$;

select is((select count(*)::int from auth.users
  where id = '10000000-0000-4000-8000-000000000004'), 0,
  'Failed signup rolls back the Auth user row');
select is((select count(*)::int from public.user_accounts
  where id = '10000000-0000-4000-8000-000000000004'), 0,
  'Failed signup rolls back the application account row');
select is((select count(*)::int from public.user_profiles
  where account_id = '10000000-0000-4000-8000-000000000004'), 0,
  'Failed signup rolls back the profile row');


-- Repeated allocation collisions must fail closed after the configured retry
-- limit and roll back the complete Auth signup transaction.
create or replace function public.generate_membership_code()
returns text
language sql
volatile
set search_path = ''
as $$
  select mc.code
    from public.membership_codes mc
   order by mc.created_at, mc.id
   limit 1;
$$;

do $$
begin
  begin
    insert into auth.users (
      id, aud, role, email, encrypted_password,
      email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
      created_at, updated_at
    ) values (
      '10000000-0000-4000-8000-000000000005',
      'authenticated', 'authenticated', 'phase1-user-five@example.invalid', '',
      now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb,
      now(), now()
    );
    raise exception 'expected membership-code allocation failure did not occur';
  exception when others then
    if sqlerrm <> 'membership_code_allocation_failed' then
      raise;
    end if;
  end;
end;
$$;

select is((select count(*)::int from auth.users
  where id = '10000000-0000-4000-8000-000000000005'), 0,
  'Exhausted code-allocation retries roll back the Auth user row');
select is((select count(*)::int from public.user_accounts
  where id = '10000000-0000-4000-8000-000000000005'), 0,
  'Exhausted code-allocation retries roll back the application account row');
select is((select count(*)::int from public.user_profiles
  where account_id = '10000000-0000-4000-8000-000000000005'), 0,
  'Exhausted code-allocation retries roll back the profile row');

create or replace function public.generate_membership_code()
returns text
language plpgsql
volatile
set search_path = ''
as $generator$
declare
  random_bytes bytea;
  result text;
  i integer;
  digit integer;
  attempt_no integer;
begin
  for attempt_no in 1..10 loop
    random_bytes := extensions.gen_random_bytes(8);
    result := 'MRG-';
    for i in 0..3 loop
      digit := get_byte(random_bytes, i) % 10;
      result := result || digit::text;
    end loop;
    result := result || '-';
    for i in 4..7 loop
      digit := get_byte(random_bytes, i) % 10;
      result := result || digit::text;
    end loop;
    if not exists (
      select 1 from public.membership_codes mc where mc.code = result
    ) then
      return result;
    end if;
  end loop;
  raise exception 'membership_code_generation_exhausted'
    using errcode = 'P0001';
end;
$generator$;

revoke all on function public.generate_membership_code()
  from public, anon, authenticated;


-- Database constraints reject malformed membership identifiers.
do $$
begin
  begin
    insert into public.membership_codes (account_id, code, code_status, reserved_at)
    values (null, 'MRG-12A4-5678', 'reserved', now());
    raise exception 'malformed membership code was accepted';
  exception when check_violation then
    null;
  end;
end;
$$;

select ok(not exists (
  select 1 from public.membership_codes where code = 'MRG-12A4-5678'
), 'Database constraint rejects malformed membership-code format');

-- A reserved code must have no account owner and must have a reservation time.
-- Earlier tests deliberately replace the generator to force collisions/failures.
-- Choose one unused candidate from a small deterministic test-only range,
-- independent of earlier tests that deliberately replace the generator.
create temporary table phase1_invalid_lifecycle_candidate(code text) on commit drop;
insert into phase1_invalid_lifecycle_candidate(code)
select 'MRG-' || substr(lpad(candidate_value::text, 8, '0'), 1, 4)
       || '-' || substr(lpad(candidate_value::text, 8, '0'), 5, 4)
  from generate_series(0, 99) as series(candidate_value)
 where not exists (
   select 1
     from public.membership_codes mc
    where mc.code = (
      'MRG-' || substr(lpad(candidate_value::text, 8, '0'), 1, 4)
      || '-' || substr(lpad(candidate_value::text, 8, '0'), 5, 4)
    )
 )
 order by candidate_value
 limit 1;

select is((select count(*)::int from phase1_invalid_lifecycle_candidate), 1,
  'Lifecycle fixture selects one unused numeric membership code');

do $$
declare
  invalid_code text;
begin
  select candidate.code into invalid_code
    from pg_temp.phase1_invalid_lifecycle_candidate candidate
   limit 1;

  begin
    insert into public.membership_codes (account_id, code, code_status, reserved_at)
    values (null, invalid_code, 'reserved', null);
    raise exception 'inconsistent membership-code lifecycle was accepted';
  exception when check_violation then
    null;
  end;
end;
$$;

select ok(not exists (
  select 1
    from public.membership_codes mc
    join phase1_invalid_lifecycle_candidate candidate on candidate.code = mc.code
), 'Database constraint rejects an incomplete reserved-code state');

-- City input is bounded during the transitional free-text phase.
do $$
begin
  begin
    update public.user_profiles
       set country_code = 'LY',
           city_name = repeat('x', 101)
     where account_id = '10000000-0000-4000-8000-000000000001';
    raise exception 'overlong city name was accepted';
  exception when check_violation then
    null;
  end;
end;
$$;

select is((select city_name from public.user_profiles
  where account_id = '10000000-0000-4000-8000-000000000001'), null,
  'Database constraint limits transitional city-name length');

-- A city cannot be stored without a country identifier.
do $$
begin
  begin
    update public.user_profiles
       set country_code = null,
           city_name = 'Tripoli'
     where account_id = '10000000-0000-4000-8000-000000000001';
    raise exception 'city without country was accepted';
  exception when check_violation then
    null;
  end;
end;
$$;

select is((select city_name from public.user_profiles
  where account_id = '10000000-0000-4000-8000-000000000001'), null,
  'Database constraint requires a country when city is supplied');

-- A reserved membership code is a permanent tombstone and cannot be reissued.
do $$
declare
  prior_code text;
begin
  select saved.code into prior_code
    from phase1_saved_codes saved
   limit 1;

  if prior_code is null then
    raise exception 'reserved fixture code is missing';
  end if;

  begin
    insert into public.membership_codes (account_id, code, code_status, reserved_at)
    values (null, prior_code, 'reserved', now());
    raise exception 'membership code reuse unexpectedly succeeded';
  exception when unique_violation then
    null;
  end;
end;
$$;

select is((
  select count(*)::int
    from public.membership_codes mc
    join phase1_saved_codes saved on saved.id = mc.id
   where mc.account_id is null
     and mc.code_status = 'reserved'
     and mc.reserved_at is not null
), 1, 'Unique constraint prevents reissuing a permanently reserved membership code');


-- Provision the third fixture by immutable Auth UUID, transfer the reserved
-- platform code, and verify an email update does not change owner authority.
create temporary table phase1_owner_previous_code on commit drop as
select code
  from public.membership_codes
 where account_id = '10000000-0000-4000-8000-000000000003';

update public.membership_codes
   set account_id = null,
       code_status = 'reserved',
       reserved_at = now()
 where account_id = '10000000-0000-4000-8000-000000000003';

update public.membership_codes
   set account_id = '10000000-0000-4000-8000-000000000003',
       code_status = 'active',
       reserved_at = null
 where code = 'MRG-PRO-0000'
   and account_id is null
   and code_status = 'reserved';

insert into public.platform_owner_registry (account_id)
values ('10000000-0000-4000-8000-000000000003');

insert into public.platform_owner_public_profile (owner_account_id)
values ('10000000-0000-4000-8000-000000000003');

update auth.users
   set email = 'owner-email-updated@example.invalid'
 where id = '10000000-0000-4000-8000-000000000003';

select is((select account_id::text from public.platform_owner_registry),
  '10000000-0000-4000-8000-000000000003',
  'Platform ownership is bound to the stable account UUID');
select is((select code from public.membership_codes
  where account_id = '10000000-0000-4000-8000-000000000003'),
  'MRG-PRO-0000', 'Owner receives the reserved distinctive membership code');
select is((select display_title from public.platform_owner_public_profile),
  'مالك ومدير المنصة', 'Owner receives a dedicated official page profile');
select is((select email from auth.users
  where id = '10000000-0000-4000-8000-000000000003'),
  'owner-email-updated@example.invalid', 'Owner email can change on the same Auth account');
select is((select count(*)::int from public.platform_owner_registry
  where account_id = '10000000-0000-4000-8000-000000000003'),
  1, 'Changing the owner email does not remove platform authority');
select is((select count(*)::int
  from public.membership_codes mc
  join phase1_owner_previous_code old on old.code = mc.code
 where mc.account_id is null
   and mc.code_status = 'reserved'
   and mc.reserved_at is not null),
  1, 'The owner original generated code remains reserved after branded-code assignment');

do $$
begin
  begin
    insert into public.platform_owner_registry (account_id)
    values ('10000000-0000-4000-8000-000000000001');
    raise exception 'a second platform owner was unexpectedly accepted';
  exception when unique_violation then
    null;
  end;
end;
$$;

select is((select count(*)::int from public.platform_owner_registry), 1,
  'Database singleton constraint prevents a second platform owner');


-- The private photo bucket is an owner-upload foundation only. It must remain
-- private until a separately reviewed server authorization/grant flow exists.
select is((
  select count(*)::int
    from storage.buckets
   where id = 'profile-photos'
     and public = false
     and file_size_limit = 10485760
     and allowed_mime_types = array[
       'image/jpeg', 'image/png', 'image/webp', 'image/avif'
     ]::text[]
), 1, 'Profile-photo bucket remains private with the approved size and MIME limits');

select is((
  select count(*)::int
    from pg_policies
   where schemaname = 'storage'
     and tablename = 'objects'
     and policyname like 'profile photos owner can %'
     and roles = array['authenticated']::name[]
), 4, 'Exactly four authenticated owner-only profile-photo Storage policies exist');

select ok((
  select bool_and(
    position('auth.uid()' in coalesce(qual, '') || coalesce(with_check, '')) > 0
    and position('profile-photos' in coalesce(qual, '') || coalesce(with_check, '')) > 0
    and position('storage.foldername(name)' in coalesce(qual, '') || coalesce(with_check, '')) > 0
    and position('current_account_is_active' in coalesce(qual, '') || coalesce(with_check, '')) > 0
  )
    from pg_policies
   where schemaname = 'storage'
     and tablename = 'objects'
     and policyname like 'profile photos owner can %'
), 'Every profile-photo Storage policy scopes access to the authenticated owner path and bucket');

select is((
  select count(*)::int
    from pg_policies
   where schemaname = 'storage'
     and tablename = 'objects'
     and policyname like 'profile photos owner can %'
     and 'anon' = any(roles)
), 0, 'Anonymous users receive no profile-photo Storage policy');


select is((
  select count(*)::int
    from pg_proc
   where pronamespace = 'app_private'::regnamespace
     and proname in ('current_account_is_active', 'current_account_is_not_closed')
), 2, 'Exactly two account capability helpers live in the private schema');

select ok((
  select bool_and(not prosecdef)
    from pg_proc
   where oid in (
     'app_private.current_account_is_active()'::regprocedure,
     'app_private.current_account_is_not_closed()'::regprocedure
   )
), 'Private account capability helpers execute as invoker, not definer');

select is((
  select count(*)::int
    from pg_proc
   where pronamespace = 'public'::regnamespace
     and proname in ('current_account_is_active', 'current_account_is_not_closed')
), 0, 'No account capability helper is exposed in the public API schema');

select ok(has_schema_privilege('authenticated', 'app_private', 'USAGE'),
  'Authenticated RLS evaluation can resolve the private helper schema');

select ok(not has_schema_privilege('anon', 'app_private', 'USAGE'),
  'Anonymous clients cannot resolve the private helper schema');

select ok(
  has_function_privilege('authenticated', 'app_private.current_account_is_active()', 'EXECUTE')
  and has_function_privilege('authenticated', 'app_private.current_account_is_not_closed()', 'EXECUTE'),
  'Authenticated RLS policies can execute the private capability helpers'
);

select ok(
  not has_function_privilege('anon', 'app_private.current_account_is_active()', 'EXECUTE')
  and not has_function_privilege('anon', 'app_private.current_account_is_not_closed()', 'EXECUTE'),
  'Anonymous users cannot execute private capability helpers'
);

select ok((
  select count(*) = 7
     and bool_and(position('app_private.' in coalesce(qual, '') || coalesce(with_check, '')) > 0)
    from pg_policies
   where (schemaname = 'public' and tablename = 'user_profiles'
            and policyname in ('active profile owner can update own profile', 'non-closed profile owner can read own profile'))
      or (schemaname = 'public' and tablename = 'membership_codes'
            and policyname = 'non-closed membership owner can read own code')
      or (schemaname = 'storage' and tablename = 'objects'
            and policyname like 'profile photos owner can %')
), 'All account-gated profile, membership and Storage policies use private helpers');

-- Member block rows are hidden behind narrow RPCs; raw account UUIDs never leave the server.
insert into auth.users (
  id, aud, role, email, encrypted_password,
  email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) values
(
  '20000000-0000-4000-8000-000000000001',
  'authenticated', 'authenticated', 'block-user-one@example.invalid', '',
  now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now()
),
(
  '20000000-0000-4000-8000-000000000002',
  'authenticated', 'authenticated', 'block-user-two@example.invalid', '',
  now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now()
);

select set_config('test.block_member_one_code',
  (select code from public.membership_codes where account_id='20000000-0000-4000-8000-000000000001' and code_status='active'), true);
select set_config('test.block_member_two_code',
  (select code from public.membership_codes where account_id='20000000-0000-4000-8000-000000000002' and code_status='active'), true);

select ok((select relrowsecurity from pg_class where oid='public.member_blocks'::regclass),
  'Member block table has row-level security enabled');
select ok(
  not has_table_privilege('authenticated','public.member_blocks','SELECT')
  and not has_table_privilege('authenticated','public.member_blocks','INSERT')
  and not has_table_privilege('authenticated','public.member_blocks','DELETE')
  and not has_table_privilege('authenticated','public.member_blocks','UPDATE')
  and not has_column_privilege('authenticated','public.member_blocks','blocker_account_id','INSERT')
  and not has_column_privilege('authenticated','public.member_blocks','blocked_account_id','INSERT'),
  'Authenticated clients cannot read or mutate raw block rows or internal account UUIDs');
select ok(
  not has_table_privilege('anon','public.member_blocks','SELECT')
  and not has_table_privilege('anon','public.member_blocks','INSERT')
  and not has_table_privilege('anon','public.member_blocks','DELETE'),
  'Anonymous clients have no member-block table privileges');
select is((select count(*)::int from pg_policies where schemaname='public' and tablename='member_blocks'),
  3, 'Member blocks retains three owner-scoped RLS policies');
select ok(not exists (
  select 1 from pg_policies where schemaname='public' and tablename='membership_codes'
    and policyname='members can read codes for own outgoing blocks'
), 'A block does not grant direct membership-code table access');
select ok(to_regprocedure('app_private.member_pair_is_blocked(uuid)') is not null,
  'Private bilateral block-check helper exists');
select ok((select prosecdef from pg_proc where oid='app_private.member_pair_is_blocked(uuid)'::regprocedure),
  'Bilateral block-check helper is private SECURITY DEFINER code');
select ok(
  to_regprocedure('public.member_blocks_list()') is not null
  and to_regprocedure('public.member_block_create(uuid)') is not null
  and to_regprocedure('public.member_block_remove(text)') is not null,
  'Narrow member-block RPC functions exist');
select ok(
  not (select prosecdef from pg_proc where oid='public.member_blocks_list()'::regprocedure)
  and not (select prosecdef from pg_proc where oid='public.member_block_create(uuid)'::regprocedure)
  and not (select prosecdef from pg_proc where oid='public.member_block_remove(text)'::regprocedure),
  'Public RPC wrappers remain SECURITY INVOKER');
select ok(
  (select bool_and(prosecdef) from pg_proc where oid in (
    'app_private.list_my_member_blocks()'::regprocedure,
    'app_private.create_member_block(uuid)'::regprocedure,
    'app_private.remove_member_block(text)'::regprocedure
  ))
  and has_function_privilege('authenticated','public.member_blocks_list()','EXECUTE')
  and has_function_privilege('authenticated','public.member_block_create(uuid)','EXECUTE')
  and has_function_privilege('authenticated','public.member_block_remove(text)','EXECUTE')
  and not has_function_privilege('anon','public.member_blocks_list()','EXECUTE')
  and not has_function_privilege('anon','public.member_block_create(uuid)','EXECUTE')
  and not has_function_privilege('anon','public.member_block_remove(text)','EXECUTE'),
  'Only authenticated users can invoke the guarded RPC wrappers');
select ok(exists (
  select 1 from pg_indexes where schemaname='public' and tablename='member_blocks'
    and indexname='member_blocks_blocked_lookup_idx'
), 'Member block lookup has an index for incoming and outgoing pair checks');
select ok((select count(*)=2 from pg_constraint where conrelid='public.member_blocks'::regclass and contype in ('p','c')),
  'Member blocks has a pair primary key and a no-self-block constraint');

-- A creates a block on B.
set local role authenticated;
select set_config('request.jwt.claim.sub','20000000-0000-4000-8000-000000000001',true);
select set_config('request.jwt.claims','{"sub":"20000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
select is(public.member_block_create('20000000-0000-4000-8000-000000000002'::uuid)->>'blocked_by_you',
  'true','Member A can create an outgoing block through the guarded RPC');
select is(public.member_block_create('20000000-0000-4000-8000-000000000002'::uuid)->>'changed',
  'false','Repeating the same block is idempotent');
select is((select count(*)::int from public.member_blocks_list()),1,
  'Member A lists their own outgoing block only');
select is((select target_membership_code from public.member_blocks_list()),
  current_setting('test.block_member_two_code'),'Block list exposes only the target public membership code');
select ok(app_private.member_pair_is_blocked('20000000-0000-4000-8000-000000000002'::uuid)
  and app_private.member_pair_is_blocked(auth.uid())
  and app_private.member_pair_is_blocked(null::uuid),
  'Private pair check detects A outgoing block without exposing its direction');
reset role;

-- B cannot inspect A's list or remove A's outgoing edge.
set local role authenticated;
select set_config('request.jwt.claim.sub','20000000-0000-4000-8000-000000000002',true);
select set_config('request.jwt.claims','{"sub":"20000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
select is((select count(*)::int from public.member_blocks_list()),0,
  'Member B cannot list a block initiated by member A');
select is(public.member_block_remove(current_setting('test.block_member_one_code')),
  false,'Member B cannot remove A outgoing block using A public code');
select is((select count(*)::int from public.membership_codes where account_id='20000000-0000-4000-8000-000000000001'),0,
  'Member B cannot read A membership-code row through PostgREST RLS');
select ok(app_private.member_pair_is_blocked('20000000-0000-4000-8000-000000000001'::uuid),
  'Member B detects pair block without learning who created it');
reset role;

-- A's edge remains; B independently blocks A.
set local role authenticated;
select set_config('request.jwt.claim.sub','20000000-0000-4000-8000-000000000001',true);
select set_config('request.jwt.claims','{"sub":"20000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
select is((select count(*)::int from public.member_blocks_list()),1,
  'Member A still sees only their outgoing block');
reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub','20000000-0000-4000-8000-000000000002',true);
select set_config('request.jwt.claims','{"sub":"20000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
select is(public.member_block_create('20000000-0000-4000-8000-000000000001'::uuid)->>'blocked_by_you',
  'true','Member B can independently block member A');
select is((select count(*)::int from public.member_blocks_list()),1,
  'Member B lists only their own reverse block');
select is((select target_membership_code from public.member_blocks_list()),
  current_setting('test.block_member_one_code'),'Member B receives A public code only through their own block list');
reset role;

-- A unblocks B; B's reverse edge continues to suppress the pair.
set local role authenticated;
select set_config('request.jwt.claim.sub','20000000-0000-4000-8000-000000000001',true);
select set_config('request.jwt.claims','{"sub":"20000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
select ok(app_private.member_pair_is_blocked('20000000-0000-4000-8000-000000000002'::uuid),
  'The pair remains blocked while B has an independent outgoing block');
select is(public.member_block_remove(current_setting('test.block_member_two_code')),
  true,'Member A can remove only its own A-to-B edge by B membership code');
select is((select count(*)::int from public.member_blocks_list()),0,
  'Removing A outgoing edge clears only A private list');
select is((select count(*)::int from public.membership_codes where account_id='20000000-0000-4000-8000-000000000002'),0,
  'Membership-code table remains private after A unblocks B');
reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub','20000000-0000-4000-8000-000000000002',true);
select set_config('request.jwt.claims','{"sub":"20000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
select is((select count(*)::int from public.member_blocks_list()),1,
  'Removing A-to-B does not remove B-to-A');
select is(public.member_block_remove(current_setting('test.block_member_one_code')),
  true,'Member B can remove only its own B-to-A edge');
select is((select count(*)::int from public.member_blocks_list()),0,
  'Member B own block list is empty after removing B-to-A');
select ok(not app_private.member_pair_is_blocked('20000000-0000-4000-8000-000000000001'::uuid),
  'Pair becomes unblocked only after both outgoing edges are removed');
reset role;

select is((select count(*)::int from public.member_blocks),0,
  'Both outgoing block edges are removed after their respective owners unblock');

-- Direct RPC routines independently reject self-block and closed actors.
set local role authenticated;
select set_config('request.jwt.claim.sub','20000000-0000-4000-8000-000000000001',true);
select set_config('request.jwt.claims','{"sub":"20000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
select is(public.member_block_create('20000000-0000-4000-8000-000000000001'::uuid)->>'blocked_by_you',
  'false','Private routine rejects self-block when called directly');
reset role;

update public.user_accounts set account_status='closed'
 where id='20000000-0000-4000-8000-000000000002';
set local role authenticated;
select set_config('request.jwt.claim.sub','20000000-0000-4000-8000-000000000002',true);
select set_config('request.jwt.claims','{"sub":"20000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
select is(public.member_block_create('20000000-0000-4000-8000-000000000001'::uuid)->>'blocked_by_you',
  'false','Closed account cannot create a block through direct RPC invocation');
reset role;
update public.user_accounts set account_status='active'
 where id='20000000-0000-4000-8000-000000000002';

reset role;
select set_config('request.jwt.claim.sub','',true);
select set_config('request.jwt.claims','{}',true);
select ok(app_private.member_pair_is_blocked('20000000-0000-4000-8000-000000000001'::uuid),
  'Bilateral block check fails closed when the request has no authenticated subject');

select * from finish();
rollback;
