begin;

create extension if not exists pgtap with schema extensions;

select plan(23);

-- Stable fixture IDs make failures reproducible and avoid relying on generated identities.
insert into auth.users (
  id, aud, role, email, encrypted_password,
  email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
  created_at, updated_at
) values
(
  '10000000-0000-4000-8000-000000000001',
  'authenticated', 'authenticated', 'phase1-user-one@example.invalid', '',
  now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb,
  now(), now()
),
(
  '10000000-0000-4000-8000-000000000002',
  'authenticated', 'authenticated', 'phase1-user-two@example.invalid', '',
  now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb,
  now(), now()
);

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
select ok(
  (select code ~ '^MRG-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}$'
   from public.membership_codes
   where account_id = '10000000-0000-4000-8000-000000000001'),
  'Membership code follows the documented format'
);
select is(
  (select count(*)::int from public.membership_codes),
  2, 'Two signups receive two distinct rows under the unique code constraint'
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
select ok(not has_column_privilege('authenticated', 'public.user_accounts', 'account_status', 'UPDATE'),
  'Authenticated role cannot change account status');
select ok(not has_table_privilege('authenticated', 'public.membership_codes', 'UPDATE'),
  'Authenticated role cannot modify or rotate membership codes');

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

select * from finish();
rollback;
