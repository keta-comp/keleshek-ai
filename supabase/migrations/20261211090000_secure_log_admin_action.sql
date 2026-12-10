-- 20261211090000_secure_log_admin_action.sql
-- ---------------------------------------------------------------------------
-- Xavfsizlik auditidan (TASK 02, Faza 2): `log_admin_action` SECURITY DEFINER
-- edi, lekin ichida hech qanday ruxsat tekshiruvi yo'q edi. Natijada u
-- `activity_logs_insert_admin` siyosatini aylanib o'tib, har qanday
-- ro'yxatdan o'tgan foydalanuvchiga (lokal stackda hatto anon'ga — bootstrap
-- barcha funksiyalarga EXECUTE beradi) administrator jurnali yozuvlarini
-- qalbakilashtirishga ruxsat berardi.
--
-- Nega funksiya ichida? Lokal stack REVOKE'ni qo'llamaydi
-- (20261211002000 izohi), shuning uchun GRANT/REVOKE chegara emas. Yagona
-- ishonchli chegara — funksiyaning o'zi.
--
-- Additiv va qaytariladigan: funksiya imzosi, jadval va mavjud chaqiruv
-- yo'llari o'zgarmaydi. `admin_announce`, `notify_users`, `admin_delete_user`,
-- `admin_moderate_course`, `admin_verify_payment`, `admin_set_*` — bularning
-- hammasi avval `require_admin()` dan o'tadi, shuning uchun qo'shilgan tekshir
-- mavjud oqimlarni buzmaydi.
-- ---------------------------------------------------------------------------

-- ================================================ 1. amal nomlari oq ro'yxati
-- Kelgusida yangi admin amali qo'shilsa — shu ro'yxatga yoziladi. Maqsad:
-- funksiya chaqiruvi orqali istalgan matnni jurnalga yozib bo'lmasin.
CREATE OR REPLACE FUNCTION public.is_auditable_admin_action(p_action text)
RETURNS boolean
LANGUAGE sql STABLE
AS $$
  SELECT p_action ~ '^[a-z][a-z0-9_]{2,63}$' AND (
    p_action IN (
      'announce', 'notify_users', 'user_activate', 'user_deactivate',
      'role_grant', 'role_revoke', 'user_delete', 'review_remove',
      'setting_write', 'teacher_verify', 'teacher_unverify'
    )
    -- Dinamik yoziladigan guruhlar: `admin_moderate_course` ('course_' ||
    -- decision) va `admin_verify_payment` ('payment_' || status). Qadamlar
    -- uchun aniq qiymatlar quyidagi prefiks tekshiruvi bilan cheklangan,
    -- tartib esa funksiya ichidagi `p_decision` / `p_status` tekshiruvlari.
    OR p_action LIKE 'course\_%' ESCAPE '\'
    OR p_action LIKE 'payment\_%' ESCAPE '\'
  );
$$;

REVOKE ALL ON FUNCTION public.is_auditable_admin_action(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_auditable_admin_action(text) TO authenticated, service_role;

-- ================================================== 2. himoyalangan versiyasi
CREATE OR REPLACE FUNCTION public.log_admin_action(
  p_action text,
  p_entity_type text,
  p_entity_id uuid,
  p_metadata jsonb DEFAULT '{}'::jsonb
)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  -- Rol JWT claim'dan olinadi: klient yuborgan `role` maydoniga ishonilmaydi.
  -- `is_admin()` esa `user_roles` jadvalini `auth.uid()` bo'yicha tekshiradi,
  -- ya'ni haqiqiy manba — baza, brauzer emas.
  v_role text := coalesce(
    nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role',
    'anon'
  );
BEGIN
  -- (1) Kim? Admin/super_admin yoki server tomonidagi service_role.
  IF v_role <> 'service_role' AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Bu amal faqat administrator uchun: %', coalesce(left(p_action, 64), '(boʻsh)')
      USING ERRCODE = '42501';
  END IF;

  -- (2) Argumentlar shakli. Jurnal — ishonch yozuvi, shuning uchun
  -- nomlanmagan qiymat qabul qilinmaydi.
  IF NOT public.is_auditable_admin_action(p_action) THEN
    RAISE EXCEPTION 'Jurnalga yozib boʻlmaydigan amal: %', coalesce(left(p_action, 64), '(boʻsh)')
      USING ERRCODE = '22023';
  END IF;
  IF p_entity_type IS NOT NULL AND p_entity_type !~ '^[a-z][a-z0-9_]{2,63}$' THEN
    RAISE EXCEPTION 'Nomaʼlum obyekt turi: %', left(p_entity_type, 64)
      USING ERRCODE = '22023';
  END IF;
  -- Journal o'sib ketmasligi uchun metadata hajmi chegaralanadi.
  IF octet_length(coalesce(p_metadata::text, '')) > 32768 THEN
    RAISE EXCEPTION 'Jurnal yozuvi juda katta (maks 32 kB)'
      USING ERRCODE = '22001';
  END IF;

  INSERT INTO public.activity_logs (actor_id, action, entity_type, entity_id, metadata)
  VALUES (auth.uid(), p_action, p_entity_type, p_entity_id, coalesce(p_metadata, '{}'::jsonb));
END;
$$;

REVOKE ALL ON FUNCTION public.log_admin_action(text, text, uuid, jsonb) FROM PUBLIC;
-- Chaqiruvchilar: yuqoridagi admin funksiyalari (ularga `authenticated`
-- huquqi allaqachon berilgan) va server tomonidagi vazifalar.
GRANT EXECUTE ON FUNCTION public.log_admin_action(text, text, uuid, jsonb) TO authenticated, service_role;

-- Qayta tasdiqlash: bevosita INSERT faqat admin siyosati orqali (o'zgarmadi,
-- bu yerda faqat kutish holati hujjatlashtirilmoqda).
