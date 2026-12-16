-- 20261216100000_telegram_reminders.sql
-- ---------------------------------------------------------------------------
-- TELEGRAM ESLATMALARI — o'quvchini qaytarib keladigan tashqi kanal.
--
-- Nega kerak: bildirishnoma qo'ng'irog'i (`notifications`) faqat SAYTGA KIRGAN
-- odamga yetadi. pg_cron va pg_net PROD'da yo'q (2026-12-16 tekshirildi),
-- SMTP sozlanmagan — ya'ni saytga kirmagan o'quvchiga yetib boradigan kanal
-- umuman yo'q. Telegram esa O'zbekistonda bepul, deyarli har telefonoda bor va
-- `@keleshekai_bot` kirish uchun allaqachon ishlaydi.
--
-- Xavfsizlik modeli (buni buzsa — bot orqali begona hisobga xabar yuborish
-- mumkin bo'lib qoladi):
--   1) Tashabbus foydalanuvchining o'zidan: ilova `telegram_link_start()`
--      orqali bir martalik KOD oladi; kod faqat shu kishiga ko'rsatiladi va
--      30 daqiqada eskiradi.
--   2) Botga yozilganda Telegram `id`ni O'ZI yuboradi — uni qalbaki qilib
--      bo'lmaydi (webhook maxfiy belgi bilan himoyalangan).
--   3) Kod + Telegram `id` birga mos kelsagina `linked = true` bo'ladi.
--      Shuning uchun `linked`/`telegram_id`/`enabled`ga mijoz tomonidan yozish
--      uchun INSERT/UPDATE policy QASDAN yo'q — yozish SECURITY DEFINER
--      funksiyalarda.
--   4) `telegram_id` UNIQUE: bitta bot-suhbat bitta hisobga xizmat qiladi.
--
-- Xabar MATNI bazada emas, Edge Function'da (`telegram-bot/index.ts`) yasaladi:
-- bazadan faqat HAQIQI sonlar chiqadi. Vazifa bo'lmasa `telegram_due_digests()`
-- bo'sh ro'yxat qaytaradi va xabar umuman yuborilmaydi — bo'sh kundagi
-- «ajab, siz kutyapmiz!» spam'i yo'q.
-- ---------------------------------------------------------------------------

-- ------------------------------------------------------------ 1. obuna holati
CREATE TABLE IF NOT EXISTS public.telegram_reminders (
  user_id         uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  telegram_id     bigint UNIQUE,
  username        text,
  -- Kutilayotgan bog'lanish kodi — `linked = false` bo'lganda ma'noli.
  link_code       text UNIQUE,
  code_created_at timestamptz,
  linked          boolean NOT NULL DEFAULT false,
  linked_at       timestamptz,
  enabled         boolean NOT NULL DEFAULT false,
  locale          text NOT NULL DEFAULT 'uz' CHECK (locale IN ('uz','kaa','ru','en')),
  -- Xabar shu MAHALLIY soatda va undan keyingi birinchi qulay soatda chiqadi
  -- (cron soatda bir marta ishga tushadi).
  digest_hour     smallint NOT NULL DEFAULT 20 CHECK (digest_hour BETWEEN 0 AND 23),
  last_digest_at  timestamptz,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),
  CHECK (linked = (telegram_id IS NOT NULL))
);

CREATE INDEX IF NOT EXISTS telegram_reminders_due_idx
  ON public.telegram_reminders (digest_hour, user_id) WHERE enabled;

ALTER TABLE public.telegram_reminders ENABLE ROW LEVEL SECURITY;

-- O'qish: faqat o'z qatori.
DROP POLICY IF EXISTS "telegram_reminders_own_select" ON public.telegram_reminders;
CREATE POLICY "telegram_reminders_own_select" ON public.telegram_reminders
  FOR SELECT TO authenticated USING (user_id = auth.uid());
