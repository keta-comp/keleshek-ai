-- ============================================================================
-- KELESHEK AI — Faza 7: admin panelining server tomoni
-- ============================================================================
-- Master prompt talabi: "Every administrative action must be authorized on the
-- backend, not only hidden in the UI."
--
-- Lokal stackda `bootstrap.sql` har ishga tushishda ALL TABLES/FUNCTIONS'ni
-- qayta GRANT qiladi (local-stack/bootstrap.sql:183), shuning uchun obyekt
-- huquqlari bu yerda himoya EMAS. Yagona barqaror mexanizm — funksiyaning O'ZI
-- rolni tekshiradi. Quyidagi har bir muhim funksiya `require_admin()` bilan
-- boshlanadi; UI'da tugmani yashirish faqat qulaylik.
--
-- Rol ma'lumoti ham serverdan olinadi: `public.is_admin()` → user_roles.
-- profiles.role — aksidir (sync_profile_role triggeri), ishonch manbasi emas.

-- ------------------------------------------------------------ 1. imkoniyatlar
-- Oddiy admin va super_admin chegarasi. Yangi amal qo'shilsa — shu ro'yxatga.
CREATE OR REPLACE FUNCTION public.admin_can(p_action text)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT CASE
    -- Super admin: hammasi.
    WHEN public.is_super_admin() THEN true
    -- Admin emas: hech narsa.
    WHEN NOT public.is_admin() THEN false
    -- Oddiy admin: kontent va moderatsiya, lekin hisoblar/pullar/AI sozlamalari emas.
    ELSE p_action IN (
      'view', 'moderate_course', 'catalog_write', 'question_write', 'category_write',
      'announce', 'review_moderate', 'export'
    )
  END;
$$;

CREATE OR REPLACE FUNCTION public.require_admin(p_action text)
RETURNS void
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NOT public.admin_can(p_action) THEN
    RAISE EXCEPTION 'Bu amal uchun ruxsat yetarli emas: %', p_action
      USING ERRCODE = '42501';
  END IF;
END;
$$;

-- ------------------------------------------------------- 2. admin jurnali
CREATE OR REPLACE FUNCTION public.log_admin_action(
  p_action text,
  p_entity_type text,
  p_entity_id uuid,
  p_metadata jsonb DEFAULT '{}'::jsonb
)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  INSERT INTO public.activity_logs (actor_id, action, entity_type, entity_id, metadata)
  VALUES (auth.uid(), p_action, p_entity_type, p_entity_id, coalesce(p_metadata, '{}'::jsonb));
END;
$$;

-- ------------------------------------------------------- 3. hisob holati ustuni
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS deactivated_at timestamptz,
  ADD COLUMN IF NOT EXISTS deactivated_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS deactivation_reason text;

-- Foydalanuvchi faolligini faqat admin o'zgartiradi — xuddi rol kabi, policy'da
-- emas triggerda: profiles_update_own o'z qatorini to'liq yozishga ruxsat beradi.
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
    RAISE EXCEPTION 'Rol o''zgartirishga ruxsat yo''q' USING ERRCODE = '42501';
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

-- Bloklangan hisob ommaviy ro'yxatlarda (ustozlar/mentorlar) ko'rinmaydi.
CREATE OR REPLACE VIEW public.public_profiles AS
  SELECT
    p.id,
    p.full_name,
    p.avatar_url,
    p.role,
    t.headline,
    t.specialty,
    t.bio,
    t.experience_years,
    t.rating,
    t.review_count
  FROM public.profiles p
  LEFT JOIN public.teacher_profiles t ON t.user_id = p.id
  WHERE p.role IN ('teacher', 'mentor', 'admin', 'super_admin')
    AND p.is_active;

-- --------------------------------------------------- 4. kurs moderatsiyasi ustunlari
ALTER TABLE public.courses
  ADD COLUMN IF NOT EXISTS moderation_status text NOT NULL DEFAULT 'unreviewed'
    CHECK (moderation_status IN ('unreviewed','approved','rejected')),
  ADD COLUMN IF NOT EXISTS moderated_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS moderated_at timestamptz,
  ADD COLUMN IF NOT EXISTS moderation_note text;

-- Ustoz kursni e'lon qilsa — qayta ko'rib chiqilishi kerak bo'ladi.
CREATE OR REPLACE FUNCTION public.reset_moderation_on_publish()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  -- Admin o'zi tasdiqlayotgan paytda trigger qarorni bekor qilmaydi.
  IF auth.uid() IS NOT NULL AND public.is_admin() THEN
    RETURN NEW;
  END IF;
  IF NEW.status <> 'published' THEN
    NEW.moderation_status := 'unreviewed';
    NEW.moderated_at := NULL;
    NEW.moderated_by := NULL;
  ELSIF OLD.status <> 'published' THEN
    NEW.moderation_status := 'unreviewed';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS courses_reset_moderation ON public.courses;
