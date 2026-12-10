-- =====================================================================
-- Kursni sotib olish: toʻlov niyati (purchase intent)
--
-- Nima uchun SQL funksiyasi kerak: `enrollments_insert_own` siyosati mijozga
-- faqat BEPUL kurs yozuvini yaratishga ruxsat beradi (payment_status
-- 'completed' + amount_paid 0). Pullik kurs yozuvi shu sababli mijoz kodidan
-- yaratib boʻlmaydi — yaratilsa ham toʻlovsiz ochilgan kurs paydo boʻlardi.
--
-- Xavfsizlik modeli:
--   * funksiya `authenticated` JWT roli bilan yozadi (roʻyxatdan oʻtmagan
--     yoki service_role JWT bloklangan) — GRANT/REVOKE bu klasterda taʼsir
--     qilmagani uchun chegara funksiya ichida;
--   * SECURITY DEFINER boʻlsa ham har bir yozuv faqat `auth.uid()` egasiga
--     tegishli, boshqa foydalanuvchi uchun hech narsa yaratilmaydi;
--   * yozuv `pending` holatida yaratiladi. `completed`ga faqat admin
--     (`admin_verify_payment`) oʻtkazadi, shuning uchun mijoz tomonidan
--     «toʻlov oʻtdi» deb hech qanday holat yozib boʻlmaydi;
--   * kurs bepul boʻlsa xato — bepul kursga oddiy yozuv yoʻli ishlaydi.
--
-- `provider = 'manual'`: provayder kalitlari sozlanmagan muhitda toʻlovni
-- administrator qoʻlda tasdiqlaydi (bank oʻtkazmasi mantigʻi). Haqiqiy
-- provayder ulanganda bu yoʻl Edge Functionʼdagi redirect bilan almashtiriladi.
-- =====================================================================

CREATE OR REPLACE FUNCTION public.start_course_purchase(p_course_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_role    text := coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role', 'anon');
  v_user    uuid := auth.uid();
  v_course  public.courses%ROWTYPE;
  v_enroll  public.course_enrollments%ROWTYPE;
  v_payment public.payments%ROWTYPE;
BEGIN
  IF v_role <> 'authenticated' THEN
    RAISE EXCEPTION 'Amaliyot faqat tizimga kirgan foydalanuvchi uchun'
      USING ERRCODE = '42501';
  END IF;

  IF v_user IS NULL THEN
    RAISE EXCEPTION 'Tizimga kirilmagan' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_course FROM public.courses WHERE id = p_course_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Kurs topilmadi' USING ERRCODE = 'P0002';
  END IF;
  IF v_course.status <> 'published' THEN
    RAISE EXCEPTION 'Kurs eʼlon qilinmagan — sotuv yopiq' USING ERRCODE = '42501';
  END IF;
  IF v_course.is_free OR coalesce(v_course.price, 0) <= 0 THEN
    RAISE EXCEPTION 'Bu kurs bepul — toʻlov talab qilinmaydi' USING ERRCODE = '22023';
  END IF;
  IF v_course.teacher_id = v_user THEN
    RAISE EXCEPTION 'Oʻz kursingizni sotib olish talab qilinmaydi' USING ERRCODE = '42501';
  END IF;

  -- Idempotentlik: yozuv boʻlsa — uning toʻlovini qaytaramiz, ikkinchi
  -- «pending» qator yaratmaymiz.
  SELECT * INTO v_enroll
    FROM public.course_enrollments
   WHERE user_id = v_user AND course_id = p_course_id
   ORDER BY created_at DESC
   LIMIT 1;

  IF FOUND THEN
    SELECT * INTO v_payment
      FROM public.payments
     WHERE enrollment_id = v_enroll.id
     ORDER BY created_at DESC
     LIMIT 1;

    IF FOUND THEN
      RETURN jsonb_build_object(
        'payment_id', v_payment.id,
        'enrollment_id', v_enroll.id,
        'status', v_payment.status,
        'amount', v_payment.amount,
        'currency', v_payment.currency,
        'provider', v_payment.provider,
        'is_test', v_payment.is_test,
        'created', false
      );
    END IF;

    IF v_enroll.payment_status = 'completed' THEN
      RAISE EXCEPTION 'Siz kursga allaqachon yozilgansiz' USING ERRCODE = '22023';
    END IF;
  ELSE
    INSERT INTO public.course_enrollments (user_id, course_id, amount_paid, payment_status, progress)
    VALUES (v_user, p_course_id, v_course.price, 'pending', 0)
    RETURNING * INTO v_enroll;
  END IF;

  INSERT INTO public.payments (
    user_id, course_id, enrollment_id, amount, currency, provider, status, is_test, metadata
  )
  VALUES (
    v_user, p_course_id, v_enroll.id, v_course.price, 'UZS', 'manual', 'pending', true,
    jsonb_build_object('source', 'course_page', 'title', v_course.title, 'teacher_id', v_course.teacher_id)
  )
  RETURNING * INTO v_payment;

  -- Foydalanuvchiga ochiq xabar: pul yechilmadi, tasdiq kutilmoqda.
  INSERT INTO public.notifications (user_id, kind, title, body, action_url)
  VALUES (
    v_user, 'payment', 'Toʻlov soʻrovi yuborildi',
    '“' || v_course.title || '” uchun ' || v_course.price || ' soʻmlik toʻlov soʻrovi yaratildi. '
      || 'Pul hali yechilmadi — tasdiqlangach kurs ochiladi.',
    '/kurslar/' || p_course_id
  );

  RETURN jsonb_build_object(
    'payment_id', v_payment.id,
    'enrollment_id', v_enroll.id,
    'status', v_payment.status,
    'amount', v_payment.amount,
    'currency', v_payment.currency,
    'provider', v_payment.provider,
    'is_test', v_payment.is_test,
    'created', true
  );
END;
$$;

REVOKE ALL ON FUNCTION public.start_course_purchase(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.start_course_purchase(uuid) TO authenticated;

COMMENT ON FUNCTION public.start_course_purchase(uuid) IS
  'Pullik kurs uchun «pending» yozuv + toʻlov niyati yaratadi; holatni faqat admin oʻzgartiradi';
