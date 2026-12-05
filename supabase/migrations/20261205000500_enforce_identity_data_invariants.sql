-- Enforce permanent membership-code format/lifecycle invariants in the database.
-- The deletion trigger detaches the membership code before marking it reserved,
-- so the check constraint is valid at every statement boundary.

create or replace function public.reserve_membership_code_on_account_delete()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.membership_codes
     set account_id = null,
         code_status = 'reserved',
         reserved_at = coalesce(reserved_at, now())
   where account_id = old.id;

  return old;
end;
$$;

revoke all on function public.reserve_membership_code_on_account_delete()
  from public, anon, authenticated;

alter table public.membership_codes
  add constraint membership_code_format
  check (
    code ~ '^MRG-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}$'
  );

alter table public.membership_codes
  add constraint membership_code_lifecycle_consistency
  check (
    (code_status = 'active' and account_id is not null and reserved_at is null)
    or
    (code_status = 'reserved' and account_id is null and reserved_at is not null)
  );

alter table public.user_profiles
  add constraint user_profiles_city_name_length
  check (
    city_name is null
    or char_length(trim(city_name)) between 1 and 100
  );

alter table public.user_profiles
  add constraint user_profiles_city_requires_country
  check (
    city_name is null or country_code is not null
  );
