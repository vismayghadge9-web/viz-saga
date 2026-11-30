-- REVIEW-ONLY: Production already has a newer community schema with ban-aware RLS. Applying this older draft would risk replacing newer security policies.
-- VIZ SAGA Community Discussions + Media
-- Public content is only visible after moderator approval.
-- Uploaded media lives in a private bucket; approved media is served with signed URLs.

create table if not exists public.community_posts (
 id uuid primary key default gen_random_uuid(),
 author_id uuid not null references auth.users(id) on delete cascade,
 body text not null default '',
 game_tag text,
 status text not null default 'pending' check(status in ('pending','approved','rejected','removed')),
 moderation_note text,
 approved_by uuid references auth.users(id) on delete set null,
 approved_at timestamptz,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 constraint community_posts_body_length check(char_length(body)<=3000),
 constraint community_posts_game_tag_length check(game_tag is null or char_length(game_tag)<=80)
);
create table if not exists public.community_post_media (
 id uuid primary key default gen_random_uuid(),
 post_id uuid not null references public.community_posts(id) on delete cascade,
 uploader_id uuid not null references auth.users(id) on delete cascade,
 object_path text not null unique,
 mime_type text not null check(mime_type in ('image/jpeg','image/png','image/webp','image/gif','video/mp4','video/webm')),
 media_kind text not null check(media_kind in ('image','video')),
 file_size bigint not null check(file_size>0 and file_size<=31457280),
 created_at timestamptz not null default now()
);
create table if not exists public.community_comments (
 id uuid primary key default gen_random_uuid(),
 post_id uuid not null references public.community_posts(id) on delete cascade,
 parent_comment_id uuid references public.community_comments(id) on delete cascade,
 author_id uuid not null references auth.users(id) on delete cascade,
 body text not null check(char_length(body) between 1 and 1200),
 status text not null default 'pending' check(status in ('pending','approved','hidden')),
 created_at timestamptz not null default now()
);
create table if not exists public.community_reactions (
 id uuid primary key default gen_random_uuid(),
 post_id uuid not null references public.community_posts(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 reaction text not null check(reaction in ('like','gg','fire','laugh')),
 created_at timestamptz not null default now(),
 unique(post_id,user_id,reaction)
);
create table if not exists public.community_reports (
 id uuid primary key default gen_random_uuid(),
 reporter_id uuid not null references auth.users(id) on delete cascade,
 post_id uuid references public.community_posts(id) on delete cascade,
 comment_id uuid references public.community_comments(id) on delete cascade,
 reason text not null check(reason in ('spam','harassment','hate','sexual_content','violence','copyright','other')),
 details text,
 status text not null default 'open' check(status in ('open','reviewing','resolved','dismissed')),
 created_at timestamptz not null default now(),
 constraint community_reports_one_target check((post_id is not null)::int+(comment_id is not null)::int=1),
 constraint community_reports_details_length check(details is null or char_length(details)<=1000)
);
create index if not exists community_posts_public_feed_idx on public.community_posts(status,created_at desc);
create index if not exists community_posts_author_idx on public.community_posts(author_id,created_at desc);
create index if not exists community_media_post_idx on public.community_post_media(post_id);
create index if not exists community_comments_post_idx on public.community_comments(post_id,status,created_at);
create index if not exists community_reactions_post_idx on public.community_reactions(post_id);
create index if not exists community_reports_status_idx on public.community_reports(status,created_at);

alter table public.community_posts enable row level security;
alter table public.community_post_media enable row level security;
alter table public.community_comments enable row level security;
alter table public.community_reactions enable row level security;
alter table public.community_reports enable row level security;
grant select on public.community_posts,public.community_post_media,public.community_comments,public.community_reactions to anon,authenticated;
grant insert,update,delete on public.community_posts to authenticated;
grant insert,delete on public.community_post_media to authenticated;
grant insert,update,delete on public.community_comments to authenticated;
grant select,insert,delete on public.community_reactions to authenticated;
grant select,insert on public.community_reports to authenticated;

drop policy if exists "Community approved posts are public" on public.community_posts;
create policy "Community approved posts are public" on public.community_posts for select to anon,authenticated using(status='approved');
drop policy if exists "Authors and moderators read their posts" on public.community_posts;
create policy "Authors and moderators read their posts" on public.community_posts for select to authenticated using(author_id=(select auth.uid()) or private.is_tournament_admin());
drop policy if exists "Signed in users submit pending posts" on public.community_posts;
create policy "Signed in users submit pending posts" on public.community_posts for insert to authenticated with check(author_id=(select auth.uid()) and status='pending' and approved_by is null and approved_at is null);
drop policy if exists "Authors edit pending posts" on public.community_posts;
create policy "Authors edit pending posts" on public.community_posts for update to authenticated using(author_id=(select auth.uid()) and status='pending') with check(author_id=(select auth.uid()) and status='pending' and approved_by is null and approved_at is null);
drop policy if exists "Authors delete pending posts" on public.community_posts;
create policy "Authors delete pending posts" on public.community_posts for delete to authenticated using(author_id=(select auth.uid()) and status='pending');
drop policy if exists "Moderators manage community posts" on public.community_posts;
create policy "Moderators manage community posts" on public.community_posts for all to authenticated using(private.is_tournament_admin()) with check(private.is_tournament_admin());

drop policy if exists "Approved post media is visible" on public.community_post_media;
create policy "Approved post media is visible" on public.community_post_media for select to anon,authenticated using(exists(select 1 from public.community_posts p where p.id=post_id and p.status='approved'));
drop policy if exists "Authors and moderators read post media" on public.community_post_media;
create policy "Authors and moderators read post media" on public.community_post_media for select to authenticated using(uploader_id=(select auth.uid()) or private.is_tournament_admin());
drop policy if exists "Authors attach media to own pending posts" on public.community_post_media;
create policy "Authors attach media to own pending posts" on public.community_post_media for insert to authenticated with check(uploader_id=(select auth.uid()) and exists(select 1 from public.community_posts p where p.id=post_id and p.author_id=(select auth.uid()) and p.status='pending'));
drop policy if exists "Authors remove media from own pending posts" on public.community_post_media;
create policy "Authors remove media from own pending posts" on public.community_post_media for delete to authenticated using(uploader_id=(select auth.uid()) and exists(select 1 from public.community_posts p where p.id=post_id and p.author_id=(select auth.uid()) and p.status='pending'));
drop policy if exists "Moderators manage post media" on public.community_post_media;
create policy "Moderators manage post media" on public.community_post_media for all to authenticated using(private.is_tournament_admin()) with check(private.is_tournament_admin());

drop policy if exists "Approved comments are public" on public.community_comments;
create policy "Approved comments are public" on public.community_comments for select to anon,authenticated using(status='approved' and exists(select 1 from public.community_posts p where p.id=post_id and p.status='approved'));
drop policy if exists "Authors and moderators read comments" on public.community_comments;
create policy "Authors and moderators read comments" on public.community_comments for select to authenticated using(author_id=(select auth.uid()) or private.is_tournament_admin());
drop policy if exists "Signed in users add pending comments" on public.community_comments;
create policy "Signed in users add pending comments" on public.community_comments for insert to authenticated with check(author_id=(select auth.uid()) and status='pending' and exists(select 1 from public.community_posts p where p.id=post_id and p.status='approved') and (parent_comment_id is null or exists(select 1 from public.community_comments pc where pc.id=parent_comment_id and pc.post_id=post_id and pc.status='approved')));
drop policy if exists "Authors delete pending comments" on public.community_comments;
create policy "Authors delete pending comments" on public.community_comments for delete to authenticated using(author_id=(select auth.uid()) and status='pending');
drop policy if exists "Moderators manage comments" on public.community_comments;
create policy "Moderators manage comments" on public.community_comments for all to authenticated using(private.is_tournament_admin()) with check(private.is_tournament_admin());

drop policy if exists "Community reactions are public" on public.community_reactions;
drop policy if exists "Users read own reactions" on public.community_reactions;
create policy "Users read own reactions" on public.community_reactions for select to authenticated using(user_id=(select auth.uid()) or private.is_tournament_admin());
drop policy if exists "Users react to approved posts" on public.community_reactions;
create policy "Users react to approved posts" on public.community_reactions for insert to authenticated with check(user_id=(select auth.uid()) and exists(select 1 from public.community_posts p where p.id=post_id and p.status='approved'));
drop policy if exists "Users remove own reactions" on public.community_reactions;
create policy "Users remove own reactions" on public.community_reactions for delete to authenticated using(user_id=(select auth.uid()));
drop policy if exists "Moderators manage reactions" on public.community_reactions;
create policy "Moderators manage reactions" on public.community_reactions for all to authenticated using(private.is_tournament_admin()) with check(private.is_tournament_admin());
create or replace view public.community_reaction_counts with(security_invoker=false) as select post_id,reaction,count(*)::integer as total from public.community_reactions group by post_id,reaction;
revoke all on public.community_reaction_counts from public,anon,authenticated;
grant select on public.community_reaction_counts to anon,authenticated;

drop policy if exists "Users submit reports" on public.community_reports;
create policy "Users submit reports" on public.community_reports for insert to authenticated with check(reporter_id=(select auth.uid()));
drop policy if exists "Users view own reports" on public.community_reports;
create policy "Users view own reports" on public.community_reports for select to authenticated using(reporter_id=(select auth.uid()) or private.is_tournament_admin());
drop policy if exists "Moderators manage reports" on public.community_reports;
create policy "Moderators manage reports" on public.community_reports for update to authenticated using(private.is_tournament_admin()) with check(private.is_tournament_admin());

create or replace function public.is_community_moderator()
returns boolean language sql stable security invoker set search_path=''
as $$ select private.is_tournament_admin(); $$;
revoke all on function public.is_community_moderator() from public,anon;
grant execute on function public.is_community_moderator() to authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('community-media','community-media',false,31457280,array['image/jpeg','image/png','image/webp','image/gif','video/mp4','video/webm'])
on conflict(id) do update set public=false,file_size_limit=31457280,allowed_mime_types=excluded.allowed_mime_types;
drop policy if exists "Users upload media to own community folder" on storage.objects;
create policy "Users upload media to own community folder" on storage.objects for insert to authenticated with check(bucket_id='community-media' and (storage.foldername(name))[1]=(select auth.uid())::text and storage.extension(name) in ('jpg','jpeg','png','webp','gif','mp4','webm'));
drop policy if exists "Community media owners and approved posts can read media" on storage.objects;
create policy "Community media owners and approved posts can read media" on storage.objects for select to public using(bucket_id='community-media' and ((storage.foldername(name))[1]=(select auth.uid())::text or exists(select 1 from public.community_post_media m join public.community_posts p on p.id=m.post_id where m.object_path=name and p.status='approved') or (select private.is_tournament_admin())));
drop policy if exists "Users delete own pending community media" on storage.objects;
create policy "Users delete own pending community media" on storage.objects for delete to authenticated using(bucket_id='community-media' and (storage.foldername(name))[1]=(select auth.uid())::text and not exists(select 1 from public.community_post_media m where m.object_path=name and exists(select 1 from public.community_posts p where p.id=m.post_id and p.status='approved')));

-- Tighten media ownership, per-kind file sizes, and attachment count.
alter table public.community_post_media
  drop constraint if exists community_post_media_size_by_kind;
alter table public.community_post_media
  add constraint community_post_media_size_by_kind check (
    (media_kind='image' and file_size<=8388608) or
    (media_kind='video' and file_size<=31457280)
  );
drop policy if exists "Users upload media to own community folder" on storage.objects;
create policy "Users upload media to own community folder" on storage.objects
for insert to authenticated with check (
  bucket_id='community-media'
  and (storage.foldername(name))[1]=(select auth.uid())::text
  and exists (
    select 1 from public.community_posts p
    where p.id::text=(storage.foldername(name))[2]
      and p.author_id=(select auth.uid())
      and p.status='pending'
  )
  and storage.extension(name) in ('jpg','jpeg','png','webp','gif','mp4','webm')
  and (metadata->>'size') ~ '^[0-9]+$'
  and (
    ((metadata->>'mimetype') in ('image/jpeg','image/png','image/webp','image/gif') and (metadata->>'size')::bigint<=8388608)
    or
    ((metadata->>'mimetype') in ('video/mp4','video/webm') and (metadata->>'size')::bigint<=31457280)
  )
);
drop policy if exists "Authors attach media to own pending posts" on public.community_post_media;
create policy "Authors attach media to own pending posts" on public.community_post_media
for insert to authenticated with check (
  uploader_id=(select auth.uid())
  and exists (select 1 from public.community_posts p where p.id=post_id and p.author_id=(select auth.uid()) and p.status='pending')
  and (select count(*) from public.community_post_media existing where existing.post_id=community_post_media.post_id)<5
);

-- Replace the security-definer aggregate view with a public totals table.
drop view if exists public.community_reaction_counts;
create table if not exists public.community_reaction_totals (
 post_id uuid not null references public.community_posts(id) on delete cascade,
 reaction text not null check(reaction in ('like','gg','fire','laugh')),
 total integer not null default 0 check(total>=0),
 primary key(post_id,reaction)
);
alter table public.community_reaction_totals enable row level security;
revoke all on public.community_reaction_totals from public,anon,authenticated;
grant select on public.community_reaction_totals to anon,authenticated;
drop policy if exists "Public can read community reaction totals" on public.community_reaction_totals;
create policy "Public can read community reaction totals" on public.community_reaction_totals for select to anon,authenticated using(true);
create or replace function private.bump_community_reaction_total()
returns trigger language plpgsql security definer set search_path=''
as $$
begin
 if TG_OP='INSERT' then
  insert into public.community_reaction_totals(post_id,reaction,total) values(NEW.post_id,NEW.reaction,1)
  on conflict(post_id,reaction) do update set total=public.community_reaction_totals.total+1;
  return NEW;
 elsif TG_OP='DELETE' then
  update public.community_reaction_totals set total=total-1 where post_id=OLD.post_id and reaction=OLD.reaction;
  delete from public.community_reaction_totals where post_id=OLD.post_id and reaction=OLD.reaction and total<=0;
  return OLD;
 end if;
 return null;
end;
$$;
revoke all on function private.bump_community_reaction_total() from public,anon,authenticated;
drop trigger if exists community_reaction_totals_after_insert on public.community_reactions;
drop trigger if exists community_reaction_totals_after_delete on public.community_reactions;
create trigger community_reaction_totals_after_insert after insert on public.community_reactions for each row execute function private.bump_community_reaction_total();
create trigger community_reaction_totals_after_delete after delete on public.community_reactions for each row execute function private.bump_community_reaction_total();
create index if not exists community_comments_author_idx on public.community_comments(author_id);
create index if not exists community_comments_parent_idx on public.community_comments(parent_comment_id);
create index if not exists community_media_uploader_idx on public.community_post_media(uploader_id);
create index if not exists community_posts_approved_by_idx on public.community_posts(approved_by);
create index if not exists community_reactions_user_idx on public.community_reactions(user_id);
create index if not exists community_reports_comment_idx on public.community_reports(comment_id);
create index if not exists community_reports_post_idx on public.community_reports(post_id);
create index if not exists community_reports_reporter_idx on public.community_reports(reporter_id);

-- Explicitly remove any default grants inherited by anon/public, then grant only required actions.
revoke all on table public.community_posts,public.community_post_media,public.community_comments,
 public.community_reactions,public.community_reports,public.community_reaction_totals
from public,anon,authenticated;
grant select on public.community_posts,public.community_post_media,public.community_comments to anon,authenticated;
grant insert,update,delete on public.community_posts to authenticated;
grant insert,delete on public.community_post_media to authenticated;
grant insert,update,delete on public.community_comments to authenticated;
grant select,insert,delete on public.community_reactions to authenticated;
grant select,insert,update on public.community_reports to authenticated;
grant select on public.community_reaction_totals to anon,authenticated;
