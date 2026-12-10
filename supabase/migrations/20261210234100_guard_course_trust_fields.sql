-- 20261210234100_guard_course_trust_fields.sql
-- Kurs reytingi — sharhlardan chiqadigan xulosa, ustozning own ustuni emas.
--
-- `courses_update_teacher` siyosati ustozga o‘z kursini to‘liq yozishga
-- ruxsat beradi (RLS ustunlarni farqlamaydi), ya'ni bitta sharh yozilmagan
-- kursga ham `PATCH {"rating": 5, "review_count": 400}` yetarli edi.
-- `rating`/`review_count` ni hisoblash uchun yagona manba —
-- `admin_remove_review` (20261210200000) sharhlar jadvalidan qayta hisoblaydi.
--
-- Trigger administratorga (va `auth.uid()` bo‘lmagan service_role/backend
-- yozuvlariga) yo‘l ochadi, oddiy ustozga esa faqat o‘zgartirmaslik qoladi.
-- ERRCODE 42501 → REST 403, xabar aniq.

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
    RETURN NEW;
  END IF;

  IF NEW.rating IS DISTINCT FROM OLD.rating
     OR NEW.review_count IS DISTINCT FROM OLD.review_count THEN
    RAISE EXCEPTION '"rating" va "review_count" faqat sharhlar asosida hisoblanadi'
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS courses_guard_trust_fields ON public.courses;
CREATE TRIGGER courses_guard_trust_fields
  BEFORE INSERT OR UPDATE ON public.courses
  FOR EACH ROW EXECUTE FUNCTION public.guard_course_trust_fields();
