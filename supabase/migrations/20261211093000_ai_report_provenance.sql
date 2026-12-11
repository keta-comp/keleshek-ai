/*
# AI hisobotlari uchun manbelik belgisi

## Overview
`ai_career_reports.generated_by` yozuvning qaysi manbadan kelganini saqlaydi:
`rules` — deterministik qoidalar (AI kaliti sozlanmagan), `gemini`/`openai` —
haqiqiy model javobi. Sahifa sarlavhasi shu ustunga qarab «AI hisoboti» yoki
«Javoblaringiz asosidagi qoidali tahlil» deb yozadi, shuning uchun qoidalar
model chiqishi sifatida taqlid qilinmaydi.

Qo'shimcha (additive) o'zgartirish: mavjud qatorlar `rules` deb belgilanadi,
chunki kalitlar hozircha sozlanmagan.
*/

ALTER TABLE ai_career_reports
  ADD COLUMN IF NOT EXISTS generated_by text NOT NULL DEFAULT 'rules';

ALTER TABLE ai_career_reports
  DROP CONSTRAINT IF EXISTS ai_career_reports_generated_by_check;

ALTER TABLE ai_career_reports
  ADD CONSTRAINT ai_career_reports_generated_by_check
  CHECK (generated_by IN ('rules', 'gemini', 'openai'));
