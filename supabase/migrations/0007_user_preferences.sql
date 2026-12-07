-- 0007_user_preferences.sql
-- User preferences table with strict owner-only RLS policies.

CREATE TABLE IF NOT EXISTS public.user_preferences (
  user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  theme TEXT NOT NULL DEFAULT 'light'
    CHECK (theme IN ('light', 'dark', 'system')),
  accent_color TEXT NOT NULL DEFAULT 'teal'
    CHECK (accent_color IN ('teal', 'indigo', 'emerald', 'amber', 'rose')),
  font_family TEXT NOT NULL DEFAULT 'system'
    CHECK (font_family IN ('system', 'inter', 'roboto', 'poppins')),
  font_size TEXT NOT NULL DEFAULT 'medium'
    CHECK (font_size IN ('small', 'medium', 'large')),
  layout_density TEXT NOT NULL DEFAULT 'comfortable'
    CHECK (layout_density IN ('compact', 'comfortable')),
  reduced_motion BOOLEAN NOT NULL DEFAULT FALSE,
  high_contrast BOOLEAN NOT NULL DEFAULT FALSE,
  language TEXT NOT NULL DEFAULT 'en'
    CHECK (language IN ('en', 'ta')),
  notif_likes BOOLEAN NOT NULL DEFAULT TRUE,
  notif_comments BOOLEAN NOT NULL DEFAULT TRUE,
  notif_follows BOOLEAN NOT NULL DEFAULT TRUE,
  notif_messages BOOLEAN NOT NULL DEFAULT TRUE,
  notif_email BOOLEAN NOT NULL DEFAULT FALSE,
  profile_visibility TEXT NOT NULL DEFAULT 'public'
    CHECK (profile_visibility IN ('public', 'followers', 'private')),
  allow_follows BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_user_preferences_updated_at ON public.user_preferences;
CREATE TRIGGER trg_user_preferences_updated_at
  BEFORE UPDATE ON public.user_preferences
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.user_preferences ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "user_preferences_select_own" ON public.user_preferences;
CREATE POLICY "user_preferences_select_own"
  ON public.user_preferences FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "user_preferences_insert_own" ON public.user_preferences;
CREATE POLICY "user_preferences_insert_own"
  ON public.user_preferences FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "user_preferences_update_own" ON public.user_preferences;
CREATE POLICY "user_preferences_update_own"
  ON public.user_preferences FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
