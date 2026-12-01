-- VIZ SAGA Tournament Operations hardening
-- Additive migration: invitation routing, safe team invitations, atomic brackets and result review.

alter table public.tournament_team_members
  add column if not exists tournament_id uuid references public.tournaments(id) on delete cascade;

update public.tournament_team_members tm
set tournament_id = tr.tournament_id
from public.tournament_registrations tr
where tr.id = tm.registration_id and tm.tournament_id is null;

alter table public.tournament_team_members
  alter column tournament_id set not null;

alter table public.tournaments
  drop constraint if exists tournaments_registration_team_size_check;
alter table public.tournaments
  add constraint tournaments_registration_team_size_check
  check ((registration_type = 'solo' and team_size = 1) or (registration_type = 'team' and team_size between 2 and 10));

create index if not exists tournament_team_members_tournament_user_idx
  on public.tournament_team_members(tournament_id, user_id);

create unique index if not exists tournament_team_members_active_user_unique
  on public.tournament_team_members(tournament_id, user_id)
  where status in ('invited','accepted');

drop policy if exists "Captains add team members" on public.tournament_team_members;
drop policy if exists "Captains add matching team members" on public.tournament_team_members;
create policy "Captains add matching team members"
on public.tournament_team_members
for insert to authenticated
with check (
  status = 'invited'
  and user_id <> (select auth.uid())
  and exists (
    select 1 from public.tournament_registrations r
    join public.tournaments t on t.id = r.tournament_id
    where r.id = tournament_team_members.registration_id
      and r.user_id = (select auth.uid())
      and r.status = 'registered'
      and r.tournament_id = tournament_team_members.tournament_id
      and t.registration_type = 'team'
  )
);

drop policy if exists "Members accept or decline team invitations" on public.tournament_team_members;
drop policy if exists "Members respond to their own invitations" on public.tournament_team_members;
create policy "Members respond to their own invitations"
on public.tournament_team_members
for update to authenticated
using (user_id = (select auth.uid()) and status = 'invited')
with check (user_id = (select auth.uid()) and status in ('accepted','declined'));

revoke update on public.tournament_team_members from authenticated;
grant update(status) on public.tournament_team_members to authenticated;

create or replace function private.enforce_tournament_team_member()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner uuid;
  v_team_size integer;
  v_type text;
  v_count integer;
begin
  select r.user_id, t.team_size, t.registration_type
    into v_owner, v_team_size, v_type
  from public.tournament_registrations r
  join public.tournaments t on t.id = r.tournament_id
  where r.id = new.registration_id and r.tournament_id = new.tournament_id
  for update of r;

  if v_owner is null or v_owner <> auth.uid() or v_type <> 'team' then
    raise exception 'Only the team captain can invite members to this team';
  end if;
  if new.user_id = v_owner then
    raise exception 'The captain is already part of the team';
  end if;
  if exists (
    select 1 from public.tournament_registrations r
    where r.tournament_id = new.tournament_id and r.user_id = new.user_id
      and r.status in ('registered','confirmed')
  ) then
    raise exception 'This player is already registered for the event';
  end if;
  if exists (
    select 1 from public.tournament_team_members tm
    where tm.tournament_id = new.tournament_id and tm.user_id = new.user_id
      and tm.status in ('invited','accepted')
  ) then
    raise exception 'This player already has an active team invitation or membership';
  end if;
  select count(*) into v_count
  from public.tournament_team_members tm
  where tm.registration_id = new.registration_id
    and tm.status in ('invited','accepted');
  if v_count >= v_team_size - 1 then
    raise exception 'This team already has its full roster';
  end if;
  return new;
end;
$$;

drop trigger if exists tournament_team_member_guard on public.tournament_team_members;
create trigger tournament_team_member_guard
before insert on public.tournament_team_members
for each row execute function private.enforce_tournament_team_member();

create or replace function public.generate_tournament_bracket(p_tournament_id uuid)
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_tournament public.tournaments%rowtype;
  v_ids uuid[];
  v_labels text[];
  v_count integer;
  v_byes integer;
  v_offset integer;
  v_size integer := 2;
  v_rounds integer := 1;
  v_round integer;
  v_matches integer;
  v_i integer;
  v_a uuid;
  v_b uuid;
  v_label_a text;
  v_label_b text;
  v_next_id uuid;
