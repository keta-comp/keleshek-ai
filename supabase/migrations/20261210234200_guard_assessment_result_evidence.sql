-- 20261210234200_guard_assessment_result_evidence.sql
-- Natija — haqiqatda topshirilgan urinishning hosilasi bo'lishi kerak.
--
-- `assessment_results_insert_own/update_own` (20261209100200) faqat
-- `user_id = auth.uid()` ni tekshiradi. Baholash dvigateli (`src/lib/assessmentScoring.ts`)
-- brauzerda ishlaydi, shuning uchun hozirgacha birorta savolga javob
-- bermagan foydalanuvchi ham `career_scores` va `top_careers` ni o'zi
-- yozib, ulashiladigan «AI tahlil» sahifasiga istalgan foizni qo'ya olardi.
-- To'liq server tomonda hisoblash (grade_quiz'dagi kabi RPC) keyingi bosqich;
-- bu trigger kamida “dalil” talab qiladi:
--   * `attempt_id` mavjud va shu foydalanuvchining urinishi;
--   * o'sha urinishda kamida bitta saqlangan javob bor.
-- `auth.uid()` bo'sh (service_role/backend) va admin yozuvlariga trigger
-- yo'l bermaydi — admin tuzatishlari ishlashda davom etadi.
-- ERRCODE 42501 → REST 403.

CREATE OR REPLACE FUNCTION public.guard_assessment_result_evidence()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
  v_attempt public.assessment_attempts%ROWTYPE;
  v_answers integer;
BEGIN
  IF auth.uid() IS NULL OR public.is_admin() THEN
    RETURN NEW;
  END IF;

  SELECT * INTO v_attempt FROM public.assessment_attempts WHERE id = NEW.attempt_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Urinish topilmadi — natija faqat real urinishga bog''lanadi'
      USING ERRCODE = '42501';
  END IF;
  IF v_attempt.user_id <> auth.uid() THEN
    RAISE EXCEPTION 'Bu urinish sizga tegishli emas' USING ERRCODE = '42501';
  END IF;

  SELECT count(*) INTO v_answers
    FROM public.assessment_answers a
    JOIN public.assessment_questions q ON q.id = a.question_id
   WHERE a.attempt_id = NEW.attempt_id AND q.is_active;
  IF v_answers = 0 THEN
    RAISE EXCEPTION 'Javoblar saqlanmagan — natija yozib bo''lmadi. Avval testni topshiring'
      USING ERRCODE = '42501';
  END IF;

  NEW.calculated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS assessment_results_guard_evidence ON public.assessment_results;
CREATE TRIGGER assessment_results_guard_evidence
  BEFORE INSERT OR UPDATE ON public.assessment_results
  FOR EACH ROW EXECUTE FUNCTION public.guard_assessment_result_evidence();
