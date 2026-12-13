-- 20261214123000_billing_rpc.sql
-- ---------------------------------------------------------------------------
-- BILING RPC QATLAMI — o'quvchi (shaxsiy Premium) obunasi.
--
-- Lokal stackda GRANT/REVOKE chegara bermaydi (20261211007000:6-10
-- hujjatlashtirilgan), shuning uchun har bir funksiya ruxsatni o'zi JWT
-- claim'laridan tekshiradi. Ko'p qatorli yozishlar bitta plpgsql chaqiruvi
-- ichida = bitta tranzaksiya (db.mjs:88-104 har so'rovni db.transaction()
-- ichiga oladi).
--
-- Halollik: bu funksiylar hech qachon "to'lov bo'ldi" demaydi. Obuna faqat
-- payment.status = 'captured' bo'lganda yoqiladi, holatni esa faqat
-- provayder tasdigi (webhook) yoki administrator qo'yadi.
-- ---------------------------------------------------------------------------

-- ------------------------------------------------------- ichki yordamchilar
CREATE OR REPLACE FUNCTION public.billing_setting_int(p_key text, p_default integer)
RETURNS integer
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT set_config('keleshek.internal_billing', 'on', true);
  SELECT coalesce((SELECT (value ->> 'value')::int FROM public.platform_settings WHERE key = p_key), p_default);
$$;

CREATE OR REPLACE FUNCTION public.claim_role()
RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT set_config('keleshek.internal_billing', 'on', true);
  SELECT coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role', 'anon');
$$;

CREATE OR REPLACE FUNCTION public.require_billing_auth()
RETURNS uuid
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  PERFORM set_config('keleshek.internal_billing', 'on', true);
  IF public.claim_role() <> 'authenticated' OR v_uid IS NULL THEN
    RAISE EXCEPTION 'Bu amal uchun tizimga kirish kerak' USING ERRCODE = '42501';
  END IF;
  RETURN v_uid;
END;
$$;

-- ------------------------------------------------ maktab roli uchun tor istisno
-- guard_user_roles'ga qo'shimcha: maktab rollari faqat platforma admini yoki
-- billing funksiyasi vaqtincha yoqadigan `keleshek.allow_school_bootstrap`
-- bayrog'i orqali beriladi. O'zini admin/super_admin qilish — rad etiladi.
CREATE OR REPLACE FUNCTION public.guard_user_roles()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_actor uuid := auth.uid();
  v_bootstrap boolean := coalesce(current_setting('keleshek.allow_school_bootstrap', true), '') = 'on';
BEGIN
  IF v_actor IS NULL THEN
    IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
    RETURN NEW;
  END IF;

  IF NEW.user_id = v_actor OR (TG_OP = 'DELETE' AND OLD.user_id = v_actor) THEN
    IF v_bootstrap AND TG_OP = 'INSERT' AND NEW.role IN ('school_admin', 'school_teacher') THEN
      NEW.granted_by := v_actor;
      RETURN NEW;
    END IF;
    RAISE EXCEPTION 'Rol o''zgartirishga ruxsat yo''q'
      USING ERRCODE = '42501';
  END IF;

  IF NEW.role IN ('admin','super_admin') THEN
    IF NOT public.is_super_admin() THEN
      RAISE EXCEPTION 'Admin rolini faqat super_admin beradi'
        USING ERRCODE = '42501';
    END IF;
  ELSIF NEW.role IN ('school_admin','school_teacher') THEN
    IF NOT public.is_admin() AND NOT v_bootstrap THEN
      RAISE EXCEPTION 'Maktab rolini faqat platforma administratori beradi'
        USING ERRCODE = '42501';
    END IF;
  ELSE
    IF NOT public.is_admin() THEN
      RAISE EXCEPTION 'Rol berish uchun admin bo''lishingiz kerak'
        USING ERRCODE = '42501';
    END IF;
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.granted_by := v_actor;
  END IF;

  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END;
$$;

