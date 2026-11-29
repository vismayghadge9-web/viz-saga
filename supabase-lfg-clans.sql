-- VIZ SAGA: Looking for Group + Clans
-- Prepared for release. This file is intentionally NOT applied to the live database yet.

create table if not exists public.lfg_posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  game_slug text not null references public.games(slug) on delete cascade,
  title text not null check (char_length(title) between 5 and 90),
  platform text not null check (char_length(platform) between 2 and 40),
  region text not null default 'India' check (char_length(region) between 2 and 60),
  language text not null default 'English' check (char_length(language) between 2 and 40),
  preferred_role text not null default 'Any' check (char_length(preferred_role) <= 40),
  skill_level text not null default 'Any' check (skill_level in ('Any','Beginner','Casual','Intermediate','Advanced')),
  play_style text not null default 'Casual' check (play_style in ('Casual','Ranked','Competitive','Co-op')),
  team_size smallint not null default 2 check (team_size between 2 and 10),
  description text not null default '' check (char_length(description) <= 500),
  contact_link text check (contact_link is null or (contact_link like 'https://%' and char_length(contact_link) <= 300)),
  status text not null default 'open' check (status in ('open','closed')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '7 days')
);
create index if not exists lfg_posts_open_created_idx on public.lfg_posts(status, created_at desc);
create index if not exists lfg_posts_user_idx on public.lfg_posts(user_id);
create index if not exists lfg_posts_game_idx on public.lfg_posts(game_slug);

create table if not exists public.lfg_join_requests (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.lfg_posts(id) on delete cascade,
  requester_id uuid not null references public.profiles(id) on delete cascade,
  message text not null default '' check (char_length(message) <= 300),
  status text not null default 'pending' check (status in ('pending','accepted','declined','cancelled')),
  created_at timestamptz not null default now(),
  unique(post_id, requester_id)
);
create index if not exists lfg_requests_post_idx on public.lfg_join_requests(post_id,status);
create index if not exists lfg_requests_user_idx on public.lfg_join_requests(requester_id,created_at desc);

create table if not exists public.gaming_clans (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 3 and 40),
  tag text not null check (tag ~ '^[A-Z0-9]{2,6}$'),
  description text not null default '' check (char_length(description) <= 500),
  game_slug text not null references public.games(slug) on delete restrict,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  region text not null default 'India' check (char_length(region) between 2 and 60),
  language text not null default 'English' check (char_length(language) between 2 and 40),
  recruitment_open boolean not null default true,
  created_at timestamptz not null default now()
);
create unique index if not exists gaming_clans_name_lower_uidx on public.gaming_clans(lower(name));
create unique index if not exists gaming_clans_tag_lower_uidx on public.gaming_clans(lower(tag));
create index if not exists gaming_clans_game_idx on public.gaming_clans(game_slug);

