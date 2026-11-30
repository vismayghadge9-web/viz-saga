-- REVIEW-ONLY: Direct messaging remains intentionally disabled. Do not apply unless DM reactivation is separately approved.
-- Permit a fresh request after a previous conversation was declined/closed.
create or replace function public.request_dm(target_user_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid := auth.uid();
  low_id uuid;
  high_id uuid;
  existing_id uuid;
  existing_status text;
  new_id uuid;
  pending_count integer;
begin
  if actor is null then raise exception 'Authentication required'; end if;
  if target_user_id is null or target_user_id=actor then raise exception 'Invalid recipient'; end if;
  if not exists (select 1 from auth.users u where u.id=target_user_id) then raise exception 'User not found'; end if;
  if exists (
    select 1 from public.dm_blocks b
    where (b.blocker_id=actor and b.blocked_id=target_user_id)
       or (b.blocker_id=target_user_id and b.blocked_id=actor)
  ) then raise exception 'Messaging is unavailable for this user'; end if;

  low_id:=least(actor,target_user_id);
  high_id:=greatest(actor,target_user_id);
  perform pg_advisory_xact_lock(hashtextextended(low_id::text||high_id::text,0));

  select c.id,c.status into existing_id,existing_status
  from public.dm_conversations c
  where c.participant_low=low_id and c.participant_high=high_id
  for update;

  if existing_id is not null and existing_status<>'closed' then
    return existing_id;
  end if;

  select count(*) into pending_count
  from public.dm_conversations c
  where c.created_by=actor and c.status='pending'
    and c.created_at>now()-interval '24 hours';
  if pending_count>=5 then raise exception 'Daily message request limit reached'; end if;

  if existing_id is not null then
    update public.dm_conversations
      set status='pending',created_by=actor,created_at=now(),updated_at=now()
      where id=existing_id;
    return existing_id;
  end if;

  insert into public.dm_conversations(created_by,participant_low,participant_high)
  values(actor,low_id,high_id) returning id into new_id;
  insert into public.dm_conversation_members(conversation_id,user_id)
  values(new_id,actor),(new_id,target_user_id);
  return new_id;
end;
$$;
revoke all on function public.request_dm(uuid) from public,anon;
grant execute on function public.request_dm(uuid) to authenticated;
