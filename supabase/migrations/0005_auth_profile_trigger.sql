-- PROBLEMTRACE: Automatic Profile Creation on Supabase Auth Signup
-- Safe to rerun: uses CREATE OR REPLACE FUNCTION and DROP TRIGGER IF EXISTS.

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  raw_username TEXT;
  clean_username TEXT;
  candidate_username TEXT;
  display_name_val TEXT;
  uuid_hex TEXT;
  attempt INT;
BEGIN
  -- Exit early if profile already exists for this auth user
  IF EXISTS (SELECT 1 FROM public.profiles WHERE id = NEW.id) THEN
    RETURN NEW;
  END IF;

  raw_username := COALESCE(
    NULLIF(TRIM(NEW.raw_user_meta_data->>'username'), ''),
    NULLIF(SPLIT_PART(COALESCE(NEW.email, ''), '@', 1), ''),
    'researcher'
  );

  -- Normalize to match profiles_username_format: ^[a-z0-9._-]{3,30}$
  clean_username := REGEXP_REPLACE(LOWER(raw_username), '[^a-z0-9._-]', '_', 'g');
  IF CHAR_LENGTH(clean_username) < 3 THEN
    clean_username := RPAD(clean_username, 3, '0');
  END IF;
  clean_username := LEFT(clean_username, 30);

  display_name_val := COALESCE(
    NULLIF(TRIM(NEW.raw_user_meta_data->>'display_name'), ''),
    NULLIF(TRIM(NEW.raw_user_meta_data->>'full_name'), ''),
    clean_username
  );

  uuid_hex := LOWER(REPLACE(NEW.id::TEXT, '-', ''));

  -- Bounded retry loop (max 3 attempts) for concurrency-safe username uniqueness
  FOR attempt IN 0..2 LOOP
    IF attempt = 0 THEN
      candidate_username := clean_username;
    ELSIF attempt = 1 THEN
      candidate_username := LEFT(clean_username, 23) || '_' || SUBSTRING(uuid_hex, 1, 6);
    ELSE
      candidate_username := 'u_' || SUBSTRING(uuid_hex, 1, 28);
    END IF;

    INSERT INTO public.profiles (
      id,
      username,
      display_name,
      avatar_url
    )
    VALUES (
      NEW.id,
      candidate_username,
      display_name_val,
      NULLIF(TRIM(NEW.raw_user_meta_data->>'avatar_url'), '')
    )
    ON CONFLICT (username) DO NOTHING;

    IF FOUND THEN
      RETURN NEW;
    END IF;
  END LOOP;

  RAISE EXCEPTION 'Unable to create profile for user % after username collision retries', NEW.id;
END;
$$;

-- Restrict direct execution from untrusted application roles
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.handle_new_user() FROM anon, authenticated;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();
