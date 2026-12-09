-- Active block edges only. Unblocking deletes the member-owned edge;
-- no historical block/unblock ledger is stored in this table.
create table public.member_blocks (
  blocker_account_id uuid not null
    references public.user_accounts(id) on delete cascade,
  blocked_account_id uuid not null
    references public.user_accounts(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint member_blocks_pair_pk primary key (blocker_account_id, blocked_account_id),
  constraint member_blocks_no_self check (blocker_account_id <> blocked_account_id)
);

comment on table public.member_blocks is
  'Active member-initiated block edges only. A member can read/remove only their own outgoing block. No reason, message content or historical audit is stored here.';
comment on column public.member_blocks.blocker_account_id is
  'Account that initiated the block; derived from auth.uid() by the policy/API.';
comment on column public.member_blocks.blocked_account_id is
  'Account blocked by the initiating member.';
comment on column public.member_blocks.created_at is
  'Server-generated creation time; clients cannot supply or update this value.';

create index member_blocks_blocked_lookup_idx
  on public.member_blocks (blocked_account_id, blocker_account_id);

alter table public.member_blocks enable row level security;

revoke all on table public.member_blocks from public, anon, authenticated;
grant select, delete on table public.member_blocks to authenticated;
grant insert (blocker_account_id, blocked_account_id)
  on table public.member_blocks to authenticated;

-- Internal pair-level check for future discovery/request/conversation RLS.
-- It returns only a boolean for the caller's own pair; no block direction or
-- owner identity is exposed. The app_private schema is not exposed over PostgREST.
create or replace function app_private.member_pair_is_blocked(p_other_account_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select case
    when (select auth.uid()) is null
      or p_other_account_id is null
      or p_other_account_id = (select auth.uid())
    then true
    else exists (
      select 1
        from public.member_blocks block_edge
       where (
         block_edge.blocker_account_id = (select auth.uid())
         and block_edge.blocked_account_id = p_other_account_id
       )
       or (
         block_edge.blocker_account_id = p_other_account_id
         and block_edge.blocked_account_id = (select auth.uid())
       )
    )
  end;
$function$;

revoke all on function app_private.member_pair_is_blocked(uuid) from public, anon, authenticated;
grant execute on function app_private.member_pair_is_blocked(uuid) to authenticated;
comment on function app_private.member_pair_is_blocked(uuid) is
  'Private fail-closed bilateral block check; returns only whether the caller/target pair is blocked.';

create policy "members can read own outgoing blocks"
  on public.member_blocks for select
  to authenticated
  using (
    blocker_account_id = (select auth.uid())
    and (select app_private.current_account_is_not_closed())
  );

create policy "members can create own outgoing blocks"
  on public.member_blocks for insert
  to authenticated
  with check (
    blocker_account_id = (select auth.uid())
    and blocked_account_id <> (select auth.uid())
    and (select app_private.current_account_is_not_closed())
  );

create policy "members can remove own outgoing blocks"
  on public.member_blocks for delete
  to authenticated
  using (
    blocker_account_id = (select auth.uid())
    and (select app_private.current_account_is_not_closed())
  );
