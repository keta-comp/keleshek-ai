-- Xush kelibsiz xabaridagi savollar sonini bankdan oladi.
--
-- Oldin matnda qattiq «48 savol» yozilgan edi; bank 75 ta savolga (48 asosiy +
-- 27 adaptiv shox) o'sgach xabar noto'g'ri bo'lib qoldi. Son endi
-- `assessment_questions`dan olinadi, shuning uchun admin bankni o'zgartirsa
-- xabar ham o'zgaradi.

CREATE OR REPLACE FUNCTION public.trg_notify_welcome() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_first text;
  v_total int;
  v_body text;
BEGIN
  v_first := split_part(coalesce(nullif(trim(coalesce(NEW.full_name, '')), ''), 'doʻst'), ' ', 1);
  select count(*)::int into v_total from public.assessment_questions where is_active;

  IF NEW.role = 'student' THEN
    v_body := 'Kasb testini topshiring — ' || coalesce(v_total, 0) ||
      ' savol, taxminan 10–15 daqiqa. Javoblaringizga qarab qoʻshimcha aniqlovchi savollar ochiladi. ' ||
      'Natijaga qarab AI mentor sizga mos kasblarni tanlab, oʻqish rejasini tuzib beradi.';
    INSERT INTO public.notifications (user_id, kind, title, body, action_url)
    VALUES (NEW.id, 'welcome', 'Xush kelibsiz, ' || left(v_first, 40) || '!', v_body, '/test');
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

COMMENT ON FUNCTION public.trg_notify_welcome() IS
  'Yangi hisob uchun boshlangʻich bildirishnoma; oʻquvchi matnidagi savollar soni bankdan olinadi.';
