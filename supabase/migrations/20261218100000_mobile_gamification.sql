-- Mobil ilova uchun o'yinlashtirish asosi: XP, daraja, kunlik challenge.
--
-- Nega kerak: mobilda «Bugungi maqsad 3/5», «1250 XP / 8 Daraja / 🔥 3» kabi
-- sonlar ko'rsatiladi. Ular uydirilmasligi kerak — har bir son allaqachon
-- mavjud bo'lgan haqiqiy yozuvlardan (roadmap_tasks, dashboard_tasks,
-- lesson_progress, chat_messages, assessment_results) hisoblanadi. Yagona yangi
-- jadval — `arena_sessions`: mini-o'yin natijasi boshqa hech bir jadvalda
-- turg'ani yo'q, shuning uchun u yozib boriladi.
--
-- Xavfsizlik: funksiya SECURITY DEFINER, lekin mijoz hech qanday sonni
-- YUBORMAYDI — `arena_record()` faqat savol/to'g'ri javob sonini oladi va
-- XPni server hisoblaydi; `correct <= questions` CHECK orqali ham, function
-- orqali ham tekshiriladi. Anon foydalanuvchi 42501 oladi (guard kaliti
-- kengaytirilmadi — `verify:guards` drift xavfi yo'q).

CREATE TABLE IF NOT EXISTS public.arena_sessions (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  game       text NOT NULL CHECK (game IN ('universities','careers','lessons')),
  questions  smallint NOT NULL CHECK (questions BETWEEN 1 AND 20),
  correct    smallint NOT NULL CHECK (correct >= 0 AND correct <= questions),
  xp         smallint NOT NULL DEFAULT 0 CHECK (xp BETWEEN 0 AND 60),
  day        date NOT NULL DEFAULT current_date,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS arena_sessions_user_day_idx
  ON public.arena_sessions (user_id, day);

ALTER TABLE public.arena_sessions ENABLE ROW LEVEL SECURITY;

-- Faqat o'z natijalarini ko'radi va qo'shadi. UPDATE/DELETE uchun policy
-- YO'Q: o'tmish kun XPsini qayta yozib bo'lmaydi.
DROP POLICY IF EXISTS arena_sessions_select_own ON public.arena_sessions;
CREATE POLICY arena_sessions_select_own ON public.arena_sessions
  FOR SELECT TO authenticated USING (user_id = auth.uid());

DROP POLICY IF EXISTS arena_sessions_insert_own ON public.arena_sessions;
CREATE POLICY arena_sessions_insert_own ON public.arena_sessions
  FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());

GRANT SELECT, INSERT ON public.arena_sessions TO authenticated;

-- ------------------------------------------------------------------ XP qoidalari
-- Bittasi — o'zgaruvchi, shu yerda yozilgan, interfeysda sanalmaydi.
--   vazifa (reja) 20 · vazifa (dashboard) 10 · dars 15 · test 60
--   mentorga savol 4 (kuniga 30 XPdan ortiq emas) · arena XP yozuvda turadi
-- Daraja: N-daraja poly = 50·(N-1)·N  →  1:0, 2:100, 3:300, 4:600, 5:1000…

CREATE OR REPLACE FUNCTION public.mobile_home(p_user uuid DEFAULT auth.uid())
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path = public, pg_temp AS $$
DECLARE
  v_role text := coalesce(
    nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role', 'anon');
  v_tz text;
  v_today date;
  v_week_start date;
  v_roadmap_today int := 0;
  v_roadmap_done_today int := 0;
  v_dash_today int := 0;
  v_dash_done_today int := 0;
  v_arena_today_xp int := 0;
  v_arena_rounds_today int := 0;
  v_lesson_today int := 0;
  v_mentor_today int := 0;
  v_total int := 0;
  v_today_xp int := 0;
  v_week_xp int := 0;
  v_level int;
  v_floor int;
  v_next int;
  v_streak jsonb;
  v_goal_days int;
  v_career text;
  v_unread int;
  out jsonb;
BEGIN
  IF v_role = 'anon' OR p_user IS NULL THEN
    RAISE EXCEPTION 'Bu bo‘lim uchun tizimga kirish kerak' USING ERRCODE = '42501';
  END IF;

  -- `p_user` parametrik qoldirilgan (admin/ims chaqiruvi uchun), lekin funksiya
  -- SECURITY DEFINER — RLS uni to'xtatmaydi. Shu sabab oddiy foydalanuvchi
  -- begona UUID berib boshqa o'quvchining XP/vazifasini o'qiy olmasin:
  -- `service_role`dan tashqari hamma holatda p_user o'z subjektiga teng bo'lishi shart.
  IF v_role <> 'service_role' AND p_user IS DISTINCT FROM auth.uid() THEN
    RAISE EXCEPTION 'Bu bo‘lim uchun tizimga kirish kerak' USING ERRCODE = '42501';
  END IF;

  v_tz := public.study_timezone(p_user);
  v_today := public.study_day_of(now(), p_user);
  v_week_start := v_today - (extract(isodow from v_today)::int - 1);

  -- Bugungi reja vazifalari (muddati bugun bo'lganlar).
  SELECT count(*), count(*) FILTER (WHERE t.is_completed)
    INTO v_roadmap_today, v_roadmap_done_today
    FROM public.roadmap_tasks t
   WHERE t.user_id = p_user AND t.due_date = v_today;

  SELECT count(*), count(*) FILTER (WHERE d.done)
    INTO v_dash_today, v_dash_done_today
    FROM public.dashboard_tasks d
   WHERE d.user_id = p_user AND d.due_date = v_today;

  SELECT count(*), coalesce(sum(s.xp), 0)
    INTO v_arena_rounds_today, v_arena_today_xp
    FROM public.arena_sessions s
   WHERE s.user_id = p_user AND s.day = v_today;

  SELECT count(*) INTO v_lesson_today
    FROM public.lesson_progress lp
   WHERE lp.user_id = p_user AND lp.completed
     AND (coalesce(lp.completed_at, lp.updated_at) AT TIME ZONE v_tz)::date = v_today;

  SELECT count(*) INTO v_mentor_today
    FROM public.chat_messages m
     JOIN public.conversations c ON c.id = m.conversation_id
   WHERE c.user_id = p_user AND m.role = 'user'
     AND (m.created_at AT TIME ZONE v_tz)::date = v_today;

  -- Jami XP — butun tarix.
  v_total :=
    (SELECT count(*) * 20 FROM public.roadmap_tasks t
      WHERE t.user_id = p_user AND t.is_completed)
  + (SELECT count(*) * 10 FROM public.dashboard_tasks d
      WHERE d.user_id = p_user AND d.done)
  + (SELECT count(*) * 15 FROM public.lesson_progress lp
      WHERE lp.user_id = p_user AND lp.completed)
  + (SELECT count(*) * 60 FROM public.assessment_results r
      WHERE r.user_id = p_user)
  + (SELECT coalesce(sum(x), 0) FROM (
        SELECT least(count(*) * 4, 30) AS x
          FROM public.chat_messages m
           JOIN public.conversations c ON c.id = m.conversation_id
         WHERE c.user_id = p_user AND m.role = 'user'
         GROUP BY (m.created_at AT TIME ZONE v_tz)::date
      ) per_day)
  + (SELECT coalesce(sum(s.xp), 0) FROM public.arena_sessions s WHERE s.user_id = p_user);

  -- Bugungi XP — BAJARILGAN sanasi bo'yicha (muddati bugun bo'lgan emas):
  -- `today.tasks` muddatni, `xp.today` faktik ishni olchaydi.
  v_today_xp :=
    (SELECT count(*) * 20 FROM public.roadmap_tasks t
      WHERE t.user_id = p_user AND t.is_completed
        AND (t.completed_at AT TIME ZONE v_tz)::date = v_today)
  + (SELECT count(*) * 10 FROM public.dashboard_tasks d
      WHERE d.user_id = p_user AND d.done
        AND (d.updated_at AT TIME ZONE v_tz)::date = v_today)
  + v_lesson_today * 15
  + v_arena_today_xp
  + least(v_mentor_today * 4, 30)
  + (SELECT count(*) * 60 FROM public.assessment_results r
      WHERE r.user_id = p_user AND (r.created_at AT TIME ZONE v_tz)::date = v_today);

  v_week_xp :=
    (SELECT count(*) * 20 FROM public.roadmap_tasks t
      WHERE t.user_id = p_user AND t.is_completed
        AND (t.completed_at AT TIME ZONE v_tz)::date >= v_week_start)
  + (SELECT count(*) * 10 FROM public.dashboard_tasks d
      WHERE d.user_id = p_user AND d.done
        AND (d.updated_at AT TIME ZONE v_tz)::date >= v_week_start)
  + (SELECT count(*) * 15 FROM public.lesson_progress lp
      WHERE lp.user_id = p_user AND lp.completed
        AND (coalesce(lp.completed_at, lp.updated_at) AT TIME ZONE v_tz)::date >= v_week_start)
  + (SELECT coalesce(sum(s.xp), 0) FROM public.arena_sessions s
      WHERE s.user_id = p_user AND s.day >= v_week_start)
  + (SELECT count(*) * 60 FROM public.assessment_results r
      WHERE r.user_id = p_user
        AND (r.created_at AT TIME ZONE v_tz)::date >= v_week_start)
  + (SELECT coalesce(sum(x), 0) FROM (
        SELECT least(count(*) * 4, 30) AS x
          FROM public.chat_messages m
           JOIN public.conversations c ON c.id = m.conversation_id
         WHERE c.user_id = p_user AND m.role = 'user'
           AND (m.created_at AT TIME ZONE v_tz)::date >= v_week_start
         GROUP BY (m.created_at AT TIME ZONE v_tz)::date
      ) per_day);

  v_level := greatest(1, floor((1 + sqrt(1 + v_total::numeric / 12.5)) / 2)::int);
  v_floor := 50 * (v_level - 1) * v_level;
  v_next  := 50 * v_level * (v_level + 1);

  v_streak := public.study_streak(p_user);

  -- Haftalik maqsad — o'quvchining O'Z jadvalidan: kunlar soni × 100 XP.
  v_goal_days := coalesce(
    (SELECT (c ->> 'daysPerWeek')::int FROM public.study_cadence(p_user) c), 5);

  SELECT goal_career INTO v_career FROM public.learning_preferences WHERE user_id = p_user;

  SELECT count(*) INTO v_unread FROM public.notifications n
   WHERE n.user_id = p_user AND NOT n.is_read;

  SELECT jsonb_build_object(
    'xp', jsonb_build_object('total', v_total, 'today', v_today_xp, 'week', v_week_xp),
    'level', jsonb_build_object(
      'current', v_level,
      'floor', v_floor,
      'next', v_next,
      'progress', CASE WHEN v_next > v_floor
        THEN round(((v_total - v_floor)::numeric / (v_next - v_floor)) * 100)
        ELSE 0 END),
    'streak', jsonb_build_object(
      'current', coalesce((v_streak ->> 'current')::int, 0),
      'best', coalesce((v_streak ->> 'best')::int, 0),
      'activeDays', coalesce((v_streak ->> 'activeDays')::int, 0)),
    'today', jsonb_build_object(
      'tasks', v_roadmap_today + v_dash_today,
      'done', v_roadmap_done_today + v_dash_done_today,
      'left', greatest(0, (v_roadmap_today - v_roadmap_done_today) + (v_dash_today - v_dash_done_today)),
      'percent', CASE WHEN v_roadmap_today + v_dash_today > 0
        THEN round(((v_roadmap_done_today + v_dash_done_today)::numeric /
                    (v_roadmap_today + v_dash_today)) * 100)
        ELSE 0 END),
    'weekly', jsonb_build_object('goal', v_goal_days * 100, 'done', v_week_xp),
    'challenge', jsonb_build_array(
      jsonb_build_object('kind', 'arena', 'label', 'Brain Arenaʼda bir raund oʻynang',
        'done', v_arena_rounds_today > 0, 'amount', 40),
      jsonb_build_object('kind', 'lesson', 'label', 'Kamida bitta darsni yakunlang',
        'done', v_lesson_today > 0, 'amount', 50),
      jsonb_build_object('kind', 'mentor', 'label', 'AI mentorga savol yuboring',
        'done', v_mentor_today > 0, 'amount', 30)),
    'unread', v_unread,
    'goalCareer', v_career,
    'hasRoadmap', EXISTS (SELECT 1 FROM public.roadmaps r
      WHERE r.user_id = p_user AND r.status IN ('active','draft')),
    'hasResult', EXISTS (SELECT 1 FROM public.assessment_results r WHERE r.user_id = p_user),
    'todayIso', v_today::text
  ) INTO out;

  RETURN out;
END;
$$;

-- `FROM PUBLIC` yetarli EMAS: Supabase default privileges `anon`ga EXECUTE
-- beradi, `p_user` parametrini istalgan kishi bera oladimi deganidir. Shu sabab
-- `anon` alohida yopiladi (PROD'da 2026-12-17 shu teshik bilan tekshirildi).
REVOKE ALL ON FUNCTION public.mobile_home(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.mobile_home(uuid) TO authenticated, service_role;

-- ------------------------------------------------------- arena natijasi (yozish)
-- Kunlik limit: 8 raund. Limitdan oshsa yozuv qo'silmaydi va sababi qaytadi —
-- interfeys buni «bugungi limit tugadi» deb ochiq aytadi.

CREATE OR REPLACE FUNCTION public.arena_record(
  p_game text,
  p_questions smallint,
  p_correct smallint
)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp AS $$
DECLARE
  v_role text := coalesce(
    nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role', 'anon');
  v_uid uuid := auth.uid();
  v_tz text;
  v_today date;
  v_rounds int;
  v_xp int;
BEGIN
  IF v_role = 'anon' OR v_uid IS NULL THEN
    RAISE EXCEPTION 'Natijani yozish uchun tizimga kiring' USING ERRCODE = '42501';
  END IF;

  IF p_game NOT IN ('universities','careers','lessons') THEN
    RAISE EXCEPTION 'Nomaʼlum oʻyin: %', p_game USING ERRCODE = '22023';
  END IF;
  IF p_questions IS NULL OR p_questions < 1 OR p_questions > 20 THEN
    RAISE EXCEPTION 'Savollar soni 1..20 oraligʻida boʻlsin' USING ERRCODE = '22023';
  END IF;
  IF p_correct IS NULL OR p_correct < 0 OR p_correct > p_questions THEN
    RAISE EXCEPTION 'Toʻgʻri javob savollar sonidan koʐpa boʻlolmaydi' USING ERRCODE = '22023';
  END IF;

  v_tz := public.study_timezone(v_uid);
  v_today := public.study_day_of(now(), v_uid);

  SELECT count(*) INTO v_rounds FROM public.arena_sessions s
   WHERE s.user_id = v_uid AND s.day = v_today;

  IF v_rounds >= 8 THEN
    RETURN jsonb_build_object('accepted', false, 'xp', 0, 'reason', 'daily_limit');
  END IF;

  v_xp := least(p_correct * 5, 60);

  INSERT INTO public.arena_sessions (user_id, game, questions, correct, xp, day)
    VALUES (v_uid, p_game, p_questions, p_correct, v_xp, v_today);

  RETURN jsonb_build_object('accepted', true, 'xp', v_xp, 'reason', NULL);
END;
$$;

REVOKE ALL ON FUNCTION public.arena_record(text, smallint, smallint) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.arena_record(text, smallint, smallint) TO authenticated, service_role;
