-- 20261210210000_notification_producers.sql
-- ---------------------------------------------------------------------------
-- Bildirishnomalarni SERVER tomonida ishlab chiqaradigan triggerlar.
--
-- Avvalgi holat: notifications jadvaliga yozuv faqat admin eʼlonida
-- (admin_announce) va admin qarorlarida (kurs moderatsiyasi, toʻlov holati,
-- ustozni tasdiqlash) paydo boʻlardi. Xush kelibsiz, yoʻl xaritasi, kursga
-- yozilish va yangi dars xabarlari umuman tugʻilmas edi — oʻquvchi bildirish-
-- noma markazi doim boʻsh qolardi.
--
-- Nega trigger va SECURITY DEFINER?
--   * Yozuvlar klientdan kelmasligi kerak — aks holda har qanday foydalanuvchi
--     oʻziga yoki boshqalaga istalgan xabarni yozib qoʻyadi.
--   * public.notify_users() atalmaydi: u require_admin('announce') bilan
--     himoyalangan va admin amaliyoti deb jurnalga yozadi. Tizim triggerlari
--     admin emas, shuning uchun ular notifications jadvaliga bevosita yozadi.
--   * Trigger funksiyalari /rpc orqali chaqirilmasligi uchun EXECUTE huquqi
--     olib tashlanadi (lokal stackda bootstrap har safar ALL FUNCTIONS ni
--     qayta beradi, shuning uchun REVOKE shu migratsiyada turadi).
-- ---------------------------------------------------------------------------

-- ============================================================ 1. Xush kelibsiz
CREATE OR REPLACE FUNCTION public.trg_notify_welcome() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_first text;
BEGIN
  v_first := split_part(coalesce(nullif(trim(coalesce(NEW.full_name, '')), ''), 'doʻst'), ' ', 1);

  IF NEW.role = 'student' THEN
    INSERT INTO public.notifications (user_id, kind, title, body, action_url)
    VALUES (
      NEW.id, 'welcome',
      'Xush kelibsiz, ' || left(v_first, 40) || '!',
      'Kasb testini topshiring — 48 savol, taxminan 10 daqiqa. Natijaga qarab AI mentor sizga mos kasblarni tanlab, oʻqish rejasini tuzib beradi.',
      '/test'
    );
  ELSIF NEW.role IN ('teacher', 'mentor') THEN
    INSERT INTO public.notifications (user_id, kind, title, body, action_url)
    VALUES (
      NEW.id, 'welcome',
      'Ustoz maydonchasiga xush kelibsiz',
      'Kurs yaratib, darslarni joylashtiring. Administrator tasdiqlagach kurs katalogda koʻrinadi va oʻquvchilar yozila boshlaydi.',
      '/teacher/dashboard'
    );
  ELSE
    INSERT INTO public.notifications (user_id, kind, title, body, action_url)
    VALUES (
      NEW.id, 'welcome',
      'Hisobingiz yaratildi',
      'Profilingizni toʻldiring — ism, sinf va yoʻnalish maʼlumotlari panelingizdagi boʻlimlarni toʻgʻri koʻrsatadi.',
      '/sozlamalar'
    );
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS profiles_notify_welcome ON public.profiles;
CREATE TRIGGER profiles_notify_welcome
  AFTER INSERT ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.trg_notify_welcome();

-- ==================================================== 2. Kursga yozilish/xabar
CREATE OR REPLACE FUNCTION public.trg_notify_enrollment() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_title    text;
  v_teacher  uuid;
  v_student  text;
BEGIN
  SELECT c.title, c.teacher_id INTO v_title, v_teacher
    FROM public.courses c WHERE c.id = NEW.course_id;
  IF v_title IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT coalesce(nullif(trim(p.full_name), ''), 'Yangi oʻquvchi') INTO v_student
    FROM public.profiles p WHERE p.id = NEW.user_id;

  INSERT INTO public.notifications (user_id, kind, title, body, action_url)
  VALUES (
    NEW.user_id, 'course',
    'Kursga yozildingiz: ' || left(v_title, 60),
    CASE WHEN NEW.payment_status = 'pending'
         THEN 'Toʻlov tasdiqlangach barcha darslar ochiladi.'
         WHEN NEW.payment_status = 'refunded'
         THEN 'Toʻlov qaytarilgani uchun kursga kirish vaqtincha yopiq.'
         ELSE 'Darslarni boshlashga tayyor — progress shu boʻlimda saqlanadi.'
    END,
    '/mening-kurslarim'
  );

  IF v_teacher IS NOT NULL THEN
    INSERT INTO public.notifications (user_id, kind, title, body, action_url)
    VALUES (
      v_teacher, 'course',
      'Yangi oʻquvchi: ' || left(v_student, 60),
      v_title || ' kursiga yozildi.',
      '/teacher/dashboard?tab=students'
    );
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS enrollments_notify ON public.course_enrollments;
CREATE TRIGGER enrollments_notify
  AFTER INSERT ON public.course_enrollments
  FOR EACH ROW EXECUTE FUNCTION public.trg_notify_enrollment();

