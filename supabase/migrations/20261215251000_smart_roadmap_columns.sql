-- ============================================================================
-- SMART PERSONALIZED LEARNING ROADMAP — 2-qism: mavjud jadvallarni kengaytirish
--
-- Hammasi ADDITIVE va NULL-default: eski rejalarga tegilmaydi, migratsiyadan
-- keyin ham ular avvalgidek ochiladi/ishlashda davom etadi. Yangi ustunlar
-- faqat yangi rejalar uchun to'ldiriladi.
-- ============================================================================

-- ------------------------------------------------------------------ roadmaps
ALTER TABLE public.roadmaps
  ADD COLUMN IF NOT EXISTS time_band      text,
  ADD COLUMN IF NOT EXISTS daily_minutes  smallint,
  ADD COLUMN IF NOT EXISTS days_per_week  smallint,
  ADD COLUMN IF NOT EXISTS preferred_time text,
  ADD COLUMN IF NOT EXISTS current_level  text,
  ADD COLUMN IF NOT EXISTS horizon_days   integer,
  -- Dvigatelga berilgan to'liq kirish (tilga bog'liq bo'lmagan yozuv).
  ADD COLUMN IF NOT EXISTS plan_inputs    jsonb,
  ADD COLUMN IF NOT EXISTS replan_count   smallint NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS last_replan_at timestamptz;

ALTER TABLE public.roadmaps DROP CONSTRAINT IF EXISTS roadmaps_time_band_check;
ALTER TABLE public.roadmaps ADD CONSTRAINT roadmaps_time_band_check
  CHECK (time_band IS NULL OR time_band IN ('s15_30','s30_60','h1_2','h2_3','h3_plus'));
ALTER TABLE public.roadmaps DROP CONSTRAINT IF EXISTS roadmaps_daily_minutes_check;
ALTER TABLE public.roadmaps ADD CONSTRAINT roadmaps_daily_minutes_check
  CHECK (daily_minutes IS NULL OR daily_minutes BETWEEN 10 AND 240);
ALTER TABLE public.roadmaps DROP CONSTRAINT IF EXISTS roadmaps_days_per_week_check;
ALTER TABLE public.roadmaps ADD CONSTRAINT roadmaps_days_per_week_check
  CHECK (days_per_week IS NULL OR days_per_week BETWEEN 1 AND 7);
ALTER TABLE public.roadmaps DROP CONSTRAINT IF EXISTS roadmaps_preferred_time_check;
ALTER TABLE public.roadmaps ADD CONSTRAINT roadmaps_preferred_time_check
  CHECK (preferred_time IS NULL OR preferred_time IN ('morning','daytime','evening','varies'));
ALTER TABLE public.roadmaps DROP CONSTRAINT IF EXISTS roadmaps_current_level_check;
ALTER TABLE public.roadmaps ADD CONSTRAINT roadmaps_current_level_check
  CHECK (current_level IS NULL OR current_level IN ('beginner','intermediate','good','advanced'));
ALTER TABLE public.roadmaps DROP CONSTRAINT IF EXISTS roadmaps_horizon_days_check;
ALTER TABLE public.roadmaps ADD CONSTRAINT roadmaps_horizon_days_check
  CHECK (horizon_days IS NULL OR horizon_days BETWEEN 21 AND 1460);

-- -------------------------------------------------------------- roadmap_tasks
ALTER TABLE public.roadmap_tasks
  ADD COLUMN IF NOT EXISTS minutes_est smallint,
  ADD COLUMN IF NOT EXISTS week_no     smallint,
  ADD COLUMN IF NOT EXISTS started_at  timestamptz;

ALTER TABLE public.roadmap_tasks DROP CONSTRAINT IF EXISTS roadmap_tasks_minutes_check;
ALTER TABLE public.roadmap_tasks ADD CONSTRAINT roadmap_tasks_minutes_check
  CHECK (minutes_est IS NULL OR minutes_est BETWEEN 5 AND 600);
ALTER TABLE public.roadmap_tasks DROP CONSTRAINT IF EXISTS roadmap_tasks_week_check;
ALTER TABLE public.roadmap_tasks ADD CONSTRAINT roadmap_tasks_week_check
  CHECK (week_no IS NULL OR week_no BETWEEN 1 AND 210);

-- `ref_table`/`ref_id` avvaldan bor edi va hech qayerda yozilmagan. Endi
-- vazifaga HAQIQIY kurs havolasi shu juftlikda saqlanadi (faqat katalogda mavjud
-- kurs id'si). Eski qatorlar bo'sh — ular buzilmaydi. Shu sabab CHECK
-- NOT VALID qo'shiladi: mavjud yozuvlar tekshirilmaydi, yangi yozuvlar tekshiriladi.
ALTER TABLE public.roadmap_tasks DROP CONSTRAINT IF EXISTS roadmap_tasks_ref_table_check;
ALTER TABLE public.roadmap_tasks
  ADD CONSTRAINT roadmap_tasks_ref_table_check
  CHECK (ref_table IS NULL OR ref_table = 'courses') NOT VALID;

CREATE INDEX IF NOT EXISTS roadmap_tasks_user_day_open_idx
  ON public.roadmap_tasks (user_id, due_date) WHERE is_completed = false;

COMMENT ON COLUMN public.roadmap_tasks.minutes_est IS
  'Kunlik budjetdan hisoblangan taxminiy daqiqa; o''lchangan vaqt emas.';
COMMENT ON COLUMN public.roadmaps.plan_inputs IS
  'Dvigatel kirishi: {dailyMinutes, daysPerWeek, preferredTime, level, horizonDays, targetDate}.';
