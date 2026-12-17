-- 20261217110000_video_integrity.sql
-- Kurs videolari: oʻtkazib yubormaslik, video ichidagi savol va sizdirish izi.
--
-- NEGA KERAK
--   Ustoz videoni yuklaydi — lekin oʻquvchi uni «ochib qoʻyib», oxirigacha
--   sakrab yoki 2 tezlikda oʻtkazib «koʻrdim» deb hisoblashi mumkin edi.
--   Bu uch narsani buzadi: sertifikatning maʼnosi, ustozning mehnati va
--   oylik toʻlovga arziydiroq qiymat.
--
-- MUAMMO (tekshirilgan, 2026-12-17):
--   * `video-playback` heartbeatʼi `video_watch_history.watch_time`ni
--     `position - watch_time` deb hisoblardi — yaʼni 1000 soniyali videoni
--     100 soniyada koʻrib boʻlgan kishi 900 soniya «koʻrilgan vaqt» olardi.
--     Oldinga sakrash toʻliq hisobga yozilardi.
--   * `lesson_progress` shu soniga qarab «bajarilgan» boʻlardi, keyingi dars
--     ochilardi, sertifikat chiqardi.
--   * Videoni istalgan joyidan bosib oʻtkazish mumkin edi (pleyerda cheksiz
--     seek), va «bu joyni tushundingizmi?» degan savol yoʻq edi.
--
-- YECHIM — uch qavat, HAMMASI SERVERDA:
--   1. `record_watch_heartbeat()` — haqiqiy oʻynatilgan vaqtni ikki manbadan
--      solishtiradi: (a) haqiqiy devaqti (`last_watched_at` dan beri oʻtgan
--      vaqt × maksimal tezlik) va (b) pozitsiya siljishi. Siljish devaqti
--      ruxsat etganidan koʻp boʻlsa, ortiqchasi HISOBGA KIRMAYDI va «oʻtkazib
--      yuborish» deb sanaladi. Shu sabab oldinga sakrash imkoniyatni
--      kengaytirmaydi — qancha haqiqat koʻrilsa, shuncha «yura oladi».
--      Qator `FOR UPDATE` bilan bloklanadi: 3 qurilma paralel oʻynatsa ham
--      kredit koʻpaymaydi.
--   2. `lessons.requires_previous` + `lesson_sequence_lock()` — ustoz belgilaydi:
--      «bu darsni oxirigacha koʻrmasa, keyingisi ochilmaydi». Qulf EDGE
--      FUNKSIYASI tomonidan tekshiriladi (signed URL berilmaydi), shuning uchun
--      brauzerdan aylanib oʻtib boʻlmaydi. `lessons_select` RLS siyosatiga
--      TEKMAYMIZ — 20261211000000ʼdagi self-read tuzogʻi (insert().select()
--      42501) qaytib kelmasligi uchun.
--   3. `quiz_questions.at_seconds` — mavjud dars testi jadvali qayta ishlatiladi
--      (yangi jadval YOʻQ): `at_seconds` boʻlsa savol videoni shu soniyada
--      toʻxtatadi. Javob avvalgilari kabi mijozga chiqarilmaydi
--      (`quiz_answer_keys`), baholash `grade_checkpoint()` ichida.
--
-- EKRAN YOZUVI haqida halol qoida: brauzer kadrni ekranga chiqarsa, uni
-- tashqi dastur bilan yozishni HECH BIR kod toʻxtata olmaydi. Shuning uchun
-- bu yerdagi chora — bloklash emas, IZ QOLDIRISH: `init_session` suv belgisiga
-- sessiya kodini qoʻshadi (`Ism | A1B2C3 | 17.12.2026`), `admin_video_trace()`
-- esa shu kod boʻyicha kimga tegishli ekanini topib beradi.

-- ======================================================= 1. koʻrish hisobi
ALTER TABLE public.video_watch_history
  ADD COLUMN IF NOT EXISTS effective_seconds integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS furthest_position integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS skip_events integer NOT NULL DEFAULT 0;

COMMENT ON COLUMN public.video_watch_history.effective_seconds IS
  'Hisobga olingan REAL koʻrish soniyalari (server hisob-kitobi, kredit devaqti bilan cheklangan).';
COMMENT ON COLUMN public.video_watch_history.furthest_position IS
  'Oʻquvchi haqiqat koʻrib yetib borgan chegara — pleyerni oldinga oʻtkazish chegarasi shu.';
COMMENT ON COLUMN public.video_watch_history.skip_events IS
  'Server „siljish devaqtidan koʻp“ deb hisoblagan heartbeat soni — oʻtkazib yuborish belgisi.';

