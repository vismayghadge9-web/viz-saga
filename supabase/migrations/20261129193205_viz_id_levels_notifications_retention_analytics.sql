-- VIZ ID XP integrity, private notifications, and privacy-minimised retention analytics.
create table if not exists public.user_notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references auth.users(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete set null,
  notification_type text not null check (notification_type in ('new_follower','new_comment','post_approved')),
  title text not null check (char_length(title) between 1 and 120),
  body text not null default '' check (char_length(body) <= 240),
  target_url text not null default 'profile.html' check (target_url in ('profile.html','community.html','network.html')),
  read_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.user_notifications enable row level security;
revoke all on public.user_notifications from anon, authenticated;
grant select on public.user_notifications to authenticated;
grant update (read_at) on public.user_notifications to authenticated;
create policy "Users read their own notifications" on public.user_notifications for select to authenticated using ((select auth.uid()) = recipient_id);
create policy "Users mark their own notifications read" on public.user_notifications for update to authenticated using ((select auth.uid()) = recipient_id) with check ((select auth.uid()) = recipient_id);
create index user_notifications_recipient_created_idx on public.user_notifications(recipient_id,created_at desc);
create index user_notifications_unread_idx on public.user_notifications(recipient_id,created_at desc) where read_at is null;

create or replace function private.recalculate_viz_id_xp(target_user_id uuid)
returns integer language plpgsql security definer set search_path = pg_catalog, public as $$
declare total_games integer := 0; completed_games integer := 0; distinct_genres integer := 0; earned_xp integer := 0;
begin
  if target_user_id is null then return 0; end if;
  select count(*),count(*) filter(where status='completed') into total_games,completed_games from public.user_game_library where user_id=target_user_id;
  select count(distinct lower(genre)) into distinct_genres from public.user_game_library library join public.games game on game.id=library.game_id cross join lateral unnest(game.genres) as genre where library.user_id=target_user_id;
  earned_xp := case when total_games>=1 then 25 else 0 end + case when total_games>=3 then 50 else 0 end + case when total_games>=10 then 100 else 0 end + case when completed_games>=1 then 50 else 0 end + case when completed_games>=5 then 100 else 0 end + case when distinct_genres>=3 then 75 else 0 end;
  update public.profiles set xp=earned_xp where id=target_user_id;
  return earned_xp;
end; $$;
revoke all on function private.recalculate_viz_id_xp(uuid) from public,anon,authenticated;

create or replace function private.refresh_viz_id_xp_from_library()
returns trigger language plpgsql security definer set search_path = pg_catalog,public,private as $$
begin
  if tg_op='DELETE' then perform private.recalculate_viz_id_xp(old.user_id); return old; end if;
  perform private.recalculate_viz_id_xp(new.user_id);
  if tg_op='UPDATE' and old.user_id is distinct from new.user_id then perform private.recalculate_viz_id_xp(old.user_id); end if;
  return new;
end; $$;
revoke all on function private.refresh_viz_id_xp_from_library() from public,anon,authenticated;
create trigger refresh_viz_id_xp_on_library_change after insert or update of user_id,game_id,status or delete on public.user_game_library for each row execute function private.refresh_viz_id_xp_from_library();

revoke update on public.profiles from anon,authenticated;
grant update (username,display_name,bio,favorite_game,platform,gaming_style,avatar_url,updated_at) on public.profiles to authenticated;
do $$ declare profile_row record; begin for profile_row in select id from public.profiles loop perform private.recalculate_viz_id_xp(profile_row.id); end loop; end; $$;

create or replace function private.notify_new_follower()
returns trigger language plpgsql security definer set search_path = pg_catalog,public as $$
begin
  if new.follower_id<>new.following_id then
    insert into public.user_notifications(recipient_id,actor_id,notification_type,title,body,target_url)
    values(new.following_id,new.follower_id,'new_follower','New follower','Someone started following your VIZ ID.','network.html');
  end if;
  return new;
end; $$;
revoke all on function private.notify_new_follower() from public,anon,authenticated;
create trigger notify_user_on_new_follower after insert on public.user_follows for each row execute function private.notify_new_follower();

create or replace function private.notify_community_comment_approved()
returns trigger language plpgsql security definer set search_path = pg_catalog,public as $$
begin
  if new.status='approved' and old.status is distinct from 'approved' then
    insert into public.user_notifications(recipient_id,actor_id,notification_type,title,body,target_url)
    select post.author_id,new.author_id,'new_comment','New comment on your discussion','A comment on your community post was approved.','community.html'
    from public.community_posts post where post.id=new.post_id and post.status='approved' and post.author_id<>new.author_id;
  end if;
  return new;
end; $$;
revoke all on function private.notify_community_comment_approved() from public,anon,authenticated;
create trigger notify_post_author_on_approved_comment after update of status on public.community_comments for each row execute function private.notify_community_comment_approved();

create or replace function private.notify_author_on_approved_post()
returns trigger language plpgsql security definer set search_path = pg_catalog,public as $$
begin
  if new.status='approved' and old.status is distinct from 'approved' then
    insert into public.user_notifications(recipient_id,actor_id,notification_type,title,body,target_url)
    values(new.author_id,new.approved_by,'post_approved','Your discussion is now live','Your community post has passed review and is visible to players.','community.html');
  end if;
  return new;
end; $$;
revoke all on function private.notify_author_on_approved_post() from public,anon,authenticated;
create trigger notify_author_on_approved_post after update of status on public.community_posts for each row execute function private.notify_author_on_approved_post();

create table if not exists public.user_activity_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  event_type text not null check(event_type in ('page_view','follow','library_add','community_post','community_comment')),
  page_key text not null check(page_key in ('home','games','game','community','players','profile','network','release-calendar','news','other')),
  session_id uuid,
  occurred_at timestamptz not null default now()
);
alter table public.user_activity_events enable row level security;
revoke all on public.user_activity_events from anon,authenticated;
grant insert,select on public.user_activity_events to authenticated;
create policy "Users log their own page views" on public.user_activity_events for insert to authenticated with check((select auth.uid())=user_id and event_type='page_view');
create policy "Only authorised admins view activity events" on public.user_activity_events for select to authenticated using(private.is_tournament_admin());
create unique index user_activity_page_view_session_unique on public.user_activity_events(user_id,session_id,page_key) where event_type='page_view' and session_id is not null;
create index user_activity_events_occurred_idx on public.user_activity_events(occurred_at desc);
create index user_activity_events_user_occurred_idx on public.user_activity_events(user_id,occurred_at desc);

