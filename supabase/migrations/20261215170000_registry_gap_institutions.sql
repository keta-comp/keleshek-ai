-- data.egov.uz 4-007-0006 reyestrida bor, katalogimizda yo'q 4 ta OTM.
--
-- Manba: https://data.egov.uz/data/611122b5db32b99538e08274
-- (Bilim va malakalarni baholash agentligi — bakalavriat qabul reyestri).
--
-- Nima qilinadi:
--   1) `universities`ga 4 ta muassasa qo'shiladi (nom — reyestrdagi rasmiy nom);
--   2) `university_programs`ga shu muassasalarning reyestrdagi yo'nalishlari
--      (8 xonali milliy tasnif kodi bilan) yoziladi.
--
-- Hech narsa uydirmaydi: `city`/`region` faqat muassasaning o'zi yoki vazirlik
-- sahifasida o'qilgan manzil; tasdiqlanmagan `website`, `established`,
-- `description`, `type` — NULL. `has_grant` reyestrdagi grant o'rinlari
-- sonidan (0 bo'lsa false). `verification_status` = 'unverified'.
-- Manba sahifalari:
--   FVV akademiyasi        https://gov.uz/fvv/departments/subordinate?active=1411
--   Jamoat xavfsizligi un. https://mgjxu.uz/
--   Soliq oliy maktabi     https://oliymaktab.uz/
--   Qarshi xalqaro tib.    https://qarshidu.uz/uz/page/qarshi-xalqaro-tibbiyot-va-stomatologiya-oliy-maktabiga-qabul

BEGIN;

INSERT INTO public.universities (
  slug, name, city, region, country, type, website, has_grant,
  verification_status, source_url, is_active
)
VALUES
  ('favqulodda-vaziyatlar-vazirligi-akademiyasi',
   'Favqulodda vaziyatlar vazirligi akademiyasi',
   'Toshkent', 'Toshkent', 'O''zbekiston', 'davlat', NULL, true,
   'unverified', 'https://gov.uz/fvv/departments/subordinate?active=1411', true),
  ('jamoat-xavfsizligi-universiteti',
   'Jamoat xavfsizligi universiteti',
   'Toshkent', 'Toshkent', 'O''zbekiston', 'davlat', 'https://mgjxu.uz/', true,
   'unverified', 'https://data.egov.uz/data/611122b5db32b99538e08274', true),
  ('soliq-oliy-maktabi',
   'Soliq oliy maktabi',
   'Toshkent', 'Toshkent', 'O''zbekiston', 'davlat', 'https://oliymaktab.uz/', true,
   'unverified', 'https://data.egov.uz/data/611122b5db32b99538e08274', true),
  ('qarshi-xalqaro-tibbiyot-va-stomatologiya-oliy-maktabi',
   'Qarshi xalqaro tibbiyot va stomatologiya oliy maktabi',
   'Qarshi', 'Qashqadaryo', 'O''zbekiston', NULL, NULL, false,
   'unverified', 'https://qarshidu.uz/uz/page/qarshi-xalqaro-tibbiyot-va-stomatologiya-oliy-maktabiga-qabul', true)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.university_programs (
  university_id, name, degree_level, has_grant, direction_code, verification_status, source_url
)
SELECT u.id, s.name, 'bakalavr', s.has_grant, s.code, 'unverified',
       'https://data.egov.uz/data/611122b5db32b99538e08274'
  FROM (VALUES
    ('favqulodda-vaziyatlar-vazirligi-akademiyasi', 'Ekologiya va atrof-muhit muhofazasi', '60520200', true),
    ('favqulodda-vaziyatlar-vazirligi-akademiyasi', 'Kimyo muhandisligi', '60710100', true),
    ('favqulodda-vaziyatlar-vazirligi-akademiyasi', 'Hayot faoliyati xavfsizligi', '61020100', true),
    ('jamoat-xavfsizligi-universiteti', 'Psixologiya', '60310300', true),
    ('jamoat-xavfsizligi-universiteti', 'Iqtisodiyot', '60410100', true),
    ('jamoat-xavfsizligi-universiteti', 'Yurisprudensiya', '60420100', false),
    ('soliq-oliy-maktabi', 'Buxgalteriya hisobi', '60410200', true),
    ('soliq-oliy-maktabi', 'Soliqlar va soliqqa tortish', '60410300', true),
    ('qarshi-xalqaro-tibbiyot-va-stomatologiya-oliy-maktabi', 'Stomatologiya', '60910100', false),
    ('qarshi-xalqaro-tibbiyot-va-stomatologiya-oliy-maktabi', 'Davolash ishi', '60910200', false),
    ('qarshi-xalqaro-tibbiyot-va-stomatologiya-oliy-maktabi', 'Pediatriya ishi', '60910300', false)
  ) AS s(slug, name, code, has_grant)
  JOIN public.universities u ON u.slug = s.slug
 WHERE NOT EXISTS (
   SELECT 1 FROM public.university_programs p
    WHERE p.university_id = u.id
      AND p.degree_level = 'bakalavr'
      AND public.norm_program_name(p.name) = public.norm_program_name(s.name)
 );

COMMIT;
