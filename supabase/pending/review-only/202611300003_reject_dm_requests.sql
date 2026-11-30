-- REVIEW-ONLY: Direct messaging remains intentionally disabled. Do not apply unless DM reactivation is separately approved.
-- Allow a recipient to decline an incoming pending DM request.
create or replace function public.reject_dm(target_conversation_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare actor uuid := auth.uid();
begin
  if actor is null then raise exception 'Authentication required'; end if;
  update public.dm_conversations c
  set status='closed', updated_at=now()
  where c.id=target_conversation_id
    and c.status='pending'
    and c.created_by<>actor
    and exists (
      select 1 from public.dm_conversation_members m
      where m.conversation_id=c.id and m.user_id=actor
    );
  return found;
end;
$$;
revoke all on function public.reject_dm(uuid) from public, anon;
grant execute on function public.reject_dm(uuid) to authenticated;
