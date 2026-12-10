-- Kasb testi / dars testi javoblari mijozga chiqarilmaydi.
--
-- Muammo: CourseDetail sahifasi `quiz_questions`dan `correct_answer`ni ham
-- o'qib, bahoni brauzerda hisoblardi. Har qanday o'quvchi devtools'da javoblarni
-- ko'radi, `quiz_attempts.is_correct` qatorlarini esa o'zi yuborardi — ya'ni
-- "testdan o'tdi" yozuvi haqiqiy bilimni anglatmasdi.
--
-- Yechim: 1) `authenticated` roliga faqat javobsiz ustunlar o'qish qoldiriladi;
-- 2) baholash `grade_quiz` RPC'si ichida, server tomonida bo'ladi va yozuvni
-- ham o'sha funksiya qiladi (foydalanuvchi ID'si auth.uid()dan olinadi).

-- ---------------------------------------------------------- 1) ustun ruxsati
REVOKE SELECT ON public.quiz_questions FROM anon, authenticated;

-- RLS siyosati `lesson_id`ga murojaat qiladi, shuning uchun u ham ro'yxatda.
GRANT SELECT (id, lesson_id, question, options, explanation, order_index, created_at)
  ON public.quiz_questions TO authenticated;

-- ---------------------------------------------------------------- 2) baholash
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

  -- Faqat e'lon qilingan kursdagi dars: aks holda arxivlangan yoki yo'q
  -- dars savollariga natija yozib bo'lardi.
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
    SELECT q.id, q.correct_answer, q.explanation
    FROM public.quiz_questions q
    WHERE q.lesson_id = p_lesson_id
    ORDER BY q.order_index NULLS LAST, q.created_at
  LOOP
    v_total := v_total + 1;
    v_answer := NULLIF(btrim(coalesce(p_answers ->> v_row.id::text, '')), '');
    v_ok := v_answer IS NOT NULL AND v_answer = v_row.correct_answer;
    IF v_ok THEN v_right := v_right + 1; END IF;

    -- Har topshirish alohida qator bo'lib qoladi (jo'natmalar tarixi).
    -- Ilova hozircha bu jadvalni o'qimaydi; progress hisoblansa `is_correct`
    -- bo'yicha MAX/any olinadi.
    INSERT INTO public.quiz_attempts (user_id, quiz_question_id, answer, is_correct)
      VALUES (v_user, v_row.id, coalesce(v_answer, ''), v_ok);

    -- Izoh faqat javobdan keyin qaytariladi — shunda test oldindan
    -- o'qib olinmaydi.
    v_items := v_items || jsonb_build_array(jsonb_build_object(
      'id', v_row.id,
      'answered', v_answer IS NOT NULL,
      'is_correct', v_ok,
      'correct_answer', CASE WHEN v_ok THEN v_row.correct_answer ELSE NULL END,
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

REVOKE EXECUTE ON FUNCTION public.grade_quiz(uuid, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.grade_quiz(uuid, jsonb) TO authenticated;

COMMENT ON FUNCTION public.grade_quiz(uuid, jsonb) IS
  'Dars testini serverda baholaydi va quiz_attempts''ga yozadi. Javoblar mijozga qaytarilmaydi.';
