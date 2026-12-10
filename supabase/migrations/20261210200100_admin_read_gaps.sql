-- ============================================================================
-- Faza 7 (davomi): admin ro'yxatlari uchun o'qish ruxsati + email ko'rsatish
-- ============================================================================
-- Admin paneli bildirishnomalar va foydalanuvchi ro'yxatini ko'rishi kerak,
-- ammo 20261209100500 migratsiyasida notifications faqat egasiga ochiq edi.
-- E'lonni yuborish (notify_users) allaqachon admin uchun ochiq edi — natijani
-- ko'rish uchun SELECT/DELETE siyosati kerak.

DROP POLICY IF EXISTS "notifications_admin_select" ON public.notifications;
CREATE POLICY "notifications_admin_select" ON public.notifications
  FOR SELECT TO authenticated USING (public.is_admin());

-- Spam/xato xabarni olib tashlash imkoni (o'chirish — moderator amali).
DROP POLICY IF EXISTS "notifications_admin_delete" ON public.notifications;
CREATE POLICY "notifications_admin_delete" ON public.notifications
  FOR DELETE TO authenticated USING (public.is_admin());

-- ---------------------------------------------------------------- email ko'rsatish
-- Email `profiles`da emas, GoTrue'ning auth.users jadvalida. Admin paneli
-- foydalanuvchini aniq tanishi kerak (bir xil ismlar bo'ladi), shuning uchun
-- bitta qator uchun email so'raladi — ro'yxatga ommaviy tarqatilmaydi.
CREATE OR REPLACE FUNCTION public.admin_user_email(p_user_id uuid)
RETURNS text
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path = auth, public, pg_temp
AS $$
DECLARE
  v_email text;
BEGIN
  PERFORM public.require_admin('view');
  SELECT email INTO v_email FROM auth.users WHERE id = p_user_id;
  RETURN v_email;
END;
$$;

GRANT EXECUTE ON FUNCTION public.admin_user_email(uuid) TO authenticated, service_role;

-- Ro'yxatdagi har bir qator uchun alohida so'rov ketmasligi kerak: bir chaqiruvda
-- bir nechta hisobning emaili (faqat admin, so'rov egasi tekshiriladi).
--
-- qoida: ro'yxat `text` ko'rinishida (vergul bilan ajratilgan) keladi. Lokal
-- stack RPC argumetlarni JSON.stringify orqali uzatadi (local-stack/rest.mjs:331),
-- bu esa uuid[] uchun yaroqsiz — Postgres JSON massivini massivga ayirlamaydi.
CREATE OR REPLACE FUNCTION public.admin_user_emails(p_user_ids text)
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path = auth, public, pg_temp
AS $$
DECLARE
  v_ids uuid[];
  v jsonb;
BEGIN
  PERFORM public.require_admin('view');
  SELECT array_agg(x::uuid) INTO v_ids
    FROM unnest(string_to_array(coalesce(p_user_ids, ''), ',')) AS x
   WHERE nullif(trim(x), '') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$';

  IF v_ids IS NULL OR array_length(v_ids, 1) IS NULL THEN
    RETURN '{}'::jsonb;
  END IF;
  IF array_length(v_ids, 1) > 200 THEN
    RAISE EXCEPTION 'Bir so''rovda 200 tadan ko''p hisob so''ralmaydi' USING ERRCODE = '22023';
  END IF;

  SELECT coalesce(jsonb_object_agg(id, coalesce(email, '')), '{}'::jsonb) INTO v
    FROM auth.users
   WHERE id = ANY (v_ids);
  RETURN v;
END;
$$;

GRANT EXECUTE ON FUNCTION public.admin_user_emails(text) TO authenticated, service_role;
