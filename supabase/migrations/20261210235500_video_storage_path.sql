-- ============================================================================
-- Keleshek AI — Faza 2.8: video_files.storage_path
-- ============================================================================
--
-- `video_files`da fayl manzili faqat HLS ustunlarida (`hls_playlist_path`,
-- `hls_master_path`) saqlanardi. HLSga aylantirish (ffmpeg) bo‘lmagan muhitda
-- — shu jumladan lokal stackda — ustoz yuklagan faylning o‘zi ishlatiladi.
-- Yo‘lni `hls_playlist_path`ga yozish muloqotda «bu HLS pleylisti» degan
-- yolg‘on maʼlumot bo‘lardi, shuning uchun asl fayl kaliti alohida ustunga.
ALTER TABLE public.video_files
  ADD COLUMN IF NOT EXISTS storage_path text;

COMMENT ON COLUMN public.video_files.storage_path IS
  'videos bucketidagi asl (transkodlanmagan) fayl kaliti; HLS bo‘lsa hls_playlist_path ishlatiladi.';
