-- Fix community-ban RLS policies to call the authenticated, current-user-only helper.
-- The parameterized helper is intentionally not executable by authenticated clients.
-- The SECURITY DEFINER wrapper performs the lookup for auth.uid() safely.

drop policy if exists "Signed in users add pending comments" on public.community_comments;
create policy "Signed in users add pending comments"
  on public.community_comments for insert to authenticated
  with check (
    author_id=(select auth.uid()) and status='pending'
    and not private.is_current_user_community_banned()
    and exists(select 1 from public.community_posts p where p.id=post_id and p.status='approved')
    and (
      parent_comment_id is null or exists(
        select 1 from public.community_comments pc
        where pc.id=community_comments.parent_comment_id
          and pc.post_id=community_comments.post_id
          and pc.status='approved'
      )
    )
  );

drop policy if exists "Users react to approved posts" on public.community_reactions;
create policy "Users react to approved posts"
  on public.community_reactions for insert to authenticated
  with check (
    user_id=(select auth.uid())
    and not private.is_current_user_community_banned()
    and exists(select 1 from public.community_posts p where p.id=post_id and p.status='approved')
  );

drop policy if exists "Authors attach media to own pending posts" on public.community_post_media;
create policy "Authors attach media to own pending posts"
  on public.community_post_media for insert to authenticated
  with check (
    uploader_id=(select auth.uid())
    and not private.is_current_user_community_banned()
    and exists(select 1 from public.community_posts p where p.id=post_id and p.author_id=(select auth.uid()) and p.status='pending')
    and (select count(*) from public.community_post_media existing where existing.post_id=community_post_media.post_id)<5
  );

drop policy if exists "Users upload media to own community folder" on storage.objects;
create policy "Users upload media to own community folder"
  on storage.objects for insert to authenticated
  with check (
    bucket_id='community-media'
    and (storage.foldername(name))[1]=(select auth.uid())::text
    and not private.is_current_user_community_banned()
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
