-- 2026-12-17 — video funksiyalari ruxsatlarini niyatga moslashtirish.
--
-- Supabase’da funksiya yaratilganda uning ACLiga `anon`, `authenticated` va
-- `service_role` alohida yozib beriladi (default privileges). Shu sabab
-- 110000/120000 dagi `REVOKE ALL ... FROM PUBLIC` PROD’da faqat PUBLIC’ni
-- qaytardi: `anon=X` yozib qolgan funksiyalarda esa hech narsa o‘chmadi.
-- Tekshiruvda `record_watch_heartbeat`, `lesson_sequence_lock`,
-- `my_course_locks`, `save_lesson_checkpoint` ACLlarida `anon=X` qolib ketgani
-- ko‘rindi. Bu fayl niyatni to‘liq yozadi — ro‘yxatga kiritilmagan holat
-- keyingi migratsiyalarda ham «ochiq» deb o‘qilmasin.
--
-- Xatti-harakat o‘zgarmaydi: har bir funksiya ichida chaqiruvchi roli
-- (`current_setting('request.jwt.claims')`) va `auth.uid()` tekshiriladi
-- (20261211002000), mexmon ilovasi esa quyidagi RPClarni chaqirmaydi.
-- Lokal stackda GRANT/REVOKE amalda ishlamaydi — bu fayl PROD uchun yozildi.

-- ---------------------------------------------------------------------------
-- Faqat edge funksiya (service_role): ko‘rish hisobi va dars qulf yurishini
-- mijoz to‘g‘ridan-to‘g‘ri chaqira olmasligi kerak, aks holda heartbeat
-- soxtalanadi va qulf aylanib o‘tadi.
-- ---------------------------------------------------------------------------

REVOKE ALL ON FUNCTION public.record_watch_heartbeat(uuid, integer, integer)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_watch_heartbeat(uuid, integer, integer)
  TO service_role;

REVOKE ALL ON FUNCTION public.lesson_sequence_lock(uuid, uuid)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.lesson_sequence_lock(uuid, uuid)
  TO service_role;

-- ---------------------------------------------------------------------------
-- Faqat kirgan foydalanuvchi: qulf xaritasi, dars savollari va ustoz
-- tahrirlash yo‘li. `anon` bekor qilinadi (ichki guard ham rad etadi).
-- ---------------------------------------------------------------------------

REVOKE ALL ON FUNCTION public.my_course_locks(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_course_locks(uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.my_lesson_checkpoints(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_lesson_checkpoints(uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.teacher_lesson_checkpoints(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.teacher_lesson_checkpoints(uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.save_lesson_checkpoint(uuid, uuid, text, jsonb, text, text, integer)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_lesson_checkpoint(uuid, uuid, text, jsonb, text, text, integer)
  TO authenticated;

REVOKE ALL ON FUNCTION public.delete_lesson_checkpoint(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.delete_lesson_checkpoint(uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.grade_checkpoint(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.grade_checkpoint(uuid, text) TO authenticated;

-- `my_lesson_lock(uuid)` ataylab `anon`ga ochiq qoldiriladi: kurs sahifasi
-- mexmon holatida qaysi dars qulfli ekanini shu funksiya orqali ko‘rsatadi,
-- funksiyani ichida esa faqat foydalanuvchining o‘z Progressi o‘qiladi.
