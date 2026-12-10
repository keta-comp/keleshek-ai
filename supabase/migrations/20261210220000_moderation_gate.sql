-- 20261210220000_moderation_gate.sql
-- Mazmun moderatsiyasi haqiqatan ham katalog eshigiga aylanadi.
--
-- Muammo: admin panel «Tasdiqlanmagan kurs katalogda koʻrinmaydi» deb
-- yozilgan, ammo RLS faqat status = 'published' ni qarardi. Oqibatda
-- moderatsiyaga tushmagan kurs ham hamma (anon ham) koʻrardi — yaʼni
-- «navbatda» tugmasi faqat koʻrsatish uchun ishlayardi.
--
-- Qoida:
--   * oʻquvchi/tashrifchi: status='published' AND moderation_status='approved';
--   * muallif oʻz kursini, admin hammasini koʻradi (qoralama holatida ham);
--   * yozilgan oʻquvchi tasdiq keyinroq bekor qilinsa ham darslariga
--     kirishni yoʻqotmaydi (course_enrollments boʻyicha ruxsat).
--
-- Eski «_anon» siyosatlari tashlab yuboriladi: ular permissiv boʻlgani
-- uchun yangi qoidani aylanib oʻtib ketardi.

-- ------------------------------------------------------------ courses
DROP POLICY IF EXISTS "courses_select_public" ON public.courses;
DROP POLICY IF EXISTS "courses_select_all"    ON public.courses;
DROP POLICY IF EXISTS "courses_select_anon"   ON public.courses;

CREATE POLICY "courses_select_public" ON public.courses
  FOR SELECT USING (
    teacher_id = auth.uid()
    OR public.is_admin()
    OR (status = 'published' AND moderation_status = 'approved')
    OR (status = 'published' AND EXISTS (
          SELECT 1 FROM public.course_enrollments e
           WHERE e.course_id = courses.id
             AND e.user_id = auth.uid()
             AND e.payment_status = 'completed'
        ))
  );

-- ------------------------------------------------------ course_modules
DROP POLICY IF EXISTS "modules_select"     ON public.course_modules;
DROP POLICY IF EXISTS "modules_select_anon" ON public.course_modules;

CREATE POLICY "modules_select" ON public.course_modules
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.courses c
       WHERE c.id = course_modules.course_id
         AND (
              c.teacher_id = auth.uid()
           OR public.is_admin()
           OR (c.status = 'published' AND c.moderation_status = 'approved')
           OR (c.status = 'published' AND EXISTS (
                 SELECT 1 FROM public.course_enrollments e
                  WHERE e.course_id = c.id
                    AND e.user_id = auth.uid()
                    AND e.payment_status = 'completed'
               ))
         )
    )
  );

-- ------------------------------------------------------------ lessons
DROP POLICY IF EXISTS "lessons_select"     ON public.lessons;
DROP POLICY IF EXISTS "lessons_select_anon" ON public.lessons;

CREATE POLICY "lessons_select" ON public.lessons
  FOR SELECT USING (
    is_preview = true
    OR EXISTS (
      SELECT 1 FROM public.course_modules cm
      JOIN public.courses c ON c.id = cm.course_id
       WHERE cm.id = lessons.module_id
         AND (
              c.teacher_id = auth.uid()
           OR public.is_admin()
           OR (c.status = 'published' AND c.moderation_status = 'approved')
           OR (c.status = 'published' AND EXISTS (
                 SELECT 1 FROM public.course_enrollments e
                  WHERE e.course_id = c.id
                    AND e.user_id = auth.uid()
                    AND e.payment_status = 'completed'
               ))
         )
    )
  );
