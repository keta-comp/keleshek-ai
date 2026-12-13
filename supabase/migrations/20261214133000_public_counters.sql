-- 20261214133000_public_counters.sql
-- ---------------------------------------------------------------------------
-- Landing sahifasi uchun OCHIQ agregat sonlar.
--
-- Nega alohida funksiya?
--   * `profiles` jadvali anon uchun yopiq (shaxsiy ma'lumot), lekin platforma
--     nechta odam uchun ishlayotgini ko'rsatish uchun FAQAT yig'indi sonlar
--     kerak — hech qanday ism, telefon yoki identifikator chiqmaydi.
--   * Klient `select(count)` qilsa RLS ostida 0 qaytardi — ya'ni son notog'ri
--     bo'lardi. Shuning uchun sanov serverda bajariladi.
--
-- Halollik: qayradigan har bir son bazadagi haqiqiy qatorlar. Ro'yxat bo'sh
-- bo'lsa 0 chiqadi — sun'iy "10 000+ o'quvchi" matni yo'q. Funksiya `STABLE`
-- va bir so'rovda qaytariladi, shuning uchun frontend uni 20 soniyada bir
-- marta so'rab "jonli" hisobni yangilaydi.
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.landing_counters()
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v jsonb;
BEGIN
  SELECT jsonb_build_object(
    'registered_total', (SELECT count(*)::int FROM public.profiles
                          WHERE coalesce(is_active, true)),
    'registered_today', (SELECT count(*)::int FROM public.profiles
                          WHERE coalesce(is_active, true)
                            AND created_at >= date_trunc('day', now())),
    'registered_week', (SELECT count(*)::int FROM public.profiles
                          WHERE coalesce(is_active, true)
                            AND created_at >= now() - interval '7 days'),
    'students', (SELECT count(*)::int FROM public.profiles
                  WHERE coalesce(is_active, true) AND role = 'student'),
    'teachers', (SELECT count(*)::int FROM public.profiles
                  WHERE coalesce(is_active, true) AND role IN ('teacher', 'mentor')),
    'tests_completed', (SELECT count(*)::int FROM public.assessment_results),
    'roadmaps_created', (SELECT count(*)::int FROM public.roadmaps),
    'courses_published', (SELECT count(*)::int FROM public.courses
                           WHERE status = 'published'
                             AND coalesce(moderation_status, 'approved') = 'approved'),
    -- So'nggi ro'yxatdan o'tish VAQTLARI (ism/identifikator yo'q).
    -- Format: UTC + «Z» — `to_char(..., 'OF')` `+00` beradi, JavaScript esa
    -- `+00:00`/`Z` shaklini tushunadi.
    'recent_signup_times', (
      SELECT coalesce(
        jsonb_agg(to_char(x.created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') ORDER BY x.created_at DESC),
        '[]'::jsonb)
        FROM (SELECT p.created_at FROM public.profiles p
               WHERE coalesce(p.is_active, true)
               ORDER BY p.created_at DESC LIMIT 5) x
    ),
    'last_signup_at', (
      SELECT to_char(max(p.created_at) AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')
        FROM public.profiles p WHERE coalesce(p.is_active, true))
  ) INTO v;

  RETURN v || jsonb_build_object(
    'generated_at', to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')
  );
END;
$$;

COMMENT ON FUNCTION public.landing_counters() IS
  'Landing uchun faqat yigindi sonlar (roʻyxatdan oʻtganlar, testlar, kurslar). Shaxsiy maʼlumot chiqarmaydi; anon uchun ochiq.';

REVOKE ALL ON FUNCTION public.landing_counters() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.landing_counters() TO anon, authenticated, service_role;
