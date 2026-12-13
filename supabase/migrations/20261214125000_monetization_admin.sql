-- 20261214125000_monetization_admin.sql
-- ---------------------------------------------------------------------------
-- MONETIZATION BO'SHLIMI (admin): huquq, statistika, tranzaksiyalar jurnali,
-- komissiya boshqaruvi va audit.
--
-- `admin_can` ro'yxati kengaytirildi (20261210200000:18 + 20261213150000:77
-- izohi: "yangi amal qo'shilsa — shu ro'yxatga"). Hisob-kitob serverda:
-- `sum()` brauzerda emas, shu funksiyalar ichida bajariladi.
-- ---------------------------------------------------------------------------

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
      'announce', 'review_moderate', 'export',
      -- monetization
      'monetization_view', 'subscription_manage', 'school_manage',
      'marketplace_moderate', 'payout_review', 'refund_issue', 'commission_settings'
    )
  END;
$$;

-- ============================================================ komissiya sozlamasi
-- O'zgarish FASILATNI bosmaydi: har buyurtma o'z commission_bps snapshot'ini
-- saqlaydi. Eski qiymat jurnalga yoziladi.
CREATE OR REPLACE FUNCTION public.admin_set_commission_rate(p_percent integer)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  v_old integer;
  v_uid uuid := auth.uid();
BEGIN
  PERFORM set_config('keleshek.internal_billing', 'on', true);
  PERFORM public.require_admin('commission_settings');
  IF p_percent IS NULL OR p_percent < 0 OR p_percent > 50 THEN
    RAISE EXCEPTION 'Komissiya 0–50% oralig''ida bo''lishi kerak', p_percent USING ERRCODE = '22023';
  END IF;

  SELECT (value ->> 'value')::int INTO v_old FROM public.platform_settings
   WHERE key = 'monetization.commission_rate_percent';

  INSERT INTO public.platform_settings (key, value, description, is_public, updated_by)
  VALUES ('monetization.commission_rate_percent', jsonb_build_object('value', p_percent),
          'Marketplace''da platforma ulushi (foiz). Faqat kelgusi sotuvlarga ta''sir qiladi.',
          true, v_uid)
  ON CONFLICT (key) DO UPDATE SET
    value = EXCLUDED.value, updated_by = EXCLUDED.updated_by, updated_at = now();

  PERFORM public.log_admin_action('commission_rate_changed', 'platform_setting', NULL,
    jsonb_build_object('old_percent', v_old, 'new_percent', p_percent,
                       'applies_to', 'only_new_orders'));

  RETURN jsonb_build_object('ok', true, 'old_percent', v_old, 'new_percent', p_percent,
    'commission_bps', public.monetization_commission_bps());
END;
$$;

