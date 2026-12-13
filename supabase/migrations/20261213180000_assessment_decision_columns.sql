-- 20261213180000_assessment_decision_columns.sql
-- Kasb testi — qaror sifati ko'rsatkichlari.
--
-- Dvigatel (src/lib/assessmentScoring.ts) endi faqat foizlarni emas, balki
-- natijaning QANCHALIKI ISHONCHLI ekanligini ham hisoblaydi: qamrov,
-- javoblar hajmi, birinchi va ikkinchi yo'nalish farqi. Matnli izohlar
-- match_explanations (jsonb) ichida qoladi, sonli ko'rsatkichlar esa alohida
-- ustunlarda — admin tahlili va AI konteksti bevosita shu yerdan oladi.
--
-- Eski qatorlar (2026-12-13 oldidan) yangalanmaydi: ustunlar bo'sh qaytadi va
-- interfeys "hisoblanmagan" deb ko'rsatadi (eski natijani yangisi almashtiradi).

ALTER TABLE public.assessment_results
  ADD COLUMN IF NOT EXISTS decision_confidence jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS career_contrast     jsonb,
  ADD COLUMN IF NOT EXISTS answered_count      integer NOT NULL DEFAULT 0 CHECK (answered_count >= 0),
  ADD COLUMN IF NOT EXISTS total_questions     integer NOT NULL DEFAULT 0 CHECK (total_questions >= 0),
  ADD COLUMN IF NOT EXISTS completeness        numeric NOT NULL DEFAULT 0
    CHECK (completeness >= 0 AND completeness <= 1);

COMMENT ON COLUMN public.assessment_results.decision_confidence IS
  '{level: yuqori|o''rtacha|past, score: 0..100, reasons: text[], notes: text[]} — dvigatel hisoblagan ishonchlilik';
COMMENT ON COLUMN public.assessment_results.career_contrast IS
  'Birinchi va ikkinchi yo''nalishni farqlovchi haqiqiy javoblar';
