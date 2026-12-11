-- Create videos bucket for course video uploads
-- id='videos': keyingi migratsiyalar va policy'lar shu aniq id'ga tayanadi
-- (avvalgi gen_random_uuid() xato edi). ON CONFLICT — qayta bajariluvchanlik
-- uchun: mavjud id bo'lsa, kanonik qiymatlarga yangilanadi.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'videos',
  'videos',
  true,
  524288000, -- 500MB limit
  ARRAY['video/mp4', 'video/webm', 'video/ogg', 'video/quicktime']
)
ON CONFLICT (id) DO UPDATE
  SET name = EXCLUDED.name,
      public = EXCLUDED.public,
      file_size_limit = EXCLUDED.file_size_limit,
      allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Hosted Supabase'da eski noto'g'ri id'li qator qolib ketsa (DELETE taqiqlangan),
-- id'ni yangilab qo'yamiz — name UNIQUE bo'lgani uchun bu yagona toza yo'l.
UPDATE storage.buckets SET id = 'videos' WHERE name = 'videos' AND id <> 'videos';

-- Storage policies for videos bucket
CREATE POLICY "videos_select_public" ON storage.objects
  FOR SELECT TO public
  USING (bucket_id = 'videos');

CREATE POLICY "videos_insert_authenticated" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'videos');

CREATE POLICY "videos_update_owner" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'videos' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "videos_delete_owner" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'videos' AND auth.uid()::text = (storage.foldername(name))[1]);