begin
  if not private.is_tournament_admin() then
    raise exception 'Organizer access required';
  end if;

  select * into v_tournament
  from public.tournaments
  where id = p_tournament_id
  for update;
  if not found then raise exception 'Tournament not found'; end if;
  if v_tournament.format <> 'single_elimination' then
    raise exception 'Bracket generation is only available for single elimination';
  end if;

  if exists (
    select 1 from public.tournament_match_reports mr
    join public.tournament_matches m on m.id = mr.match_id
    where m.tournament_id = p_tournament_id
  ) then
    raise exception 'This bracket has result reports and cannot be replaced';
  end if;

  select array_agg(r.id order by r.created_at, r.id),
         array_agg(coalesce(nullif(r.team_name,''),r.in_game_name) order by r.created_at, r.id),
         count(*)
    into v_ids, v_labels, v_count
  from public.tournament_registrations r
  where r.tournament_id = p_tournament_id
    and r.status in ('registered','confirmed');

  if v_count < 2 then raise exception 'At least two entries are required'; end if;
  while v_size < v_count loop
    v_size := v_size * 2;
    v_rounds := v_rounds + 1;
  end loop;
  v_byes := v_size - v_count;

  delete from public.tournament_matches where tournament_id = p_tournament_id;

  for v_round in 1..v_rounds loop
    v_matches := v_size / (2 ^ v_round);
    for v_i in 1..v_matches loop
      if v_round = 1 then
        -- Place byes first so every later-round match has two real paths.
        if v_i <= v_byes then
          v_offset := v_i;
          v_a := v_ids[v_offset];
          v_b := null;
          v_label_a := v_labels[v_offset];
          v_label_b := '';
        else
          v_offset := (v_i - v_byes - 1) * 2 + v_byes + 1;
          v_a := v_ids[v_offset];
          v_b := v_ids[v_offset + 1];
          v_label_a := v_labels[v_offset];
          v_label_b := v_labels[v_offset + 1];
        end if;
        insert into public.tournament_matches(
          tournament_id, round_number, match_number,
          participant_a, participant_b, participant_a_label, participant_b_label,
          winner_registration_id, winner_label, status
        ) values (
          p_tournament_id, v_round, v_i,
          v_a, v_b, coalesce(v_label_a,''), coalesce(v_label_b,''),
          case when v_a is not null and v_b is null then v_a else null end,
          case when v_a is not null and v_b is null then coalesce(v_label_a,'') else '' end,
          case when v_a is not null and v_b is null then 'bye' else 'scheduled' end
        );
      else
        insert into public.tournament_matches(
          tournament_id, round_number, match_number, status
        ) values (p_tournament_id, v_round, v_i, 'scheduled');
      end if;
    end loop;
  end loop;

  -- Carry automatic byes forward round by round.
  for v_round in 1..(v_rounds - 1) loop
    for v_i in 1..(v_size / (2 ^ v_round)) loop
      select id, winner_registration_id, winner_label, match_number
        into v_next_id, v_a, v_label_a, v_matches
      from public.tournament_matches
      where tournament_id = p_tournament_id
        and round_number = v_round and match_number = v_i and status = 'bye';
      if found and v_a is not null then
        update public.tournament_matches
        set participant_a = case when mod(v_matches,2)=1 then v_a else participant_a end,
            participant_a_label = case when mod(v_matches,2)=1 then v_label_a else participant_a_label end,
            participant_b = case when mod(v_matches,2)=0 then v_a else participant_b end,
            participant_b_label = case when mod(v_matches,2)=0 then v_label_a else participant_b_label end
        where tournament_id = p_tournament_id
          and round_number = v_round + 1
          and match_number = ceil(v_matches::numeric / 2)::integer;
      end if;
    end loop;
  end loop;

  select count(*) into v_matches
  from public.tournament_matches where tournament_id = p_tournament_id;
  return v_matches;
end;
$$;

