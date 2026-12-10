-- 20261211092000_public_profiles_hide_admins.sql
-- ---------------------------------------------------------------------------
-- Xavfsizlik auditidan (TASK 02, Faza 4): `public_profiles` view'i
-- `role IN ('teacher','mentor','admin','super_admin')` sharti bilan
-- yaratilgan (20261210200000:100). View egasi nomidan ishlagani uchun ostidagi
-- `profiles` jadvalining RLS'i qo'llanilmaydi — demak administratorlarning
-- ismi, avatari va `role` qiymati anon kalit bilan ham o'qiladigan edi.
-- Bu — platforma xodimlarini nishonga oladigan ma'lumot (fishing / ijtimoiy
-- muhandislik) va ichki strukturani ochib berish.
--
-- Qilingan o'zgarishlar:
--   1. Admin va super_admin qatorlari ommaviy view'dan chiqarib tashlandi.
--      Ommaviy mentor katalogi (`/mentorlar`, kurs mualliflari) — teacher va
--      mentor rollari — o'zgarmaydi.
--   2. `security_barrier` qo'shildi: so'rov filtrlari view ostiga itarilmaydi,
--      shuning uchun `?role=eq.admin` kabi urinishlar predikat orqali
--      ma'lumot sizdir olmaydi.
--   3. Faqat faol hisoblar (`p.is_active`) — bloklangan profil nomi ham
--      ommaviy ro'yxatdan chiqadi (bu admin panelida hujjatlashtirilgan
--      kutish edi, qarang: UsersSection.tsx).
--
-- Nega `check_view_security_invoker` EMAS? Bu option (PostgreSQL 15+) ostidagi
-- jadval RLS'ini chaqiruvchi nomidan qo'llaydi. `profiles` jadvalida
-- `profiles_select_public` siyosati 20261210170000 migratsiyasida o'chirilgan,
-- shuning uchun invoker rejimida anon uchun view BUTUNLAY bo'sh qolardi va
-- ommaviy mentor katalogi ishlamay qolardi. Hujjatlangan savdo: ochiq
-- ko'rinish view tanasidagi ustun ro'yxati + filtr bilan chegaralanadi,
-- RLS esa `mentor_directory` va asosiy jadvallar tomonida qoladi.
-- ---------------------------------------------------------------------------

CREATE OR REPLACE VIEW public.public_profiles
WITH (security_barrier)
AS
SELECT
  p.id,
  p.full_name,
  p.avatar_url,
  p.role,
  t.headline,
  t.specialty,
  t.bio,
  t.experience_years,
  t.rating,
  t.review_count
FROM public.profiles p
LEFT JOIN public.teacher_profiles t ON t.user_id = p.id
-- Administratorlar ommaviy ro'yxatda ko'rinmaydi.
WHERE p.role IN ('teacher', 'mentor')
  AND p.is_active;

REVOKE ALL ON public.public_profiles FROM PUBLIC;
GRANT SELECT ON public.public_profiles TO anon, authenticated;
