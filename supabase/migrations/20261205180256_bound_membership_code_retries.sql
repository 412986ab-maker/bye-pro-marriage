-- Bound membership-code generation and allocation retries.
-- A broken entropy source or pathological repeated collision must fail closed,
-- not keep an Auth signup transaction open forever.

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
  attempt_no integer;
begin
  for attempt_no in 1..10 loop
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

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_code text;
  inserted_rows integer;
  allocation_attempt integer;
begin
  insert into public.user_accounts (id) values (new.id);
  insert into public.user_profiles (account_id) values (new.id);

  for allocation_attempt in 1..10 loop
    new_code := public.generate_membership_code();

    insert into public.membership_codes (account_id, code)
    values (new.id, new_code)
    on conflict (code) do nothing;

    get diagnostics inserted_rows = row_count;
    if inserted_rows = 1 then
      return new;
    end if;
  end loop;

  raise exception 'membership_code_allocation_failed'
    using errcode = 'P0001';
end;
$$;

revoke all on function public.handle_new_auth_user()
  from public, anon, authenticated;
