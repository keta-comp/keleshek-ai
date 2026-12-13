-- 20261214122500_monetization_audit_actions.sql
-- ---------------------------------------------------------------------------
-- Monetization amallarini jurnal oq ro'yxatiga qo'shish.
-- 20261211090000:22-40 — qoida: "yangi admin amali qo'shilsa, shu ro'yxatga".
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.is_auditable_admin_action(p_action text)
RETURNS boolean
LANGUAGE sql STABLE
AS $$
  SELECT p_action ~ '^[a-z][a-z0-9_]{2,63}$' AND (
    p_action IN (
      'announce', 'notify_users', 'user_activate', 'user_deactivate',
      'role_grant', 'role_revoke', 'user_delete', 'review_remove',
      'setting_write', 'teacher_verify', 'teacher_unverify',
      -- monetization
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

COMMENT ON FUNCTION public.is_auditable_admin_action(text) IS
  'Activity jurnaliga yozib bo''ladigan amallar. Yangi pul amali qo''shilsa — shu ro''yxatga.';
