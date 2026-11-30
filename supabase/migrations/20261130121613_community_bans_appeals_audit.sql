-- VIZ SAGA Community Safety: account bans, appeals and append-only moderation history.
-- This migration is committed to the preview branch only. Apply to the database only
-- after staging validation and an approved release window.

create table if not exists public.community_bans (
  id uuid primary key default gen_random_uuid(),
  target_user_id uuid not null references auth.users(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete restrict,
  reason text not null check (char_length(reason) between 8 and 500),
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  revoked_at timestamptz,
  revoked_by uuid references auth.users(id) on delete restrict,
  revocation_reason text,
  constraint community_bans_revocation_pair check (
    (revoked_at is null and revoked_by is null) or
    (revoked_at is not null and revoked_by is not null)
  )
);

create table if not exists public.community_ban_appeals (
  id uuid primary key default gen_random_uuid(),
  ban_id uuid not null references public.community_bans(id) on delete cascade,
  appellant_id uuid not null references auth.users(id) on delete cascade,
  appeal_message text not null check (char_length(appeal_message) between 20 and 2000),
  status text not null default 'pending' check (status in ('pending','accepted','rejected')),
  appeal_response text check (appeal_response is null or char_length(appeal_response)<=1000),
  reviewed_by uuid references auth.users(id) on delete restrict,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  constraint community_ban_appeals_review_pair check (
    (status='pending' and reviewed_by is null and reviewed_at is null) or
    (status<>'pending' and reviewed_by is not null and reviewed_at is not null)
  )
);

create table if not exists public.community_moderation_history (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users(id) on delete set null,
  subject_user_id uuid references auth.users(id) on delete set null,
  action text not null,
  target_type text not null,
  target_id uuid,
  reason text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists community_bans_target_created_idx
  on public.community_bans(target_user_id, created_at desc);
create index if not exists community_bans_active_idx
  on public.community_bans(target_user_id, expires_at)
  where revoked_at is null;
create index if not exists community_ban_appeals_pending_idx
  on public.community_ban_appeals(created_at)
  where status='pending';
create unique index if not exists community_ban_appeals_one_pending_per_ban_idx
  on public.community_ban_appeals(ban_id)
  where status='pending';
create index if not exists community_moderation_history_created_idx
  on public.community_moderation_history(created_at desc);

alter table public.community_bans enable row level security;
alter table public.community_ban_appeals enable row level security;
alter table public.community_moderation_history enable row level security;

revoke all on public.community_bans, public.community_ban_appeals, public.community_moderation_history
  from public, anon, authenticated;
grant select on public.community_bans, public.community_ban_appeals, public.community_moderation_history
  to authenticated;

drop policy if exists "Moderators read community bans" on public.community_bans;
create policy "Moderators read community bans"
  on public.community_bans for select to authenticated
  using ((select private.is_tournament_admin()));

drop policy if exists "Appellants and moderators read ban appeals" on public.community_ban_appeals;
create policy "Appellants and moderators read ban appeals"
  on public.community_ban_appeals for select to authenticated
  using (appellant_id=(select auth.uid()) or (select private.is_tournament_admin()));

drop policy if exists "Moderators read community moderation history" on public.community_moderation_history;
create policy "Moderators read community moderation history"
  on public.community_moderation_history for select to authenticated
  using ((select private.is_tournament_admin()));

create or replace function private.is_community_banned(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path=''
as $function$
  select exists (
    select 1
    from public.community_bans b
    where b.target_user_id=p_user_id
      and b.revoked_at is null
      and (b.expires_at is null or b.expires_at>pg_catalog.now())
  );
$function$;
revoke all on function private.is_community_banned(uuid) from public, anon, authenticated;

create or replace function private.is_current_user_community_banned()
returns boolean
language sql
stable
security definer
set search_path=''
as $function$
  select private.is_community_banned((select auth.uid()));
$function$;
revoke all on function private.is_current_user_community_banned() from public, anon;
grant execute on function private.is_current_user_community_banned() to authenticated;

create or replace function public.get_my_community_ban()
returns table (ban_id uuid, reason text, created_at timestamptz, expires_at timestamptz)
language sql
stable
security definer
set search_path=''
as $function$
  select b.id,b.reason,b.created_at,b.expires_at
  from public.community_bans b
  where b.target_user_id=(select auth.uid())
    and b.revoked_at is null
    and (b.expires_at is null or b.expires_at>pg_catalog.now())
  order by b.created_at desc
  limit 1;
$function$;
revoke all on function public.get_my_community_ban() from public, anon;
grant execute on function public.get_my_community_ban() to authenticated;

create or replace function public.submit_community_ban_appeal(p_ban_id uuid,p_message text)
returns uuid
language plpgsql
security definer
set search_path=''
as $function$
declare v_user_id uuid := auth.uid(); v_appeal_id uuid;
begin
  if v_user_id is null then raise exception 'Sign in to submit an appeal.'; end if;
  if p_message is null or pg_catalog.char_length(pg_catalog.btrim(p_message))<20
     or pg_catalog.char_length(p_message)>2000 then
    raise exception 'Appeal message must be between 20 and 2000 characters.';
  end if;
  if not exists (
    select 1 from public.community_bans b
    where b.id=p_ban_id and b.target_user_id=v_user_id
      and b.revoked_at is null
      and (b.expires_at is null or b.expires_at>pg_catalog.now())
  ) then raise exception 'No active community ban was found for this account.'; end if;

  insert into public.community_ban_appeals(ban_id,appellant_id,appeal_message)
  values(p_ban_id,v_user_id,pg_catalog.btrim(p_message))
  returning id into v_appeal_id;

  insert into public.community_moderation_history(actor_id,subject_user_id,action,target_type,target_id,reason)
  values(v_user_id,v_user_id,'ban_appeal_submitted','ban_appeal',v_appeal_id,'User submitted an appeal');
  return v_appeal_id;
end;
$function$;
revoke all on function public.submit_community_ban_appeal(uuid,text) from public, anon;
grant execute on function public.submit_community_ban_appeal(uuid,text) to authenticated;

create or replace function public.moderator_ban_community_user(
  p_target_user_id uuid,
  p_reason text,
  p_expires_at timestamptz default null
)
returns uuid
language plpgsql
security definer
set search_path=''
as $function$
declare v_actor_id uuid := auth.uid(); v_ban_id uuid;
begin
  if v_actor_id is null or not private.is_tournament_admin() then
    raise exception 'Moderator access required.';
  end if;
  if p_target_user_id is null or p_target_user_id=v_actor_id then
    raise exception 'You cannot issue a community ban to your own account.';
  end if;
  if p_reason is null or pg_catalog.char_length(pg_catalog.btrim(p_reason))<8
     or pg_catalog.char_length(p_reason)>500 then
    raise exception 'Provide a reason between 8 and 500 characters.';
  end if;
  if p_expires_at is not null and p_expires_at<=pg_catalog.now() then
    raise exception 'Ban expiry must be in the future.';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_target_user_id::text,0));
  if private.is_community_banned(p_target_user_id) then
    raise exception 'This account already has an active community ban.';
  end if;

  insert into public.community_bans(target_user_id,created_by,reason,expires_at)
  values(p_target_user_id,v_actor_id,pg_catalog.btrim(p_reason),p_expires_at)
  returning id into v_ban_id;

  insert into public.community_moderation_history(actor_id,subject_user_id,action,target_type,target_id,reason,metadata)
  values(v_actor_id,p_target_user_id,'community_ban_issued','community_ban',v_ban_id,pg_catalog.btrim(p_reason),
    pg_catalog.jsonb_build_object('expires_at',p_expires_at));
  return v_ban_id;
end;
$function$;
revoke all on function public.moderator_ban_community_user(uuid,text,timestamptz) from public, anon;
grant execute on function public.moderator_ban_community_user(uuid,text,timestamptz) to authenticated;

create or replace function public.moderator_revoke_community_ban(p_ban_id uuid,p_reason text default 'Moderator review')
returns boolean
language plpgsql
security definer
set search_path=''
as $function$
declare v_actor_id uuid := auth.uid(); v_ban public.community_bans%rowtype;
begin
  if v_actor_id is null or not private.is_tournament_admin() then
    raise exception 'Moderator access required.';
  end if;
  update public.community_bans
    set revoked_at=pg_catalog.now(),revoked_by=v_actor_id,
        revocation_reason=pg_catalog.left(pg_catalog.coalesce(nullif(pg_catalog.btrim(p_reason),''),'Moderator review'),500)
    where id=p_ban_id and revoked_at is null
    returning * into v_ban;
  if not found then return false; end if;

  insert into public.community_moderation_history(actor_id,subject_user_id,action,target_type,target_id,reason)
  values(v_actor_id,v_ban.target_user_id,'community_ban_revoked','community_ban',v_ban.id,v_ban.revocation_reason);
  return true;
end;
$function$;
revoke all on function public.moderator_revoke_community_ban(uuid,text) from public, anon;
grant execute on function public.moderator_revoke_community_ban(uuid,text) to authenticated;

create or replace function public.moderator_review_community_appeal(
  p_appeal_id uuid,
  p_decision text,
  p_response text default null
)
returns boolean
language plpgsql
security definer
set search_path=''
as $function$
declare v_actor_id uuid := auth.uid(); v_appeal public.community_ban_appeals%rowtype;
begin
  if v_actor_id is null or not private.is_tournament_admin() then
    raise exception 'Moderator access required.';
  end if;
  if p_decision is null or p_decision not in ('accepted','rejected') then
    raise exception 'Decision must be accepted or rejected.';
  end if;
  if p_response is not null and pg_catalog.char_length(p_response)>1000 then
    raise exception 'Appeal response cannot exceed 1000 characters.';
  end if;

  update public.community_ban_appeals
    set status=p_decision,appeal_response=nullif(pg_catalog.btrim(p_response),''),
        reviewed_by=v_actor_id,reviewed_at=pg_catalog.now()
    where id=p_appeal_id and status='pending'
    returning * into v_appeal;
  if not found then return false; end if;

  if p_decision='accepted' then
    update public.community_bans
      set revoked_at=pg_catalog.now(),revoked_by=v_actor_id,revocation_reason='Appeal accepted'
      where id=v_appeal.ban_id and revoked_at is null;
  end if;

  insert into public.community_moderation_history(actor_id,subject_user_id,action,target_type,target_id,reason,metadata)
  values(v_actor_id,v_appeal.appellant_id,'ban_appeal_'||p_decision,'ban_appeal',v_appeal.id,
    coalesce(v_appeal.appeal_response,'Appeal reviewed'),
    pg_catalog.jsonb_build_object('ban_id',v_appeal.ban_id,'decision',p_decision));
  return true;
end;
$function$;
revoke all on function public.moderator_review_community_appeal(uuid,text,text) from public, anon;
grant execute on function public.moderator_review_community_appeal(uuid,text,text) to authenticated;

-- Enforce active bans in the database, not only in the browser.
drop policy if exists "Signed in users submit pending posts" on public.community_posts;
create policy "Signed in users submit pending posts"
  on public.community_posts for insert to authenticated
  with check (
    author_id=(select auth.uid()) and status='pending'
    and approved_by is null and approved_at is null
    and not private.is_current_user_community_banned()
  );

drop policy if exists "Signed in users add pending comments" on public.community_comments;
create policy "Signed in users add pending comments"
  on public.community_comments for insert to authenticated
  with check (
    author_id=(select auth.uid()) and status='pending'
    and not private.is_community_banned((select auth.uid()))
    and exists(select 1 from public.community_posts p where p.id=post_id and p.status='approved')
    and (
      parent_comment_id is null or exists(
        select 1 from public.community_comments pc
        where pc.id=community_comments.parent_comment_id
          and pc.post_id=community_comments.post_id
          and pc.status='approved'
      )
    )
  );

drop policy if exists "Users react to approved posts" on public.community_reactions;
create policy "Users react to approved posts"
  on public.community_reactions for insert to authenticated
  with check (
    user_id=(select auth.uid())
    and not private.is_community_banned((select auth.uid()))
    and exists(select 1 from public.community_posts p where p.id=post_id and p.status='approved')
  );

drop policy if exists "Authors attach media to own pending posts" on public.community_post_media;
create policy "Authors attach media to own pending posts"
  on public.community_post_media for insert to authenticated
  with check (
    uploader_id=(select auth.uid())
    and not private.is_community_banned((select auth.uid()))
    and exists(select 1 from public.community_posts p where p.id=post_id and p.author_id=(select auth.uid()) and p.status='pending')
    and (select count(*) from public.community_post_media existing where existing.post_id=community_post_media.post_id)<5
  );

drop policy if exists "Users upload media to own community folder" on storage.objects;
create policy "Users upload media to own community folder"
  on storage.objects for insert to authenticated
  with check (
    bucket_id='community-media'
    and (storage.foldername(name))[1]=(select auth.uid())::text
    and not private.is_community_banned((select auth.uid()))
    and exists (
      select 1 from public.community_posts p
      where p.id::text=(storage.foldername(name))[2]
        and p.author_id=(select auth.uid())
        and p.status='pending'
    )
    and storage.extension(name) in ('jpg','jpeg','png','webp','gif','mp4','webm')
    and (metadata->>'size') ~ '^[0-9]+$'
    and (
      ((metadata->>'mimetype') in ('image/jpeg','image/png','image/webp','image/gif') and (metadata->>'size')::bigint<=8388608)
      or
      ((metadata->>'mimetype') in ('video/mp4','video/webm') and (metadata->>'size')::bigint<=31457280)
    )
  );

-- Every moderator status change is written to the append-only history table.
create or replace function private.log_community_moderation_change()
returns trigger
language plpgsql
security definer
set search_path=''
as $function$
declare v_subject uuid; v_action text; v_target_type text; v_reason text;
begin
  if old.status is not distinct from new.status then return new; end if;
  if auth.uid() is null or not private.is_tournament_admin() then return new; end if;

  v_target_type:=tg_table_name;
  if tg_table_name='community_posts' then
    v_subject:=new.author_id;
    v_action:='community_post_'||new.status;
    v_reason:=new.moderation_note;
  elsif tg_table_name='community_comments' then
    v_subject:=new.author_id;
    v_action:='community_comment_'||new.status;
  elsif tg_table_name='community_reports' then
    v_action:='community_report_'||new.status;
    v_reason:=new.reason;
  else
    return new;
  end if;

  insert into public.community_moderation_history(actor_id,subject_user_id,action,target_type,target_id,reason,metadata)
  values(auth.uid(),v_subject,v_action,v_target_type,new.id,v_reason,
    pg_catalog.jsonb_build_object('previous_status',old.status,'new_status',new.status));
  return new;
end;
$function$;
revoke all on function private.log_community_moderation_change() from public, anon, authenticated;

drop trigger if exists community_posts_moderation_history on public.community_posts;
create trigger community_posts_moderation_history
  after update of status on public.community_posts
  for each row execute function private.log_community_moderation_change();

drop trigger if exists community_comments_moderation_history on public.community_comments;
create trigger community_comments_moderation_history
  after update of status on public.community_comments
  for each row execute function private.log_community_moderation_change();

drop trigger if exists community_reports_moderation_history on public.community_reports;
create trigger community_reports_moderation_history
  after update of status on public.community_reports
  for each row execute function private.log_community_moderation_change();
