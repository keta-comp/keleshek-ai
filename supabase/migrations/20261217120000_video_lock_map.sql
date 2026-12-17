-- =============================================================================
-- Kurs boʻylab qulf xaritasi — bitta soʻrovda «qaysi darslar hali yopiq»
--
-- `my_lesson_lock(uuid)` bitta darsni qaytaradi. Kurs roʻyxatida (40+ dars)
-- uni har qatorga alohida chaqirish — 40 ta HTTP soʻrov. Shu funksiya butun
-- kurs uchun faqAT QULFLANGAN darslarni bitta javobda beradi; roʻyxatda
-- qolganlari ochiq deb hisoblanadi.
--
-- Hisob-kitob `lesson_sequence_lock()` ichida (20261217110000) — bu yerda
-- mantiq takrorlanmaydi, shuning uchun keyinchalik qulf qoidalari oʻzgarsa
-- bitta joy yetarli.
-- =============================================================================

CREATE OR REPLACE FUNCTION public.my_course_locks(p_course_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user uuid := auth.uid();
  v_rows jsonb;
BEGIN
  -- `lesson_sequence_lock` xom ID qabul qiladi (chaqiruvchi tekshiruvi bilan);
  -- mijoz bu yerda ID bera olmaydi — faqat oʻz holati.
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'Bu roʻyxat uchun tizimga kirish kerak' USING ERRCODE = '42501';
  END IF;
  IF p_course_id IS NULL THEN
    RETURN '[]'::jsonb;
  END IF;

  SELECT coalesce(
    jsonb_agg(
      jsonb_build_object(
        'lesson_id', l.id::text,
        'prev_lesson_id', x.lk->>'prev_lesson_id',
        'prev_title', x.lk->>'prev_title'
      ) ORDER BY pcm.order_index, l.order_index, l.created_at
    ),
    '[]'::jsonb
  ) INTO v_rows
  FROM public.lessons l
  JOIN public.course_modules pcm ON pcm.id = l.module_id
  CROSS JOIN LATERAL (SELECT public.lesson_sequence_lock(l.id, v_user) AS lk) x
  WHERE pcm.course_id = p_course_id
    AND (x.lk->>'locked')::boolean
    -- `can_view_lesson` = `lessons_select` RLSʼi bilan BIR xil eshik. Shu
    -- filtr boʻlmasa SECURITY DEFINER yozilmagan kishiga ham dars nomlarini
    -- chiqarib berardi (roʻyxatni oʻqiy olgan kishigaгина javob beradi).
    AND public.can_view_lesson(l.id, v_user);

  RETURN v_rows;
END;
$$;

COMMENT ON FUNCTION public.my_course_locks(uuid) IS
  'Kirgan foydalanuvchi uchun kursdagi qulflangan darslar roʻyxati (faqat locked=true).';

REVOKE ALL ON FUNCTION public.my_course_locks(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.my_course_locks(uuid) TO authenticated;

-- ---------------------------------------------------------------------------
-- Ustoz uchun: darsning tekshiruv savollari (JAVOBLARI BILAN).
--
-- `quiz_questions_select` siyosati faqat EʼLON QILINGAN kurs savollarini
-- beradi — ustoz cheklov qoʻygandan keyin qayta tahrirlash uchun roʻyxatni
-- koʻra olmasdi. Shu funksiya egasi/admin uchun istalgan holatda oʻqiydi va
-- `quiz_answer_keys`ni qoʻshib qaytaradi. Yozish/update/delete esa mavjud
-- ustoz siyosatlari orqali (`quiz_questions_*_teacher`, 20260704203801).
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.teacher_lesson_checkpoints(p_lesson_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user  uuid := auth.uid();
  v_owner uuid;
  v_rows  jsonb;
BEGIN
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'Savollarni oʻqish uchun tizimga kirish kerak' USING ERRCODE = '42501';
  END IF;

  SELECT c.teacher_id INTO v_owner
    FROM public.lessons l
    JOIN public.course_modules cm ON cm.id = l.module_id
    JOIN public.courses c ON c.id = cm.course_id
   WHERE l.id = p_lesson_id;
  IF NOT FOUND THEN
    RETURN '[]'::jsonb;
  END IF;

  IF v_owner IS DISTINCT FROM v_user
     AND NOT public.has_role(v_user, 'admin')
     AND NOT public.has_role(v_user, 'super_admin') THEN
    RAISE EXCEPTION 'Faqat oʻz kursingiz savollarini koʻra olasiz' USING ERRCODE = '42501';
  END IF;

  SELECT coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', q.id,
        'question', q.question,
        'options', coalesce(q.options, '[]'::jsonb),
        'order_index', coalesce(q.order_index, 0),
        'at_seconds', q.at_seconds,
        'correct_answer', k.correct_answer,
        'explanation', k.explanation
      ) ORDER BY (q.at_seconds IS NULL), q.at_seconds, coalesce(q.order_index, 0), q.created_at
    ),
    '[]'::jsonb
  ) INTO v_rows
  FROM public.quiz_questions q
  LEFT JOIN public.quiz_answer_keys k ON k.quiz_question_id = q.id
 WHERE q.lesson_id = p_lesson_id;

  RETURN v_rows;
