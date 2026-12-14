-- ============================================================================
-- Xavfsizlik qattiqlashtirishi (2026-12-14 audit)
--
-- Ikki mustaqil nuqson, ikkalasi ham `pg_proc`/`pg_policies`dan tekshirildi:
--
-- 1) SECURITY DEFINER funksiyalarida `SET search_path` yo'q. Bunday funksiya
--    qo'ng'iroq qiluvchining search_path'ini saqlab qoladi, ya'ni foydalanuvchi
--    o'z sxemasida `auth` yoki `pg_temp`dagi bir xil nomli obyekt yaratib,
--    imtiyozli funksiyaning ichidagi nomlarni o'g'irlashi mumkin.
--    `public, pg_temp` — funksiya ishlaydigan haqiqiy muhit.
--
-- 2) To'rtta SELECT siyosati `TO PUBLIC` bilan yaratilgan. Natija hozircha
--    bir xil (PostgREST so'rovni `anon`/`authenticated` sifatida o'tkazadi),
--    lekin `PUBLIC` kelajakda qo'shiladigan har qanday rolga ham avtomatik
--    ruxsat beradi. Ro'yxat aniq bo'lsa, yangi rol o'z-o'zidan kirib
--    bola qolmaydi.
--
-- Siyosatlar oldingi USING shartini OWN KEYINI saqlaydi — faqat rol qatori
-- qo'shiladi, kirish kengaytirilmaydi va toraymaydi ham.
-- ============================================================================

-- 1) search_path: bazada `prosecdef = true` bo'lgan 4 funksiyaning hammasi.
ALTER FUNCTION public.update_enrollment_count()
  SET search_path = public, pg_temp;

ALTER FUNCTION public.refresh_course_lesson_count(p_course_id uuid)
  SET search_path = public, pg_temp;

ALTER FUNCTION public.lessons_lesson_count_trigger()
  SET search_path = public, pg_temp;

ALTER FUNCTION public.course_modules_lesson_count_trigger()
  SET search_path = public, pg_temp;

-- 2) Siyosatlar: `TO PUBLIC` o'rniga aniq ikkita veb-rol.
DROP POLICY IF EXISTS "courses_select_public" ON public.courses;
CREATE POLICY "courses_select_public" ON public.courses
  FOR SELECT
  TO anon, authenticated
  USING (
    teacher_id = auth.uid()
    OR is_admin()
    OR (status = 'published' AND moderation_status = 'approved')
    OR (status = 'published' AND is_enrolled(id))
  );

DROP POLICY IF EXISTS "modules_select" ON public.course_modules;
CREATE POLICY "modules_select" ON public.course_modules
  FOR SELECT
  TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM courses c
      WHERE c.id = course_modules.course_id
        AND (
          c.teacher_id = auth.uid()
          OR is_admin()
          OR (c.status = 'published' AND c.moderation_status = 'approved')
          OR (c.status = 'published' AND is_enrolled(c.id))
        )
    )
  );

DROP POLICY IF EXISTS "lessons_select" ON public.lessons;
CREATE POLICY "lessons_select" ON public.lessons
  FOR SELECT
  TO anon, authenticated
  USING (can_view_module(module_id, is_preview, auth.uid()));

DROP POLICY IF EXISTS "avatars_public_read" ON storage.objects;
CREATE POLICY "avatars_public_read" ON storage.objects
  FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'avatars');
