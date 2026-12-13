-- 20261214122000_marketplace_wallet.sql
-- ---------------------------------------------------------------------------
-- USTOZ BOZORI: mahsulotlar, buyurtmalar, hamyon, dividal (ledger), qaytarish.
--
-- Pul modeli (qat'iy):
--   * barcha summalar INTEGER UZS — float yo'q;
--   * komissiya BASIS POINTS'da saqlanadi (1000 = 10%): integer, JSON orqali
--     uzatilganda ham aniq (numeric ustunlar shim qatlamida float'ga aylanadi);
--   * ayirboshlashning yagona manbai — buyurtma qatoridagi snapshot:
--     commission_bps + commission_amount + seller_amount. Keyinchalik
--     admin komissiyani o'zgartirsa, TARIXIY yozuv o'zgarmaydi;
--   * DB CHECK'lari hisob-kitobni majburiy qiladi:
--     seller_amount = gross_amount - commission_amount va
--     commission_amount = round(gross * bps / 10000).
--
-- Xavfsizlik: dividal/hamyon yozishlari faqat SECURITY DEFINER RPC ichida
-- (bitta tranzaksiya). REVOKE lokal stackda ishlamagani uchun chegara —
-- funksiya ichidagi JWT-rol tekshiruvi + RLS + trigger.
-- ---------------------------------------------------------------------------

-- ------------------------------------------------------ 1. marketplace_products
CREATE TABLE IF NOT EXISTS public.marketplace_products (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id        uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  kind              text NOT NULL CHECK (kind IN (
                      'video_course', 'individual_lesson', 'group_lesson',
                      'consultation', 'study_material')),
  -- Video kurslar mavjud `courses` jadvalini qayta yaratmaydi: mahsulot
  -- kursga bog'lanadi (1:1).
  course_id         uuid UNIQUE REFERENCES public.courses(id) ON DELETE CASCADE,
  title             text NOT NULL CHECK (length(trim(title)) BETWEEN 3 AND 160),
  summary           text CHECK (summary IS NULL OR length(summary) <= 800),
  price_uzs         integer NOT NULL CHECK (price_uzs > 0),
  duration_minutes  integer CHECK (duration_minutes IS NULL OR duration_minutes BETWEEN 1 AND 10000),
  capacity          integer CHECK (capacity IS NULL OR capacity > 0),
  cover_url         text,
  file_url          text,
  status            text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  -- Moderatsiya: o'zi tasdiqlay olmaydi (guard trigger).
  moderation_status text NOT NULL DEFAULT 'unreviewed' CHECK (moderation_status IN ('unreviewed', 'approved', 'rejected')),
  moderated_by      uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  moderated_at      timestamptz,
  moderation_note   text,
  sales_count       integer NOT NULL DEFAULT 0 CHECK (sales_count >= 0),
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS marketplace_products_teacher_idx
  ON public.marketplace_products (teacher_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS marketplace_products_market_idx
  ON public.marketplace_products (status, moderation_status, kind, created_at DESC);

ALTER TABLE public.marketplace_products ENABLE ROW LEVEL SECURITY;

-- Xaridorlar faqat tasdiqlangan va e'lon qilingan mahsulotlarni ko'radi.
CREATE POLICY "marketplace_products_public_read" ON public.marketplace_products
  FOR SELECT TO anon, authenticated
  USING (status = 'published' AND moderation_status = 'approved');

-- Ustoz o'zining hamma holatdagi mahsulotlarini ko'radi.
CREATE POLICY "marketplace_products_teacher_read" ON public.marketplace_products
  FOR SELECT TO authenticated
  USING (teacher_id = auth.uid() OR public.is_admin());

-- Yaratish: faqat o'zi uchun, faqat qoralama holatida (self-approval Yo'q).
CREATE POLICY "marketplace_products_teacher_insert" ON public.marketplace_products
  FOR INSERT TO authenticated
  WITH CHECK (
    teacher_id = auth.uid()
    AND status IN ('draft', 'published')
    AND moderation_status = 'unreviewed'
  );

-- Tahrirlash: o'zi yoki admin. moderation_status/status o'zgarishi
-- trigger'da qo'shimcha himolanadi.
CREATE POLICY "marketplace_products_teacher_update" ON public.marketplace_products
  FOR UPDATE TO authenticated
  USING (teacher_id = auth.uid() OR public.is_admin())
  WITH CHECK (teacher_id = auth.uid() OR public.is_admin());

CREATE POLICY "marketplace_products_teacher_delete" ON public.marketplace_products
  FOR DELETE TO authenticated
  USING (
    (teacher_id = auth.uid() AND status = 'draft' AND sales_count = 0)
    OR public.is_admin()
  );

DROP TRIGGER IF EXISTS marketplace_products_set_updated_at ON public.marketplace_products;
CREATE TRIGGER marketplace_products_set_updated_at BEFORE UPDATE ON public.marketplace_products
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- O'z-o'zini tasdiqlashni bloklash (policy yetarli emas: klasterda
-- imtiyozlar qat'iy chegara emas, shuning uchun trigger).
CREATE OR REPLACE FUNCTION public.guard_marketplace_moderation()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_role text := coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role', 'anon');
BEGIN
  -- Funksiya ichidan (definer) yozganda JWT roli 'service_role' bo'ladi yoki
  -- auth.uid() admin; ikkala holatda moderator ruxsat etilgan.
  IF v_role = 'service_role' OR public.is_admin() THEN
    RETURN NEW;
  END IF;
  IF NEW.moderation_status IS DISTINCT FROM OLD.moderation_status
     OR NEW.moderated_by IS DISTINCT FROM OLD.moderated_by
     OR NEW.moderated_at IS DISTINCT FROM OLD.moderated_at
     OR NEW.moderation_note IS DISTINCT FROM OLD.moderation_note THEN
    RAISE EXCEPTION 'Moderatsiya holatini faqat administrator o''zgartiradi'
      USING ERRCODE = '42501';
  END IF;
  IF NEW.sales_count IS DISTINCT FROM OLD.sales_count
     OR NEW.teacher_id IS DISTINCT FROM OLD.teacher_id THEN
    RAISE EXCEPTION 'Savlo va muallif mijoz tomonidan o''zgartirilmaydi'
      USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS marketplace_products_guard_moderation ON public.marketplace_products;
CREATE TRIGGER marketplace_products_guard_moderation
  BEFORE UPDATE ON public.marketplace_products
  FOR EACH ROW EXECUTE FUNCTION public.guard_marketplace_moderation();

-- ------------------------------------------------------ 2. marketplace_orders
CREATE TABLE IF NOT EXISTS public.marketplace_orders (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id         uuid NOT NULL REFERENCES public.marketplace_products(id) ON DELETE RESTRICT,
  seller_id          uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  buyer_id           uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  gross_amount       integer NOT NULL CHECK (gross_amount > 0),
  -- Snapshot: 1000 bps = 10%. Kelgusi o'zgarishlar tarixga tegmaydi.
  commission_bps     integer NOT NULL CHECK (commission_bps BETWEEN 0 AND 5000),
  commission_amount  integer NOT NULL CHECK (commission_amount >= 0),
  seller_amount      integer NOT NULL CHECK (seller_amount >= 0),
  status             text NOT NULL DEFAULT 'pending'
                       CHECK (status IN ('pending', 'paid', 'cancelled', 'refunded')),
  -- To'lov oqimi bilan bog'lanish: bitta buyurtma — bitta to'lov yozuvi.
  payment_id         uuid UNIQUE REFERENCES public.payments(id) ON DELETE SET NULL,
  -- Bir xil kalit bilan takrorlangan so'rov ikkinchi buyurtma yaratmaydi.
  idempotency_key    text UNIQUE,
  refunded_amount    integer NOT NULL DEFAULT 0 CHECK (refunded_amount >= 0),
  paid_at            timestamptz,
  cancelled_at       timestamptz,
  refunded_at        timestamptz,
  earnings_released  boolean NOT NULL DEFAULT false,
  released_at        timestamptz,
  created_at         timestamptz NOT NULL DEFAULT now(),
  updated_at         timestamptz NOT NULL DEFAULT now(),
  CHECK (seller_amount = gross_amount - commission_amount),
  CHECK (commission_amount = coalesce(round(gross_amount::numeric * commission_bps / 10000.0), 0)::integer),
  CHECK (refunded_amount <= gross_amount),
  CHECK (status <> 'paid' OR paid_at IS NOT NULL),
  CHECK (buyer_id <> seller_id)
);

CREATE INDEX IF NOT EXISTS marketplace_orders_buyer_idx ON public.marketplace_orders (buyer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS marketplace_orders_seller_idx ON public.marketplace_orders (seller_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS marketplace_orders_release_idx ON public.marketplace_orders (paid_at)
  WHERE status = 'paid' AND earnings_released = false;
-- Bitta mahsulotni bir xil xaridor bir marta sotib oladi (video kurs mantig'i).
CREATE UNIQUE INDEX IF NOT EXISTS marketplace_orders_unique_active
  ON public.marketplace_orders (product_id, buyer_id)
  WHERE status IN ('pending', 'paid');

ALTER TABLE public.marketplace_orders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "marketplace_orders_participants_read" ON public.marketplace_orders
  FOR SELECT TO authenticated
  USING (buyer_id = auth.uid() OR seller_id = auth.uid() OR public.is_admin());

-- INSERT policy ATALMAYDI: buyurtma faqat marketplace_order_start() orqali.
-- Shunda narx/commissiya mijoz tomonidan yasalmaydi.

DROP TRIGGER IF EXISTS marketplace_orders_set_updated_at ON public.marketplace_orders;
CREATE TRIGGER marketplace_orders_set_updated_at BEFORE UPDATE ON public.marketplace_orders
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- -------------------------------------------------------- 3. teacher_wallets
CREATE TABLE IF NOT EXISTS public.teacher_wallets (
  teacher_id             uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  available_uzs          integer NOT NULL DEFAULT 0 CHECK (available_uzs >= 0),
  pending_uzs            integer NOT NULL DEFAULT 0 CHECK (pending_uzs >= 0),
  lifetime_gross_uzs     integer NOT NULL DEFAULT 0 CHECK (lifetime_gross_uzs >= 0),
  lifetime_commission_uzs integer NOT NULL DEFAULT 0 CHECK (lifetime_commission_uzs >= 0),
  lifetime_paid_uzs      integer NOT NULL DEFAULT 0 CHECK (lifetime_paid_uzs >= 0),
  updated_at             timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.teacher_wallets ENABLE ROW LEVEL SECURITY;

-- O'qish: egasi va admin. Yozish: umuman mijozga ochiq emas (policy yo'q) —
-- faqat funksiya ichida, dividal bilan bir tranzaksiyada.
CREATE POLICY "teacher_wallets_read_own" ON public.teacher_wallets
  FOR SELECT TO authenticated
  USING (teacher_id = auth.uid() OR public.is_admin());

DROP TRIGGER IF EXISTS teacher_wallets_set_updated_at ON public.teacher_wallets;
CREATE TRIGGER teacher_wallets_set_updated_at BEFORE UPDATE ON public.teacher_wallets
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ---------------------------------------------------------- 4. wallet_ledger
-- Har bir harakat yozib boriladi: balansi «ko'rinma» qilishning yagona yo'li.
CREATE TABLE IF NOT EXISTS public.wallet_ledger (
  id                        bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  teacher_id                uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  order_id                  uuid REFERENCES public.marketplace_orders(id) ON DELETE SET NULL,
  payout_id                 uuid REFERENCES public.teacher_payouts(id) ON DELETE SET NULL,
  kind                      text NOT NULL CHECK (kind IN (
                              'sale_pending', 'sale_available', 'payout_hold',
                              'payout_paid', 'payout_reversed', 'refund_reversal')),
  amount_uzs                integer NOT NULL CHECK (amount_uzs <> 0),
  available_delta           integer NOT NULL DEFAULT 0,
  pending_delta             integer NOT NULL DEFAULT 0,
  balance_after_available   integer NOT NULL CHECK (balance_after_available >= 0),
  balance_after_pending     integer NOT NULL CHECK (balance_after_pending >= 0),
  note                      text,
  created_at                timestamptz NOT NULL DEFAULT now()
);

-- Takroriy komissiya yozuvini indeks bloklab qo'yadi (idempotentlikning
-- ikkinchi qatlamı — funksiya tekshiruvidan tashqari). Qisman qaytarishlar
-- bir buyurtmaga bir nechta bo'lishi mumkin, shuning uchun 'refund_reversal'
-- bu noyoblikka kirmaydi.
CREATE UNIQUE INDEX IF NOT EXISTS wallet_ledger_order_once
  ON public.wallet_ledger (order_id, kind)
  WHERE order_id IS NOT NULL AND kind IN ('sale_pending', 'sale_available');
CREATE UNIQUE INDEX IF NOT EXISTS wallet_ledger_payout_kind
  ON public.wallet_ledger (payout_id, kind) WHERE payout_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS wallet_ledger_order_idx
  ON public.wallet_ledger (order_id, kind) WHERE order_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS wallet_ledger_teacher_idx
  ON public.wallet_ledger (teacher_id, created_at DESC);

ALTER TABLE public.wallet_ledger ENABLE ROW LEVEL SECURITY;

CREATE POLICY "wallet_ledger_read_own" ON public.wallet_ledger
  FOR SELECT TO authenticated
  USING (teacher_id = auth.uid() OR public.is_admin());

-- ---------------------------------------------------------- 5. refund_records
CREATE TABLE IF NOT EXISTS public.refund_records (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id      uuid NOT NULL REFERENCES public.marketplace_orders(id) ON DELETE CASCADE,
  payment_id    uuid REFERENCES public.payments(id) ON DELETE SET NULL,
  amount_uzs    integer NOT NULL CHECK (amount_uzs > 0),
  reason        text NOT NULL CHECK (length(trim(reason)) >= 3),
  status        text NOT NULL DEFAULT 'issued' CHECK (status IN ('requested', 'issued', 'rejected')),
  issued_by     uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS refund_records_order_idx ON public.refund_records (order_id, created_at DESC);

ALTER TABLE public.refund_records ENABLE ROW LEVEL SECURITY;

CREATE POLICY "refund_records_read_own" ON public.refund_records
  FOR SELECT TO authenticated USING (
    public.is_admin()
    OR order_id IN (SELECT id FROM public.marketplace_orders
                     WHERE buyer_id = auth.uid() OR seller_id = auth.uid())
  );

-- ------------------------------------------------- 6. teacher_payouts kengaytmasi
-- Mavjud jadval qayta yaratilmaydi: admin tasdigi, idempotentlik va
-- hisob ma'lumotlari ustunlar bilan qo'shiladi.
ALTER TABLE public.teacher_payouts ALTER COLUMN amount TYPE numeric(14,2);
ALTER TABLE public.teacher_payouts ADD COLUMN IF NOT EXISTS account_holder text;
ALTER TABLE public.teacher_payouts ADD COLUMN IF NOT EXISTS account_number text;
ALTER TABLE public.teacher_payouts ADD COLUMN IF NOT EXISTS reviewed_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL;
ALTER TABLE public.teacher_payouts ADD COLUMN IF NOT EXISTS reviewed_at timestamptz;
ALTER TABLE public.teacher_payouts ADD COLUMN IF NOT EXISTS review_note text;
ALTER TABLE public.teacher_payouts ADD COLUMN IF NOT EXISTS idempotency_key text;
ALTER TABLE public.teacher_payouts ADD COLUMN IF NOT EXISTS updated_at timestamptz;

CREATE UNIQUE INDEX IF NOT EXISTS teacher_payouts_idempotency_key
  ON public.teacher_payouts (idempotency_key) WHERE idempotency_key IS NOT NULL;
CREATE INDEX IF NOT EXISTS teacher_payouts_status_idx
  ON public.teacher_payouts (status, created_at DESC);

-- 'rejected' holati qo'shiladi (admin rad etganda).
ALTER TABLE public.teacher_payouts DROP CONSTRAINT IF EXISTS teacher_payouts_status_check;
ALTER TABLE public.teacher_payouts ADD CONSTRAINT teacher_payouts_status_check
  CHECK (status IN ('pending', 'processing', 'completed', 'failed', 'rejected'));
ALTER TABLE public.teacher_payouts DROP CONSTRAINT IF EXISTS teacher_payouts_amount_check;
ALTER TABLE public.teacher_payouts ADD CONSTRAINT teacher_payouts_amount_check
  CHECK (amount > 0);

DROP TRIGGER IF EXISTS teacher_payouts_set_updated_at ON public.teacher_payouts;
CREATE TRIGGER teacher_payouts_set_updated_at BEFORE UPDATE ON public.teacher_payouts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Mijozning to'g'ridan-to'g'ri yozishi endi cheklangan: faqat 'pending'
-- (so'rov), va faqat o'zi uchun. Tasdiq/rad — funksiya orqali.
DROP POLICY IF EXISTS "payouts_insert_own" ON public.teacher_payouts;
CREATE POLICY "payouts_insert_own" ON public.teacher_payouts
  FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = teacher_id
    AND status = 'pending'
    AND reviewed_by IS NULL AND reviewed_at IS NULL
  );

DROP POLICY IF EXISTS "payouts_select_own" ON public.teacher_payouts;
CREATE POLICY "payouts_select_own" ON public.teacher_payouts
  FOR SELECT TO authenticated
  USING (auth.uid() = teacher_id OR public.is_admin());

-- Hech kim o'z so'rovini 'completed' qila olmasin: UPDATE policy yo'q,
-- shuning uchun REST PATCH 0 qator qaytaradi.

COMMENT ON TABLE public.wallet_ledger IS
  'Ustoz daromadlarining yagona yozuv daftari. Balance bu yerdan yig''iladi, mijoz tomonidan yozilmaydi.';
