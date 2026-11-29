-- Fix team invitation RLS scoping and cache auth.uid() once per statement.
-- The explicit outer-table qualification prevents an accidental tautology.
drop policy if exists "Captains add matching team members" on public.tournament_team_members;
create policy "Captains add matching team members"
on public.tournament_team_members
for insert to authenticated
with check (
  status = 'invited'
  and user_id <> (select auth.uid())
  and exists (
    select 1
    from public.tournament_registrations r
    join public.tournaments t on t.id = r.tournament_id
    where r.id = tournament_team_members.registration_id
      and r.user_id = (select auth.uid())
      and r.status = 'registered'
      and r.tournament_id = tournament_team_members.tournament_id
      and t.registration_type = 'team'
  )
);

drop policy if exists "Members respond to their own invitations" on public.tournament_team_members;
create policy "Members respond to their own invitations"
on public.tournament_team_members
for update to authenticated
using (user_id = (select auth.uid()) and status = 'invited')
with check (user_id = (select auth.uid()) and status in ('accepted','declined'));
