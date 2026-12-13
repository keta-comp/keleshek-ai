-- 20261214140000_platform_course_publisher.sql
-- Platforma nashr qilgan kurslar: kartada shaxs ismi emas, nashriyot nomi
-- ko'rinadi. `is_platform` — nashriyot belgisi; uni faqat administrator
-- yoqadi yoki o'chiradi, ustoz o'z kursiga «platforma kursi» deb yza olmaydi.
-- Kurs boshida hech qanday sun'iy reyting/obunchi soni paydo bo'lmaydi.

ALTER TABLE public.courses
  ADD COLUMN IF NOT EXISTS is_platform boolean NOT NULL DEFAULT false;

COMMENT ON COLUMN public.courses.is_platform IS
  'true — kursni platforma nashr qilgan; muallif satrida shaxs ismi ko''rsatilmaydi.';

-- ------------------------------------------------ nashriyot belgisini qo'riqlash
-- `courses_update_teacher` siyosati ustozga o'z kursini to'liq yozishga
-- ruxsat beradi (RLS ustunlarni farqlamaydi), shuning uchun `is_platform`
-- trigger orqali qo'riqlanadi.
CREATE OR REPLACE FUNCTION public.guard_course_trust_fields()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF auth.uid() IS NULL OR public.is_admin() THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF COALESCE(NEW.rating, 0) <> 0 OR COALESCE(NEW.review_count, 0) <> 0 THEN
      RAISE EXCEPTION '"rating" va "review_count" faqat sharhlar asosida hisoblanadi'
        USING ERRCODE = '42501';
    END IF;
    IF NEW.is_platform THEN
      RAISE EXCEPTION '"is_platform" belgisini faqat administrator qo''yadi'
        USING ERRCODE = '42501';
    END IF;
    RETURN NEW;
  END IF;

  IF NEW.rating IS DISTINCT FROM OLD.rating
     OR NEW.review_count IS DISTINCT FROM OLD.review_count THEN
    RAISE EXCEPTION '"rating" va "review_count" faqat sharhlar asosida hisoblanadi'
      USING ERRCODE = '42501';
  END IF;

  IF NEW.is_platform IS DISTINCT FROM OLD.is_platform THEN
    RAISE EXCEPTION '"is_platform" belgisini faqat administrator o''zgartiradi'
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

-- ------------------------------------------------ sertifikat tasdig'ida nashr
-- `certificate_verify` muallif ismini profildan oladi. Platforma kurslari
-- uchun sertifikatda ham shaxs ismi emas, nashriyot nomi chiqadi.
CREATE OR REPLACE FUNCTION public.certificate_verify(p_certificate_number text)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT CASE
    WHEN c.id IS NULL THEN jsonb_build_object('valid', false)
    ELSE jsonb_build_object(
      'valid', true,
      'certificate_number', c.certificate_number,
      'holder_name', p.full_name,
      'course_title', co.title,
      'teacher_name', CASE WHEN co.is_platform THEN 'KELESHEK AI' ELSE te.full_name END,
      'issued_at', c.issued_at
    )
  END
  FROM (SELECT 1) seed
  LEFT JOIN public.certificates c ON c.certificate_number = p_certificate_number
  LEFT JOIN public.profiles p ON p.id = c.user_id
  LEFT JOIN public.courses co ON co.id = c.course_id
  LEFT JOIN public.profiles te ON te.id = co.teacher_id;
$$;

-- ------------------------------------------------ starter kurslar — platforma
-- scripts/seed-starter-courses.sql va scripts/add-video-lessons.sql yozuvlari.
UPDATE public.courses
   SET is_platform = true
 WHERE id IN (
  'ff722628-37ea-4e38-a166-9d37644aeddf','e24fa831-09b5-4705-a2d4-69eaf425085f',
  'bacc731f-90d9-4057-87b3-0960d67577d9','265c400c-dd3a-4250-bc05-9edcc068cdc7',
  'f0d1ea7a-cd09-42f2-abfa-60e62be90f0d','66231443-1218-4d87-b1d1-aee0b76b75f9'
 );
