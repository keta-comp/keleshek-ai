-- ============================================================================
-- Keleshek AI — Faza 8: «Yozuvidan chiqish» serverda ham ishlashi uchun
-- ============================================================================
--
-- `course_enrollments` jadvalida SELECT/INSERT/UPDATE siyosatlari bor edi,
-- DELETE siyosati yo'q edi. RLS DELETE'ni shunchaki 0 qator bilan javob berib
-- bloklaydi — supabase-js xato qaytarmaydi. Natijada o'quvchi «Yozuvidan
-- chiqish» tugmasini bossa yozuv faqat brauzerdan o'chadi, sahifani yangilashda
-- joyiga qaytadi (va kurs yozuvlari soni ham kamaymaydi).

-- O'quvchi faqat O'Z yozuvini o'chiradi. Pullik kursda to'lov yozuvi
-- (`payments`) alohida jadvalda qoladi, shuning uchun bu amal moliyaviy
-- yozuvlarni yo'q qilmaydi. Sertifikat ham saqlanadi: u avval bajarilgan
-- ishning natijasi.
DROP POLICY IF EXISTS "enrollments_delete_own" ON public.course_enrollments;
CREATE POLICY "enrollments_delete_own" ON public.course_enrollments
  FOR DELETE TO authenticated
  USING (user_id = auth.uid() OR public.is_admin());
