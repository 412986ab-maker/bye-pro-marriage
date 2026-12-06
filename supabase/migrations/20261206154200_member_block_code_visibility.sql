-- A member may read the public membership code of an account they
-- currently block. The block row is visible only to its creator through RLS,
-- and removing the outgoing block automatically removes this code-read path.
create policy "members can read codes for own outgoing blocks"
  on public.membership_codes for select
  to authenticated
  using (
    account_id is not null
    and (select app_private.current_account_is_not_closed())
    and exists (
      select 1
        from public.member_blocks block_edge
       where block_edge.blocker_account_id = (select auth.uid())
         and block_edge.blocked_account_id = membership_codes.account_id
    )
  );
