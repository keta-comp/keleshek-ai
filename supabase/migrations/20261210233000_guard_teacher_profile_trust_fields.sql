-- 20261210233000_guard_teacher_profile_trust_fields.sql
-- «Tasdiqlangan» belgisi va reyting — platformaga bo‘lgan ishonchning
-- o‘lchanadigan qismi, shuning uchun ularni faqat admin yozadi.
--
-- `teacher_profiles_write_own_or_admin` siyosati (20261209100000) ustozga
-- qatorni to‘liq yozish huquqini beradi: RLS ustun darajasida farq
-- qilmaydi, ya'ni sharh yubormagan ustoz ham `PATCH {"is_verified": true}`
-- so‘rovi bilan “tekshirilgan” bo‘lib o‘lishi va `rating`/`review_count`
-- ni ixtiyoriy qiymatga qo‘yishi mumkin edi.
--
-- Bu trigger ishonch ustunlarini administratorga qaytaradi:
--   * UPDATE — qiymat OLD’dan farq qilsa va so‘rov admin bo‘lmasa, rad etiladi;
--   * INSERT — yangi qator faqat standart qiymatlar bilan yaratiladi;
--   * `public.is_admin()` rost bo‘lsa (admin paneli `admin_set_teacher_verified`
--     shu yo‘ldan yozadi) hech narsa to‘sqin qilmaydi;
--   * `service_role` ham o‘tadi — u RLS’ni aylanib o‘tsa-da, triggerdan
--     o‘tmaydi, shuning uchun server tomonidagi urug‘/impoort ishlari
--     (seed, import) yopilmasligi kerak.
-- ERRCODE 42501 — PostgREST/local-stack 403 qaytaradi, xabar foydalanuvchiga
-- “ruxsat yo‘q” ma’nosida ochiq ko‘rinadi.

CREATE OR REPLACE FUNCTION public.guard_teacher_profile_trust_fields()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF public.is_admin()
     OR coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb->>'role', '') = 'service_role' THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NEW.is_verified OR COALESCE(NEW.rating, 0) <> 0 OR COALESCE(NEW.review_count, 0) <> 0 THEN
      RAISE EXCEPTION '"is_verified", "rating" va "review_count" faqat administrator tomonidan belgilanadi'
        USING ERRCODE = '42501';
    END IF;
    RETURN NEW;
  END IF;

  IF NEW.is_verified IS DISTINCT FROM OLD.is_verified
     OR NEW.rating IS DISTINCT FROM OLD.rating
     OR NEW.review_count IS DISTINCT FROM OLD.review_count THEN
    RAISE EXCEPTION '"is_verified", "rating" va "review_count" faqat administrator tomonidan o‘zgartiriladi'
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS teacher_profiles_guard_trust_fields ON public.teacher_profiles;
CREATE TRIGGER teacher_profiles_guard_trust_fields
  BEFORE INSERT OR UPDATE ON public.teacher_profiles
  FOR EACH ROW EXECUTE FUNCTION public.guard_teacher_profile_trust_fields();
