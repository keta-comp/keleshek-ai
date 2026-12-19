-- 20261219150000_video_upload_multipart.sql
-- Ustoz brauzeridan videoni to‘g‘ridan-to‘g‘ri Oracle Object Storage’ga
-- bo‘laklab yuborish (S3 multipart) uchun holat ustunlari.
--
-- MUAMMO
--   `video-upload` edge funksiyasi chunklarni Supabase bucketiga yozadi va
--   oxirida ularni XOTIRADA birlashtiradi (25 MB × N). Bu Oracle uchun
--   yaramaydi: funksiya 100 MB faylni bir joyda ushlab turolmaydi,
--   sovuq start va CPU chegarasi esa yuklashni uzadi. S3-uyg‘un API’ning
--   o‘z multipart mexanizmi bor — bo‘laklar to‘g‘ridan-to‘g‘ri bucketga
--   PUT qilinadi, server faqat boshlaydi va yakunlaydi.
--   Brauzer “men 3-bo‘lakni yubordim” desa ishonish xato: yakunlash uchun
--   S3 har bir bo‘lakning ETag’ini talab qiladi va uni ONLY obyektni
--   yozuvchi oladi. Shuning uchun ro‘yxat serverdan so‘raladi (ListParts).
--
-- YECHIM
--   Uch ustun — multipart holati shu yerda yashaydi:
--     · `object_key`        bucket ichidagi yo‘l (`videos/<upload_id>/<fayl>`)
--     · `object_upload_id`  S3 multipart sessiyasi ID’si (CreateMultipartUpload)
--     · `storage_backend`   bu upload qayerga ketayotgani (video_files bilan
--                           bir xil lug‘at) — yakunlashda video_files qatoriga
--                           ko‘chiriladi, aks holda pleyer noto‘g‘ri manbani
--                           tanlab 404 beradi.
--   Supabase yo‘lida bu ustunlar NULL qoladi: eski oqim o‘zgarmaydi.
--
-- XAVFSIZLIK: `video_uploads` RLS ostida (faqat egasi o‘z qatorini
-- ko‘radi/yozadi), edge funksiyasi service_role bilan ishlaydi. Ustunlar
-- matn — hech qanday hisobga kirish huquqini bermaydi.

ALTER TABLE public.video_uploads
  ADD COLUMN IF NOT EXISTS object_key text,
  ADD COLUMN IF NOT EXISTS object_upload_id text,
  ADD COLUMN IF NOT EXISTS storage_backend text
    CHECK (storage_backend IN ('supabase', 'oracle'));

COMMENT ON COLUMN public.video_uploads.object_key IS
  'Oracle (S3-uyg‘un) bucketidagi obyekt yo‘li; Supabase upload’larida NULL.';
COMMENT ON COLUMN public.video_uploads.object_upload_id IS
  'S3 multipart sessiyasi ID’si — yakunlash (CompleteMultipartUpload) shu orqali.';
COMMENT ON COLUMN public.video_uploads.storage_backend IS
  'Upload qayerga ketayotgani: supabase | oracle. NULL = Supabase (eski yo‘l).';
