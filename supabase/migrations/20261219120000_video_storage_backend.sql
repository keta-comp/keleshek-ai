-- 20261219120000_video_storage_backend.sql
-- Videolar qayerda yotadi: Supabase Storage yoki Oracle Object Storage.
--
-- MUAMMO
--   `video_files.storage_path` faqat BIR xil manbaga maʼno berardi — kod
--   yoʻlni Supabase bucketiga (`videos`) izohsiz aylantirardi. Oracle
--   (Always Free, 20 GB + oyiga 10 GB chiqish trafigi) yoʻliga oʻtsak,
--   eski fayllar Supabaseʼda, yangilari Oracleʼda qoladi: bitta ustun
--   ikkala manbani ham ifodalaydi, lekin qaysi biri ekanini aytmaydi.
--   Taxmin qilib boʻlmaydi — notoʻgʻri manba 404 beradi va oʻquvchi
--   «video ishlamayapti» deydi, xato esa serverda koʻrinmay qoladi.
--
-- YECHIM
--   `storage_backend` — qatorning manbasini oʻzida saqlaydi, standart
--   qiymat `supabase` (mavjud 141 darsning videolari shu yerdа, hech
--   narsa koʻchirilmaydi). Edge `video-playback` shu ustun boʻyicha
--   signed URL yasaydi: Supabase storage yoki SigV4 presigned havola.
--
-- CHECK bilan cheklangan: ixtiyoriy matn yozib yuborilsa pleyer
-- «manba nomaʼlum» holatiga tushadi va xato foydalanuvchiga chiqadi.
--
-- XAVFSIZLIK: ustun read-only emas — uni yozish `video_files` RLSʼiga
-- boʻysunadi (ustozlar qator yaratadi), shuning uchun manba almashtirish
-- uchun ham admin/service_role kerak: oddiy foydalanuvchi oʻz qatorini
-- `oracle` qilib yozsa, fayl Oracleʼda boʻlmagani uchun playback 404
-- beradi — huquq eskalatsiyasi emas, oʻz videosini buzish.

ALTER TABLE public.video_files
  ADD COLUMN IF NOT EXISTS storage_backend text NOT NULL DEFAULT 'supabase'
    CHECK (storage_backend IN ('supabase', 'oracle'));

COMMENT ON COLUMN public.video_files.storage_backend IS
  'Fayl yotadigan manba: supabase (videos bucket) yoki oracle (OCI Object Storage, S3-uyg''un).';
