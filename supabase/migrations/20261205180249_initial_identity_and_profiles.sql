-- BYE PRO MARRIAGE
-- Initial database foundation. Review and apply only to a disposable local DB first.
-- This migration intentionally exposes no public profile discovery policy.
-- Discovery must be implemented through a reviewed server-side RPC/API.

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.user_accounts (
  id uuid primary key references auth.users(id) on delete cascade,
  account_status text not null default 'active'
    check (account_status in ('active', 'restricted', 'suspended', 'closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.user_accounts is
  'Private application account state. Authentication credentials remain in Supabase Auth.';

create table if not exists public.membership_codes (
  id uuid primary key default gen_random_uuid(),
  account_id uuid unique references public.user_accounts(id) on delete set null,
  code text not null unique,
  code_status text not null default 'active'
    check (code_status in ('active', 'reserved')),
  created_at timestamptz not null default now(),
  reserved_at timestamptz
);

comment on table public.membership_codes is
  'Permanent public identifier. Never an authentication secret. Rows are retained after account deletion to prevent reuse.';

create table if not exists public.user_profiles (
  account_id uuid primary key references public.user_accounts(id) on delete cascade,
  display_name text,
  country_code char(2),
  city_name text,
  profile_status text not null default 'draft'
    check (profile_status in ('draft', 'pending_review', 'published', 'hidden', 'suspended')),
  visibility text not null default 'private'
    check (visibility in ('private', 'members', 'approved_connections')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint display_name_length check (
    display_name is null or char_length(trim(display_name)) between 1 and 100
  ),
  constraint country_code_format check (
    country_code is null or country_code ~ '^[A-Z]{2}$'
  )
);

comment on table public.user_profiles is
  'Sensitive profile data. Client policies are owner-only until a reviewed discovery API exists.';

create or replace function public.generate_membership_code()
returns text
language plpgsql
volatile
set search_path = ''
as $$
declare
  alphabet constant text := '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  random_bytes bytea;
  result text;
  i integer;
  n integer;
begin
  loop
    random_bytes := extensions.gen_random_bytes(8);
    result := 'MRG-';
    for i in 0..3 loop
      n := get_byte(random_bytes, i) % char_length(alphabet) + 1;
      result := result || substr(alphabet, n, 1);
    end loop;
    result := result || '-';
    for i in 4..7 loop
      n := get_byte(random_bytes, i) % char_length(alphabet) + 1;
      result := result || substr(alphabet, n, 1);
    end loop;

    if not exists (
      select 1 from public.membership_codes mc where mc.code = result
    ) then
      return result;
    end if;
  end loop;
end;
$$;

revoke all on function public.generate_membership_code() from public, anon, authenticated;

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_code text;
begin
  insert into public.user_accounts (id) values (new.id);
  insert into public.user_profiles (account_id) values (new.id);

  new_code := public.generate_membership_code();
  insert into public.membership_codes (account_id, code)
  values (new.id, new_code);

  return new;
end;
$$;

revoke all on function public.handle_new_auth_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created_byepro on auth.users;
create trigger on_auth_user_created_byepro
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

revoke all on function public.set_updated_at() from public, anon, authenticated;

drop trigger if exists user_accounts_set_updated_at on public.user_accounts;
create trigger user_accounts_set_updated_at
  before update on public.user_accounts
  for each row execute function public.set_updated_at();

drop trigger if exists user_profiles_set_updated_at on public.user_profiles;
create trigger user_profiles_set_updated_at
  before update on public.user_profiles
  for each row execute function public.set_updated_at();

alter table public.user_accounts enable row level security;
alter table public.membership_codes enable row level security;
alter table public.user_profiles enable row level security;

-- No client-side inserts or deletes. Account/profile creation is server-triggered.
create policy "account owner can read own account"
  on public.user_accounts for select
  to authenticated
  using (id = (select auth.uid()));

create policy "membership owner can read own code"
  on public.membership_codes for select
  to authenticated
  using (account_id = (select auth.uid()));

create policy "profile owner can read own profile"
  on public.user_profiles for select
  to authenticated
  using (account_id = (select auth.uid()));

create policy "profile owner can update own profile"
  on public.user_profiles for update
  to authenticated
  using (account_id = (select auth.uid()))
  with check (account_id = (select auth.uid()));

-- Explicit grants keep the client surface narrow. RLS remains the row-level boundary.
revoke all on public.user_accounts from anon, authenticated;
revoke all on public.membership_codes from anon, authenticated;
revoke all on public.user_profiles from anon, authenticated;

grant select on public.user_accounts to authenticated;
grant select on public.membership_codes to authenticated;
grant select, update (display_name, country_code, city_name, visibility) on public.user_profiles to authenticated;

-- Deliberately no policies for public discovery, photos, verification evidence,
-- requests, conversations, or messages in this first migration.
