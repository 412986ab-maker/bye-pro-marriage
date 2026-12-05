-- Make membership-code assignment resilient to the extremely unlikely case
-- where two concurrent signups generate the same candidate before either commits.
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_code text;
  inserted_rows integer;
begin
  insert into public.user_accounts (id) values (new.id);
  insert into public.user_profiles (account_id) values (new.id);

  loop
    new_code := public.generate_membership_code();

    insert into public.membership_codes (account_id, code)
    values (new.id, new_code)
    on conflict (code) do nothing;

    get diagnostics inserted_rows = row_count;
    exit when inserted_rows = 1;
  end loop;

  return new;
end;
$$;

revoke all on function public.handle_new_auth_user()
  from public, anon, authenticated;
