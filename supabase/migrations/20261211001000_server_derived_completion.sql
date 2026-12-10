-- 20261211001000_server_derived_completion.sql
-- Darsni yakunlash endi video haqiqatidan serverda chiqadi — brauzer
-- o'ziga «ko'rdim» yozolmaydi, va ko'rish tarixi faqat edge funksiya tomonidan
-- yoziladi (signed URL bilan tasdiqlangan sessiyadan).
--
-- Muammo:
--   * `video_watch_history`ga o'quvchi o'zi INSERT/UPDATE qila olardi
--     (`history_insert_own`), ya'ni `completed_percentage = 100` soxta
--     yozuvi mumkin edi;
--   * `video-playback` heartbeat'i shu jadvalga yozardi, lekin
--     `lesson_progress`gacha yetkazmasdi — README «95% — bajarilgan»
--     deb yozgan, amalda darsni yakunlash faqat «Bajardim» tugmasiga
--     bog'liq edi.
--
-- Yechim:
--   1. Ko'rish tarixi yozuvi service role'ga qoladi (edge funksiyasi).
--      O'qish eski holicha — foydalanuvchi faqat o'z tarixini ko'radi.
--   2. `apply_watch_completion()` — yozuvni `lesson_progress`ga bog'laydi:
--      95% va undan ko'p real ko'rilgan bo'lsa dars «bajarilgan». Kurs
--      bosqichi `enrollments_guard_progress` triggeri orqali qayta hisoblanadi.
--      Funksiyani mijoz chaqira olmaydi (grant yo'q) — chaqiruvchi faqat
--      sessiyasi tekshirilgan edge funksiyasi.

-- ------------------------------------------------ 1. ko'rish tarixi yozuvi
DROP POLICY IF EXISTS "history_insert_own" ON public.video_watch_history;
DROP POLICY IF EXISTS "history_update_own" ON public.video_watch_history;

COMMENT ON TABLE public.video_watch_history IS
  'Koʻrish tarixi — faqat video-playback edge funksiyasi yozadi (service role); mijoz uchun faqat SELECT.';

-- --------------------------------------- 2. yurish nuqtasi → dars holati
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
  v_percent integer;
  v_done    boolean;
  v_course  uuid;
BEGIN
  IF p_user_id IS NULL OR p_lesson_id IS NULL THEN
    RAISE EXCEPTION 'user_id va lesson_id talab qilinadi' USING ERRCODE = '22004';
  END IF;

  v_percent := CASE
    WHEN coalesce(p_total, 0) > 0
      THEN least(100, greatest(0, round(p_position::numeric / p_total::numeric * 100)::int))
    ELSE 0
  END;
  -- Yarim ko'rilgan dars «bajarildi» bo'lmaydi: bo'sagʻa 95%.
  v_done := v_percent >= 95;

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
  -- `lesson_progress`dan qayta hisoblaydi, shuning uchun bu yerda
  -- mijoz (yoki funksiya) yozgan son emas, haqiqat turadi.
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
  'Video-playback heartbeatʼi uchun: koʻrilgan foizni lesson_progressga yozadi (95% — bajarilgan) va kurs bosqichini qayta hisoblaydi. Mijozga ruxsat yoʻq.';
