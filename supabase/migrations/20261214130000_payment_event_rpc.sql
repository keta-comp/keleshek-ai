-- 20261214130000_payment_event_rpc.sql
-- ---------------------------------------------------------------------------
-- Provayder tasdig'ini YAGONA kirish nuqtasi orqali qabul qiluvchi funksiya.
--
-- Nega alohida funksiya?
--   * Edge Function (payment-webhook) HTTP so'rovni o'qiydi, lekin pul
--     hisobini o'zi yuritmaydi — u faqat shu RPC'ni chaqiradi. Shuning uchun
--     webhook'ning o'zi bosib o'linsa ham balans, obuna yoki ulush
--     o'zgarmaydi: barcha yozuv qoidalari bazada.
--   * `payments`ga to'g'ridan-to'g'ri UPDATE qilish mijozdan himoyalangan
--     (payments_update_admin), service_role esa sxema darajasida ochiq. Bu
--     funksiya qo'shimcha ravishda JUDANING rolini tekshiradi
--     (claim_role = service_role yoki admin) — ya'ni lokal stackdagi
--     "grant hammaga" holatida ham oddiy foydalanuvcha chaqira olmaydi.
--
-- Qoidalar:
--   1. Summa mos kelmasa — tasdiq YO'Q (faqa mismatch belgilanadi va admin
--      xabardor qilinadi). Provayder boshacha summa aytsa, bizning narx
--      asosiy hisoblanadi.
--   2. `captured` uchun provayder tranzaksiya raqami shart — hisob-faktura
--      identifikatorsiz "to'lov o'tdi" deb yozilmaydi (payments_check1).
--   3. Takrorlanuvchi xabar zararsiz: bir xil provider_payment_id qayta kelse,
--      ikkinchi marta hech narsa o'zgarmaydi, `reused: true` qaytadi.
--   4. Qaytarish (refund) holatini webhook O'ZI amalga oshirmaydi: u faqat
--      belgilaydi va adminni chaqiradi. kalkbsek `refund_issue` orqali, admin
--      qarori bilan bo'ladi — kiruvchi HTTP so'rov balansni kamaytira olmaydi.
--   5. `is_test` — muhit haqiqiy pul harakatini tasdiqlaganini operator
--      e'lon qiladi (PAYMENTS_LIVE). Kalit sozlanmasa qator test belgisi bilan
--      qoladi. Bu ham "soxta muvaffaqiyat yo'q" talabining bir qismi.
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.billing_record_payment_event(
  p_payment_id          uuid,
  p_status              text,
  p_provider_payment_id text DEFAULT NULL,
  p_amount_uzs          integer DEFAULT NULL,
  p_provider            text DEFAULT NULL,
  p_event               text DEFAULT 'notify',
  p_is_live             boolean DEFAULT false,
  p_meta                jsonb DEFAULT '{}'::jsonb
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_role text := public.claim_role();
  v_pay  public.payments%ROWTYPE;
  v_kind text;
  v_next text;
  v_ref  text;
  v_dup  uuid;
  v_step jsonb;
  v_act  jsonb := '{}'::jsonb;
BEGIN
  PERFORM set_config('keleshek.internal_billing', 'on', true);
  IF v_role <> 'service_role' AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'To''lov holatini faqat provayder tasdigi (service_role) yoki administrator yozadi'
      USING ERRCODE = '42501';
  END IF;
  IF p_status NOT IN ('pending','authorized','captured','failed','refunded','cancelled') THEN
    RAISE EXCEPTION 'Noma''lum to''lov holati: %', p_status USING ERRCODE = '22P02';
  END IF;

  SELECT * INTO v_pay FROM public.payments WHERE id = p_payment_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'To''lov yozuvi topilmadi' USING ERRCODE = 'P0002';
  END IF;

  -- Boshqa provayderga tegishli to''lovga xabar bilan tegish olmaymiz
  -- (test/manual qatorlar istisno — ular lokal oqim uchun).
  IF p_provider IS NOT NULL AND v_pay.provider NOT IN ('test','manual')
     AND v_pay.provider <> p_provider THEN
    RAISE EXCEPTION 'Bu to''lov % provayderiga tegishli, xabar esa %', v_pay.provider, p_provider
      USING ERRCODE = '42501';
  END IF;

  v_kind := coalesce(v_pay.metadata ->> 'billing_kind', '');
  v_ref  := nullif(trim(coalesce(p_provider_payment_id, '')), '');
  v_next := p_status;

  -- (1) Summa tekshiruvi.
  IF p_amount_uzs IS NOT NULL AND p_amount_uzs <> v_pay.amount THEN
    UPDATE public.payments
       SET metadata = metadata || jsonb_build_object(
             'provider_amount_mismatch', jsonb_build_object(
               'provider_uzs', p_amount_uzs, 'expected_uzs', v_pay.amount,
               'event', left(coalesce(p_event, 'notify'), 40), 'at', now()),
             'last_event', left(coalesce(p_event, 'notify'), 40)),
           updated_at = now()
     WHERE id = v_pay.id;
    PERFORM public.monetization_notify_admins('payment_failed',
      'To''lov summasi mos kelmadi',
      format('%s so''m kutilgan, provayder %s so''m deb xabar berdi (to''lov %s). Tasdiq yozilmadi.',
             v_pay.amount, p_amount_uzs, left(v_pay.id::text, 8)));
    RETURN jsonb_build_object('ok', false, 'kind', 'amount_mismatch',
      'payment_id', v_pay.id, 'expected_uzs', v_pay.amount, 'provider_uzs', p_amount_uzs);
  END IF;

  -- (3) Takroriy tranzaksiya raqami: boshqa qatorda allaqachon qayd etilgan.
  IF v_ref IS NOT NULL AND v_next = 'captured' THEN
    SELECT id INTO v_dup FROM public.payments
     WHERE provider_payment_id = v_ref
       AND provider = coalesce(p_provider, provider)
       AND id <> v_pay.id;
    IF FOUND THEN
      RETURN jsonb_build_object('ok', false, 'kind', 'duplicate_reference',
        'payment_id', v_pay.id, 'other_payment_id', v_dup);
    END IF;
  END IF;

  -- (4) Tasdiqlangan to''lov uchun provayder identifikatori shart.
  IF v_next = 'captured' AND coalesce(v_ref, v_pay.provider_payment_id) IS NULL
     AND v_pay.provider <> 'manual' THEN
    RAISE EXCEPTION 'Provayder tranzaksiya raqami kelmadi — to''lov tasdiqlanmagan holicha qoldi';
  END IF;

  -- Holat o''tishlari: tasdiqlangan to''lovni ortga "pending" qilmaymiz.
  IF v_pay.status = 'captured' AND v_next IN ('pending','authorized') THEN
    RETURN jsonb_build_object('ok', true, 'kind', 'ignored', 'payment_id', v_pay.id,
      'status', v_pay.status, 'reason', 'tasdiqlangan to''lov ortga qaytarilmaydi');
  END IF;
  -- Qaytarilgan to''lov provayder xabari: balansni webhook kamaytirmaydi.
  IF v_next = 'refunded' THEN
    UPDATE public.payments
       SET metadata = metadata || jsonb_build_object(
             'provider_refund', jsonb_build_object('ref', v_ref, 'event', left(coalesce(p_event,'notify'),40), 'at', now()),
             'last_event', left(coalesce(p_event,'notify'), 40)),
           updated_at = now()
     WHERE id = v_pay.id;
    IF v_pay.status <> 'refunded' THEN
      PERFORM public.monetization_notify_admins('payment_refunded',
        'Provayder qaytarishni xabar qildi',
        format('%s so''mlik to''lov (%s) provayder tomonidan qaytarilgan. Kalkbsek uchun «Qaytarishlar» bo''limidan refund_issue''ni tasdiqlang.',
               v_pay.amount, left(v_pay.id::text, 8)));
    END IF;
    RETURN jsonb_build_object('ok', true, 'kind', 'refund_notified', 'payment_id', v_pay.id,
      'status', v_pay.status, 'provider_payment_id', v_ref,
      'note', 'Qaytarish balansini faqat administrator amali (refund_issue) o''zgartiradi.');
  END IF;

  v_act := jsonb_build_object('reused', v_pay.status = 'captured' AND v_next = 'captured');

  UPDATE public.payments
     SET status = v_next,
         -- Kurs oqimi 'manual' qator bilan boshlanadi: haqiqiy gateway tasdiqda
         -- ma'lum bo'ladi, shuning uchun bir marta yozib qo'yiladi.
         provider = CASE WHEN v_pay.provider IN ('manual','test') AND p_provider IN ('payme','click','uzum')
                         THEN p_provider ELSE v_pay.provider END,
         provider_payment_id = coalesce(v_ref, provider_payment_id),
         verified_at = CASE WHEN v_next = 'captured' THEN coalesce(verified_at, now()) ELSE verified_at END,
         is_test = CASE WHEN v_next = 'captured' THEN (NOT p_is_live) ELSE is_test END,
         failure_reason = CASE WHEN v_next IN ('failed','cancelled')
                               THEN left(coalesce(p_meta ->> 'reason', p_event, 'provayder xabari'), 300)
                               ELSE failure_reason END,
         metadata = metadata || jsonb_build_object('last_event', left(coalesce(p_event, 'notify'), 40))
                    || coalesce(p_meta, '{}'::jsonb),
         updated_at = now()
   WHERE id = v_pay.id
   RETURNING * INTO v_pay;

  IF v_next <> 'captured' THEN
    IF v_next IN ('failed','cancelled') THEN
      PERFORM public.monetization_notify(ARRAY[v_pay.user_id], 'payment_failed',
        'To''lov yakunlanmadi',
        format('%s so''mlik to''lov %s holatida qoldi. Pul yechilmagan bo''lishi mumkin — yangidan urinib ko''ring.',
               v_pay.amount, v_next),
        '/narxlar');
    END IF;
    RETURN jsonb_build_object('ok', true, 'kind', 'recorded', 'payment_id', v_pay.id,
      'status', v_next, 'provider_payment_id', v_pay.provider_payment_id);
  END IF;

  -- ============ Tasdiqlangan to'lov → huquq (mavjud, testlangan funksiyalar)
  -- Kurs xaridi: billing_kind yo'q, bog'lanish `enrollment_id` orqali (bu
  -- ishonchliroq — uni faqat server yozadi).
  IF v_pay.enrollment_id IS NOT NULL THEN
    v_step := public.billing_activate_course_purchase(v_pay.id);
  ELSIF v_kind = 'marketplace_order' THEN
    v_step := public.marketplace_order_confirm(v_pay.id);
  ELSIF v_kind IN ('student_subscription','school_subscription') THEN
    v_step := public.billing_activate_subscription(v_pay.id);
  ELSE
    PERFORM public.monetization_notify_admins('payment_succeeded',
      'To''lov tanilmagan oqimga tegishli',
      format('%s so''m tasdiqlandi, lekin billing_kind=%s uchun ulash yo''q (to''lov %s).',
             v_pay.amount, nullif(v_kind, ''), left(v_pay.id::text, 8)));
    v_step := jsonb_build_object('ok', true, 'kind', 'unlinked');
  END IF;

  RETURN jsonb_build_object(
    'ok', coalesce((v_step ->> 'ok')::boolean, true),
    'kind', 'captured',
    'payment_id', v_pay.id,
    'status', v_pay.status,
    'provider_payment_id', v_pay.provider_payment_id,
    'amount_uzs', v_pay.amount,
    'billing_kind', v_kind,
    'reused', coalesce((v_act ->> 'reused')::boolean, false),
    'activation', v_step
  );
END;
$$;

-- course_purchase oqimi hozircha yo'q (kurs sotib olish admin tasdigi bilan).
-- Funksiyani chaqirishdan oldin mavjudlik tekshiradi — yuqoridagi ELSIF
-- shu bo'lakka tushsa, xato o'rniga admin xabari chiqadi.
CREATE OR REPLACE FUNCTION public.billing_activate_course_purchase(p_payment_id uuid)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_pay public.payments%ROWTYPE;
BEGIN
  PERFORM set_config('keleshek.internal_billing', 'on', true);
  IF public.claim_role() <> 'service_role' AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Kursga kirishni faqat to''lov tasdigi ochadi' USING ERRCODE = '42501';
  END IF;
  SELECT * INTO v_pay FROM public.payments WHERE id = p_payment_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'To''lov yozuvi topilmadi' USING ERRCODE = 'P0002';
  END IF;
  IF v_pay.status <> 'captured' THEN
    RAISE EXCEPTION 'To''lov tasdiqlanmagan (holat: %)', v_pay.status USING ERRCODE = '42501';
  END IF;
  IF v_pay.enrollment_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'kind', 'no_enrollment', 'payment_id', v_pay.id,
      'message', 'To''lov yozuvida kurs yoziluv identifikatori yo''q — administrator tasdig''i kerak.');
  END IF;
  UPDATE public.course_enrollments
     SET payment_status = 'completed'
   WHERE id = v_pay.enrollment_id
     AND payment_status = 'pending';
  PERFORM public.monetization_notify(ARRAY[v_pay.user_id], 'payment_succeeded',
    'Kurs to''lovi tasdiqlandi',
    format('%s so''mlik to''lov o''tdi — barcha darslar ochildi.', v_pay.amount),
    '/mening-kurslarim');
  RETURN jsonb_build_object('ok', true, 'kind', 'enrolled', 'payment_id', v_pay.id,
    'enrollment_id', v_pay.enrollment_id);
