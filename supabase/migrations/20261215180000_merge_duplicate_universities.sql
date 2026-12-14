-- Katalogdagi takror OTM yozuvlarini birlashtirish.
--
-- Sabab: 2026-12-10 va 2026-12-11 kiritishlarida ikki muassasa ikki marta
-- yozilgan — nomning kattik-kichik harfi va slug generatsiyasi farqi bilan
-- (`o-zbekiston-...`, `qoraqalpog-iston-qishloq-xo-jaligi-...`). Bir OTM bir
-- yo'nalish ro'yxatida ikki marta chiqyapti: «9 ta OTM beradi» sanog'i
-- shishadi va lentada takror kartochka ko'rinadi.
--
-- Nima qilinadi:
--   1) qoladigan yozuvga yo'qoladigan yozuvning bo'sh maydonlari yoziladi
--      (tashkil etilgan yil, sayt, tavsif, shahar, rasm atributsiyasi);
--   2) dasturlar: bir xil nomli qatorlarda `direction_code`/`has_grant`
--      birlashtiriladi, keyin takror o'chiriladi — uydirma qator qo'shilmaydi;
--   3) fanlar, kasb-OTM bog'lanishlari va saqlangan OTMlar qoladigan yozuvga
--      ko'chiriladi (FK `ON DELETE CASCADE` bilan himoyalangan);
--   4) yo'qoladigan yozuv o'chiriladi.
--
-- O'chiriladigan qatorlar to'liq nusxasi repoda:
-- supabase/backups/20261215_university_duplicates.json
--
-- Juftliklar UUID bilan EMAS, `slug` bilan topiladi: har muhitda (lokal PGlite,
-- prod) identifikatorlar boshqa, slug esa nomdan bir xil generatsiya qilinadi.
-- Qayta ishlatilsa — juftlik bo'lmasa hech narsa qilmaydi (idempotent).
--
-- Shahar/hudud: QQXAI yozuvlaridan birida `city` hudud nomi bilan
-- almashgan — ikkala manba birlashtirilib `city='Nukus'`,
-- `region='Qoraqalpogiston'` qilinadi (muassasa Nukusda).

BEGIN;

CREATE TEMP TABLE _dup ON COMMIT DROP AS
SELECT kp.id AS keep_id, dl.id AS drop_id
  FROM (VALUES
    ('ozbekiston-milliy-universiteti', 'o-zbekiston-milliy-universiteti'),
    ('qoraqalpogiston-qishloq-xojaligi-va-agrotexnologiyalar-instituti',
     'qoraqalpog-iston-qishloq-xo-jaligi-va-agrotexnologiyalar-instituti')
  ) AS v(keep_slug, drop_slug)
  JOIN public.universities kp ON kp.slug = v.keep_slug
  JOIN public.universities dl ON dl.slug = v.drop_slug;

-- 1) maydonlarni birlashtirish
UPDATE public.universities kp
   SET established    = COALESCE(kp.established, dl.established),
       website        = COALESCE(nullif(btrim(kp.website), ''), nullif(btrim(dl.website), '')),
       description    = COALESCE(nullif(btrim(kp.description), ''), nullif(btrim(dl.description), '')),
       city           = COALESCE(nullif(btrim(kp.city), ''), nullif(btrim(dl.city), '')),
       region         = COALESCE(nullif(btrim(kp.region), ''), nullif(btrim(dl.region), '')),
       logo           = COALESCE(kp.logo, dl.logo),
       image          = COALESCE(kp.image, dl.image),
       image_credit   = COALESCE(kp.image_credit, dl.image_credit),
       image_license  = COALESCE(kp.image_license, dl.image_license),
       image_source_url = COALESCE(kp.image_source_url, dl.image_source_url),
       image_updated_at = COALESCE(kp.image_updated_at, dl.image_updated_at),
       short_name     = COALESCE(nullif(btrim(kp.short_name), ''), nullif(btrim(dl.short_name), '')),
       has_grant      = kp.has_grant OR dl.has_grant,
       updated_at     = now()
  FROM _dup x
  JOIN public.universities dl ON dl.id = x.drop_id
 WHERE kp.id = x.keep_id;

-- Shahar/hudud almashtigan yozuv: ikkala manbani to'g'rilab birlashtirish.
UPDATE public.universities
   SET city = 'Nukus', region = 'Qoraqalpogiston', updated_at = now()
 WHERE slug = 'qoraqalpogiston-qishloq-xojaligi-va-agrotexnologiyalar-instituti';

-- 2) dasturlar: mavjud qatorni boyitamiz, keyin takrorini o'chiramiz
UPDATE public.university_programs kp
   SET direction_code = COALESCE(kp.direction_code, dl.direction_code),
       has_grant      = kp.has_grant OR dl.has_grant,
       source_url     = COALESCE(kp.source_url, dl.source_url)
  FROM _dup x
  JOIN public.university_programs dl ON dl.university_id = x.drop_id
 WHERE kp.university_id = x.keep_id
   AND kp.degree_level = dl.degree_level
   AND lower(btrim(kp.name)) = lower(btrim(dl.name));

DELETE FROM public.university_programs dl
 USING _dup x, public.university_programs kp
 WHERE dl.university_id = x.drop_id
   AND kp.university_id = x.keep_id
   AND dl.degree_level = kp.degree_level
   AND lower(btrim(dl.name)) = lower(btrim(kp.name));

UPDATE public.university_programs p
   SET university_id = x.keep_id
  FROM _dup x
 WHERE p.university_id = x.drop_id;

-- 3) fanlar: dasturga bog'liq qatorlar uni bilan birga yuradi
UPDATE public.university_subjects s
   SET university_id = p.university_id
  FROM public.university_programs p
 WHERE s.program_id = p.id
   AND s.university_id IS DISTINCT FROM p.university_id;

UPDATE public.university_subjects s
   SET university_id = x.keep_id
  FROM _dup x
 WHERE s.university_id = x.drop_id
   AND s.program_id IS NULL;

DELETE FROM public.university_subjects dl
 USING public.university_subjects kp, _dup x
 WHERE dl.university_id = x.keep_id
   AND kp.university_id = x.keep_id
   AND dl.program_id = kp.program_id
   AND dl.program_id IS NOT NULL
   AND lower(btrim(dl.subject)) = lower(btrim(kp.subject))
   AND dl.ctid < kp.ctid;

-- kasb-OTM bog'lanishlari
DELETE FROM public.career_universities cu
 USING _dup x, public.career_universities kp
 WHERE cu.university_id = x.drop_id
   AND kp.university_id = x.keep_id
   AND kp.career_id = cu.career_id;

UPDATE public.career_universities cu
   SET university_id = x.keep_id
  FROM _dup x
 WHERE cu.university_id = x.drop_id;

-- foydalanuvchi saqlagan ro'yxat (bir foydalanuvchida takror qolmasin)
DELETE FROM public.saved_universities su
 USING _dup x, public.saved_universities kp
 WHERE su.university_id = x.drop_id
   AND kp.university_id = x.keep_id
   AND kp.user_id = su.user_id;

UPDATE public.saved_universities su
   SET university_id = x.keep_id
  FROM _dup x
 WHERE su.university_id = x.drop_id;

-- 4) takror yozuvni o'chirish
DELETE FROM public.universities u
 USING _dup x
 WHERE u.id = x.drop_id;

COMMIT;
