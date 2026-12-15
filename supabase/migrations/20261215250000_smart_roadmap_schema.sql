-- ============================================================================
-- SMART PERSONALIZED LEARNING ROADMAP — 1-qism: sxema
--
-- Mavjud `roadmaps / roadmap_stages / roadmap_tasks` BU YERDA O'ZGARMAYDI
-- (faqat yangilanadi, q. 2-fayl). Qo'shilayotgan narsalar — o'quvchi javoblari
-- va haqiqiy hodisalar:
--   learning_preferences  — onboarding javoblari (vaqt, kunlar, daraja, muddat)
--   roadmap_task_logs     — vazifa holati o'zgarishlari jurnal (append-only)
--   roadmap_replans       — qayta taqsimlash tarixi (nechta vazifa, qaysi sanaga)
--   study_day_stats       — kunlik faollik (streak/haftalik hisobot manbasi)
--   achievements / user_achievements — faqat haqiqiy shart bajarilganda olinadi
--
-- Eski qatorlar buzilmaydi: barcha yangi ustun/ustunlar qo'shimcha, jadvallar
-- bo'sh boshlanadi, hech qanday seed "natija" yozilmaydi.
-- ============================================================================

-- ------------------------------------------------------- 1. o'quv preferenslari
CREATE TABLE IF NOT EXISTS public.learning_preferences (
  user_id       uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  -- 1-savol: kuniga qancha vaqt. `daily_minutes` — band uchun vakillik daqiqa,
  -- `time_band` — interfeysda aynan o'quvchi tanlagan oynani qaytarish uchun.
  time_band     text CHECK (time_band IN ('s15_30','s30_60','h1_2','h2_3','h3_plus')),
  daily_minutes smallint CHECK (daily_minutes BETWEEN 10 AND 240),
  -- 2-savol: haftada necha kun (3–7, nazariy chegara 1–7).
  days_per_week smallint CHECK (days_per_week BETWEEN 1 AND 7),
  -- 3-savol: qulay vaqt.
  preferred_time text CHECK (preferred_time IN ('morning','daytime','evening','varies')),
  -- 4-savol: hozirgi bilim darajasi.
  current_level  text CHECK (current_level IN ('beginner','intermediate','good','advanced')),
  -- 5-savol: asosiy maqsad (mavjud kasb tanlovidan avtomatik to'ldiriladi).
  goal_career_slug text,
  goal_career      text,
  -- 6-savol: muddat. `custom` bo'lsa `target_date` haqiqiy sana.
  horizon_choice   text CHECK (horizon_choice IN ('m1','m3','m6','m12','custom')),
  target_date      date,
  timezone      text,
  setup_done    boolean NOT NULL DEFAULT false,
  answers       jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS learning_preferences_set_updated_at ON public.learning_preferences;
CREATE TRIGGER learning_preferences_set_updated_at BEFORE UPDATE ON public.learning_preferences
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ---------------------------------------------------- 2. vazifa hodisalari jurnali
-- `roadmap_tasks.is_completed` hozirgi holatni beradi; bu jurnal — o'tmishni.
-- Haftalik hisobot va "qachon bajargan" savollari shu yerdan olinadi.
CREATE TABLE IF NOT EXISTS public.roadmap_task_logs (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  roadmap_id  uuid REFERENCES public.roadmaps(id) ON DELETE CASCADE,
  task_id     uuid REFERENCES public.roadmap_tasks(id) ON DELETE CASCADE,
  action      text NOT NULL CHECK (action IN ('started','completed','reopened','rescheduled','material_opened')),
  minutes     smallint CHECK (minutes IS NULL OR minutes BETWEEN 0 AND 600),
  from_date   date,
  to_date     date,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS roadmap_task_logs_user_day_idx
  ON public.roadmap_task_logs (user_id, created_at);
CREATE INDEX IF NOT EXISTS roadmap_task_logs_roadmap_idx
  ON public.roadmap_task_logs (roadmap_id, created_at);

-- ------------------------------------------------------- 3. qayta taqsimlash tarixi
CREATE TABLE IF NOT EXISTS public.roadmap_replans (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  roadmap_id   uuid NOT NULL REFERENCES public.roadmaps(id) ON DELETE CASCADE,
  reason       text NOT NULL CHECK (reason IN ('overdue','schedule_change','manual','ai')),
  moved_count  smallint NOT NULL DEFAULT 0 CHECK (moved_count BETWEEN 0 AND 500),
  -- [{ "task_id": "...", "from": "2026-12-14", "to": "2026-12-17" }]
  detail       jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at   timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS roadmap_replans_roadmap_idx
  ON public.roadmap_replans (roadmap_id, created_at);

-- ------------------------------------------------------- 4. kunlik faollik
-- Qatorlar trigger orqali `roadmap_tasks.completed_at`dan QAYTA HISOBLANADI,
-- ya'ni bu jadval ixtiro qilingan son saqlamaydi: vazifa belgilansa — kun
-- yoziladi, belgi olinib tashlansa — yozuv qayta hisoblanadi.
CREATE TABLE IF NOT EXISTS public.study_day_stats (
  user_id         uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  day             date NOT NULL,
  tasks_done      smallint NOT NULL DEFAULT 0 CHECK (tasks_done BETWEEN 0 AND 200),
  minutes_planned smallint NOT NULL DEFAULT 0 CHECK (minutes_planned BETWEEN 0 AND 1440),
  minutes_done    smallint NOT NULL DEFAULT 0 CHECK (minutes_done BETWEEN 0 AND 1440),
  -- O'quvchi o'zi «dam olish kuni» deb belgilagan kun (streak uzilmaydi).
  rest_day        boolean NOT NULL DEFAULT false,
  updated_at      timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, day)
);

CREATE INDEX IF NOT EXISTS study_day_stats_day_idx ON public.study_day_stats (day);

-- ------------------------------------------------------- 5. yutuqlar (badges)
-- Matn o'zbekcha yozib, interfeysda tarjima qilinadi (loyihadagi kalit
-- konventsiyasi: kalit = o'zbekcha manba matn). `rule` — funksiyada tekshiriladigan
-- kod; shart bajarilmagan yutuq hech qachon yozilmaydi.
CREATE TABLE IF NOT EXISTS public.achievements (
  code       text PRIMARY KEY CHECK (code ~ '^[a-z][a-z0-9_]{2,40}$'),
  title      text NOT NULL,
  note       text NOT NULL,
  icon       text NOT NULL DEFAULT 'award',
  sort_order smallint NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS public.user_achievements (
  user_id    uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  code       text NOT NULL REFERENCES public.achievements(code) ON DELETE CASCADE,
  earned_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, code)
);

-- Urug'lanish — faqat qoidasi `sync_achievements()` funksiyasida yozilgan 5 ta
-- yutuq. Bular son emas, interfeys yozuvlari: har biri haqiqiy bajarilgan
-- vazifalar sanasidan chiqadi, shart bajarilmasa qator yozilmaydi.
INSERT INTO public.achievements (code, title, note, icon, sort_order) VALUES
  ('first_task', 'Birinchi qadam', 'Birinchi vazifani bajardingiz.', 'check', 10),
  ('three_days', 'Uch kunlik ritm', 'So''nggi 7 kunda uch turli kunda vazifa bajardingiz.', 'flame', 20),
  ('stage_clear', 'Bosqich yakuni', 'Butun bir bosqichni yakunladingiz.', 'flag', 30),
  ('half_way', 'Yarmi ortda', 'Reja vazifalarining yarmidan ko''pini bajardingiz.', 'target', 40),
  ('four_weeks', 'To''rt haftalik iz', 'To''rt turli haftada kamida bittadan vazifa bajardingiz.', 'chart', 50)
ON CONFLICT (code) DO NOTHING;

-- ------------------------------------------------------------------------- RLS
ALTER TABLE public.learning_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roadmap_task_logs     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roadmap_replans       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_day_stats       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.achievements          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_achievements     ENABLE ROW LEVEL SECURITY;

-- O'quvchi faqat o'zining javoblari/hodisalari bilan ishlaydi. Boshqa hech
-- qanday rol (mentor, o'qituvchi, admin) shu jadvallarni o'qimaydi — personal
-- o'quv rejasi faqat egasiga tegishli.
-- (DROP ... IF EXISTS: fayl qayta ishlanganda ham xato bermasin.)
DROP POLICY IF EXISTS "learning_preferences_own" ON public.learning_preferences;
CREATE POLICY "learning_preferences_own" ON public.learning_preferences
  FOR ALL TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "roadmap_task_logs_own" ON public.roadmap_task_logs;
CREATE POLICY "roadmap_task_logs_own" ON public.roadmap_task_logs
  FOR ALL TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "roadmap_replans_own" ON public.roadmap_replans;
CREATE POLICY "roadmap_replans_own" ON public.roadmap_replans
  FOR ALL TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "study_day_stats_own" ON public.study_day_stats;
CREATE POLICY "study_day_stats_own" ON public.study_day_stats
  FOR SELECT TO authenticated USING (user_id = auth.uid());

DROP POLICY IF EXISTS "user_achievements_own" ON public.user_achievements;
CREATE POLICY "user_achievements_own" ON public.user_achievements
  FOR SELECT TO authenticated USING (user_id = auth.uid());

-- Yutuq katalogi — o'qish hammaga ochiq (matn, personal ma'lumot yo'q).
DROP POLICY IF EXISTS "achievements_read" ON public.achievements;
CREATE POLICY "achievements_read" ON public.achievements
  FOR SELECT TO authenticated USING (true);

-- Anon (mehmon) hech narsani o'qimaydi/yozmaydi: siyosatlar `TO authenticated`.
-- Service role (edge funksiya/server vazifalari) RLS'dan tashqarida qoladi.
