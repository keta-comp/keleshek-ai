-- ============================================================================
-- Keleshek AI — Faza 2.1: RBAC (user_roles), rol himoyasi, handle_new_user
--
-- Muammo: profiles.role ijroiya metadata'sidan to'g'ridan-to'g'ri olinardi va
-- istalgan foydalanuvchi o'zini "admin" qilib belgilashi mumkin edi. Bundan
-- tashqari role qiymatlari ikki xil tarjima qilingan ('o''quvchi' va 'student').
--
-- Yechim: user_roles — yagona haqiqiy manba. profiles.role qulaylik uchun
-- trigger orqali aks ettiriladi. Admin/super_admin faqat mavjud admin tomonidan
-- beriladi, hech qachon self-signup orqali emas.
-- ============================================================================

-- ---------------------------------------------------------------- user_roles
CREATE TABLE IF NOT EXISTS public.user_roles (
  user_id   uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role      text NOT NULL CHECK (role IN ('student','teacher','mentor','admin','super_admin','parent')),
  granted_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  granted_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, role)
);

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS user_roles_role_idx ON public.user_roles (role);

-- ------------------------------------------------------- rol yordamchilari
-- SECURITY DEFINER: RLS ostidagi user_roles'ni policy ichidan o'qish uchun.
CREATE OR REPLACE FUNCTION public.has_role(p_user_id uuid, p_role text)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = p_user_id AND role = p_role
  );
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'super_admin');
$$;

CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT public.has_role(auth.uid(), 'super_admin');
$$;

-- Eng "yuqori" rol — profiles.role uchun.
CREATE OR REPLACE FUNCTION public.primary_role(p_user_id uuid)
RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT COALESCE(
    (SELECT r.role FROM (VALUES
      (1,'super_admin'),(2,'admin'),(3,'teacher'),(4,'mentor'),(5,'parent'),(6,'student')
    ) AS r(prio, role)
     WHERE public.has_role(p_user_id, r.role)
     ORDER BY r.prio LIMIT 1),
    'student'
  );
$$;

