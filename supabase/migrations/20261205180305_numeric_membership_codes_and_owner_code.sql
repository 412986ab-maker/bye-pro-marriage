-- Ordinary member codes become numeric-only. The platform owner keeps
-- the explicitly reserved exception MRG-PRO-0000.
--
-- Do not silently rewrite any already-issued member identifier. If legacy member
-- codes exist outside the owner reservation, stop and require an explicit,
-- reviewed migration before applying this change.

do $$
begin
  if exists (
    select 1
      from public.membership_codes
     where code <> 'MRG-ABDU-ALSA'
       and code !~ '^MRG-[0-9]{4}-[0-9]{4}$'
  ) then
    raise exception 'legacy_non_numeric_membership_codes_require_explicit_migration';
  end if;

  if exists (
    select 1
      from public.membership_codes
     where code = 'MRG-PRO-0000'
  ) then
    raise exception 'platform_owner_target_code_already_exists';
  end if;

  if not exists (
    select 1
      from public.membership_codes
     where code = 'MRG-ABDU-ALSA'
  ) then
    raise exception 'legacy_platform_owner_reservation_missing';
  end if;
end;
$$;

alter table public.membership_codes
  drop constraint membership_code_format;

update public.membership_codes
   set code = 'MRG-PRO-0000'
 where code = 'MRG-ABDU-ALSA';

alter table public.membership_codes
  add constraint membership_code_format
  check (
    code ~ '^MRG-[0-9]{4}-[0-9]{4}$'
    or code = 'MRG-PRO-0000'
  );

-- Cryptographically random eight-digit member code. The owner code contains
-- letters and is excluded from this generator by construction and reservation.
create or replace function public.generate_membership_code()
returns text
language plpgsql
volatile
set search_path = ''
as $$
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
      select 1
        from public.membership_codes mc
       where mc.code = result
    ) then
      return result;
    end if;
  end loop;

  raise exception 'membership_code_generation_exhausted'
    using errcode = 'P0001';
end;
$$;

revoke all on function public.generate_membership_code()
  from public, anon, authenticated;

do $$
begin
  if not exists (
    select 1
      from public.membership_codes mc
     where mc.code = 'MRG-PRO-0000'
       and mc.code_status in ('active', 'reserved')
  ) then
    raise exception 'platform_owner_membership_code_unavailable';
  end if;
end;
$$;