END;
$$;

COMMENT ON FUNCTION public.billing_record_payment_event(uuid, text, text, integer, text, text, boolean, jsonb) IS
  'Yagona kirish nuqtasi: provayder tasdig''ini qabul qilib, huquqni (obuna/buyurtma/kurs) bog''laydi. Faqat service_role yoki admin; summa nomuvofiqligida tasdiq yozilmaydi; qaytarish balansini o''zi o''zgartirmaydi.';
COMMENT ON FUNCTION public.billing_activate_course_purchase(uuid) IS
  'captured to''lov → course_enrollments.payment_status = completed (faqat enrollment_id bog''langan bo''lsa).';

-- Trigger funksiyalari kabi tashqaridan chaqirilmasligi kerak, lekin bu
-- funksiya webhook tomonidan /rpc orqali chaqiriladi — shuning uchun EXECUTE
-- huquqi service_role va authenticatedda qoladi (ichida rol tekshiruvi bor).
GRANT EXECUTE ON FUNCTION public.billing_record_payment_event(uuid, text, text, integer, text, text, boolean, jsonb) TO service_role, authenticated;
GRANT EXECUTE ON FUNCTION public.billing_activate_course_purchase(uuid) TO service_role, authenticated;
REVOKE ALL ON FUNCTION public.billing_record_payment_event(uuid, text, text, integer, text, text, boolean, jsonb) FROM anon;
REVOKE ALL ON FUNCTION public.billing_activate_course_purchase(uuid) FROM anon;
