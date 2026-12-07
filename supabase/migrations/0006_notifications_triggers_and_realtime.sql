-- 0006_notifications_triggers_and_realtime.sql
-- Automatic notification generation via SECURITY DEFINER triggers
-- and idempotent Supabase Realtime publication setup for public.notifications.

-- 1. Like notification trigger
CREATE OR REPLACE FUNCTION public.notify_on_like()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  post_owner_id UUID;
BEGIN
  SELECT author_id INTO post_owner_id
  FROM public.posts
  WHERE id = NEW.post_id;

  IF post_owner_id IS NULL OR post_owner_id = NEW.user_id THEN
    RETURN NEW;
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.notifications
    WHERE recipient_id = post_owner_id
      AND actor_id = NEW.user_id
      AND type = 'like'
      AND reference_id = NEW.post_id
      AND is_read = FALSE
  ) THEN
    INSERT INTO public.notifications (recipient_id, actor_id, type, reference_id)
    VALUES (post_owner_id, NEW.user_id, 'like', NEW.post_id);
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_on_like ON public.likes;
CREATE TRIGGER trg_notify_on_like
  AFTER INSERT ON public.likes
  FOR EACH ROW EXECUTE FUNCTION public.notify_on_like();

-- 2. Comment notification trigger
CREATE OR REPLACE FUNCTION public.notify_on_comment()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  post_owner_id UUID;
BEGIN
  SELECT author_id INTO post_owner_id
  FROM public.posts
  WHERE id = NEW.post_id;

  IF post_owner_id IS NULL OR post_owner_id = NEW.author_id THEN
    RETURN NEW;
  END IF;

  INSERT INTO public.notifications (recipient_id, actor_id, type, reference_id)
  VALUES (post_owner_id, NEW.author_id, 'comment', NEW.post_id);

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_on_comment ON public.comments;
CREATE TRIGGER trg_notify_on_comment
  AFTER INSERT ON public.comments
  FOR EACH ROW EXECUTE FUNCTION public.notify_on_comment();

-- 3. Follow notification trigger
CREATE OR REPLACE FUNCTION public.notify_on_follow()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.following_id IS NULL OR NEW.following_id = NEW.follower_id THEN
    RETURN NEW;
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.notifications
    WHERE recipient_id = NEW.following_id
      AND actor_id = NEW.follower_id
      AND type = 'follow'
      AND is_read = FALSE
  ) THEN
    INSERT INTO public.notifications (recipient_id, actor_id, type, reference_id)
    VALUES (NEW.following_id, NEW.follower_id, 'follow', NEW.follower_id);
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_on_follow ON public.follows;
CREATE TRIGGER trg_notify_on_follow
  AFTER INSERT ON public.follows
  FOR EACH ROW EXECUTE FUNCTION public.notify_on_follow();

-- 4. Enable Supabase Realtime for public.notifications (idempotent)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'notifications'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
  END IF;
END
$$;