create or replace function public.review_tournament_match_report(
  p_report_id uuid,
  p_approve boolean
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_report public.tournament_match_reports%rowtype;
  v_match public.tournament_matches%rowtype;
  v_next public.tournament_matches%rowtype;
  v_winner_label text;
  v_runner_up uuid;
begin
  if not private.is_tournament_admin() then
    raise exception 'Organizer access required';
  end if;

  select * into v_report from public.tournament_match_reports
  where id = p_report_id for update;
  if not found then raise exception 'Result report not found'; end if;
  if v_report.review_status <> 'pending' then
    raise exception 'This result report has already been reviewed';
  end if;

  select * into v_match from public.tournament_matches
  where id = v_report.match_id for update;
  if not found then raise exception 'Match not found'; end if;

  if not exists (
    select 1 from public.tournament_registrations r
    where r.id in (v_match.participant_a, v_match.participant_b)
      and r.user_id = v_report.submitted_by
  ) then
    raise exception 'Only a match participant can submit a result';
  end if;

  if not p_approve then
    update public.tournament_match_reports
    set review_status = 'rejected', reviewed_by = auth.uid(), reviewed_at = now()
    where id = p_report_id;
    return;
  end if;

  if v_match.status = 'completed' then raise exception 'This match is already complete'; end if;
  if v_report.claimed_winner not in (v_match.participant_a, v_match.participant_b) then
    raise exception 'Reported winner is not a participant in this match';
  end if;

  v_winner_label := case
    when v_report.claimed_winner = v_match.participant_a then v_match.participant_a_label
    else v_match.participant_b_label
  end;

  update public.tournament_match_reports
  set review_status = 'accepted', reviewed_by = auth.uid(), reviewed_at = now()
  where id = p_report_id;

  update public.tournament_matches
  set winner_registration_id = v_report.claimed_winner,
      winner_label = v_winner_label,
      result_summary = left(v_report.notes,1000),
      status = 'completed'
  where id = v_match.id;

  select * into v_next from public.tournament_matches
  where tournament_id = v_match.tournament_id
    and round_number = v_match.round_number + 1
    and match_number = ceil(v_match.match_number::numeric / 2)::integer
  for update;

  if found then
    if mod(v_match.match_number,2)=1 then
      if v_next.participant_a is not null and v_next.participant_a <> v_report.claimed_winner then
        raise exception 'Next-round slot is already occupied';
      end if;
      update public.tournament_matches
      set participant_a = v_report.claimed_winner, participant_a_label = v_winner_label
      where id = v_next.id;
    else
      if v_next.participant_b is not null and v_next.participant_b <> v_report.claimed_winner then
        raise exception 'Next-round slot is already occupied';
      end if;
      update public.tournament_matches
      set participant_b = v_report.claimed_winner, participant_b_label = v_winner_label
      where id = v_next.id;
    end if;
  else
    update public.tournaments set status = 'completed' where id = v_match.tournament_id;
    v_runner_up := case
      when v_report.claimed_winner = v_match.participant_a then v_match.participant_b
      else v_match.participant_a
    end;
    insert into public.tournament_points(tournament_id,user_id,points,award_reason)
    select v_match.tournament_id, r.user_id, 100, 'champion'
    from public.tournament_registrations r
    where r.id = v_report.claimed_winner
    union
    select v_match.tournament_id, tm.user_id, 100, 'champion'
    from public.tournament_team_members tm
    where tm.registration_id = v_report.claimed_winner and tm.status = 'accepted'
    on conflict (tournament_id,user_id,award_reason) do update set points = excluded.points;

    if v_runner_up is not null then
      insert into public.tournament_points(tournament_id,user_id,points,award_reason)
      select v_match.tournament_id, r.user_id, 50, 'runner_up'
      from public.tournament_registrations r
      where r.id = v_runner_up
      union
      select v_match.tournament_id, tm.user_id, 50, 'runner_up'
      from public.tournament_team_members tm
      where tm.registration_id = v_runner_up and tm.status = 'accepted'
      on conflict (tournament_id,user_id,award_reason) do update set points = excluded.points;
    end if;
  end if;
end;
$$;

revoke all on function public.generate_tournament_bracket(uuid) from public, anon;
revoke all on function public.review_tournament_match_report(uuid, boolean) from public, anon;
grant execute on function public.generate_tournament_bracket(uuid) to authenticated;
grant execute on function public.review_tournament_match_report(uuid, boolean) to authenticated;
