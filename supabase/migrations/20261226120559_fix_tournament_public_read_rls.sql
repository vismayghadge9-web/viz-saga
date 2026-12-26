-- Fix public tournament reads for anonymous visitors.
-- The previous combined SELECT policy referenced a function in the private schema.
-- Anonymous users intentionally have no USAGE/EXECUTE on that schema, so the
-- policy caused permission denied errors even when reading published tournaments.

drop policy if exists "Public can view published tournaments" on public.tournaments;

create policy "Public can view published tournaments"
on public.tournaments
for select
to anon
using (status <> 'draft');

create policy "Authenticated users can view published tournaments and admins can view drafts"
on public.tournaments
for select
to authenticated
using (status <> 'draft' or (select private.is_tournament_admin()));
