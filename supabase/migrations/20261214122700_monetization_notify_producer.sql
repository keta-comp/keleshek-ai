-- 20261214122700_monetization_notify_producer.sql
-- ---------------------------------------------------------------------------
-- MONETIZATSIYA BILDIRISHNOMALARI — server tomonida ishlab chiqarish.
--
-- Nega notify_users() emas? public.notify_users() 20261210200000 dan beri
-- require_admin('announce') bilan himoyalangan (admin amaliyoti + jurnal).
-- To'lov webhook'i service_role sifatida, cron esa hech qanday JWT'siz ishlaydi
-- — ularda require_admin 42501 beradi va butun tranzaksiya (buyurtva tasdigi,
-- obuna faollashuvi) qayta ortga qaytardi. Test shu xatoni haqiqiy yozuvda
-- ko'rsatdi: "Bu amal uchun ruxsat yetarli emas: announce".
--
-- Yechim — 20261210210000dagandek alohida producer: notifications jadvaliga
-- bevosita yozadi (owner RLS'ni aylanib o'tadi), lekin faqat ichki jarayon
-- chaqirganda. Himoya — GUC belgisi: monetizatsiya funksiyalari tananing
-- boshida `set_config('keleshek.internal_billing', 'on', true)` chaqiradi.
-- (`SET keleshek.internal_billing` koʻrinishidagi funksiya atributi
-- boshqariladigan Postgres'da 42501 bilan rad etiladi — Supabase'da
-- `set_config` ish vaqtida ruxsat etilganligi tekshirildi.)
-- `/rpc/monetization_notify` bevosita chaqirigʻida belgi boʻlmagani uchun
-- 42501 beradi — xabar tarqatish mijoz qoʻlida emas. Belgi tranzaksiyagacha
-- yashaydi, shuning uchun asosiy chegara baribir RLS: mijoz tomonida
-- policies faqat oʻqishni ochadi (yozish SECURITY DEFINER funksiyalarda).
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.monetization_notify(
  p_user_ids   uuid[],
  p_kind       text,
  p_title      text,
  p_body       text DEFAULT NULL,
  p_action_url text DEFAULT NULL
)
RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_n integer;
BEGIN
  IF coalesce(current_setting('keleshek.internal_billing', true), '') <> 'on' THEN
    RAISE EXCEPTION 'Bildirishnoma faqat server jarayonlari ichida yoziladi'
      USING ERRCODE = '42501';
  END IF;

  IF p_kind IS NULL OR p_kind !~ '^[a-z][a-z0-9_]{2,48}$' THEN
    RAISE EXCEPTION 'Nomaʼlum bildirishnoma turi: %', coalesce(left(p_kind, 48), '(boʻsh)')
      USING ERRCODE = '22023';
  END IF;
  IF nullif(trim(coalesce(p_title, '')), '') IS NULL THEN
    RAISE EXCEPTION 'Bildirishnoma sarlavhasi boʻsh'
      USING ERRCODE = '22023';
  END IF;

  -- Mavjud foydalanuvchilargina: oʻchirilgan hisob qoldigʻiga yozib,
  -- hisoblagichni shishirmaymiz.
  INSERT INTO public.notifications (user_id, kind, title, body, action_url)
  SELECT u, p_kind, left(p_title, 200), nullif(left(p_body, 2000), ''), p_action_url
    FROM unnest(coalesce(p_user_ids, ARRAY[]::uuid[])) AS u
   WHERE u IS NOT NULL
     AND EXISTS (SELECT 1 FROM public.profiles pr WHERE pr.id = u);

  GET DIAGNOSTICS v_n = ROW_COUNT;
  RETURN v_n;
END;
$$;

-- Platforma administratorlariga xabar (ariza/limit kabi hodisalar).
-- Rol manbai — user_roles (baza), JWT'dagi 'role' emas.
CREATE OR REPLACE FUNCTION public.monetization_notify_admins(
  p_kind       text,
  p_title      text,
  p_body       text DEFAULT NULL,
  p_action_url text DEFAULT NULL
)
RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  PERFORM set_config('keleshek.internal_billing', 'on', true);
  RETURN public.monetization_notify(
    ARRAY(SELECT DISTINCT ur.user_id FROM public.user_roles ur
           WHERE ur.role IN ('admin', 'super_admin')),
    p_kind, p_title, p_body, p_action_url
  );
END;
$$;

REVOKE ALL ON FUNCTION public.monetization_notify(uuid[], text, text, text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.monetization_notify_admins(text, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.monetization_notify(uuid[], text, text, text, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.monetization_notify_admins(text, text, text, text) TO authenticated, service_role;

COMMENT ON FUNCTION public.monetization_notify(uuid[], text, text, text, text) IS
  'Server-ichki bildirishnoma yozuvchisi. Tashqaridan chaqirilsa 42501: xabar matni va qabul qiluvchi faqat monetizatsiya funksiyalari ichida belgilanadi.';

-- ==================================================== foydalanuvchi boshlagan amallar
-- log_admin_action() faqat admin/service uchun (20261211090000). Lekin maktab
-- yaratish va yechish soʻrovi — administrator ishi EMAS, ularni tashabbus qilgan
-- foydalanuvchining oʻzi. Ularni ham jurnalga yozish kerak (kim, qachon, qancha),
-- shuning uchun alohida, tor oq ro'yxatli funksiya:
--   * actor_id — JWT'dan, klient qoʻlidan emas;
--   * faqat ro'yxatdagi amallar, faqat o'zi haqida;
--   * metadata hajmi chegaralangan.
CREATE OR REPLACE FUNCTION public.is_self_auditable_action(p_action text)
RETURNS boolean
LANGUAGE sql STABLE
AS $$
  SELECT p_action IN (
    'school_created', 'school_joined', 'payout_requested',
    'teacher_applied', 'subscription_canceled', 'auto_renew_changed'
  );
$$;

CREATE OR REPLACE FUNCTION public.log_user_action(
  p_action      text,
  p_entity_type text,
  p_entity_id   uuid,
  p_metadata    jsonb DEFAULT '{}'::jsonb
)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  PERFORM set_config('keleshek.internal_billing', 'on', true);
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Amal jurnaliga egasi yoʻq' USING ERRCODE = '42501';
  END IF;
  IF NOT public.is_self_auditable_action(p_action) THEN
    RAISE EXCEPTION 'Bu amalni oʻzi jurnalga yza olmaydi: %', left(p_action, 48)
      USING ERRCODE = '22023';
  END IF;
  IF octet_length(coalesce(p_metadata::text, '')) > 8192 THEN
    RAISE EXCEPTION 'Jurnal yozuvi juda katta (maks 8 kB)' USING ERRCODE = '22001';
  END IF;

  INSERT INTO public.activity_logs (actor_id, action, entity_type, entity_id, metadata)
  VALUES (v_uid, p_action, p_entity_type, p_entity_id, coalesce(p_metadata, '{}'::jsonb));
END;
$$;

REVOKE ALL ON FUNCTION public.log_user_action(text, text, uuid, jsonb) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_self_auditable_action(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.log_user_action(text, text, uuid, jsonb) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_self_auditable_action(text) TO authenticated, service_role;
