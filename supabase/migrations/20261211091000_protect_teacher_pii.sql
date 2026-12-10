-- 20261211091000_protect_teacher_pii.sql
-- ---------------------------------------------------------------------------
-- Xavfsizlik auditidan (TASK 02, Faza 3): `teacher_profiles_select_public`
-- siyosati `FOR SELECT TO anon USING (true)` edi — ya'ni anon key bilan
-- istalgan kishi ustozlarning `hourly_rate`, `university`, `position`,
-- `is_verified` va boshqa barcha ustunlarini o'qiy olardi (jonli tekshirildi).
--
-- Yechim — ikki qadam, ikkalasi ham additiv:
--   1. Ommaviy mentor katalogi uchun faqat tasdiqlangan maydonlarni qaytaradigan
--      `mentor_directory` view'i yaratiladi. `hourly_rate` faqat tizimga
--      kirgan foydalanuvchida to'la qiymatda chiqadi, anon'da `null`
--      (karta bunisni allaqachon «narx ko'rsatilmagan» deb ko'rsatadi).
--   2. Asosiy jadvalning ochiq SELECT siyosati olib tashlanadi: jadvalni
--      endi faqat egasi (`user_id = auth.uid()`) va admin o'qiydi.
--
-- Nega view? RLS ustun darajasida filtrlay olmaydi. Shuning uchun «kim nima
-- ko'radi» degan savol view'da,
-- «kim jadvalga kira oladi» degan savol siyosatda yechiladi.
--
-- View ostidagi jadval RLS'ini aylanib o'tadi (egalik huquqi — Supabasedagi
-- xuddi shu xulq, qarang: 20261210170000), shuning uchun view TANASIDA
-- ro'yxatdan tashqaridagi ustunlar umuman selektda yo'q va `security_barrier`
-- bilan filtrlar ostiga itarilmaydi.
-- ---------------------------------------------------------------------------

-- ==================================== 1. ommaviy mentor katalogi (view)
CREATE OR REPLACE VIEW public.mentor_directory
WITH (security_barrier)
AS
SELECT
  t.user_id,
  t.headline,
  t.specialty,
  t.bio,
  t.experience_years,
  t.languages,
  t.university,
  t.position,
  t.available,
  t.is_verified,
  t.rating,
  t.review_count,
  t.created_at,
  t.updated_at,
  -- Tarif — tijorat sharti: anon uni ko'rmaydi. Rol JWT claim'dan olinadi,
  -- klient yuborgan `role` maydonidan emas.
  CASE
    WHEN coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role', 'anon')
         NOT IN ('anon', '')
    THEN t.hourly_rate
  END::integer AS hourly_rate
FROM public.teacher_profiles t
JOIN public.profiles p ON p.id = t.user_id
WHERE p.role IN ('teacher', 'mentor')
  AND p.is_active;

REVOKE ALL ON public.mentor_directory FROM PUBLIC;
GRANT SELECT ON public.mentor_directory TO anon, authenticated;

-- ================================ 2. asosiy jadval: ochiq o'qishni yopish
DROP POLICY IF EXISTS "teacher_profiles_select_public" ON public.teacher_profiles;

-- `teacher_profiles_write_own_or_admin` (FOR ALL) allaqachon egasi va adminga
-- ruxsat beradi — bu siyosat faqat o'qishni alohida, aniq yozib qo'yadi.
CREATE POLICY "teacher_profiles_select_own_or_admin" ON public.teacher_profiles
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_admin());

-- Ommaviy view orqali kirish — siyosat emas, view filtri ishlaydi.
-- (Anon uchun jadvalga SELECT qolmaydi; anon `mentor_directory`ni so'raydi.)