-- ========================================= profiles.role aynan-aksini himoyasi
-- Nega kerak? user_roles'ga yozilgan har bir rol AFTER trigger orqali
-- profiles.role'ga ko'chiriladi (sync_profile_role). Eski guard_profile_role_change
-- `auth.uid()` nol bo'lmasa va foydalanuvchi admin bo'lmasa istalgan rol
-- o'zgarishini bloklaydi — ya'ni `school_create`/`school_join`/`admin_review_...`
-- ichidagi qonuniy sinxron ham "Rol o'zgartirishga ruxsat yo'q" bilan qaytardi
-- (test shuni ushladi).
--
-- Chegara buzilmaydi: profiles.role endi ham `primary_role()` yig'indisiga
-- teng bo'lishi SHART. Klient REST orqali `profiles.role='admin'` yozsa,
-- primary_role() uni 'student' deb qaytaradi (user_roles'ga RLS tufayli
-- yoza olmaydi) — va rad etiladi. Faqat haqiqiy aks (mirror) o'tadi.
CREATE OR REPLACE FUNCTION public.guard_profile_role_change()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF auth.uid() IS NULL OR public.is_admin() THEN
    RETURN NEW;
  END IF;

  IF NEW.role IS DISTINCT FROM OLD.role THEN
    IF NEW.role IS DISTINCT FROM public.primary_role(NEW.id) THEN
      RAISE EXCEPTION 'Rol o''zgartirishga ruxsat yo''q' USING ERRCODE = '42501';
    END IF;
    -- user_roles yig'indisidan kelgan sinxron: faqat maktab rollari
    -- bootstrap bayrog'i bilan, qolganlari admin orqali (yuqoridagi guard).
  END IF;

  IF NEW.is_active IS DISTINCT FROM OLD.is_active THEN
    RAISE EXCEPTION 'Hisob holatini faqat admin o''zgartiradi' USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS profiles_guard_role ON public.profiles;
CREATE TRIGGER profiles_guard_role
  BEFORE UPDATE OF role, is_active ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.guard_profile_role_change();

