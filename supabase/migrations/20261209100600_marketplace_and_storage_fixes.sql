-- ============================================================================
-- Keleshek AI — Faza 2.7: Market xavfsizligi, saqlash va sxema driftini tuzatish
-- ============================================================================
--
-- Bu migratsiya mavjud jadvallarni buzmaydi, faqat ochiq muammolarni yopadi:
--   1. To'lov xavfsizligi: istalgan foydalanuvchi o'ziga
--      payment_status='completed' yozuvini kira olardi → pullik kurs bepul.
--   2. 'videos' bucket id'si gen_random_uuid() bilan yaratilgani uchun
--      bucket_id='videos' deb tekshiruvchi 4 ta RLS siyosati hech qachon
--      ishlamaydi va storagega yuklab bo'lmaydi.
--   3. courses.teacher_id NOT NULL ustida ON DELETE SET NULL tashqi kalit
--      (20260708032820) → ustoz o'chirilsa xato beradi.
--   4. Kurslar faqat authenticated uchun o'qiladigan: anon katalog bo'sh.
-- ============================================================================

-- ------------------------------------------------ 1. To'lov himoyasi
-- To'lov ustunlarini faqat backend (service role) yoki admin yozadi.
CREATE OR REPLACE FUNCTION public.guard_enrollment_payment()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  v_admin boolean;
BEGIN
  -- Service role (auth.uid() IS NULL) va admin to'lov holatini boshqaradi.
  IF auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;

  v_admin := public.is_admin();

  IF NOT v_admin AND (
    NEW.payment_status IS DISTINCT FROM OLD.payment_status
    OR NEW.amount_paid IS DISTINCT FROM OLD.amount_paid
    OR NEW.user_id      IS DISTINCT FROM OLD.user_id
    OR NEW.course_id    IS DISTINCT FROM OLD.course_id
  ) THEN
    RAISE EXCEPTION 'To''lov ma''lumotlarini o''zgartirish taqiqlangan'
      USING ERRCODE = '42501';
  END IF;

  IF NOT v_admin AND NEW.user_id <> auth.uid() THEN
    RAISE EXCEPTION 'Boshqa foydalanuvchi qaydini o''zgartirish taqiqlangan'
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS enrollments_guard_payment ON public.course_enrollments;
CREATE TRIGGER enrollments_guard_payment BEFORE UPDATE ON public.course_enrollments
  FOR EACH ROW EXECUTE FUNCTION public.guard_enrollment_payment();

-- Kirish (INSERT): foydalanuvchi faqat BEPUL kursga o'zi yoziladi. Pullik kurs
-- ro'yxatini backend (service role, RLS dan tashqari) tasdiqlangan to''lovdan
-- keyin yaratadi — shuning uchun bu yerda to''lov sharti yo''q.
DROP POLICY IF EXISTS "enrollments_insert_own" ON public.course_enrollments;
CREATE POLICY "enrollments_insert_own" ON public.course_enrollments
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND (
      public.is_admin()
      OR (
        payment_status = 'completed'
        AND amount_paid = 0
        AND EXISTS (
          SELECT 1 FROM public.courses c
           WHERE c.id = course_enrollments.course_id
             AND c.status = 'published'
             AND (c.is_free OR coalesce(c.price, 0) = 0)
        )
      )
    )
  );

-- O'qish: egasi, kurs ustoz yoki admin.
DROP POLICY IF EXISTS "enrollments_select_own" ON public.course_enrollments;
CREATE POLICY "enrollments_select_own" ON public.course_enrollments
  FOR SELECT TO authenticated
  USING (
    user_id = auth.uid()
    OR public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.courses c
       WHERE c.id = course_enrollments.course_id AND c.teacher_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "enrollments_update_own" ON public.course_enrollments;
CREATE POLICY "enrollments_update_own" ON public.course_enrollments
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid() OR public.is_admin())
  WITH CHECK (user_id = auth.uid() OR public.is_admin());

-- teacher_payouts: foydalanuvchi o'ziga to'lov yorlig'i qoia olmasin.
DROP POLICY IF EXISTS "payouts_insert_own" ON public.teacher_payouts;
CREATE POLICY "payouts_insert_own" ON public.teacher_payouts
  FOR INSERT TO authenticated WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "payouts_select_own" ON public.teacher_payouts;
CREATE POLICY "payouts_select_own" ON public.teacher_payouts
  FOR SELECT TO authenticated
  USING (teacher_id = auth.uid() OR public.is_admin());

-- --------------------------------------- 2. courses.teacher_id FK ni tuzatish
-- Ikkita bir xil ustun ustidagi tashqi kalit mavjud:
--   courses_teacher_id_fkey          -> auth.users(id) ON DELETE CASCADE
--   courses_teacher_id_profiles_fkey -> profiles(id)   ON DELETE SET NULL (NOT NULL bilan ziddiyat)
DO $$
DECLARE c record;
BEGIN
  FOR c IN
    SELECT con.conname FROM pg_constraint con
      JOIN pg_class rel ON rel.oid = con.conrelid
     WHERE rel.relname = 'courses' AND con.contype = 'f'
       AND con.conname IN ('courses_teacher_id_fkey', 'courses_teacher_id_profiles_fkey')
  LOOP
    EXECUTE format('ALTER TABLE public.courses DROP CONSTRAINT %I', c.conname);
  END LOOP;
END $$;

