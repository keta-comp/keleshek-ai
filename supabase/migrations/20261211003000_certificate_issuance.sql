-- 20261211003000_certificate_issuance.sql
-- Sertifikat — kurs darslarining hammasi serverda bajarilgan deb
-- hisoblanganida paydo bo'ladi.
--
-- Muammo: `certificates` jadvali 20260704203801'da yaratilgan, lekin unga
-- hech kim yozmas edi: INSERT siyosati yo'q (to'g'ri), funksiya yo'q, UI
-- yo'q. Kurs sahifasi esa «sertifikat beriladi» deb va'da qilardi
-- (`courses.has_certificate`). Va'da bilan bazа orasidagi bo'shliq
-- o'quvchi foydasiga yopilishi kerak.
--
-- Yechim: sertifikat faqat server tomonidan chiqariladi. Bosqich allaqachon
-- `lesson_progress`dan hisoblanadi (`20261210234300`), shuning uchun
-- «100%» degan yozuvning o'zi haqiqiy. AFTER trigger shu holatni ko'rib,
-- raqamni o'zi yasaydi — mijoz raqam, sana yoki URL yozolmaydi.

-- ------------------------------------------------------- chiqarish yadrosi
CREATE OR REPLACE FUNCTION public.issue_certificate_for(p_user_id uuid, p_course_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_role    text := coalesce(
    nullif(current_setting('request.jwt.claims', true), '')::jsonb->>'role',
    'anon'
  );
  v_course  public.courses%ROWTYPE;
  v_name    text;
  v_number  text;
  v_issued  timestamptz;
  v_try     integer := 0;
  v_row     public.certificates%ROWTYPE;
BEGIN
  IF p_user_id IS NULL OR p_course_id IS NULL THEN
    RAISE EXCEPTION 'user_id va course_id talab qilinadi' USING ERRCODE = '22004';
  END IF;

  -- O'zgartiruvchi faqat o'z sertifikati uchun; admin/service — istalgan
  -- uchun (kelgusi admin paneli shu yo'l bilan qayta chiqaradi).
  IF v_role <> 'service_role' AND NOT public.is_admin()
     AND p_user_id <> coalesce(auth.uid(), '00000000-0000-0000-0000-000000000000'::uuid) THEN
    RAISE EXCEPTION 'Siz faqat oʻzingizning sertifikatingizni soʻray olasiz'
      USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_course FROM public.courses WHERE id = p_course_id;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('issued', false, 'reason', 'course_not_found');
  END IF;
  IF NOT v_course.has_certificate THEN
    RETURN jsonb_build_object('issued', false, 'reason', 'course_has_no_certificate');
  END IF;

  -- Haqiqiy bosqich: mijoz yozgan `course_enrollments.progress` emas.
  IF public.enrollment_progress_of(p_user_id, p_course_id) < 100 THEN
    RETURN jsonb_build_object('issued', false, 'reason', 'course_not_completed');
  END IF;

  SELECT * INTO v_row FROM public.certificates
   WHERE user_id = p_user_id AND course_id = p_course_id;
  IF FOUND THEN
    RETURN jsonb_build_object('issued', true, 'certificate_number', v_row.certificate_number,
                              'reused', true);
  END IF;

  LOOP
    v_try := v_try + 1;
    v_number := 'KELESHEK-' || to_char(now(), 'YYYY') || '-' ||
                upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10));
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.certificates WHERE certificate_number = v_number);
    IF v_try > 8 THEN
      RAISE EXCEPTION 'Sertifikat raqami yaratilmadi' USING ERRCODE = 'P0001';
    END IF;
  END LOOP;

  v_issued := coalesce(
    (SELECT e.completed_at FROM public.course_enrollments e
      WHERE e.user_id = p_user_id AND e.course_id = p_course_id),
    now());

  INSERT INTO public.certificates (user_id, course_id, certificate_number, certificate_url, issued_at)
  VALUES (p_user_id, p_course_id, v_number, '/sertifikat/' || v_number, v_issued);

  SELECT full_name INTO v_name FROM public.profiles WHERE id = p_user_id;

  INSERT INTO public.notifications (user_id, kind, title, body, action_url)
  VALUES (
    p_user_id, 'course', 'Sertifikatingiz tayyor',
    v_course.title || ' kursini yakunladingiz. Raqam: ' || v_number,
    '/sertifikatlar'
  );

  RETURN jsonb_build_object('issued', true, 'certificate_number', v_number,
                            'holder', v_name, 'course', v_course.title);
END;
$$;

COMMENT ON FUNCTION public.issue_certificate_for(uuid, uuid) IS
  'Kurs 100% bajarilgan boʻlsa sertifikat chiqaradi (idempotent). Raqam va sana serverda yasiladi.';

-- ------------------------------------------------------- trigger (avtomatik)
CREATE OR REPLACE FUNCTION public.certificates_on_completion()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NEW.completed IS TRUE THEN
    PERFORM public.issue_certificate_for(NEW.user_id, NEW.course_id);
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS certificates_on_completion ON public.course_enrollments;
CREATE TRIGGER certificates_on_completion
  AFTER INSERT OR UPDATE ON public.course_enrollments
  FOR EACH ROW EXECUTE FUNCTION public.certificates_on_completion();

-- ------------------------------------------- RLS: mijoz faqat oʻqishi mumkin
-- INSERT/UPDATE/DELETE siyosatlari ataylab yoʻq: PostgREST orqali sertifikat
-- yasab yoki oʻchirib boʻlmaydi, yozuvni faqat SECURITY DEFINER funksiya qiladi.
DROP POLICY IF EXISTS certificates_select_own ON public.certificates;
CREATE POLICY certificates_select_own ON public.certificates
  FOR SELECT TO authenticated USING (user_id = auth.uid());

-- ------------------------------------------------------- tekshirish RPC
-- Sertifikat raqami — 10 belgili tasodifiy satr; uni bilgan har qanday kishi
-- ega ismi va kurs nomini tasdiqlashi mumkin (diplomalarni tekshirish
-- amaliyoti shunday). Boshqa hech narsa (email, telefon, id) qaytarilmaydi.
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
      'teacher_name', te.full_name,
      'issued_at', c.issued_at
    )
  END
  FROM (SELECT 1) seed
  LEFT JOIN public.certificates c ON c.certificate_number = p_certificate_number
  LEFT JOIN public.profiles p ON p.id = c.user_id
  LEFT JOIN public.courses co ON co.id = c.course_id
  LEFT JOIN public.profiles te ON te.id = co.teacher_id;
$$;

COMMENT ON FUNCTION public.certificate_verify(text) IS
  'Raqam boʻyicha sertifikat tasdigʻi — faqat ega ismi, kurs va sana qaytadi.';

-- ------------------------------------------------------- mavjud yozuvlar
-- Trigger faqat yangilanishda ishlaydi; selftest'dan qolgan haqiqiy
-- 100% lik yozuvlarni shu yerda bir marta to'ldiramiz.
SELECT public.issue_certificate_for(e.user_id, e.course_id)
  FROM public.course_enrollments e
  JOIN public.courses c ON c.id = e.course_id
 WHERE e.completed IS TRUE AND c.has_certificate
   AND NOT EXISTS (SELECT 1 FROM public.certificates x
                    WHERE x.user_id = e.user_id AND x.course_id = e.course_id);
