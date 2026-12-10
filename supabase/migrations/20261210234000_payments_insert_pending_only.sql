-- 20261210234000_payments_insert_pending_only.sql
-- Mijoz to‘lov yozuvini “to‘landi” deb yaza olmasligi kerak.
--
-- `payments_insert_own` (20261209100500) faqat `user_id = auth.uid()` shartini
-- qo‘yardi: istalgan foydalanuvchi REST orqali
-- `{status:"captured", provider_payment_id:"soxta", verified_at:now()}`
-- yozib, admin panelidagi daromad statistikasini shishira olardi
-- (`payments_update_admin` UPDATE’ni yopsa-da, INSERT’ni yopmagan).
--
-- Haqiqiy oqimda mijoz faqat bitta yozuv yaratadi — `src/lib/checkout.ts`
-- `status: 'pending'` bilan, keyin holatni server (payme/click webhook yoki
-- admin RPC’si) yangilaydi. Shuning uchun siyosat endi shu “boshlang‘ich”
-- holatni talab qiladi. `service_role` BYPASSRLS (bootstrap.sql) va admin
-- funksiyalari SECURITY DEFINER — ular bu o‘zgarishdan tegilmaydi.

DROP POLICY IF EXISTS "payments_insert_own" ON public.payments;

CREATE POLICY "payments_insert_own" ON public.payments
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND status = 'pending'
    AND verified_at IS NULL
    AND verified_by IS NULL
    AND provider_payment_id IS NULL
    AND failure_reason IS NULL
  );

ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
