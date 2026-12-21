-- VIZ SAGA NEXUS catalogue expansion proposal — 2026-12-21
-- REVIEW ONLY. This file is intentionally under supabase/pending/.
-- Do not execute in production or as a migration without human review.
-- All source URLs below were checked on 2026-12-21. Steam store pages are used
-- as first-party PC storefront records for title, developer, publisher, genre
-- and PC availability. Indian upcoming records use the developers' own sites.
-- New game rows use the existing public.games / public.game_studios schema.
-- Inserts are idempotent and do not overwrite existing catalogue rows.

insert into public.game_studios
(slug,name,founded_year,headquarters,country,overview,history,official_url,source_url)
values
('warhorse-studios','Warhorse Studios',2011,'Prague','Czech Republic','Developer of historically grounded role-playing games.','Warhorse Studios developed the Kingdom Come series.','https://www.kingdomcomerpg.com/','https://store.steampowered.com/app/1771300/'),
('hazelight-studios','Hazelight Studios',2014,'Stockholm','Sweden','Independent studio focused on cooperative narrative games.','Hazelight Studios developed cooperative adventures including Split Fiction.','https://www.hazelight.se/','https://store.steampowered.com/app/2001120/'),
('dogubomb','Dogubomb',null,null,null,'Independent game developer behind Blue Prince.','Dogubomb developed the puzzle-strategy adventure Blue Prince.','https://store.steampowered.com/app/1569580/','https://store.steampowered.com/app/1569580/'),
('11-bit-studios','11 bit studios',2010,'Warsaw','Poland','Game developer and publisher known for narrative and strategy games.','11 bit studios developed The Alters.','https://www.11bitstudios.com/','https://store.steampowered.com/app/1601570/'),
('funcom','Funcom',1993,'Oslo','Norway','Game developer and publisher known for online and survival games.','Funcom developed Dune: Awakening.','https://www.funcom.com/','https://store.steampowered.com/app/1172710/'),
('tvgs','TVGS',null,null,null,'Independent developer behind Schedule I.','TVGS developed Schedule I, released in Early Access in 2025.','https://store.steampowered.com/app/3164500/','https://store.steampowered.com/app/3164500/'),
('adhoc-studio','AdHoc Studio',2018,'Los Angeles','United States','Independent studio creating narrative-driven games.','AdHoc Studio developed Dispatch.','https://www.adhocstudio.com/','https://store.steampowered.com/app/2592160/'),
('semiwork','semiwork',null,'Sweden','Sweden','Independent game studio behind cooperative horror game R.E.P.O.','semiwork developed R.E.P.O., first released in Early Access in 2025.','https://store.steampowered.com/app/3241660/','https://store.steampowered.com/app/3241660/'),
('team-peak','Team PEAK',null,null,null,'Collaborative indie development team behind PEAK.','Team PEAK developed the cooperative climbing game PEAK.','https://store.steampowered.com/app/3527290/','https://store.steampowered.com/app/3527290/'),
('obsidian-entertainment','Obsidian Entertainment',2003,'Irvine, California','United States','Developer of role-playing games.','Obsidian Entertainment developed Avowed.','https://www.obsidian.net/','https://store.steampowered.com/app/2457220/'),
('ales-devs-games','Ales Devs Games',null,'Kerala','India','Independent Indian developer creating story-led PC games.','Ales Devs Games developed Thekku Island, a psychological horror game set in Kerala.','https://store.steampowered.com/app/3889480/','https://store.steampowered.com/app/3889480/'),
('tech-absurdist','techabsurdist',null,'Jharkhand','India','Independent Indian developer creating experimental narrative games.','techabsurdist developed Hermitage, a survival-horror game set in Jharkhand.','https://tech-absurdist.itch.io/','https://store.steampowered.com/app/4888240/'),
('dormroom-studios','Dormroom Studios',null,'India','India','Small Indian studio creating story-led single-player PC games.','Dormroom Studios is developing Neon Fragments.','https://neonfragments.com/','https://neonfragments.com/'),
('moonshine-interactive','Moonshine Interactive',null,'Chennai','India','Independent Indian studio creating original narrative games.','Moonshine Interactive is developing the cyberpunk action-adventure Esperance.','https://www.moonshineinteractive.com/','https://www.moonshineinteractive.com/'),
('redwills-interactive','RedWills Interactive',null,'Kerala','India','Independent Indian game studio creating original action-adventure games.','RedWills Interactive is developing the historical action RPG Project Z.','https://www.redwills.com/','https://www.redwills.com/games/project-z'),
('sen-and-bhakta-interactive','Sen and Bhakta Interactive',null,'Bengaluru','India','Independent Indian studio creating cinematic action-adventures.','Sen and Bhakta Interactive is developing Vayuputra Hanuman for PC.','https://senandbhaktainteractive.com/','https://senandbhaktainteractive.com/'),
('shivaansh-artvision','Shivaansh ArtVision',null,'Ahmedabad','India','Independent Indian game studio creating culturally rooted action-adventures.','Shivaansh ArtVision is developing Durga: The Lionhearted.','https://durga.shivaanshartvision.com/','https://durga.shivaanshartvision.com/')
on conflict (slug) do nothing;

