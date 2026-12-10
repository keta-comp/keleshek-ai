-- 20261210234300_enrollment_progress_server_side.sql
-- Kurs bosqichi (`course_enrollments.progress/completed/completed_at`)
-- endi faqat `lesson_progress`dan hisoblanadi — mijoz yozgan son emas.
--
-- Muammo: `learningStore.toggleLesson` brauzerdan kelgan istalgan foizni
-- to‘g‘ridan-to‘g‘ri yozardi:
--
--   supabase.from('course_enrollments').update({ progress: 100, completed: true })
--          .eq('user_id', userId).eq('course_id', courseId)
--
-- `enrollments_update_own` siyosati faqat «o‘z yozuing» degani
-- RLS buni to‘smaydi. Anon kalit + foydalanuvchi JWT’si bilan PATCH
-- `progress: 100, completed: true` — kurs tugagan, admin panelida
-- «bitirganlar» ro‘yxati shishgan bo‘lardi.
--
-- Yechim: qiymatni rad etish emas, qayta hisoblash. BEFORE trigger har
-- yozuvda ustunlarni `lesson_progress` haqiqatiga almashtiradi, shuning
-- uchun eski mijoz kodlari (va pullik kurs hisoboti) ham buzilmaydi.
-- `completed_at` ham shu yerda: 100% bo‘lmaganda NULL, bo‘lganda birinchi
-- marta to‘lgan paytdagi vaqt.

-- ------------------------------------------------------ hisoblash yadrosi
CREATE OR REPLACE FUNCTION public.enrollment_progress_of(p_user_id uuid, p_course_id uuid)
RETURNS integer
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT CASE
    WHEN count(l.id) = 0 THEN 0
    ELSE round((count(lp.lesson_id) FILTER (WHERE lp.completed)::numeric / count(l.id)::numeric) * 100)::int
  END
    FROM public.lessons l
    JOIN public.course_modules cm ON cm.id = l.module_id
   LEFT JOIN public.lesson_progress lp
          ON lp.lesson_id = l.id AND lp.user_id = p_user_id
   WHERE cm.course_id = p_course_id;
$$;

REVOKE ALL ON FUNCTION public.enrollment_progress_of(uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.enrollment_progress_of(uuid, uuid) TO authenticated, service_role;

-- --------------------------------------------------------- trigger (ustun)
CREATE OR REPLACE FUNCTION public.guard_enrollment_progress()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_percent integer;
BEGIN
  IF NEW.user_id IS NULL OR NEW.course_id IS NULL THEN
    RETURN NEW;
  END IF;

  v_percent := public.enrollment_progress_of(NEW.user_id, NEW.course_id);

  -- Mijoz yuborgan son qabul qilinmaydi: u doim dars holatidan chiqadi.
  NEW.progress := v_percent;
  NEW.completed := (v_percent = 100);
  NEW.completed_at := CASE
    WHEN v_percent = 100 THEN coalesce(NEW.completed_at, now())
    ELSE NULL
  END;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS enrollments_guard_progress ON public.course_enrollments;
CREATE TRIGGER enrollments_guard_progress BEFORE INSERT OR UPDATE ON public.course_enrollments
  FOR EACH ROW EXECUTE FUNCTION public.guard_enrollment_progress();

-- ---------------------------------------------------- qayta hisoblash RPC
-- `lesson_progress` o‘zgargach chaqiriladi: yozuvga tegib, trigger orqali
-- bosqichni yangilaydi. Mijoz boshqa bir yozuvning foizini o‘zgartira
-- olmaydi — `WHERE user_id = auth.uid()`.
CREATE OR REPLACE FUNCTION public.recalc_enrollment_progress(p_course_id uuid)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user    uuid := auth.uid();
  v_percent integer;
BEGIN
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'Tizimga kirilmagan';
  END IF;

  UPDATE public.course_enrollments
     SET progress = progress
   WHERE user_id = v_user AND course_id = p_course_id;

  v_percent := public.enrollment_progress_of(v_user, p_course_id);
  RETURN v_percent;
END;
$$;

REVOKE ALL ON FUNCTION public.recalc_enrollment_progress(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.recalc_enrollment_progress(uuid) TO authenticated;

COMMENT ON FUNCTION public.recalc_enrollment_progress(uuid) IS
  'Oʻquvchining oʻz yozuvini lesson_progressʻdan qayta hisoblaydi; boshqa foydalanuvchiga tegmaydi';