ALTER TABLE public.courses
  ADD CONSTRAINT courses_teacher_id_fkey
  FOREIGN KEY (teacher_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

-- ------------------------------------------------------ 3. Kurs katalogi RLS
-- Anon foydalanuvchi ham katalogni ko'radi (faqat published).
DROP POLICY IF EXISTS "courses_select_all" ON public.courses;
CREATE POLICY "courses_select_public" ON public.courses
  FOR SELECT USING (status = 'published' OR teacher_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "courses_update_teacher" ON public.courses;
CREATE POLICY "courses_update_teacher" ON public.courses
  FOR UPDATE TO authenticated
  USING (teacher_id = auth.uid() OR public.is_admin())
  WITH CHECK (teacher_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "courses_delete_teacher" ON public.courses;
CREATE POLICY "courses_delete_teacher" ON public.courses
  FOR DELETE TO authenticated
  USING (teacher_id = auth.uid() OR public.is_admin());

-- Kurs yaratishda teacher_id ni o'zgartirib bo'lmaydi (o'g'irlik oldini oladi).
CREATE OR REPLACE FUNCTION public.guard_course_ownership()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_admin()
     AND NEW.teacher_id IS DISTINCT FROM OLD.teacher_id THEN
    RAISE EXCEPTION 'Kurs muallifini o''zgartirish taqiqlangan' USING ERRCODE = '42501';
  END IF;
  IF auth.uid() IS NOT NULL THEN
    NEW.updated_at := now();
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS courses_guard_owner ON public.courses;
CREATE TRIGGER courses_guard_owner BEFORE UPDATE ON public.courses
  FOR EACH ROW EXECUTE FUNCTION public.guard_course_ownership();

-- ---------------------------------------------------------- 4. Videos bucket
-- Eski ( noto'g'ri id li ) bucket qatorini o'chirib, siyosatlar kutadigan
-- id='videos' qatorini qo'yamiz. Bucket yopiq: kirish signed URL orqali.
-- Hosted Supabase storage jadvallaridan to'g'ridan-to'g'ri DELETE'ni
-- taqiqlaydi (storage.protect_delete) — yangi loyihada bunday qator bo'lmaydi,
-- shuning uchun rad etilsa jim o'tkazamiz; lokal stackda esa tozalanadi.
DO $$
BEGIN
  DELETE FROM storage.buckets WHERE name = 'videos' AND id <> 'videos';
EXCEPTION WHEN insufficient_privilege THEN NULL;
END $$;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'videos',
  'videos',
  false,                                  -- ochiq emas: pullik kontent signed URL bilan
  524288000,
  ARRAY['video/mp4','video/webm','video/ogg','video/quicktime']
)
ON CONFLICT (id) DO UPDATE
  SET name = EXCLUDED.name,
      public = false,
      file_size_limit = EXCLUDED.file_size_limit,
      allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Siyosatlar: yuklash faqat ustoz/admin, o'qish — kirish huquqi borlar.
DROP POLICY IF EXISTS "videos_select_public" ON storage.objects;
DROP POLICY IF EXISTS "videos_insert_authenticated" ON storage.objects;
DROP POLICY IF EXISTS "videos_update_owner" ON storage.objects;
DROP POLICY IF EXISTS "videos_delete_owner" ON storage.objects;

CREATE POLICY "videos_select_authorized" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'videos'
    AND (
      public.is_admin()
      -- videos/<teacherId>/... — faylni yuklovchi ustoz o'ziki ko'radi
      OR (storage.foldername(name))[1] = auth.uid()::text
    )
  );

CREATE POLICY "videos_insert_teacher" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'videos'
    AND (public.is_admin() OR (storage.foldername(name))[1] = auth.uid()::text)
  );

CREATE POLICY "videos_update_owner" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'videos' AND (storage.foldername(name))[1] = auth.uid()::text)
  WITH CHECK (bucket_id = 'videos' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "videos_delete_owner" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'videos'
    AND (public.is_admin() OR (storage.foldername(name))[1] = auth.uid()::text)
  );

-- ------------------------------------------------- 5. Saqlangan kurslar ro'yxati
CREATE TABLE IF NOT EXISTS public.saved_courses (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  course_id  uuid NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, course_id)
);

CREATE INDEX IF NOT EXISTS saved_courses_user_idx ON public.saved_courses (user_id, created_at DESC);

ALTER TABLE public.saved_courses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "saved_courses_own" ON public.saved_courses
  FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "saved_courses_insert_own" ON public.saved_courses
  FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "saved_courses_delete_own" ON public.saved_courses
  FOR DELETE TO authenticated USING (user_id = auth.uid());

-- ------------------------------------------------------------ avatar bucket
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('avatars', 'avatars', true, 2097152, ARRAY['image/png','image/jpeg','image/webp'])
ON CONFLICT (id) DO UPDATE
  SET file_size_limit = EXCLUDED.file_size_limit,
      allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "avatars_public_read" ON storage.objects;
DROP POLICY IF EXISTS "avatars_insert_own" ON storage.objects;
DROP POLICY IF EXISTS "avatars_update_own" ON storage.objects;
DROP POLICY IF EXISTS "avatars_delete_own" ON storage.objects;

CREATE POLICY "avatars_public_read" ON storage.objects
  FOR SELECT USING (bucket_id = 'avatars');
CREATE POLICY "avatars_insert_own" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "avatars_update_own" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "avatars_delete_own" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);