CREATE TRIGGER courses_reset_moderation
  BEFORE UPDATE OF status ON public.courses
  FOR EACH ROW EXECUTE FUNCTION public.reset_moderation_on_publish();

-- --------------------------------------- 5. e'lon funksiyalaridagi teshikni yopish
-- Oldin: notify_users/notify_all_users SECURITY DEFINER bo'lib, ichida rol
-- tekshiruvi yo'q edi — ISTALGAN autentifikatsiyalangan foydalanuvchi butun
-- platformaga xabar yubora olardi.
CREATE OR REPLACE FUNCTION public.notify_users(
  p_user_ids uuid[],
  p_kind text,
  p_title text,
  p_body text DEFAULT NULL,
  p_action_url text DEFAULT NULL
)
RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_count integer;
BEGIN
  PERFORM public.require_admin('announce');
  IF p_kind NOT IN ('welcome','roadmap','course','lesson','announcement','payment','system') THEN
    RAISE EXCEPTION 'Nomaʼlum bildirishnoma turi: %', p_kind USING ERRCODE = '22023';
  END IF;
  IF nullif(trim(coalesce(p_title, '')), '') IS NULL THEN
    RAISE EXCEPTION 'Sarlavha bo''sh bo''lmasin' USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.notifications (user_id, kind, title, body, action_url)
  SELECT u, p_kind, left(trim(p_title), 160),
         left(nullif(trim(coalesce(p_body, '')), ''), 2000), p_action_url
    FROM unnest(coalesce(p_user_ids, '{}'::uuid[])) AS u
   WHERE EXISTS (SELECT 1 FROM public.profiles pr WHERE pr.id = u AND pr.is_active)
     AND u <> auth.uid();

  GET DIAGNOSTICS v_count = ROW_COUNT;
  PERFORM public.log_admin_action('notify_users', 'notification', NULL,
    jsonb_build_object('kind', p_kind, 'title', p_title, 'sent', v_count));
  RETURN v_count;
END;
$$;

CREATE OR REPLACE FUNCTION public.notify_all_users(
  p_kind text,
  p_title text,
  p_body text DEFAULT NULL,
  p_action_url text DEFAULT NULL
)
RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_ids uuid[];
BEGIN
  PERFORM public.require_admin('announce');
  SELECT array_agg(id) INTO v_ids FROM public.profiles WHERE is_active;
  IF v_ids IS NULL OR array_length(v_ids, 1) IS NULL THEN
    RETURN 0;
  END IF;
  RETURN public.notify_users(v_ids, p_kind, p_title, p_body, p_action_url);
END;
$$;

