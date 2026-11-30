-- Expand VIZ ID XP with long-term library, completion and genre milestones.
create or replace function private.recalculate_viz_id_xp(target_user_id uuid)
returns integer language plpgsql security definer set search_path = pg_catalog, public as $$
declare total_games integer:=0; completed_games integer:=0; distinct_genres integer:=0; earned_xp integer:=0;
begin
 if target_user_id is null then return 0; end if;
 select count(*),count(*) filter(where status='completed') into total_games,completed_games from public.user_game_library where user_id=target_user_id;
 select count(distinct lower(genre)) into distinct_genres from public.user_game_library library join public.games game on game.id=library.game_id cross join lateral unnest(game.genres) as genre where library.user_id=target_user_id;
 earned_xp :=
 case when total_games>=1 then 25 else 0 end + case when total_games>=3 then 50 else 0 end + case when total_games>=10 then 100 else 0 end +
 case when total_games>=25 then 150 else 0 end + case when total_games>=50 then 250 else 0 end + case when total_games>=100 then 400 else 0 end +
 case when completed_games>=1 then 50 else 0 end + case when completed_games>=5 then 100 else 0 end + case when completed_games>=10 then 150 else 0 end +
 case when completed_games>=25 then 250 else 0 end + case when completed_games>=50 then 400 else 0 end +
 case when distinct_genres>=3 then 75 else 0 end + case when distinct_genres>=6 then 150 else 0 end + case when distinct_genres>=10 then 250 else 0 end + case when distinct_genres>=15 then 400 else 0 end;
 update public.profiles set xp=earned_xp where id=target_user_id;
 return earned_xp;
end; $$;
revoke all on function private.recalculate_viz_id_xp(uuid) from public,anon,authenticated;
do $$ declare profile_row record; begin for profile_row in select id from public.profiles loop perform private.recalculate_viz_id_xp(profile_row.id); end loop; end; $$;