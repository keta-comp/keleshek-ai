-- ============================================================================
-- Keleshek AI — Faza 2.3: Karyera baholash dvigateli (assessment)
--
-- Eski holat: savollar src/data/testQuestions.ts ichida 5 ta edi, natija esa
-- 40 + random(20) formula'si bilan hisoblanardi (javoblar natijaga ta'sir
-- qilmaydi). Endi savollar va og'irliklar DB'da, hisob strukturallangan.
--
-- O'lchov modeli: Holland (RIASEC) olti o'lchami + fan/kasb og'irliklari.
--   Realistic, Investigative, Artistic, Social, Enterprising, Conventional
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.assessment_questions (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code          text NOT NULL UNIQUE,
  category      text NOT NULL CHECK (category IN
                  ('interests','school_subjects','skills','work_style','goals','personality')),
  prompt        text NOT NULL,
  help_text     text,
  question_type text NOT NULL DEFAULT 'single_select'
                  CHECK (question_type IN ('single_select','multi_select','slider','ranking')),
  min_select    smallint NOT NULL DEFAULT 1 CHECK (min_select >= 0),
  max_select    smallint CHECK (max_select IS NULL OR max_select >= min_select),
  scale_config  jsonb,
  order_index   integer NOT NULL,
  is_required   boolean NOT NULL DEFAULT true,
  is_active     boolean NOT NULL DEFAULT true,
  engine_version text NOT NULL DEFAULT '1',
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now(),
  CHECK (order_index >= 0)
);

CREATE INDEX IF NOT EXISTS assessment_questions_order_idx
  ON public.assessment_questions (is_active, order_index);

CREATE TABLE IF NOT EXISTS public.assessment_options (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id    uuid NOT NULL REFERENCES public.assessment_questions(id) ON DELETE CASCADE,
  value_key      text NOT NULL,
  label          text NOT NULL,
  description    text,
  icon           text,
  -- RIASEC o'lchamlari bo'yicha ball: {"R":2,"I":1,...}
  domain_weights jsonb NOT NULL DEFAULT '{}'::jsonb,
  -- Kasb sluglari bo'yicha ball: {"dasturchi":3,"muhandis":1}
  career_weights jsonb NOT NULL DEFAULT '{}'::jsonb,
  order_index    integer NOT NULL DEFAULT 0,
  is_active      boolean NOT NULL DEFAULT true,
  created_at     timestamptz NOT NULL DEFAULT now(),
  UNIQUE (question_id, value_key)
);

CREATE INDEX IF NOT EXISTS assessment_options_question_idx
  ON public.assessment_options (question_id, order_index);

-- ------------------------------------------------------------------ urinishlar
CREATE TABLE IF NOT EXISTS public.assessment_attempts (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id        uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status         text NOT NULL DEFAULT 'in_progress'
                   CHECK (status IN ('in_progress','completed','abandoned')),
  current_index  integer NOT NULL DEFAULT 0 CHECK (current_index >= 0),
  answered_count integer NOT NULL DEFAULT 0 CHECK (answered_count >= 0),
  locale         text NOT NULL DEFAULT 'uz',
  engine_version text NOT NULL DEFAULT '1',
  started_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now(),
  completed_at   timestamptz
);

CREATE INDEX IF NOT EXISTS assessment_attempts_user_idx
  ON public.assessment_attempts (user_id, started_at DESC);
-- Bir vaqtda faqat bitta davom etayotgan urinish (resume shu orqali).
CREATE UNIQUE INDEX IF NOT EXISTS assessment_attempts_one_open
  ON public.assessment_attempts (user_id) WHERE status = 'in_progress';

CREATE TABLE IF NOT EXISTS public.assessment_answers (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  attempt_id          uuid NOT NULL REFERENCES public.assessment_attempts(id) ON DELETE CASCADE,
  question_id         uuid NOT NULL REFERENCES public.assessment_questions(id) ON DELETE CASCADE,
  selected_option_ids uuid[] NOT NULL DEFAULT '{}',
  slider_value        numeric,
  rank_order          jsonb,
  answered_at         timestamptz NOT NULL DEFAULT now(),
  UNIQUE (attempt_id, question_id)
);

CREATE INDEX IF NOT EXISTS assessment_answers_attempt_idx
  ON public.assessment_answers (attempt_id);

