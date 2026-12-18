-- 20261218231000_notification_templates.sql
-- ---------------------------------------------------------------------------
-- Bildirishnomalar so'ralgan tilda o'qilishi uchun: har bir qatorga
-- mashina-o'qiladigan yorliq (`template_key`) va uning parametrlari
-- (`params`) qo'shiladi.
--
-- Muammo (o'lchanagan). `notifications.title/body` — yozilgan paytdagi
-- O'ZBEKCHA matn. Ikkala mijoz ham `t(item.title)` bilan ko'rsatadi, `t()`
-- esa butun satr bo'yicha aniq moslik qidiradi ('Kursga yozildingiz: Matematika'
-- kaliti katalogda yo'q) — shuning uchun rus/ingliz/qoraqalpoq interfeysida
-- bildirishnomalar o'zbekcha qoladi. PROD holati (18.12, 1094 qator):
--   welcome 1074 (1067 o'qilmagan), course 15, roadmap 3, system 1, test_results 1.
--
-- Nega producer funksiyalarini emas, INSERT triggerini yozamiz?
--   Matn 20+ joyda hosil bo'ladi (triggerlar, admin RPClari, monetizatsiya).
--   Har birini `CREATE OR REPLACE` bilan qayta yozish — guard/grant ro'yxatlarini
--   ko'chirmasdan buzish xavfi (bu repo'da 4 marta takrorlangan driftning
--   o'zi). Trigger esa bitta joyda turadi va kelgusidagi barcha producerlarni
--   ham qamrab oladi: producer `template_key`ni o'zi qo'ysa, trigger tegilmaydi.
--
-- Halollik: yorliq faqat matn aniq bir shaklga to'g'ri kelsa qo'yiladi.
-- Mos kelmagan qatorlar (admin e'lonlari, boshqa tillarda yozilgan reja
-- matnlari) o'z saqlangan matni bilan chiqadi — tarjima deb taxmin qilinmaydi.
-- `title/body` ustunlari o'zgarmaydi: admin paneli auditi haqiqiy yuborilgan
-- matnni ko'radi.
-- ---------------------------------------------------------------------------

BEGIN;

ALTER TABLE public.notifications
  ADD COLUMN IF NOT EXISTS template_key text,
  ADD COLUMN IF NOT EXISTS params jsonb NOT NULL DEFAULT '{}'::jsonb;

COMMENT ON COLUMN public.notifications.template_key IS
  'Interfeys uchun shablon kaliti (producer o''zi bermasa INSERT triggeri yozadi); NULL — matn erkin, tarjimasi yo''q';
COMMENT ON COLUMN public.notifications.params IS
  'Shablonning {o''rinlariga} qo''yiladigan qiymatlar; matndan o''lingan, sonlar qator ko''rinishida';

-- ======================================================= Yorliqlovchi trigger
CREATE OR REPLACE FUNCTION public.notifications_tag_template() RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_title text;
  v_body  text;
BEGIN
  -- Producer o'zi belgilagan bo'lsa — aralashmaymiz.
  IF NEW.template_key IS NOT NULL THEN
    RETURN NEW;
  END IF;

  v_title := coalesce(NEW.title, '');
  v_body  := coalesce(NEW.body, '');

  -- ------------------------------------------------------------- 1. Xush kelibsiz
  -- Body aniq producer matnlariga teng bo'lishi kerak: uch xil davr matni
  -- PROD'da qolgan (hozirgisi, «75 savol», «48 savol»). Har biriga o'z shakli —
  -- chunki gaplar haqiqatan ham har xil yuborilgan. Mos kelmagan variant
  -- yorliqsiz qoladi va saqlangan matn ko'rsatiladi (tarjima deb uydurilmaydi).
  IF v_title LIKE 'Xush kelibsiz, %!' THEN
    IF v_body = 'Kasb testini topshiring — taxminan 10–15 daqiqa. Javoblaringizga qarab qoʻshimcha aniqlovchi savollar ochiladi. Natijaga qarab AI mentor sizga mos kasblarni tanlab, oʻqish rejasini tuzib beradi.' THEN
      NEW.template_key := 'welcome_student';
    ELSIF v_body = 'Kasb testini topshiring — 75 savol, taxminan 10–15 daqiqa. Javoblaringizga qarab qoʻshimcha aniqlovchi savollar ochiladi. Natijaga qarab AI mentor sizga mos kasblarni tanlab, oʻqish rejasini tuzib beradi.' THEN
      NEW.template_key := 'welcome_student_75';
    ELSIF v_body = 'Kasb testini topshiring — 48 savol, taxminan 10 daqiqa. Natijaga qarab AI mentor sizga mos kasblarni tanlab, oʻqish rejasini tuzib beradi.' THEN
      NEW.template_key := 'welcome_student_48';
    END IF;
    IF NEW.template_key IS NOT NULL THEN
      NEW.params := jsonb_build_object('name', substring(v_title from '^Xush kelibsiz, (.+)!$'));
      RETURN NEW;
    END IF;
  END IF;

  IF v_title = 'Ustoz maydonchasiga xush kelibsiz'
     AND v_body = 'Kurs yaratib, darslarni joylashtiring. Administrator tasdiqlagach kurs katalogda koʻrinadi va oʻquvchilar yozila boshlaydi.' THEN
    NEW.template_key := 'welcome_teacher';
    RETURN NEW;
  END IF;

  IF v_title = 'Hisobingiz yaratildi'
     AND v_body = 'Profilingizni toʻldiring — ism, sinf va yoʻnalish maʼlumotlari panelingizdagi boʻlimlarni toʻgʻri koʻrsatadi.' THEN
    NEW.template_key := 'welcome_other';
    RETURN NEW;
  END IF;

  -- --------------------------------------------------- 2. Kursga yozilish (o'quvchi)
  IF v_title LIKE 'Kursga yozildingiz: %' THEN
    NEW.params := jsonb_build_object('course', substring(v_title from '^Kursga yozildingiz: (.+)$'));
    IF v_body = 'Toʻlov tasdiqlangach barcha darslar ochiladi.' THEN
      NEW.template_key := 'enrolled_pending';
    ELSIF v_body = 'Toʻlov qaytarilgani uchun kursga kirish vaqtincha yopiq.' THEN
      NEW.template_key := 'enrolled_refunded';
    ELSIF v_body = 'Darslarni boshlashga tayyor — progress shu boʻlimda saqlanadi.' THEN
      NEW.template_key := 'enrolled_open';
    ELSE
      -- Holat kutilmagan bo'lsa: sarlavha tarjima qilinadi, matn o'zgartirilmagan holda.
      NEW.template_key := 'course_joined';
    END IF;
    RETURN NEW;
  END IF;

  -- ------------------------------------------------------ 3. Yangi o'quvchi (ustoz)
  IF v_title LIKE 'Yangi oʻquvchi: %' AND v_body LIKE '% kursiga yozildi.' THEN
    NEW.template_key := 'new_student';
    NEW.params := jsonb_build_object(
      'name', substring(v_title from '^Yangi oʻquvchi: (.+)$'),
      'course', substring(v_body from '^(.+) kursiga yozildi\.$')
    );
    RETURN NEW;
  END IF;

  -- ---------------------------------------------------- 4. Yangi dars / qo'shildi
  IF v_title LIKE 'Yangi dars: %' THEN
    -- Matn kurs nomi — xususiy nom, tarjimasi yo'q.
    NEW.template_key := 'new_lesson';
    NEW.params := jsonb_build_object('lesson', substring(v_title from '^Yangi dars: (.+)$'));
    RETURN NEW;
  END IF;

  IF v_title LIKE 'Dars qoʻshildi: %' AND v_body LIKE '% oʻquvchiga xabar berildi.' THEN
    NEW.template_key := 'lesson_added';
    NEW.params := jsonb_build_object(
      'lesson', substring(v_title from '^Dars qoʻshildi: (.+)$'),
      'course', substring(v_body from '^(.+) kursiga '),
      'n', substring(v_body from ' kursiga ([0-9]+) ')
    );
    RETURN NEW;
  END IF;

  -- -------------------------------------------------------------- 5. Reja/bosqich
  IF v_title = 'Oʻqish rejasi tayyor' THEN
    -- Reja matni generatsiya tilida DB'da qoladi (alohida ma'lum masala),
    -- shuning uchun faqat sarlavha yorliqlanadi.
    NEW.template_key := 'roadmap_ready';
    RETURN NEW;
  END IF;

  IF v_title LIKE 'Bosqich yakunlandi: %' AND v_body LIKE '«%» rejasi boʻyicha davom etadi.' THEN
    NEW.template_key := 'stage_done';
    NEW.params := jsonb_build_object(
      'stage', substring(v_title from '^Bosqich yakunlandi: (.+)$'),
      'plan', substring(v_body from '^«(.+)»')
    );
    RETURN NEW;
  END IF;

  -- ------------------------------------------------------------------ 6. Tahlil
  IF v_title IN ('AI tahlil natijasi tayyor', 'Yangi tahlil natijasi tayyor') THEN
    NEW.template_key := CASE WHEN v_title = 'AI tahlil natijasi tayyor'
                             THEN 'report_ai' ELSE 'report_rules' END;
    IF v_body LIKE 'Kasb testi natijalaringiz asosida yangi xulosa shaklandi.%' THEN
      NEW.params := jsonb_build_object(
        'summary', substring(v_body from '^Kasb testi natijalaringiz asosida yangi xulosa shaklandi\. (.+)$')
      );
    END IF;
    RETURN NEW;
  END IF;

  -- ---------------------------------------------------------------- 7. Mentor
  IF v_title LIKE 'Yangi mentor qo''shildi: %' THEN
    NEW.params := jsonb_build_object('name', substring(v_title from '^Yangi mentor qo''shildi: (.+)$'));
    -- Matn belgilangan jumla (tarjima qilinadi) yoki mentor haqidagi erkin
    -- satr (o'zgarmagan holda qoladi) — ikki holat, bitta sarlavha.
    IF v_body = 'Mentorlar bo''limida ko''rishingiz mumkin.' THEN
      NEW.template_key := 'mentor_added';
    ELSE
      NEW.template_key := 'mentor_added_note';
    END IF;
    RETURN NEW;
  END IF;

  -- --------------------------------------------------------- 8. Universitet/sertifikat
  IF v_title = 'Saqlangan universitet ma''lumotlari yangilandi'
     AND v_body LIKE '% sahifasidagi ma''lumotlar (qabul, kontrakt yoki grant) yangilandi.' THEN
    NEW.template_key := 'university_updated';
    NEW.params := jsonb_build_object('university', substring(v_body from '^(.+) sahifasidagi'));
    RETURN NEW;
  END IF;

  IF v_title = 'Sertifikatingiz tayyor' AND v_body LIKE '% kursini yakunladingiz. Raqam: %' THEN
    NEW.template_key := 'certificate_ready';
    NEW.params := jsonb_build_object(
      'course', substring(v_body from '^(.+) kursini yakunladingiz'),
      'number', substring(v_body from 'Raqam: (.+)$')
    );
    RETURN NEW;
  END IF;

  -- ------------------------------------------------------------------ 9. Fikr
  IF v_title = 'Fikringizga javob berildi' THEN
    -- Javob — admin matni, uni tarjima qilib bo'lmaydi.
    NEW.template_key := 'feedback_answered';
    RETURN NEW;
  END IF;

  RETURN NEW;
END;
$function$;

COMMENT ON FUNCTION public.notifications_tag_template() IS
  'notifications qatorlarini interfeys shabloniga (template_key + params) yorliqlaydi; PROD''dagi haqiqiy producer matnlariga moslangan';

DROP TRIGGER IF EXISTS notifications_tag_template ON public.notifications;
CREATE TRIGGER notifications_tag_template
  BEFORE INSERT OR UPDATE ON public.notifications
  FOR EACH ROW EXECUTE FUNCTION public.notifications_tag_template();

-- Trigger funksiyasi tashqaridan chaqirilmasligi kerak (20261218220000
-- qoidasi: allowlist'da nom yo'q — revoke shu yerda). Faqat `PUBLIC, anon`:
-- xuddi shu yozuv 128 funksiya (trigger funksiyalari bilan) PROD'da ishlaydi,
-- `authenticated`/`service_role`ni qisqartirish esa trigger o'qini uchun
-- sinovdan o'tmagan.
REVOKE ALL ON FUNCTION public.notifications_tag_template() FROM PUBLIC, anon;

-- ================================================== Mavjud qatorlarni yorliqlash
-- Yangi trigger INSERT'ga qaraydi; tarixiy qatorlar shu UPDATE orqali
-- yorliq oladi (ustun qiymati o'zgarmasa ham row trigger ishga tushadi).
UPDATE public.notifications SET body = body WHERE template_key IS NULL;

-- ------------------------------------------------------- Tekshiruv: yorliq soni
DO $$
DECLARE
  v_total bigint;
  v_tagged bigint;
  v_bad text;
BEGIN
  SELECT count(*) INTO v_total FROM public.notifications;
  SELECT count(*) INTO v_tagged FROM public.notifications WHERE template_key IS NOT NULL;

  -- Bo'sh jadval xato EMAS: yangi muhitda (migrantan yasalgan lokal bazada,
  -- CI'da) hali bildirishnoma yo'q. Faqat qator bor-yo'q-dek ko'rinib, birontasi
  -- ham yorliq olmaganida shablonlar haqiqiy producer matniga mos kelmaydi.
  IF v_total > 0 AND v_tagged = 0 THEN
    RAISE EXCEPTION 'Hech bir bildirishnoma yorliq olmadi — shablonlar PROD matniga mos emas (qator %, yorliq %)',
      v_total, v_tagged;
  END IF;

  -- Yorliq olgan qator o'z shablonining barcha parametrlarini ham olgan
  -- bo'lishi kerak: aks holda interfeys tarjima o'rniga eskisini ko'rsatadi.
  SELECT coalesce(string_agg(DISTINCT template_key, ', '), '') INTO v_bad
    FROM public.notifications
   WHERE template_key IS NOT NULL
     AND NOT (
          (template_key IN ('welcome_student', 'welcome_student_75', 'welcome_student_48')
             AND coalesce(params ->> 'name', '') <> '')
       OR (template_key IN ('welcome_teacher', 'welcome_other', 'roadmap_ready',
                            'feedback_answered', 'report_ai', 'report_rules'))
       OR (template_key IN ('course_joined', 'enrolled_pending', 'enrolled_refunded',
                            'enrolled_open') AND coalesce(params ->> 'course', '') <> '')
       OR (template_key = 'new_student' AND coalesce(params ->> 'name', '') <> ''
                                          AND coalesce(params ->> 'course', '') <> '')
       OR (template_key = 'new_lesson' AND coalesce(params ->> 'lesson', '') <> '')
       OR (template_key = 'lesson_added' AND coalesce(params ->> 'lesson', '') <> ''
                                         AND coalesce(params ->> 'course', '') <> ''
                                         AND coalesce(params ->> 'n', '') <> '')
       OR (template_key = 'stage_done' AND coalesce(params ->> 'stage', '') <> ''
                                       AND coalesce(params ->> 'plan', '') <> '')
       OR (template_key IN ('mentor_added', 'mentor_added_note')
                                          AND coalesce(params ->> 'name', '') <> '')
       OR (template_key = 'university_updated' AND coalesce(params ->> 'university', '') <> '')
       OR (template_key = 'certificate_ready' AND coalesce(params ->> 'course', '') <> ''
                                             AND coalesce(params ->> 'number', '') <> '')
     );

  IF v_bad <> '' THEN
    RAISE EXCEPTION 'Yorliq qo''yilgan, lekin parametri yetishmaydi: %', v_bad;
  END IF;

  RAISE NOTICE 'Bildirishnomalar: % ta qatorning % tasi shablonlangan', v_tagged, v_total;
END $$;

COMMIT;
