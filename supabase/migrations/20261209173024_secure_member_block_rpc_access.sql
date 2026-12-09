drop policy if exists "members can read codes for own outgoing blocks" on public.membership_codes;
revoke all on table public.member_blocks from public, anon, authenticated;
revoke insert (blocker_account_id, blocked_account_id)
  on table public.member_blocks from public, anon, authenticated;

-- Private routines are the only code path with access to raw block UUIDs.
create or replace function app_private.list_my_member_blocks()
returns table (target_membership_code text, blocked_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $function$
  select membership.code, block_edge.created_at
    from public.member_blocks block_edge
    join public.membership_codes membership
      on membership.account_id = block_edge.blocked_account_id
     and membership.code_status = 'active'
   where block_edge.blocker_account_id = (select auth.uid())
     and exists (
       select 1 from public.user_accounts actor
        where actor.id = (select auth.uid())
          and actor.account_status in ('active', 'restricted', 'suspended')
     )
   order by block_edge.created_at desc, membership.code;
$function$;

create or replace function app_private.create_member_block(p_target_account_id uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $function$
declare
  actor_id uuid := (select auth.uid());
  changed boolean := false;
begin
  if actor_id is null or p_target_account_id is null or actor_id = p_target_account_id then
    return jsonb_build_object('blocked_by_you', false, 'changed', false);
  end if;

  if not exists (
    select 1 from public.user_accounts actor
     where actor.id = actor_id
       and actor.account_status in ('active', 'restricted', 'suspended')
  ) or not exists (
    select 1 from auth.users auth_user
     where auth_user.id = actor_id
       and auth_user.email_confirmed_at is not null
  ) then
    return jsonb_build_object('blocked_by_you', false, 'changed', false);
  end if;

  if not exists (
    select 1 from public.user_accounts target
     where target.id = p_target_account_id
  ) then
    return jsonb_build_object('blocked_by_you', false, 'changed', false);
  end if;

  insert into public.member_blocks (blocker_account_id, blocked_account_id)
  values (actor_id, p_target_account_id)
  on conflict (blocker_account_id, blocked_account_id) do nothing;

  changed := found;
  return jsonb_build_object('blocked_by_you', true, 'changed', changed);
end;
$function$;

create or replace function app_private.remove_member_block(p_target_membership_code text)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $function$
declare
  actor_id uuid := (select auth.uid());
  removed_count integer := 0;
  normalized_code text := upper(btrim(coalesce(p_target_membership_code, '')));
begin
  if actor_id is null or normalized_code !~ '^MRG-([0-9]{4}-[0-9]{4}|PRO-0000)$' then
    return false;
  end if;

  if not exists (
    select 1 from public.user_accounts actor
     where actor.id = actor_id
       and actor.account_status in ('active', 'restricted', 'suspended')
  ) or not exists (
    select 1 from auth.users auth_user
     where auth_user.id = actor_id
       and auth_user.email_confirmed_at is not null
  ) then
    return false;
  end if;

  delete from public.member_blocks block_edge
   using public.membership_codes membership
   where block_edge.blocker_account_id = actor_id
     and block_edge.blocked_account_id = membership.account_id
     and membership.code = normalized_code
     and membership.code_status = 'active';

  get diagnostics removed_count = row_count;
  return removed_count > 0;
end;
$function$;

revoke all on function app_private.list_my_member_blocks() from public, anon, authenticated;
revoke all on function app_private.create_member_block(uuid) from public, anon, authenticated;
revoke all on function app_private.remove_member_block(text) from public, anon, authenticated;
grant execute on function app_private.list_my_member_blocks() to authenticated;
grant execute on function app_private.create_member_block(uuid) to authenticated;
grant execute on function app_private.remove_member_block(text) to authenticated;

create or replace function public.member_blocks_list()
returns table (target_membership_code text, blocked_at timestamptz)
language sql
stable
security invoker
set search_path = ''
as $function$
  select * from app_private.list_my_member_blocks();
$function$;

create or replace function public.member_block_create(p_target_account_id uuid)
returns jsonb
language sql
volatile
security invoker
set search_path = ''
as $function$
  select app_private.create_member_block(p_target_account_id);
$function$;

create or replace function public.member_block_remove(p_target_membership_code text)
returns boolean
language sql
volatile
security invoker
set search_path = ''
as $function$
  select app_private.remove_member_block(p_target_membership_code);
$function$;

revoke all on function public.member_blocks_list() from public, anon, authenticated;
revoke all on function public.member_block_create(uuid) from public, anon, authenticated;
revoke all on function public.member_block_remove(text) from public, anon, authenticated;
grant execute on function public.member_blocks_list() to authenticated;
grant execute on function public.member_block_create(uuid) to authenticated;
grant execute on function public.member_block_remove(text) to authenticated;

comment on function public.member_blocks_list() is
  'Returns only the authenticated member outgoing block membership codes and timestamps; never exposes account UUIDs.';
comment on function public.member_block_create(uuid) is
  'Creates only the authenticated member own outgoing block through a private guarded function.';
comment on function public.member_block_remove(text) is
  'Removes only the authenticated member own outgoing block resolved by public membership code.';
