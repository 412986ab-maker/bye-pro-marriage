drop function if exists public.member_blocks_list();
drop function if exists public.member_block_create(uuid);
drop function if exists public.member_block_remove(text);
drop function if exists app_private.list_my_member_blocks();
drop function if exists app_private.create_member_block(uuid);
drop function if exists app_private.remove_member_block(text);

grant select, delete on table public.member_blocks to authenticated;
grant insert (blocker_account_id, blocked_account_id)
  on table public.member_blocks to authenticated;

create policy "members can read codes for own outgoing blocks"
  on public.membership_codes for select
  to authenticated
  using (
    account_id is not null
    and (select app_private.current_account_is_not_closed())
    and exists (
      select 1 from public.member_blocks block_edge
       where block_edge.blocker_account_id = (select auth.uid())
         and block_edge.blocked_account_id = membership_codes.account_id
    )
  );