-- ============================================================ 3. Yangi dars
-- Faqat eʼlon qilingan kurs va toʻlovi yopilgan oʻquvchilar uchun.
CREATE OR REPLACE FUNCTION public.trg_notify_lesson() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_course_id uuid;
  v_count     integer;
BEGIN
  SELECT cm.course_id INTO v_course_id FROM public.course_modules cm WHERE cm.id = NEW.module_id;
  IF v_course_id IS NULL THEN
    RETURN NEW;
  END IF;

  INSERT INTO public.notifications (user_id, kind, title, body, action_url)
  SELECT e.user_id, 'lesson',
         'Yangi dars: ' || left(NEW.title, 60),
         c.title,
         '/mening-kurslarim'
    FROM public.course_enrollments e
    JOIN public.courses c ON c.id = e.course_id
   WHERE e.course_id = v_course_id
     AND c.status = 'published'
     AND e.payment_status = 'completed'
     AND c.teacher_id <> e.user_id;

  GET DIAGNOSTICS v_count = ROW_COUNT;
  IF v_count > 0 THEN
    INSERT INTO public.notifications (user_id, kind, title, body, action_url)
    SELECT DISTINCT c.teacher_id, 'lesson',
           'Dars qoʻshildi: ' || left(NEW.title, 60),
           c.title || ' kursiga ' || v_count::text || ' oʻquvchiga xabar berildi.',
           '/teacher/dashboard?tab=courses'
      FROM public.courses c
     WHERE c.id = v_course_id AND c.status = 'published';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS lessons_notify ON public.lessons;
CREATE TRIGGER lessons_notify
  AFTER INSERT ON public.lessons
  FOR EACH ROW EXECUTE FUNCTION public.trg_notify_lesson();

-- ==================================================== 4. Yoʻl xaritasi tayyor
CREATE OR REPLACE FUNCTION public.trg_notify_roadmap() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NEW.status <> 'active' THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'UPDATE' AND OLD.status = 'active' THEN
    RETURN NEW;
  END IF;

  INSERT INTO public.notifications (user_id, kind, title, body, action_url)
  VALUES (
    NEW.user_id, 'roadmap',
    'Oʻqish rejasi tayyor',
    left(coalesce(nullif(trim(NEW.title), ''), 'Yangi reja'), 80)
      || CASE WHEN nullif(trim(coalesce(NEW.summary, '')), '') IS NULL THEN ''
              ELSE ' — ' || left(NEW.summary, 140) END,
    '/rejaim'
  );

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS roadmaps_notify ON public.roadmaps;
CREATE TRIGGER roadmaps_notify
  AFTER INSERT OR UPDATE OF status ON public.roadmaps
  FOR EACH ROW EXECUTE FUNCTION public.trg_notify_roadmap();

-- ==================================================== 5. Bosqich yakunlandi
CREATE OR REPLACE FUNCTION public.trg_notify_milestone() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_owner uuid;
  v_plan  text;
BEGIN
  IF NEW.status <> 'completed' OR coalesce(OLD.status, '') = 'completed' THEN
    RETURN NEW;
  END IF;

  SELECT r.user_id, r.title INTO v_owner, v_plan FROM public.roadmaps r WHERE r.id = NEW.roadmap_id;
  IF v_owner IS NULL THEN
    RETURN NEW;
  END IF;

  INSERT INTO public.notifications (user_id, kind, title, body, action_url)
  VALUES (
    v_owner, 'roadmap',
    'Bosqich yakunlandi: ' || left(NEW.title, 60),
    'Keyingi qadamlar «' || left(v_plan, 60) || '» rejasi boʻyicha davom etadi.',
    '/rejaim'
  );

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS roadmap_stages_notify ON public.roadmap_stages;
CREATE TRIGGER roadmap_stages_notify
  AFTER UPDATE OF status ON public.roadmap_stages
  FOR EACH ROW EXECUTE FUNCTION public.trg_notify_milestone();

-- ---------------------------------------------------------------------------
-- Trigger funksiyalari tashqaridan chaqirilmasligi kerak.
-- ---------------------------------------------------------------------------
REVOKE ALL ON FUNCTION public.trg_notify_welcome()   FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.trg_notify_enrollment() FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.trg_notify_lesson()    FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.trg_notify_roadmap()   FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.trg_notify_milestone() FROM PUBLIC, anon, authenticated, service_role;