REVOKE ALL ON FUNCTION public.has_role(uuid, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_super_admin() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.primary_role(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_super_admin() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.primary_role(uuid) TO authenticated, service_role;

-- ------------------------------------------------------- teacher_profiles
-- Ustoz/mentor uchun ommaviy kasbiy profil (shaxsiy ma'lumotlar emas).
CREATE TABLE IF NOT EXISTS public.teacher_profiles (
  user_id          uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  headline         text,
  specialty        text,
  bio              text,
  experience_years integer CHECK (experience_years >= 0 AND experience_years <= 70),
  languages        text[] NOT NULL DEFAULT '{}',
  university       text,
  position         text,
  available        boolean NOT NULL DEFAULT true,
  rating           numeric(3,2) NOT NULL DEFAULT 0 CHECK (rating >= 0 AND rating <= 5),
  review_count     integer NOT NULL DEFAULT 0 CHECK (review_count >= 0),
  hourly_rate      integer CHECK (hourly_rate >= 0),
  is_verified      boolean NOT NULL DEFAULT false,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.teacher_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "teacher_profiles_select_public" ON public.teacher_profiles
  FOR SELECT TO anon, authenticated USING (true);

CREATE POLICY "teacher_profiles_write_own_or_admin" ON public.teacher_profiles
  FOR ALL TO authenticated
  USING (user_id = auth.uid() OR public.is_admin())
  WITH CHECK (user_id = auth.uid() OR public.is_admin());

-- --------------------------------------------- o'z rolini o'zgartirish himoyasi
CREATE OR REPLACE FUNCTION public.guard_user_roles()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_actor uuid := auth.uid();
BEGIN
  -- Service role / dashboard konsoli (JWT foydalanuvchisi yo'q) ruxsat etilgan.
  IF v_actor IS NULL THEN
    IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
    RETURN NEW;
  END IF;

  -- Hech kim o'z rolini o'zi bera/ola olmaydi.
  IF NEW.user_id = v_actor OR (TG_OP = 'DELETE' AND OLD.user_id = v_actor) THEN
    RAISE EXCEPTION 'Rol o''zgartirishga ruxsat yo''q'
      USING ERRCODE = '42501';
  END IF;

  IF NEW.role IN ('admin','super_admin') THEN
    IF NOT public.is_super_admin() THEN
      RAISE EXCEPTION 'Admin rolini faqat super_admin beradi'
        USING ERRCODE = '42501';
    END IF;
  ELSE
    IF NOT public.is_admin() THEN
      RAISE EXCEPTION 'Rol berish uchun admin bo''lishingiz kerak'
        USING ERRCODE = '42501';
    END IF;
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.granted_by := v_actor;
  END IF;

  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS user_roles_guard ON public.user_roles;
CREATE TRIGGER user_roles_guard
  BEFORE INSERT OR UPDATE OR DELETE ON public.user_roles
  FOR EACH ROW EXECUTE FUNCTION public.guard_user_roles();

-- profiles.role = user_roles'ning aksidir (eski kod uchun moslik).
CREATE OR REPLACE FUNCTION public.sync_profile_role()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    UPDATE public.profiles SET role = public.primary_role(OLD.user_id) WHERE id = OLD.user_id;
    RETURN OLD;
  END IF;
  UPDATE public.profiles SET role = public.primary_role(NEW.user_id) WHERE id = NEW.user_id;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS user_roles_sync_profile ON public.user_roles;
CREATE TRIGGER user_roles_sync_profile
  AFTER INSERT OR DELETE ON public.user_roles
  FOR EACH ROW EXECUTE FUNCTION public.sync_profile_role();

-- --------------------------------------------------------------- user_roles RLS
DROP POLICY IF EXISTS "user_roles_admin_write" ON public.user_roles;
CREATE POLICY "user_roles_admin_write" ON public.user_roles
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Foydalanuvchi o'z rollari ro'yxatini ko'radi (o'zgartira olmaydi).
DROP POLICY IF EXISTS "user_roles_select_own" ON public.user_roles;
CREATE POLICY "user_roles_select_own" ON public.user_roles
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_admin());

-- ------------------------------------------------------ eski qiymatlarni tozalash
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_role_check;
ALTER TABLE public.profiles ALTER COLUMN role SET DEFAULT 'student';
ALTER TABLE public.profiles ADD CONSTRAINT profiles_role_check
  CHECK (role IN ('student','teacher','mentor','admin','super_admin','parent'));

UPDATE public.profiles SET role = 'student'
  WHERE role IS NULL OR role NOT IN ('student','teacher','mentor','admin','super_admin','parent');

-- Mavjud foydalanuvchilarni user_roles'ga ko'chirish.
INSERT INTO public.user_roles (user_id, role)
SELECT p.id, p.role FROM public.profiles p
WHERE p.role IS NOT NULL
ON CONFLICT (user_id, role) DO NOTHING;

-- ---------------------------------------------------------------- handle_new_user
-- Ro'yxatdan o'tishda telefon so'raladi, lekin profiles'da ustun yo'q edi.
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS phone text;
CREATE INDEX IF NOT EXISTS profiles_phone_idx ON public.profiles (phone) WHERE phone IS NOT NULL;

-- Endi: rol HECH QACHON client metadata'sidan o'qilmaydi. Ro'yxatdan o'tishda
-- faqat student/teacher/parent tanlanishi mumkin, admin — faqat DB orqali.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_requested text := lower(coalesce(new.raw_user_meta_data->>'role', 'student'));
  v_role text := CASE WHEN v_requested IN ('student','teacher','parent') THEN v_requested ELSE 'student' END;
  -- Client metadata'iga ishonilmaydi: faqat oq ro'yxatdagi maydonlar, uzunligi chegaralang.
  v_full_name text := left(nullif(trim(coalesce(
    new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1))), ''), 120);
  v_school text := left(nullif(trim(new.raw_user_meta_data->>'school'), ''), 200);
  v_region text := left(nullif(trim(new.raw_user_meta_data->>'region'), ''), 120);
  v_grade text := left(nullif(trim(new.raw_user_meta_data->>'grade'), ''), 40);
  v_phone text := nullif(regexp_replace(coalesce(new.raw_user_meta_data->>'phone', ''), '[^0-9+]', '', 'g'), '');
BEGIN
  INSERT INTO public.profiles (id, full_name, role, school, region, grade, phone)
  VALUES (new.id, v_full_name, v_role, v_school, v_region, v_grade, left(v_phone, 20))
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (new.id, v_role)
  ON CONFLICT (user_id, role) DO NOTHING;

  RETURN new;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ------------------------------------------------------------- profiles RLS
-- Shaxsiy maydonlar (tuğ'ilana, hudud, maktab, jins) endi faqat egasi va
-- admin'ga ochiq. Kurs/mentor ro'yxatlari uchun cheklangan view yaratiladi.
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "profiles_select_all" ON public.profiles;
DROP POLICY IF EXISTS "profiles_select_own" ON public.profiles;
DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
DROP POLICY IF EXISTS "profiles_insert_own" ON public.profiles;
DROP POLICY IF EXISTS "profiles_admin_select" ON public.profiles;
DROP POLICY IF EXISTS "profiles_admin_update" ON public.profiles;

CREATE POLICY "profiles_select_own_or_admin" ON public.profiles
  FOR SELECT TO authenticated
  USING (id = auth.uid() OR public.is_admin());

CREATE POLICY "profiles_insert_own" ON public.profiles
  FOR INSERT TO authenticated
  WITH CHECK (id = auth.uid() OR public.is_admin());

CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE TO authenticated
  USING (id = auth.uid() OR public.is_admin())
  WITH CHECK (id = auth.uid() OR public.is_admin());

CREATE POLICY "profiles_delete_admin" ON public.profiles
  FOR DELETE TO authenticated
  USING (public.is_admin());

-- Rol o'zgarishi trigger orqali himolanadi (policy'da EMAS): admin bo'lmagan
-- foydalanuvchi o'z profiles.role'ini o'zgartira olmaydi.
CREATE OR REPLACE FUNCTION public.guard_profile_role_change()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF auth.uid() IS NULL OR public.is_admin() THEN
    RETURN NEW;
  END IF;
  IF NEW.role IS DISTINCT FROM OLD.role THEN
    RAISE EXCEPTION 'Rol o''zgartirishga ruxsat yo''q'
      USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS profiles_guard_role ON public.profiles;
CREATE TRIGGER profiles_guard_role
  BEFORE UPDATE OF role ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.guard_profile_role_change();

-- Ommaviy ro'yxatlar (kurs ustasi, mentor) uchun minimal ochiq profil.
CREATE OR REPLACE VIEW public.public_profiles AS
  SELECT
    p.id,
    p.full_name,
    p.avatar_url,
    p.role,
    t.headline,
    t.specialty,
    t.bio,
    t.experience_years,
    t.rating,
    t.review_count
  FROM public.profiles p
  LEFT JOIN public.teacher_profiles t ON t.user_id = p.id
  -- O'quvchilarning ismi/fotosi tashqariga chiqmaydi: faqat ta'lim beruvchilar.
  WHERE p.role IN ('teacher','mentor','admin','super_admin');

GRANT SELECT ON public.public_profiles TO authenticated, anon;

