-- enable-course-certificates.sql (prod delta, add-only)
-- Boshlang'ich 6 kursga sertifikat yoqiladi: `has_certificate=false` edi,
-- shuning uchun `issue_certificate_for()` hech qachon ishlamasdi.
--
-- Keyin: allaqachon 100% tugatgan yozuvlar uchun sertifikat bir marta
-- chiqariladi (funksiya idempotent — mavjud raqamni qayta chiqarmaydi).

UPDATE public.courses
   SET has_certificate = true
 WHERE id IN (
   'ff722628-37ea-4e38-a166-9d37644aeddf', -- Kasbni tanlash asoslari
   'e24fa831-09b5-4705-a2d4-69eaf425085f', -- Dasturlash: birinchi qadamlar
   'bacc731f-90d9-4057-87b3-0960d67577d9', -- Testga tayyorgarlik
   '265c400c-dd3a-4250-bc05-9edcc068cdc7', -- Sun'iy intellekt bilan o'qish
   'f0d1ea7a-cd09-42f2-abfa-60e62be90f0d', -- Ingliz tili
   '66231443-1218-4d87-b1d1-aee0b76b75f9'  -- Matematika
 );

SELECT public.issue_certificate_for(e.user_id, e.course_id)
  FROM public.course_enrollments e
  JOIN public.courses c ON c.id = e.course_id
 WHERE c.has_certificate
   AND e.completed
   AND NOT EXISTS (
     SELECT 1 FROM public.certificates x
      WHERE x.user_id = e.user_id AND x.course_id = e.course_id
   );

-- Tekshiruv
SELECT title, has_certificate FROM public.courses
 WHERE id IN (
   'ff722628-37ea-4e38-a166-9d37644aeddf','e24fa831-09b5-4705-a2d4-69eaf425085f','bacc731f-90d9-4057-87b3-0960d67577d9',
   '265c400c-dd3a-4250-bc05-9edcc068cdc7','f0d1ea7a-cd09-42f2-abfa-60e62be90f0d','66231443-1218-4d87-b1d1-aee0b76b75f9'
 );
