-- REVIEW-ONLY: Production already has a newer community schema with ban-aware RLS. Applying this older draft would risk replacing newer security policies.
create table if not exists public.community_games (
 id uuid primary key default gen_random_uuid(), slug text not null unique, name text not null,
 description text not null default '', category text not null default 'multi-platform',
 is_featured boolean not null default false, is_active boolean not null default true,
 created_at timestamptz not null default now()
);
alter table public.community_games enable row level security;
revoke all on public.community_games from public,anon,authenticated;
grant select on public.community_games to anon,authenticated;
drop policy if exists "Active game communities are public" on public.community_games;
create policy "Active game communities are public" on public.community_games for select to anon,authenticated using(is_active=true);
drop policy if exists "Moderators manage game communities" on public.community_games;
create policy "Moderators manage game communities" on public.community_games for all to authenticated using(private.is_tournament_admin()) with check(private.is_tournament_admin());
alter table public.community_posts add column if not exists game_slug text references public.community_games(slug) on update cascade on delete set null;
create index if not exists community_posts_game_feed_idx on public.community_posts(game_slug,status,created_at desc);
insert into public.community_games(slug,name,description,category,is_featured) values
('gta','Grand Theft Auto','Stories, missions, updates, roleplay and gameplay moments','action',true),
('valorant','VALORANT','Agent lineups, ranked plays, esports and tactics','fps',true),
('minecraft','Minecraft','Builds, survival worlds, redstone and servers','sandbox',true),
('fortnite','Fortnite','Battle royale, creative maps and events','battle-royale',true),
('bgmi','BGMI','Squad tactics, competitive matches and highlights','mobile',true),
('free-fire','Free Fire','Clutches, characters, events and squad talk','mobile',true),
('call-of-duty','Call of Duty','Multiplayer, Warzone, loadouts and campaigns','fps',true),
('roblox','Roblox','Experiences, game creation and discoveries','sandbox',false),
('apex-legends','Apex Legends','Legends, ranked matches and competitive play','fps',false),
('genshin-impact','Genshin Impact','Characters, builds, quests and exploration','rpg',false),
('one-piece','One Piece Games','OPBR, Pirate Warriors and One Piece gaming','anime',false),
('playstation','PlayStation','PS5 games, features, trophies and recommendations','platform',false),
('pc-gaming','PC Gaming','PC builds, performance, mods and game discovery','platform',false),
('indie-games','Indie Games','Discover and discuss independent games','discovery',false)
on conflict(slug) do update set name=excluded.name,description=excluded.description,category=excluded.category,is_featured=excluded.is_featured,is_active=true;
