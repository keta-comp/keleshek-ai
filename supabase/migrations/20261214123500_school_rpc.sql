-- 20261214123500_school_rpc.sql
-- ---------------------------------------------------------------------------
-- MAKTAB (B2B) QATLAMI: ariza, litsenziya to'lovi, sinflar, taklifnomalar,
-- o'rin (seat) nazorati va maktab holati.
--
-- Maxfiylik: bir maktabning o'quvchilari ro'yxati boshqa maktabga ko'rinmaydi
-- (RLS: school_of(auth.uid()) + platforma admini).
-- O'rin chegarasi: tarifdagi student_limit — bo'sh joy qolmasa taklifnava
-- yaratilmaydi va qo'shilish rad etiladi (maktab administratoriga xabar).
-- ---------------------------------------------------------------------------

-- ------------------------------------------------------------ taklifnomalar
CREATE TABLE IF NOT EXISTS public.school_invites (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id    uuid NOT NULL REFERENCES public.school_accounts(id) ON DELETE CASCADE,
  class_id     uuid REFERENCES public.school_classes(id) ON DELETE SET NULL,
  role         text NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'school_teacher', 'school_admin')),
  email        text,
  phone        text,
  code         text NOT NULL UNIQUE,
  status       text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'revoked')),
  invited_by   uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  accepted_by  uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  expires_at   timestamptz NOT NULL DEFAULT now() + interval '30 days',
  accepted_at  timestamptz,
  created_at   timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS school_invites_school_idx
  ON public.school_invites (school_id, status, created_at DESC);

ALTER TABLE public.school_invites ENABLE ROW LEVEL SECURITY;

CREATE POLICY "school_invites_read_school" ON public.school_invites
  FOR SELECT TO authenticated
  USING (
    public.is_admin()
    OR (school_id = public.school_of(auth.uid())
        AND public.school_role_of(auth.uid()) = 'school_admin')
  );

-- ------------------------------------------------------- yordamchi: maktab chegarasi
CREATE OR REPLACE FUNCTION public.school_seat_limit(p_school_id uuid)
RETURNS integer
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT set_config('keleshek.internal_billing', 'on', true);
  SELECT coalesce(p.student_limit, 0)
    FROM public.subscriptions s
    JOIN public.subscription_plans p ON p.code = s.plan_code
   WHERE s.school_id = p_school_id
     AND s.status IN ('trialing','active','past_due')
     AND p.kind = 'school'
     AND s.current_period_end > now()
   ORDER BY s.current_period_end DESC
   LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.school_student_count(p_school_id uuid)
RETURNS integer
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT set_config('keleshek.internal_billing', 'on', true);
  SELECT count(*)::int FROM public.school_members
   WHERE school_id = p_school_id AND role = 'student';
$$;

CREATE OR REPLACE FUNCTION public.billing_new_invite_code()
RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  v_code text;
BEGIN
  PERFORM set_config('keleshek.internal_billing', 'on', true);
  LOOP
    v_code := upper(substr(md5(random()::text || clock_timestamp()::text), 1, 8));
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.school_invites WHERE code = v_code);
  END LOOP;
  RETURN v_code;
END;
$$;

