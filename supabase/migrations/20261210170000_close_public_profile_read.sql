-- ============================================================================
-- profiles'ni ochiq o'qishni yopish (xavfsizlik)
--
-- 20260707104346_fix_rls_public_visibility.sql migratsiyasi
-- "profiles_select_public" policy'sini `USING (true)` bilan yaratgan:
-- istalgan kimsa (anon ham) barcha foydalanuvchilarning ismi, telefoni,
-- tug'ilgan sanasi, maktabi va shaharini o'qiy olardi. Bu — voyaga yetmagan
-- o'quvchilarning shaxsiy ma'lumoti.
--
-- O'rnini bosuvchi mexanizm allaqachon mavjud: `public_profiles` view'ida
-- faqat ta'lim beruvchi/adminlar ro'yxati va faqat ommaviy maydonlar bor
-- (ism, avatar, lavozim, mutaxassislik, bio, tajriba, reyting). Ilova
-- (courseCatalog.ts, teacherDirectory.ts) shu view'ni so'raydi.
-- ============================================================================

DROP POLICY IF EXISTS "profiles_select_public" ON public.profiles;

-- View'ni qayta tasdiqlaymiz: eski policy o'chgach, kurs/mentor kartalari
-- shu yerdan o'qiladi. View egasi (postgres) nomidan ishlagani uchun
-- ostidagi jadvalning RLS'i bu yerda qo'llanilmaydi — Supabasedagi xuddi
-- shu xulq. Shuning uchun view faqat cheklangan maydonlarni qaytaradi.
CREATE OR REPLACE VIEW public.public_profiles AS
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
  -- O'quvchilarning ismi/fotosi tashqariga chiqmaydi: faqat ta'lim beruvchilar.
  WHERE p.role IN ('teacher', 'mentor', 'admin', 'super_admin');

GRANT SELECT ON public.public_profiles TO anon, authenticated;

-- Bir xil xatolikni kelajakda oldini olish: eski "hammasi ochiq" policy'ni
-- qayta yaratish mumkin emasligini tekshiruvchi qat'iy trigger shu yerda
-- yozilmaydi — buning o'rniga lokal stack selftest'ida anon uchun
-- `profiles` bo'sh qaytishi tekshiriladi.
