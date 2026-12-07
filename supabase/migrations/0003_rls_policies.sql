-- PROBLEMTRACE Phase 4: Row Level Security (RLS) Policies
-- All writes require authenticated Supabase identity (auth.uid()).

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.follows ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.communities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_members ENABLE ROW LEVEL SECURITY;

-- PROFILES
-- Protect privileged fields (user_code, role, verified, id on update) via column-level privileges
REVOKE INSERT, UPDATE ON public.profiles FROM anon, authenticated;
GRANT INSERT (id, username, display_name, bio, avatar_url, institution, location, github_url, linkedin_url, skills, interests)
  ON public.profiles TO authenticated;
GRANT UPDATE (username, display_name, bio, avatar_url, institution, location, github_url, linkedin_url, skills, interests)
  ON public.profiles TO authenticated;

DROP POLICY IF EXISTS "profiles_select_public" ON public.profiles;
CREATE POLICY "profiles_select_public"
  ON public.profiles FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "profiles_insert_own" ON public.profiles;
CREATE POLICY "profiles_insert_own"
  ON public.profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- POSTS
DROP POLICY IF EXISTS "posts_select_public" ON public.posts;
CREATE POLICY "posts_select_public"
  ON public.posts FOR SELECT
  USING (visibility = 'public' OR auth.uid() = author_id);

DROP POLICY IF EXISTS "posts_insert_authenticated" ON public.posts;
CREATE POLICY "posts_insert_authenticated"
  ON public.posts FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = author_id);

DROP POLICY IF EXISTS "posts_update_owner" ON public.posts;
CREATE POLICY "posts_update_owner"
  ON public.posts FOR UPDATE
  TO authenticated
  USING (auth.uid() = author_id)
  WITH CHECK (auth.uid() = author_id);

DROP POLICY IF EXISTS "posts_delete_owner" ON public.posts;
CREATE POLICY "posts_delete_owner"
  ON public.posts FOR DELETE
  TO authenticated
  USING (auth.uid() = author_id);

