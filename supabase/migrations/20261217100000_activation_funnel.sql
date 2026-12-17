-- Faollashtirish funeli — owner/admin uchun «nechta o'quvchi haqiqatan harakat qildi» o'lchovi.
--
-- Nega kerak: 1066 ta import qilingan hisob bor, lekin ularning qanchasi testni
-- tugatgani, reja tuzgani, vazifa bajarib qaytgani noma'lum edi. Bu funksiya
-- bitta so'rovda shu zanjirni qaytaradi — HICH QANDAY YANGI JADVAL YARATILMAYDI,
-- har bir son mavjud jadvaldan o'qiladi (shu sabab son «yo'q» bo'lsa, u haqiqatan yo'q).
--
-- Eshik: `admin_can('view')` — mavjud kalit, ro'yxat kengaytirilmadi
-- (`verify:guards` drift xavfi yo'q). Foydalanuvchi RLS orqali bu funksiya
-- ma'lumotlarini alohida so'rovda ham o'qiy olmaydi: funksiya SECURITY DEFINER,
-- shuning uchun guard funksiya ichida turadi.

CREATE OR REPLACE FUNCTION public.activation_funnel()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  out jsonb;
BEGIN
  IF NOT public.admin_can('view') THEN
    RAISE EXCEPTION 'Bu hisobotni faqat administrator ko‘ra oladi'
      USING ERRCODE = '42501';
  END IF;

  SELECT jsonb_build_object(
    -- Zanjir bosqichlari. `source` — son qaysi jadvaldan olingani (interfeysda
    -- ko'rsatiladi), `key` — tarjima kaliti emas, barqaror identifikator.
    'stages', jsonb_build_array(
      jsonb_build_object('key', 'signups',  'label', 'Ro‘yxatdan o‘tganlar',
        'source', 'profiles',
        'count', (SELECT count(*) FROM public.profiles)),
      jsonb_build_object('key', 'test_started', 'label', 'Testni boshlaganlar',
        'source', 'assessment_attempts',
        'count', (SELECT count(DISTINCT a.user_id) FROM public.assessment_attempts a)),
      jsonb_build_object('key', 'test_done', 'label', 'Testni tugatganlar',
        'source', 'assessment_results',
        'count', (SELECT count(DISTINCT r.user_id) FROM public.assessment_results r)),
      jsonb_build_object('key', 'roadmap', 'label', 'Yo‘l xaritasi tuzganlar',
        'source', 'roadmaps',
        'count', (SELECT count(DISTINCT m.user_id) FROM public.roadmaps m)),
      jsonb_build_object('key', 'tasks_done', 'label', 'Kamida bitta vazifa bajarilgan',
        'source', 'roadmap_tasks',
        'count', (SELECT count(DISTINCT t.user_id) FROM public.roadmap_tasks t
                   WHERE t.completed_at IS NOT NULL)),
      jsonb_build_object('key', 'telegram', 'label', 'Telegram eslatmasini ulaganlar',
        'source', 'telegram_reminders',
        'count', (SELECT count(*) FROM public.telegram_reminders tr WHERE tr.linked)),
      jsonb_build_object('key', 'checkout', 'label', 'Premiumga o‘tishni boshlaganlar',
        'source', 'payments',
        'count', (SELECT count(DISTINCT p.user_id) FROM public.payments p)),
      jsonb_build_object('key', 'premium', 'label', 'Faol premium obunalar',
        'source', 'subscriptions',
        'count', (SELECT count(*) FROM public.subscriptions s WHERE s.status = 'active'))
    ),
    -- So'nggi 14 kun: ro'yxatdan o'tish, tugatilgan test, bajarilgan vazifa.
    'daily', (
      SELECT coalesce(jsonb_agg(row_to_json(d)::jsonb ORDER BY d.day), '[]'::jsonb)
      FROM (
        SELECT g.day::text AS day,
          (SELECT count(*) FROM public.profiles p
             WHERE p.created_at::date = g.day) AS signups,
          (SELECT count(*) FROM public.assessment_results r
             WHERE r.created_at::date = g.day) AS tests_done,
          (SELECT count(*) FROM public.roadmap_tasks t
             WHERE t.completed_at::date = g.day) AS tasks_done,
          (SELECT count(DISTINCT m.user_id) FROM public.roadmaps m
             WHERE m.created_at::date = g.day) AS roadmaps
        FROM generate_series(current_date - 13, current_date, '1 day') g(day)
      ) d
    ),
    -- Guruhlar (cohort) bo'yicha — import partiyalarining real holati.
    'cohorts', (
      SELECT coalesce(jsonb_agg(row_to_json(c)::jsonb ORDER BY c.signups DESC), '[]'::jsonb)
      FROM (
        SELECT coalesce(nullif(trim(p.cohort_group), ''), '(guruhdan tashqari)') AS cohort,
          count(*) AS signups,
          -- FILTER ichida EXISTS ishlamaydi (Postgres cheklovi) — shu sabab SUM(CASE).
          sum(CASE WHEN EXISTS (SELECT 1 FROM public.assessment_results ar
                                 WHERE ar.user_id = p.id) THEN 1 ELSE 0 END)::int AS tests_done,
          sum(CASE WHEN EXISTS (SELECT 1 FROM public.roadmaps rm
                                 WHERE rm.user_id = p.id) THEN 1 ELSE 0 END)::int AS roadmaps
        FROM public.profiles p
        GROUP BY 1
        ORDER BY count(*) DESC
        LIMIT 10
      ) c
    ),
    'generated_at', now()
  ) INTO out;

  RETURN out;
END;
$$;

REVOKE ALL ON FUNCTION public.activation_funnel() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.activation_funnel() TO authenticated, service_role;

COMMENT ON FUNCTION public.activation_funnel() IS
  'Admin funeli: profiles/assessment_attempts/assessment_results/roadmaps/roadmap_tasks/'
  'telegram_reminders/payments/subscriptions jadvallaridan haqiqiy sonlar. Yangi jadval yo‘q, '
  'sonlar hisoblanmaydi — faqat o‘qiladi. Eshik: admin_can(''view'').';
