-- REVIEW-ONLY: Direct messaging remains intentionally disabled. Do not apply unless DM reactivation is separately approved.
-- Avoid recursive RLS evaluation between DM conversations and membership rows.
create or replace function private.is_dm_member(target_conversation_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.dm_conversation_members m
    where m.conversation_id=target_conversation_id
      and m.user_id=(select auth.uid())
  );
$$;

create or replace function private.can_send_dm(target_conversation_id uuid, target_sender_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select target_sender_id=(select auth.uid()) and exists (
    select 1
    from public.dm_conversation_members m
    join public.dm_conversations c on c.id=m.conversation_id
    where m.conversation_id=target_conversation_id
      and m.user_id=(select auth.uid())
      and (
        c.status='accepted'
        or (c.status='pending' and c.created_by=(select auth.uid()))
      )
  );
$$;

revoke all on function private.is_dm_member(uuid) from public, anon;
revoke all on function private.can_send_dm(uuid,uuid) from public, anon;
grant usage on schema private to authenticated;
grant execute on function private.is_dm_member(uuid) to authenticated;
grant execute on function private.can_send_dm(uuid,uuid) to authenticated;

drop policy if exists "DM members can read their conversations" on public.dm_conversations;
create policy "DM members can read their conversations" on public.dm_conversations
for select to authenticated using (private.is_dm_member(id));

drop policy if exists "DM members can read membership" on public.dm_conversation_members;
create policy "DM members can read membership" on public.dm_conversation_members
for select to authenticated using (private.is_dm_member(conversation_id));

drop policy if exists "DM participants can read encrypted messages" on public.dm_messages;
create policy "DM participants can read encrypted messages" on public.dm_messages
for select to authenticated using (private.is_dm_member(conversation_id));

drop policy if exists "DM participants can send encrypted messages" on public.dm_messages;
create policy "DM participants can send encrypted messages" on public.dm_messages
for insert to authenticated
with check (private.can_send_dm(conversation_id,sender_id));