-- ============================================================ STUDENT OBUNASI-- premium_checkout_start — shaxsiy Premium uchun to'lov NIYATI (pending).
CREATE OR REPLACE FUNCTION public.premium_checkout_start(
  p_plan_code text DEFAULT 'student_premium',
  p_provider  text DEFAULT 'payme',
  p_user_id   uuid DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  v_caller uuid := public.require_billing_auth();
  v_uid    uuid := coalesce(p_user_id, v_caller);
  v_plan   public.subscription_plans%ROWTYPE;
  v_ent    jsonb;
  v_existing public.payments%ROWTYPE;
  v_payment  public.payments%ROWTYPE;
BEGIN
  PERFORM set_config('keleshek.internal_billing', 'on', true);
  IF p_user_id IS NOT NULL AND p_user_id <> v_caller AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Boshqa foydalanuvchi uchun to''lov boshlab bo''lmaydi' USING ERRCODE = '42501';
  END IF;

  IF p_provider NOT IN ('payme','click','uzum','test','manual') THEN
    RAISE EXCEPTION 'Noma''lum to''lov provayderi: %', p_provider USING ERRCODE = '22P02';
  END IF;

  SELECT * INTO v_plan FROM public.subscription_plans
   WHERE code = p_plan_code AND kind = 'student' AND is_active;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Tarif topilmadi yoki faol emas: %', p_plan_code USING ERRCODE = 'P0002';
  END IF;
  IF v_plan.price_mode = 'contact' OR v_plan.amount_uzs IS NULL THEN
    RAISE EXCEPTION 'Bu tarif onlayn sotilmaydi — operator bilan bog''lanish kerak';
  END IF;

  -- BIZNES QOIDASI: maktab litsenziyasi Premiumni qamrab tursa, ikkinchi
  -- marta 19 000 so'm undirilmaydi.
  v_ent := public.user_entitlement(v_uid);
  IF coalesce(v_ent ->> 'source', 'none') = 'school' THEN
    RETURN jsonb_build_object(
      'ok', false, 'kind', 'covered_by_school',
      'school_name', v_ent ->> 'school_name',
      'expires_at', v_ent ->> 'expires_at',
      'amount_uzs', 0,
      'message', 'Maktabingizning faol litsenziyasi Premium imkoniyatlarini qamraydi — qo''shimcha to''lov talab qilinmaydi.'
    );
  END IF;

  -- Idempotentlik: shu tarif uchun tasdiqlanmagan niyat bo'lsa — qayta ishlatiladi.
  SELECT * INTO v_existing FROM public.payments
   WHERE user_id = v_uid AND status = 'pending'
     AND (metadata ->> 'billing_kind') = 'student_subscription'
     AND (metadata ->> 'plan_code') = p_plan_code
   ORDER BY created_at DESC LIMIT 1;
  IF FOUND THEN
    RETURN jsonb_build_object(
      'ok', true, 'kind', 'pending', 'reused', true,
      'payment_id', v_existing.id, 'amount_uzs', v_existing.amount,
      'plan_code', p_plan_code, 'provider', v_existing.provider,
      'period_days', v_plan.billing_period_days
    );
  END IF;

  INSERT INTO public.payments (user_id, amount, currency, provider, status, is_test, metadata)
  VALUES (v_uid, v_plan.amount_uzs, 'UZS',
          CASE WHEN p_provider IN ('payme','click','uzum') THEN p_provider ELSE 'test' END,
          'pending', true,
          jsonb_build_object(
            'billing_kind', 'student_subscription',
            'plan_code', p_plan_code,
            'period_days', v_plan.billing_period_days,
            'source', 'pricing_page'
          ))
  RETURNING * INTO v_payment;

  RETURN jsonb_build_object(
    'ok', true, 'kind', 'pending', 'reused', false,
    'payment_id', v_payment.id, 'amount_uzs', v_payment.amount,
    'plan_code', p_plan_code, 'provider', v_payment.provider,
    'period_days', v_plan.billing_period_days
  );
END;
$$;

-- premium_set_auto_renew — kartadan pul yechish EMAS: muddat tugashiga
-- yaqin xabar beriladi va yangi to'lov so'raladi.
CREATE OR REPLACE FUNCTION public.premium_set_auto_renew(p_auto_renew boolean)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  v_uid uuid := public.require_billing_auth();
  v_sub public.subscriptions%ROWTYPE;
BEGIN
  PERFORM set_config('keleshek.internal_billing', 'on', true);
  SELECT * INTO v_sub FROM public.subscriptions
   WHERE user_id = v_uid AND status IN ('trialing','active','past_due')
   ORDER BY current_period_end DESC LIMIT 1 FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Faol obuna topilmadi' USING ERRCODE = 'P0002';
  END IF;

  UPDATE public.subscriptions SET auto_renew = p_auto_renew WHERE id = v_sub.id
  RETURNING * INTO v_sub;

  RETURN jsonb_build_object(
    'ok', true, 'subscription_id', v_sub.id, 'auto_renew', v_sub.auto_renew,
    'cancel_at_period_end', v_sub.cancel_at_period_end,
    'current_period_end', v_sub.current_period_end
  );
END;
$$;

-- premium_cancel — muddat oxirigacha kirish saqlanadi (yoki immediate).
CREATE OR REPLACE FUNCTION public.premium_cancel(p_immediate boolean DEFAULT false)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  v_uid uuid := public.require_billing_auth();
  v_sub public.subscriptions%ROWTYPE;
  v_until timestamptz;
BEGIN
  PERFORM set_config('keleshek.internal_billing', 'on', true);
  SELECT * INTO v_sub FROM public.subscriptions
   WHERE user_id = v_uid AND status IN ('trialing','active','past_due')
   ORDER BY current_period_end DESC LIMIT 1 FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'kind', 'no_subscription');
  END IF;

  IF p_immediate THEN
    UPDATE public.subscriptions SET status = 'canceled', auto_renew = false,
           cancel_at_period_end = true, updated_at = now()
     WHERE id = v_sub.id;
    v_until := now();
  ELSE
    UPDATE public.subscriptions SET cancel_at_period_end = true, auto_renew = false, updated_at = now()
     WHERE id = v_sub.id;
    v_until := v_sub.current_period_end;
  END IF;

  PERFORM public.monetization_notify(ARRAY[v_uid], 'subscription_canceled',
    'Premium obunasi bekor qilindi',
    CASE WHEN p_immediate
      THEN 'Premium imkoniyatlari hozircha o''chirildi. Istalgan payt qayta yoqishingiz mumkin.'
      ELSE 'Obuna muddati tugaguncha Premium saqlanadi, keyin avtomatik yangilanmaydi.'
    END,
    '/narxlar');

  RETURN jsonb_build_object('ok', true, 'immediate', p_immediate,
    'subscription_id', v_sub.id, 'accessible_until', v_until);
END;
$$;

