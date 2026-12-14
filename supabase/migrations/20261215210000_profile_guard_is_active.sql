-- 20261215210000_profile_guard_is_active.sql
-- ---------------------------------------------------------------------------
-- OAuth migratsiyasi (20261215000000) guard_profile_role_change()'ni qayta
-- yozganda billing_rpc (20261214123000) qo'shgan ikki bandni tushirib
-- qoldirdi:
--
--   1) `is_active` himoyasi. Trigger `BEFORE UPDATE OF role, is_active` deb
--      turib funksiyning tanasi faqat `role` ni tekshirardi — ya'ni har qanday
--      kirgan foydalanuvchi `PATCH /profiles?id=eq.<o'zi>` orqali o'zini
--      blokdan chiqarishi (yoki o'z hisobini o'chirib qo'yishi) mumkin edi.
--      RLS bunga ruxsat beradi: profiles_update_own WITH CHECK — `id =
--      auth.uid()`, ustun darajasidagi chegarasi yo'q.
--   2) `primary_role()` akslanishi. Usiz maktab rollarini sinxronlashtiruvchi
--      qonuniy amallar (school_create/school_join) «Rol o'zgartirishga ruxsat
--      yo'q» bilan qaytadi.
--
-- Chegara bu safar ham serverda: mijoz `keleshek.self_signup_role` belgisini
-- so'rov orqali qoya olmaydi (PostgREST bir chaqiruv = bir tranzaksiya),
-- shuning uchun oynadan faqat confirm_signup_role() chiqaradi.
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.guard_profile_role_change()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF auth.uid() IS NULL OR public.is_admin() THEN
    RETURN NEW;
  END IF;

  -- Hisob holati — faqat admin (admin_set_user_active). Rol tanlov oynasida
  -- ham bo'shatilmaydi: ro'yxatdan o'tishda is_active o'zgarmaydi.
  IF NEW.is_active IS DISTINCT FROM OLD.is_active THEN
    RAISE EXCEPTION 'Hisob holatini faqat admin o''zgartiradi'
      USING ERRCODE = '42501';
  END IF;

  IF NEW.role IS DISTINCT FROM OLD.role THEN
    -- confirm_signup_role() bilan bir tranzaksiyada: tanlov oq ro'yxatdan
    -- (student/teacher/parent) o'tadi — tekshiruv funksiyaning ichida.
    IF coalesce(current_setting('keleshek.self_signup_role', true), '') = 'on' THEN
      RETURN NEW;
    END IF;
    -- user_roles yig'indisidan kelgan haqiqiy aks (school_create/school_join
    -- sinxroni). REST orqali user_roles'ga yozib bo'lmagani uchun (guard_user_roles)
    -- bu shox faqat mirrorga ochiq.
    IF NEW.role IS NOT DISTINCT FROM public.primary_role(NEW.id) THEN
      RETURN NEW;
    END IF;
    RAISE EXCEPTION 'Rol o''zgartirishga ruxsat yo''q'
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

COMMENT ON FUNCTION public.guard_profile_role_change() IS
  'profiles guardi: o''z is_active ini faqat admin o''zgartiradi; rol esa faqat admin, confirm_signup_role oynasi yoki user_roles aksidan kelganda.';
