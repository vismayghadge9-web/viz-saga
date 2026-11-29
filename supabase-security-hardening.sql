-- VIZ SAGA: client-facing Supabase privilege hardening
-- Applied to project vndtflzenvqadfewszwc and verified on 2026-11-29.
-- This is a reproducible SQL reference, not a migration-history entry.
-- Keep RLS enabled; grants control table/column access while policies control rows.

-- Prevent public clients from invoking the SECURITY DEFINER event-trigger helper.
REVOKE EXECUTE ON FUNCTION public.rls_auto_enable() FROM PUBLIC, anon, authenticated;

-- Support efficient lookups of users being followed.
CREATE INDEX IF NOT EXISTS user_follows_following_id_idx
  ON public.user_follows (following_id);

-- Profiles: allow profile creation and editing, but never client-supplied XP.
GRANT INSERT (
  id, username, display_name, bio, favorite_game,
  platform, gaming_style, avatar_url, updated_at
) ON TABLE public.profiles TO authenticated;

GRANT UPDATE (
  username, display_name, bio, favorite_game,
  platform, gaming_style, avatar_url, updated_at
) ON TABLE public.profiles TO authenticated;

REVOKE INSERT (xp) ON TABLE public.profiles FROM authenticated;
REVOKE UPDATE (xp) ON TABLE public.profiles FROM authenticated;

-- News is read-only to browser clients. The trusted server-side collector
-- continues to use service_role for writes.
REVOKE ALL PRIVILEGES ON TABLE public.gaming_news FROM anon, authenticated;
GRANT SELECT ON TABLE public.gaming_news TO anon, authenticated;

-- Follow graph: public read, signed-in users may follow/unfollow as themselves
-- under the existing RLS policies. No anonymous writes or client UPDATE.
REVOKE ALL PRIVILEGES ON TABLE public.user_follows FROM anon, authenticated;
GRANT SELECT ON TABLE public.user_follows TO anon;
GRANT SELECT, INSERT, DELETE ON TABLE public.user_follows TO authenticated;

-- Verification: every result should match the expected booleans.
SELECT
  has_table_privilege('anon', 'public.gaming_news', 'SELECT') AS anon_can_read_news,
  has_table_privilege('anon', 'public.gaming_news', 'INSERT') AS anon_can_write_news,
  has_table_privilege('authenticated', 'public.gaming_news', 'UPDATE') AS users_can_edit_news,
  has_table_privilege('anon', 'public.user_follows', 'INSERT') AS anon_can_follow,
  has_table_privilege('authenticated', 'public.user_follows', 'INSERT') AS users_can_follow,
  has_table_privilege('authenticated', 'public.user_follows', 'DELETE') AS users_can_unfollow,
  has_column_privilege('authenticated', 'public.profiles', 'xp', 'INSERT') AS users_can_set_xp_on_signup,
  has_column_privilege('authenticated', 'public.profiles', 'xp', 'UPDATE') AS users_can_edit_xp;