-- ================================================================== maktab yaratish
-- Maktab administratori ariza qoldiradi: account 'pending', a'zo maktab
-- admini sifatida bog'lanadi, platforma administratorlariga xabar boradi.
CREATE OR REPLACE FUNCTION public.school_create(
  p_name text,
  p_region text DEFAULT NULL,
  p_district text DEFAULT NULL,
  p_contact_name text DEFAULT NULL,
  p_contact_phone text DEFAULT NULL,
  p_contact_email text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  v_uid uuid := public.require_billing_auth();
  v_school public.school_accounts%ROWTYPE;
BEGIN
  PERFORM set_config('keleshek.internal_billing', 'on', true);
  IF length(trim(coalesce(p_name, ''))) < 2 THEN
    RAISE EXCEPTION 'Maktab nomi kamida 2 belgidan iborat bo''lsin';
  END IF;
  IF public.school_of(v_uid) IS NOT NULL THEN
    RAISE EXCEPTION 'Siz allaqachon bir maktabga birikkansiz.';
  END IF;

  INSERT INTO public.school_accounts
    (name, region, district, contact_name, contact_phone, contact_email, status, created_by)
  VALUES
    (trim(p_name), nullif(trim(coalesce(p_region,'')),''), nullif(trim(coalesce(p_district,'')),''),
     nullif(trim(coalesce(p_contact_name,'')),''), nullif(trim(coalesce(p_contact_phone,'')),''),
     lower(nullif(trim(coalesce(p_contact_email,'')),'')), 'pending', v_uid)
  RETURNING * INTO v_school;

  -- Bootstrap bayrog'i: faqat maktab roli uchun o'ziga biriktirishga ruxsat.
  PERFORM set_config('keleshek.allow_school_bootstrap', 'on', true);
  INSERT INTO public.school_members (school_id, user_id, role, added_by)
  VALUES (v_school.id, v_uid, 'school_admin', v_uid);
  INSERT INTO public.user_roles (user_id, role)
  VALUES (v_uid, 'school_admin')
  ON CONFLICT (user_id, role) DO NOTHING;

  PERFORM public.log_user_action('school_created', 'school_account', v_school.id,
    jsonb_build_object('name', v_school.name, 'region', v_school.region));

  PERFORM public.monetization_notify_admins('announcement', 'Yangi maktab ariza berdi',
    format('“%s” maktabi platformaga qo''shilish uchun ariza qoldirdi. Boshqaruv panelidan tekshiring.',
           v_school.name),
    '/admin/dashboard?tab=schools');

  RETURN jsonb_build_object('ok', true, 'school_id', v_school.id, 'status', v_school.status,
    'role', 'school_admin');
END;
$$;

-- ============================================================ maktab to'lovi
CREATE OR REPLACE FUNCTION public.school_checkout_start(
  p_school_id uuid,
  p_plan_code text,
  p_provider text DEFAULT 'payme'
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  v_uid uuid := public.require_billing_auth();
  v_school public.school_accounts%ROWTYPE;
  v_plan public.subscription_plans%ROWTYPE;
  v_existing public.payments%ROWTYPE;
  v_payment public.payments%ROWTYPE;
BEGIN
  PERFORM set_config('keleshek.internal_billing', 'on', true);
  SELECT * INTO v_school FROM public.school_accounts WHERE id = p_school_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Maktab topilmadi' USING ERRCODE = 'P0002';
  END IF;
  -- Uch qiymatli mantiqdan ehtiyot: NOT (false OR NULL) = NULL boʻlib, shu
  -- sabab tekshiruv "oʻtgan" boʻlib qoladi — ya'ni begala odam maktabga toʻlov
  -- boshlay olardi. Uchun coalesce(..., false) bilan aniq boolean qilinadi.
  IF NOT coalesce(public.is_admin() OR (p_school_id = public.school_of(v_uid)
      AND public.school_role_of(v_uid) = 'school_admin'), false) THEN
    RAISE EXCEPTION 'Maktab litsenziyasini faqat shu maktab administratori yoki platforma admini sotib oladi'
      USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_plan FROM public.subscription_plans
   WHERE code = p_plan_code AND kind = 'school' AND is_active;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Maktab tarif topilmadi: %', p_plan_code USING ERRCODE = 'P0002';
  END IF;
  IF v_plan.price_mode = 'contact' THEN
    RETURN jsonb_build_object('ok', false, 'kind', 'contact_required',
      'message', 'Bu tarif uchun narx kelishuv asosida belgilanadi — admin.paneldagi “Maktablar” bo''limiga ariza qoldiring.');
  END IF;

  SELECT * INTO v_existing FROM public.payments
   WHERE status = 'pending'
     AND (metadata ->> 'billing_kind') = 'school_subscription'
     AND (metadata ->> 'school_id') = p_school_id::text
   ORDER BY created_at DESC LIMIT 1;
  IF FOUND THEN
    RETURN jsonb_build_object('ok', true, 'kind', 'pending', 'reused', true,
      'payment_id', v_existing.id, 'amount_uzs', v_existing.amount,
      'plan_code', p_plan_code, 'provider', v_existing.provider);
  END IF;

  INSERT INTO public.payments (user_id, amount, currency, provider, status, is_test, metadata)
  VALUES (v_uid, v_plan.amount_uzs, 'UZS',
          CASE WHEN p_provider IN ('payme','click','uzum') THEN p_provider ELSE 'test' END,
          'pending', true,
          jsonb_build_object('billing_kind', 'school_subscription',
            'plan_code', p_plan_code, 'school_id', p_school_id,
            'school_name', v_school.name, 'period_days', v_plan.billing_period_days,
            'student_limit', v_plan.student_limit))
  RETURNING * INTO v_payment;

  PERFORM public.monetization_notify_admins('announcement', 'Maktab litsenziyasi uchun to''lov kutilmoqda',
    format('“%s” — %s (%s so''m). To''lov tasdig''idan so''ng litsenziya yoqiladi.',
           v_school.name, p_plan_code, v_plan.amount_uzs),
    '/admin/dashboard?tab=schools');

  RETURN jsonb_build_object('ok', true, 'kind', 'pending', 'reused', false,
    'payment_id', v_payment.id, 'amount_uzs', v_payment.amount,
    'plan_code', p_plan_code, 'provider', v_payment.provider,
    'student_limit', v_plan.student_limit);
END;
$$;

-- ==================================================================== sinflar
CREATE OR REPLACE FUNCTION public.school_class_create(p_name text, p_grade smallint DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  v_uid uuid := public.require_billing_auth();
  v_school uuid := public.school_of(v_uid);
  v_id uuid;
BEGIN
  PERFORM set_config('keleshek.internal_billing', 'on', true);
  IF v_school IS NULL OR coalesce(public.school_role_of(v_uid), '') <> 'school_admin' THEN
    RAISE EXCEPTION 'Sinf qo''shishni faqat maktab administratori qila oladi' USING ERRCODE = '42501';
  END IF;
  IF length(trim(coalesce(p_name,''))) < 1 THEN
    RAISE EXCEPTION 'Sinf nomi bo''sh bo''lmasin';
  END IF;

  INSERT INTO public.school_classes (school_id, name, grade, created_by)
  VALUES (v_school, trim(p_name), p_grade, v_uid)
  ON CONFLICT (school_id, lower(name)) DO NOTHING
  RETURNING id INTO v_id;

  IF v_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'kind', 'duplicate', 'message', 'Bunday sinf allaqachon bor');
  END IF;
  RETURN jsonb_build_object('ok', true, 'class_id', v_id);
END;
$$;

-- ================================================================ taklifnava
CREATE OR REPLACE FUNCTION public.school_invite_create(
  p_role text DEFAULT 'student',
  p_class_id uuid DEFAULT NULL,
  p_email text DEFAULT NULL,
  p_phone text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  v_uid uuid := public.require_billing_auth();
  v_school uuid := public.school_of(v_uid);
  v_limit integer;
  v_used integer;
  v_code text;
  v_invite public.school_invites%ROWTYPE;
BEGIN
  PERFORM set_config('keleshek.internal_billing', 'on', true);
  IF v_school IS NULL OR coalesce(public.school_role_of(v_uid), '') <> 'school_admin' THEN
    RAISE EXCEPTION 'Taklifnava yuborishni faqat maktab administratori qila oladi' USING ERRCODE = '42501';
  END IF;
  IF p_role NOT IN ('student','school_teacher','school_admin') THEN
    RAISE EXCEPTION 'Noma''lum maktab roli: %', p_role USING ERRCODE = '22P02';
  END IF;
  IF p_class_id IS NOT NULL AND NOT EXISTS (
      SELECT 1 FROM public.school_classes WHERE id = p_class_id AND school_id = v_school) THEN
    RAISE EXCEPTION 'Bu sinf shu maktabga tegishli emas';
  END IF;

  -- O'rin chegarasi: LIMIT = cheksiz (Enterprise/sozlanmagan).
  v_limit := public.school_seat_limit(v_school);
  v_used := public.school_student_count(v_school);
  IF p_role = 'student' AND v_limit IS NOT NULL AND v_limit > 0 AND v_used >= v_limit THEN
    PERFORM public.monetization_notify(ARRAY[v_uid], 'school_limit_reached',
      'Maktab o''rinlari tugadi',
      format('Faol litsenziyada %s o''rin bor va %s tasi band. Yangilash yoki kengaytirish kerak.',
             v_limit, v_used),
      '/maktab/obuna');
    RETURN jsonb_build_object('ok', false, 'kind', 'limit_reached',
      'limit', v_limit, 'used', v_used,
      'message', 'O''rinlar tugagan — yangi taklifnava yuborib bo''lmaydi.');
  END IF;

  v_code := public.billing_new_invite_code();
  INSERT INTO public.school_invites (school_id, class_id, role, email, phone, code, invited_by)
  VALUES (v_school, p_class_id, p_role, lower(nullif(trim(coalesce(p_email,'')),'')),
          nullif(regexp_replace(coalesce(p_phone,''), '[^0-9+]', '', 'g'), ''), v_code, v_uid)
  RETURNING * INTO v_invite;

  RETURN jsonb_build_object('ok', true, 'code', v_invite.code, 'invite_id', v_invite.id,
    'expires_at', v_invite.expires_at, 'limit', v_limit, 'used', v_used);
END;
$$;

-- O'quvchi kod orqali qo'shiladi. Bu yo'l bilan maktab litsenziyasi uning
-- yagona huquq manbayiga aylanadi (shaxsiy 19 000 so'm undirilmaydi).
CREATE OR REPLACE FUNCTION public.school_join(p_code text)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  v_uid uuid := public.require_billing_auth();
  v_invite public.school_invites%ROWTYPE;
  v_limit integer;
  v_used integer;
  v_school public.school_accounts%ROWTYPE;
BEGIN
  PERFORM set_config('keleshek.internal_billing', 'on', true);
  IF public.school_of(v_uid) IS NOT NULL THEN
    RAISE EXCEPTION 'Siz allaqachon bir maktabga birikkansiz. Chiqish uchun maktab administratoriga murojaat qiling.'
      USING ERRCODE = '23514';
  END IF;

  SELECT * INTO v_invite FROM public.school_invites
   WHERE code = upper(trim(coalesce(p_code,''))) AND status = 'pending' AND expires_at > now()
   FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Taklifnava kodi topilmadi yoki amal qilish muddati tugagan' USING ERRCODE = 'P0002';
  END IF;

  SELECT * INTO v_school FROM public.school_accounts WHERE id = v_invite.school_id FOR UPDATE;
  v_limit := public.school_seat_limit(v_school.id);
  v_used := public.school_student_count(v_school.id);
  IF v_invite.role = 'student' AND v_limit IS NOT NULL AND v_limit > 0 AND v_used >= v_limit THEN
    PERFORM public.monetization_notify(ARRAY[v_invite.invited_by], 'school_limit_reached',
      'Maktab o''rinlari tugadi',
      format('Qo''shilish urinishi rad etildi: %s/%s o''rin band.', v_used, v_limit),
      '/maktab/obuna');
    RAISE EXCEPTION 'Maktab o''rinlari tugagan (%/%). Administrator litsenziyani kengaytirishi kerak.',
      v_used, v_limit USING ERRCODE = '23514';
  END IF;

  INSERT INTO public.school_members (school_id, user_id, role, class_id, added_by)
  VALUES (v_school.id, v_uid, v_invite.role, v_invite.class_id, v_invite.invited_by);

  PERFORM set_config('keleshek.allow_school_bootstrap', 'on', true);
  IF v_invite.role = 'school_admin' THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (v_uid, 'school_admin')
    ON CONFLICT (user_id, role) DO NOTHING;
  ELSIF v_invite.role = 'school_teacher' THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (v_uid, 'school_teacher')
    ON CONFLICT (user_id, role) DO NOTHING;
  END IF;

  UPDATE public.school_invites
     SET status = 'accepted', accepted_by = v_uid, accepted_at = now()
   WHERE id = v_invite.id;

  PERFORM public.log_user_action('school_joined', 'school_account', v_school.id,
    jsonb_build_object('invite_id', v_invite.id, 'role', v_invite.role));

  PERFORM public.monetization_notify(ARRAY[v_uid], 'subscription_started',
    'Maktab litsenziyasiga qo''shildingiz',
    format('“%s” maktabining faol litsenziyasi orqali Premium imkoniyatlari o''chirib qo''yildi. Qo''shimcha to''lov talab qilinmaydi.',
           v_school.name),
    '/dashboard');
  PERFORM public.monetization_notify(ARRAY[v_invite.invited_by], 'system',
    'Yangi o''quvchi qo''shildi',
    format('Kod orqali qo''shilish: %s/%s o''rin band.', public.school_student_count(v_school.id),
           coalesce(v_limit::text, '∞')),
    '/maktab/obuna');

  RETURN jsonb_build_object('ok', true, 'school_id', v_school.id, 'school_name', v_school.name,
    'role', v_invite.role, 'class_id', v_invite.class_id);
END;
$$;

-- Maktab holati — /maktab/obuna sahifasi uchun yagona manba.
CREATE OR REPLACE FUNCTION public.school_subscription_state()
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  v_uid uuid := public.require_billing_auth();
  v_school uuid := public.school_of(v_uid);
  v_acc public.school_accounts%ROWTYPE;
  v_sub public.subscriptions%ROWTYPE;
  v_plan public.subscription_plans%ROWTYPE;
  v_classes jsonb;
  v_invites jsonb;
  v_invoices jsonb;
BEGIN
  PERFORM set_config('keleshek.internal_billing', 'on', true);
  IF v_school IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'kind', 'no_school');
  END IF;
  IF coalesce(public.school_role_of(v_uid), '') <> 'school_admin' AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Bu ma''lumotni faqat maktab administratori ko''radi' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_acc FROM public.school_accounts WHERE id = v_school;
  SELECT * INTO v_sub FROM public.subscriptions
   WHERE school_id = v_school AND status IN ('trialing','active','past_due','canceled','expired')
   ORDER BY current_period_end DESC LIMIT 1;
  IF v_sub.id IS NOT NULL THEN
    SELECT * INTO v_plan FROM public.subscription_plans WHERE code = v_sub.plan_code;
  END IF;

  SELECT coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name, 'grade', c.grade,
             'students', (SELECT count(*)::int FROM public.school_members m WHERE m.class_id = c.id))
             ORDER BY c.name), '[]'::jsonb)
    INTO v_classes FROM public.school_classes c WHERE c.school_id = v_school;

  SELECT coalesce(jsonb_agg(jsonb_build_object('id', i.id, 'code', i.code, 'role', i.role,
             'email', i.email, 'status', i.status, 'created_at', i.created_at, 'expires_at', i.expires_at)
             ORDER BY i.created_at DESC), '[]'::jsonb)
    INTO v_invites FROM (
      SELECT * FROM public.school_invites WHERE school_id = v_school ORDER BY created_at DESC LIMIT 40
    ) i;

  SELECT coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'amount_uzs', p.amount, 'status', p.status,
             'provider', p.provider, 'created_at', p.created_at, 'plan_code', p.metadata ->> 'plan_code')
             ORDER BY p.created_at DESC), '[]'::jsonb)
    INTO v_invoices FROM (
      SELECT * FROM public.payments
       WHERE (metadata ->> 'billing_kind') = 'school_subscription'
         AND (metadata ->> 'school_id') = v_school::text
       ORDER BY created_at DESC LIMIT 12
    ) p;

  RETURN jsonb_build_object(
    'ok', true,
    'school', jsonb_build_object('id', v_acc.id, 'name', v_acc.name, 'status', v_acc.status,
      'region', v_acc.region, 'district', v_acc.district, 'created_at', v_acc.created_at),
    'plan', CASE WHEN v_plan.code IS NULL THEN NULL ELSE jsonb_build_object(
      'code', v_plan.code, 'amount_uzs', v_plan.amount_uzs, 'student_limit', v_plan.student_limit,
      'billing_period_days', v_plan.billing_period_days) END,
    'subscription', CASE WHEN v_sub.id IS NULL THEN NULL ELSE jsonb_build_object(
      'id', v_sub.id, 'status', v_sub.status, 'plan_code', v_sub.plan_code,
      'current_period_start', v_sub.current_period_start, 'current_period_end', v_sub.current_period_end,
      'days_left', greatest(0, ceiling(extract(epoch FROM (v_sub.current_period_end - now())) / 86400)::int),
      'cancel_at_period_end', v_sub.cancel_at_period_end, 'auto_renew', v_sub.auto_renew) END,
    'seats', jsonb_build_object('used', public.school_student_count(v_school),
      'limit', v_plan.student_limit, 'role', public.school_role_of(v_uid)),
    'classes', v_classes, 'invites', v_invites, 'invoices', v_invoices
  );
END;
$$;

COMMENT ON FUNCTION public.school_join(text) IS
  'Kod orqali qo''shilishda o''rin chegarasi DB tranzaksiyasida tekshiriladi.';
