-- guard_user_roles: maktab bootstrap shoxi qaytarildi.
--
-- 20261215000000_oauth_providers.sql bu guardni qayta yozganda
-- 20261214123000_billing_rpc.sql qo'shgan `keleshek.allow_school_bootstrap`
-- istisnosini tushirib qoldirdi (xuddi profiles guardida bo'lgani kabi —
-- u 20261215210000 da tuzatilgan edi). Oqibatda SECURITY DEFINER bo'lgan
-- school_create()/school_join() o'z foydalanuvchisiga school_admin/school_teacher
-- yaza olmasdan «Rol o'zgartirishga ruxsat yo'q» (42501) bilan qaytadi:
-- PROD'da `school_accounts`da bitta ham qator yo'q — oqim hech marta
-- o'tmagan. Platforma admini ro'yxatdan o'tmagan maktab qila olmaydi.
--
-- Bayroq mijozdan kelmaydi: `set_config(..., true)` tranzaksiya-local va
-- uni faqat yuqoridagi ikki funksiya qo'yadi (PostgREST bir chaqiruv = bir
-- tranzaksiya). Shuning uchun istisno faqat maktab rollariga va faqat
-- INSERT'ga ochiq — admin/super_admin self-grant oldingidek rad etiladi.

CREATE OR REPLACE FUNCTION public.guard_user_roles()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_actor uuid := auth.uid();
  v_signup boolean := coalesce(current_setting('keleshek.self_signup_role', true), '') = 'on';
  v_bootstrap boolean := coalesce(current_setting('keleshek.allow_school_bootstrap', true), '') = 'on';
BEGIN
  -- confirm_signup_role() bilan bir tranzaksiyada: rol tanlovi oq ro'yxatdan
  -- (student/teacher/parent) o'tadi — tekshiruv funksiyning o'zida.
  IF v_signup THEN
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

  -- Hech kim o'z rolini o'zi bera/ola olmaydi — maktab bootstrap'idan tashqari:
  -- school_create()/school_join() o'ziga faqat maktab rolini biriktiradi.
  IF NEW.user_id = v_actor OR (TG_OP = 'DELETE' AND OLD.user_id = v_actor) THEN
    IF v_bootstrap AND TG_OP = 'INSERT' AND NEW.role IN ('school_admin', 'school_teacher') THEN
      NEW.granted_by := v_actor;
      RETURN NEW;
    END IF;
    RAISE EXCEPTION 'Rol o''zgartirishga ruxsat yo''q'
      USING ERRCODE = '42501';
  END IF;

  IF NEW.role IN ('admin','super_admin') THEN
    IF NOT public.is_super_admin() THEN
      RAISE EXCEPTION 'Admin rolini faqat super_admin beradi'
        USING ERRCODE = '42501';
    END IF;
  ELSIF NEW.role IN ('school_admin','school_teacher') THEN
    IF NOT public.is_admin() AND NOT v_bootstrap THEN
      RAISE EXCEPTION 'Maktab rolini faqat platforma administratori beradi'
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

COMMENT ON FUNCTION public.guard_user_roles() IS
  'user_roles guardi: self-grant taqiq; istisnolar — confirm_signup_role oynasi va maktab bootstrap bayrog''i (faqat school_admin/school_teacher INSERT).';