create or replace function private.log_user_activity_event()
returns trigger language plpgsql security definer set search_path = pg_catalog,public as $$
declare activity_user_id uuid; activity_type text; activity_page text;
begin
  if tg_table_name='user_follows' then activity_user_id:=new.follower_id; activity_type:='follow'; activity_page:='network';
  elsif tg_table_name='user_game_library' then if tg_op<>'INSERT' then return new; end if; activity_user_id:=new.user_id; activity_type:='library_add'; activity_page:='profile';
  elsif tg_table_name='community_posts' then if tg_op<>'UPDATE' or new.status<>'approved' or old.status='approved' then return new; end if; activity_user_id:=new.author_id; activity_type:='community_post'; activity_page:='community';
  elsif tg_table_name='community_comments' then if tg_op<>'UPDATE' or new.status<>'approved' or old.status='approved' then return new; end if; activity_user_id:=new.author_id; activity_type:='community_comment'; activity_page:='community';
  else return new; end if;
  insert into public.user_activity_events(user_id,event_type,page_key) values(activity_user_id,activity_type,activity_page);
  return new;
end; $$;
revoke all on function private.log_user_activity_event() from public,anon,authenticated;
create trigger log_follow_activity after insert on public.user_follows for each row execute function private.log_user_activity_event();
create trigger log_library_add_activity after insert on public.user_game_library for each row execute function private.log_user_activity_event();
create trigger log_approved_post_activity after update of status on public.community_posts for each row execute function private.log_user_activity_event();
create trigger log_approved_comment_activity after update of status on public.community_comments for each row execute function private.log_user_activity_event();

create or replace view public.retention_daily_metrics with (security_invoker=true) as
with first_seen as (select user_id,min((occurred_at at time zone 'UTC')::date) first_activity_date from public.user_activity_events group by user_id)
select (events.occurred_at at time zone 'UTC')::date activity_date,
count(*) filter(where events.event_type='page_view')::bigint page_views,
count(distinct events.user_id)::bigint active_users,
count(distinct events.user_id) filter(where first_seen.first_activity_date<(events.occurred_at at time zone 'UTC')::date)::bigint returning_users
from public.user_activity_events events join first_seen using(user_id)
group by (events.occurred_at at time zone 'UTC')::date;

create or replace view public.retention_cohort_metrics with (security_invoker=true) as
with first_seen as (select user_id,date_trunc('week',min(occurred_at))::date cohort_week from public.user_activity_events group by user_id),
cohort_sizes as (select cohort_week,count(*)::bigint cohort_users from first_seen group by cohort_week),
weekly_active as (select distinct user_id,date_trunc('week',occurred_at)::date activity_week from public.user_activity_events)
select first_seen.cohort_week,weekly_active.activity_week,((weekly_active.activity_week-first_seen.cohort_week)/7)::integer week_number,cohort_sizes.cohort_users,
count(distinct weekly_active.user_id)::bigint retained_users,
round((count(distinct weekly_active.user_id)::numeric/nullif(cohort_sizes.cohort_users,0))*100,1) retention_percent
from first_seen join weekly_active using(user_id) join cohort_sizes using(cohort_week)
where weekly_active.activity_week>=first_seen.cohort_week
group by first_seen.cohort_week,weekly_active.activity_week,cohort_sizes.cohort_users;

revoke all on public.retention_daily_metrics,public.retention_cohort_metrics from anon,authenticated;
grant select on public.retention_daily_metrics,public.retention_cohort_metrics to authenticated;
