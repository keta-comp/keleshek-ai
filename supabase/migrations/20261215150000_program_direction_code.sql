-- ============================================================================
-- Universitet dasturlari → milliy tasnif kodi (8 xonali) bog'lanishi
--
-- Muammo: `university_programs` faqat yo'nalish NOMINI saqlaydi. Test natijasi
-- va yo'nalishlar katalogi (`study_directions`) esa kod bo'yicha ishlaydi —
-- shuning uchun «bu OTMda mening yo'nalishim bormi, kirish fanlari qaysi»
-- degan savolga javob yo'q edi.
--
-- Yechim: `direction_code` ustuni (milliy tasnif kodi) va shu kod bo'yicha
-- agregatuvchi `direction_universities()` funksiyasi. Kod faqat rasmiy manba
-- (data.egov.uz 4-007-0006) bilan tasdiqlangan bo'lsa yoziladi.
-- ============================================================================

ALTER TABLE public.university_programs
  ADD COLUMN IF NOT EXISTS direction_code text
    CHECK (direction_code IS NULL OR direction_code ~ '^[0-9]{8}$');

CREATE INDEX IF NOT EXISTS university_programs_direction_code_idx
  ON public.university_programs (direction_code)
  WHERE direction_code IS NOT NULL;

-- Nomlarni solishtirish: apostrof, qavs, vergul va bo'shliq farqi yozuv
-- xatoliklarini takror qatorlarga aylantirmasligi uchun.
CREATE OR REPLACE FUNCTION public.norm_program_name(p_value text)
RETURNS text
LANGUAGE sql IMMUTABLE
AS $$
  SELECT btrim(regexp_replace(
    lower(translate(coalesce(p_value, ''), 'ʻʼ’‘`´''"«»()[].,;:–—-', '                                  ')),
    '\s+', ' ', 'g'
  ));
$$;

REVOKE ALL ON FUNCTION public.norm_program_name(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.norm_program_name(text) TO anon, authenticated, service_role;

-- Yo'nalish kodini beruvchi OTMlar — «Yo'nalishlar» sahifasi shu orqali
-- haqiqiy muassasalar ro'yxatini ko'rsatadi (bo'sh kod — ro'yxat chiqmaydi).
CREATE OR REPLACE FUNCTION public.direction_universities(p_limit integer DEFAULT 400)
RETURNS TABLE (
  direction_code text,
  university_count integer,
  universities jsonb
)
LANGUAGE sql STABLE
AS $$
  WITH pairs AS (
    SELECT DISTINCT up.direction_code AS code, u.name, u.slug, u.city
      FROM public.university_programs up
      JOIN public.universities u ON u.id = up.university_id
     WHERE up.direction_code IS NOT NULL
       AND up.degree_level = 'bakalavr'
       AND u.is_active
  )
  -- Ro'yxat qisqartirilmaydi: sanaq bilan ko'rsatilgan nomlar soni bir xil
  -- bo'lishi kerak, aks holda «N ta OTM» yozuvi ro'yxatni ham yashirardi.
  SELECT code,
         count(*)::integer AS university_count,
         jsonb_agg(jsonb_build_object('name', name, 'slug', slug, 'city', city)
                   ORDER BY name, slug) AS universities
    FROM pairs
   GROUP BY code
   ORDER BY code
   LIMIT greatest(1, least(coalesce(p_limit, 400), 800));
$$;

REVOKE ALL ON FUNCTION public.direction_universities(integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.direction_universities(integer) TO anon, authenticated, service_role;
