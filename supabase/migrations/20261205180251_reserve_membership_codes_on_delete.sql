-- Preserve membership identifiers permanently when an account is deleted.
-- The FK on membership_codes.account_id sets the owner to NULL after this trigger.
create or replace function public.reserve_membership_code_on_account_delete()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.membership_codes
     set code_status = 'reserved',
         reserved_at = coalesce(reserved_at, now())
   where account_id = old.id;

  return old;
end;
$$;

revoke all on function public.reserve_membership_code_on_account_delete()
  from public, anon, authenticated;

drop trigger if exists user_accounts_reserve_membership_code on public.user_accounts;
create trigger user_accounts_reserve_membership_code
  before delete on public.user_accounts
  for each row execute function public.reserve_membership_code_on_account_delete();
