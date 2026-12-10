-- 20261211002000_watch_completion_caller_guard.sql
-- `apply_watch_completion`ni faqat server tomoni chaqirishi MUSHUNADA
-- ham qat'iy tekshiriladi — GRANT/REVOKEga tayanib bo'lmaydi.
--
-- Sabab: lokal stackda (PGlite) `REVOKE ... FROM authenticated` amalda
-- ACL'ni o'chirmaydi — tekshirib ko'rdik: revoke'dan keyin ham
-- `has_function_privilege('authenticated', ..., 'EXECUTE') = true` qoladi.
-- Haqiqiy Supabase'da grantlar ishlaydi, lekin bu muhitda funksiya
-- ruxsati xavfsizlik chegarasi emas. Shuning uchun chaqiruvchi roli
-- PostgREST/GoTrue urf-koshiga yozadigan `request.jwt.claims` orqali
-- tekshiriladi — bu ikkala muhitda ham mavjud.
--
-- Xavf: funksiya darsni «bajarilgan» deb belgilaydi va kurs bosqichini
-- qayta hisoblaydi. Agar o'quvchi uni chaqira olsa, video ko'masdan
-- 100% olgan bo'lardi.

CREATE OR REPLACE FUNCTION public.apply_watch_completion(
  p_user_id uuid,
  p_lesson_id uuid,
  p_position integer,
  p_total integer
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_role    text := coalesce(
    nullif(current_setting('request.jwt.claims', true), '')::jsonb->>'role',
    'anon'
  );
  v_percent integer;
  v_done    boolean;
  v_course  uuid;
BEGIN
  IF v_role <> 'service_role' THEN
    RAISE EXCEPTION 'Bu funksiya faqat server tomonidan chaqiriladi'
      USING ERRCODE = '42501';
  END IF;

  IF p_user_id IS NULL OR p_lesson_id IS NULL THEN
    RAISE EXCEPTION 'user_id va lesson_id talab qilinadi' USING ERRCODE = '22004';
  END IF;

  v_percent := CASE
    WHEN coalesce(p_total, 0) > 0
      THEN least(100, greatest(0, round(p_position::numeric / p_total::numeric * 100)::int))
    ELSE 0
  END;
  -- Yarim ko'rilgan dars «bajarildi» bo'lmaydi: bo'sag'a 95%.
  v_done := v_percent >= 95;
  -- Yakunlangan dars progressi 100 bo'ladi — aks holda UI'da «bajarilgan,
  -- lekin 98%» degan ziddiyatli holat chiqadi.
  IF v_done THEN
    v_percent := 100;
  END IF;

  INSERT INTO public.lesson_progress
    (user_id, lesson_id, progress, playback_position, completed, completed_at, updated_at)
  VALUES
    (p_user_id, p_lesson_id, v_percent, greatest(coalesce(p_position, 0), 0),
     v_done, CASE WHEN v_done THEN now() ELSE NULL END, now())
  ON CONFLICT (user_id, lesson_id) DO UPDATE SET
    progress          = greatest(coalesce(lesson_progress.progress, 0), EXCLUDED.progress),
    playback_position = greatest(coalesce(lesson_progress.playback_position, 0), EXCLUDED.playback_position),
    completed         = coalesce(lesson_progress.completed, false) OR EXCLUDED.completed,
    completed_at      = CASE
      WHEN lesson_progress.completed_at IS NOT NULL THEN lesson_progress.completed_at
      WHEN EXCLUDED.completed THEN now()
      ELSE NULL
    END,
    updated_at        = now();

  SELECT cm.course_id INTO v_course
    FROM public.lessons l
    JOIN public.course_modules cm ON cm.id = l.module_id
   WHERE l.id = p_lesson_id;

  IF v_course IS NULL THEN
    RETURN v_percent;
  END IF;

  -- Bosiq yozuv: `enrollments_guard_progress` triggeri foizni
  -- `lesson_progress`dan qayta hisoblaydi.
  UPDATE public.course_enrollments
     SET progress = progress
   WHERE user_id = p_user_id AND course_id = v_course;

  RETURN public.enrollment_progress_of(p_user_id, v_course);
END;
$$;

REVOKE ALL ON FUNCTION public.apply_watch_completion(uuid, uuid, integer, integer) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.apply_watch_completion(uuid, uuid, integer, integer) FROM anon;
REVOKE ALL ON FUNCTION public.apply_watch_completion(uuid, uuid, integer, integer) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.apply_watch_completion(uuid, uuid, integer, integer) TO service_role;

COMMENT ON FUNCTION public.apply_watch_completion(uuid, uuid, integer, integer) IS
  'Video-playback heartbeatʼi (service_role) uchun: koʻrilgan foizni lesson_progressga yozadi va kurs bosqichini qayta hisoblaydi. Chaqiruvchi roli JWT claimsʼda tekshiriladi.';