END;
$$;

COMMENT ON FUNCTION public.teacher_lesson_checkpoints(uuid) IS
  'Kurs egasi/admin uchun dars savollari + javoblari; boshqalar rad etiladi.';

REVOKE ALL ON FUNCTION public.teacher_lesson_checkpoints(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.teacher_lesson_checkpoints(uuid) TO authenticated;

-- ---------------------------------------------------------------------------
-- Savolni yozish — BIR atomik amalda.
--
-- Mijoz tomonidan qilsak ikki so'rov kerak: `quiz_questions` (RETURNINGʼda
-- `quiz_questions_select` siyosati tufayli eʼlon qilinmagan kurs uchun bo'sh
-- qaytadi) va `quiz_answer_keys`. Orada xato bo'lsa javobsiz savol qoladi —
-- uni hech kim to'g'ri baholay olmaydi. Shuning uchun ikkala yozuv bitta
-- funksiya ichida, egalik tekshiruvi bilan.
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.save_lesson_checkpoint(
  p_lesson_id uuid,
  p_id uuid,
  p_question text,
  p_options jsonb,
  p_correct text,
  p_explanation text,
  p_at_seconds integer
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user    uuid := auth.uid();
  v_role    text := coalesce(
    nullif(current_setting('request.jwt.claims', true), '')::jsonb->>'role',
    'anon'
  );
  v_owner   uuid;
  v_lesson  uuid;
  v_qid     uuid;
  v_options jsonb;
  v_idx     integer;
BEGIN
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'Savol qoʻshish uchun tizimga kirish kerak' USING ERRCODE = '42501';
  END IF;

  SELECT l.id, c.teacher_id INTO v_lesson, v_owner
    FROM public.lessons l
    JOIN public.course_modules cm ON cm.id = l.module_id
    JOIN public.courses c ON c.id = cm.course_id
   WHERE l.id = p_lesson_id;
  IF v_lesson IS NULL THEN
    RAISE EXCEPTION 'Dars topilmadi' USING ERRCODE = 'P0002';
  END IF;
  IF v_owner IS DISTINCT FROM v_user
     AND v_role <> 'service_role'
     AND NOT public.has_role(v_user, 'admin')
     AND NOT public.has_role(v_user, 'super_admin') THEN
    RAISE EXCEPTION 'Faqat oʻz kursingizga savol qoʻsha olasiz' USING ERRCODE = '42501';
  END IF;

  IF coalesce(trim(p_question), '') = '' THEN
    RAISE EXCEPTION 'Savol matni boʻsh' USING ERRCODE = '22023';
  END IF;
  IF jsonb_typeof(p_options) <> 'array' OR jsonb_array_length(p_options) < 2 THEN
    RAISE EXCEPTION 'Kamida 2 ta variant kerak' USING ERRCODE = '22023';
  END IF;
  IF p_correct IS NULL OR NOT EXISTS (
    SELECT 1 FROM jsonb_array_elements(p_options) AS o WHERE o #>> '{}' = p_correct
  ) THEN
    RAISE EXCEPTION 'Toʻgʻri javob variantlar roʻyxatida yoʻq' USING ERRCODE = '22023';
  END IF;
  IF p_at_seconds IS NOT NULL AND (p_at_seconds < 0 OR p_at_seconds >= 86400) THEN
    RAISE EXCEPTION 'Vaqt 0–86400 soniya oraligʻida boʻlsin' USING ERRCODE = '22023';
  END IF;

  -- Variantlar matn massivi boʻlib qoladi (aralash turdagi jsonb keyin
  -- pleyerda `string[]` deb oʻqilmaydi).
  SELECT jsonb_agg(
           CASE WHEN jsonb_typeof(o) = 'string' THEN o ELSE to_jsonb(o::text) END
         )
    INTO v_options
    FROM jsonb_array_elements(p_options) AS o;

  IF p_id IS NULL THEN
    SELECT coalesce(max(order_index), -1) + 1 INTO v_idx
      FROM public.quiz_questions
     WHERE lesson_id = p_lesson_id;

    INSERT INTO public.quiz_questions (lesson_id, question, options, order_index, at_seconds)
         VALUES (p_lesson_id, trim(p_question), v_options, v_idx, p_at_seconds)
      RETURNING id INTO v_qid;

    INSERT INTO public.quiz_answer_keys (quiz_question_id, correct_answer, explanation)
         VALUES (v_qid, p_correct, nullif(trim(coalesce(p_explanation, '')), ''));
  ELSE
    UPDATE public.quiz_questions
       SET question = trim(p_question),
           options = v_options,
           at_seconds = p_at_seconds
     WHERE id = p_id AND lesson_id = p_lesson_id
     RETURNING id INTO v_qid;
    IF v_qid IS NULL THEN
      RAISE EXCEPTION 'Savol bu darsga tegishli emas' USING ERRCODE = 'P0002';
    END IF;

    INSERT INTO public.quiz_answer_keys (quiz_question_id, correct_answer, explanation)
         VALUES (v_qid, p_correct, nullif(trim(coalesce(p_explanation, '')), ''))
     ON CONFLICT (quiz_question_id) DO UPDATE
       SET correct_answer = EXCLUDED.correct_answer,
           explanation = EXCLUDED.explanation;
  END IF;

  RETURN jsonb_build_object('id', v_qid, 'lesson_id', p_lesson_id);
END;
$$;

COMMENT ON FUNCTION public.save_lesson_checkpoint(uuid, uuid, text, jsonb, text, text, integer) IS
  'Tekshiruv savolini (javobi bilan) yaratadi/yangilaydi; faqat kurs egasi va admin.';

REVOKE ALL ON FUNCTION public.save_lesson_checkpoint(uuid, uuid, text, jsonb, text, text, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.save_lesson_checkpoint(uuid, uuid, text, jsonb, text, text, integer) TO authenticated;

CREATE OR REPLACE FUNCTION public.delete_lesson_checkpoint(p_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user   uuid := auth.uid();
  v_role   text := coalesce(
    nullif(current_setting('request.jwt.claims', true), '')::jsonb->>'role',
    'anon'
  );
  v_owner  uuid;
  v_deleted integer := 0;
BEGIN
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'Oʻchirish uchun tizimga kirish kerak' USING ERRCODE = '42501';
  END IF;

  DELETE FROM public.quiz_questions q
   USING public.lessons l
     JOIN public.course_modules cm ON cm.id = l.module_id
     JOIN public.courses c ON c.id = cm.course_id
   WHERE q.id = p_id
     AND l.id = q.lesson_id
     AND (c.teacher_id = v_user OR v_role = 'service_role'
          OR public.has_role(v_user, 'admin') OR public.has_role(v_user, 'super_admin'))
   RETURNING 1 INTO v_deleted;

  -- Hech narsa oʻchmolsa `INTO` oʻzgaruvchini 0 EMAS, NULL qilib qoʻyadi —
  -- shuning uchun `deleted` holati shu yerda tiklanadi.
  RETURN jsonb_build_object('deleted', coalesce(v_deleted, 0) = 1);
END;
$$;

REVOKE ALL ON FUNCTION public.delete_lesson_checkpoint(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.delete_lesson_checkpoint(uuid) TO authenticated;
