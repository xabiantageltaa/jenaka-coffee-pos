-- ====================================================================
-- Fix: Perbaikan Trigger Pembuatan User di Supabase Auth
-- Menghilangkan error "Failed to create user: Database error creating new user"
-- ====================================================================

-- 1. Perbaiki Fungsi Trigger dengan Search Path dan Penanganan Error
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  default_username text;
  default_role public.user_role := 'CASHIER'::public.user_role;
BEGIN
  -- Tentukan username aman (prefix email atau id)
  default_username := COALESCE(
    new.raw_user_meta_data->>'username',
    NULLIF(split_part(new.email, '@', 1), ''),
    'user_' || substr(new.id::text, 1, 8)
  );

  -- Pastikan username unik di public.profiles
  IF EXISTS (SELECT 1 FROM public.profiles WHERE username = default_username AND id <> new.id) THEN
    default_username := default_username || '_' || substr(new.id::text, 1, 4);
  END IF;

  -- Tentukan role dengan aman
  IF new.raw_user_meta_data->>'role' IS NOT NULL THEN
    BEGIN
      default_role := (new.raw_user_meta_data->>'role')::public.user_role;
    EXCEPTION WHEN OTHERS THEN
      default_role := 'CASHIER'::public.user_role;
    END;
  END IF;

  -- Insert ke public.profiles
  INSERT INTO public.profiles (id, username, email, full_name, role, is_active)
  VALUES (
    new.id,
    default_username,
    COALESCE(new.email, ''),
    COALESCE(new.raw_user_meta_data->>'full_name', default_username),
    default_role,
    true
  )
  ON CONFLICT (id) DO UPDATE
  SET email = EXCLUDED.email,
      full_name = EXCLUDED.full_name;

  RETURN new;
EXCEPTION WHEN OTHERS THEN
  -- Mencegah transaksi auth.users gagal jika ada error profil
  RAISE WARNING 'handle_new_user error: %', SQLERRM;
  RETURN new;
END;
$$;

-- 2. Pasang Ulang Trigger pada auth.users
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
