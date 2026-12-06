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
