create index if not exists user_notifications_actor_idx on public.user_notifications(actor_id) where actor_id is not null;