-- `enabled` kaliti bilan foydalanuvchi o'zi ishlashi uchun (20261214122700
-- dagi GUC-belgi usuliga qaraganda soddaroq: bu yerda xabar matni emas, faqat
-- o'z xohishi yoziladi). Bog'lanish ustunlari grantsiz yopiq.
DROP POLICY IF EXISTS "telegram_reminders_own_toggle" ON public.telegram_reminders;
CREATE POLICY "telegram_reminders_own_toggle" ON public.telegram_reminders
  FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

DROP TRIGGER IF EXISTS telegram_reminders_set_updated_at ON public.telegram_reminders;
CREATE TRIGGER telegram_reminders_set_updated_at BEFORE UPDATE ON public.telegram_reminders
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ------------------------------------------------------------ 2. yuborish jurnali
-- «Nechta xabar ketdi, nechta ishlamadi» javobi so'zda emas, qatorlarda
-- bo'lsin — shu jurnal o'sani o'lchaydi (403 = bot bloklangan ham ko'rinadi).
CREATE TABLE IF NOT EXISTS public.telegram_message_log (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id     uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  telegram_id bigint,
  kind        text NOT NULL CHECK (kind IN ('digest','welcome','command','error')),
  ok          boolean NOT NULL,
  error       text,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS telegram_message_log_user_idx
  ON public.telegram_message_log (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS telegram_message_log_created_idx
  ON public.telegram_message_log (created_at DESC);

ALTER TABLE public.telegram_message_log ENABLE ROW LEVEL SECURITY;
-- BIROR POLICY YO'Q: jurnalni necha o'quvchi, necha xabar — hech kim REST
-- orqali ko'rmaydi. O'qish service_role yoki admin SQL konsolida.

REVOKE ALL ON public.telegram_reminders FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.telegram_message_log FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.telegram_reminders TO authenticated;
GRANT UPDATE (enabled) ON public.telegram_reminders TO authenticated;
GRANT ALL ON public.telegram_reminders TO service_role;
GRANT ALL ON public.telegram_message_log TO service_role;

-- ------------------------------------------------------------ 3. bog'lash kodi
CREATE OR REPLACE FUNCTION public.telegram_link_start()
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_row public.telegram_reminders%ROWTYPE;
  v_code text;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Eslatma ulash uchun tizimga kiring' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_row FROM public.telegram_reminders WHERE user_id = v_uid;

  -- Allaqachon bog'langan: yangi kod kerak emas, holatni qaytaramiz.
  IF v_row.linked THEN
    RETURN jsonb_build_object('linked', true, 'code', NULL, 'locale', v_row.locale,
                              'digest_hour', v_row.digest_hour);
  END IF;

  v_code := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10));
  INSERT INTO public.telegram_reminders (user_id, link_code, code_created_at)
  VALUES (v_uid, v_code, now())
  ON CONFLICT (user_id) DO UPDATE
    SET link_code = EXCLUDED.link_code,
        code_created_at = EXCLUDED.code_created_at,
        updated_at = now();

  RETURN jsonb_build_object('linked', false, 'code', v_code, 'expires_in', 1800);
END;
$$;

-- Kod + Telegram `id` mosligini tekshiradi. Chaqiruvchi — edge funksiya
-- (service_role); JWT'siz keladi, shuning uchun auth.uid()'ga tayanmaymiz.
-- ============================================================================
-- Xavfsizlik: quyidagi beshta funksiya JADVAL GRANT'idan tashqari o'z ichida ham
-- tekshiradi. `REVOKE ... FROM PUBLIC, authenticated` PostgREST'da yetarli,
-- ammo lokal shim grantlarni bajonidil o'tkazadi (db.mjs faqat RLS'ni taqlid
-- qiladi). Shuning uchun ikkinji daraja: JWT bilan kelgan istalgan so'rov
-- service_role bo'lmasa rad etiladi. JWT bo'lmagan kontekst (migratsiya,
-- dashboard SQL, lokal skript) — serverning o'zi, unga ruxsat.
-- ============================================================================
CREATE OR REPLACE FUNCTION public.telegram_assert_service()
RETURNS void
LANGUAGE plpgsql STABLE
AS $$
BEGIN
  IF nullif(current_setting('request.jwt.claims', true), '') IS NOT NULL
     AND coalesce(auth.jwt() ->> 'role', '') <> 'service_role' THEN
    RAISE EXCEPTION 'Bu funksiyani faqat server (service_role) chaqira oladi'
      USING ERRCODE = '42501';
  END IF;
