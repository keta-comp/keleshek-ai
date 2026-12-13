-- 20261214121000_billing_seed_plans.sql
-- ---------------------------------------------------------------------------
-- Tariflar va monetization sozlamalari. Qayta ishlatiladi: ON CONFLICT ...
-- DO UPDATE — tarif narxi migratsiyada yagona manba (frontend hardcode
-- qilmaydi), owner keyin admin panel orqali o'zgartirsa, migratsiya uni
-- bosmaydi (faqat is_active/sort/yangilanadi, narx — WHERE sharti bilan).
--
-- Narxlar: student 19 000 so'm/oy; maktab: 499 000 / 999 000 / 1 999 000;
-- enterprise — kelishuv asosida (amount_uzs NULL).
-- ---------------------------------------------------------------------------

INSERT INTO public.subscription_plans
  (code, kind, amount_uzs, price_mode, billing_period_days, student_limit, recommended, is_active, sort_order)
VALUES
  ('student_premium', 'student', 19000,    'fixed',   30, NULL, false, true, 10),
  ('school_start',    'school',  499000,   'fixed',   30, 100,  false, true, 20),
  ('school_standard', 'school',  999000,   'fixed',   30, 300,  true,  true, 30),
  ('school_premium',  'school',  1999000,  'fixed',   30, 700,  false, true, 40),
  ('school_enterprise','school', NULL,     'contact', 30, NULL, false, true, 50)
ON CONFLICT (code) DO UPDATE SET
  kind                = EXCLUDED.kind,
  billing_period_days = EXCLUDED.billing_period_days,
  student_limit       = EXCLUDED.student_limit,
  recommended         = EXCLUDED.recommended,
  is_active           = EXCLUDED.is_active,
  sort_order          = EXCLUDED.sort_order,
  -- Narx faqat admin funksiyasi orqali o'zgartiriladi: migratsiya mavjud
  -- qatorning narxini bosmasligi uchun UPDATE qismida narx yo'q.
  updated_at          = now();

-- ------------------------------------------------------- monetization sozlamalari
-- komissiya: platforma ulushi (foizda). O'zgarganda FAQAT keyingi
-- buyurtmalar yangi ulushni oladi — har bir buyurtma o'z ulushini
-- snapshot qilib saqlaydi (marketplace_orders.commission_rate).
INSERT INTO public.platform_settings (key, value, description, is_public) VALUES
  ('monetization.commission_rate_percent', '{"value": 10}',
    'Marketplace''da platforma ulushi (foiz). Faqat kelgusi sotuvlarga ta''sir qiladi.', true),
  ('monetization.refund_window_days', '{"value": 7}',
    'Sotuvdan keyin qaytarish (refund) oynasi: shu kundan so''ng daromad "mavjud"ga o''tadi.', true),
  ('monetization.school_discount_enabled', '{"value": true}',
    'Maktab litsenziyasi bo''lgan o''quvchidan shaxsiy Premium narxi undirilmaydi.', true),
  ('ai.daily_limit_premium', '{"value": 200}',
    'Premium obuna (shaxsiy yoki maktab) uchun kunlik AI so''rovlari', false)
ON CONFLICT (key) DO NOTHING;

-- 'student' tarifi uchun student_limit NULL = cheklangan emas (bitta o'quvchi).
COMMENT ON TABLE public.subscription_plans IS
  'Tariflarning yagona manbai. Frontend narxlarni shu jadvaldan oladi, hardcode qilmaydi.';
