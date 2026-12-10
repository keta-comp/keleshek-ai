-- 20261210235000_can_view_lesson.sql
-- «Bu darsning mazmunini kim ko‘ra oladi?» — bitta manba.
--
-- Muammo: qoida ikki joyda alohida yozilgan edi. RLS siyosati
-- (20261210222000) `is_preview / muallif / admin / to‘langan yozuv`
-- deganidir; `video-playback` Edge Function’i esa `course_enrollments`ni
-- kursga emas, faqat foydalanuvchiga qarab `.single()` bilan olardi.
-- Ikki yozilgan kursi bo‘lgan o‘quvchi `.single()` xatosi tufayli
-- 403 olardi, `is_preview` darslari esa hech qayerda ruxsat etilmardi.
-- Ikkala tomon ham shu funksiyaga yuraydi, qoida bir joyda qoladi.
--
-- `p_user_id` argument: Edge Function service_role kaliti bilan ishlaydi,
-- u yerda `auth.uid()` bo‘sh, foydalanuvchi ID’sini esa JWT’dan olamiz.

CREATE OR REPLACE FUNCTION public.can_view_lesson(p_lesson_id uuid, p_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
      FROM public.lessons l
      JOIN public.course_modules cm ON cm.id = l.module_id
      JOIN public.courses c ON c.id = cm.course_id
     WHERE l.id = p_lesson_id
       AND (
             l.is_preview = true
          OR (p_user_id IS NOT NULL AND c.teacher_id = p_user_id)
          OR public.has_role(p_user_id, 'admin')
          OR public.has_role(p_user_id, 'super_admin')
          OR (c.status = 'published' AND EXISTS (
                SELECT 1 FROM public.course_enrollments e
                 WHERE e.course_id = c.id
                   AND e.user_id = p_user_id
                   AND e.payment_status = 'completed'
              ))
       )
  );
$$;

REVOKE ALL ON FUNCTION public.can_view_lesson(uuid, uuid) FROM PUBLIC;
-- Anon ham: siyosat `is_preview` darslarini ochiq deb hisoblaydi,
-- shuning uchun funksiya anon so‘rovida ham chaqiriladi.
GRANT EXECUTE ON FUNCTION public.can_view_lesson(uuid, uuid) TO anon, authenticated, service_role;

-- ------------------------------------------------ lessons siyosati
DROP POLICY IF EXISTS "lessons_select" ON public.lessons;

CREATE POLICY "lessons_select" ON public.lessons
  FOR SELECT USING (public.can_view_lesson(id, auth.uid()));

-- ------------------------------------------- video_playback_sessions
-- `video-playback` heartbeat’i `video_watch_history`ga yozadi, u yerda esa
-- `lesson_id NOT NULL`. Oldin funksiya `session.lesson_id`ni o‘qirdi, lekin
-- ustun hamon yaratilmagandi — sessiya hech qachon darsga bog‘lanmagan.
ALTER TABLE public.video_playback_sessions
  ADD COLUMN IF NOT EXISTS lesson_id uuid REFERENCES public.lessons(id) ON DELETE CASCADE;

COMMENT ON COLUMN public.video_playback_sessions.lesson_id IS
  'Sessiya qaysi dars uchun ochilgani (video_files.lesson_id dan nusxa)';