-- COMMENTS
DROP POLICY IF EXISTS "comments_select_public" ON public.comments;
CREATE POLICY "comments_select_public"
  ON public.comments FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.posts p
      WHERE p.id = post_id
        AND (p.visibility = 'public' OR p.author_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "comments_insert_authenticated" ON public.comments;
CREATE POLICY "comments_insert_authenticated"
  ON public.comments FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = author_id
    AND EXISTS (
      SELECT 1 FROM public.posts p
      WHERE p.id = post_id
        AND (p.visibility = 'public' OR p.author_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "comments_update_owner" ON public.comments;
CREATE POLICY "comments_update_owner"
  ON public.comments FOR UPDATE
  TO authenticated
  USING (auth.uid() = author_id)
  WITH CHECK (auth.uid() = author_id);

DROP POLICY IF EXISTS "comments_delete_owner" ON public.comments;
CREATE POLICY "comments_delete_owner"
  ON public.comments FOR DELETE
  TO authenticated
  USING (auth.uid() = author_id);

-- LIKES
DROP POLICY IF EXISTS "likes_select_public" ON public.likes;
CREATE POLICY "likes_select_public"
  ON public.likes FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.posts p
      WHERE p.id = post_id
        AND (p.visibility = 'public' OR p.author_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "likes_insert_own" ON public.likes;
CREATE POLICY "likes_insert_own"
  ON public.likes FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.posts p
      WHERE p.id = post_id
        AND (p.visibility = 'public' OR p.author_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "likes_delete_own" ON public.likes;
CREATE POLICY "likes_delete_own"
  ON public.likes FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- BOOKMARKS
DROP POLICY IF EXISTS "bookmarks_select_own" ON public.bookmarks;
CREATE POLICY "bookmarks_select_own"
  ON public.bookmarks FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "bookmarks_insert_own" ON public.bookmarks;
CREATE POLICY "bookmarks_insert_own"
  ON public.bookmarks FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.posts p
      WHERE p.id = post_id
        AND (p.visibility = 'public' OR p.author_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "bookmarks_delete_own" ON public.bookmarks;
CREATE POLICY "bookmarks_delete_own"
  ON public.bookmarks FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- FOLLOWS
DROP POLICY IF EXISTS "follows_select_public" ON public.follows;
CREATE POLICY "follows_select_public"
  ON public.follows FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "follows_insert_own" ON public.follows;
CREATE POLICY "follows_insert_own"
  ON public.follows FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = follower_id AND follower_id <> following_id);

DROP POLICY IF EXISTS "follows_delete_own" ON public.follows;
CREATE POLICY "follows_delete_own"
  ON public.follows FOR DELETE
  TO authenticated
  USING (auth.uid() = follower_id);

-- NOTIFICATIONS
DROP POLICY IF EXISTS "notifications_select_own" ON public.notifications;
CREATE POLICY "notifications_select_own"
  ON public.notifications FOR SELECT
  TO authenticated
  USING (auth.uid() = recipient_id);

DROP POLICY IF EXISTS "notifications_update_own" ON public.notifications;
CREATE POLICY "notifications_update_own"
  ON public.notifications FOR UPDATE
  TO authenticated
  USING (auth.uid() = recipient_id)
  WITH CHECK (auth.uid() = recipient_id);

-- Helper to avoid recursive RLS between communities and community_members
-- Restricted to checking only the caller's own membership (auth.uid()).
CREATE OR REPLACE FUNCTION public.is_community_member(
  target_community_id UUID,
  target_user_id UUID
)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT auth.uid() IS NOT NULL
    AND target_user_id = auth.uid()
    AND EXISTS (
      SELECT 1
      FROM public.community_members cm
      WHERE cm.community_id = target_community_id
        AND cm.user_id = auth.uid()
    );
$$;

REVOKE ALL ON FUNCTION public.is_community_member(UUID, UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_community_member(UUID, UUID) TO authenticated;

-- COMMUNITIES
DROP POLICY IF EXISTS "communities_select_visible" ON public.communities;
CREATE POLICY "communities_select_visible"
  ON public.communities FOR SELECT
  USING (
    is_public = true
    OR auth.uid() = created_by
    OR (auth.uid() IS NOT NULL AND public.is_community_member(id, auth.uid()))
  );

DROP POLICY IF EXISTS "communities_insert_authenticated" ON public.communities;
CREATE POLICY "communities_insert_authenticated"
  ON public.communities FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = created_by);

DROP POLICY IF EXISTS "communities_update_owner" ON public.communities;
CREATE POLICY "communities_update_owner"
  ON public.communities FOR UPDATE
  TO authenticated
  USING (auth.uid() = created_by)
  WITH CHECK (auth.uid() = created_by);

-- COMMUNITY MEMBERS
DROP POLICY IF EXISTS "community_members_select_visible" ON public.community_members;
CREATE POLICY "community_members_select_visible"
  ON public.community_members FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.communities c
      WHERE c.id = community_id
        AND (
          c.is_public = true
          OR (auth.uid() IS NOT NULL AND public.is_community_member(c.id, auth.uid()))
        )
    )
  );

DROP POLICY IF EXISTS "community_members_insert_self" ON public.community_members;
CREATE POLICY "community_members_insert_self"
  ON public.community_members FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.communities c
      WHERE c.id = community_id AND c.created_by = auth.uid()
    )
    OR (
      auth.uid() = user_id
      AND role = 'member'
      AND EXISTS (
        SELECT 1 FROM public.communities c
        WHERE c.id = community_id AND c.is_public = true
      )
    )
  );

DROP POLICY IF EXISTS "community_members_update_owner" ON public.community_members;
CREATE POLICY "community_members_update_owner"
  ON public.community_members FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.communities c
      WHERE c.id = community_id AND c.created_by = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.communities c
      WHERE c.id = community_id AND c.created_by = auth.uid()
    )
  );

DROP POLICY IF EXISTS "community_members_delete_self_or_owner" ON public.community_members;
CREATE POLICY "community_members_delete_self_or_owner"
  ON public.community_members FOR DELETE
  TO authenticated
  USING (
    auth.uid() = user_id
    OR EXISTS (
      SELECT 1 FROM public.communities c
      WHERE c.id = community_id AND c.created_by = auth.uid()
    )
  );