with seed(slug,title,short_description,description,genres,platforms,release_date,release_note,studio_slug,publisher,official_url,store_url,source_url,featured) as (
values
('kingdom-come-deliverance-ii','Kingdom Come: Deliverance II','A story-driven open-world action RPG set in medieval Europe.','Continue Henry’s journey in a historically grounded role-playing adventure built around exploration, combat and consequential choices.',array['RPG','Action','Adventure','Open World'],array['PC'],'2025-02-04','PC release date; full release.', 'warhorse-studios','Deep Silver','https://www.kingdomcomerpg.com/','https://store.steampowered.com/app/1771300/','https://store.steampowered.com/app/1771300/',true),
('split-fiction','Split Fiction','A cooperative adventure that jumps between science-fiction and fantasy worlds.','A two-player cooperative action-adventure from Hazelight Studios, designed around shared puzzles, varied mechanics and a split-world story.',array['Action','Adventure','Co-op'],array['PC'],'2025-03-06','PC release date; global launch.','hazelight-studios','Electronic Arts','https://www.ea.com/games/split-fiction','https://store.steampowered.com/app/2001120/','https://store.steampowered.com/app/2001120/',true),
('blue-prince','Blue Prince','A puzzle-strategy adventure about a mansion whose rooms change every day.','Explore the shifting rooms of Mt. Holly in a single-player mystery that combines exploration, deduction and roguelite structure.',array['Adventure','Indie','Strategy','Puzzle'],array['PC'],'2025-04-10','PC release date; full release.','dogubomb','Raw Fury','https://store.steampowered.com/app/1569580/','https://store.steampowered.com/app/1569580/','https://store.steampowered.com/app/1569580/',true),
('the-alters','The Alters','A science-fiction survival game about creating alternate versions of yourself.','Manage a remote survival base and build relationships with alternate versions of Jan Dolski in a story-led sci-fi survival adventure.',array['Survival','Strategy','Adventure','Sci-Fi'],array['PC'],'2025-06-13','PC release date; full release.','11-bit-studios','11 bit studios','https://www.11bitstudios.com/games/the-alters/','https://store.steampowered.com/app/1601570/','https://store.steampowered.com/app/1601570/',true),
('dune-awakening','Dune: Awakening','An open-world survival adventure set on Arrakis.','Survive the deserts of Arrakis, gather resources, build, explore and navigate the political dangers of the Dune universe.',array['Survival','Adventure','Open World','Action'],array['PC'],'2025-06-10','PC release date; global launch.','funcom','Funcom','https://duneawakening.com/','https://store.steampowered.com/app/1172710/','https://store.steampowered.com/app/1172710/',true),
('schedule-i','Schedule I','An open-ended crime and business simulation with co-op support.','Build an underground business in Hyland Point, manage properties and staff, and expand an empire in this Early Access simulation.',array['Simulation','Indie','Strategy','Management'],array['PC'],'2025-03-24','PC Early Access release date; still marked Early Access on Steam at the date checked.','tvgs','TVGS','https://store.steampowered.com/app/3164500/','https://store.steampowered.com/app/3164500/','https://store.steampowered.com/app/3164500/',false),
('arc-raiders','ARC Raiders','A multiplayer extraction adventure against a mechanised threat.','Scavenge and survive in a hostile future Earth in a third-person extraction shooter from Embark Studios.',array['Shooter','Action','Extraction','Multiplayer'],array['PC'],'2025-10-30','PC release date; global launch.','embark-studios','Embark Studios','https://arcraiders.com/','https://store.steampowered.com/app/1808500/','https://store.steampowered.com/app/1808500/',true),
('doom-the-dark-ages','DOOM: The Dark Ages','A cinematic single-player prequel to DOOM (2016) and DOOM Eternal.','Fight through a medieval war against Hell in this single-player first-person action game from id Software.',array['Action','FPS','Singleplayer'],array['PC'],'2025-05-14','PC release date; Steam lists 14 May 2025.','id-software','Bethesda Softworks','https://doom.bethesda.net/','https://store.steampowered.com/app/3017860/','https://store.steampowered.com/app/3017860/',true),
('dispatch','Dispatch','A superhero workplace comedy built around choices and team management.','Manage a team of misfit heroes, assign emergency responses and navigate office relationships in an episodic narrative strategy adventure.',array['Adventure','Indie','Strategy','Narrative'],array['PC'],'2025-10-22','PC release date; all episodes released.','adhoc-studio','AdHoc Studio','https://www.adhocstudio.com/','https://store.steampowered.com/app/2592160/','https://store.steampowered.com/app/2592160/',true),
('repo','R.E.P.O.','A physics-driven online co-op horror game about extracting valuable objects.','Work with up to six players to retrieve valuable objects while navigating dangerous environments in a cooperative horror game.',array['Action','Horror','Co-op','Early Access'],array['PC'],'2025-02-26','PC Early Access release date; remains in Early Access at the date checked.','semiwork','semiwork','https://store.steampowered.com/app/3241660/','https://store.steampowered.com/app/3241660/','https://store.steampowered.com/app/3241660/',true),
('peak','PEAK','A cooperative climbing adventure about reaching the summit of a dangerous island.','Climb a procedurally changing mountain alone or with friends in a physics-driven cooperative adventure.',array['Adventure','Indie','Co-op','Survival'],array['PC'],'2025-06-16','PC release date; global launch.','team-peak','Aggro Crab; Landfall','https://store.steampowered.com/app/3527290/','https://store.steampowered.com/app/3527290/','https://store.steampowered.com/app/3527290/',true),
('avowed','Avowed','A first-person fantasy RPG set in the world of Eora.','Explore the Living Lands, shape alliances and battle supernatural threats in a first-person role-playing game from Obsidian Entertainment.',array['RPG','Action','Fantasy'],array['PC'],'2025-02-18','PC release date; global launch.','obsidian-entertainment','Xbox Game Studios','https://avowed.obsidian.net/','https://store.steampowered.com/app/2457220/','https://store.steampowered.com/app/2457220/',true),
('thekku-island','Thekku Island','A psychological first-person horror game set on a remote island in Kerala.','Search for a missing wife on a fictional island in 1980s Kerala, uncovering local folklore and unsettling secrets.',array['Horror','Adventure','Survival','Indie'],array['PC'],'2026-02-26','Steam PC release date.','ales-devs-games','Ales Devs Games','https://store.steampowered.com/app/3889480/','https://store.steampowered.com/app/3889480/','https://store.steampowered.com/app/3889480/',true),
('hermitage','Hermitage','A first-person survival-horror game set in the rain-soaked forests of Jharkhand.','A grief-focused survival-horror experience in which resource management and environmental transformation shape the player’s journey.',array['Horror','Survival','Indie'],array['PC'],'2026-08-03','Steam lists 3 August 2026; a press-kit factsheet lists 4 August, likely a timezone/date-label discrepancy. Keep the Steam storefront date and flag for editorial confirmation.','tech-absurdist','techabsurdist','https://store.steampowered.com/app/4888240/','https://store.steampowered.com/app/4888240/','https://store.steampowered.com/app/4888240/',true),
('neon-fragments','Neon Fragments','A narrative-driven first-person shooter set in a fractured future city.','A single-player FPS about a lone drifter piecing together a story through phone calls and exploration in a fractured city.',array['Action','Shooter','Indie','Narrative'],array['PC'],'2027-04-30','Developer website confirms 30 April 2027 on Steam; exact date.','dormroom-studios','Dormroom Studios','https://neonfragments.com/','https://store.steampowered.com/app/3641020/Neon_Fragments/','https://neonfragments.com/',true),
('esperance','ESPERANCE','A story-driven cyberpunk action-adventure set in Silver City.','A third-person narrative action-adventure about an individual confronting an artificial-intelligence-controlled society.',array['Action','Adventure','Indie','Sci-Fi'],array['PC','PlayStation 5','Xbox Series X|S'],null,'Target release Q4 2027; exact date not announced.','moonshine-interactive','Moonshine Interactive','https://www.moonshineinteractive.com/','https://www.moonshineinteractive.com/','https://www.moonshineinteractive.com/',true),
('project-z','Project Z','A historical action-adventure RPG inspired by Kerala’s history.','A single-player historical action-adventure in development by RedWills Interactive, blending exploration, stealth and melee combat.',array['Action','Adventure','RPG','Indie'],array['PC'],null,'In development; release date TBA.','redwills-interactive','RedWills Interactive','https://www.redwills.com/games/project-z','https://www.redwills.com/games/project-z','https://www.redwills.com/games/project-z/',true),
('vayuputra-hanuman','Vayuputra Hanuman','A cinematic action-adventure inspired by the Ramayana.','A third-person single-player action-adventure in development by Bengaluru-based Sen and Bhakta Interactive.',array['Action','Adventure','Indie'],array['PC'],null,'Official developer site currently targets PC in 2028; exact date TBA.','sen-and-bhakta-interactive','Sen and Bhakta Interactive','https://senandbhaktainteractive.com/','https://senandbhaktainteractive.com/','https://senandbhaktainteractive.com/',true),
('durga-the-lionhearted','Durga: The Lionhearted','A story-driven action-adventure rooted in Indian mythology.','Explore ancient Indian forests, solve elemental puzzles and protect a village in a single-player adventure from Ahmedabad-based Shivaansh ArtVision.',array['Action','Adventure','Indie','RPG'],array['PC'],null,'Coming to PC; Steam and developer site list release date as TBA.','shivaansh-artvision','Shivaansh ArtVision','https://durga.shivaanshartvision.com/','https://store.steampowered.com/app/3598280/','https://store.steampowered.com/app/3598280/',true)
)
insert into public.games
(slug,title,short_description,description,genres,platforms,release_date,release_note,developer_studio_id,publisher,official_url,store_urls,cover_image_url,source_url,featured)
select s.slug,s.title,s.short_description,s.description,s.genres,s.platforms,s.release_date,s.release_note,st.id,s.publisher,
nullif(s.official_url,''),jsonb_build_array(s.store_url),null,s.source_url,s.featured
from seed s left join public.game_studios st on st.slug=s.studio_slug
on conflict (slug) do nothing;

