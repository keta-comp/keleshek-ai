-- ============================================================================
-- Keleshek AI — Faza 2.8: `lessons` siyosatidagi self-read tuzog'i
-- ============================================================================
--
-- `20261210235000` siyosatni `USING (can_view_lesson(id, auth.uid()))` qilib
-- qo'ydi. Funksiya esa `lessons` jadvalining o'zini qayta o'qiydi. Postgres
-- INSERT ... RETURNING'da yangi qatorni aynan shu SELECT siyosati bilan
-- tekshiradi, ammo funksiyaning snapshot'i hozirgi komandaning yangi qatorini
-- KO'RMAYDI — natijada har qanday `insert().select()` 42501 bilan qaytadi va
-- yozuv umuman saqlanmaydi (ustoz dars qo'sha olmaydi, `.single()` ishlamaydi).
--
-- Davolash: siyosat faqat nomzod qatorning o'z ustunlariga tansin
-- (`module_id`, `is_preview`), jadvalni qayta o'qimasin. Muloqot API'si
-- (`video-playback` RPC'si) `can_view_lesson`ni saqlab qoladi — u endi shu
-- yordamchi funksiya ustiga quriladi.

CREATE OR REPLACE FUNCTION public.can_view_module(
  p_module_id uuid,
  p_is_preview boolean,
  p_user_id uuid
)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT coalesce(p_is_preview, false) OR EXISTS (
    SELECT 1
      FROM public.course_modules cm
      JOIN public.courses c ON c.id = cm.course_id
     WHERE cm.id = p_module_id
       AND (
         (p_user_id IS NOT NULL AND c.teacher_id = p_user_id)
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

CREATE OR REPLACE FUNCTION public.can_view_lesson(p_lesson_id uuid, p_user_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT public.can_view_module(
    (SELECT l.module_id FROM public.lessons l WHERE l.id = p_lesson_id),
    (SELECT l.is_preview FROM public.lessons l WHERE l.id = p_lesson_id),
    p_user_id
  );
$$;

REVOKE ALL ON FUNCTION public.can_view_module(uuid, boolean, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.can_view_module(uuid, boolean, uuid) TO anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.can_view_lesson(uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.can_view_lesson(uuid, uuid) TO anon, authenticated, service_role;

DROP POLICY IF EXISTS "lessons_select" ON public.lessons;
CREATE POLICY "lessons_select" ON public.lessons
  FOR SELECT USING (public.can_view_module(module_id, is_preview, auth.uid()));
