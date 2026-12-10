-- ============================================================================
-- Keleshek AI — Faza 8: video yuklash huquqi serverda, metadata ixtiyori emas
-- ============================================================================
--
-- Muammo 1: `supabase/functions/video-upload` xavfsizlik roli bilan ishlaydi
-- va `video_uploads` qatorini faqat `uploadId` bo‘yicha oladi. JWT egasi kim
-- ekanligi tekshirilmaydi — istalgan ro‘yxatdan o‘tgan foydalanuvchi
-- birovning upload_id'sini bilib, unus chunklarini yozib, birovning kursiga
-- video qo‘sha oladi. Shu sababli darsni boshqarish huquqi SQL’ga yoziladi:
-- Edge Function RLS’ni aylanib o‘tadi, lekin yordamchi funksiyani chaqirib
-- o‘sha bir xil qoidani qo‘llaydi.
--
-- Muammo 2: `video_files` SELECT siyosati «kurs eʼlon qilingan bo‘lsa —
-- hamma authenticated foydalanuvchi» deydi. Shunda sotib olmagan o‘quvchi
-- fayl yo‘li, hajmi va uzatilmagan `processing_error` matnlarini o‘qiy oladi.
-- Bucket yopiq va signed URL `can_view_lesson` orqali beriladi, ammo
-- metadata ham dars huquqi bilan bir xil chegarada bo‘lishi kerak.

-- Darsni boshqarish — `lessons_*_teacher` siyosatlaridagi BIR xil qoida.
CREATE OR REPLACE FUNCTION public.can_manage_lesson(p_lesson_id uuid, p_user_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT p_user_id IS NOT NULL AND (
    public.has_role(p_user_id, 'admin')
    OR public.has_role(p_user_id, 'super_admin')
    OR EXISTS (
      SELECT 1
        FROM public.lessons l
        JOIN public.course_modules cm ON cm.id = l.module_id
        JOIN public.courses c ON c.id = cm.course_id
       WHERE l.id = p_lesson_id
         AND c.teacher_id = p_user_id
    )
  );
$$;

REVOKE ALL ON FUNCTION public.can_manage_lesson(uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.can_manage_lesson(uuid, uuid) TO anon, authenticated, service_role;

-- Upload qatori ham faqat egasi yoki admin uchun: funksiya `user_id`ni
-- solishtirishi uchun qatorni o‘qiy oladi (service_role RLS’dan tashqarida,
-- lekin funksiya ichida biz aynan shu huquqni qayta hisoblaymiz).
DROP POLICY IF EXISTS "videofiles_select" ON public.video_files;
CREATE POLICY "videofiles_select" ON public.video_files
  FOR SELECT TO authenticated USING (
    public.can_view_lesson(video_files.lesson_id, auth.uid())
  );
