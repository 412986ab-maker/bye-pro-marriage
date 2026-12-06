drop policy if exists "members can read own outgoing blocks" on public.member_blocks;
drop policy if exists "members can create own outgoing blocks" on public.member_blocks;
drop policy if exists "members can remove own outgoing blocks" on public.member_blocks;
drop table if exists public.member_blocks;
