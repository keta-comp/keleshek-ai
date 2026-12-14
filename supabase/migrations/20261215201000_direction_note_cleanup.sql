-- «PDF matnida …» izlarini o'chirish.
--
-- `study_directions.fan_note` interfeysda ko'rsatiladi (Directions,
-- CareerDetail, Results). Uchta qatorda bu maydon manbaga oid tahririyat izi
-- edi («PDF matnida apostrofsiz …», «… chop etish xatosi») — o'quvchiga
-- foydasi yo'q, aksincha ma'lumot sifatiga shubha uyg'otadi. Qolgan izlar
-- (`source_row`, `source_url`) o'z joyida qoladi: ular texnik ustunlarda va
-- ekranga chiqmaydi.
--
-- Qolgan note'lar — o'quvchi uchun fakt («bu kod ostida 6 variant bor»,
-- «1-fan — Fizika») — shartli emas, ular saqlanadi.

UPDATE public.study_directions
SET fan_note = NULL,
    updated_at = now()
WHERE fan_note LIKE 'PDF matnida%';
