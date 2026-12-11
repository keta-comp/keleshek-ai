-- Live DB fix: «Muallif: ko'rsatilmagan» xatosi.
--
-- public_profiles view'i faqat role IN ('teacher','mentor') AND is_active
-- profillarni ko'rsatardi. Starter kurslarning muallifi platforma egasi
-- (teacher/mentor roli yo'q), shuning uchun kurs sahifasida muallif ismi
-- chiqmay qoldi (courseCatalog teacherNames() bo'sh qaytardi).
--
-- Yechim: published kurs mualliflarini ham view'ga kiritish. Mentorlar
-- ro'yxati xavfsiz — frontend `.in('role', ['teacher','mentor'])` bilan
-- filtrlaydi (src/lib/teacherDirectory.ts), shuning uchun mualliflar
-- mentorlar sahifasida ko'rinmaydi. security_barrier=true saqlanadi.
CREATE OR REPLACE VIEW public_profiles AS
SELECT p.id,
    p.full_name,
    p.avatar_url,
    p.role,
    t.headline,
    t.specialty,
    t.bio,
    t.experience_years,
    t.rating,
    t.review_count
   FROM profiles p
     LEFT JOIN teacher_profiles t ON t.user_id = p.id
  WHERE (p.role = ANY (ARRAY['teacher'::text, 'mentor'::text])) AND p.is_active
     OR EXISTS (
       SELECT 1 FROM courses c
       WHERE c.teacher_id = p.id AND c.status = 'published'
     );

SELECT id, full_name, role FROM public_profiles WHERE id = '160a6012-e5a4-4854-afac-d22f1969de3b';
