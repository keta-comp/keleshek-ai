-- ============================================================================
-- Kasb kartasidagi «bozor talabi» endi bo'sh qolishi mumkin.
--
-- Muammo: careers.demand maydoni NOT NULL DEFAULT 'o''rta' edi. Demak har bir
-- yangi kasb — admin panelida yoki seed orqali — talab darajasi yozilmasa ham
-- «o'rta» deb tug'ilardi. Bu ma'lumot yo'qligini bor deganidek ko'rsatish.
--
-- Haqiqiy manba yo'qligi tekshirildi (2026-12-15): data.egov.uz vazirlik
-- vakansiyalari to'plami faqat viloyatlar kesimidagi havolani qaytaradi
-- (14 qator), ish.mehnat.uzda ochiq API yo'q. Shuning uchun kasb bo'yicha
-- talab ko'rsatkichi uchun ishonchli raqamli manba yo'q — u holda NULL.
--
-- Eski 11 ta karta o'zgartirilmaydi: ulardagi qiymat admin panelidan
-- tahrirlanishi mumkin, shu sabab UPDATE qilinmaydi.
-- ============================================================================

ALTER TABLE public.careers ALTER COLUMN demand DROP DEFAULT;
ALTER TABLE public.careers ALTER COLUMN demand DROP NOT NULL;

ALTER TABLE public.careers DROP CONSTRAINT careers_demand_check;
ALTER TABLE public.careers
  ADD CONSTRAINT careers_demand_check
  CHECK (demand IS NULL OR demand IN ('yuqori', 'o''rta', 'past'));