-- --------------------------------------------------------------------- natija
CREATE TABLE IF NOT EXISTS public.assessment_results (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  attempt_id          uuid NOT NULL UNIQUE REFERENCES public.assessment_attempts(id) ON DELETE CASCADE,
  user_id             uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  domain_scores       jsonb NOT NULL DEFAULT '{}'::jsonb,
  career_scores       jsonb NOT NULL DEFAULT '{}'::jsonb,
  top_domains         text[] NOT NULL DEFAULT '{}',
  top_careers         text[] NOT NULL DEFAULT '{}',
  match_explanations  jsonb NOT NULL DEFAULT '[]'::jsonb,
  strongest_interests text[] NOT NULL DEFAULT '{}',
  strengths           text[] NOT NULL DEFAULT '{}',
  improvements        text[] NOT NULL DEFAULT '{}',
  recommended_subjects text[] NOT NULL DEFAULT '{}',
  recommended_activities text[] NOT NULL DEFAULT '{}',
  ai_summary          text,
  ai_interpretation   jsonb,
  engine_version      text NOT NULL DEFAULT '1',
  calculated_at       timestamptz NOT NULL DEFAULT now(),
  created_at          timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS assessment_results_user_idx
  ON public.assessment_results (user_id, calculated_at DESC);

-- ----------------------------------------------------------------- updated_at
DROP TRIGGER IF EXISTS assessment_questions_set_updated_at ON public.assessment_questions;
CREATE TRIGGER assessment_questions_set_updated_at BEFORE UPDATE ON public.assessment_questions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS assessment_attempts_set_updated_at ON public.assessment_attempts;
CREATE TRIGGER assessment_attempts_set_updated_at BEFORE UPDATE ON public.assessment_attempts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ------------------------------------------------------------------- avtomatik
-- Javob saqlanganda urinishning progress maydonlarini yangilash.
CREATE OR REPLACE FUNCTION public.touch_attempt_progress()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp AS $$
BEGIN
  UPDATE public.assessment_attempts a
     SET answered_count = (
           SELECT count(*) FROM public.assessment_answers WHERE attempt_id = NEW.attempt_id
         ),
         updated_at = now()
   WHERE a.id = NEW.attempt_id;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS assessment_answers_touch_attempt ON public.assessment_answers;
CREATE TRIGGER assessment_answers_touch_attempt
  AFTER INSERT OR UPDATE OR DELETE ON public.assessment_answers
  FOR EACH ROW EXECUTE FUNCTION public.touch_attempt_progress();

-- ------------------------------------------------------------------------- RLS
ALTER TABLE public.assessment_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessment_options   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessment_attempts  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessment_answers   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessment_results   ENABLE ROW LEVEL SECURITY;

CREATE POLICY "assessment_questions_select_public" ON public.assessment_questions
  FOR SELECT TO anon, authenticated USING (is_active OR public.is_admin());
CREATE POLICY "assessment_questions_write_admin" ON public.assessment_questions
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "assessment_options_select_public" ON public.assessment_options
  FOR SELECT TO anon, authenticated USING (is_active OR public.is_admin());
CREATE POLICY "assessment_options_write_admin" ON public.assessment_options
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Urinish, javob va natija — faqat egasi. Admin statistika uchun o'qiydi.
CREATE POLICY "assessment_attempts_own" ON public.assessment_attempts
  FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.is_admin());
CREATE POLICY "assessment_attempts_insert_own" ON public.assessment_attempts
  FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "assessment_attempts_update_own" ON public.assessment_attempts
  FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "assessment_attempts_delete_own" ON public.assessment_attempts
  FOR DELETE TO authenticated USING (user_id = auth.uid());

CREATE POLICY "assessment_answers_select" ON public.assessment_answers
  FOR SELECT TO authenticated USING (
    EXISTS (
      SELECT 1 FROM public.assessment_attempts t
      WHERE t.id = attempt_id AND (t.user_id = auth.uid() OR public.is_admin())
    )
  );
CREATE POLICY "assessment_answers_write" ON public.assessment_answers
  FOR ALL TO authenticated USING (
    EXISTS (
      SELECT 1 FROM public.assessment_attempts t
      WHERE t.id = attempt_id AND t.user_id = auth.uid()
    )
  ) WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.assessment_attempts t
      WHERE t.id = attempt_id AND t.user_id = auth.uid()
    )
  );

CREATE POLICY "assessment_results_select" ON public.assessment_results
  FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.is_admin());
CREATE POLICY "assessment_results_insert_own" ON public.assessment_results
  FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "assessment_results_update_own" ON public.assessment_results
  FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
