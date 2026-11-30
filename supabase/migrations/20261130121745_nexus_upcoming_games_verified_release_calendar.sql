-- NEXUS release calendar: read-only curated upcoming releases.
create table if not exists public.upcoming_games (
 id uuid primary key default gen_random_uuid(),
 slug text not null unique,
 title text not null,
 summary text not null,
 genres text[] not null default '{}',
 platforms text[] not null default '{}',
 developer text,
 publisher text,
 release_date date,
 release_window text,
 status text not null default 'announced' check (status in ('dated','window','announced')),
 official_url text,
 store_url text,
 trailer_url text,
 cover_image_url text,
 source_url text not null,
 region_tag text not null default 'global',
 featured boolean not null default false,
 last_verified_at date not null default current_date,
 created_at timestamptz not null default now(),
 constraint upcoming_games_release_info check (release_date is not null or coalesce(nullif(release_window,''),'') <> '')
);
alter table public.upcoming_games enable row level security;
revoke all on public.upcoming_games from public, anon, authenticated;
grant select on public.upcoming_games to anon, authenticated;
drop policy if exists "Upcoming games are publicly readable" on public.upcoming_games;
create policy "Upcoming games are publicly readable" on public.upcoming_games
 for select to anon, authenticated using (true);
comment on table public.upcoming_games is 'Editorially curated upcoming game releases. Public read-only; release details must be verified and refreshed.';

insert into public.upcoming_games
(slug,title,summary,genres,platforms,developer,publisher,release_date,release_window,status,official_url,store_url,source_url,region_tag,featured,last_verified_at)
values
('warhammer-40000-dawn-of-war-iv','Warhammer 40,000: Dawn of War IV','A new real-time strategy entry in the Dawn of War series.',array['Strategy','RTS'],array['PC'],'KING Art Games','Deep Silver','2026-12-03',null,'dated','https://www.dawnofwar4.com/','https://store.steampowered.com/app/2272360/','https://presse.plaion.com/en-US/DAWN-OF-WAR-IV-NOW-LAUNCHES-ON-DECEMBER-3','global',true,'2026-11-30'),
('path-of-exile-2-full-release','Path of Exile 2 — Version 1.0','The full release of the free-to-play action RPG, following its Early Access period.',array['Action RPG','RPG'],array['PC'],'Grinding Gear Games','Grinding Gear Games','2026-12-11',null,'dated','https://www.pathofexile.com/','https://store.steampowered.com/app/2694490/','https://store.steampowered.com/news/app/2694490/view/698779962638862661','global',true,'2026-11-30'),
('tomb-raider-legacy-of-atlantis','Tomb Raider: Legacy of Atlantis','A reimagining of Lara Croft’s original adventure.',array['Action Adventure','Exploration'],array['PC','PlayStation 5','Xbox Series X|S','Nintendo Switch 2'],'Crystal Dynamics; Flying Wild Hog','Amazon Game Studios','2027-02-12',null,'dated','https://www.playtombraider.com/en-gb/news/articles/preorders-are-open','https://store.steampowered.com/search/?term=Tomb+Raider+Legacy+of+Atlantis','https://www.playtombraider.com/en-gb/news/articles/preorders-are-open','global',true,'2026-11-30'),
('fable','Fable','A new entry in the Fable fantasy role-playing series.',array['RPG','Fantasy','Open World'],array['PC','Xbox Series X|S','PlayStation 5'],'Playground Games','Xbox Game Studios','2027-02-23',null,'dated','https://www.fablethegame.com/en-US/news/fable-faq','https://store.steampowered.com/search/?term=Fable','https://www.fablethegame.com/en-US/news/fable-faq','global',true,'2026-11-30')
on conflict (slug) do nothing;