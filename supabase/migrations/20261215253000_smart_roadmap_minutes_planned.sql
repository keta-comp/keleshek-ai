-- =============================================================================
-- 20261215253000_smart_roadmap_minutes_planned.sql
--
-- `study_day_stats.minutes_planned` ustuni VAZIFA SONI bilan to'ldirilgan edi
-- (`count(*)`), daqiqa emas. Panel shu sondan «qolgan vaqt»ni hisoblagani uchun
-- 90 daqiqalik vazifa «1 daq qoldi» bo'lib ko'rinardi. Funksiya to'liq
-- qayta yoziladi (oldingi tanasi nusxalanadi — qisqartirilgan variant
-- oldingi tuzatishlarni o'chirib yuboradi) va mavjud kunlar qayta hisoblanadi.
-- =============================================================================

CREATE OR REPLACE FUNCTION public.refresh_study_day(p_user uuid, p_day date)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp AS $$
DECLARE
  v_role text := coalesce(
    nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role', 'anon');
  v_done int;
  v_minutes int;
  v_planned int;
  v_rest boolean;
BEGIN
  IF p_user IS NULL OR p_day IS NULL THEN RETURN; END IF;
  IF v_role <> 'service_role' AND p_user <> auth.uid() THEN
    RAISE EXCEPTION 'Faqat o''z hisobingiz uchun hisoblash mumkin' USING ERRCODE = '42501';
  END IF;

  SELECT count(*) FILTER (WHERE t.is_completed AND public.study_day_of(t.completed_at, p_user) = p_day),
         coalesce(sum(t.minutes_est) FILTER (WHERE t.is_completed AND public.study_day_of(t.completed_at, p_user) = p_day), 0),
         coalesce(sum(t.minutes_est) FILTER (WHERE t.due_date = p_day), 0)
    INTO v_done, v_minutes, v_planned
    FROM public.roadmap_tasks t
   WHERE t.user_id = p_user
     AND (t.due_date = p_day OR public.study_day_of(t.completed_at, p_user) = p_day);

  SELECT rest_day INTO v_rest FROM public.study_day_stats WHERE user_id = p_user AND day = p_day;
  v_rest := coalesce(v_rest, false);

  -- Hech narsa bo'lmagan kun jadvalda turmasligi kerak — bo'sh yozuv «0 vazifa
  -- bajarilgan kun» degani emas, u shunchaki ma'lumot yo'qligi.
  IF coalesce(v_done, 0) = 0 AND coalesce(v_planned, 0) = 0 AND NOT v_rest THEN
    DELETE FROM public.study_day_stats WHERE user_id = p_user AND day = p_day;
    RETURN;
  END IF;

  INSERT INTO public.study_day_stats (user_id, day, tasks_done, minutes_done, minutes_planned, rest_day)
  VALUES (p_user, p_day, v_done, least(1440, v_minutes), least(1440, v_planned), v_rest)
  ON CONFLICT (user_id, day) DO UPDATE
    SET tasks_done = EXCLUDED.tasks_done,
        minutes_done = EXCLUDED.minutes_done,
        minutes_planned = EXCLUDED.minutes_planned,
        updated_at = now();
END;
$$;

-- Mavjud yozuvlar: trigger faqat keyingi yozuvlarni qayta hisoblaydi,
-- shuning uchun bo'lgan kunlar bir marta qayta hisoblanadi.
SELECT public.refresh_study_day(x.user_id, x.day)
  FROM (
    SELECT DISTINCT t.user_id, d.day
      FROM public.roadmap_tasks t
      CROSS JOIN LATERAL (
        SELECT t.due_date AS day
        UNION
        SELECT public.study_day_of(t.completed_at, t.user_id)
      ) d
     WHERE d.day IS NOT NULL
  ) x;