-- Admin UI uchun qulay: qabul qiluvchilarni server o'zi tanlaydi (ro'yxatni
-- mijozga yuborish shaxsiy ma'lumotni ochadi).
CREATE OR REPLACE FUNCTION public.admin_announce(
  p_title text,
  p_body text,
  p_scope text DEFAULT 'all'
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_ids uuid[];
  v_sent integer;
BEGIN
  PERFORM public.require_admin('announce');
  IF p_scope NOT IN ('all','students','teachers','mentors','parents') THEN
    RAISE EXCEPTION 'Nomaʼlum qamrov: %', p_scope USING ERRCODE = '22023';
  END IF;

  SELECT array_agg(id) INTO v_ids
    FROM public.profiles
   WHERE is_active
     AND (p_scope = 'all' OR role = CASE p_scope
             WHEN 'students' THEN 'student'
             WHEN 'teachers' THEN 'teacher'
             WHEN 'mentors'  THEN 'mentor'
             ELSE 'parent' END);

  IF v_ids IS NULL OR array_length(v_ids, 1) IS NULL THEN
    RETURN jsonb_build_object('sent', 0, 'scope', p_scope, 'note', 'mos foydalanuvchi topilmadi');
  END IF;

  v_sent := public.notify_users(v_ids, 'announcement', p_title, p_body, NULL);
  PERFORM public.log_admin_action('announce', 'notification', NULL,
    jsonb_build_object('scope', p_scope, 'sent', v_sent, 'title', p_title));
  RETURN jsonb_build_object('sent', v_sent, 'scope', p_scope);
END;
$$;

-- -------------------------------------------------- 6. hisob boshqaruvi (RPC)
CREATE OR REPLACE FUNCTION public.admin_set_user_active(
  p_user_id uuid,
  p_active boolean,
  p_reason text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_profile public.profiles%ROWTYPE;
BEGIN
  PERFORM public.require_admin('user_activate');
  IF p_user_id = auth.uid() THEN
    RAISE EXCEPTION 'O''z hisobingizni bloklay olmaysiz' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_profile FROM public.profiles WHERE id = p_user_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Foydalanuvchi topilmadi' USING ERRCODE = 'P0002';
  END IF;

  UPDATE public.profiles
     SET is_active = p_active,
         deactivated_at = CASE WHEN p_active THEN NULL ELSE now() END,
         deactivated_by = CASE WHEN p_active THEN NULL ELSE auth.uid() END,
         deactivation_reason = CASE WHEN p_active THEN NULL
           ELSE left(nullif(trim(coalesce(p_reason, '')), ''), 500) END
   WHERE id = p_user_id;

  -- Sababni foydalanuvchiga ham yozamiz — "nega ishlamayapti" savoli
  -- qorong'ida qolmasin.
  INSERT INTO public.notifications (user_id, kind, title, body)
  VALUES (
    p_user_id, 'system',
    CASE WHEN p_active THEN 'Hisobingiz faollashtirildi' ELSE 'Hisobingiz vaqtinchalik to''xtatildi' END,
    coalesce(nullif(trim(coalesce(p_reason, '')), ''),
             CASE WHEN p_active THEN 'Administrator qayta yoqdi.'
                  ELSE 'Administrator bilan bog''laning.' END)
  );

  PERFORM public.log_admin_action(
    CASE WHEN p_active THEN 'user_activate' ELSE 'user_deactivate' END,
    'profile', p_user_id,
    jsonb_build_object('reason', p_reason, 'previous', v_profile.is_active, 'role', v_profile.role)
  );

  RETURN jsonb_build_object('id', p_user_id, 'is_active', p_active);
END;
$$;

-- Rol berish/olish. user_roles_guard triggeri qoidani allaqachon qo'llaydi
-- (admin rolini faqat super_admin beradi); bu funksiya ustiga jurnal qo'shadi.
CREATE OR REPLACE FUNCTION public.admin_set_user_role(
  p_user_id uuid,
  p_role text,
  p_grant boolean
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  PERFORM public.require_admin('role_manage');
  IF p_role NOT IN ('student','teacher','mentor','admin','super_admin','parent') THEN
    RAISE EXCEPTION 'Nomaʼlum rol: %', p_role USING ERRCODE = '22023';
  END IF;
  IF p_user_id = auth.uid() THEN
    RAISE EXCEPTION 'O''z rolingizni o''zgartira olmaysiz' USING ERRCODE = '42501';
  END IF;

  IF p_grant THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (p_user_id, p_role)
      ON CONFLICT (user_id, role) DO NOTHING;
  ELSE
    DELETE FROM public.user_roles WHERE user_id = p_user_id AND role = p_role;
  END IF;

  PERFORM public.log_admin_action(
    CASE WHEN p_grant THEN 'role_grant' ELSE 'role_revoke' END,
    'profile', p_user_id,
    jsonb_build_object('role', p_role, 'primary', public.primary_role(p_user_id))
  );

  RETURN jsonb_build_object('id', p_user_id, 'role', public.primary_role(p_user_id));
END;
$$;

-- Hisobni o'chirish — qaytarib bo'lmaydigan amal.
-- Eslatma: real Supabase'da foydalanuvchini GoTrue admin API orqali
-- (DELETE /auth/v1/admin/users/:id) o'chirish kerak; lokal stackda auth.users
-- shu bazadagi jadval, shuning uchun to'g'ridan-to'g'ri o'chiriladi.
CREATE OR REPLACE FUNCTION public.admin_delete_user(p_user_id uuid)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_other_super integer;
  v_meta jsonb;
BEGIN
  PERFORM public.require_admin('user_delete');
  IF p_user_id = auth.uid() THEN
    RAISE EXCEPTION 'O''z hisobingizni o''chira olmaysiz' USING ERRCODE = '42501';
  END IF;

  SELECT count(*) INTO v_other_super
    FROM public.user_roles WHERE role = 'super_admin' AND user_id <> p_user_id;
  IF public.has_role(p_user_id, 'super_admin') AND v_other_super = 0 THEN
    RAISE EXCEPTION 'Oxirgi super_admin o''chirilmaydi' USING ERRCODE = '42501';
  END IF;

  SELECT jsonb_build_object('email', email, 'role', role) INTO v_meta
    FROM public.profiles WHERE id = p_user_id;
  IF v_meta IS NULL THEN
    RAISE EXCEPTION 'Foydalanuvchi topilmadi' USING ERRCODE = 'P0002';
  END IF;

  PERFORM public.log_admin_action('user_delete', 'profile', p_user_id, v_meta);

  DELETE FROM public.profiles WHERE id = p_user_id;   -- RLS: profiles_delete_admin
  DELETE FROM auth.users WHERE id = p_user_id;        -- qolgan kasqad bog'lanishlar

  RETURN jsonb_build_object('deleted', p_user_id);
END;
$$;

-- ------------------------------------------------- 7. bitta hisobning to'liq rasm
CREATE OR REPLACE FUNCTION public.admin_user_overview(p_user_id uuid)
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v jsonb;
BEGIN
  PERFORM public.require_admin('view');

  SELECT jsonb_build_object(
    'profile', to_jsonb(p),
    'roles', coalesce((SELECT jsonb_agg(ur.role) FROM public.user_roles ur WHERE ur.user_id = p.id), '[]'::jsonb),
    'teacher', (SELECT to_jsonb(t) FROM public.teacher_profiles t WHERE t.user_id = p.id),
    'courses', (SELECT jsonb_build_object('total', count(*), 'published', count(*) FILTER (WHERE status = 'published'))
                  FROM public.courses WHERE teacher_id = p.id),
    'enrollments', (SELECT jsonb_build_object(
                      'total', count(*),
                      'completed', count(*) FILTER (WHERE completed),
                      'avg_progress', round(coalesce(avg(progress), 0)::numeric, 1))
                      FROM public.course_enrollments WHERE user_id = p.id),
    'lessons_done', (SELECT count(*) FROM public.lesson_progress lp WHERE lp.user_id = p.id AND lp.completed),
    'tests', (SELECT jsonb_build_object(
                'attempts', count(*),
                'completed', count(*) FILTER (WHERE status = 'completed'),
                'last_started', max(started_at))
                FROM public.assessment_attempts WHERE user_id = p.id),
    'roadmaps', (SELECT jsonb_build_object('total', count(*), 'active', count(*) FILTER (WHERE status = 'active'))
                   FROM public.roadmaps WHERE user_id = p.id),
    'payments', (SELECT jsonb_build_object(
                   'count', count(*),
                   'captured', count(*) FILTER (WHERE status = 'captured'),
                   'pending', count(*) FILTER (WHERE status = 'pending'),
                   'test_any', bool_or(is_test))
                   FROM public.payments WHERE user_id = p.id),
    'ai', (SELECT jsonb_build_object(
             'calls', count(*),
             'tokens', coalesce(sum(total_tokens), 0),
             'errors', count(*) FILTER (WHERE status IN ('error','rate_limited')))
             FROM public.ai_usage WHERE user_id = p.id),
    'activity', coalesce((SELECT jsonb_agg(jsonb_build_object('action', a.action, 'at', a.created_at))
             FROM (SELECT action, created_at FROM public.activity_logs
                    WHERE actor_id = p.id ORDER BY created_at DESC LIMIT 8) a), '[]'::jsonb)
  ) INTO v
  FROM public.profiles p WHERE p.id = p_user_id;

  IF v IS NULL THEN
    RAISE EXCEPTION 'Foydalanuvchi topilmadi' USING ERRCODE = 'P0002';
  END IF;
  RETURN v;
END;
$$;

-- ---------------------------------------------------------- 8. platform statistikasi
-- Barcha raqamlar haqiqiy bazadan. Bo'sh platforma — 0 ko'rsatadi; bu ham
-- to'g'ri javob (soxta "o'sish" ko'rsatilmaydi).
CREATE OR REPLACE FUNCTION public.admin_stats()
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v jsonb;
BEGIN
  PERFORM public.require_admin('view');

  SELECT jsonb_build_object(
    'users', (SELECT jsonb_build_object(
        'total', count(*),
        'active', count(*) FILTER (WHERE is_active),
        'blocked', count(*) FILTER (WHERE NOT is_active),
        'by_role', coalesce((SELECT jsonb_object_agg(role, n) FROM
            (SELECT role, count(*)::int AS n FROM public.profiles GROUP BY role) r), '{}'::jsonb),
        'new_7d', count(*) FILTER (WHERE created_at >= now() - interval '7 days'),
        'new_30d', count(*) FILTER (WHERE created_at >= now() - interval '30 days')
      ) FROM public.profiles),
    'onboarding', (SELECT jsonb_build_object(
        'completed', count(*) FILTER (WHERE onboarding_completed),
        'in_progress', count(*) FILTER (WHERE NOT onboarding_completed AND role = 'student')
      ) FROM public.profiles),
    'courses', (SELECT jsonb_build_object(
        'total', count(*),
        'by_status', coalesce((SELECT jsonb_object_agg(status, n) FROM
            (SELECT status, count(*)::int AS n FROM public.courses GROUP BY status) s), '{}'::jsonb),
        'pending_review', count(*) FILTER (WHERE moderation_status = 'unreviewed' AND status = 'published'),
        'rejected', count(*) FILTER (WHERE moderation_status = 'rejected'),
        'teachers', (SELECT count(DISTINCT teacher_id)::int FROM public.courses)
      ) FROM public.courses),
    'enrollments', (SELECT jsonb_build_object(
        'total', count(*),
        'completed', count(*) FILTER (WHERE completed),
        'avg_progress', round(coalesce(avg(progress), 0)::numeric, 1)
      ) FROM public.course_enrollments),
    'tests', (SELECT jsonb_build_object(
        'attempts', count(*),
        'completed', count(*) FILTER (WHERE status = 'completed'),
        'active_questions', (SELECT count(*)::int FROM public.assessment_questions WHERE is_active)
      ) FROM public.assessment_attempts),
    'catalog', (SELECT jsonb_build_object(
        'universities', (SELECT count(*)::int FROM public.universities),
        'universities_unverified', (SELECT count(*)::int FROM public.universities WHERE verification_status <> 'verified'),
        'programs', (SELECT count(*)::int FROM public.university_programs),
        'careers', (SELECT count(*)::int FROM public.careers),
        'careers_unverified', (SELECT count(*)::int FROM public.careers WHERE verification_status <> 'verified')
      )),
    'payments', (SELECT jsonb_build_object(
        'count', count(*),
        'captured_count', count(*) FILTER (WHERE status = 'captured'),
        'pending_count', count(*) FILTER (WHERE status = 'pending'),
        'refunded_count', count(*) FILTER (WHERE status = 'refunded'),
        'captured_total', coalesce(sum(amount) FILTER (WHERE status = 'captured'), 0),
        -- Test to'lovi haqiqiy tushum emas: alohida sanaladi.
        'test_count', count(*) FILTER (WHERE is_test),
        'verified_total', coalesce(sum(amount) FILTER (WHERE status = 'captured' AND NOT is_test), 0)
      ) FROM public.payments),
    'ai', (SELECT jsonb_build_object(
        'calls_30d', count(*) FILTER (WHERE created_at >= now() - interval '30 days'),
        'tokens_30d', coalesce(sum(total_tokens) FILTER (WHERE created_at >= now() - interval '30 days'), 0),
        'errors_30d', count(*) FILTER (WHERE status = 'error' AND created_at >= now() - interval '30 days'),
        'rate_limited_30d', count(*) FILTER (WHERE status = 'rate_limited' AND created_at >= now() - interval '30 days'),
        'avg_latency_ms', round(coalesce(avg(latency_ms) FILTER (WHERE status = 'ok'), 0)::numeric, 0)
      ) FROM public.ai_usage),
    'notifications', (SELECT jsonb_build_object(
        'total', count(*), 'unread', count(*) FILTER (WHERE NOT is_read)
      ) FROM public.notifications),
    'generated_at', now()
  ) INTO v;

  RETURN v;
END;
$$;

-- ---------------------------------------------------------------- 9. hisobotlar
CREATE OR REPLACE FUNCTION public.admin_reports(p_days integer)
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_from date := current_date - coalesce(p_days, 30)::int;
  v jsonb;
BEGIN
  PERFORM public.require_admin('view');

  SELECT jsonb_build_object(
    'range_days', coalesce(p_days, 30),
    'signups', coalesce((SELECT jsonb_agg(jsonb_build_object('day', d, 'n', n) ORDER BY d) FROM (
        SELECT created_at::date AS d, count(*)::int AS n
          FROM public.profiles WHERE created_at::date >= v_from GROUP BY 1
      ) x), '[]'::jsonb),
    'daily_activity', coalesce((SELECT jsonb_agg(jsonb_build_object(
        'day', d, 'signups', s, 'tests_started', ts, 'tests_done', td, 'ai', ai) ORDER BY d) FROM (
        SELECT day::date AS d,
          (SELECT count(*)::int FROM public.profiles p WHERE p.created_at::date = day::date) AS s,
          (SELECT count(*)::int FROM public.assessment_attempts a WHERE a.started_at::date = day::date) AS ts,
          (SELECT count(*)::int FROM public.assessment_attempts a WHERE a.completed_at::date = day::date) AS td,
          (SELECT count(*)::int FROM public.ai_usage u WHERE u.created_at::date = day::date) AS ai
        FROM generate_series(v_from::timestamp, current_date::timestamp, interval '1 day') AS day
      ) y), '[]'::jsonb),
    'test_funnel', (SELECT jsonb_build_object(
        'started', count(*),
        'answered_any', count(*) FILTER (WHERE answered_count > 0),
        'completed', count(*) FILTER (WHERE status = 'completed')
      ) FROM public.assessment_attempts),
    'top_careers', coalesce((SELECT jsonb_agg(jsonb_build_object('career', c, 'n', n) ORDER BY n DESC) FROM (
        SELECT unnest(top_careers) AS c, count(*)::int AS n
          FROM public.assessment_results GROUP BY 1 ORDER BY 2 DESC LIMIT 8
      ) t), '[]'::jsonb),
    'domains', coalesce((SELECT jsonb_agg(jsonb_build_object('domain', k, 'avg', av) ORDER BY av DESC) FROM (
        SELECT key AS k, round(avg((value)::numeric)::numeric, 1) AS av
          FROM public.assessment_results, jsonb_each(domain_scores)
         GROUP BY key
      ) d), '[]'::jsonb),
    'regions', coalesce((SELECT jsonb_agg(jsonb_build_object('region', r, 'n', n) ORDER BY n DESC) FROM (
        SELECT coalesce(nullif(trim(region), ''), 'ko''rsatilmagan') AS r, count(*)::int AS n
          FROM public.profiles GROUP BY 1 ORDER BY 2 DESC LIMIT 10
      ) g), '[]'::jsonb),
    'course_performance', coalesce((SELECT jsonb_agg(to_json(x)::jsonb ORDER BY x.enrollments DESC) FROM (
        SELECT c.id, c.title, c.status, c.moderation_status, c.price, c.is_free,
               (SELECT count(*)::int FROM public.course_enrollments e WHERE e.course_id = c.id) AS enrollments,
               (SELECT round(coalesce(avg(e.progress), 0)::numeric, 1) FROM public.course_enrollments e WHERE e.course_id = c.id) AS avg_progress,
               (SELECT count(*)::int FROM public.course_enrollments e WHERE e.course_id = c.id AND e.completed) AS finished
        FROM public.courses c ORDER BY enrollments DESC LIMIT 10
      ) x), '[]'::jsonb),
    'ai_by_function', coalesce((SELECT jsonb_agg(jsonb_build_object('fn', f, 'n', n, 'tokens', tk) ORDER BY n DESC) FROM (
        SELECT function_name AS f, count(*)::int AS n, coalesce(sum(total_tokens), 0)::int AS tk
          FROM public.ai_usage WHERE created_at::date >= v_from GROUP BY 1 ORDER BY 2 DESC LIMIT 10
      ) a), '[]'::jsonb)
  ) INTO v;

  RETURN v;
END;
$$;

-- ------------------------------------------------------------- 10. moderatsiya RPC
CREATE OR REPLACE FUNCTION public.admin_moderate_course(
  p_course_id uuid,
  p_decision text,
  p_note text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v public.courses%ROWTYPE;
  v_note text := left(nullif(trim(coalesce(p_note, '')), ''), 500);
BEGIN
  PERFORM public.require_admin('moderate_course');
  IF p_decision NOT IN ('approve','reject','restore') THEN
    RAISE EXCEPTION 'Nomaʼlum qaror: %', p_decision USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v FROM public.courses WHERE id = p_course_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Kurs topilmadi' USING ERRCODE = 'P0002';
  END IF;

  IF p_decision = 'approve' THEN
    UPDATE public.courses
       SET status = 'published',
           published_at = coalesce(published_at, now()),
           moderation_status = 'approved',
           moderated_by = auth.uid(),
           moderated_at = now(),
           moderation_note = v_note
     WHERE id = p_course_id;
    INSERT INTO public.notifications (user_id, kind, title, body, action_url)
    VALUES (v.teacher_id, 'course', 'Kursingiz tasdiqlandi', v.title, '/teacher/dashboard?tab=courses');
  ELSIF p_decision = 'reject' THEN
    UPDATE public.courses
       SET moderation_status = 'rejected',
           moderated_by = auth.uid(),
           moderated_at = now(),
           moderation_note = v_note,
           status = 'archived'
     WHERE id = p_course_id;
    INSERT INTO public.notifications (user_id, kind, title, body, action_url)
    VALUES (v.teacher_id, 'course', 'Kursingiz koʻrib chiqilmadi',
            v.title || ' — ' || coalesce(v_note, 'Batafsil maʼlumot uchun administrator bilan bogʻlaning.'),
            '/teacher/dashboard?tab=courses');
  ELSE
    UPDATE public.courses
       SET moderation_status = 'unreviewed', moderated_by = NULL, moderated_at = NULL, moderation_note = NULL
     WHERE id = p_course_id;
  END IF;

  PERFORM public.log_admin_action('course_' || p_decision, 'course', p_course_id,
    jsonb_build_object('title', v.title, 'previous', v.status || '/' || v.moderation_status, 'note', v_note));

  RETURN jsonb_build_object('id', p_course_id, 'decision', p_decision);
END;
$$;

-- ------------------------------------------------------ 11. sharhlar (kontent)
-- course_reviews'da DELETE policy'si yo'q — admin o'chirishi faqat shu
-- orqali, reyting qayta hisoblanadi.
CREATE OR REPLACE FUNCTION public.admin_remove_review(p_review_id uuid, p_reason text)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v public.course_reviews%ROWTYPE;
BEGIN
  PERFORM public.require_admin('review_moderate');
  SELECT * INTO v FROM public.course_reviews WHERE id = p_review_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Sharh topilmadi' USING ERRCODE = 'P0002';
  END IF;

  DELETE FROM public.course_reviews WHERE id = p_review_id;

  UPDATE public.courses c
     SET rating = coalesce(round(avg(r.rating)::numeric, 2), 0),
         review_count = count(r.id)::int
    FROM public.course_reviews r
   WHERE r.course_id = v.course_id AND c.id = v.course_id;

  -- Oxirgi sharh o'chirilsa: hisoblangan qiymatni nolga qaytaramiz.
  UPDATE public.courses SET rating = 0, review_count = 0
   WHERE id = v.course_id
     AND NOT EXISTS (SELECT 1 FROM public.course_reviews WHERE course_id = v.course_id);

  PERFORM public.log_admin_action('review_remove', 'course_review', p_review_id,
    jsonb_build_object('course_id', v.course_id, 'author', v.user_id, 'reason', p_reason));

  RETURN jsonb_build_object('removed', p_review_id, 'course_id', v.course_id);
END;
$$;

-- Ustoz/mentor profilini tasdiqlash — ommaviy "verified" belgisi.
CREATE OR REPLACE FUNCTION public.admin_set_teacher_verified(p_user_id uuid, p_verified boolean, p_note text)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  PERFORM public.require_admin('moderate_course');
  UPDATE public.teacher_profiles
     SET is_verified = p_verified, updated_at = now()
   WHERE user_id = p_user_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Ustoz profili topilmadi' USING ERRCODE = 'P0002';
  END IF;

  INSERT INTO public.notifications (user_id, kind, title, body)
  VALUES (p_user_id, 'system',
          CASE WHEN p_verified THEN 'Profilingiz tasdiqlandi' ELSE 'Tasdiqlash belgisi olib tashlandi' END,
          coalesce(nullif(trim(coalesce(p_note, '')), ''), 'Administrator qarori.'));

  PERFORM public.log_admin_action(
    CASE WHEN p_verified THEN 'teacher_verify' ELSE 'teacher_unverify' END,
    'profile', p_user_id, jsonb_build_object('note', p_note));

  RETURN jsonb_build_object('id', p_user_id, 'is_verified', p_verified);
END;
$$;

-- ------------------------------------------------------------- 12. to'lovlar
CREATE OR REPLACE FUNCTION public.admin_verify_payment(
  p_payment_id uuid,
  p_status text,
  p_note text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v public.payments%ROWTYPE;
  v_note text := left(nullif(trim(coalesce(p_note, '')), ''), 500);
BEGIN
  PERFORM public.require_admin('payment_verify');
  IF p_status NOT IN ('pending','authorized','captured','failed','refunded','cancelled') THEN
    RAISE EXCEPTION 'Nomaʼlum to''lov holati: %', p_status USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v FROM public.payments WHERE id = p_payment_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'To''lov topilmadi' USING ERRCODE = 'P0002';
  END IF;

  -- Tasdiqlash demo uchun emas: provayder ID'siz "captured" faqat qo'lda
  -- kiritilgan (manual) to'lovda mumkin.
  IF p_status = 'captured' AND v.provider_payment_id IS NULL AND v.provider <> 'manual' THEN
    RAISE EXCEPTION 'Provayder to''lov ID''sisiz to''lovni tugallangan deb belgilab bo''lmaydi'
      USING ERRCODE = '42501';
  END IF;

  UPDATE public.payments
     SET status = p_status,
         verified_at = CASE WHEN p_status IN ('captured','failed','refunded') THEN now() ELSE NULL END,
         verified_by = auth.uid(),
         is_test = CASE WHEN v.provider = 'manual' THEN false ELSE v.is_test END,
         failure_reason = v_note,
         updated_at = now()
   WHERE id = p_payment_id;

  -- Kurs kirishi faqat tugallangan to'lovda ochiladi.
  IF v.enrollment_id IS NOT NULL THEN
    UPDATE public.course_enrollments
       SET payment_status = CASE p_status
             WHEN 'captured' THEN 'completed'
             WHEN 'refunded' THEN 'refunded'
             ELSE 'pending' END
     WHERE id = v.enrollment_id;
  END IF;

  INSERT INTO public.notifications (user_id, kind, title, body)
  VALUES (v.user_id, 'payment',
          CASE p_status
            WHEN 'captured' THEN 'To''lov tasdiqlandi'
            WHEN 'refunded' THEN 'To''lov qaytarildi'
            WHEN 'failed' THEN 'To''lov bajarilmadi'
            ELSE 'To''lov holati yangilandi' END,
          coalesce(v_note, 'Holat: ' || p_status));

  PERFORM public.log_admin_action('payment_' || p_status, 'payment', p_payment_id,
    jsonb_build_object('previous', v.status, 'amount', v.amount, 'provider', v.provider, 'note', v_note));

  RETURN jsonb_build_object('id', p_payment_id, 'status', p_status);
END;
$$;

-- ---------------------------------------------------------- 13. platform sozlari
-- Maxfiy kalitlar bu yerda SAQLANMAYDI (faqat Edge Function environment'ida).
CREATE OR REPLACE FUNCTION public.admin_setting_requires(p_key text)
RETURNS text
LANGUAGE sql STABLE
AS $$
  SELECT CASE
    WHEN p_key LIKE 'ai.%' OR p_key LIKE 'security.%' THEN 'ai_settings'
    ELSE 'settings_write'
  END;
$$;

CREATE OR REPLACE FUNCTION public.admin_set_setting(
  p_key text,
  p_value jsonb,
  p_is_public boolean DEFAULT NULL,
  p_description text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_key text := trim(coalesce(p_key, ''));
  v_desc text := nullif(trim(coalesce(p_description, '')), '');
  v_public boolean;
BEGIN
  PERFORM public.require_admin(public.admin_setting_requires(v_key));
  IF length(v_key) < 2 THEN
    RAISE EXCEPTION 'Kalit nomi kamida 2 belgi bo''lsin' USING ERRCODE = '22023';
  END IF;
  -- Sirni bazaga yozishga urinishni to'xtatamiz: RLS o'qishni cheklasa ham,
  -- zaxira nusxalar va dump'lar orqali chiqib ketadi.
  IF v_key ~* '(secret|api[-_]?key|password|token|private)' OR p_value::text ~* '(sk|ya29)-[a-z0-9_-]{10,}' THEN
    RAISE EXCEPTION 'Maxfiy kalitlar bazada saqlanmaydi — ular Edge Function environment o''zgaruvchilarida bo''ladi'
      USING ERRCODE = '42501';
  END IF;

  SELECT is_public INTO v_public FROM public.platform_settings WHERE key = v_key;
  IF v_public IS NULL THEN v_public := coalesce(p_is_public, false); END IF;

  INSERT INTO public.platform_settings (key, value, description, is_public, updated_by, updated_at)
  VALUES (v_key, p_value, v_desc, v_public, auth.uid(), now())
  ON CONFLICT (key) DO UPDATE
    SET value = EXCLUDED.value,
        description = coalesce(EXCLUDED.description, public.platform_settings.description),
        is_public = coalesce(p_is_public, public.platform_settings.is_public),
        updated_by = auth.uid(),
        updated_at = now();

  PERFORM public.log_admin_action('setting_write', 'platform_setting', NULL,
    jsonb_build_object('key', v_key, 'value', p_value));

  RETURN jsonb_build_object('key', v_key, 'value', p_value);
END;
$$;

-- --------------------------------------------------------------- 14. ijro huquqi
-- Real Supabase uchun: yangi funksiyalar faqat ro'yxatdan o'tgan mijozlarga.
-- Lokal stackda bootstrap qayta GRANT qiladi — haqiqiy himoya yuqoridagi
-- require_admin() chaqiruvlari.
GRANT EXECUTE ON FUNCTION public.admin_can(text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.require_admin(text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.admin_announce(text, text, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.admin_set_user_active(uuid, boolean, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.admin_set_user_role(uuid, text, boolean) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.admin_delete_user(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.admin_user_overview(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.admin_stats() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.admin_reports(integer) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.admin_moderate_course(uuid, text, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.admin_remove_review(uuid, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.admin_set_teacher_verified(uuid, boolean, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.admin_verify_payment(uuid, text, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.admin_set_setting(text, jsonb, boolean, text) TO authenticated, service_role;
