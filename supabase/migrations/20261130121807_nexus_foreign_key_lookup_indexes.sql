create index if not exists community_ban_appeals_appellant_idx on public.community_ban_appeals(appellant_id);
create index if not exists community_ban_appeals_reviewed_by_idx on public.community_ban_appeals(reviewed_by);
create index if not exists community_bans_created_by_idx on public.community_bans(created_by);
create index if not exists community_bans_revoked_by_idx on public.community_bans(revoked_by);
create index if not exists community_moderation_history_actor_idx on public.community_moderation_history(actor_id);
create index if not exists community_moderation_history_subject_idx on public.community_moderation_history(subject_user_id);
create index if not exists gaming_clans_owner_idx on public.gaming_clans(owner_id);