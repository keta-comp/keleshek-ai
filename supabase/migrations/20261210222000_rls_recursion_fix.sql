-- 20261210222000_rls_recursion_fix.sql
-- Moderatsiya va dars eshiklarini yozib o‘qish tsiklini uzadi.
--
-- 20261210220000/20261210221000 qo‘shgandan keyin har qanday
-- `authenticated` so‘rovi 400 qaytara boshladi:
--   «infinite recursion detected in policy for relation "course_enrollments"».
-- Sabab: `courses` siyosati yozilganlarni tekshirish uchun
-- `course_enrollments`ga qaraydi, `enrollments_select_own` siyosati esa
-- ustozni aniqlash uchun `courses`ga qaytadi. Ikkala to‘planuvchi siyosat
-- bir-birining natijasiga bog‘liq bo‘lib qoldi.
--
-- Yechim: tekshiruvni SECURITY DEFINER yordamchi funksiyaga chiqaramiz —
-- u postgres egaligi bilan ishlaydi va RLSni aylanib o‘tadi. Funksiya
-- faqat bitta boolean qaytaradi va `auth.uid()`ning o‘z yozuvlarigina
-- qaraydi, shuning uchun chetdan maʼlumot sizib chiqmaydi.
--
-- Shu sababli `is_enrolled()` orqali qayta yozilgan siyosatlar
-- 20261210220000_moderation_gate.sql va
-- 20261210221000_lesson_content_gate.sql dagilarni bekor qiladi.

CREATE OR REPLACE FUNCTION public.is_enrolled(p_course_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM course_enrollments e
     WHERE e.course_id = p_course_id
       AND e.user_id = auth.uid()
       AND e.payment_status = 'completed'
  );
$$;

REVOKE ALL ON FUNCTION public.is_enrolled(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_enrolled(uuid) TO anon, authenticated, service_role;

-- ------------------------------------------------------------ courses
DROP POLICY IF EXISTS "courses_select_public" ON public.courses;

CREATE POLICY "courses_select_public" ON public.courses
  FOR SELECT USING (
    teacher_id = auth.uid()
    OR public.is_admin()
    OR (status = 'published' AND moderation_status = 'approved')
    OR (status = 'published' AND public.is_enrolled(id))
  );

-- ------------------------------------------------------ course_modules
DROP POLICY IF EXISTS "modules_select" ON public.course_modules;

CREATE POLICY "modules_select" ON public.course_modules
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.courses c
       WHERE c.id = course_modules.course_id
         AND (
              c.teacher_id = auth.uid()
           OR public.is_admin()
           OR (c.status = 'published' AND c.moderation_status = 'approved')
           OR (c.status = 'published' AND public.is_enrolled(c.id))
         )
    )
  );

-- ------------------------------------------------------------ lessons
DROP POLICY IF EXISTS "lessons_select" ON public.lessons;

CREATE POLICY "lessons_select" ON public.lessons
  FOR SELECT USING (
    is_preview = true
    OR public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.course_modules cm
      JOIN public.courses c ON c.id = cm.course_id
       WHERE cm.id = lessons.module_id
         AND (
              c.teacher_id = auth.uid()
           OR (c.status = 'published' AND public.is_enrolled(c.id))
         )
    )
  );
