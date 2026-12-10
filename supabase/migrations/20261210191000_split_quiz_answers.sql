-- To'g'ri javobni fizik ravishda o'quvchi kira olmaydigan jadvalga ko'chiramiz.
--
-- Oldingi migratsiya (20261210190000) ustun darajasidagi GRANT/REVOKE bilan
-- urinib ko'rdi. U real Supabase'da ishlaydi, lekin bizning lokal stack har
-- bir qayta ishga tushishda `GRANT ALL ON ALL TABLES`ni qayta beradi
-- (local-stack/bootstrap.sql:183), shuning uchun ustun cheklovi yo'qoladi.
-- RLS esa ikkala muhitda ham bir xil ishlaydi — javobni alohida jadvalga
-- chiqarish yagona ishonchli yo'l.

CREATE TABLE IF NOT EXISTS public.quiz_answer_keys (
  quiz_question_id uuid PRIMARY KEY
    REFERENCES public.quiz_questions(id) ON DELETE CASCADE,
  correct_answer text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Mavjud savollar javoblarini ko'chiramiz, so'ng asl ustunni tashlaymiz:
-- `quiz_questions`ni qanday so'rov bilan bo'lsa ham o'qish endi javobni
-- bermaydi.
INSERT INTO public.quiz_answer_keys (quiz_question_id, correct_answer)
  SELECT q.id, q.correct_answer FROM public.quiz_questions q
  WHERE q.correct_answer IS NOT NULL
ON CONFLICT (quiz_question_id) DO UPDATE
  SET correct_answer = EXCLUDED.correct_answer;

ALTER TABLE public.quiz_questions DROP COLUMN IF EXISTS correct_answer;

ALTER TABLE public.quiz_answer_keys ENABLE ROW LEVEL SECURITY;

-- O'quvchilar uchun SIYOSAT YO'Q — shuning uchun hech qanday select ishlamaydi.
--Quyidagilar faqat kurs egasi (o'qituvchi) va administrator uchun.
DROP POLICY IF EXISTS "answer_keys_teacher_manage" ON public.quiz_answer_keys;
CREATE POLICY "answer_keys_teacher_manage" ON public.quiz_answer_keys
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.quiz_questions q
        JOIN public.lessons l ON l.id = q.lesson_id
        JOIN public.course_modules cm ON cm.id = l.module_id
        JOIN public.courses c ON c.id = cm.course_id
      WHERE q.id = quiz_answer_keys.quiz_question_id AND c.teacher_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.quiz_questions q
        JOIN public.lessons l ON l.id = q.lesson_id
        JOIN public.course_modules cm ON cm.id = l.module_id
        JOIN public.courses c ON c.id = cm.course_id
      WHERE q.id = quiz_answer_keys.quiz_question_id AND c.teacher_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "answer_keys_admin_read" ON public.quiz_answer_keys;
CREATE POLICY "answer_keys_admin_read" ON public.quiz_answer_keys
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'super_admin'));

-- ------------------------------------------------------------------ baholash
-- SECURITY DEFINER: RLS'dan tashqarida o'qiydi, lekin javobni qaytarmaydi —
-- faqat to'g'ri/noto'g'ri va (javob berilgan bo'lsa) izoh.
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
    SELECT q.id, k.correct_answer, q.explanation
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

COMMENT ON TABLE public.quiz_answer_keys IS
  'Test to''g''ri javoblari. O''quvchiga hech qachon berilmaydi; baholash grade_quiz() ichida bo''ladi.';
COMMENT ON COLUMN public.quiz_questions.explanation IS
  'Izoh ham faqat javob berilgandan keyin qaytariladi (grade_quiz natijasi).';
