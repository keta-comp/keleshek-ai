-- =============================================================================
-- 20261219180000_career_course_bridge.sql
-- Kasb -> fan -> KURS halqasi (mobil 1-qadam).
--
-- Muammo (19.12 o'lchandi): zanjirning qolgan barcha halqalari bazada bor edi —
--   career_subjects 122 qator (30 kasbning hammasida), career_directions 237,
--   study_directions 152 (fan1/fan2 to'liq), university_programs.direction_code.
-- Lekin fan nomlari UCH xil yozilgan:
--   career_subjects.subject  -> «Ona tili», «Informatika», «Tasviriy san'at»
--   study_directions.fan1    -> «O'zbek tili va adabiyoti», «Qoraqalpoq tili va
--                              adabiyoti», «Kasbiy (ijodiy imtihon)»
--   courses.category         -> «Dasturlash», «Biznes», «Dizayn»
-- Shuning uchun «shu fandan tayyorlan» degan joyda kurs topib bo'lmasdi.
--
-- Yechim: bitta kanonikal kalit (fan_key()) va uni saqlaydigan bog'lama.
-- KODDA IKKINCHI normalizator yozilmaydi — ilova kalitni so'rovda oladi
-- (GENERATED STORED ustunlar), aks holda JS/SQL dvigateli bir-biridan ketadi.
-- =============================================================================

-- ---------------------------------------------------------------- 1. kalit
-- Kalit so'z boyligi 19.12 PROD'dan o'lchangan qiymatlarga qarab yozildi:
--   career_subjects (16 xil): Matematika, Ingliz tili, Ona tili, Kimyo,
--     Biologiya, Informatika, Fizika, Ijtimoiyot, Geografiya, Psixologiya,
--     Tarix, Iqtisodiyot, Tasviriy san'at, Pedagogika, Adabiyot, Chizmachilik
--   study_directions (+7): Kasbiy (ijodiy imtihon), Chet tili, Ona tili va
--     adabiyoti, O'zbek tili va adabiyoti, Qoraqalpoq tili va adabiyoti,
--     Huquqshunoslik fanlari
--   courses.category (10 xil): Dasturlash x4, Boshqa x3, Dizayn, Biznes,
--     Ingliz tili, Matematika, Iqtisodiyot, Biologiya, Kimyo, Fizika
CREATE OR REPLACE FUNCTION public.fan_key(raw text)
RETURNS text
LANGUAGE plpgsql IMMUTABLE
SET search_path = public, pg_catalog
AS $$
DECLARE
  k text;
BEGIN
  k := lower(btrim(coalesce(raw, '')));
  -- Barcha turli belgilar — apostrof (o'zbek ʻ, ASCII ', U+2018/2019), qavs,
  -- dyuzlik — BO'SHLIQQA EMAS, o'chiriladi. Aks holda «o'zbek tili» ->
  -- «o zbek tili» bo'lib, hech qaysi kalitga tushmasdi.
  k := regexp_replace(k, '[^[:alnum:] ]', '', 'g');
  k := btrim(regexp_replace(k, ' +', ' ', 'g'));

  RETURN CASE k
    -- kirish fanlari va kurs kategoriyalari bitta ro'yxatga yig'iladi
    WHEN 'ona tili'                     THEN 'ana-tili'
    WHEN 'ona tili va adabiyoti'        THEN 'ana-tili'
    WHEN 'adabiyot'                     THEN 'ana-tili'
    WHEN 'ozbek tili va adabiyoti'      THEN 'ana-tili'
    WHEN 'qoraqalpoq tili va adabiyoti' THEN 'ana-tili'
    WHEN 'ingliz tili'                  THEN 'ingliz-tili'
    WHEN 'informatika'                  THEN 'informatika'
    WHEN 'dasturlash'                   THEN 'informatika'
    WHEN 'kasbiy ijodiy imtihon'        THEN 'kasbiy-imtihon'
    WHEN 'huquqshunoslik fanlari'       THEN 'huquq'
    WHEN 'tasviriy sanat'               THEN 'tasviriy-sanat'
    WHEN 'iqtisodiyot'                  THEN 'iqtisodiyot'
    WHEN 'biznes'                       THEN 'iqtisodiyot'
    WHEN 'boshqa'                       THEN ''  -- «Boshqa» hech qachon mos kelmaydi
    ELSE replace(k, ' ', '-')
  END;
END;
$$;

COMMENT ON FUNCTION public.fan_key(text) IS
  'Fan nomini kanonikal kalitga keltiradi; bosh qator = solishtirib bo''lmaydi (masalan «Boshqa»).';

-- ------------------------------------------------ 2. kurs <-> fan bog'lamasi
CREATE TABLE IF NOT EXISTS public.course_fans (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id  uuid NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  fan_key    text NOT NULL CHECK (fan_key <> ''),
  -- 'auto' = courses.category'dan hisoblangan; 'manual' = keyinchalik panel orqali.
  source     text NOT NULL DEFAULT 'auto' CHECK (source IN ('auto', 'manual')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (course_id, fan_key)
);

CREATE INDEX IF NOT EXISTS course_fans_key_idx ON public.course_fans (fan_key);

ALTER TABLE public.course_fans ENABLE ROW LEVEL SECURITY;

-- O'qish: hammaga (mehmon ham). Qator faqat (kurs id, fan kaliti) juftligini
-- beradi — kursning o'zi ko'rinasimi-yo'qmi courses RLS'i hal qiladi.
-- Policy ichida courses'ga EXISTS yozilmadi: bu RLS rekursiyasini qo'zg'atadi
-- (20261210222000 shu tuzoqni tuzatgan edi) va ma'lumot darajasi ham shu.
DROP POLICY IF EXISTS "course_fans_read" ON public.course_fans;
CREATE POLICY "course_fans_read" ON public.course_fans
  FOR SELECT USING (true);

-- Yozish: faqat administrator. Ustoz kurs fanini hozircha category orqali
-- belgilaydi (avtoqoplam), ustoz paneliga maydon qo'shilganda 'manual' yo'l ochiladi.
DROP POLICY IF EXISTS "course_fans_write_admin" ON public.course_fans;
CREATE POLICY "course_fans_write_admin" ON public.course_fans
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "course_fans_update_admin" ON public.course_fans;
CREATE POLICY "course_fans_update_admin" ON public.course_fans
  FOR UPDATE TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "course_fans_delete_admin" ON public.course_fans;
CREATE POLICY "course_fans_delete_admin" ON public.course_fans
  FOR DELETE TO authenticated
  USING (public.is_admin());

-- Kurs yaratilganda yoki kategoriyasi o'zgarganda kalit avtohisoblansin.
CREATE OR REPLACE FUNCTION public.sync_course_fans()
RETURNS trigger LANGUAGE plpgsql
SET search_path = public, pg_catalog
AS $$
DECLARE
  k text := public.fan_key(NEW.category);
BEGIN
  IF k <> '' THEN
    INSERT INTO public.course_fans (course_id, fan_key, source)
    VALUES (NEW.id, k, 'auto')
    ON CONFLICT (course_id, fan_key) DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS course_fans_sync ON public.courses;
CREATE TRIGGER course_fans_sync
  AFTER INSERT OR UPDATE OF category ON public.courses
  FOR EACH ROW EXECUTE FUNCTION public.sync_course_fans();

-- Backfill: mavjud kurslar (trigger faqat keyingi yozuvlarga tegadi).
INSERT INTO public.course_fans (course_id, fan_key, source)
SELECT c.id, public.fan_key(c.category), 'auto'
  FROM public.courses c
 WHERE public.fan_key(c.category) <> ''
ON CONFLICT (course_id, fan_key) DO NOTHING;

-- ------------------------------------------------ 3. o'qish kalitlari (bazada)
-- GENERATED STORED: ilova JS'da normalizator yozmaydi, kalitni so'rovda oladi.
ALTER TABLE public.career_subjects
  ADD COLUMN IF NOT EXISTS fan_key text GENERATED ALWAYS AS (public.fan_key(subject)) STORED;

ALTER TABLE public.study_directions
  ADD COLUMN IF NOT EXISTS fan1_key text GENERATED ALWAYS AS (public.fan_key(fan1)) STORED,
  ADD COLUMN IF NOT EXISTS fan2_key text GENERATED ALWAYS AS (public.fan_key(fan2)) STORED;

CREATE INDEX IF NOT EXISTS career_subjects_key_idx ON public.career_subjects (fan_key);
CREATE INDEX IF NOT EXISTS study_directions_fan1_idx ON public.study_directions (fan1_key) WHERE is_active;
CREATE INDEX IF NOT EXISTS study_directions_fan2_idx ON public.study_directions (fan2_key) WHERE is_active;

-- ------------------------------------------------ 4. grant qulfi
-- Supabase `ALTER DEFAULT PRIVILEGES` yangi funksiyani avtomat PUBLICga
-- (demak mehmonga) ochadi — 20261218220000 darvozasi shu qoldiqni qizil
-- qiladi. Ikkalasi ham faqat server ichida kerak: STORED kalitlar o'qilganda
-- funksiya ishlamaydi, yozganda esa role authenticated/service_role bo'ladi.
REVOKE ALL ON FUNCTION public.fan_key(text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.sync_course_fans() FROM PUBLIC, anon, authenticated;

