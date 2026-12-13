-- 20261214124000_marketplace_rpc.sql
-- ---------------------------------------------------------------------------
-- USTOZ BOZORI — pul harakatlari.
--
-- Komissiya, dividal va balans faqat shu yerda hisoblanadi: frontend hisob
-- kitobini YUBORMAYDI ham, qabul qilmaydi ham (spec: "never trusted from
-- frontend calculations"). Barcha summatlar integer UZS.
--
-- `wallet_post` — hamyon + dividal yozuvining yagona nuqtasi. U bevosita
-- chaqirib bo'lmaydi: ichki bayroq (`keleshek.internal_wallet`) faqat
-- biznes-funksiya o'z ruxsatini tekshirgandan keyin yoqiladi. Lokal stackda
-- REVOKE ishlamaydi (20261211002000:5-8), shuning uchun bayroq — haqiqiy
-- chegara, GRANT emas.
-- ---------------------------------------------------------------------------

-- ------------------------------------------------------- platforma ulushi
-- Baza sozlanmagan bo'lsa 10% (spec qiymati).
CREATE OR REPLACE FUNCTION public.monetization_commission_bps()
RETURNS integer
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT set_config('keleshek.internal_billing', 'on', true);
  SELECT public.billing_setting_int('monetization.commission_rate_percent', 10) * 100;
$$;

-- ============================================================ ichki dividal
CREATE OR REPLACE FUNCTION public.wallet_post(
  p_teacher_id        uuid,
  p_kind              text,
  p_amount            integer,
  p_available_delta   integer DEFAULT 0,
  p_pending_delta     integer DEFAULT 0,
  p_order_id          uuid DEFAULT NULL,
  p_payout_id         uuid DEFAULT NULL,
  p_lifetime_gross    integer DEFAULT 0,
  p_lifetime_commission integer DEFAULT 0,
  p_lifetime_paid     integer DEFAULT 0,
  p_note              text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  v_wallet public.teacher_wallets%ROWTYPE;
BEGIN
  PERFORM set_config('keleshek.internal_billing', 'on', true);
  IF coalesce(current_setting('keleshek.internal_wallet', true), '') <> 'on' THEN
    RAISE EXCEPTION 'Bu funksiya faqat ichki biznes-amallar ichidan chaqiriladi'
      USING ERRCODE = '42501';
  END IF;

  INSERT INTO public.teacher_wallets (teacher_id) VALUES (p_teacher_id)
  ON CONFLICT (teacher_id) DO NOTHING;

  SELECT * INTO v_wallet FROM public.teacher_wallets WHERE teacher_id = p_teacher_id FOR UPDATE;

  -- "Hech qachon manfiy balans" — funksiya tekshiruvi + jadval CHECK'i.
  IF v_wallet.available_uzs + p_available_delta < 0 THEN
    RAISE EXCEPTION 'Hamyonda yetarli mablag'' yo''q (mavjud: % so''m, talab: % so''m)',
      v_wallet.available_uzs, -p_available_delta USING ERRCODE = '23514';
  END IF;
  IF v_wallet.pending_uzs + p_pending_delta < 0 THEN
    RAISE EXCEPTION 'Kutilayotgan daromadni ortiqcha yechib bo''lmaydi (kutilmoqda: % so''m)',
      v_wallet.pending_uzs USING ERRCODE = '23514';
  END IF;

  UPDATE public.teacher_wallets
     SET available_uzs = available_uzs + p_available_delta,
         pending_uzs = pending_uzs + p_pending_delta,
         lifetime_gross_uzs = lifetime_gross_uzs + p_lifetime_gross,
         lifetime_commission_uzs = lifetime_commission_uzs + p_lifetime_commission,
         lifetime_paid_uzs = lifetime_paid_uzs + p_lifetime_paid
   WHERE teacher_id = p_teacher_id
   RETURNING * INTO v_wallet;

  INSERT INTO public.wallet_ledger
    (teacher_id, order_id, payout_id, kind, amount_uzs, available_delta, pending_delta,
     balance_after_available, balance_after_pending, note)
  VALUES
    (p_teacher_id, p_order_id, p_payout_id, p_kind, p_amount, p_available_delta, p_pending_delta,
     v_wallet.available_uzs, v_wallet.pending_uzs, p_note);

  RETURN jsonb_build_object('available_uzs', v_wallet.available_uzs, 'pending_uzs', v_wallet.pending_uzs);
END;
$$;

-- =================================================================== ariza
-- Ustozlik arizasi: rol BEMIL shart berilmaydi — admin tasdiqlaganidan keyin.
ALTER TABLE public.teacher_profiles
  ADD COLUMN IF NOT EXISTS application_status text NOT NULL DEFAULT 'none'
    CHECK (application_status IN ('none', 'pending', 'approved', 'rejected')),
  ADD COLUMN IF NOT EXISTS applied_at timestamptz,
  ADD COLUMN IF NOT EXISTS reviewed_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS reviewed_at timestamptz,
  ADD COLUMN IF NOT EXISTS review_note text;

CREATE OR REPLACE FUNCTION public.teacher_apply(
  p_headline text, p_specialty text, p_bio text,
  p_experience_years integer DEFAULT NULL, p_hourly_rate integer DEFAULT NULL,
  p_university text DEFAULT NULL, p_position text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  v_uid uuid := public.require_billing_auth();
  v_row public.teacher_profiles%ROWTYPE;
BEGIN
  PERFORM set_config('keleshek.internal_billing', 'on', true);
  IF length(trim(coalesce(p_headline,''))) < 3 THEN
    RAISE EXCEPTION 'Malumoto''ngizni kamida 3 belgi bilan yozing';
  END IF;
  IF p_experience_years IS NOT NULL AND (p_experience_years < 0 OR p_experience_years > 70) THEN
    RAISE EXCEPTION 'Tajriba yoshi 0–70 oralig''ida bo''lsin';
  END IF;
  IF p_hourly_rate IS NOT NULL AND p_hourly_rate < 0 THEN
    RAISE EXCEPTION 'Soat narxi manfiy bo''la olmaydi';
  END IF;

  INSERT INTO public.teacher_profiles
    (user_id, headline, specialty, bio, experience_years, hourly_rate, university, position,
     application_status, applied_at)
  VALUES
    (v_uid, left(trim(p_headline), 120), left(nullif(trim(coalesce(p_specialty,'')),''), 120),
     left(nullif(p_bio,''), 2000), p_experience_years, p_hourly_rate,
     left(nullif(trim(coalesce(p_university,'')),''), 160), left(nullif(trim(coalesce(p_position,'')),''), 120),
     'pending', now())
  ON CONFLICT (user_id) DO UPDATE SET
    headline = EXCLUDED.headline, specialty = EXCLUDED.specialty, bio = EXCLUDED.bio,
    experience_years = EXCLUDED.experience_years, hourly_rate = EXCLUDED.hourly_rate,
    university = EXCLUDED.university, position = EXCLUDED.position,
    application_status = 'pending', applied_at = now(), review_note = NULL
  RETURNING * INTO v_row;

  PERFORM public.log_user_action('teacher_applied', 'profile', v_uid,
    jsonb_build_object('specialty', v_row.specialty, 'experience_years', v_row.experience_years));

  PERFORM public.monetization_notify_admins('announcement', 'Yangi ustoz arizasi',
    format('Yangi dars bera oladigan ustoz ariza qoldirdi: %s', v_row.headline),
    '/admin/dashboard?tab=teachers');

  RETURN jsonb_build_object('ok', true, 'application_status', v_row.application_status,
    'is_verified', v_row.is_verified);
END;
$$;

-- ============================================== bozor mahsuloti: buyurtma
-- marketplace_order_start — narx bazadan olinadi; mijoz faqat mahsulot ID'sini
-- yuboradi. Komissiya snapshot qilinadi.
CREATE OR REPLACE FUNCTION public.marketplace_order_start(
  p_product_id uuid,
  p_provider text DEFAULT 'payme',
  p_idempotency_key text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  v_uid uuid := public.require_billing_auth();
  v_product public.marketplace_products%ROWTYPE;
  v_order public.marketplace_orders%ROWTYPE;
  v_payment public.payments%ROWTYPE;
  v_bps integer := public.monetization_commission_bps();
  v_commission integer;
  v_key text;
BEGIN
  PERFORM set_config('keleshek.internal_billing', 'on', true);
  SELECT * INTO v_product FROM public.marketplace_products WHERE id = p_product_id;
  IF NOT FOUND OR v_product.status <> 'published' OR v_product.moderation_status <> 'approved' THEN
    RAISE EXCEPTION 'Mahsulot sotuvda emas' USING ERRCODE = 'P0002';
  END IF;
  IF v_product.teacher_id = v_uid THEN
    RAISE EXCEPTION 'O''z mahsulotingizni sotib ololmaysiz';
  END IF;
  IF p_provider NOT IN ('payme','click','uzum','test','manual') THEN
    RAISE EXCEPTION 'Noma''lum to''lov provayderi: %', p_provider USING ERRCODE = '22P02';
  END IF;

  v_key := coalesce(nullif(trim(p_idempotency_key), ''),
                    'mp:' || p_product_id || ':' || v_uid || ':'
                    || ((SELECT count(*) FROM public.marketplace_orders
                          WHERE product_id = p_product_id AND buyer_id = v_uid) + 1));
  SELECT * INTO v_order FROM public.marketplace_orders
   WHERE idempotency_key = v_key AND status IN ('pending', 'paid');
  IF FOUND THEN
    RETURN jsonb_build_object('ok', true, 'kind', 'pending', 'reused', true,
      'order_id', v_order.id, 'payment_id', v_order.payment_id,
      'amount_uzs', v_order.gross_amount, 'commission_uzs', v_order.commission_amount,
      'seller_earnings_uzs', v_order.seller_amount, 'status', v_order.status);
  END IF;

  -- Xaridor allaqachon sotib olgan bo'lsa — qayta sotmaymiz.
  IF EXISTS (SELECT 1 FROM public.marketplace_orders
              WHERE product_id = p_product_id AND buyer_id = v_uid AND status IN ('pending','paid')) THEN
    RAISE EXCEPTION 'Bu mahsulot sizda allaqachon bor';
  END IF;

  v_commission := coalesce(round(v_product.price_uzs::numeric * v_bps / 10000.0), 0)::integer;

  INSERT INTO public.payments (user_id, course_id, amount, currency, provider, status, is_test, metadata)
  VALUES (v_uid, v_product.course_id, v_product.price_uzs, 'UZS',
          CASE WHEN p_provider IN ('payme','click','uzum') THEN p_provider ELSE 'test' END,
          'pending', true,
          jsonb_build_object('billing_kind', 'marketplace_order',
            'product_id', v_product.id, 'product_kind', v_product.kind,
            'seller_id', v_product.teacher_id, 'commission_bps', v_bps))
  RETURNING * INTO v_payment;

  INSERT INTO public.marketplace_orders
    (product_id, seller_id, buyer_id, gross_amount, commission_bps, commission_amount,
     seller_amount, status, payment_id, idempotency_key)
  VALUES
    (v_product.id, v_product.teacher_id, v_uid, v_product.price_uzs, v_bps, v_commission,
     v_product.price_uzs - v_commission, 'pending', v_payment.id, v_key)
  RETURNING * INTO v_order;

  RETURN jsonb_build_object('ok', true, 'kind', 'pending', 'reused', false,
    'order_id', v_order.id, 'payment_id', v_payment.id,
    'amount_uzs', v_order.gross_amount, 'commission_uzs', v_order.commission_amount,
    'seller_earnings_uzs', v_order.seller_amount, 'commission_bps', v_order.commission_bps,
    'product_title', v_product.title);
END;
$$;

-- ==================================== to'lov tasdigi → buyurtma + kutilayotgan daromad
-- Chaqiruvchi: payment-webhook Edge Function yoki admin manual tasdigi.
CREATE OR REPLACE FUNCTION public.marketplace_order_confirm(p_payment_id uuid)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  v_role text := public.claim_role();
  v_pay public.payments%ROWTYPE;
  v_order public.marketplace_orders%ROWTYPE;
  v_product public.marketplace_products%ROWTYPE;
  v_wallet jsonb;
BEGIN
  PERFORM set_config('keleshek.internal_billing', 'on', true);
  IF v_role <> 'service_role' AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Buyurtmani faqat to''lov tasdigi yoki administrator tasdiqlaydi'
      USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_pay FROM public.payments WHERE id = p_payment_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'To''lov topilmadi' USING ERRCODE = 'P0002';
  END IF;
  IF v_pay.status <> 'captured' THEN
    RAISE EXCEPTION 'To''lov tasdiqlanmagan (holat: %)', v_pay.status USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_order FROM public.marketplace_orders WHERE payment_id = v_pay.id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Bu to''lovga bog''langan buyurtma yo''q' USING ERRCODE = 'P0002';
  END IF;
  IF v_order.status = 'paid' THEN
    RETURN jsonb_build_object('ok', true, 'reused', true, 'order_id', v_order.id,
      'status', v_order.status, 'seller_earnings_uzs', v_order.seller_amount);
  END IF;
  IF v_order.status <> 'pending' THEN
    RAISE EXCEPTION 'Buyurtma holati % — tasdiqlab bo''lmaydi', v_order.status;
  END IF;

  SELECT * INTO v_product FROM public.marketplace_products WHERE id = v_order.product_id FOR UPDATE;

  UPDATE public.marketplace_orders
     SET status = 'paid', paid_at = now(), updated_at = now()
   WHERE id = v_order.id
   RETURNING * INTO v_order;

  UPDATE public.marketplace_products
     SET sales_count = sales_count + 1
   WHERE id = v_product.id;

  PERFORM set_config('keleshek.internal_wallet', 'on', true);
  v_wallet := public.wallet_post(
    p_teacher_id := v_order.seller_id,
    p_kind := 'sale_pending',
    p_amount := v_order.seller_amount,
    p_pending_delta := v_order.seller_amount,
    p_order_id := v_order.id,
    p_lifetime_gross := v_order.gross_amount,
    p_lifetime_commission := v_order.commission_amount,
    p_note := format('%s sotildi (komissiya %s%%)', v_product.title,
                     round(v_order.commission_bps / 100.0))
  );

  -- Video kurs mahsuloti bo'lsa — haqiqiy kirish: enrollment.
  IF v_product.course_id IS NOT NULL THEN
    INSERT INTO public.course_enrollments
      (user_id, course_id, amount_paid, payment_status, progress, completed, created_at)
    VALUES (v_order.buyer_id, v_product.course_id, v_order.gross_amount, 'completed', 0, false, now())
    ON CONFLICT (user_id, course_id) DO UPDATE SET
      payment_status = 'completed',
      amount_paid = GREATEST(course_enrollments.amount_paid, EXCLUDED.amount_paid);
  END IF;

  PERFORM public.monetization_notify(ARRAY[v_order.seller_id], 'course_sold',
    'Mahsulotingiz sotildi',
    format('“%s” — %s so''m sotildi. Sizning ulushingiz %s so''m (komissiya %s%%), to''lov %s kundan keyin mavjud bo''ladi.',
           v_product.title, v_order.gross_amount, v_order.seller_amount,
           round(v_order.commission_bps / 100.0),
           public.billing_setting_int('monetization.refund_window_days', 7)),
    '/teacher/dashboard?tab=earnings');
  PERFORM public.monetization_notify(ARRAY[v_order.buyer_id], 'payment_succeeded',
    'To''lov qabul qilindi',
    format('“%s” sotib olindi. Summa: %s so''m.', v_product.title, v_order.gross_amount),
    '/mening-kurslarim');

  PERFORM public.log_admin_action('marketplace_order_confirmed', 'marketplace_order', v_order.id,
    jsonb_build_object('gross', v_order.gross_amount, 'commission', v_order.commission_amount,
                       'seller_amount', v_order.seller_amount, 'payment_id', v_pay.id));

  RETURN jsonb_build_object('ok', true, 'reused', false, 'order_id', v_order.id,
    'status', v_order.status, 'gross_amount', v_order.gross_amount,
    'commission_uzs', v_order.commission_amount, 'seller_earnings_uzs', v_order.seller_amount,
    'wallet', v_wallet);
END;
$$;

-- ============================ qaytarish oynasidan keyin daromadni "mavjud"ga o'tkazish
CREATE OR REPLACE FUNCTION public.marketplace_release_earnings(p_order_id uuid)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  v_role text := public.claim_role();
  v_order public.marketplace_orders%ROWTYPE;
  v_window integer := public.billing_setting_int('monetization.refund_window_days', 7);
  v_wallet jsonb;
BEGIN
  PERFORM set_config('keleshek.internal_billing', 'on', true);
  IF v_role <> 'service_role' AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Daromadni faqat server tasdigi yoki administrator o''tkazadi' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_order FROM public.marketplace_orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Buyurtma topilmadi' USING ERRCODE = 'P0002';
  END IF;
  IF v_order.status <> 'paid' THEN
    RETURN jsonb_build_object('ok', false, 'kind', 'not_paid', 'status', v_order.status);
  END IF;
  IF v_order.earnings_released THEN
    RETURN jsonb_build_object('ok', true, 'reused', true, 'order_id', v_order.id);
  END IF;
  IF coalesce(v_order.paid_at, now()) + make_interval(days => v_window) > now() THEN
    RETURN jsonb_build_object('ok', false, 'kind', 'in_refund_window',
      'available_at', v_order.paid_at + make_interval(days => v_window));
  END IF;

  UPDATE public.marketplace_orders
     SET earnings_released = true, released_at = now(), updated_at = now()
   WHERE id = v_order.id
   RETURNING * INTO v_order;

  PERFORM set_config('keleshek.internal_wallet', 'on', true);
  v_wallet := public.wallet_post(
    p_teacher_id := v_order.seller_id,
    p_kind := 'sale_available',
    p_amount := v_order.seller_amount,
    p_available_delta := v_order.seller_amount,
    p_pending_delta := -v_order.seller_amount,
    p_order_id := v_order.id,
    p_note := 'Qaytarish oynasi tugadi — daromad yechishga tayyor'
  );

  PERFORM public.monetization_notify(ARRAY[v_order.seller_id], 'earnings_updated',
    'Daromad yechishga tayyor',
    format('%s so''m “mavjud” balansasiga o''tdi.', v_order.seller_amount),
    '/teacher/dashboard?tab=earnings');

  RETURN jsonb_build_object('ok', true, 'order_id', v_order.id, 'released_uzs', v_order.seller_amount,
    'wallet', v_wallet);
END;
$$;

CREATE OR REPLACE FUNCTION public.marketplace_release_due()
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  v_role text := public.claim_role();
  r record;
  v_result jsonb;
  v_released integer := 0;
  v_skipped integer := 0;
BEGIN
  PERFORM set_config('keleshek.internal_billing', 'on', true);
  IF v_role <> 'service_role' AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Faqat server yoki administrator ishga tushiradi' USING ERRCODE = '42501';
  END IF;

  FOR r IN
    SELECT id FROM public.marketplace_orders
     WHERE status = 'paid' AND earnings_released = false
       AND paid_at + make_interval(days => public.billing_setting_int('monetization.refund_window_days', 7)) <= now()
     ORDER BY paid_at
     LIMIT 200
  LOOP
    v_result := public.marketplace_release_earnings(r.id);
    IF coalesce((v_result ->> 'ok')::boolean, false) THEN
      v_released := v_released + 1;
    ELSE
      v_skipped := v_skipped + 1;
    END IF;
  END LOOP;

  RETURN jsonb_build_object('ok', true, 'released', v_released, 'skipped', v_skipped, 'ran_at', now());
END;
$$;

-- ================================================================ yechish so'rovi
CREATE OR REPLACE FUNCTION public.payout_request(
  p_amount_uzs integer,
  p_account_holder text,
  p_account_number text,
  p_method text DEFAULT 'click',
  p_idempotency_key text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  v_uid uuid := public.require_billing_auth();
  v_wallet public.teacher_wallets%ROWTYPE;
  v_payout public.teacher_payouts%ROWTYPE;
  v_key text;
  v_min integer := 10000;
BEGIN
  PERFORM set_config('keleshek.internal_billing', 'on', true);
  IF p_amount_uzs IS NULL OR p_amount_uzs < v_min THEN
    RAISE EXCEPTION 'Minimal yechish summasi % so''m', v_min USING ERRCODE = '22023';
  END IF;
  IF p_amount_uzs > 1000000000 THEN
    RAISE EXCEPTION 'Summa juda katta';
  END IF;
  IF length(trim(coalesce(p_account_number,''))) < 4 THEN
    RAISE EXCEPTION 'Hisob raqamini to''liq kiriting';
  END IF;
  IF p_method NOT IN ('click','payme','uzum','humo','unigon','transfer') THEN
    RAISE EXCEPTION 'Noma''lum yechish usuli: %', p_method USING ERRCODE = '22P02';
  END IF;

  -- Ikki marta bosishdan himoya: shu summadagi ochiq so'rov birlashtiriladi.
  SELECT * INTO v_payout FROM public.teacher_payouts
   WHERE teacher_id = v_uid AND status IN ('pending','processing')
     AND amount = p_amount_uzs::numeric
     AND created_at > now() - interval '5 minutes'
   ORDER BY created_at DESC LIMIT 1;
  IF FOUND THEN
    RETURN jsonb_build_object('ok', true, 'reused', true, 'payout_id', v_payout.id,
      'amount_uzs', trunc(v_payout.amount)::integer, 'status', v_payout.status);
  END IF;

  v_key := coalesce(nullif(trim(p_idempotency_key), ''),
                    'po:' || v_uid || ':' || floor(extract(epoch FROM now()))::bigint);

  SELECT * INTO v_wallet FROM public.teacher_wallets WHERE teacher_id = v_uid FOR UPDATE;
  IF v_wallet.teacher_id IS NULL OR v_wallet.available_uzs < p_amount_uzs THEN
    RAISE EXCEPTION 'Mavjud balans yetarli emas (mavjud: % so''m)',
      coalesce(v_wallet.available_uzs, 0) USING ERRCODE = '23514';
  END IF;

  INSERT INTO public.teacher_payouts
    (teacher_id, amount, status, payment_method, account_holder, account_number, idempotency_key, created_at)
  VALUES
    (v_uid, p_amount_uzs::numeric, 'pending', p_method,
     left(nullif(trim(p_account_holder),''), 120), left(trim(p_account_number), 40), v_key, now())
  RETURNING * INTO v_payout;

  PERFORM set_config('keleshek.internal_wallet', 'on', true);
  PERFORM public.wallet_post(
    p_teacher_id := v_uid,
    p_kind := 'payout_hold',
    p_amount := -p_amount_uzs,
    p_available_delta := -p_amount_uzs,
    p_payout_id := v_payout.id,
    p_note := 'Yechish so''rovi navbatda — mablag'' bloklandi'
  );

  PERFORM public.monetization_notify(ARRAY[v_uid], 'payout_requested',
    'Yechish so''rovi qabul qilindi',
    format('%s so''m uchun so''rov yuborildi. Administrator tekshirgach ma''lumot beriladi.', p_amount_uzs),
    '/teacher/dashboard?tab=earnings');
  PERFORM public.monetization_notify_admins('payout_requested', 'Yangi yechish so''rovi',
    format('Ustoz %s so''m yechishni so''radi (ID %s).', p_amount_uzs, left(v_payout.id::text, 8)),
    '/admin/dashboard?tab=marketplace');
  PERFORM public.log_user_action('payout_requested', 'teacher_payout', v_payout.id,
    jsonb_build_object('amount_uzs', p_amount_uzs, 'method', p_method));

  RETURN jsonb_build_object('ok', true, 'reused', false, 'payout_id', v_payout.id,
    'amount_uzs', p_amount_uzs, 'status', v_payout.status);
END;
$$;

-- ======================================================= admin: tasdiq / rad
-- payout_decide: approve=false → bloklangan mablag' hamyonga qaytadi.
-- Haqiqiy o'tkazma bajarilgach payout_mark_paid chaqiriladi.
CREATE OR REPLACE FUNCTION public.payout_decide(p_payout_id uuid, p_approve boolean, p_note text DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  v_uid uuid := public.require_billing_auth();
  v_payout public.teacher_payouts%ROWTYPE;
  v_amount integer;
BEGIN
  PERFORM set_config('keleshek.internal_billing', 'on', true);
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Yechish so''rovini faqat administrator qaror qiladi' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_payout FROM public.teacher_payouts WHERE id = p_payout_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'So''rov topilmadi' USING ERRCODE = 'P0002';
  END IF;
  IF v_payout.status NOT IN ('pending', 'processing') THEN
    RAISE EXCEPTION 'Bu so''rov allaqachon % holatida', v_payout.status;
  END IF;

  v_amount := trunc(v_payout.amount)::integer;

  IF p_approve THEN
    UPDATE public.teacher_payouts
       SET status = 'processing', reviewed_by = auth.uid(), reviewed_at = now(),
           review_note = left(nullif(p_note,''), 500), updated_at = now()
     WHERE id = v_payout.id
     RETURNING * INTO v_payout;
    PERFORM public.monetization_notify(ARRAY[v_payout.teacher_id], 'payout_approved',
      'Yechish so''rovi tasdiqlandi',
      format('%s so''m o''tkazishga tayyorlanmoqda. Mablag'' hisobingizga tushgach yana xabar beramiz.', v_amount),
      '/teacher/dashboard?tab=earnings');
    PERFORM public.log_admin_action('payout_approved', 'teacher_payout', v_payout.id,
      jsonb_build_object('amount_uzs', v_amount, 'note', p_note, 'by', v_uid));
  ELSE
    UPDATE public.teacher_payouts
       SET status = 'rejected', reviewed_by = auth.uid(), reviewed_at = now(),
           review_note = left(nullif(p_note,''), 500), processed_at = now(), updated_at = now()
     WHERE id = v_payout.id
     RETURNING * INTO v_payout;

    PERFORM set_config('keleshek.internal_wallet', 'on', true);
    PERFORM public.wallet_post(
      p_teacher_id := v_payout.teacher_id,
      p_kind := 'payout_reversed',
      p_amount := v_amount,
      p_available_delta := v_amount,
      p_payout_id := v_payout.id,
      p_note := coalesce(nullif(p_note,''), 'Administrator rad etdi — mablag'' hamyonga qaytdi')
    );

    PERFORM public.monetization_notify(ARRAY[v_payout.teacher_id], 'payout_rejected',
      'Yechish so''rovi rad etildi',
      format('%s so''m hamyoningizga qaytarildi. Sabab: %s', v_amount,
             coalesce(nullif(p_note,''), 'ko''rsatilmagan')),
      '/teacher/dashboard?tab=earnings');
    PERFORM public.log_admin_action('payout_rejected', 'teacher_payout', v_payout.id,
      jsonb_build_object('amount_uzs', v_amount, 'note', p_note, 'by', v_uid));
  END IF;

  RETURN jsonb_build_object('ok', true, 'payout_id', v_payout.id, 'status', v_payout.status,
    'amount_uzs', v_amount);
END;
$$;

CREATE OR REPLACE FUNCTION public.payout_mark_paid(p_payout_id uuid, p_transaction_id text DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  v_uid uuid := public.require_billing_auth();
  v_payout public.teacher_payouts%ROWTYPE;
  v_amount integer;
BEGIN
  PERFORM set_config('keleshek.internal_billing', 'on', true);
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Faqat administrator o''tkazmani yakunlangan deb belgilaydi' USING ERRCODE = '42501';
  END IF;
  SELECT * INTO v_payout FROM public.teacher_payouts WHERE id = p_payout_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'So''rov topilmadi' USING ERRCODE = 'P0002';
  END IF;
  IF v_payout.status = 'completed' THEN
    RETURN jsonb_build_object('ok', true, 'reused', true, 'payout_id', v_payout.id);
  END IF;
  IF v_payout.status <> 'processing' THEN
    RAISE EXCEPTION 'Faqat tasdiqlangan (processing) so''rovni yakunlash mumkin, holat: %', v_payout.status;
  END IF;

  v_amount := trunc(v_payout.amount)::integer;
  UPDATE public.teacher_payouts
     SET status = 'completed', processed_at = now(),
         transaction_id = coalesce(nullif(p_transaction_id,''), transaction_id), updated_at = now()
   WHERE id = v_payout.id
   RETURNING * INTO v_payout;

  PERFORM set_config('keleshek.internal_wallet', 'on', true);
  PERFORM public.wallet_post(
    p_teacher_id := v_payout.teacher_id,
    p_kind := 'payout_paid',
    p_amount := v_amount,
    p_payout_id := v_payout.id,
    p_lifetime_paid := v_amount,
    p_note := 'O''tkazma bajarildi'
  );

  PERFORM public.monetization_notify(ARRAY[v_payout.teacher_id], 'payment_succeeded',
    'Daromadingiz o''tkazildi',
    format('%s so''m hisobingizga yuborildi (transaksiya: %s).', v_amount,
           coalesce(nullif(p_transaction_id,''), '—')),
    '/teacher/dashboard?tab=earnings');
  PERFORM public.log_admin_action('payout_marked_paid', 'teacher_payout', v_payout.id,
    jsonb_build_object('amount_uzs', v_amount, 'by', v_uid));

  RETURN jsonb_build_object('ok', true, 'payout_id', v_payout.id, 'status', v_payout.status,
    'amount_uzs', v_amount);
END;
$$;

-- ================================================================= qaytarish
-- refund_issue: xaridorga pul qaytariladi, ustoz ulushi undiriladi.
CREATE OR REPLACE FUNCTION public.refund_issue(
  p_order_id uuid,
  p_amount_uzs integer DEFAULT NULL,
  p_reason text DEFAULT 'Kelishilgan bekor qilish'
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  v_uid uuid := public.require_billing_auth();
  v_order public.marketplace_orders%ROWTYPE;
  v_amount integer;
  v_seller_refund integer;
  v_from_pending integer;
  v_from_available integer;
  v_wallet public.teacher_wallets%ROWTYPE;
  v_new_status text;
BEGIN
  PERFORM set_config('keleshek.internal_billing', 'on', true);
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Qaytarishni faqat administrator amalga oshiradi' USING ERRCODE = '42501';
  END IF;
  IF length(trim(coalesce(p_reason,''))) < 3 THEN
    RAISE EXCEPTION 'Sababni yozing';
  END IF;

  SELECT * INTO v_order FROM public.marketplace_orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Buyurtma topilmadi' USING ERRCODE = 'P0002';
  END IF;
  IF v_order.status NOT IN ('paid','refunded') THEN
    RAISE EXCEPTION 'Faqat to''langan buyurtma qaytariladi (holat: %)', v_order.status;
  END IF;

  v_amount := coalesce(p_amount_uzs, v_order.gross_amount - v_order.refunded_amount);
  IF v_amount <= 0 THEN
    RAISE EXCEPTION 'Qaytarish summasi 0 dan katta bo''lsin';
  END IF;
  IF v_order.refunded_amount + v_amount > v_order.gross_amount THEN
    RAISE EXCEPTION 'Qaytarish summasi sotuv narxidan oshdi (qolgan: % so''m)',
      v_order.gross_amount - v_order.refunded_amount;
  END IF;

  v_seller_refund := coalesce(round(v_order.seller_amount::numeric * v_amount
                                    / v_order.gross_amount::numeric), 0)::integer;

  SELECT * INTO v_wallet FROM public.teacher_wallets WHERE teacher_id = v_order.seller_id FOR UPDATE;
  v_from_pending := least(v_seller_refund, coalesce(v_wallet.pending_uzs, 0));
  v_from_available := v_seller_refund - v_from_pending;
  IF v_from_available > coalesce(v_wallet.available_uzs, 0) THEN
    RAISE EXCEPTION 'Ustoz daromadining qaytarish uchun yetarli qismi yechib bo''lingan (undirilishi kerak: % so''m). Avval yechish so''rovini to''xtating.',
      v_seller_refund USING ERRCODE = '23514';
  END IF;

  v_new_status := CASE WHEN v_order.refunded_amount + v_amount >= v_order.gross_amount
                       THEN 'refunded' ELSE v_order.status END;

  UPDATE public.marketplace_orders
     SET refunded_amount = refunded_amount + v_amount,
         status = v_new_status,
         refunded_at = CASE WHEN v_new_status = 'refunded' THEN now() ELSE refunded_at END,
         updated_at = now()
   WHERE id = v_order.id
   RETURNING * INTO v_order;

  INSERT INTO public.refund_records (order_id, payment_id, amount_uzs, reason, status, issued_by)
  VALUES (v_order.id, v_order.payment_id, v_amount, left(p_reason, 500), 'issued', v_uid);

  IF v_order.payment_id IS NOT NULL THEN
    UPDATE public.payments
       SET status = CASE WHEN v_new_status = 'refunded' THEN 'refunded' ELSE status END,
           metadata = metadata || jsonb_build_object('refunded_amount_uzs', v_order.refunded_amount)
     WHERE id = v_order.payment_id;
  END IF;

  PERFORM set_config('keleshek.internal_wallet', 'on', true);
  IF v_from_pending > 0 THEN
    PERFORM public.wallet_post(
      p_teacher_id := v_order.seller_id, p_kind := 'refund_reversal',
      p_amount := -v_seller_refund, p_pending_delta := -v_from_pending,
      p_order_id := v_order.id,
      p_note := format('Qaytarish (%s so''m): %s', v_amount, p_reason));
  END IF;
  IF v_from_available > 0 THEN
    PERFORM public.wallet_post(
      p_teacher_id := v_order.seller_id, p_kind := 'refund_reversal',
      p_amount := -v_from_available, p_available_delta := -v_from_available,
      p_order_id := v_order.id,
      p_note := format('Qaytarish (%s so''m) mavjud balandan undirildi: %s', v_amount, p_reason));
  END IF;

  PERFORM public.monetization_notify(ARRAY[v_order.buyer_id], 'payment_refunded',
    'Pul qaytarildi',
    format('“%s” uchun %s so''m qaytarildi. Sabab: %s',
           (SELECT title FROM public.marketplace_products WHERE id = v_order.product_id),
           v_amount, p_reason),
    '/mening-kurslarim');
  PERFORM public.monetization_notify(ARRAY[v_order.seller_id], 'payment_refunded',
    'Sotuv bekor qilindi',
    format('%s so''mlik sotuv qaytarildi. Sizning ulushingizdan %s so''m undirildi.',
           v_amount, v_seller_refund),
    '/teacher/dashboard?tab=earnings');
  PERFORM public.log_admin_action('refund_issued', 'marketplace_order', v_order.id,
    jsonb_build_object('amount_uzs', v_amount, 'seller_clawback_uzs', v_seller_refund,
                       'reason', p_reason, 'by', v_uid));

  RETURN jsonb_build_object('ok', true, 'order_id', v_order.id, 'refunded_uzs', v_amount,
    'total_refunded_uzs', v_order.refunded_amount, 'order_status', v_order.status,
    'seller_clawback_uzs', v_seller_refund);
END;
$$;

-- ============================================== ustoz daromadlari (server hisobi)
-- TeacherDashboard avval summani brauzerda hisoblardi — endi yagona manba.
CREATE OR REPLACE FUNCTION public.teacher_earnings_state()
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  v_uid uuid := public.require_billing_auth();
  v_wallet public.teacher_wallets%ROWTYPE;
  v_orders jsonb;
  v_ledger jsonb;
  v_summary jsonb;
BEGIN
  PERFORM set_config('keleshek.internal_billing', 'on', true);
  SELECT * INTO v_wallet FROM public.teacher_wallets WHERE teacher_id = v_uid;

  SELECT jsonb_build_object(
    'gross_paid_uzs', coalesce(sum(gross_amount) FILTER (WHERE status = 'paid' OR status = 'refunded'), 0)::integer,
    'commission_uzs', coalesce(sum(commission_amount) FILTER (WHERE status IN ('paid','refunded')), 0)::integer,
    'net_uzs', coalesce(sum(seller_amount) FILTER (WHERE status IN ('paid','refunded')), 0)::integer,
    'pending_release_uzs', coalesce(sum(seller_amount) FILTER (WHERE status = 'paid' AND earnings_released = false), 0)::integer,
    'refunded_uzs', coalesce(sum(refunded_amount), 0)::integer,
    'orders_count', count(*) FILTER (WHERE status IN ('paid','refunded'))::integer,
    'commission_bps_last', coalesce((SELECT commission_bps FROM public.marketplace_orders
                                      WHERE seller_id = v_uid AND status IN ('paid','refunded')
                                      ORDER BY created_at DESC LIMIT 1), public.monetization_commission_bps())
  ) INTO v_summary
  FROM public.marketplace_orders WHERE seller_id = v_uid;

  SELECT coalesce(jsonb_agg(row_to_json(o)::jsonb ORDER BY o.created_at DESC), '[]'::jsonb) INTO v_orders
  FROM (
    SELECT o.id, o.status, o.gross_amount, o.commission_amount, o.seller_amount,
           o.commission_bps, o.created_at, o.paid_at, o.earnings_released,
           o.refunded_amount, p.title AS product_title, p.kind AS product_kind
      FROM public.marketplace_orders o
      JOIN public.marketplace_products p ON p.id = o.product_id
     WHERE o.seller_id = v_uid
     ORDER BY o.created_at DESC LIMIT 40
  ) o;

  SELECT coalesce(jsonb_agg(jsonb_build_object(
      'id', l.id, 'kind', l.kind, 'amount_uzs', l.amount_uzs,
      'available_delta', l.available_delta, 'pending_delta', l.pending_delta,
      'balance_after_available', l.balance_after_available,
      'balance_after_pending', l.balance_after_pending, 'note', l.note, 'created_at', l.created_at
    ) ORDER BY l.id DESC), '[]'::jsonb) INTO v_ledger
  FROM (SELECT * FROM public.wallet_ledger WHERE teacher_id = v_uid ORDER BY id DESC LIMIT 40) l;

  RETURN jsonb_build_object(
    'ok', true,
    'wallet', jsonb_build_object(
      'available_uzs', coalesce(v_wallet.available_uzs, 0),
      'pending_uzs', coalesce(v_wallet.pending_uzs, 0),
      'lifetime_gross_uzs', coalesce(v_wallet.lifetime_gross_uzs, 0),
      'lifetime_commission_uzs', coalesce(v_wallet.lifetime_commission_uzs, 0),
      'lifetime_paid_uzs', coalesce(v_wallet.lifetime_paid_uzs, 0)),
    'summary', v_summary, 'orders', v_orders, 'ledger', v_ledger,
    'commission_bps', public.monetization_commission_bps(),
    'refund_window_days', public.billing_setting_int('monetization.refund_window_days', 7)
  );
END;
$$;

-- ========================================================= mahsulot moderatsiyasi
CREATE OR REPLACE FUNCTION public.marketplace_product_review(
  p_product_id uuid, p_decision text, p_note text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  v_uid uuid := public.require_billing_auth();
  v_product public.marketplace_products%ROWTYPE;
  v_next text;
BEGIN
  PERFORM set_config('keleshek.internal_billing', 'on', true);
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Mahsulotni faqat administrator tasdiqlaydi' USING ERRCODE = '42501';
  END IF;
  IF p_decision NOT IN ('approve','reject') THEN
    RAISE EXCEPTION 'Noma''lum qaror: %', p_decision USING ERRCODE = '22P02';
  END IF;
  v_next := CASE WHEN p_decision = 'approve' THEN 'approved' ELSE 'rejected' END;

  SELECT * INTO v_product FROM public.marketplace_products WHERE id = p_product_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Mahsulot topilmadi' USING ERRCODE = 'P0002';
  END IF;

  UPDATE public.marketplace_products
     SET moderation_status = v_next, moderated_by = v_uid, moderated_at = now(),
         moderation_note = left(nullif(p_note,''), 500),
         status = CASE WHEN v_next = 'rejected' THEN 'draft' ELSE status END,
         updated_at = now()
   WHERE id = v_product.id
   RETURNING * INTO v_product;

  PERFORM public.monetization_notify(ARRAY[v_product.teacher_id], 'system',
    CASE WHEN v_next = 'approved' THEN 'Mahsulotingiz tasdiqlandi' ELSE 'Mahsulotingiz qaytarildi' END,
    format('“%s” — %s. %s', v_product.title,
           CASE WHEN v_next = 'approved' THEN 'bozorda ko''rinadi' ELSE 'tuzatib qayta yuboring' END,
           coalesce(nullif(p_note,''), '')),
    '/teacher/dashboard?tab=marketplace');
  PERFORM public.log_admin_action('marketplace_product_reviewed', 'marketplace_product', v_product.id,
    jsonb_build_object('decision', p_decision, 'note', p_note, 'by', v_uid));

  RETURN jsonb_build_object('ok', true, 'product_id', v_product.id,
    'moderation_status', v_product.moderation_status, 'status', v_product.status);
END;
$$;

COMMENT ON FUNCTION public.wallet_post(uuid, text, integer, integer, integer, uuid, uuid, integer, integer, integer, text) IS
  'Ichki: hamyon + dividal. Faqat keleshek.internal_wallet=on bilan ishlaydi.';
