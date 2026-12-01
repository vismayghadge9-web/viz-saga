create or replace view public.retention_period_metrics with (security_invoker=true) as
with first_seen as (select user_id,min(occurred_at) first_activity_at from public.user_activity_events group by user_id),
periods as (select '7d'::text period,now()-interval '7 days' since_at union all select '30d'::text,now()-interval '30 days')
select periods.period,count(distinct events.user_id)::bigint active_users,count(*) filter(where events.event_type='page_view')::bigint page_views,
count(distinct events.user_id) filter(where first_seen.first_activity_at<periods.since_at)::bigint returning_users
from periods left join public.user_activity_events events on events.occurred_at>=periods.since_at
left join first_seen on first_seen.user_id=events.user_id group by periods.period;
revoke all on public.retention_period_metrics from anon,authenticated;
grant select on public.retention_period_metrics to authenticated;