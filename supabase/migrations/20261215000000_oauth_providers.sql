-- ============================================================================
-- Keleshek AI — tashqi kirish provayderlari: Google va Telegram
--
-- Nima qo'shiladi
--   1) public.telegram_accounts — Telegram hisob raqami ↔ auth.users bog'lamasi.
--      Yozuvni faqat `telegram-auth` Edge Function'i (service_role) yozadi:
--      RLS yoqilgan, lekin BIROR POLICY YO'Q — ya'ni anon/authenticated uchun
--      jadval bo'sh, istalgan amaliyot rad etiladi.
--   2) public.confirm_signup_role(text) — Google/Telegram orqali kelgan YANGI
--      hisob uchun rol tanashi. Email bilan ro'yxatdan o'tishda rol metadata'dan
--      o'qiladi (handle_new_user), Google'da esa metadata yuborish imkoni yo'q —
--      shuning uchun tanlov kirishdan keyin shu funksiya bilan qo'yiladi.
--
-- Xavfsizlik
--   * Funksiya faqat o'z hisobiga, faqat hisob ochilganidan keyingi 24 soat
--     ichida va faqat student → teacher/parent yo'nalishida ishlaydi.
--   * admin / super_admin / mentor bu yo'l bilan HECH QACHON berilmaydi
--     (oq ro'yxatda yo'q), mavjud admin roli esa o'chirilmaydi.
--   * Rol yozuvini `user_roles`da qoldiramiz — profiles.role trigger orqali
--     (sync_profile_role) o'zi yangilanadi, ya'ni yagona haqiqiy manba buzilmaydi.
--
-- Nima o'zgarmaydi: parol bilan kirish, mavjud hisoblar, admin paneli.
-- ============================================================================

-- ------------------------------------------------------------ telegram_accounts
CREATE TABLE IF NOT EXISTS public.telegram_accounts (
  telegram_id   bigint PRIMARY KEY,
  user_id       uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  username      text,
  created_at    timestamptz NOT NULL DEFAULT now(),
  last_login_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.telegram_accounts ENABLE ROW LEVEL SECURITY;

-- YORLIG'I: brauzer tomonida bu jadvalga hech qanday ruxsat BERILMAYDI —
-- service_role BYPASSRLS qiladi (lokal bootstrap va Supabase'da shunday),
-- shuning uchun funksiya ishlashi uchun policy yaratish shart emas.
-- O'chirish ham funksiya tomonida: foydalanuvchi hisobi o'chirilsa eski
-- bog'lama qolmasin (shu sabab DELETE ruxsati ham service_role'da).
REVOKE ALL ON public.telegram_accounts FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.telegram_accounts TO service_role;

COMMENT ON TABLE public.telegram_accounts IS
  'Telegram Login Widget orqali kirgan hisoblar bog''lamasi; yozuvni faqat telegram-auth Edge Function''i yozadi.';

-- ---------------------------------------------- klapeydo: signup paytidagi rol
-- guard_user_roles() «hech kim o'z rolini o'zi bermaydi» degan qoidani
-- qo'yadi. OAuth'da esa rol tanlovini aynan foydalanuvchining o'zi qiladi
-- (email ro'yxatdan o'tishida ham shunday). Shu ikki holatni ajratish uchun
-- funksiya ichida transaction-local belgi qo'yiladi: mijoz uni so'rov orqali
-- o'zgartira olmaydi (PostgREST bir chaqiruv = bir tranzaksiya), belgi esa
-- tranzaksiya oxirida yo'qoladi.
CREATE OR REPLACE FUNCTION public.guard_user_roles()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_actor uuid := auth.uid();
BEGIN
  -- confirm_signup_role() bilan bir tranzaksiyada: rol tanlovi oq ro'yxatdan
  -- (student/teacher/parent) o'tadi — tekshiruv funksiyning o'zida.
  IF coalesce(current_setting('keleshek.self_signup_role', true), '') = 'on' THEN
    IF TG_OP = 'INSERT' THEN
      NEW.granted_by := NULL;
    END IF;
    IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
    RETURN NEW;
  END IF;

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

-- sync_profile_role() profiles.role'ni yangilaydi, lekin uni ham shu trigger
-- (guard_profile_role_change) himoyalaydi: OAuth hisobida foydalanuvchi o'zi
-- admin emas, shuning uchun belgini shu yerda ham hurmat qilamiz.
CREATE OR REPLACE FUNCTION public.guard_profile_role_change()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF auth.uid() IS NULL OR public.is_admin() THEN
    RETURN NEW;
  END IF;
  IF coalesce(current_setting('keleshek.self_signup_role', true), '') = 'on' THEN
    RETURN NEW;
  END IF;
  IF NEW.role IS DISTINCT FROM OLD.role THEN
    RAISE EXCEPTION 'Rol o''zgartirishga ruxsat yo''q'
      USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;

-- ------------------------------------------------------- confirm_signup_role
CREATE OR REPLACE FUNCTION public.confirm_signup_role(requested_role text)
RETURNS text
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid      uuid := auth.uid();
  v_created  timestamptz;
  v_current  text;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Kirish talab qilinadi' USING ERRCODE = '42501';
  END IF;

  -- Oq ro'yxat: bu ro'yxatdan tashqaridagi istalgan qiymat darhol rad etiladi.
  IF requested_role IS NULL
     OR requested_role NOT IN ('student','teacher','parent') THEN
    RAISE EXCEPTION 'Bu rol mustaqil tanlanmaydi' USING ERRCODE = '22023';
  END IF;

  SELECT created_at, role INTO v_created, v_current
    FROM public.profiles WHERE id = v_uid;

  IF v_created IS NULL THEN
    RAISE EXCEPTION 'Profil topilmadi' USING ERRCODE = 'P0002';
  END IF;

  -- Faqat yangi ochilgan hisob: «ro'yxatdan o'tishda tanlangan rol» ma'nosini
  -- saqlaymiz. Eski hisob rolini faqat admin o'zgartiradi.
  IF v_created < now() - interval '24 hours' THEN
    RAISE EXCEPTION 'Rol faqat hisob ochilganda tanlanadi' USING ERRCODE = '42501';
  END IF;

  -- Hisobda allaqachon boshqa rol bo'lsa (admin bergan bo'lishi mumkin) —
  -- uni buzmaymiz.
  IF v_current IS NOT NULL AND v_current <> 'student' THEN
    RETURN v_current;
  END IF;
  IF EXISTS (SELECT 1 FROM public.user_roles
             WHERE user_id = v_uid AND role <> 'student') THEN
    RETURN public.primary_role(v_uid);
  END IF;

  PERFORM set_config('keleshek.self_signup_role', 'on', true);

  INSERT INTO public.user_roles (user_id, role)
  VALUES (v_uid, requested_role)
  ON CONFLICT (user_id, role) DO NOTHING;

  DELETE FROM public.user_roles WHERE user_id = v_uid AND role = 'student';

  PERFORM set_config('keleshek.self_signup_role', 'off', true);

  RETURN public.primary_role(v_uid);
END;
$$;

REVOKE ALL ON FUNCTION public.confirm_signup_role(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.confirm_signup_role(text) TO authenticated;

COMMENT ON FUNCTION public.confirm_signup_role(text) IS
  'OAuth (Google/Telegram) orqali ochilgan yangi hisob uchun rol tanashi: faqat student/teacher/parent, faqat 24 soat ichida, faqat o''z hisobiga.';