-- ======================================================== TO'LOV → HUQUQ
-- billing_activate_subscription: to'lov tasdig'idan obuna yaratadigan
-- YAGONA funksiya. Chaqiruvchi — payment-webhook (service_role) yoki admin.
CREATE OR REPLACE FUNCTION public.billing_activate_subscription(p_payment_id uuid)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  v_role text := public.claim_role();
  v_pay  public.payments%ROWTYPE;
  v_plan public.subscription_plans%ROWTYPE;
  v_sub  public.subscriptions%ROWTYPE;
  v_base timestamptz;
  v_new_end timestamptz;
  v_billing_kind text;
  v_plan_code text;
  v_target uuid;
  v_reused boolean := false;
BEGIN
  PERFORM set_config('keleshek.internal_billing', 'on', true);
  IF v_role <> 'service_role' AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Obunani faqat to''lov tasdigi (service_role) yoki administrator yoqadi'
      USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_pay FROM public.payments WHERE id = p_payment_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'To''lov yozuvi topilmadi' USING ERRCODE = 'P0002';
  END IF;
  IF v_pay.status <> 'captured' THEN
    RAISE EXCEPTION 'To''lov hali tasdiqlanmagan (holat: %). Holatni faqat provayder tasdigi o''zgartiradi.',
      v_pay.status USING ERRCODE = '42501';
  END IF;

  v_billing_kind := coalesce(v_pay.metadata ->> 'billing_kind', '');
  v_plan_code    := v_pay.metadata ->> 'plan_code';
  IF v_plan_code IS NULL THEN
    RAISE EXCEPTION 'To''lov yozuvida tarif kodi yo''q';
  END IF;

  SELECT * INTO v_plan FROM public.subscription_plans WHERE code = v_plan_code;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Tarif mavjud emas: %', v_plan_code USING ERRCODE = 'P0002';
  END IF;
  IF coalesce(v_plan.amount_uzs, -1) <> v_pay.amount AND v_plan.price_mode = 'fixed' THEN
    RAISE EXCEPTION 'Summa tarifga mos kelmadi: to''lov %, tarif %', v_pay.amount, v_plan.amount_uzs;
  END IF;

  IF v_billing_kind = 'student_subscription' THEN
    v_target := v_pay.user_id;

    SELECT * INTO v_sub FROM public.subscriptions
     WHERE user_id = v_target AND status IN ('trialing','active','past_due')
     ORDER BY current_period_end DESC LIMIT 1 FOR UPDATE;

    IF FOUND AND v_sub.last_payment_id = v_pay.id THEN
      v_reused := true;                        -- takrorlanuvchi webhook: ikkinchi davr yo'q
    ELSIF FOUND THEN
      v_base := greatest(now(), v_sub.current_period_end);
      v_new_end := v_base + make_interval(days => v_plan.billing_period_days);
      UPDATE public.subscriptions
         SET status = 'active', current_period_start = v_base, current_period_end = v_new_end,
             last_payment_id = v_pay.id, provider = v_pay.provider, plan_code = v_plan.code,
             cancel_at_period_end = false, auto_renew = true, updated_at = now()
       WHERE id = v_sub.id
       RETURNING * INTO v_sub;
    ELSE
      INSERT INTO public.subscriptions
        (plan_code, user_id, status, current_period_start, current_period_end,
         created_payment_id, last_payment_id, provider, paid_amount_uzs)
      VALUES
        (v_plan.code, v_target, 'active', now(),
         now() + make_interval(days => v_plan.billing_period_days),
         v_pay.id, v_pay.id, v_pay.provider, v_pay.amount)
      RETURNING * INTO v_sub;
    END IF;

    IF NOT v_reused THEN
      PERFORM public.monetization_notify(ARRAY[v_target], 'subscription_started',
        'Premium yoqildi',
        format('%s so''mlik to''lov tasdiqlandi. Premium %s gacha faol.',
               v_pay.amount, to_char(v_sub.current_period_end, 'DD.MM.YYYY')),
        '/obuna');
    END IF;

  ELSIF v_billing_kind = 'school_subscription' THEN
    v_target := (v_pay.metadata ->> 'school_id')::uuid;
    IF v_target IS NULL THEN
      RAISE EXCEPTION 'To''lov yozuvida maktab identifikatori yo''q';
    END IF;

    SELECT * INTO v_sub FROM public.subscriptions
     WHERE school_id = v_target AND status IN ('trialing','active','past_due')
     ORDER BY current_period_end DESC LIMIT 1 FOR UPDATE;

    IF FOUND AND v_sub.last_payment_id = v_pay.id THEN
      v_reused := true;
    ELSIF FOUND THEN
      v_base := greatest(now(), v_sub.current_period_end);
      v_new_end := v_base + make_interval(days => v_plan.billing_period_days);
      UPDATE public.subscriptions
         SET status = 'active', current_period_start = v_base, current_period_end = v_new_end,
             last_payment_id = v_pay.id, provider = v_pay.provider, plan_code = v_plan.code,
             cancel_at_period_end = false, updated_at = now()
       WHERE id = v_sub.id
       RETURNING * INTO v_sub;
    ELSE
      INSERT INTO public.subscriptions
        (plan_code, school_id, status, current_period_start, current_period_end,
         created_payment_id, last_payment_id, provider, paid_amount_uzs)
      VALUES
        (v_plan.code, v_target, 'active', now(),
         now() + make_interval(days => v_plan.billing_period_days),
         v_pay.id, v_pay.id, v_pay.provider, v_pay.amount)
      RETURNING * INTO v_sub;
    END IF;

    UPDATE public.school_accounts SET status = 'active', updated_at = now() WHERE id = v_target;
  ELSE
    RAISE EXCEPTION 'Bu to''lov obunaga tegishli emas (billing_kind: %)', v_billing_kind;
  END IF;

  UPDATE public.payments
     SET metadata = metadata || jsonb_build_object('subscription_id', v_sub.id)
   WHERE id = v_pay.id;

  RETURN jsonb_build_object(
    'ok', true, 'reused', v_reused,
    'subscription_id', v_sub.id, 'plan_code', v_sub.plan_code,
    'status', v_sub.status, 'current_period_end', v_sub.current_period_end,
    'billing_kind', v_billing_kind
  );
