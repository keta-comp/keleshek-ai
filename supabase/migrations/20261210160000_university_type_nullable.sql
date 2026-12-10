-- ============================================================================
-- Keleshek AI — Faza 2.8: Universitet mulkchilik shaklini haqiqiy holatga
-- keltirish
--
-- Sabab: O'zR Oliy ta'lim vazirligining rasmiy reyestri (data.egov.uz,
-- 1-005-0028, 2026-10-26)dan 205 OTM kiritildi. Ular orasida 4 tasi
-- hukumatlararo/xalqaro statutli ("Green University", Al-Xorazmiy,
-- Turkiy davlatlar, O'zbek-fransuz universiteti) — reyestrda mulkchilik
-- shakli ustuni bo'sh.
--
-- Oldin: type NOT NULL DEFAULT 'davlat' + CHECK ('davlat','xususiy','xorijiy').
-- Bo'sh qiymatni "davlat" deb yozish ma'lumotni uydurish bo'lardi, shuning
-- uchun ustun NULL bo'lishiga ruxsat beriladi (default olib tashlanadi).
-- ============================================================================

ALTER TABLE public.universities ALTER COLUMN type DROP DEFAULT;
ALTER TABLE public.universities ALTER COLUMN type DROP NOT NULL;

ALTER TABLE public.universities DROP CONSTRAINT IF EXISTS universities_type_check;
ALTER TABLE public.universities
  ADD CONSTRAINT universities_type_check
  CHECK (type IS NULL OR type IN ('davlat','xususiy','xorijiy'));

-- Universitetlar ro'yxati katta (205+) bo'ladi: nom va viloyat bo'yicha
-- qidirish index orqali tezlashadi.
CREATE INDEX IF NOT EXISTS universities_name_idx ON public.universities (lower(name));
CREATE INDEX IF NOT EXISTS universities_city_idx ON public.universities (city) WHERE city IS NOT NULL;
CREATE INDEX IF NOT EXISTS universities_type_idx ON public.universities (type) WHERE type IS NOT NULL;