-- ======================================================== obuna holatini qo'lda
-- admin_set_subscription_status: qo'lda grant/blok (masalan oflayn to'lov).
-- Holat o'zgarsa ham muddat mantiqi buzilmaydi.
CREATE OR REPLACE FUNCTION public.admin_set_subscription_status(
  p_subscription_id uuid, p_status text, p_note text DEFAULT NULL,
  p_days integer DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  v_sub public.subscriptions%ROWTYPE;
  v_end timestamptz;
BEGIN
  PERFORM set_config('keleshek.internal_billing', 'on', true);
  PERFORM public.require_admin('subscription_manage');
  IF p_status NOT IN ('trialing','active','past_due','canceled','expired') THEN
    RAISE EXCEPTION 'Noma''lum obuna holati: %', p_status USING ERRCODE = '22P02';
  END IF;
  IF p_days IS NOT NULL AND (p_days < 1 OR p_days > 730) THEN
    RAISE EXCEPTION 'Kunlar 1–730 oralig''ida bo''lsin';
  END IF;

  SELECT * INTO v_sub FROM public.subscriptions WHERE id = p_subscription_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Obuna topilmadi' USING ERRCODE = 'P0002';
  END IF;

  v_end := CASE
    WHEN p_days IS NOT NULL
      THEN greatest(now(), v_sub.current_period_end) + make_interval(days => p_days)
    WHEN p_status IN ('active','trialing','past_due') AND v_sub.current_period_end <= now()
      THEN now() + interval '30 days'
    ELSE v_sub.current_period_end END;

  UPDATE public.subscriptions
     SET status = p_status,
         current_period_end = v_end,
         auto_renew = CASE WHEN p_status IN ('canceled','expired') THEN false ELSE auto_renew END,
         note = coalesce(nullif(p_note,''), note),
         updated_at = now()
   WHERE id = v_sub.id
   RETURNING * INTO v_sub;

  IF v_sub.user_id IS NOT NULL THEN
    PERFORM public.monetization_notify(ARRAY[v_sub.user_id],
      CASE WHEN p_status IN ('active','trialing') THEN 'subscription_started'
           ELSE 'subscription_canceled' END,
      CASE WHEN p_status IN ('active','trialing') THEN 'Premium holati yangilandi'
           ELSE 'Obuna to''xtatildi' END,
      format('Holat: %s. Muddat: %s.', p_status, to_char(v_sub.current_period_end, 'DD.MM.YYYY HH24:MI')),
      '/obuna');
  END IF;

  PERFORM public.log_admin_action('subscription_status_changed', 'subscription', v_sub.id,
    jsonb_build_object('status', p_status, 'days_added', p_days, 'note', p_note,
                       'user_id', v_sub.user_id, 'school_id', v_sub.school_id));

  RETURN jsonb_build_object('ok', true, 'subscription_id', v_sub.id, 'status', v_sub.status,
    'current_period_end', v_sub.current_period_end);
END;
$$;

-- ================================================================ umumiy ko'rsatkich
CREATE OR REPLACE FUNCTION public.admin_billing_overview()
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  v_out jsonb;
BEGIN
  PERFORM set_config('keleshek.internal_billing', 'on', true);
  PERFORM public.require_admin('monetization_view');

  SELECT jsonb_build_object(
    'ok', true,
    'plans', (SELECT coalesce(jsonb_agg(jsonb_build_object(
        'code', code, 'kind', kind, 'amount_uzs', amount_uzs, 'price_mode', price_mode,
        'student_limit', student_limit, 'active', is_active, 'recommended', recommended,
        'subscribers', (SELECT count(*)::int FROM public.subscriptions s
                         WHERE s.plan_code = p.code AND s.status IN ('trialing','active','past_due')))
        ORDER BY kind DESC, sort_order), '[]'::jsonb)
      FROM public.subscription_plans p),
    'subscriptions', (SELECT jsonb_build_object(
        'student_active', count(*) FILTER (WHERE status IN ('trialing','active') AND user_id IS NOT NULL)::int,
        'student_past_due', count(*) FILTER (WHERE status = 'past_due' AND user_id IS NOT NULL)::int,
        'school_active', count(*) FILTER (WHERE status IN ('trialing','active') AND school_id IS NOT NULL)::int,
        'canceled', count(*) FILTER (WHERE status = 'canceled')::int,
        'expired', count(*) FILTER (WHERE status = 'expired')::int,
        'expiring_soon', count(*) FILTER (WHERE status IN ('active','trialing')
            AND current_period_end BETWEEN now() AND now() + interval '3 days')::int
      ) FROM public.subscriptions),
    'schools', (SELECT jsonb_build_object(
        'total', count(*)::int,
        'pending', count(*) FILTER (WHERE status = 'pending')::int,
        'active', count(*) FILTER (WHERE status = 'active')::int
      ) FROM public.school_accounts),
    'marketplace', (SELECT jsonb_build_object(
        'products', (SELECT count(*)::int FROM public.marketplace_products),
        'published', (SELECT count(*)::int FROM public.marketplace_products
                       WHERE status = 'published' AND moderation_status = 'approved'),
        'awaiting_moderation', (SELECT count(*)::int FROM public.marketplace_products
                                 WHERE moderation_status = 'unreviewed'),
        'orders', count(*)::int,
        'orders_paid', count(*) FILTER (WHERE status = 'paid')::int,
        'orders_refunded', count(*) FILTER (WHERE status = 'refunded')::int,
        'gross_uzs', coalesce(sum(gross_amount) FILTER (WHERE status IN ('paid','refunded')), 0)::int,
        'commission_uzs', coalesce(sum(commission_amount) FILTER (WHERE status IN ('paid','refunded')), 0)::int,
        'seller_uzs', coalesce(sum(seller_amount) FILTER (WHERE status IN ('paid','refunded')), 0)::int,
        'refunded_uzs', coalesce(sum(refunded_amount), 0)::int
      ) FROM public.marketplace_orders),
    'wallets', (SELECT jsonb_build_object(
        'pending_uzs', coalesce(sum(pending_uzs), 0)::int,
        'available_uzs', coalesce(sum(available_uzs), 0)::int
      ) FROM public.teacher_wallets),
    'payouts', (SELECT jsonb_build_object(
        'pending', count(*) FILTER (WHERE status = 'pending')::int,
        'processing', count(*) FILTER (WHERE status = 'processing')::int,
        'completed', count(*) FILTER (WHERE status = 'completed')::int,
        'completed_uzs', coalesce(sum(trunc(amount)) FILTER (WHERE status = 'completed'), 0)::int,
        'pending_uzs', coalesce(sum(trunc(amount)) FILTER (WHERE status IN ('pending','processing')), 0)::int
      ) FROM public.teacher_payouts),
    'billing_payments', (SELECT jsonb_build_object(
        'pending', count(*) FILTER (WHERE status = 'pending')::int,
        'captured', count(*) FILTER (WHERE status = 'captured')::int,
        'captured_uzs', coalesce(sum(amount) FILTER (WHERE status = 'captured')::int, 0),
        'refunded', count(*) FILTER (WHERE status = 'refunded')::int
      ) FROM public.payments
      WHERE metadata ->> 'billing_kind' IN ('student_subscription','school_subscription')),
    'commission_percent', public.billing_setting_int('monetization.commission_rate_percent', 10),
    'refund_window_days', public.billing_setting_int('monetization.refund_window_days', 7)
  ) INTO v_out;

  RETURN v_out;
END;
$$;

-- =========================================================== tranzaksiyalar jurnali
-- Bitta so'rovda barcha pul harakatlari: obuna, maktab, bozor. Filtrlar:
-- sana oralig'i, manba, holat.
CREATE OR REPLACE FUNCTION public.admin_transactions(
  p_from date DEFAULT NULL,
  p_to date DEFAULT NULL,
  p_source text DEFAULT NULL,
  p_status text DEFAULT NULL,
  p_limit integer DEFAULT 50,
  p_offset integer DEFAULT 0
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  v_out jsonb;
BEGIN
  PERFORM set_config('keleshek.internal_billing', 'on', true);
  PERFORM public.require_admin('monetization_view');

  WITH scope AS (
    SELECT p.id AS payment_id, p.created_at, p.amount, p.status, p.provider, p.is_test,
           p.metadata, p.user_id, p.provider_payment_id,
           CASE
             WHEN p.metadata ->> 'billing_kind' = 'student_subscription' THEN 'student_subscription'
             WHEN p.metadata ->> 'billing_kind' = 'school_subscription' THEN 'school_subscription'
             WHEN p.metadata ->> 'billing_kind' = 'marketplace_order' THEN 'marketplace'
             ELSE 'course_purchase'
           END AS source
      FROM public.payments p
      WHERE (p_from IS NULL OR p.created_at >= p_from::timestamptz)
        AND (p_to IS NULL OR p.created_at < (p_to + 1)::timestamptz)
        AND (p_status IS NULL OR p.status = p_status)
  ),
  filtered AS (
    SELECT * FROM scope WHERE p_source IS NULL OR source = p_source
  ),
  page AS (
    SELECT * FROM filtered ORDER BY created_at DESC LIMIT least(greatest(p_limit,1), 200)
                                    OFFSET greatest(p_offset, 0)
  )
  SELECT jsonb_build_object(
    'ok', true,
    'total', (SELECT count(*)::int FROM filtered),
    'rows', (SELECT coalesce(jsonb_agg(jsonb_build_object(
        'payment_id', f.payment_id, 'created_at', f.created_at, 'source', f.source,
        -- Yagona tranzaksiya identifikatori: to'lov UUID'sidan qisqartirilgan
        -- qisqa havola (receipt). ID'ni qisqartirish — faqat ko'rsatish uchun;
        -- birinchi darajali manba hali ham payment_id.
        'txn_id', 'TXN-' || upper(substr(replace(f.payment_id::text, '-', ''), 1, 10)),
        'amount_uzs', f.amount, 'gross_uzs', f.amount, 'status', f.status, 'provider', f.provider, 'is_test', f.is_test,
        'provider_payment_id', f.provider_payment_id,
        'user_id', f.user_id,
        'user_name', (SELECT full_name FROM public.profiles WHERE id = f.user_id),
        'school_id', (f.metadata ->> 'school_id')::uuid,
        'school_name', f.metadata ->> 'school_name',
        'plan_code', f.metadata ->> 'plan_code',
        'order_id', (SELECT id FROM public.marketplace_orders WHERE payment_id = f.payment_id),
        'commission_uzs', (SELECT commission_amount FROM public.marketplace_orders WHERE payment_id = f.payment_id),
        'seller_earnings_uzs', (SELECT seller_amount FROM public.marketplace_orders WHERE payment_id = f.payment_id),
        'seller_id', (SELECT seller_id FROM public.marketplace_orders WHERE payment_id = f.payment_id),
        'product', (SELECT mp.title FROM public.marketplace_orders o
                      JOIN public.marketplace_products mp ON mp.id = o.product_id
                     WHERE o.payment_id = f.payment_id)
      ) ORDER BY f.created_at DESC), '[]'::jsonb) FROM filtered f
      WHERE f.payment_id IN (SELECT payment_id FROM page)),
    'filters', jsonb_build_object('from', p_from, 'to', p_to, 'source', p_source, 'status', p_status)
  ) INTO v_out;

  RETURN v_out;
END;
$$;

-- ================================================================== analitika
-- Oylik daromad manbalar bo'yicha, MRR, yechishlar, qaytarishlar, hajm.
CREATE OR REPLACE FUNCTION public.admin_monetization_analytics(p_days integer DEFAULT 180)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  v_out jsonb;
  v_span integer := least(greatest(coalesce(p_days, 180), 7), 730);
BEGIN
  PERFORM set_config('keleshek.internal_billing', 'on', true);
  PERFORM public.require_admin('monetization_view');

  SELECT jsonb_build_object(
    'ok', true, 'days', v_span,
    'totals', (SELECT jsonb_build_object(
        'revenue_uzs', coalesce(sum(amount) FILTER (WHERE status = 'captured'), 0)::int,
        'pending_uzs', coalesce(sum(amount) FILTER (WHERE status = 'pending'), 0)::int,
        'failed_uzs', coalesce(sum(amount) FILTER (WHERE status = 'failed'), 0)::int,
        'refunded_uzs', coalesce(sum(amount) FILTER (WHERE status = 'refunded'), 0)::int,
        'volume', count(*) FILTER (WHERE status = 'captured')::int
      ) FROM public.payments WHERE created_at >= now() - make_interval(days => v_span)),
    'by_source', (SELECT coalesce(jsonb_object_agg(g.source, jsonb_build_object(
          'revenue_uzs', g.revenue::int, 'count', g.cnt::int)), '{}'::jsonb)
      FROM (
        SELECT CASE
                 WHEN metadata ->> 'billing_kind' = 'student_subscription' THEN 'student'
                 WHEN metadata ->> 'billing_kind' = 'school_subscription' THEN 'school'
                 WHEN metadata ->> 'billing_kind' = 'marketplace_order' THEN 'marketplace_gross'
                 ELSE 'course' END AS source,
               coalesce(sum(amount) FILTER (WHERE status = 'captured'), 0) AS revenue,
               count(*) AS cnt
          FROM public.payments
         WHERE created_at >= now() - make_interval(days => v_span)
         GROUP BY 1
      ) g),
    'platform_commission_uzs', (SELECT coalesce(sum(commission_amount) FILTER (WHERE status IN ('paid','refunded')), 0)::int
      FROM public.marketplace_orders WHERE created_at >= now() - make_interval(days => v_span)),
    'teacher_payouts_uzs', (SELECT coalesce(sum(trunc(amount)) FILTER (WHERE status = 'completed'), 0)::int
      FROM public.teacher_payouts WHERE created_at >= now() - make_interval(days => v_span)),
    'monthly', (SELECT coalesce(jsonb_agg(jsonb_build_object(
        'month', to_char(month, 'YYYY-MM'), 'revenue_uzs', revenue::int, 'count', cnt::int
      ) ORDER BY month), '[]'::jsonb)
      FROM (
        SELECT date_trunc('month', created_at) AS month,
               coalesce(sum(amount) FILTER (WHERE status = 'captured'), 0) AS revenue,
               count(*) AS cnt
          FROM public.payments
         WHERE created_at >= date_trunc('month', now()) - make_interval(months => 11)
         GROUP BY 1
      ) m),
    'mrr', (SELECT jsonb_build_object(
        'student_mrr_uzs', coalesce((SELECT count(*)::int * coalesce(max(amount_uzs), 0)
            FROM public.subscriptions s JOIN public.subscription_plans p ON p.code = s.plan_code
           WHERE s.status IN ('trialing','active') AND s.user_id IS NOT NULL AND p.kind = 'student'), 0),
        'school_mrr_uzs', coalesce((SELECT sum(coalesce(s.paid_amount_uzs, p.amount_uzs, 0))::int
            FROM public.subscriptions s JOIN public.subscription_plans p ON p.code = s.plan_code
           WHERE s.status IN ('trialing','active') AND s.school_id IS NOT NULL), 0),
        'marketplace_commission_monthly_uzs', coalesce((SELECT sum(commission_amount)::int
            FROM public.marketplace_orders
           WHERE status IN ('paid','refunded')
             AND created_at >= date_trunc('month', now())), 0)
      )),
    'school_seats', (SELECT coalesce(jsonb_agg(jsonb_build_object(
        'school_id', sa.id, 'name', sa.name, 'seats_used', public.school_student_count(sa.id),
        'seats_limit', public.school_seat_limit(sa.id)) ORDER BY sa.created_at DESC), '[]'::jsonb)
      FROM public.school_accounts sa WHERE sa.status = 'active' LIMIT 40)
  ) INTO v_out;

  RETURN v_out;
END;
$$;

-- ============================================================== maktablar ro'yxati
CREATE OR REPLACE FUNCTION public.admin_list_schools(p_status text DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  v_rows jsonb;
BEGIN
  PERFORM set_config('keleshek.internal_billing', 'on', true);
  PERFORM public.require_admin('school_manage');

  SELECT coalesce(jsonb_agg(row_to_json(r)::jsonb ORDER BY r.created_at DESC), '[]'::jsonb) INTO v_rows
  FROM (
    SELECT sa.id, sa.name, sa.status, sa.region, sa.district, sa.contact_name, sa.contact_phone,
           sa.contact_email, sa.created_at, sa.note,
           public.school_student_count(sa.id) AS seats_used,
           public.school_seat_limit(sa.id) AS seats_limit,
           (SELECT s.plan_code FROM public.subscriptions s
             WHERE s.school_id = sa.id AND s.status IN ('trialing','active','past_due')
             ORDER BY s.current_period_end DESC LIMIT 1) AS plan_code,
           (SELECT s.current_period_end FROM public.subscriptions s
             WHERE s.school_id = sa.id AND s.status IN ('trialing','active','past_due')
             ORDER BY s.current_period_end DESC LIMIT 1) AS period_end,
           (SELECT su.full_name FROM public.school_members sm
              JOIN public.profiles su ON su.id = sm.user_id
             WHERE sm.school_id = sa.id AND sm.role = 'school_admin' LIMIT 1) AS admin_name
      FROM public.school_accounts sa
      WHERE p_status IS NULL OR sa.status = p_status
      ORDER BY sa.created_at DESC
      LIMIT 200
  ) r;

  RETURN jsonb_build_object('ok', true, 'rows', v_rows);
END;
$$;

-- ================================================== navbatlar: to'lovlar/yechishlar
CREATE OR REPLACE FUNCTION public.admin_payout_queue(p_status text DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  v_rows jsonb;
BEGIN
  PERFORM set_config('keleshek.internal_billing', 'on', true);
  PERFORM public.require_admin('payout_review');
  SELECT coalesce(jsonb_agg(row_to_json(q)::jsonb ORDER BY q.created_at DESC), '[]'::jsonb) INTO v_rows
  FROM (
    SELECT p.id, p.teacher_id, p.created_at, trunc(p.amount)::int AS amount_uzs, p.status,
           p.payment_method AS method, p.account_holder, p.account_number,
           p.processed_at, p.reviewed_at, p.review_note, pr.full_name AS teacher_name,
           coalesce(w.available_uzs, 0) AS available_now
      FROM public.teacher_payouts p
      LEFT JOIN public.profiles pr ON pr.id = p.teacher_id
      LEFT JOIN public.teacher_wallets w ON w.teacher_id = p.teacher_id
     WHERE p_status IS NULL OR p.status = p_status
     ORDER BY p.created_at DESC
     LIMIT 200
  ) q;
  RETURN jsonb_build_object('ok', true, 'rows', v_rows,
    'commission_percent', public.billing_setting_int('monetization.commission_rate_percent', 10));
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_marketplace_queue(p_scope text DEFAULT 'products')
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  v_rows jsonb;
BEGIN
  PERFORM set_config('keleshek.internal_billing', 'on', true);
  PERFORM public.require_admin('marketplace_moderate');

  IF p_scope = 'applications' THEN
    SELECT coalesce(jsonb_agg(jsonb_build_object(
        'user_id', t.user_id, 'name', pr.full_name, 'email', pr.email,
        'headline', t.headline, 'specialty', t.specialty, 'bio', t.bio,
        'experience_years', t.experience_years, 'hourly_rate', t.hourly_rate,
        'university', t.university, 'position', t.position, 'applied_at', t.applied_at,
        'is_verified', t.is_verified, 'application_status', t.application_status
      ) ORDER BY t.applied_at DESC NULLS LAST), '[]'::jsonb) INTO v_rows
    FROM public.teacher_profiles t
    JOIN public.profiles pr ON pr.id = t.user_id
    WHERE coalesce(t.application_status, 'none') = 'pending';
    RETURN jsonb_build_object('ok', true, 'rows', v_rows);
  END IF;

  SELECT coalesce(jsonb_agg(row_to_json(q)::jsonb ORDER BY q.created_at DESC), '[]'::jsonb) INTO v_rows
  FROM (
    SELECT mp.id, mp.teacher_id, mp.kind, mp.title, mp.summary, mp.price_uzs, mp.status,
           mp.moderation_status, mp.sales_count, mp.course_id, mp.created_at,
           mp.moderation_note AS note, pr.full_name AS teacher_name
      FROM public.marketplace_products mp
      LEFT JOIN public.profiles pr ON pr.id = mp.teacher_id
     WHERE p_scope IS NULL OR p_scope = 'all' OR p_scope = 'products'
        OR (p_scope = 'pending' AND mp.moderation_status = 'unreviewed')
     ORDER BY mp.created_at DESC
     LIMIT 200
  ) q;

  RETURN jsonb_build_object('ok', true, 'rows', v_rows,
    'commission_bps', public.monetization_commission_bps());
END;
$$;

-- ============================================================ ustoz ariza tasdigi
CREATE OR REPLACE FUNCTION public.admin_review_teacher_application(
  p_user_id uuid, p_approve boolean, p_note text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_row public.teacher_profiles%ROWTYPE;
BEGIN
  PERFORM set_config('keleshek.internal_billing', 'on', true);
  PERFORM public.require_admin('marketplace_moderate');

  SELECT * INTO v_row FROM public.teacher_profiles WHERE user_id = p_user_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Ustoz arizasi topilmadi' USING ERRCODE = 'P0002';
  END IF;

  UPDATE public.teacher_profiles
     SET application_status = CASE WHEN p_approve THEN 'approved' ELSE 'rejected' END,
         is_verified = p_approve,
         reviewed_by = v_uid, reviewed_at = now(),
         review_note = left(nullif(p_note,''), 500), updated_at = now()
   WHERE user_id = p_user_id
   RETURNING * INTO v_row;

  IF p_approve THEN
    PERFORM set_config('keleshek.allow_school_bootstrap', 'on', true);
    INSERT INTO public.user_roles (user_id, role) VALUES (p_user_id, 'teacher')
    ON CONFLICT (user_id, role) DO NOTHING;
  END IF;

  PERFORM public.monetization_notify(ARRAY[p_user_id], 'system',
    CASE WHEN p_approve THEN 'Ustozlik arizangiz tasdiqlandi' ELSE 'Arizangiz qaytarildi' END,
    format('%s %s', CASE WHEN p_approve
        THEN 'Endi bozorga mahsulot joylashingiz mumkin.'
        ELSE 'Ariza tasdiqlanmadi.' END, coalesce(nullif(p_note,''), '')),
    '/teacher/dashboard');

  PERFORM public.log_admin_action('teacher_application_reviewed', 'profile', p_user_id,
    jsonb_build_object('approve', p_approve, 'note', p_note, 'by', v_uid));

  RETURN jsonb_build_object('ok', true, 'user_id', p_user_id,
    'application_status', v_row.application_status, 'is_verified', v_row.is_verified);
END;
$$;

-- ==================================================== maktab holatini qo'lda yoqish
-- Oflayn kelishilgan shartnoma: admin 'active' qiladi va litsenziya yaratadi.
CREATE OR REPLACE FUNCTION public.admin_activate_school(
  p_school_id uuid, p_plan_code text DEFAULT 'school_standard', p_days integer DEFAULT 30
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  v_school public.school_accounts%ROWTYPE;
  v_plan public.subscription_plans%ROWTYPE;
  v_sub public.subscriptions%ROWTYPE;
BEGIN
  PERFORM set_config('keleshek.internal_billing', 'on', true);
  PERFORM public.require_admin('school_manage');
  SELECT * INTO v_school FROM public.school_accounts WHERE id = p_school_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Maktab topilmadi' USING ERRCODE = 'P0002';
  END IF;
  SELECT * INTO v_plan FROM public.subscription_plans
   WHERE code = p_plan_code AND kind = 'school';
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Maktab tarif topilmadi: %', p_plan_code USING ERRCODE = 'P0002';
  END IF;

  UPDATE public.school_accounts SET status = 'active', updated_at = now() WHERE id = p_school_id;

  SELECT * INTO v_sub FROM public.subscriptions
   WHERE school_id = p_school_id AND status IN ('trialing','active','past_due')
   ORDER BY current_period_end DESC FOR UPDATE;

  IF FOUND THEN
    UPDATE public.subscriptions
       SET status = 'active', plan_code = v_plan.code,
           current_period_end = greatest(now(), current_period_end) + make_interval(days => p_days),
           note = coalesce(note, 'Administrator qo''lda yoqdi'), updated_at = now()
     WHERE id = v_sub.id RETURNING * INTO v_sub;
  ELSE
    INSERT INTO public.subscriptions
      (plan_code, school_id, status, current_period_start, current_period_end, provider, note)
    VALUES (v_plan.code, p_school_id, 'active', now(),
            now() + make_interval(days => p_days), 'manual', 'Administrator qo''lda yoqdi')
    RETURNING * INTO v_sub;
  END IF;

  PERFORM public.log_admin_action('school_verified', 'school_account', p_school_id,
    jsonb_build_object('plan_code', v_plan.code, 'days', p_days, 'subscription_id', v_sub.id));

  RETURN jsonb_build_object('ok', true, 'school_id', p_school_id, 'subscription_id', v_sub.id,
    'plan_code', v_sub.plan_code, 'student_limit', v_plan.student_limit,
    'current_period_end', v_sub.current_period_end);
END;
$$;

COMMENT ON FUNCTION public.admin_transactions(date, date, text, text, integer, integer) IS
  'Pul harakatlari jurnali — hisoblar serverda, filtrlar bilan.';
