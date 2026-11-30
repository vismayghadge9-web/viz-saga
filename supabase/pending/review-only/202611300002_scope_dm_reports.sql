-- REVIEW-ONLY: Direct messaging remains intentionally disabled. Do not apply unless DM reactivation is separately approved.
-- A report can only be filed by a conversation participant against another participant.
drop policy if exists "Users submit their own DM reports" on public.dm_reports;
create policy "Users submit their own DM reports" on public.dm_reports for insert to authenticated
with check (
  reporter_id=(select auth.uid())
  and exists (select 1 from public.dm_conversation_members m where m.conversation_id=dm_reports.conversation_id and m.user_id=(select auth.uid()))
  and exists (select 1 from public.dm_conversation_members m where m.conversation_id=dm_reports.conversation_id and m.user_id=dm_reports.reported_user_id)
);