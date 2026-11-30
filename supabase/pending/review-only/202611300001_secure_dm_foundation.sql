-- REVIEW-ONLY: Direct messaging remains intentionally disabled. Do not apply unless DM reactivation is separately approved.
-- Secure direct-message foundation for VIZ SAGA.
-- Message bodies are ciphertext-only. Do not write plaintext into dm_messages.
-- E2EE is NOT active until a vetted client-side Signal Protocol implementation is integrated.

create table if not exists public.dm_conversations (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','accepted','closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  participant_low uuid references auth.users(id) on delete cascade,
  participant_high uuid references auth.users(id) on delete cascade
);
create unique index if not exists dm_conversations_pair_unique
  on public.dm_conversations(participant_low, participant_high)
  where participant_low is not null and participant_high is not null;

create table if not exists public.dm_conversation_members (
  conversation_id uuid not null references public.dm_conversations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  joined_at timestamptz not null default now(),
  last_read_at timestamptz,
  primary key (conversation_id, user_id)
);

create table if not exists public.dm_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.dm_conversations(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  client_message_id uuid not null,
  ciphertext text not null check (length(ciphertext) between 1 and 20000),
  crypto_version smallint not null default 1 check (crypto_version >= 1),
  created_at timestamptz not null default now(),
  unique (sender_id, client_message_id)
);

create index if not exists dm_members_user_idx on public.dm_conversation_members(user_id, conversation_id);
create index if not exists dm_messages_conversation_created_idx on public.dm_messages(conversation_id, created_at desc);

create table if not exists public.dm_blocks (
  blocker_id uuid not null references auth.users(id) on delete cascade,
  blocked_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

create table if not exists public.dm_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users(id) on delete cascade,
  reported_user_id uuid not null references auth.users(id) on delete cascade,
  conversation_id uuid references public.dm_conversations(id) on delete set null,
  message_id uuid references public.dm_messages(id) on delete set null,
  reason text not null check (reason in ('harassment','spam','threats','impersonation','other')),
  details text check (details is null or length(details) <= 1000),
  created_at timestamptz not null default now(),
  check (reporter_id <> reported_user_id)
);

create table if not exists public.user_crypto_devices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  device_label text not null default 'My device' check (length(device_label) between 1 and 60),
  protocol text not null check (protocol in ('signal')),
  identity_public_key text not null,
  signed_prekey_public text not null,
  signed_prekey_signature text not null,
  key_version integer not null default 1 check (key_version >= 1),
  created_at timestamptz not null default now(),
  revoked_at timestamptz
);
create index if not exists user_crypto_devices_user_active_idx on public.user_crypto_devices(user_id) where revoked_at is null;

alter table public.dm_conversations enable row level security;
alter table public.dm_conversation_members enable row level security;
alter table public.dm_messages enable row level security;
alter table public.dm_blocks enable row level security;
alter table public.dm_reports enable row level security;
alter table public.user_crypto_devices enable row level security;

create policy "DM members can read their conversations" on public.dm_conversations for select to authenticated
using (exists (select 1 from public.dm_conversation_members m where m.conversation_id=id and m.user_id=(select auth.uid())));
create policy "DM members can read membership" on public.dm_conversation_members for select to authenticated
using (exists (select 1 from public.dm_conversation_members m where m.conversation_id=dm_conversation_members.conversation_id and m.user_id=(select auth.uid())));
create policy "DM participants can read encrypted messages" on public.dm_messages for select to authenticated
using (exists (select 1 from public.dm_conversation_members m where m.conversation_id=dm_messages.conversation_id and m.user_id=(select auth.uid())));
create policy "DM participants can send encrypted messages" on public.dm_messages for insert to authenticated
with check (sender_id=(select auth.uid()) and exists (
  select 1 from public.dm_conversation_members m join public.dm_conversations c on c.id=m.conversation_id
  where m.conversation_id=dm_messages.conversation_id and m.user_id=(select auth.uid())
  and (c.status='accepted' or (c.status='pending' and c.created_by=(select auth.uid())))
));
create policy "Users manage their own blocks" on public.dm_blocks for all to authenticated
using (blocker_id=(select auth.uid())) with check (blocker_id=(select auth.uid()));
create policy "Users submit their own DM reports" on public.dm_reports for insert to authenticated
with check (reporter_id=(select auth.uid()));
create policy "Users read their own DM reports" on public.dm_reports for select to authenticated
using (reporter_id=(select auth.uid()));
create policy "Users manage their own crypto devices" on public.user_crypto_devices for all to authenticated
using (user_id=(select auth.uid())) with check (user_id=(select auth.uid()));
create policy "Authenticated users can discover active public device keys" on public.user_crypto_devices for select to authenticated
using (revoked_at is null);

