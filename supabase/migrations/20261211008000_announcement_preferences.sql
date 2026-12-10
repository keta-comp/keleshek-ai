-- =====================================================================
-- Bildirishnoma tanlamalari haqiqatan ishlatiladi
--
-- Muammo: `notification_preferences` jadvali Sozlamalar → Bildirishnomalar
-- sahifasidan yozilardi, lekin uni hech kim oʻqimas edi. Admin eʼloni
-- (`admin_announce` → `notify_users`) bloklangan va oʻzini hisobga
-- olmasdan, «Aksiyalar va chegirmalar»ni oʻchirib qoʻygan foydalanuvchiga
-- ham borar edi.
--
-- Yechim: filtr `notify_users` ichida — qabul qiluvchilar roʻyxati mijozga
-- qaytarilmaydi, sanash serverda boʻladi.
--
-- Qaysi turlar filtrlanadi:
--   * `announcement` — marketing/xabar turkumi, «offers» tanlamasiga bogʻliq.
--     Tanlama qatori boʻlmasa yoki kalit boʻlmasa — yuboriladi (opt-in emas,
--     odati saqlanadi); faqat ochiq «false» deb belgilangan foydalanuvchi
--     chiqarib tashlanadi.
--   * `welcome`, `payment`, `course`, `lesson`, `roadmap`, `system` —
--     tranksizional: ular foydalanuvchining own datasidan generatsiya qilinadi
--     (yozuv, toʻlov, bosqich). Oʻchirish huquqdan emas, xabardorlikdan
--     mahrum qiladi, shuning uchun filtrlanmaydi.
--
-- `admin_announce` endi qancha kishi tanlama tufayli chiqarib tashlanganini
-- ham qaytaradi — admin «hammaga yetib bordi» deb notoʻgʻri xulosa qilmasin.
-- =====================================================================

CREATE OR REPLACE FUNCTION public.notification_allowed(p_user uuid, p_kind text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  -- Boshqaning tanlamasini oʻqish RLS ostida, shuning uchun SECURITY DEFINER:
  -- funksiya faqat boolean qaytaradi, qiymat ochilmaydi.
  SELECT CASE p_kind
    WHEN 'announcement' THEN
      coalesce((SELECT lower(np.prefs ->> 'offers')
                  FROM public.notification_preferences np
                 WHERE np.user_id = p_user), 'true') <> 'false'
    ELSE true
  END;
$$;

REVOKE ALL ON FUNCTION public.notification_allowed(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.notification_allowed(uuid, text) TO anon, authenticated, service_role;

COMMENT ON FUNCTION public.notification_allowed(uuid, text) IS
  'Tranksizional turlar doim oʻtadi; announcement uchun «offers» tanlamasi ochiq false boʻlsa — yoʻq';

-- -------------------------------------------------- notify_users: filtr qoʻshiladi
CREATE OR REPLACE FUNCTION public.notify_users(
  p_user_ids uuid[],
  p_kind text,
  p_title text,
  p_body text DEFAULT NULL,
  p_action_url text DEFAULT NULL
)
RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_count integer;
BEGIN
  PERFORM public.require_admin('announce');
  IF p_kind NOT IN ('welcome','roadmap','course','lesson','announcement','payment','system') THEN
    RAISE EXCEPTION 'Nomaʼlum bildirishnoma turi: %', p_kind USING ERRCODE = '22023';
  END IF;
  IF nullif(trim(coalesce(p_title, '')), '') IS NULL THEN
    RAISE EXCEPTION 'Sarlavha bo''sh bo''lmasin' USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.notifications (user_id, kind, title, body, action_url)
  SELECT u, p_kind, left(trim(p_title), 160),
         left(nullif(trim(coalesce(p_body, '')), ''), 2000), p_action_url
    FROM unnest(coalesce(p_user_ids, '{}'::uuid[])) AS u
   WHERE EXISTS (SELECT 1 FROM public.profiles pr WHERE pr.id = u AND pr.is_active)
     AND u <> auth.uid()
     AND public.notification_allowed(u, p_kind);

  GET DIAGNOSTICS v_count = ROW_COUNT;
  PERFORM public.log_admin_action('notify_users', 'notification', NULL,
    jsonb_build_object('kind', p_kind, 'title', p_title, 'sent', v_count));
  RETURN v_count;
END;
$$;

REVOKE ALL ON FUNCTION public.notify_users(uuid[], text, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.notify_users(uuid[], text, text, text, text) TO authenticated, service_role;

-- -------------------------------------------------- admin_announce: hisob qoʻshiladi
CREATE OR REPLACE FUNCTION public.admin_announce(
  p_title text,
  p_body text,
  p_scope text DEFAULT 'all'
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_ids uuid[];
  v_sent integer;
  v_optout integer := 0;
BEGIN
  PERFORM public.require_admin('announce');
  IF p_scope NOT IN ('all','students','teachers','mentors','parents') THEN
    RAISE EXCEPTION 'Nomaʼlum qamrov: %', p_scope USING ERRCODE = '22023';
  END IF;

  SELECT array_agg(id) INTO v_ids
    FROM public.profiles
   WHERE is_active
     AND (p_scope = 'all' OR role = CASE p_scope
             WHEN 'students' THEN 'student'
             WHEN 'teachers' THEN 'teacher'
             WHEN 'mentors'  THEN 'mentor'
             ELSE 'parent' END);

  IF v_ids IS NULL OR array_length(v_ids, 1) IS NULL THEN
    RETURN jsonb_build_object('sent', 0, 'scope', p_scope, 'opted_out', 0, 'note', 'mos foydalanuvchi topilmadi');
  END IF;

  -- Sanash ham serverda: mijoz qancha kishi chiqarib tashlanganini oʻzi
  -- hisoblab bermaydi (aks holda raqamlar bilan oʻynash oson boʻlardi).
  SELECT count(*) INTO v_optout
    FROM unnest(v_ids) AS u
    JOIN public.notification_preferences np ON np.user_id = u
   WHERE lower(coalesce(np.prefs ->> 'offers', 'true')) = 'false';

  v_sent := public.notify_users(v_ids, 'announcement', p_title, p_body, NULL);
  PERFORM public.log_admin_action('announce', 'notification', NULL,
    jsonb_build_object('scope', p_scope, 'sent', v_sent, 'opted_out', v_optout, 'title', p_title));
  RETURN jsonb_build_object('sent', v_sent, 'scope', p_scope, 'opted_out', v_optout);
END;
$$;

REVOKE ALL ON FUNCTION public.admin_announce(text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_announce(text, text, text) TO authenticated, service_role;

COMMENT ON TABLE public.notification_preferences IS
  'Foydalanuvchi tanlamalari; «offers» kaliti admin eʼlonlarini (kind=announcement) filtrlaydi';
