-- Establish a single platform-owner authority record without tying authority to email.
-- The distinguished code is permanently reserved until the verified owner account
-- is provisioned by a trusted database operator.

create table public.platform_owner_registry (
  owner_slot boolean primary key default true check (owner_slot = true),
  account_id uuid not null unique
    references public.user_accounts(id) on delete restrict,
  provisioned_at timestamptz not null default now()
);

comment on table public.platform_owner_registry is
  'Private singleton authority registry. The owner is identified by immutable account UUID, never by email. Provision only through a trusted operator workflow.';

alter table public.platform_owner_registry enable row level security;
revoke all on public.platform_owner_registry from public, anon, authenticated;
grant select on public.platform_owner_registry to service_role;

create table public.platform_owner_public_profile (
  owner_slot boolean primary key default true check (owner_slot = true),
  owner_account_id uuid not null unique
    references public.platform_owner_registry(account_id) on delete restrict,
  display_title text not null default 'مالك ومدير المنصة',
  public_bio text,
  page_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint platform_owner_title_length
    check (char_length(trim(display_title)) between 1 and 100),
  constraint platform_owner_bio_length
    check (public_bio is null or char_length(public_bio) <= 2000)
);

comment on table public.platform_owner_public_profile is
  'Dedicated official owner page metadata. Separate from matrimonial discovery profiles and exposed only through a future explicit server-side projection.';

alter table public.platform_owner_public_profile enable row level security;
revoke all on public.platform_owner_public_profile from public, anon, authenticated;
grant select, update on public.platform_owner_public_profile to service_role;

drop trigger if exists platform_owner_public_profile_set_updated_at
  on public.platform_owner_public_profile;
create trigger platform_owner_public_profile_set_updated_at
  before update on public.platform_owner_public_profile
  for each row execute function public.set_updated_at();

insert into public.membership_codes (
  account_id,
  code,
  code_status,
  reserved_at
)
values (
  null,
  'MRG-BYPR-1111',
  'reserved',
  now()
)
on conflict (code) do nothing;

do $$
begin
  if not exists (
    select 1
      from public.membership_codes mc
     where mc.code = 'MRG-BYPR-1111'
       and mc.account_id is null
       and mc.code_status = 'reserved'
       and mc.reserved_at is not null
  ) then
    raise exception 'platform_owner_membership_code_unavailable';
  end if;
end;
$$;