END;
$$;

-- ========================================================== MUDDAT SWEEPI
-- billing_sweep_due: (a) muddati o'tganlarni 'expired' qiladi, (b) 3 kun
-- qolganlariga xabar beradi. Edge Function cron yoki admin bosadi.
CREATE OR REPLACE FUNCTION public.billing_sweep_due()
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  v_role text := public.claim_role();
  r public.subscriptions%ROWTYPE;
  v_expired integer := 0;
  v_warning integer := 0;
  v_target uuid;
  v_notify uuid;
BEGIN
  PERFORM set_config('keleshek.internal_billing', 'on', true);
  IF v_role <> 'service_role' AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Sweep faqat administrator/server tomonidan ishga tushiriladi'
      USING ERRCODE = '42501';
  END IF;

  FOR r IN
    SELECT * FROM public.subscriptions
     WHERE status IN ('active','trialing','past_due') AND current_period_end <= now()
     FOR UPDATE
  LOOP
    UPDATE public.subscriptions SET status = 'expired', auto_renew = false, updated_at = now()
     WHERE id = r.id;
    v_target := coalesce(r.user_id,
      (SELECT su.user_id FROM public.school_members su
        WHERE su.school_id = r.school_id AND su.role = 'school_admin' LIMIT 1));
    IF v_target IS NOT NULL THEN
      PERFORM public.monetization_notify(ARRAY[v_target], 'subscription_expired',
        CASE WHEN r.user_id IS NOT NULL THEN 'Premium muddati tugadi'
             ELSE 'Maktab litsenziyasi muddati tugadi' END,
        format('Faol davr %s da tugadi. Funksiyalar bepul darajaga qaytdi.',
               to_char(r.current_period_end, 'DD.MM.YYYY HH24:MI')),
        CASE WHEN r.user_id IS NOT NULL THEN '/obuna' ELSE '/maktab/obuna' END);
    END IF;
    v_expired := v_expired + 1;
  END LOOP;

  FOR r IN
    SELECT * FROM public.subscriptions
     WHERE status = 'active' AND current_period_end > now()
       AND current_period_end <= now() + interval '3 days'
       AND coalesce((metadata_warnings -> 'expiring_notice_sent')::boolean, false) = false
     FOR UPDATE
  LOOP
    v_target := coalesce(r.user_id,
      (SELECT su.user_id FROM public.school_members su
        WHERE su.school_id = r.school_id AND su.role = 'school_admin' LIMIT 1));
    IF v_target IS NOT NULL THEN
      PERFORM public.monetization_notify(ARRAY[v_target], 'subscription_expiring',
        CASE WHEN r.user_id IS NOT NULL THEN 'Premium tugashiga 3 kun qoldi'
             ELSE 'Maktab litsenziyasi tugashiga 3 kun qoldi' END,
        format('%s da muddat tugaydi. Yangilash uchun narxlar sahifasiga o''ting.',
               to_char(r.current_period_end, 'DD.MM.YYYY HH24:MI')),
        CASE WHEN r.user_id IS NOT NULL THEN '/obuna' ELSE '/maktab/obuna' END);
      UPDATE public.subscriptions
         SET metadata_warnings = coalesce(metadata_warnings, '{}'::jsonb)
             || jsonb_build_object('expiring_notice_sent', true)
       WHERE id = r.id;
    END IF;
    v_warning := v_warning + 1;
  END LOOP;

  RETURN jsonb_build_object('ok', true, 'expired', v_expired, 'expiring_notified', v_warning,
                            'ran_at', now());