-- ---------------------------------------------------- heartbeat: yagona yozuvchi
CREATE OR REPLACE FUNCTION public.record_watch_heartbeat(
  p_session_id uuid,
  p_position integer,
  p_duration integer
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  -- Kredit devaqti bilan cheklangan: 10 soniyalik heartbeat orasida
  -- koʻpi bilan MAX_CREDIT_RATE × haqiqiy oʻtgan vaqticha oldinga yurish
  -- mumkin. 2.0 — pleyerdagi maksimal tezlikdan (1.5) katta, yaʼni halol
  -- foydalanuvchi hech qachon chekka urilmaydi.
  MAX_CREDIT_RATE numeric := 2.0;
  MAX_ELAPSED_SECONDS integer := 60;   -- orqaga qaytish/sekkinlik uchun bagʻish
  v_role   text := coalesce(
    nullif(current_setting('request.jwt.claims', true), '')::jsonb->>'role',
    'anon'
  );
  v_sess   record;
  v_hist   record;
  v_elapsed integer;
  v_advance integer;
  v_credit integer;
  v_skip boolean;
  v_percent integer;
  v_done boolean;
  v_course integer;
BEGIN
  -- Lokal stackda GRANT/REVOKE ishlamaydi, shuning uchun chaqiruvchi roli
  -- JWT claimsʼda tekshiriladi (qarang: 20261211002000).
  IF v_role <> 'service_role' THEN
    RAISE EXCEPTION 'Bu funksiya faqat server tomonidan chaqiriladi'
      USING ERRCODE = '42501';
  END IF;

  SELECT s.user_id, s.lesson_id, s.video_file_id INTO v_sess
    FROM public.video_playback_sessions s
   WHERE s.id = p_session_id AND s.is_active = true AND s.expires_at > now();
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Sessiya topilmadi yoki muddati oʻtgan' USING ERRCODE = '42501';
  END IF;
  IF v_sess.lesson_id IS NULL THEN
    RAISE EXCEPTION 'Sessiya darsga bogʻlanmagan' USING ERRCODE = '22004';
  END IF;

  INSERT INTO public.video_watch_history
      (user_id, video_file_id, lesson_id, watch_time, last_position,
       effective_seconds, furthest_position, skip_events, completed)
  VALUES (v_sess.user_id, v_sess.video_file_id, v_sess.lesson_id, 0, 0, 0, 0, 0, false)
  ON CONFLICT (user_id, video_file_id) DO NOTHING;

  -- Qatorni kilitleymiz: bir foydalanuvchining bir nechta qurilmasi bir
  -- vaqtda heartbeat yuborsa, kredit ikki marta sanalmaydi.
  SELECT wh.effective_seconds, wh.furthest_position, wh.last_watched_at, wh.skip_events
    INTO v_hist
    FROM public.video_watch_history wh
   WHERE wh.user_id = v_sess.user_id AND wh.video_file_id = v_sess.video_file_id
   FOR UPDATE;

  v_elapsed := least(
    MAX_ELAPSED_SECONDS,
    greatest(0, floor(extract(epoch FROM (now() - coalesce(v_hist.last_watched_at, now()))))::int)
  );
  v_advance := greatest(0, coalesce(p_position, 0) - v_hist.furthest_position);
  v_credit  := least(v_advance, floor(v_elapsed * MAX_CREDIT_RATE)::int);
  v_skip    := v_advance > v_credit;

  v_percent := CASE
    WHEN coalesce(p_duration, 0) > 0
      THEN least(100, greatest(0, round((v_hist.furthest_position + v_credit)::numeric
                                        / p_duration::numeric * 100)::int))
    ELSE 0
  END;
  v_done := v_percent >= 95;

  UPDATE public.video_watch_history
     SET effective_seconds = effective_seconds + v_credit,
         furthest_position = furthest_position + v_credit,
         watch_time        = watch_time + v_credit,
         last_position     = greatest(coalesce(last_position, 0), coalesce(p_position, 0)),
         completion_percentage = (CASE WHEN v_done THEN 100 ELSE v_percent END)::numeric(5,2),
         completed         = coalesce(completed, false) OR v_done,
         skip_events       = skip_events + (CASE WHEN v_skip THEN 1 ELSE 0 END),
         last_watched_at   = now()
   WHERE user_id = v_sess.user_id AND video_file_id = v_sess.video_file_id;

  -- `apply_watch_completion` oʻzgarmadi: u endi pozitsiya emas, server
  -- tasdiqlagan CHEGARANI oladi — shuning uchun 95% boʻsagʻasi faqat haqiqiy
  -- koʻrishdan keyin oʻtiladi. Kurs bosqichi trigger orqali qayta hisoblanadi.
  v_course := public.apply_watch_completion(
    v_sess.user_id, v_sess.lesson_id,
    (v_hist.furthest_position + v_credit), coalesce(p_duration, 0)
  );

  RETURN jsonb_build_object(
    'allowed_seconds', v_hist.furthest_position + v_credit,
    'effective_seconds', v_hist.effective_seconds + v_credit,
    'furthest_position', v_hist.furthest_position + v_credit,
    'percent', CASE WHEN v_done THEN 100 ELSE v_percent END,
    'completed', v_done,
    'skipped', v_skip,
    'skip_events', v_hist.skip_events + (CASE WHEN v_skip THEN 1 ELSE 0 END),
    'course_percent', v_course
  );
END;
$$;

REVOKE ALL ON FUNCTION public.record_watch_heartbeat(uuid, integer, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.record_watch_heartbeat(uuid, integer, integer) TO service_role;

COMMENT ON FUNCTION public.record_watch_heartbeat(uuid, integer, integer) IS
  'Video-playback heartbeatʼi (faqat service_role): real koʻrilgan soniyalarni devaqti bilan cheklaydi, oldinga sakrashni hisoblamaydi, lesson_progress va kurs bosqichini shu chegaradan yangilaydi.';

-- ============================================= 2. ketma-ketlik qulfi (dars davomi)
ALTER TABLE public.lessons
  ADD COLUMN IF NOT EXISTS requires_previous boolean NOT NULL DEFAULT false;

COMMENT ON COLUMN public.lessons.requires_previous IS
  'true — bu dars video orqali 95% koʻrilmasa, keyingi darsning signed URLʼi berilmaydi (ustoz belgilaydi).';

-- `can_view_lesson` (20261211000000) STRUCTURASINI OʻZGARTIRMAYMIZ: u
-- `lessons_select` siyosati orqali INSERT ... RETURNINGʼda ham ishlaydi,
-- shu sabab qatorni qayta oʻqimasligi kerak. Qulf alohida funksiya.
CREATE OR REPLACE FUNCTION public.lesson_sequence_lock(
  p_lesson_id uuid,
  p_user_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_cur  record;
  v_prev record;
  v_done boolean;
  v_prev_has_video boolean;
  v_role text := coalesce(
    nullif(current_setting('request.jwt.claims', true), '')::jsonb->>'role',
    'anon'
  );
BEGIN
  -- Lokal stackda GRANT/REVOKE amalda ishlamaydi (20261211002000), shuning
  -- uchun `p_user_id` ni kirish huquqi BILAN bir xil qilamiz: oddiy foydalanuvchi
  -- boshqa kishining «qancha koʻrdi» holatini soʻray olmasin.
  IF v_role <> 'service_role' AND (auth.uid() IS NULL OR auth.uid() <> p_user_id) THEN
    RAISE EXCEPTION 'Faqat oʻz dars holatingizni soʻray olasiz' USING ERRCODE = '42501';
  END IF;

  IF p_lesson_id IS NULL OR p_user_id IS NULL THEN
    RETURN jsonb_build_object('locked', false);
  END IF;

  SELECT l.id, l.title, l.order_index, l.created_at, cm.order_index AS module_order,
         cm.course_id, c.teacher_id
    INTO v_cur
    FROM public.lessons l
    JOIN public.course_modules cm ON cm.id = l.module_id
    JOIN public.courses c ON c.id = cm.course_id
   WHERE l.id = p_lesson_id;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('locked', false);
  END IF;

  -- Muallif va administrator uchun qulf yoʻq (darsni koʻrib chiqishlari kerak).
  IF v_cur.teacher_id = p_user_id
     OR public.has_role(p_user_id, 'admin')
     OR public.has_role(p_user_id, 'super_admin') THEN
    RETURN jsonb_build_object('locked', false);
  END IF;

  -- Kursdagi «oldingi» dars: modul tartibi, soʻng dars tartibi boʻyicha.
  SELECT pl.id, pl.title, pl.requires_previous INTO v_prev
    FROM public.lessons pl
    JOIN public.course_modules pcm ON pcm.id = pl.module_id
   WHERE pcm.course_id = v_cur.course_id
     AND (pcm.order_index, pl.order_index, pl.created_at)
         < (v_cur.module_order, v_cur.order_index, v_cur.created_at)
   ORDER BY pcm.order_index DESC, pl.order_index DESC, pl.created_at DESC
   LIMIT 1;
  IF NOT FOUND OR NOT v_prev.requires_previous THEN
    RETURN jsonb_build_object('locked', false);
  END IF;

  -- Qulf faqat oldingi darsda KOʻRISHGA YARASHLI video boʻlsa ishlaydi:
  -- matn/test darslar uchun serverda koʻrish tarixi yoʻq (qarang: 20261211005000).
  SELECT EXISTS (
    SELECT 1 FROM public.video_files vf
     WHERE vf.lesson_id = v_prev.id AND vf.processing_status = 'completed'
  ) INTO v_prev_has_video;
  IF NOT v_prev_has_video THEN
    RETURN jsonb_build_object('locked', false);
  END IF;

  SELECT coalesce(lp.completed, false) INTO v_done
    FROM public.lesson_progress lp
   WHERE lp.user_id = p_user_id AND lp.lesson_id = v_prev.id;

  RETURN jsonb_build_object(
    'locked', NOT coalesce(v_done, false),
    'prev_lesson_id', v_prev.id,
    'prev_title', v_prev.title
  );
END;
$$;

REVOKE ALL ON FUNCTION public.lesson_sequence_lock(uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.lesson_sequence_lock(uuid, uuid) TO service_role;

-- Mijoz uchun: foydalanuvchi IDʼsini OʻZI bera olmaydi — auth.uid() ichida.
CREATE OR REPLACE FUNCTION public.my_lesson_lock(p_lesson_id uuid)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT public.lesson_sequence_lock(p_lesson_id, auth.uid());
$$;

REVOKE ALL ON FUNCTION public.my_lesson_lock(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.my_lesson_lock(uuid) TO anon, authenticated;

COMMENT ON FUNCTION public.my_lesson_lock(uuid) IS
  'Oʻquvchining oʻzi uchun dars qulfi holati ({locked, prev_lesson_id, prev_title}). Boshqa foydalanuvchi holatini soʻrab boʻlmaydi.';

-- ===================================================== 3. video ichidagi savol
ALTER TABLE public.quiz_questions
  ADD COLUMN IF NOT EXISTS at_seconds integer
    CHECK (at_seconds IS NULL OR (at_seconds >= 0 AND at_seconds < 86400));

COMMENT ON COLUMN public.quiz_questions.at_seconds IS
  'NULL — dars oxiridagi test savoli. Son — videoni shu soniyada toʻxtatadigan checkpoint savoli.';

-- Ustun ruxsati (20261210190000) roʻyxatini qayta beramiz, lekin `explanation`
-- bilan EMAS — u ustun 20261210192000ʼda olib tashlangan edi.
GRANT SELECT (id, lesson_id, question, options, order_index, at_seconds, created_at)
  ON public.quiz_questions TO authenticated;

-- ------------------------------------- checkpoint holati (javobsiz, oʻquvchiga)
CREATE OR REPLACE FUNCTION public.my_lesson_checkpoints(p_lesson_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user uuid := auth.uid();
  v_items jsonb;
BEGIN
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'Checkpoint savollarini oʻqish uchun tizimga kiring' USING ERRCODE = '42501';
  END IF;
  IF NOT public.can_view_lesson(p_lesson_id, v_user) THEN
    RAISE EXCEPTION 'Bu darsning mazmunini koʻrish huquqingiz yoʻq' USING ERRCODE = '42501';
  END IF;

  SELECT coalesce(jsonb_agg(jsonb_build_object(
      'id', q.id,
      'at_seconds', q.at_seconds,
      'question', q.question,
      'options', coalesce(q.options, '[]'::jsonb),
      'answered_correct', coalesce(a.correct, false)
    ) ORDER BY q.at_seconds, q.order_index NULLS LAST, q.created_at), '[]'::jsonb)
    INTO v_items
    FROM public.quiz_questions q
    LEFT JOIN LATERAL (
      SELECT bool_or(ka.is_correct) AS correct
        FROM public.quiz_attempts ka
       WHERE ka.user_id = v_user AND ka.quiz_question_id = q.id
    ) a ON true
   WHERE q.lesson_id = p_lesson_id AND q.at_seconds IS NOT NULL;

  RETURN v_items;
END;
$$;

REVOKE ALL ON FUNCTION public.my_lesson_checkpoints(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.my_lesson_checkpoints(uuid) TO authenticated;

COMMENT ON FUNCTION public.my_lesson_checkpoints(uuid) IS
  'Darsdagi checkpoint savollari — toʻgʻri javobsiz. Javob quiz_answer_keysda qoladi, baholash grade_checkpoint() ichida.';

-- ------------------------------------- bitta savolni serverda baholash
CREATE OR REPLACE FUNCTION public.grade_checkpoint(p_question_id uuid, p_answer text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user uuid := auth.uid();
  v_q    record;
  v_ok   boolean;
BEGIN
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'Javobni tekshirish uchun tizimga kiring' USING ERRCODE = '42501';
  END IF;

  SELECT q.id, q.lesson_id, k.explanation, k.correct_answer
    INTO v_q
    FROM public.quiz_questions q
    JOIN public.quiz_answer_keys k ON k.quiz_question_id = q.id
   WHERE q.id = p_question_id AND q.at_seconds IS NOT NULL;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Checkpoint savoli topilmadi' USING ERRCODE = 'P0002';
  END IF;
  IF NOT public.can_view_lesson(v_q.lesson_id, v_user) THEN
    RAISE EXCEPTION 'Bu darsni baholash huquqingiz yoʻq' USING ERRCODE = '42501';
  END IF;

  v_ok := p_answer IS NOT NULL AND btrim(p_answer) = v_q.correct_answer;

  INSERT INTO public.quiz_attempts (user_id, quiz_question_id, answer, is_correct)
    VALUES (v_user, v_q.id, coalesce(btrim(p_answer), ''), v_ok);

  -- Izoh javobdan keyin ochiladi (grade_quiz bilan BIR xil qoida), toʻgʻri
  -- javob esa faqat notoʻgʻri urinishdan keyin: aks holda qayta urinish
  -- javobni bepul beradi.
  RETURN jsonb_build_object(
    'is_correct', v_ok,
    'correct_answer', CASE WHEN v_ok THEN NULL ELSE v_q.correct_answer END,
    'explanation', v_q.explanation
  );
END;
$$;

REVOKE ALL ON FUNCTION public.grade_checkpoint(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.grade_checkpoint(uuid, text) TO authenticated;

COMMENT ON FUNCTION public.grade_checkpoint(uuid, text) IS
  'Video checkpoint savolini serverda baholaydi va quiz_attemptsʼga yozadi. Javob faqat notoʻgʻri urinishdan keyin qaytariladi.';

-- ================================================== 4. sizdirish izi (admin)
-- `video_playback_sessions.watermark_text` ichidagi qisqa kod boʻyicha
-- «bu faylni kim sizdirgan» — faqat administrator uchun.
CREATE OR REPLACE FUNCTION public.admin_video_trace(p_code text)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_rows jsonb;
BEGIN
  IF NOT public.admin_can('view') THEN
    RAISE EXCEPTION 'Bu hisobotni faqat administrator koʻra oladi' USING ERRCODE = '42501';
  END IF;
  IF nullif(btrim(coalesce(p_code, '')), '') IS NULL THEN
    RETURN jsonb_build_object('matches', '[]'::jsonb);
  END IF;

  SELECT coalesce(jsonb_agg(row_to_json(r)::jsonb ORDER BY r.at DESC), '[]'::jsonb) INTO v_rows
  FROM (
    SELECT s.created_at AS at,
           s.user_id,
           p.full_name,
           u.email,
           l.title AS lesson_title,
           c.title AS course_title,
           s.watermark_text,
           coalesce(wh.skip_events, 0) AS skip_events,
           coalesce(wh.completion_percentage, 0) AS watched_percent
      FROM public.video_playback_sessions s
      LEFT JOIN public.profiles p ON p.id = s.user_id
      LEFT JOIN auth.users u ON u.id = s.user_id
      LEFT JOIN public.lessons l ON l.id = s.lesson_id
      LEFT JOIN public.course_modules cm ON cm.id = l.module_id
      LEFT JOIN public.courses c ON c.id = cm.course_id
      LEFT JOIN public.video_watch_history wh
             ON wh.user_id = s.user_id AND wh.video_file_id = s.video_file_id
     WHERE upper(s.watermark_text) LIKE '%' || upper(btrim(p_code)) || '%'
     ORDER BY s.created_at DESC
     LIMIT 50
  ) r;

  RETURN jsonb_build_object('code', upper(btrim(p_code)), 'matches', v_rows);
END;
$$;

REVOKE ALL ON FUNCTION public.admin_video_trace(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_video_trace(text) TO service_role, authenticated;

COMMENT ON FUNCTION public.admin_video_trace(text) IS
  'Suv belgisidagi kod boʻyicha sessiyalar egasini topadi (sizdirishni tekshirish). Eshik: admin_can(''view'').';