-- Release Radar refresh:
-- These two dated records have now passed. Keep their public.games entries as released games.
delete from public.upcoming_games
where slug in ('warhammer-40000-dawn-of-war-iv','path-of-exile-2-full-release');

-- Re-check and retain the confirmed future dates from the publishers.
update public.upcoming_games
set last_verified_at='2026-12-21',
    source_url='https://www.playtombraider.com/en-gb/news/articles/preorders-are-open',
    status='dated',release_date='2027-02-12',release_window=null
where slug='tomb-raider-legacy-of-atlantis';

update public.upcoming_games
set last_verified_at='2026-12-21',
    source_url='https://www.fablethegame.com/en-US/news/fable-faq',
    status='dated',release_date='2027-02-23',release_window=null
where slug='fable';

insert into public.upcoming_games
(slug,title,summary,genres,platforms,developer,publisher,release_date,release_window,status,official_url,store_url,trailer_url,source_url,region_tag,featured,last_verified_at)
values
('neon-fragments','Neon Fragments','A narrative-driven single-player FPS from Indian studio Dormroom Studios.',array['Action','Shooter','Indie','Narrative'],array['PC'],'Dormroom Studios','Dormroom Studios','2027-04-30',null,'dated','https://neonfragments.com/','https://store.steampowered.com/app/3641020/Neon_Fragments/',null,'https://neonfragments.com/','india',true,'2026-12-21'),
('esperance','ESPERANCE','A story-driven cyberpunk action-adventure from Chennai studio Moonshine Interactive.',array['Action','Adventure','Indie','Sci-Fi'],array['PC','PlayStation 5','Xbox Series X|S'],'Moonshine Interactive','Moonshine Interactive',null,'Q4 2027','window','https://www.moonshineinteractive.com/','https://www.moonshineinteractive.com/',null,'https://www.moonshineinteractive.com/','india',true,'2026-12-21'),
('project-z','Project Z','A historical action-adventure RPG in development by Kerala studio RedWills Interactive.',array['Action','Adventure','RPG','Indie'],array['PC'],'RedWills Interactive','RedWills Interactive',null,'TBA','announced','https://www.redwills.com/games/project-z','https://www.redwills.com/games/project-z',null,'https://www.redwills.com/games/project-z','india',true,'2026-12-21'),
('vayuputra-hanuman','Vayuputra Hanuman','A cinematic action-adventure inspired by the Ramayana, targeting PC in 2028.',array['Action','Adventure','Indie'],array['PC'],'Sen and Bhakta Interactive','Sen and Bhakta Interactive',null,'2028','window','https://senandbhaktainteractive.com/','https://senandbhaktainteractive.com/',null,'https://senandbhaktainteractive.com/','india',true,'2026-12-21'),
('durga-the-lionhearted','Durga: The Lionhearted','A story-driven Indian action-adventure with exploration and elemental puzzles.',array['Action','Adventure','Indie','RPG'],array['PC'],'Shivaansh ArtVision','Shivaansh ArtVision',null,'TBA','announced','https://durga.shivaanshartvision.com/','https://store.steampowered.com/app/3598280/',null,'https://store.steampowered.com/app/3598280/','india',true,'2026-12-21')
on conflict (slug) do update set
 title=excluded.title,summary=excluded.summary,genres=excluded.genres,platforms=excluded.platforms,
 developer=excluded.developer,publisher=excluded.publisher,release_date=excluded.release_date,
 release_window=excluded.release_window,status=excluded.status,official_url=excluded.official_url,
 store_url=excluded.store_url,trailer_url=excluded.trailer_url,source_url=excluded.source_url,
 region_tag=excluded.region_tag,featured=excluded.featured,last_verified_at=excluded.last_verified_at;

-- Human review required before any later release:
-- public.games currently contains both 'path-of-exile-2-full-release' and
-- 'path-of-exile-ii' for the same Path of Exile 2 product. Do not delete either
-- row until game_id foreign-key references, ratings and player libraries are audited.
-- The current catalogue also lists Grand Theft Auto VI with a 2026-11-19 date;
-- verify whether this row should be excluded from a PC-only catalogue because a PC
-- release date/platform has not been confirmed by Rockstar.
-- Hermitage has a one-day Steam vs press-kit date discrepancy noted above.