create table if not exists public.gaming_clan_members (
  clan_id uuid not null references public.gaming_clans(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null default 'member' check (role in ('owner','officer','member')),
  status text not null default 'pending' check (status in ('pending','active')),
  joined_at timestamptz not null default now(),
  primary key(clan_id,user_id)
);
create index if not exists gaming_clan_members_user_idx on public.gaming_clan_members(user_id,status);
create index if not exists gaming_clan_members_clan_idx on public.gaming_clan_members(clan_id,status);

alter table public.lfg_posts enable row level security;
alter table public.lfg_join_requests enable row level security;
alter table public.gaming_clans enable row level security;
alter table public.gaming_clan_members enable row level security;

grant select on public.lfg_posts, public.gaming_clans, public.gaming_clan_members to anon, authenticated;
grant insert, update, delete on public.lfg_posts, public.gaming_clans, public.gaming_clan_members to authenticated;
grant select, insert, update, delete on public.lfg_join_requests to authenticated;

drop policy if exists "LFG posts are publicly readable" on public.lfg_posts;
create policy "LFG posts are publicly readable" on public.lfg_posts for select to anon, authenticated using (true);
drop policy if exists "Players create their own LFG posts" on public.lfg_posts;
create policy "Players create their own LFG posts" on public.lfg_posts for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "Players manage their own LFG posts" on public.lfg_posts;
create policy "Players manage their own LFG posts" on public.lfg_posts for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "Players delete their own LFG posts" on public.lfg_posts;
create policy "Players delete their own LFG posts" on public.lfg_posts for delete to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "LFG requests visible to requester and post owner" on public.lfg_join_requests;
create policy "LFG requests visible to requester and post owner" on public.lfg_join_requests for select to authenticated
using ((select auth.uid()) = requester_id or exists (select 1 from public.lfg_posts p where p.id = post_id and p.user_id = (select auth.uid())));
drop policy if exists "Players request to join open LFG posts" on public.lfg_join_requests;
create policy "Players request to join open LFG posts" on public.lfg_join_requests for insert to authenticated
with check ((select auth.uid()) = requester_id and exists (select 1 from public.lfg_posts p where p.id = post_id and p.status = 'open' and p.user_id <> (select auth.uid()) and p.expires_at > now()));
drop policy if exists "Requesters cancel their own pending request" on public.lfg_join_requests;
create policy "Requesters cancel their own pending request" on public.lfg_join_requests for update to authenticated
using ((select auth.uid()) = requester_id and status = 'pending')
with check ((select auth.uid()) = requester_id and status = 'cancelled');
drop policy if exists "Post owners review join requests" on public.lfg_join_requests;
create policy "Post owners review join requests" on public.lfg_join_requests for update to authenticated
using (exists (select 1 from public.lfg_posts p where p.id = post_id and p.user_id = (select auth.uid())))
with check (exists (select 1 from public.lfg_posts p where p.id = post_id and p.user_id = (select auth.uid())) and status in ('accepted','declined','cancelled'));

drop policy if exists "Clans are publicly readable" on public.gaming_clans;
create policy "Clans are publicly readable" on public.gaming_clans for select to anon, authenticated using (true);
drop policy if exists "Authenticated players create clans as owner" on public.gaming_clans;
create policy "Authenticated players create clans as owner" on public.gaming_clans for insert to authenticated with check ((select auth.uid()) = owner_id);
drop policy if exists "Clan owners manage clan details" on public.gaming_clans;
create policy "Clan owners manage clan details" on public.gaming_clans for update to authenticated using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
drop policy if exists "Clan owners delete clans" on public.gaming_clans;
create policy "Clan owners delete clans" on public.gaming_clans for delete to authenticated using ((select auth.uid()) = owner_id);

drop policy if exists "Clan rosters are publicly readable" on public.gaming_clan_members;
create policy "Clan rosters are publicly readable" on public.gaming_clan_members for select to anon, authenticated using (true);
drop policy if exists "Players request clan membership" on public.gaming_clan_members;
create policy "Players request clan membership" on public.gaming_clan_members for insert to authenticated
with check (
  (user_id = (select auth.uid()) and role = 'member' and status = 'pending'
    and exists (select 1 from public.gaming_clans c where c.id = clan_id and c.owner_id <> (select auth.uid()) and c.recruitment_open))
  or
  (user_id = (select auth.uid()) and role = 'owner' and status = 'active'
    and exists (select 1 from public.gaming_clans c where c.id = clan_id and c.owner_id = (select auth.uid())))
);
drop policy if exists "Clan owners approve or remove members" on public.gaming_clan_members;
create policy "Clan owners approve or remove members" on public.gaming_clan_members for update to authenticated
using (exists (select 1 from public.gaming_clans c where c.id = clan_id and c.owner_id = (select auth.uid())))
with check (exists (select 1 from public.gaming_clans c where c.id = clan_id and c.owner_id = (select auth.uid())));
drop policy if exists "Players leave clans or owners remove members" on public.gaming_clan_members;
create policy "Players leave clans or owners remove members" on public.gaming_clan_members for delete to authenticated
using (user_id = (select auth.uid()) or exists (select 1 from public.gaming_clans c where c.id = clan_id and c.owner_id = (select auth.uid())));

-- Least-privilege column grants: clients can only change request/member status.
revoke update on public.lfg_join_requests from authenticated;
grant update(status) on public.lfg_join_requests to authenticated;
revoke update on public.gaming_clan_members from authenticated;
grant update(status) on public.gaming_clan_members to authenticated;

drop policy if exists "Players leave clans or owners remove members" on public.gaming_clan_members;
create policy "Players leave clans or owners remove members" on public.gaming_clan_members for delete to authenticated
using (
  (user_id = (select auth.uid()) and role <> 'owner')
  or exists (select 1 from public.gaming_clans c where c.id = clan_id and c.owner_id = (select auth.uid()) and user_id <> (select auth.uid()))
);
