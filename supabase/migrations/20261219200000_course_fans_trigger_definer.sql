-- 20261219200000_course_fans_trigger_definer.sql
-- `20261219180000` koʻprigining ikki nuqsoni — ikkalasi ham
-- `local-stack/fan-test.mjs` (`npm run db:fans:test`) da qoʻlga tushdi.
--
-- 1) HALOKAT: trigger `authenticated` nomidan ishga tushgani uchun ustoz oʻz
--    kursining kategoriyasini saqlagan payt `course_fans` RLS siyosati
--    (`is_admin()`) toʻsiq boʻlib, butun PATCH 403 bilan qaytadi:
--      new row violates row-level security policy for table "course_fans"
--    Yaʼni migratsiya ishga tushgan kundan boshlab ustozlar kurs tahrirlay
--    OLMAIDI. Yechim — `sync_course_fans()` ni SECURITY DEFINER qilish: yozuv
--    funksiya egalari (jadval egalari) nomidan ketadi va RLS ni aylanib oʻtadi.
--    Siyosatga «oʻz kursiga yozish» shobini qoʻshish MASLAXAT EMAS:
--    `course_fans` siyosati `courses` ga EXISTS qilsa RLS rekursiyasi boshlanadi
--    (20261210222000 hujjatlashtirilgan tuzoq).
--
-- 2) APOSTROF: `ʻ` (U+02BB) va `ʼ` (U+02BC) — Unicode toifasi «modifier
--    letter», yaʼni `[:alnum:]` ularni HARF deb hisoblaydi. Shuning uchun
--    «Oʻzbek tili va adabiyoti» `oʻzbek-tili-va-adabiyoti` boʻlib, CASE
--    shobiga hech qachon tushmaydi — kalat qatori yoziladi, zanjir uziladi.
--    Endi bu belgilar `translate()` bilan alnum filtridan OLDIN oʻchiriladi.
--    `translate(x, '...', '')` — from_text uzunroq boʻlsa belgilar tushib qoladi.
--
-- GENERATED STORED ustunlar funksiya oʻzgarsa QAYTA HISOBOLMAYDI, shuning uchun
-- asos ustunlarni oʻzgartirmasdan bir marta «urib» chiqamiz (`SET subject = subject`).

-- ------------------------------------------------------------ 1. normalizator
CREATE OR REPLACE FUNCTION public.fan_key(raw text)
RETURNS text
LANGUAGE plpgsql
IMMUTABLE
SET search_path = public, pg_catalog
AS $$
DECLARE k text;
BEGIN
  k := lower(btrim(coalesce(raw, '')));
  -- Uzbek lotin yozuvidagi kesish belgilari: harf emas, lekin [:alnum:] ularni
  -- harf deb yeydi. Barcha variantlar (modifikator harflar, tirnoqlar, akcent).
  k := translate(k, 'ʻʼ‘’‚′‛`´¸', '');
  k := regexp_replace(k, '[^[:alnum:] ]', '', 'g');
  k := btrim(regexp_replace(k, ' +', ' ', 'g'));
  RETURN CASE k
    WHEN 'ona tili' THEN 'ana-tili'
    WHEN 'ona tili va adabiyoti' THEN 'ana-tili'
    WHEN 'adabiyot' THEN 'ana-tili'
    WHEN 'ozbek tili' THEN 'ana-tili'
    WHEN 'ozbek tili va adabiyoti' THEN 'ana-tili'
    WHEN 'qoraqalpoq tili' THEN 'ana-tili'
    WHEN 'qoraqalpoq tili va adabiyoti' THEN 'ana-tili'
    WHEN 'ingliz tili' THEN 'ingliz-tili'
    WHEN 'informatika' THEN 'informatika'
    WHEN 'dasturlash' THEN 'informatika'
    WHEN 'kasbiy ijodiy imtihon' THEN 'kasbiy-imtihon'
    WHEN 'huquqshunoslik fanlari' THEN 'huquq'
    WHEN 'tasviriy sanat' THEN 'tasviriy-sanat'
    WHEN 'iqtisodiyot' THEN 'iqtisodiyot'
    WHEN 'biznes' THEN 'iqtisodiyot'
    WHEN 'boshqa' THEN ''
    ELSE replace(k, ' ', '-')
  END;
END; $$;

REVOKE ALL ON FUNCTION public.fan_key(text) FROM PUBLIC, anon;

-- ---------------------------------------------------- 2. trigger roli (halokat)
CREATE OR REPLACE FUNCTION public.sync_course_fans()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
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
END; $$;

-- Mehmon chaqira olmasligi kerak, lekin trigger jadval yozuvchilari
-- (authenticated ustozlar, service_role) nomidan ishga tushadi.
REVOKE ALL ON FUNCTION public.sync_course_fans() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.sync_course_fans() TO authenticated, service_role;

-- ---------------------------------------- 3. saqlangan kalitlarni qayta hisoblash
-- Eski normalizator bilan yozilgan kalat qatorlari tashlab, boshidan yigʻiladi.
DELETE FROM public.course_fans WHERE source = 'auto';

UPDATE public.career_subjects SET subject = subject;
UPDATE public.study_directions SET fan1 = fan1, fan2 = fan2;

INSERT INTO public.course_fans (course_id, fan_key, source)
SELECT c.id, public.fan_key(c.category), 'auto'
  FROM public.courses c
 WHERE public.fan_key(c.category) <> ''
ON CONFLICT (course_id, fan_key) DO NOTHING;
