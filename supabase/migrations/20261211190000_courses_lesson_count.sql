-- Kursdagi darslarning haqiqiy soni va umumiy davomiyligini courses ustunida saqlash.
-- Sabab: katalogda lessons embed RLS bilan chegaralanadi (yozilmagan foydalanuvchi
-- faqat is_preview=true darslarni ko'radi), shu sababli client tomonida hisoblangan
-- «уроков: N» va «минут: M» ko'rsatkichlari yolg'on kichik chiqadi. Ustunlar trigger
-- bilan yangilanadi.
-- NOTA: bu migratsiya local-stack'ta ham ishlaydi.

ALTER TABLE public.courses ADD COLUMN IF NOT EXISTS lesson_count integer NOT NULL DEFAULT 0;
ALTER TABLE public.courses ADD COLUMN IF NOT EXISTS total_duration_sec integer NOT NULL DEFAULT 0;

UPDATE public.courses c
SET lesson_count = sub.cnt, total_duration_sec = sub.dur
FROM (
  SELECT m.course_id, count(l.id)::int AS cnt, coalesce(sum(l.video_duration), 0)::int AS dur
  FROM public.course_modules m
  LEFT JOIN public.lessons l ON l.module_id = m.id
  GROUP BY m.course_id
) sub
WHERE c.id = sub.course_id;

-- Har bir o'zgarishdan keyin kurs ustunlari qayta hisoblanadi.
CREATE OR REPLACE FUNCTION public.refresh_course_lesson_count(p_course_id uuid)
RETURNS void AS $$
  UPDATE public.courses
  SET lesson_count = (
      SELECT count(l.id)::int
      FROM public.course_modules m
      LEFT JOIN public.lessons l ON l.module_id = m.id
      WHERE m.course_id = p_course_id
    ),
    total_duration_sec = (
      SELECT coalesce(sum(l.video_duration), 0)::int
      FROM public.course_modules m
      LEFT JOIN public.lessons l ON l.module_id = m.id
      WHERE m.course_id = p_course_id
    )
  WHERE id = p_course_id;
$$ LANGUAGE sql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.lessons_lesson_count_trigger()
RETURNS trigger AS $$
DECLARE
  v_course uuid;
  v_old_course uuid;
BEGIN
  IF TG_OP = 'DELETE' THEN
    SELECT m.course_id INTO v_course FROM public.course_modules m WHERE m.id = OLD.module_id;
    PERFORM public.refresh_course_lesson_count(v_course);
    RETURN NULL;
  END IF;

  SELECT m.course_id INTO v_course FROM public.course_modules m WHERE m.id = NEW.module_id;
  IF TG_OP = 'UPDATE' AND OLD.module_id IS DISTINCT FROM NEW.module_id THEN
    SELECT m.course_id INTO v_old_course FROM public.course_modules m WHERE m.id = OLD.module_id;
    PERFORM public.refresh_course_lesson_count(v_old_course);
  END IF;
  PERFORM public.refresh_course_lesson_count(v_course);
  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS lessons_lesson_count_aft ON public.lessons;
CREATE TRIGGER lessons_lesson_count_aft
AFTER INSERT OR UPDATE OR DELETE ON public.lessons
FOR EACH ROW EXECUTE FUNCTION public.lessons_lesson_count_trigger();

-- Modul o'chirilganda uning darslari cascade bilan yo'qoladi: ustundan count
-- o'chmay qolmasligi uchun modulga ham trigger kerak.
CREATE OR REPLACE FUNCTION public.course_modules_lesson_count_trigger()
RETURNS trigger AS $$
DECLARE
  v_course uuid;
  v_old_course uuid;
BEGIN
  IF TG_OP = 'DELETE' THEN
    PERFORM public.refresh_course_lesson_count(OLD.course_id);
    RETURN NULL;
  END IF;
  PERFORM public.refresh_course_lesson_count(NEW.course_id);
  IF TG_OP = 'UPDATE' AND OLD.course_id IS DISTINCT FROM NEW.course_id THEN
    PERFORM public.refresh_course_lesson_count(OLD.course_id);
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS course_modules_lesson_count_aft ON public.course_modules;
CREATE TRIGGER course_modules_lesson_count_aft
AFTER INSERT OR UPDATE OR DELETE ON public.course_modules
FOR EACH ROW EXECUTE FUNCTION public.course_modules_lesson_count_trigger();
