-- 20261211005000_lesson_completion_video_guard.sql
-- Video darsning «bajarilgan» belgisini mijoz qoʻya olmaydi — faqat
-- server (`apply_watch_completion`, service_role) qoʻyadi.
--
-- Muammo: `learningStore.toggleLesson` har qanday dars uchun
-- `lesson_progress.completed = true, progress = 100` yozardi. Kurs
-- bosqichi `lesson_progress`dan hisoblangani uchun (`20261210234300`)
-- video koʻrilmasa ham 100% va sertifikat chiqardi — ya'ni
-- `20261211002000`da yopilgan eshik boshqa tomondan ochiq qolardi.
--
-- Chegara: koʻrishga YARASHLI yuklangan fayli boʻlgan darslar
-- (`video_files.processing_status = 'completed'`). YouTube embed, tashqi
-- manzil yoki matn/test darslarida serverda koʻrish tarixi yoʻq, shuning
-- uchun oʻquvchi ularni oʻzi belgilaydi — aks holda bunday darsni umuman
-- yakunlab boʻlmas edi.
--
-- Xavf: bu belgi sertifikatgacha olib boradi, shuning uchun tekshiruv
-- GRANTga emas (lokal stackda revoke ishlamaydi), JWT claims roli va
-- `video_files` mavjudligiga asoslanadi.

CREATE OR REPLACE FUNCTION public.guard_lesson_completion()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_role text := coalesce(
    nullif(current_setting('request.jwt.claims', true), '')::jsonb->>'role',
    'anon'
  );
  v_has_video boolean;
BEGIN
  -- Server tomoni (video-playback Edge Function → apply_watch_completion)
  -- oʻz ishini qiladi: u yozuvni koʻrish tarixi asosida yozadi.
  IF v_role = 'service_role' THEN
    RETURN NEW;
  END IF;

  IF coalesce(NEW.completed, false) AND NOT coalesce(OLD.completed, false) THEN
    -- Pleyer ham aynan shu shart bilan video koʻrsatadi: `processing_status
    -- = 'completed'` boʻlmagan faylni koʻrib boʻlmaydi, shuning uchun unda
    -- qoʻlda belgilashga ruxsat beriladi — aks holda dars qulab qolardi.
    SELECT EXISTS (
      SELECT 1 FROM public.video_files vf
       WHERE vf.lesson_id = NEW.lesson_id AND vf.processing_status = 'completed'
    ) INTO v_has_video;

    IF v_has_video THEN
      RAISE EXCEPTION 'Video dars yakunlanganini faqat server hisoblaydi — videoni koʻring, 95 foizga yetganda oʻzi belgilanadi'
        USING ERRCODE = '42501';
    END IF;
  END IF;

  -- Belgisini olib tashlashga ruxsat: «bajarilmagan, lekin completed_at
  -- bor» holati qolmasin.
  IF NOT coalesce(NEW.completed, false) THEN
    NEW.completed_at := NULL;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS lesson_progress_completion_guard ON public.lesson_progress;
CREATE TRIGGER lesson_progress_completion_guard
  BEFORE INSERT OR UPDATE ON public.lesson_progress
  FOR EACH ROW EXECUTE FUNCTION public.guard_lesson_completion();

COMMENT ON FUNCTION public.guard_lesson_completion() IS
  'Mijoz yuklangan video darsni «bajarilgan» deb belgilay olmasligini tekshiradi; service_role va yuklanmagan darslar uchun yumshoq';
