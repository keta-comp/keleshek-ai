-- 20261210221000_lesson_content_gate.sql
-- Dars mazmuni faqat yozilgan (to‘langan) o‘quvchiga.
--
-- Muammo: avvalgi `lessons_select` siyosati kursning o‘zi
-- status='published' bo‘lsa yetarli deb hisoblardi. Anon kalit bilan
-- `GET /lessons?...` so‘rovi to‘liq `text_content`ni qaytardi — ya’ni
-- pullik kursning barcha darslari to‘lovsiz, ro‘yxatdan o‘tmasdan
-- o‘qib bo‘linardi. `is_preview = true` darslar ochiq qolishi kerak,
-- xuddi «Kurs dasturi» sarlavhalariga kirishga ruxsat berilgani kabi.
--
-- Qoida: dars matnini ko‘radi —
--   * ochiq dars (is_preview = true) — hamma;
--   * kurs muallifi va admin — hamma;
--   * yozilgan o‘quvchi — faqat payment_status = 'completed';
--   * boshqalar — faqat sarlavha/izoh emas, umuman yo‘q.

DROP POLICY IF EXISTS "lessons_select"      ON public.lessons;
DROP POLICY IF EXISTS "lessons_select_anon" ON public.lessons;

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
           OR (c.status = 'published' AND EXISTS (
                 SELECT 1 FROM public.course_enrollments e
                  WHERE e.course_id = c.id
                    AND e.user_id = auth.uid()
                    AND e.payment_status = 'completed'
               ))
         )
    )
  );
