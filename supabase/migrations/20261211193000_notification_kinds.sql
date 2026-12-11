-- 20261211193000_notification_kinds.sql
-- ---------------------------------------------------------------------------
-- Sozlamalardagi 5 turdan 3 tasiga real manba ulaydi:
--   * test_results    — ai_career_reports'ga yangi xulosa yozilganda
--   * new_mentors     — platformaga yangi (mentor roli) ustoz qo'shilganda
--   * university_news — admin saqlangan universitet ma'lumotlarini yangilaganda
-- Har bir trigger foydalanuvchining notification_preferences tanlovasini
-- serverda tekshiradi: o'chirilgan tur uchun xabar yozilmaydi.
-- ai_tips uchun manba yo'q (pg_cron/pg_net yo'q) — Sozlamalar matni halol
-- holatda qoladi: «platforma bu xabarni hozir yubormaydi».
-- ---------------------------------------------------------------------------

-- Tanlova tekshuvi: kalit yo'q yoki true bo'lsa yuboriladi («false» = o'chiq).
CREATE OR REPLACE FUNCTION public.notif_pref_enabled(p_user uuid, p_key text)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT NOT EXISTS (
    SELECT 1
    FROM public.notification_preferences np
    WHERE np.user_id = p_user AND np.prefs ->> p_key = 'false'
  );
$$;

-- kind cheklovini kengaytirish: yangi manbalarning turlari qatorlari
-- ('system' kabi umumiy tur bilan yozilsa, admin statistikasi va ikonka
-- mappingi halol bo'lmaydi).
ALTER TABLE public.notifications DROP CONSTRAINT IF EXISTS notifications_kind_check;
ALTER TABLE public.notifications ADD CONSTRAINT notifications_kind_check
  CHECK (kind = ANY (ARRAY[
    'welcome'::text, 'roadmap'::text, 'course'::text, 'lesson'::text,
    'announcement'::text, 'payment'::text, 'system'::text,
    'test_results'::text, 'new_mentors'::text, 'university_news'::text
  ]));

-- ==================================================== 1. AI tahlil tayyor
CREATE OR REPLACE FUNCTION public.trg_notify_test_results() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF TG_OP <> 'INSERT' THEN
    RETURN NEW;
  END IF;
  IF NOT public.notif_pref_enabled(NEW.user_id, 'test_results') THEN
    RETURN NEW;
  END IF;
  -- Xulosa qayta generatsiya qilinsa 30 daqiqada bir marta yetarli.
  IF EXISTS (
    SELECT 1 FROM public.notifications n
    WHERE n.user_id = NEW.user_id
      AND n.kind = 'test_results'
      AND n.created_at > now() - interval '30 minutes'
  ) THEN
    RETURN NEW;
  END IF;

  INSERT INTO public.notifications (user_id, kind, title, body, action_url)
  VALUES (
    NEW.user_id,
    'test_results',
    CASE WHEN NEW.generated_by = 'rules' THEN 'Yangi tahlil natijasi tayyor'
         ELSE 'AI tahlil natijasi tayyor' END,
    'Kasb testi natijalaringiz asosida yangi xulosa shaklandi'
      || CASE WHEN coalesce(nullif(trim(coalesce(NEW.personality_summary, '')), '')) IS NULL
              THEN '.'
              ELSE '. ' || left(NEW.personality_summary, 140) END,
    '/ai-tahlil'
  );

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS ai_reports_notify_results ON public.ai_career_reports;
CREATE TRIGGER ai_reports_notify_results
  AFTER INSERT ON public.ai_career_reports
  FOR EACH ROW EXECUTE FUNCTION public.trg_notify_test_results();

-- ==================================================== 2. Yangi mentor
CREATE OR REPLACE FUNCTION public.trg_notify_new_mentor() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_role text;
  v_name text;
BEGIN
  SELECT p.role, coalesce(nullif(trim(p.full_name), ''), 'Yangi mentor')
    INTO v_role, v_name
    FROM public.profiles p WHERE p.id = NEW.user_id;
  -- Faqat mentor roli (o'qituvchi roli ayrim event emas — katalog uchun).
  IF v_role IS DISTINCT FROM 'mentor' THEN
    RETURN NEW;
  END IF;

  INSERT INTO public.notifications (user_id, kind, title, body, action_url)
  SELECT s.id, 'new_mentors',
         'Yangi mentor qo''shildi: ' || left(v_name, 50),
         CASE WHEN coalesce(nullif(trim(coalesce(NEW.headline, '')), '')) IS NULL
              THEN 'Mentorlar bo''limida ko''rishingiz mumkin.'
              ELSE left(NEW.headline, 120) END,
         '/mentorlar'
    FROM public.profiles s
   WHERE s.role = 'student'
     AND s.is_active
     AND s.id <> NEW.user_id
     AND public.notif_pref_enabled(s.id, 'new_mentors');

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS teacher_profiles_notify_mentor ON public.teacher_profiles;
CREATE TRIGGER teacher_profiles_notify_mentor
  AFTER INSERT ON public.teacher_profiles
  FOR EACH ROW EXECUTE FUNCTION public.trg_notify_new_mentor();

-- ==================================================== 3. Universitet yangiliklari
CREATE OR REPLACE FUNCTION public.trg_notify_university_news() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF TG_OP <> 'UPDATE' THEN
    RETURN NEW;
  END IF;
  -- Qabul va kurs uchun muhim ustunlar o'zgarmagan bo'lsa xabar kerak emas.
  IF OLD.name IS NOT DISTINCT FROM NEW.name
     AND OLD.description IS NOT DISTINCT FROM NEW.description
     AND OLD.tuition_min IS NOT DISTINCT FROM NEW.tuition_min
     AND OLD.tuition_max IS NOT DISTINCT FROM NEW.tuition_max
     AND OLD.has_grant IS NOT DISTINCT FROM NEW.has_grant
     AND OLD.ranking IS NOT DISTINCT FROM NEW.ranking
     AND OLD.is_active IS NOT DISTINCT FROM NEW.is_active
  THEN
    RETURN NEW;
  END IF;

  INSERT INTO public.notifications (user_id, kind, title, body, action_url)
  SELECT su.user_id, 'university_news',
         'Saqlangan universitet ma''lumotlari yangilandi',
         coalesce(nullif(trim(NEW.name), ''), 'Universitet')
           || ' sahifasidagi ma''lumotlar (qabul, kontrakt yoki grant) yangilandi.',
         '/universitetlar'
    FROM public.saved_universities su
   WHERE su.university_id = NEW.id
     AND public.notif_pref_enabled(su.user_id, 'university_news')
     AND NOT EXISTS (
       -- Admin ketma-ket tahrirlasa 10 daqiqada bir marta yetarli.
       SELECT 1 FROM public.notifications n
        WHERE n.user_id = su.user_id
          AND n.kind = 'university_news'
          AND n.created_at > now() - interval '10 minutes'
     );

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS universities_notify_news ON public.universities;
CREATE TRIGGER universities_notify_news
  AFTER UPDATE OF name, description, tuition_min, tuition_max, has_grant, ranking, is_active
  ON public.universities
  FOR EACH ROW EXECUTE FUNCTION public.trg_notify_university_news();

-- Trigger funksiyalari tashqaridan chaqirilmasligi kerak.
REVOKE ALL ON FUNCTION public.notif_pref_enabled(uuid, text)        FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.trg_notify_test_results()             FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.trg_notify_new_mentor()               FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.trg_notify_university_news()          FROM PUBLIC, anon, authenticated, service_role;
