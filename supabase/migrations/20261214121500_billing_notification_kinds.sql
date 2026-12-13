-- 20261214121500_billing_notification_kinds.sql
-- ---------------------------------------------------------------------------
-- To'lov/obuna/marketplace hodisalari uchun bildirishnoma turlari.
-- 'payment' va 'system' allaqachon bor; aniq turlar qo'shiladi — shunda
-- foydalanuvchi "obuna tugaydi" xabarini "yangi dars"dan ajrata oladi.
-- ---------------------------------------------------------------------------

ALTER TABLE public.notifications DROP CONSTRAINT IF EXISTS notifications_kind_check;
ALTER TABLE public.notifications ADD CONSTRAINT notifications_kind_check CHECK (kind IN (
  'welcome', 'roadmap', 'course', 'lesson', 'announcement', 'payment', 'system',
  -- ilova allaqachon yozib kelayotgan turlar (src/lib/notifications.ts) —
  -- bu ro'yxatdan tushib qolsa, mavjud xabarlar CONSTRAINT xatosi beradi.
  'test_results', 'new_mentors', 'university_news',
  -- monetization
  'subscription_started', 'subscription_expiring', 'subscription_expired',
  'subscription_canceled', 'payment_succeeded', 'payment_failed', 'payment_refunded',
  'course_sold', 'earnings_updated', 'payout_requested', 'payout_approved', 'payout_rejected',
  'school_limit_reached'
));

COMMENT ON CONSTRAINT notifications_kind_check ON public.notifications IS
  'Monetization hodisalari alohida turda: xabar matni haqiqiy yozuvga asoslanadi, ixtiyoriy emas.';
