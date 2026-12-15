-- Admin ruxsatlari va jurnal oq ro'yxati: yo'qolgan monetizatsiya yozuvlari.
--
-- 20261215130000_feedback_messages.sql `admin_can()` va
-- `is_auditable_admin_action()`ni qayta yozganda 20261214125000 /
-- 20261214122500 migratsiyalaridagi monetizatsiya yozuvlarini tushirib
-- qoldirdi. Bu — shu oiladagi to'rtinchi xato (guard_user_roles,
-- guard_profile_role_change ham shunday qayta yozilgan edi).
--
-- Oqibati (PROD'da ham): `admin` roli (super_admin emas) —
--   * maktab/marketplace moderatsiyasiga kira olmaydi
--     («Bu amal uchun ruxsat yetarli emas: marketplace_moderate»);
--   * pul amallarini jurnal yozib bo'lmagani uchun butun tranzaksiya
--     qaytadi («Jurnalga yozib bo'lmaydigan amal:
--     marketplace_product_reviewed»).
-- Ega hisobi super_admin bo'lgani uchun buni payqamagan.
--
-- Bu migratsiya uch ro'yxatning BIRLASHMASINI qaytaradi — hech biri
-- toraytirilmaydi. Yangi admin amali qo'shilganda shu funksiyaning so'nggi
-- tanasiga yoziladi (eski fayllarni qayta yozmang).

CREATE OR REPLACE FUNCTION public.is_auditable_admin_action(p_action text)
RETURNS boolean
LANGUAGE sql STABLE
AS $$
  SELECT p_action ~ '^[a-z][a-z0-9_]{2,63}$' AND (
    p_action IN (
      'announce', 'notify_users', 'user_activate', 'user_deactivate',
      'role_grant', 'role_revoke', 'user_delete', 'review_remove',
      'setting_write', 'teacher_verify', 'teacher_unverify',
      'owner_write', 'owner_insert', 'owner_delete', 'owner_console_accounts',
      'feedback_manage',
      -- monetization (20261214122500)
      'school_created', 'school_verified', 'school_archived',
      'subscription_activated', 'subscription_canceled', 'subscription_expired',
      'commission_rate_changed', 'marketplace_product_reviewed',
      'marketplace_order_cancelled', 'earnings_released', 'payout_requested',
      'payout_approved', 'payout_rejected', 'payout_marked_paid',
      'refund_issued', 'teacher_application_reviewed'
    )
    OR p_action LIKE 'course\_%' ESCAPE '\'
    OR p_action LIKE 'payment\_%' ESCAPE '\'
    OR p_action LIKE 'billing\_%' ESCAPE '\'
    OR p_action LIKE 'marketplace\_%' ESCAPE '\'
  );
$$;

CREATE OR REPLACE FUNCTION public.admin_can(p_action text)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT CASE
    WHEN p_action = 'owner_console' THEN public.is_platform_owner()
    WHEN public.is_super_admin() THEN true
    WHEN NOT public.is_admin() THEN false
    ELSE p_action IN (
      'view', 'moderate_course', 'catalog_write', 'question_write', 'category_write',
      'announce', 'review_moderate', 'export', 'feedback_manage',
      -- monetization (20261214125000)
      'monetization_view', 'subscription_manage', 'school_manage',
      'marketplace_moderate', 'payout_review', 'refund_issue', 'commission_settings'
    )
  END;
$$;

REVOKE ALL ON FUNCTION public.is_auditable_admin_action(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_auditable_admin_action(text) TO authenticated, service_role;
REVOKE ALL ON FUNCTION public.admin_can(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_can(text) TO authenticated, service_role;

COMMENT ON FUNCTION public.is_auditable_admin_action(text) IS
  'Activity jurnaliga yozib bo''ladigan amallar — barcha migratsiyalar birlashmasi. Yangi pul/fikr amali shu yerga.';

COMMENT ON FUNCTION public.admin_can(text) IS
  'admin roli ruxsat etilgan amallar; super_admin hamma narsani oladi, owner_console faqat egaga.';
