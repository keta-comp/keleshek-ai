-- Izoh ham javobning bir qismi: ko'pincha to'g'ri variantni to'g'ridan-to'g'ri
-- aytadi (`quiz_questions_select` siyosati e'lon qilingan kurs savollarini
-- istalgan o'quvchiga beradi). Shuning uchun izohni ham javob bilan bir xil
-- himoyalangan jadvalga ko'chiramiz.

ALTER TABLE public.quiz_answer_keys
  ADD COLUMN IF NOT EXISTS explanation text;

UPDATE public.quiz_answer_keys k
  SET explanation = q.explanation
  FROM public.quiz_questions q
  WHERE q.id = k.quiz_question_id AND q.explanation IS NOT NULL;

ALTER TABLE public.quiz_questions DROP COLUMN IF EXISTS explanation;

-- Baholash izohni endi protected jadvaldan oladi: javob berilgan savolga
-- qaytariladi, javobsizga — yo'q.
CREATE OR REPLACE FUNCTION public.grade_quiz(p_lesson_id uuid, p_answers jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user   uuid := auth.uid();
  v_row    record;
  v_answer text;
  v_ok     boolean;
  v_right  int := 0;
  v_total  int := 0;
  v_items  jsonb := '[]'::jsonb;
BEGIN
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'Testni baholash uchun tizimga kiring';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.lessons l
      JOIN public.course_modules cm ON cm.id = l.module_id
      JOIN public.courses c ON c.id = cm.course_id
    WHERE l.id = p_lesson_id AND c.status = 'published'
  ) THEN
    RAISE EXCEPTION 'Dars topilmadi yoki hali eʼlon qilinmagan';
  END IF;

  FOR v_row IN
    SELECT q.id, k.correct_answer, k.explanation
    FROM public.quiz_questions q
      JOIN public.quiz_answer_keys k ON k.quiz_question_id = q.id
    WHERE q.lesson_id = p_lesson_id
    ORDER BY q.order_index NULLS LAST, q.created_at
  LOOP
    v_total := v_total + 1;
    v_answer := NULLIF(btrim(coalesce(p_answers ->> v_row.id::text, '')), '');
    v_ok := v_answer IS NOT NULL AND v_answer = v_row.correct_answer;
    IF v_ok THEN v_right := v_right + 1; END IF;

    INSERT INTO public.quiz_attempts (user_id, quiz_question_id, answer, is_correct)
      VALUES (v_user, v_row.id, coalesce(v_answer, ''), v_ok);

    v_items := v_items || jsonb_build_array(jsonb_build_object(
      'id', v_row.id,
      'answered', v_answer IS NOT NULL,
      'is_correct', v_ok,
      'explanation', CASE WHEN v_answer IS NOT NULL THEN v_row.explanation ELSE NULL END
    ));
  END LOOP;

  IF v_total = 0 THEN
    RAISE EXCEPTION 'Bu darsda test savollari yo''q';
  END IF;

  RETURN jsonb_build_object(
    'total', v_total,
    'right', v_right,
    'passed', v_right = v_total,
    'results', v_items
  );
END;
$$;
