-- 20261218233000_teacher_workspace.sql
-- ---------------------------------------------------------------------------
-- Ustoz roli berilganda `teacher_profiles` qatori ham yaratiladi.
--
-- Muammo (o'lchanagan, PROD 18.12):
--   user_roles(role='teacher') = 5 ta hisob, teacher_profiles = 0 qator.
--   Natija — admin panelidagi «tasdiqlash» har safar xato beradi:
--   `admin_set_teacher_verified` (202610200000) UPDATE qiladi va
--   `IF NOT FOUND THEN RAISE 'Ustoz profili topilmadi' (P0002)`.
--   Ya'ni rol berilgan ustoz admin tomonidan umuman tasdiqlanolmaydi.
--
--   Profil qatori hozir faqat ikki yo'l bilan paydo bo'ladi: ustoz o'zi
--   `teacher_apply` RPC'sini chaqirsa (20261214124000) yoki vebdagi
--   `TeacherProfilePanel` upsert'ini to'ldirsa. Ikkalasi ham ustoz
--   tashabbusini talab qiladi — admin rol berish orqali hech narsa qilmaydi.
--
-- Yechim: rol — manba. Administrator `teacher` rolini bersa, bu «bu odam
-- dars bera oladi» degan qaror; ish maydoni qatori shu payt yaratiladi.
--
-- Halollik chegarasi: qator FAQAT standart qiymatlar bilan yoziladi —
--   headline/bio/university = NULL, is_verified = false, rating/review_count = 0,
--   application_status = 'none'. Ya'ni u ariza EMAS: admin paneli
--   «ko'rib chiqilishi kerak bo'lgan ariza» deb ko'rsatmaydi (ro'yxat `pending`
--   bo'yicha filtralanadi), mentor katalogi esa `public_profiles`dan quriladi
--   (src/lib/teacherDirectory.ts:105) — bu migratsiya katalogga hech narsa
--   qo'shmaydi. Tasdiq belgisi baribir faqat admin qo'li bilan yoziladi
--   (20261210233000 guard triggeri o'zgarmaydi).
--
-- Nega trigger? Rol 3 joyda beriladi: admin paneli, maktab bootstrap'i
-- (20261215241000) va qo'lda SQL. Har biriga `CREATE OR REPLACE` qo'shish —
-- guard/grant ro'yxatlarini ko'chirmasdan buzish xavfi (bu repo'da 4 marta
-- takrorlangan drift). Trigger bitta joyda turadi.
-- ---------------------------------------------------------------------------

BEGIN;

-- ============================================== ish maydoni qatorini kafolatlash
CREATE OR REPLACE FUNCTION public.ensure_teacher_profile(p_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
BEGIN
  IF p_user_id IS NULL THEN
    RETURN;
  END IF;
  -- Faqat defaultlar: ishonch ustunlariga (is_verified/rating/review_count)
  -- tegilmaymiz, 20261210233000 guardi ham shuni talab qiladi.
  INSERT INTO public.teacher_profiles (user_id)
  VALUES (p_user_id)
  ON CONFLICT (user_id) DO NOTHING;
END;
$$;

COMMENT ON FUNCTION public.ensure_teacher_profile(uuid) IS
  'Ustoz uchun bo''sh ish maydoni qatorini yaratadi (idempotent); ariza emas, application_status=''none''';

-- Tashqaridan chaqirilmaydi: 20261218220000 qoidasi (allowlist'da nomi yo'q).
-- Faqat PUBLIC/anon — xuddi notifications_tag_template() dagi ishlangan yo'l;
-- `authenticated`/`service_role`ni qisqartirmaymiz (trigger o'qi sinovdan o'tmagan).
REVOKE ALL ON FUNCTION public.ensure_teacher_profile(uuid) FROM PUBLIC, anon;

CREATE OR REPLACE FUNCTION public.user_roles_provision_teacher()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
BEGIN
  IF NEW.role = 'teacher' THEN
    PERFORM public.ensure_teacher_profile(NEW.user_id);
  END IF;
  RETURN NEW;
END;
$$;

COMMENT ON FUNCTION public.user_roles_provision_teacher() IS
  'teacher roli berilganda teacher_profiles qatorini bir marta yaratadi';

DROP TRIGGER IF EXISTS user_roles_provision_teacher ON public.user_roles;
CREATE TRIGGER user_roles_provision_teacher
  AFTER INSERT ON public.user_roles
  FOR EACH ROW
  EXECUTE FUNCTION public.user_roles_provision_teacher();

REVOKE ALL ON FUNCTION public.user_roles_provision_teacher() FROM PUBLIC, anon;

-- ================================================== Mavjud ustozlarga qayta yozish
INSERT INTO public.teacher_profiles (user_id)
SELECT ur.user_id
  FROM public.user_roles ur
 WHERE ur.role = 'teacher'
ON CONFLICT (user_id) DO NOTHING;

-- `profiles.role`ni alohida yozmaymiz: 20261209100000'dagi sinxron triggeri
-- user_roles yozilganda uni `primary_role()`dan qayta hisoblaydi.

-- ------------------------------------------------------------------ Tekshiruv
DO $$
DECLARE
  v_teachers bigint;
  v_missing  bigint;
BEGIN
  SELECT count(*) INTO v_teachers FROM public.user_roles WHERE role = 'teacher';
  SELECT count(*) INTO v_missing
    FROM public.user_roles ur
   WHERE ur.role = 'teacher'
     AND NOT EXISTS (SELECT 1 FROM public.teacher_profiles tp WHERE tp.user_id = ur.user_id);

  IF v_missing <> 0 THEN
    RAISE EXCEPTION 'teacher roli bor, lekin profili yo''q: % ta qator', v_missing;
  END IF;

  -- Provizionlangan qatorlarda ishonch belgisi bo'lishi mumkin emas.
  IF EXISTS (SELECT 1 FROM public.teacher_profiles
              WHERE application_status = 'none'
                AND (is_verified OR coalesce(rating, 0) <> 0 OR coalesce(review_count, 0) <> 0)) THEN
    RAISE EXCEPTION 'Bo''sh profil qatorida ishonch ustuni yoqilgan — guard buzildi';
  END IF;

  RAISE NOTICE 'Ustoz ish maydoni: % ustozning % tasi profil oldi', v_teachers, v_teachers - v_missing;
END $$;

COMMIT;