revoke all on public.dm_conversations, public.dm_conversation_members, public.dm_messages, public.dm_blocks, public.dm_reports, public.user_crypto_devices from anon, public;
grant select on public.dm_conversations, public.dm_conversation_members, public.dm_messages, public.dm_reports to authenticated;
grant insert on public.dm_messages, public.dm_reports to authenticated;
grant select, insert, update, delete on public.dm_blocks to authenticated;
grant select, insert, update, delete on public.user_crypto_devices to authenticated;

create or replace function public.request_dm(target_user_id uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare actor uuid := auth.uid(); low_id uuid; high_id uuid; existing_id uuid; new_id uuid; pending_count integer;
begin
  if actor is null then raise exception 'Authentication required'; end if;
  if target_user_id is null or target_user_id=actor then raise exception 'Invalid recipient'; end if;
  if not exists (select 1 from auth.users u where u.id=target_user_id) then raise exception 'User not found'; end if;
  if exists (select 1 from public.dm_blocks b where (b.blocker_id=actor and b.blocked_id=target_user_id) or (b.blocker_id=target_user_id and b.blocked_id=actor)) then raise exception 'Messaging is unavailable for this user'; end if;
  select count(*) into pending_count from public.dm_conversations c where c.created_by=actor and c.status='pending' and c.created_at>now()-interval '24 hours';
  if pending_count>=5 then raise exception 'Daily message request limit reached'; end if;
  low_id:=least(actor,target_user_id); high_id:=greatest(actor,target_user_id);
  perform pg_advisory_xact_lock(hashtextextended(low_id::text||high_id::text,0));
  select c.id into existing_id from public.dm_conversations c where c.participant_low=low_id and c.participant_high=high_id limit 1;
  if existing_id is not null then return existing_id; end if;
  insert into public.dm_conversations(created_by,participant_low,participant_high) values(actor,low_id,high_id) returning id into new_id;
  insert into public.dm_conversation_members(conversation_id,user_id) values(new_id,actor),(new_id,target_user_id);
  return new_id;
end; $$;

create or replace function public.accept_dm(target_conversation_id uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
declare actor uuid:=auth.uid();
begin
  if actor is null then raise exception 'Authentication required'; end if;
  update public.dm_conversations c set status='accepted',updated_at=now()
  where c.id=target_conversation_id and c.status='pending' and c.created_by<>actor
  and exists(select 1 from public.dm_conversation_members m where m.conversation_id=c.id and m.user_id=actor)
  and not exists(select 1 from public.dm_blocks b where (b.blocker_id=actor and b.blocked_id=c.created_by) or (b.blocker_id=c.created_by and b.blocked_id=actor));
  return found;
end; $$;
revoke all on function public.request_dm(uuid) from public,anon;
revoke all on function public.accept_dm(uuid) from public,anon;
grant execute on function public.request_dm(uuid) to authenticated;
grant execute on function public.accept_dm(uuid) to authenticated;

create or replace function private.reject_blocked_dm_message()
returns trigger language plpgsql security definer set search_path = '' as $$
declare peer_id uuid;
begin
  select m.user_id into peer_id from public.dm_conversation_members m
  where m.conversation_id=new.conversation_id and m.user_id<>new.sender_id limit 1;
  if peer_id is null then raise exception 'Invalid direct message conversation'; end if;
  if exists(select 1 from public.dm_blocks b where (b.blocker_id=new.sender_id and b.blocked_id=peer_id) or (b.blocker_id=peer_id and b.blocked_id=new.sender_id)) then
    raise exception 'Messaging is unavailable for this user';
  end if;
  return new;
end; $$;
revoke all on function private.reject_blocked_dm_message() from public,anon,authenticated;
create trigger dm_messages_reject_blocked before insert on public.dm_messages
for each row execute function private.reject_blocked_dm_message();
