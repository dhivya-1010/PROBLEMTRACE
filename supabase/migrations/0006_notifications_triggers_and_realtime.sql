
-- ============================================================
-- PROBLEMTRACE
-- Migration 0006: Notifications Triggers and Realtime
-- ============================================================
-- Features:
-- 1. Automatic like notifications
-- 2. Automatic comment notifications
-- 3. Automatic follow notifications
-- 4. Duplicate prevention for unread like/follow notifications
-- 5. Secure trigger function permissions
-- 6. Column-level notification update permissions
-- 7. Supabase Realtime publication setup
--
-- Does not modify migrations 0001-0005.
-- ============================================================


-- 1. PREVENT DUPLICATE UNREAD LIKE/FOLLOW NOTIFICATIONS
-- ============================================================

CREATE UNIQUE INDEX IF NOT EXISTS
  idx_notifications_unread_like_follow_unique
ON public.notifications (
  recipient_id,
  actor_id,
  type,
  reference_id
)
WHERE
  is_read = FALSE
  AND type IN ('like', 'follow');


-- 2. LIKE NOTIFICATION TRIGGER
-- ============================================================

CREATE OR REPLACE FUNCTION public.notify_on_like()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  post_owner_id UUID;
BEGIN

  SELECT author_id
  INTO post_owner_id
  FROM public.posts
  WHERE id = NEW.post_id;

  -- Skip if post does not exist or user likes own post
  IF post_owner_id IS NULL
     OR post_owner_id = NEW.user_id THEN
    RETURN NEW;
  END IF;

  INSERT INTO public.notifications (
    recipient_id,
    actor_id,
    type,
    reference_id
  )
  VALUES (
    post_owner_id,
    NEW.user_id,
    'like',
    NEW.post_id
  )
  ON CONFLICT DO NOTHING;

  RETURN NEW;
END;
$$;

-- Prevent direct execution by ordinary roles
REVOKE ALL ON FUNCTION public.notify_on_like()
FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_notify_on_like
ON public.likes;

CREATE TRIGGER trg_notify_on_like
AFTER INSERT ON public.likes
FOR EACH ROW
EXECUTE FUNCTION public.notify_on_like();


-- 3. COMMENT NOTIFICATION TRIGGER
-- ============================================================

CREATE OR REPLACE FUNCTION public.notify_on_comment()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  post_owner_id UUID;
BEGIN

  SELECT author_id
  INTO post_owner_id
  FROM public.posts
  WHERE id = NEW.post_id;

  -- Skip self-comment notifications
  IF post_owner_id IS NULL
     OR post_owner_id = NEW.author_id THEN
    RETURN NEW;
  END IF;

  INSERT INTO public.notifications (
    recipient_id,
    actor_id,
    type,
    reference_id
  )
  VALUES (
    post_owner_id,
    NEW.author_id,
    'comment',
    NEW.post_id
  );

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.notify_on_comment()
FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_notify_on_comment
ON public.comments;

CREATE TRIGGER trg_notify_on_comment
AFTER INSERT ON public.comments
FOR EACH ROW
EXECUTE FUNCTION public.notify_on_comment();


-- 4. FOLLOW NOTIFICATION TRIGGER
-- ============================================================

CREATE OR REPLACE FUNCTION public.notify_on_follow()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN

  -- Skip invalid or self-follow notifications
  IF NEW.following_id IS NULL
     OR NEW.following_id = NEW.follower_id THEN
    RETURN NEW;
  END IF;

  INSERT INTO public.notifications (
    recipient_id,
    actor_id,
    type,
    reference_id
  )
  VALUES (
    NEW.following_id,
    NEW.follower_id,
    'follow',
    NEW.follower_id
  )
  ON CONFLICT DO NOTHING;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.notify_on_follow()
FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_notify_on_follow
ON public.follows;

CREATE TRIGGER trg_notify_on_follow
AFTER INSERT ON public.follows
FOR EACH ROW
EXECUTE FUNCTION public.notify_on_follow();


-- 5. NOTIFICATION COLUMN-LEVEL UPDATE PERMISSIONS
-- ============================================================

-- Remove broad UPDATE permissions
REVOKE UPDATE ON public.notifications
FROM PUBLIC, anon, authenticated;

-- Allow authenticated users to update only is_read
GRANT UPDATE (is_read)
ON public.notifications
TO authenticated;


-- 6. ENABLE SUPABASE REALTIME
-- ============================================================

DO $$
BEGIN

  IF NOT EXISTS (
    SELECT 1
    FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'notifications'
  ) THEN

    ALTER PUBLICATION supabase_realtime
    ADD TABLE public.notifications;

  END IF;

END
$$;


-- ============================================================
-- END OF MIGRATION 0006
-- ============================================================
