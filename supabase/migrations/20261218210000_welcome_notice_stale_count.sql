-- Xush kelibsiz xabaridagi savollar soni eskirib qolmasligi uchun olib tashlanadi.
--
-- 20261213230000 sonni `assessment_questions`dan oladigan qildi, lekin xabar
-- yozilgan paytda qattiq matn bo'lib qoladi: 15.12 partiya importida yaratilgan
-- 1059 ta O'QILMAGAN xabar «75 savol» deyapti, bank 2026.4'da esa 76 ta.
-- O'quvchi og'izdan sonni bilishning hojati yo'q — test sahifasi jonli
-- ko'rsatadi. Shu sabab matndan son ketadi; mavjud o'qilmagan qatorlar ham
-- shu matnga keltiriladi (o'qilganlar tarix sifatida qoladi).

CREATE OR REPLACE FUNCTION public.trg_notify_welcome() RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_first text;
  v_body text;
BEGIN
  v_first := split_part(coalesce(nullif(trim(coalesce(NEW.full_name, '')), ''), 'doʻst'), ' ', 1);

  IF NEW.role = 'student' THEN
    v_body := 'Kasb testini topshiring — taxminan 10–15 daqiqa. Javoblaringizga qarab qoʻshimcha aniqlovchi savollar ochiladi. ' ||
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
$function$;

COMMENT ON FUNCTION public.trg_notify_welcome() IS
  'Yangi hisob uchun boshlangʻich bildirishnoma; matnda savollar soni yoʻq — son bank oʻzgarganda eskirardi';

-- O'qilmagan xabarlardagi «— 75 savol,» bo'laklari olib tashlanadi: natija
-- yangi matn bilan bir xil ko'rinishga keladi («— taxminan 10–15 daqiqa.»).
UPDATE public.notifications
   SET body = regexp_replace(body, ' — [0-9]+ savol,', ' —')
 WHERE kind = 'welcome'
   AND NOT is_read
   AND body ~ ' — [0-9]+ savol,';

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM public.notifications
     WHERE kind = 'welcome' AND NOT is_read AND body ~ '[0-9]+ savol'
  ) THEN
    RAISE EXCEPTION 'O''qilmagan xabarlarda savol soni qoldi — matn bir xil emas';
  END IF;
END $$;
