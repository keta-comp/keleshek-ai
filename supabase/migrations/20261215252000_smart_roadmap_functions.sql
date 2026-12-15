-- ============================================================================
-- SMART PERSONALIZED LEARNING ROADMAP — 3-qism: funksiyalar va triggerlar
--
-- Uch narsa bu yerda yashaydi, chunki ular serverda haqiqiy ma'lumotdan
-- hisoblanishi kerak:
--   1. study_day_stats — kunlik faollik (vazifa belgilansa qayta yoziladi)
--   2. roadmap_rebalance — kechikkan vazifalarni keyingi O'QISH kunlariga
--      budjetni bosmasdan ko'chiradi (bir kunda yig'ilib qolmaydi)
--   3. study_streak / study_stats / sync_achievements — ritm, haftalik
--      hisobot, yutuqlar
--
-- Hech bir funksiya ma'lumot uydirmaydi: ma'lumot bo'lmasa 0 yoki bo'sh
-- ro'yxat qaytadi. Barcha SECURITY DEFINER funksiyalar ichida egalik
-- tekshiriladi (lokal shim GRANT/REVOKE'ni qo'llamaydi — chegara funksiyaning
-- o'zida).
-- ============================================================================

-- ------------------------------------------------------ 0. yordamchilar
-- O'quvchi qaysi kunda o'qishini bilish uchun vaqt mintaqasi. Soat farqi
-- tufayli «kecha» bilan «bugun» adashmasligi kerak: 05:00da bajarilgan vazifa
-- kechagiga yozilmaydi.
CREATE OR REPLACE FUNCTION public.study_timezone(p_user uuid)
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp AS $$
  SELECT coalesce(
    (SELECT NULLIF(timezone, '') FROM public.learning_preferences WHERE user_id = p_user),
    'Asia/Tashkent'
  );
$$;

CREATE OR REPLACE FUNCTION public.study_day_of(p_moment timestamptz, p_user uuid)
RETURNS date LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp AS $$
  SELECT CASE WHEN p_moment IS NULL THEN NULL
              ELSE (p_moment AT TIME ZONE public.study_timezone(p_user))::date END;
$$;

-- Haftaning o'qish kunlari (0=dushanba…6=yakshanba).
-- `src/lib/studySchedule.ts::studyWeekdays` bilan BIR XIL: kunlar haftaga
-- tekis tarqaladi. Ikkalasi siljib ketsa dvigatel va qayta taqsimlash xilma-xil
-- kunlarni beradi — kechikgan vazifalar dam olish kuniga tushib qoladi.
CREATE OR REPLACE FUNCTION public.study_weekday_set(p_days integer, p_anchor integer)
RETURNS integer[] LANGUAGE plpgsql IMMUTABLE AS $$
DECLARE
  v_n int := greatest(1, least(7, coalesce(p_days, 5)));
  v_set int[] := '{}';
  i int;
  wd int;
BEGIN
  IF v_n >= 7 THEN RETURN array[0,1,2,3,4,5,6]; END IF;
  FOR i IN 0..(v_n - 1) LOOP
    wd := ((round((i * 7)::numeric / v_n)::int) + coalesce(p_anchor, 0)) % 7;
    IF NOT (wd = ANY(v_set)) THEN v_set := array_append(v_set, wd); END IF;
  END LOOP;
  i := 0;
  WHILE coalesce(array_length(v_set, 1), 0) < v_n AND i < 7 LOOP
    IF NOT (i = ANY(v_set)) THEN v_set := array_append(v_set, i); END IF;
    i := i + 1;
  END LOOP;
  RETURN (SELECT array_agg(x ORDER BY x) FROM unnest(v_set) AS x);
END;
$$;

CREATE OR REPLACE FUNCTION public.study_weekday_of(p_day date)
RETURNS integer LANGUAGE sql IMMUTABLE AS $$
  SELECT (extract(isodow FROM p_day)::int + 6) % 7;
$$;

-- ------------------------------------------------------- 1. kunlik hisoblash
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

  -- minutes_planned — BUGUNGA REJALANGAN daqiqa (vazifalar soni emas):
  -- panel «qolgan vaqt»ni shundan hisoblaydi.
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

CREATE OR REPLACE FUNCTION public.sync_study_day()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp AS $$
BEGIN
  IF TG_OP IN ('UPDATE', 'DELETE') THEN
    PERFORM public.refresh_study_day(OLD.user_id, public.study_day_of(OLD.completed_at, OLD.user_id));
    PERFORM public.refresh_study_day(OLD.user_id, OLD.due_date);
  END IF;
  IF TG_OP IN ('INSERT', 'UPDATE') THEN
    PERFORM public.refresh_study_day(NEW.user_id, public.study_day_of(NEW.completed_at, NEW.user_id));
    PERFORM public.refresh_study_day(NEW.user_id, NEW.due_date);
  END IF;
  RETURN coalesce(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS roadmap_tasks_study_day ON public.roadmap_tasks;
CREATE TRIGGER roadmap_tasks_study_day
  AFTER INSERT OR UPDATE OR DELETE ON public.roadmap_tasks
  FOR EACH ROW EXECUTE FUNCTION public.sync_study_day();

-- --------------------------------------------- 2. kechikkanlarni qayta taqsimlash
CREATE OR REPLACE FUNCTION public.roadmap_rebalance(
  p_roadmap_id uuid,
  p_today date DEFAULT NULL
)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp AS $$
DECLARE
  v_role text := coalesce(
    nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role', 'anon');
  v_user uuid; v_daily int; v_days int; v_start date; v_today date;
  v_weekdays int[]; v_cursor date;
  t record; v_min int; v_cap int; v_load_min int; v_load_cnt int;
  v_moved int := 0; v_guard int;
  v_detail jsonb := '[]'::jsonb;
BEGIN
  SELECT user_id, coalesce(daily_minutes, 45), coalesce(days_per_week, 5), starts_on
    INTO v_user, v_daily, v_days, v_start
    FROM public.roadmaps WHERE id = p_roadmap_id;

  IF v_user IS NULL THEN
    RAISE EXCEPTION 'Reja topilmadi' USING ERRCODE = 'P0002';
  END IF;
  IF v_role <> 'service_role' AND v_user <> auth.uid() THEN
    RAISE EXCEPTION 'Faqat o''z rejangizni qayta hisoblashingiz mumkin' USING ERRCODE = '42501';
  END IF;

  v_daily := greatest(15, least(240, v_daily));
  v_days := greatest(1, least(7, v_days));
  v_today := coalesce(p_today, public.study_day_of(now(), v_user));
  -- O'qish kunlari reja boshlangan kunga bog'langan (dvigatel ham shunday).
  v_weekdays := public.study_weekday_set(v_days, public.study_weekday_of(coalesce(v_start, v_today)));
  v_cursor := v_today;
  WHILE NOT (public.study_weekday_of(v_cursor) = ANY(v_weekdays)) LOOP
    v_cursor := v_cursor + 1;
  END LOOP;

  FOR t IN
    SELECT tk.id, coalesce(tk.minutes_est, 45) AS minutes, tk.due_date
      FROM public.roadmap_tasks tk
      JOIN public.roadmap_stages st ON st.id = tk.stage_id
     WHERE st.roadmap_id = p_roadmap_id
       AND tk.user_id = v_user
       AND tk.is_completed = false
       AND tk.due_date IS NOT NULL
       AND tk.due_date < v_today
     ORDER BY tk.due_date, tk.order_index
  LOOP
    v_min := greatest(10, least(90, t.minutes));
    -- Bir kunda ko'pi bilan budjetga sig'adigan vazifalar soni — to'planib
    -- qolmasligining asosiy chegarasi shu.
    v_cap := greatest(1, least(4, floor(greatest(15, v_daily)::numeric / v_min)::int));
    v_guard := 0;

    LOOP
      SELECT coalesce(sum(coalesce(minutes_est, 45)), 0), count(*)
        INTO v_load_min, v_load_cnt
        FROM public.roadmap_tasks
       WHERE user_id = v_user AND is_completed = false AND due_date = v_cursor AND id <> t.id;

      IF v_load_min + v_min <= v_daily AND v_load_cnt < v_cap THEN EXIT; END IF;

      v_cursor := v_cursor + 1;
      WHILE NOT (public.study_weekday_of(v_cursor) = ANY(v_weekdays)) LOOP
        v_cursor := v_cursor + 1;
      END LOOP;
      v_guard := v_guard + 1;
      IF v_guard > 365 THEN EXIT; END IF;
    END LOOP;

    UPDATE public.roadmap_tasks
       SET due_date = v_cursor, updated_at = now()
     WHERE id = t.id;

    INSERT INTO public.roadmap_task_logs (user_id, roadmap_id, task_id, action, minutes, from_date, to_date)
    VALUES (v_user, p_roadmap_id, t.id, 'rescheduled', v_min, t.due_date, v_cursor);

    v_detail := v_detail || jsonb_build_object('task_id', t.id, 'from', t.due_date, 'to', v_cursor);
    v_moved := v_moved + 1;

    PERFORM public.refresh_study_day(v_user, t.due_date);
    PERFORM public.refresh_study_day(v_user, v_cursor);
  END LOOP;

  IF v_moved > 0 THEN
    INSERT INTO public.roadmap_replans (user_id, roadmap_id, reason, moved_count, detail)
    VALUES (v_user, p_roadmap_id, 'overdue', v_moved, v_detail);
    UPDATE public.roadmaps
       SET replan_count = least(500, replan_count + 1)::smallint,
           last_replan_at = now(),
           updated_at = now()
     WHERE id = p_roadmap_id;
  END IF;

  RETURN jsonb_build_object('moved', v_moved, 'detail', v_detail, 'today', v_today);
END;
$$;

-- ------------------------------------------------ 3. o'qish kunlari manbasi
CREATE OR REPLACE FUNCTION public.study_cadence(p_user uuid)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp AS $$
  SELECT jsonb_build_object(
    'daysPerWeek', coalesce(p.days_per_week, r.days_per_week, 5),
    'dailyMinutes', coalesce(p.daily_minutes, r.daily_minutes, 45),
    'startsOn', coalesce(r.starts_on, p.created_at::date, (now() AT TIME ZONE public.study_timezone(p_user))::date)
  )
  FROM (SELECT 1) z
  LEFT JOIN public.learning_preferences p ON p.user_id = p_user
  LEFT JOIN LATERAL (
    SELECT days_per_week, daily_minutes, starts_on
      FROM public.roadmaps
     WHERE user_id = p_user AND status IN ('active','draft')
     ORDER BY updated_at DESC LIMIT 1
  ) r ON true;
$$;

-- Streak — «ketma-ket faol kunlar». Dam olish kunlari uzilmaydi: jadvalda
-- bo'lmagan kun va o'quvchi belgilagan rest_day ketma-ketlikni buzmaydi.
CREATE OR REPLACE FUNCTION public.study_streak(p_user uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path = public, pg_temp AS $$
DECLARE
  v_days int; v_start date; v_weekdays int[]; v_today date;
  v_active date[] := '{}'; v_rests date[] := '{}';
  i int; d date; prev date; run int := 0; best int := 0; streak int := 0;
  gap_ok boolean; step int;
BEGIN
  IF p_user IS NULL THEN
    RETURN jsonb_build_object('current', 0, 'best', 0, 'activeDays', 0);
  END IF;

  SELECT coalesce((c ->> 'daysPerWeek')::int, 5), (c ->> 'startsOn')::date
    INTO v_days, v_start
    FROM public.study_cadence(p_user) AS c;

  v_weekdays := public.study_weekday_set(v_days, public.study_weekday_of(coalesce(v_start, current_date)));
  v_today := public.study_day_of(now(), p_user);

  SELECT coalesce(array_agg(s.day ORDER BY s.day), '{}')
    INTO v_active
    FROM public.study_day_stats s WHERE s.user_id = p_user AND s.tasks_done > 0;
  SELECT coalesce(array_agg(s.day), '{}')
    INTO v_rests
    FROM public.study_day_stats s WHERE s.user_id = p_user AND s.rest_day;

  -- Bugundan orqaga: faol kun sanaladi; dam olish kuni uzmaydi; rejadagi bo'sh
  -- kun uchraydi — to'xtaydi. «Bugun hali bajarmadingiz» streakni yormaydi.
  i := 0;
  WHILE i <= 365 LOOP
    d := v_today - i;
    IF d = ANY(v_active) THEN
      streak := streak + 1;
    ELSIF i = 0 THEN
      NULL;
    ELSIF NOT (public.study_weekday_of(d) = ANY(v_weekdays)) OR d = ANY(v_rests) THEN
      NULL;
    ELSE
      EXIT;
    END IF;
    i := i + 1;
  END LOOP;

  -- Tarixdagi eng uzun ritm (oralıqdagi dam olish kunlari sanalmaydi).
  FOREACH d IN ARRAY v_active LOOP
    IF prev IS NULL THEN
      run := 1;
    ELSE
      gap_ok := true;
      step := 1;
      WHILE prev + step < d LOOP
        IF NOT ((prev + step) = ANY(v_active))
           AND (public.study_weekday_of(prev + step) = ANY(v_weekdays))
           AND NOT ((prev + step) = ANY(v_rests)) THEN
          gap_ok := false;
          EXIT;
        END IF;
        step := step + 1;
      END LOOP;
      run := CASE WHEN gap_ok THEN run + 1 ELSE 1 END;
    END IF;
    best := greatest(best, run);
    prev := d;
  END LOOP;

  RETURN jsonb_build_object(
    'current', streak,
    'best', best,
    'activeDays', coalesce(array_length(v_active, 1), 0)
  );
END;
$$;

-- ------------------------------------------- 3b. progress triggerini to'g'irlash
-- `20261209100300` dagi `sync_roadmap_progress` NEW.stage_id ni roadmap id deb
-- olardi, ya'ni UPDATE hech qachon biror qatorga tegmasdi va ustun 0 da qolardi.
-- Endi bosqichdan roadmap topiladi — «realtime progress» DB'da ham to'g'ri bo'ladi.
CREATE OR REPLACE FUNCTION public.sync_roadmap_progress()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp AS $$
DECLARE
  v_new uuid; v_old uuid;
BEGIN
  IF TG_OP <> 'DELETE' THEN
    SELECT roadmap_id INTO v_new FROM public.roadmap_stages WHERE id = NEW.stage_id;
    PERFORM public.recalc_roadmap_progress(v_new);
  END IF;
  IF TG_OP IN ('UPDATE','DELETE') THEN
    SELECT roadmap_id INTO v_old FROM public.roadmap_stages WHERE id = OLD.stage_id;
    IF v_old IS DISTINCT FROM v_new THEN
      PERFORM public.recalc_roadmap_progress(v_old);
    END IF;
  END IF;
  RETURN coalesce(NEW, OLD);
END;
$$;

-- ------------------------------------------------------- 4. umumiy statistika
-- Kundalik dashboard, haftalik hisobot va oy natijasi shu bir yozuvdan oladi.
-- Hisob bo'sh bo'lsa nollar qaytadi — interfeys «ma'lumot yo'q» holatini
-- nollardan emas, vazifalar sonidan ajratadi.
CREATE OR REPLACE FUNCTION public.study_stats(p_user uuid DEFAULT auth.uid())
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path = public, pg_temp AS $$
DECLARE
  v_role text := coalesce(
    nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role', 'anon');
  v_today date; v_week_start date; v_prev_start date;
BEGIN
  IF p_user IS NULL THEN RETURN '{}'::jsonb; END IF;
  IF v_role <> 'service_role' AND p_user <> auth.uid() THEN
    RAISE EXCEPTION 'Faqat o''z statistikangizni ko''rish mumkin' USING ERRCODE = '42501';
  END IF;

  v_today := public.study_day_of(now(), p_user);
  v_week_start := v_today - public.study_weekday_of(v_today);
  v_prev_start := v_week_start - 7;

  RETURN jsonb_build_object(
    'today', v_today,
    'streak', public.study_streak(p_user),
    'tasksDone', coalesce((SELECT count(*) FROM public.roadmap_tasks
                            WHERE user_id = p_user AND is_completed), 0),
    'tasksTotal', coalesce((SELECT count(*) FROM public.roadmap_tasks
                             WHERE user_id = p_user), 0),
    'lateCount', coalesce((SELECT count(*) FROM public.roadmap_tasks
                            WHERE user_id = p_user AND is_completed = false
                              AND due_date IS NOT NULL AND due_date < v_today), 0),
    'todayTasks', coalesce((SELECT count(*) FROM public.roadmap_tasks
                             WHERE user_id = p_user AND due_date = v_today), 0),
    'todayDone', coalesce((SELECT tasks_done FROM public.study_day_stats
                            WHERE user_id = p_user AND day = v_today), 0),
    'todayMinutesPlanned', coalesce((SELECT minutes_planned FROM public.study_day_stats
                              WHERE user_id = p_user AND day = v_today), 0),
    'todayMinutesDone', coalesce((SELECT minutes_done FROM public.study_day_stats
                            WHERE user_id = p_user AND day = v_today), 0),
    'week', jsonb_build_object(
      'done', coalesce((SELECT count(*) FROM public.roadmap_tasks
                         WHERE user_id = p_user AND is_completed
                           AND public.study_day_of(completed_at, p_user) >= v_week_start), 0),
      'planned', coalesce((SELECT count(*) FROM public.roadmap_tasks
                            WHERE user_id = p_user AND due_date >= v_week_start
                              AND due_date < v_week_start + 7), 0),
      'minutes', coalesce((SELECT sum(minutes_done)::int FROM public.study_day_stats
                            WHERE user_id = p_user AND day >= v_week_start), 0),
      'activeDays', coalesce((SELECT count(*) FROM public.study_day_stats
                               WHERE user_id = p_user AND day >= v_week_start
                                 AND tasks_done > 0), 0)
    ),
    'prevWeekDone', coalesce((SELECT count(*) FROM public.roadmap_tasks
                               WHERE user_id = p_user AND is_completed
                                 AND public.study_day_of(completed_at, p_user) >= v_prev_start
                                 AND public.study_day_of(completed_at, p_user) < v_week_start), 0),
    'month', jsonb_build_object(
      'done', coalesce((SELECT count(*) FROM public.roadmap_tasks
                         WHERE user_id = p_user AND is_completed
                           AND public.study_day_of(completed_at, p_user) >= v_today - 29), 0),
      'weeks', coalesce((SELECT count(DISTINCT date_trunc('week', day)) FROM public.study_day_stats
                          WHERE user_id = p_user AND tasks_done > 0), 0)
    ),
    -- `roadmaps.progress` ustuniga tayanilmaydi: uni hisoblagan trigger bosqich
    -- id'sini roadmap id deb olgan, shuning uchun foiz shu yerda haqiqiy
    -- vazifalardan qayta hisoblanadi.
    'progress', coalesce((
      SELECT round(100.0 * count(*) FILTER (WHERE t.is_completed) / nullif(count(*), 0))::int
        FROM public.roadmap_tasks t
        JOIN public.roadmap_stages s ON s.id = t.stage_id
        JOIN public.roadmaps r ON r.id = s.roadmap_id
       WHERE t.user_id = p_user AND r.status IN ('active','draft')), 0),
    'replanCount', coalesce((SELECT sum(replan_count)::int FROM public.roadmaps
                              WHERE user_id = p_user AND status IN ('active','draft')), 0),
    'badges', coalesce((
      SELECT jsonb_agg(jsonb_build_object(
               'code', a.code, 'title', a.title, 'note', a.note,
               'icon', a.icon, 'earnedAt', ua.earned_at) ORDER BY a.sort_order)
        FROM public.user_achievements ua
        JOIN public.achievements a ON a.code = ua.code
       WHERE ua.user_id = p_user), '[]'::jsonb),
    'days', coalesce((
      SELECT jsonb_agg(jsonb_build_object('day', s.day, 'done', s.tasks_done, 'rest', s.rest_day)
                       ORDER BY s.day)
        FROM public.study_day_stats s
       WHERE s.user_id = p_user AND s.day >= v_today - 20), '[]'::jsonb)
  );
END;
$$;

-- Dam olish kuni — o'quvchining o'zi belgilaydi (bosim emas, tanlov).
CREATE OR REPLACE FUNCTION public.set_rest_day(p_day date, p_on boolean DEFAULT true)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp AS $$
DECLARE
  v_user uuid := auth.uid();
BEGIN
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'Tizimga kiring' USING ERRCODE = '42501';
  END IF;
  IF p_day IS NULL OR p_day > current_date + 400 THEN
    RAISE EXCEPTION 'Sana noto''g''ri' USING ERRCODE = '22008';
  END IF;

  INSERT INTO public.study_day_stats (user_id, day, rest_day)
  VALUES (v_user, p_day, p_on)
  ON CONFLICT (user_id, day) DO UPDATE
    SET rest_day = EXCLUDED.rest_day, updated_at = now();

  PERFORM public.refresh_study_day(v_user, p_day);
END;
$$;

-- --------------------------------------------------- 5. yutuqlar (faqat haqiqiy)
-- Har bir shart jadveldagi haqiqiy qatorlardan tekshiriladi. Shart bajarilmagan
-- yutuq hech qachon yozilmaydi; olingan yutuq qaytarib olinmaydi.
CREATE OR REPLACE FUNCTION public.sync_achievements(p_user uuid DEFAULT auth.uid())
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp AS $$
DECLARE
  v_role text := coalesce(
    nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role', 'anon');
  v_today date;
  v_new jsonb;
BEGIN
  IF p_user IS NULL THEN RETURN '[]'::jsonb; END IF;
  IF v_role <> 'service_role' AND p_user <> auth.uid() THEN
    RAISE EXCEPTION 'Faqat o''z yutuqlaringizni yangilashingiz mumkin' USING ERRCODE = '42501';
  END IF;

  v_today := public.study_day_of(now(), p_user);

  WITH inserted AS (
    INSERT INTO public.user_achievements (user_id, code)
    SELECT p_user, e.code
      FROM (
        SELECT 'first_task' AS code
         WHERE EXISTS (SELECT 1 FROM public.roadmap_tasks
                        WHERE user_id = p_user AND is_completed)
        UNION ALL
        SELECT 'three_days'
         WHERE (SELECT count(DISTINCT day) FROM public.study_day_stats
                 WHERE user_id = p_user AND tasks_done > 0 AND day > v_today - 7) >= 3
        UNION ALL
        SELECT 'stage_clear'
         WHERE EXISTS (SELECT 1 FROM public.roadmap_stages s
                        JOIN public.roadmaps r ON r.id = s.roadmap_id
                       WHERE r.user_id = p_user AND s.status = 'completed')
        UNION ALL
        -- Yarmidan ko'pi bajarilgan — foiz ustuniga emas, vazifalarga qaraladi.
        SELECT 'half_way'
         WHERE EXISTS (SELECT 1 FROM public.roadmap_tasks t
                         JOIN public.roadmap_stages s ON s.id = t.stage_id
                         JOIN public.roadmaps r ON r.id = s.roadmap_id
                        WHERE t.user_id = p_user AND r.status IN ('active','draft')
                        HAVING count(*) > 0 AND count(*) FILTER (WHERE t.is_completed) * 2 >= count(*))
        UNION ALL
        SELECT 'four_weeks'
         WHERE (SELECT count(DISTINCT date_trunc('week', day)) FROM public.study_day_stats
                 WHERE user_id = p_user AND tasks_done > 0) >= 4
      ) e
     WHERE EXISTS (SELECT 1 FROM public.achievements a WHERE a.code = e.code)
       AND NOT EXISTS (SELECT 1 FROM public.user_achievements ua
                        WHERE ua.user_id = p_user AND ua.code = e.code)
    ON CONFLICT (user_id, code) DO NOTHING
    RETURNING code
  )
  SELECT coalesce(jsonb_agg(code), '[]'::jsonb) INTO v_new FROM inserted;

  RETURN v_new;
END;
$$;

-- ------------------------------------------------------------------ ruxsatlar
REVOKE ALL ON FUNCTION public.study_timezone(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.study_day_of(timestamptz, uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.study_weekday_set(integer, integer) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.study_weekday_of(date) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.refresh_study_day(uuid, date) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.roadmap_rebalance(uuid, date) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.study_cadence(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.study_streak(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.study_stats(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.set_rest_day(date, boolean) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.sync_achievements(uuid) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.study_timezone(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.study_day_of(timestamptz, uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.study_weekday_set(integer, integer) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.study_weekday_of(date) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.refresh_study_day(uuid, date) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.roadmap_rebalance(uuid, date) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.study_cadence(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.study_streak(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.study_stats(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.set_rest_day(date, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.sync_achievements(uuid) TO authenticated, service_role;