END;
$$;
REVOKE ALL ON FUNCTION public.telegram_assert_service() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.telegram_assert_service() TO service_role;

CREATE OR REPLACE FUNCTION public.telegram_complete_link(
  p_code text,
  p_telegram_id bigint,
  p_username text DEFAULT NULL,
  p_language text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_row public.telegram_reminders%ROWTYPE;
  v_locale text := lower(trim(coalesce(p_language, '')));
BEGIN
  PERFORM public.telegram_assert_service();
  IF p_code IS NULL OR p_telegram_id IS NULL OR p_telegram_id <= 0 THEN
    RAISE EXCEPTION 'Kod va toʻgʻri Telegram raqami talab qilinadi' USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v_row
    FROM public.telegram_reminders
   WHERE link_code = upper(trim(p_code));

  IF v_row.user_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'unknown_code');
  END IF;
  IF v_row.code_created_at IS NULL
     OR v_row.code_created_at < now() - interval '30 minutes' THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'expired', 'user_id', v_row.user_id);
  END IF;

  -- Bitta bot-suhbat bitta hisobga: eski egasining bog'lamasini uzamiz
  -- (qatorini o'chirmaymiz — sozlamalari qolsin), lekin endi unga yuborilmaydi.
  UPDATE public.telegram_reminders
     SET telegram_id = NULL, linked = false, linked_at = NULL, enabled = false,
         updated_at = now()
   WHERE telegram_id = p_telegram_id AND user_id <> v_row.user_id;

  UPDATE public.telegram_reminders
     SET telegram_id = p_telegram_id,
         username = left(nullif(trim(coalesce(p_username, '')), ''), 64),
         linked = true,
         linked_at = now(),
         enabled = true,
         -- Tilni bot interfeys tili bilan to'g'rilaymiz: foydalanuvchi
         -- Telegram tilini o'zi tanlagan, u ilovadagidan yangiroq.
         locale = CASE WHEN v_locale IN ('uz','kaa','ru','en') THEN v_locale ELSE v_row.locale END,
         link_code = NULL,
         code_created_at = NULL,
         updated_at = now()
   WHERE user_id = v_row.user_id;

  RETURN jsonb_build_object('ok', true, 'user_id', v_row.user_id,
                            'locale', CASE WHEN v_locale IN ('uz','kaa','ru','en')
                                           THEN v_locale ELSE v_row.locale END);
END;
$$;

-- ---------------------------------------------------------- 4. holat / sozlash
CREATE OR REPLACE FUNCTION public.telegram_reminder_state()
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_row public.telegram_reminders%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Hisob topilmadi' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_row FROM public.telegram_reminders WHERE user_id = v_uid;

  RETURN jsonb_build_object(
    'linked', coalesce(v_row.linked, false),
    'enabled', coalesce(v_row.enabled, false),
    'locale', coalesce(v_row.locale, 'uz'),
    'digest_hour', coalesce(v_row.digest_hour, 20),
    'username', v_row.username,
    'pending_code', CASE WHEN coalesce(v_row.linked, false) THEN NULL ELSE v_row.link_code END,
    'code_age', CASE WHEN v_row.code_created_at IS NULL THEN NULL
                     ELSE round(extract(epoch FROM (now() - v_row.code_created_at))::numeric)::int
                END,
    'last_digest_at', v_row.last_digest_at,
    'has_roadmap', EXISTS (SELECT 1 FROM public.roadmaps rm
                            WHERE rm.user_id = v_uid AND rm.status = 'active')
  );
END;
$$;

-- Ikki yo'l bilan ishlaydi: `p_telegram_id` bo'lsa — bot orqali (JWT yo'q),
-- bo'lmasa — saytga o'tirgan foydalanuvchi o'zi uchun.
CREATE OR REPLACE FUNCTION public.telegram_update_prefs(
  p_enabled boolean DEFAULT NULL,
  p_locale  text DEFAULT NULL,
  p_hour    smallint DEFAULT NULL,
  p_telegram_id bigint DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user uuid;
BEGIN
  -- Bot yo'li (Telegram id orqali) faqat servergacha: aks holda istalgan
  -- foydalanuvchi begona chatning sozlamasini o'zgartira olardi.
  IF p_telegram_id IS NOT NULL THEN
    PERFORM public.telegram_assert_service();
    SELECT user_id INTO v_user FROM public.telegram_reminders WHERE telegram_id = p_telegram_id;
  ELSIF auth.uid() IS NOT NULL THEN
    SELECT user_id INTO v_user FROM public.telegram_reminders WHERE user_id = auth.uid();
  ELSE
    RAISE EXCEPTION 'Tizimga kiring' USING ERRCODE = '42501';
  END IF;

  IF v_user IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'not_linked');
  END IF;
  IF p_locale IS NOT NULL AND p_locale NOT IN ('uz','kaa','ru','en') THEN
    RAISE EXCEPTION 'Nomaʼlum til: %', p_locale USING ERRCODE = '22023';
  END IF;
  IF p_hour IS NOT NULL AND (p_hour < 6 OR p_hour > 23) THEN
    RAISE EXCEPTION 'Soat 06–23 oraligʻida boʻlsin' USING ERRCODE = '22023';
  END IF;

  UPDATE public.telegram_reminders
     SET enabled = coalesce(p_enabled, enabled),
         locale = coalesce(p_locale, locale),
         digest_hour = coalesce(p_hour, digest_hour),
         updated_at = now()
   WHERE user_id = v_user;

  RETURN jsonb_build_object('ok', true, 'enabled', coalesce(p_enabled, true),
                            'locale', coalesce(p_locale, 'uz'),
                            'digest_hour', coalesce(p_hour, 20));
END;
$$;

-- Bot JWT'siz ishlaydi: foydalanuvchining tilini/soatini Telegram `id`i
-- bo'yicha o'qiydi. Edge funksiya (service_role) chaqiradi.
CREATE OR REPLACE FUNCTION public.telegram_prefs_by_id(p_telegram_id bigint)
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_out jsonb;
BEGIN
  PERFORM public.telegram_assert_service();
  SELECT jsonb_build_object(
    'linked', coalesce(r.linked, false),
    'enabled', coalesce(r.enabled, false),
    'locale', coalesce(r.locale, 'uz'),
    'digest_hour', coalesce(r.digest_hour, 20),
    'user_id', r.user_id
  )
    INTO v_out
    FROM public.telegram_reminders r
   WHERE r.telegram_id = p_telegram_id;
  RETURN v_out;
END;
$$;

-- Bot bloklangan (403) yoki foydalanuvchi `/stop` deb yozgan.
CREATE OR REPLACE FUNCTION public.telegram_disable(p_telegram_id bigint, p_reason text)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  PERFORM public.telegram_assert_service();
  UPDATE public.telegram_reminders
     SET enabled = false, updated_at = now()
   WHERE telegram_id = p_telegram_id;
  INSERT INTO public.telegram_message_log (telegram_id, kind, ok, error)
  VALUES (p_telegram_id, 'error', false, left(coalesce(nullif(p_reason, ''), 'unknown'), 200));
END;
$$;

-- ------------------------------------------------------ 5. kunlik xabar ma'lumoti
CREATE OR REPLACE FUNCTION public.telegram_due_digests(p_now timestamptz DEFAULT now())
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  r record;
  v_tz text;
  v_local timestamp;
  v_day date;
  v_roadmap_id uuid;
  v_goal text;
  v_target date;
  v_progress int;
  v_tasks jsonb;
  v_today int;
  v_overdue int;
  v_minutes int;
  v_streak jsonb;
  v_week_done int;
  v_week_start date;
  v_last_act date;
  v_idle int;
  v_weeks_left int;
  v_out jsonb := '[]'::jsonb;
BEGIN
  PERFORM public.telegram_assert_service();
  FOR r IN
    SELECT rm.user_id, rm.telegram_id, rm.locale, rm.digest_hour, rm.last_digest_at
      FROM public.telegram_reminders rm
     WHERE rm.enabled AND rm.linked
     ORDER BY rm.digest_hour, rm.user_id
     LIMIT 400
  LOOP
    v_tz := public.study_timezone(r.user_id);
    v_local := p_now AT TIME ZONE v_tz;
    v_day := v_local::date;

    CONTINUE WHEN (extract(hour FROM v_local::time)::int) < r.digest_hour::int;
    -- Bir kunda bitta xabar. Xato bo'lsa ham qayta urilmaydi: soatda bir
    -- ishlaydigan cron bir kishiga spam qilmasin.
    CONTINUE WHEN r.last_digest_at IS NOT NULL
      AND (r.last_digest_at AT TIME ZONE v_tz)::date >= v_day;

    SELECT rm.id, coalesce(nullif(trim(rm.goal_career), ''), nullif(trim(rm.title), ''), ''),
           rm.target_date, rm.progress
      INTO v_roadmap_id, v_goal, v_target, v_progress
      FROM public.roadmaps rm
     WHERE rm.user_id = r.user_id AND rm.status = 'active'
     ORDER BY rm.updated_at DESC LIMIT 1;

    CONTINUE WHEN v_roadmap_id IS NULL;

    -- Bugungi va kechikkan ochiq vazifalar.
    SELECT count(*) FILTER (WHERE t.due_date = v_day)::int,
           count(*) FILTER (WHERE t.due_date < v_day)::int,
           coalesce(sum(coalesce(t.minutes_est, 25)) FILTER (WHERE t.due_date = v_day), 0)::int
      INTO v_today, v_overdue, v_minutes
      FROM public.roadmap_tasks t
      JOIN public.roadmap_stages s ON s.id = t.stage_id
     WHERE t.user_id = r.user_id AND s.roadmap_id = v_roadmap_id
       AND NOT t.is_completed AND t.due_date IS NOT NULL AND t.due_date <= v_day;

    CONTINUE WHEN v_today = 0 AND v_overdue = 0;

    -- Kartochkaga kiradigan birinchi 3 vazifa (avval kechikkanlari).
    SELECT coalesce(jsonb_agg(jsonb_build_object(
             'title', left(x.title, 90),
             'minutes', coalesce(x.minutes_est, 25),
             'overdue', x.due_date < v_day
           )), '[]'::jsonb)
      INTO v_tasks
      FROM (
        SELECT t.title, t.minutes_est, t.due_date
          FROM public.roadmap_tasks t
          JOIN public.roadmap_stages s ON s.id = t.stage_id
         WHERE t.user_id = r.user_id AND s.roadmap_id = v_roadmap_id
           AND NOT t.is_completed AND t.due_date IS NOT NULL AND t.due_date <= v_day
         ORDER BY (t.due_date < v_day) DESC, t.due_date, t.order_index
         LIMIT 3
      ) x;

    v_streak := public.study_streak(r.user_id);

    v_week_start := v_day - public.study_weekday_of(v_day);
    SELECT coalesce(sum(tasks_done), 0)::int INTO v_week_done
      FROM public.study_day_stats
     WHERE user_id = r.user_id AND day BETWEEN v_week_start AND v_day;

    -- Necha kundan beri faol emas — «yo'qotdik» turkumi shundan.
    SELECT max(day) INTO v_last_act FROM public.study_day_stats
     WHERE user_id = r.user_id AND (tasks_done > 0 OR minutes_done > 0);
    v_idle := CASE WHEN v_last_act IS NULL THEN NULL ELSE (v_day - v_last_act)::int END;

    v_weeks_left := CASE WHEN v_target IS NULL THEN NULL
                         ELSE greatest(0, ceil((v_target - v_day) / 7.0)::int) END;

    v_out := v_out || jsonb_build_array(jsonb_build_object(
      'user_id', r.user_id,
      'telegram_id', r.telegram_id,
      'locale', r.locale,
      'kind', CASE WHEN v_idle IS NOT NULL AND v_idle >= 3 THEN 'comeback' ELSE 'digest' END,
      'goal', left(v_goal, 60),
      'tasks', v_tasks,
      'task_count', v_today,
      'overdue', v_overdue,
      'minutes', v_minutes,
      'streak', coalesce((v_streak ->> 'current')::int, 0),
      'best', coalesce((v_streak ->> 'best')::int, 0),
      'week_done', coalesce(v_week_done, 0),
      'weeks_left', v_weeks_left,
      'idle_days', v_idle,
      'is_week_end', public.study_weekday_of(v_day) = 6,
      'progress', coalesce(v_progress, 0)
    ));

    EXIT WHEN jsonb_array_length(v_out) >= 150;
  END LOOP;

  RETURN v_out;
END;
$$;

-- Natijani yozadi. `last_digest_at` muvaffaqiyatsiz urinishda ham yangilanadi
-- (bir kunda bir marta), jurnal esa ikkala holatni saqlaydi.
CREATE OR REPLACE FUNCTION public.telegram_record_send(
  p_user_id uuid,
  p_telegram_id bigint,
  p_kind text,
  p_ok boolean,
  p_error text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  PERFORM public.telegram_assert_service();
  IF p_kind IN ('digest', 'comeback') THEN
    UPDATE public.telegram_reminders
       SET last_digest_at = now(), updated_at = now()
     WHERE user_id = p_user_id;
    INSERT INTO public.telegram_message_log (user_id, telegram_id, kind, ok, error)
    VALUES (p_user_id, p_telegram_id, 'digest', p_ok,
            left(nullif(coalesce(p_error, ''), ''), 200));
  ELSE
    INSERT INTO public.telegram_message_log (user_id, telegram_id, kind, ok, error)
    VALUES (p_user_id, p_telegram_id,
            CASE WHEN p_kind IN ('welcome', 'command') THEN p_kind ELSE 'error' END,
            p_ok, left(nullif(coalesce(p_error, ''), ''), 200));
  END IF;
END;
$$;

-- ---------------------------------------------------------------- 6. huquqlar
REVOKE ALL ON FUNCTION public.telegram_link_start() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.telegram_reminder_state() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.telegram_update_prefs(boolean, text, smallint, bigint) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.telegram_complete_link(text, bigint, text, text) FROM PUBLIC, anon, authenticated;
-- Boshqa kishining til/soatini bilib olmaslik uchun: faqat edge funksiya.
REVOKE ALL ON FUNCTION public.telegram_prefs_by_id(bigint) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.telegram_disable(bigint, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.telegram_due_digests(timestamptz) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.telegram_record_send(uuid, bigint, text, boolean, text) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.telegram_link_start() TO authenticated;
GRANT EXECUTE ON FUNCTION public.telegram_reminder_state() TO authenticated;
GRANT EXECUTE ON FUNCTION public.telegram_update_prefs(boolean, text, smallint, bigint) TO authenticated;
GRANT EXECUTE ON FUNCTION public.telegram_complete_link(text, bigint, text, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.telegram_disable(bigint, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.telegram_prefs_by_id(bigint) TO service_role;
GRANT EXECUTE ON FUNCTION public.telegram_due_digests(timestamptz) TO service_role;
GRANT EXECUTE ON FUNCTION public.telegram_record_send(uuid, bigint, text, boolean, text) TO service_role;

COMMENT ON TABLE public.telegram_reminders IS
  'Telegram eslatma obunasi; bog''lanish faqat bir martalik kod orqali, linked/telegram_id mijoz yozmaydi.';
COMMENT ON TABLE public.telegram_message_log IS
  'Yuborish journali — kanal ishlayotganini o''lchaydi, yutuq sanagichi emas.';
COMMENT ON FUNCTION public.telegram_due_digests(timestamptz) IS
  'Xabar matnini emas, haqiqiy raqamlarni qaytaradi; ochiq vazifa bo''lmasa bo''sh ro''yxat.';