END;
$$;

-- ======================================================= /obuna uchun holat
CREATE OR REPLACE FUNCTION public.student_subscription_state()
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  v_uid uuid := public.require_billing_auth();
  v_ent jsonb;
  v_sub public.subscriptions%ROWTYPE;
  v_plan public.subscription_plans%ROWTYPE;
  v_history jsonb;
  v_days integer;
BEGIN
  PERFORM set_config('keleshek.internal_billing', 'on', true);
  v_ent := public.user_entitlement(v_uid);

  IF coalesce(v_ent ->> 'source', 'none') = 'individual' THEN
    SELECT * INTO v_sub FROM public.subscriptions WHERE id = (v_ent ->> 'subscription_id')::uuid;
  END IF;

  IF v_sub.id IS NOT NULL THEN
    SELECT * INTO v_plan FROM public.subscription_plans WHERE code = v_sub.plan_code;
  ELSE
    SELECT * INTO v_plan FROM public.subscription_plans
     WHERE kind = 'student' AND is_active ORDER BY sort_order LIMIT 1;
  END IF;

  SELECT coalesce(jsonb_agg(jsonb_build_object(
      'id', p.id, 'amount_uzs', p.amount, 'status', p.status, 'provider', p.provider,
      'created_at', p.created_at, 'verified_at', p.verified_at,
      'failure_reason', p.failure_reason, 'is_test', p.is_test
    ) ORDER BY p.created_at DESC), '[]'::jsonb)
    INTO v_history
    FROM (
      SELECT * FROM public.payments
       WHERE user_id = v_uid AND (metadata ->> 'billing_kind') = 'student_subscription'
       ORDER BY created_at DESC LIMIT 12
    ) p;

  v_days := CASE WHEN v_sub.id IS NULL THEN NULL
                 ELSE greatest(0, ceiling(extract(epoch FROM (v_sub.current_period_end - now())) / 86400)::int)
            END;

  RETURN jsonb_build_object(
    'entitlement', v_ent,
    'tier', v_ent ->> 'tier',
    'is_premium', (v_ent ->> 'tier') = 'premium',
    'source', v_ent ->> 'source',
    'plan', CASE WHEN v_plan.code IS NULL THEN NULL ELSE jsonb_build_object(
      'code', v_plan.code, 'amount_uzs', v_plan.amount_uzs,
      'billing_period_days', v_plan.billing_period_days, 'is_active', v_plan.is_active) END,
    'subscription', CASE WHEN v_sub.id IS NULL THEN NULL ELSE jsonb_build_object(
      'id', v_sub.id, 'status', v_sub.status, 'plan_code', v_sub.plan_code,
      'current_period_start', v_sub.current_period_start,
      'current_period_end', v_sub.current_period_end,
      'days_left', v_days,
      'cancel_at_period_end', v_sub.cancel_at_period_end,
      'auto_renew', v_sub.auto_renew, 'provider', v_sub.provider) END,
    'payments', v_history
  );
END;
$$;

COMMENT ON FUNCTION public.billing_activate_subscription(uuid) IS
  'To''lov → obuna o''tishidagi yagona nuqta. Faqat status=captured qabul qilinadi.';
COMMENT ON FUNCTION public.premium_checkout_start(text, text, uuid) IS
  'Maktab litsenziyasi qamragan o''quvchiga to''lov niyati yaratmaydi.';
