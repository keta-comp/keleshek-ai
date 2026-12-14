-- ============================================================================
-- Fikr va tavsiyalar — foydalanuvchi murojaatlari
--
-- Muammo: o'quvchi va o'qituvchining platforma haqidagi fikri aytiladigan
-- joy yo'q edi. Tashqarida (Telegram, telefon) aytilsa, qayerda kelib qolishi
-- noma'lum.
--
-- Yechim: `feedback_messages` jadvali. Foydalanuvchi FAQAT o'z qatorini
-- yozadi va o'qiydi; holat (`status`) va javobni esa brauzer HECH QACHON
-- o'zgartira olmaydi — ularni faqat `require_admin('feedback_manage')`
-- orqali admin funksiya yozadi. Shuning uchun murojaat «qabul qilindi»
-- degani uni yozgan odam o'zi tasdiqlaganini anglatmaydi.
--
-- Xavfsizlik qoidalari:
--   * RLS yoqilgan, anon uchun birorta siyosat YO'Q (hammadan yashirin).
--   * INSERT siyosati `status = 'yangi'` va javob maydonlarining NULL
--     ligini talab qiladi — soxta «bajarildi» yozuvi kiritib bo'lmaydi.
--   * UPDATE/DELETE ruxsati `authenticated`ga berilmagan: admin yozuvi
--     SECURITY DEFINER funksiya orqali boradi va activity_logs'ga tushadi.
--   * Javob berilganda bildirishnoma yoziladi — foydalanuvchi sahifani
--     ochib turmasdan ham ko'radi.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.feedback_messages (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  kind        text NOT NULL CHECK (kind IN ('fikr','tavsiya','xato')),
  message     text NOT NULL CHECK (char_length(message) BETWEEN 10 AND 2000),
  -- Murojaat qaysi sahifadan yozilgani (yo'l, masalan /rejaim). Ma'lumot
  -- bazasidagi fakt, foydalanuvchi matniga aralashmaydi.
  page_path   text,
  status      text NOT NULL DEFAULT 'yangi'
    CHECK (status IN ('yangi','korildi','javob','yopilgan')),
  admin_reply text CHECK (admin_reply IS NULL OR char_length(admin_reply) <= 2000),
  replied_at  timestamptz,
  replied_by  uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS feedback_messages_user_idx
  ON public.feedback_messages (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS feedback_messages_status_idx
  ON public.feedback_messages (status, created_at DESC);

DROP TRIGGER IF EXISTS feedback_messages_set_updated_at ON public.feedback_messages;
CREATE TRIGGER feedback_messages_set_updated_at BEFORE UPDATE ON public.feedback_messages
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ------------------------------------------------------------------------- RLS
ALTER TABLE public.feedback_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "feedback_own_select" ON public.feedback_messages;
CREATE POLICY "feedback_own_select" ON public.feedback_messages
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "feedback_own_insert" ON public.feedback_messages;
CREATE POLICY "feedback_own_insert" ON public.feedback_messages
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND status = 'yangi'
    AND admin_reply IS NULL
    AND replied_at IS NULL
    AND replied_by IS NULL
  );

REVOKE ALL ON public.feedback_messages FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT ON public.feedback_messages TO authenticated;
GRANT ALL ON public.feedback_messages TO service_role;

COMMENT ON TABLE public.feedback_messages IS
  'Foydalanuvchi fikr va tavsiyalari. Holat va javobni faqat admin funksiyasi yozadi.';

-- ------------------------------------------------------ 1. murojaatni qabul qilish
-- Kutilgan xatolar EXCEPTION bilan emas, `error` maydoni bilan qaytadi:
-- interfeys ularni tilga tarjima qila olsin uchun.
CREATE OR REPLACE FUNCTION public.submit_feedback(
  p_kind text,
  p_message text,
  p_page text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid   uuid := auth.uid();
  v_kind  text := lower(btrim(coalesce(p_kind, '')));
  v_text  text := btrim(coalesce(p_message, ''));
  v_page  text := nullif(left(btrim(coalesce(p_page, '')), 200), '');
  v_id    uuid;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'signed_out');
  END IF;
  IF v_kind NOT IN ('fikr','tavsiya','xato') THEN
    RETURN jsonb_build_object('ok', false, 'error', 'bad_kind');
  END IF;
  IF char_length(v_text) < 10 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'too_short');
  END IF;
  IF char_length(v_text) > 2000 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'too_long');
  END IF;

  -- Bir soatda 5 ta — spam chegarasi. Chegara brauzerda emas, shu yerda.
  IF (
    SELECT count(*) FROM public.feedback_messages
     WHERE user_id = v_uid AND created_at > now() - interval '1 hour'
  ) >= 5 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'rate_limited');
  END IF;

  -- Xuddi shu matnni kuniga qayta-yuborish — tasodifiy ikki bosish.
  IF EXISTS (
    SELECT 1 FROM public.feedback_messages
     WHERE user_id = v_uid AND message = v_text
       AND created_at > now() - interval '24 hours'
  ) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'duplicate');
  END IF;

  INSERT INTO public.feedback_messages (user_id, kind, message, page_path)
  VALUES (v_uid, v_kind, v_text, v_page)
  RETURNING id INTO v_id;

  RETURN jsonb_build_object('ok', true, 'id', v_id);
END;
$$;

-- ------------------------------------------------------- 2. admin: huquq ro'yxati
-- `feedback_manage` adminlarda ham bor (eganning o'zi super_admin), lekin
-- jurnalga tushishi uchun auditable ro'yxatga qo'shiladi.
CREATE OR REPLACE FUNCTION public.is_auditable_admin_action(p_action text)
RETURNS boolean
LANGUAGE sql STABLE
AS $$
  SELECT p_action ~ '^[a-z][a-z0-9_]{2,63}$' AND (
    p_action IN (
      'announce', 'notify_users', 'user_activate', 'user_deactivate',
      'role_grant', 'role_revoke', 'user_delete', 'review_remove',
      'setting_write', 'teacher_verify', 'teacher_unverify',
      'owner_write', 'owner_insert', 'owner_delete', 'owner_console_accounts',
      'feedback_manage'
    )
    OR p_action LIKE 'course\_%' ESCAPE '\'
    OR p_action LIKE 'payment\_%' ESCAPE '\'
  );
$$;

CREATE OR REPLACE FUNCTION public.admin_can(p_action text)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT CASE
    WHEN p_action = 'owner_console' THEN public.is_platform_owner()
    WHEN public.is_super_admin() THEN true
    WHEN NOT public.is_admin() THEN false
    ELSE p_action IN (
      'view', 'moderate_course', 'catalog_write', 'question_write', 'category_write',
      'announce', 'review_moderate', 'export', 'feedback_manage'
    )
  END;
$$;

-- ------------------------------------------------------ 3. admin: ro'yxat va hisob
CREATE OR REPLACE FUNCTION public.admin_feedback_list(
  p_status text DEFAULT NULL,
  p_kind text DEFAULT NULL,
  p_q text DEFAULT NULL,
  p_limit integer DEFAULT 25,
  p_offset integer DEFAULT 0
)
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_status text := nullif(lower(btrim(coalesce(p_status, ''))), '');
  v_kind   text := nullif(lower(btrim(coalesce(p_kind, ''))), '');
  v_q      text := nullif(btrim(coalesce(p_q, '')), '');
  v_limit  integer := least(greatest(coalesce(p_limit, 25), 1), 100);
  v_offset integer := greatest(coalesce(p_offset, 0), 0);
  v_rows   jsonb;
  v_total  bigint;
  v_counts jsonb;
BEGIN
  PERFORM public.require_admin('feedback_manage');

  IF v_status IS NOT NULL AND v_status NOT IN ('yangi','korildi','javob','yopilgan') THEN
    v_status := NULL;
  END IF;
  IF v_kind IS NOT NULL AND v_kind NOT IN ('fikr','tavsiya','xato') THEN
    v_kind := NULL;
  END IF;

  SELECT count(*) INTO v_total
    FROM public.feedback_messages f
   WHERE (v_status IS NULL OR f.status = v_status)
     AND (v_kind   IS NULL OR f.kind   = v_kind)
     AND (v_q      IS NULL OR f.message ILIKE '%' || v_q || '%');

  -- `r.row` — butun qatorni emas, faqat obyektni yig'adi: `jsonb_agg(r)` yozil-
  -- sa har bir element `{row: …, created_at: …, id: …}` bo'lib qoladi.
  SELECT coalesce(jsonb_agg(r.row ORDER BY r.created_at DESC, r.id), '[]'::jsonb)
    INTO v_rows
    FROM (
      SELECT jsonb_build_object(
               'id', f.id,
               'user_id', f.user_id,
               'name', coalesce(nullif(btrim(p.full_name), ''), 'Foydalanuvchi'),
               'role', coalesce(p.role, 'student'),
               'kind', f.kind,
               'status', f.status,
               'message', f.message,
               'page_path', f.page_path,
               'admin_reply', f.admin_reply,
               'replied_at', f.replied_at,
               'created_at', f.created_at
             ) AS row,
             f.created_at,
             f.id
        FROM public.feedback_messages f
        LEFT JOIN public.profiles p ON p.id = f.user_id
       WHERE (v_status IS NULL OR f.status = v_status)
         AND (v_kind   IS NULL OR f.kind   = v_kind)
         AND (v_q      IS NULL OR f.message ILIKE '%' || v_q || '%')
       ORDER BY f.created_at DESC, f.id
       LIMIT v_limit OFFSET v_offset
    ) r;

  -- Filtrlardan mustaqil: har bir holatdagi haqiqiy sonlar. Holat yo'q bo'lsa
  -- 0 chiqadi — «son ko'rinmayapti» bilan «son 0» bir-biriga almashtirilmasin.
  SELECT jsonb_object_agg(s.st, s.cnt)
    INTO v_counts
    FROM (
      SELECT k.st, count(f.id)::bigint AS cnt
        FROM (VALUES ('yangi'), ('korildi'), ('javob'), ('yopilgan')) AS k(st)
        LEFT JOIN public.feedback_messages f ON f.status = k.st
       GROUP BY k.st
    ) s;

  RETURN jsonb_build_object(
    'rows', v_rows,
    'total', v_total,
    'counts', v_counts,
    'limit', v_limit,
    'offset', v_offset
  );
END;
$$;

-- ---------------------------------------------------- 4. admin: holat va javob
CREATE OR REPLACE FUNCTION public.admin_feedback_update(
  p_id uuid,
  p_status text,
  p_reply text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_row    public.feedback_messages%ROWTYPE;
  v_status text := lower(btrim(coalesce(p_status, '')));
  v_reply  text := nullif(btrim(coalesce(p_reply, '')), '');
  v_sent   integer := 0;
BEGIN
  PERFORM public.require_admin('feedback_manage');

  IF v_status NOT IN ('yangi','korildi','javob','yopilgan') THEN
    RETURN jsonb_build_object('ok', false, 'error', 'bad_status');
  END IF;
  IF v_reply IS NOT NULL AND char_length(v_reply) > 2000 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'too_long');
  END IF;

  SELECT * INTO v_row FROM public.feedback_messages WHERE id = p_id;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'not_found');
  END IF;

  -- Javob yangi yoki o'zgargan bo'lsa — xabar faqat shu payt yuboriladi
  -- (bir javobni saqlab turib 10 marta yubormaslik uchun).
  IF v_reply IS NOT NULL AND v_reply IS DISTINCT FROM v_row.admin_reply THEN
    INSERT INTO public.notifications (user_id, kind, title, body, action_url)
    SELECT v_row.user_id, 'system', 'Fikringizga javob berildi', left(v_reply, 300), '/fikr'
     WHERE EXISTS (
       SELECT 1 FROM public.profiles pr
        WHERE pr.id = v_row.user_id AND pr.is_active
     );
    GET DIAGNOSTICS v_sent = ROW_COUNT;
  END IF;

  UPDATE public.feedback_messages
     SET status      = v_status,
         admin_reply = v_reply,
         replied_at  = CASE WHEN v_reply IS NULL THEN NULL ELSE now() END,
         replied_by  = CASE WHEN v_reply IS NULL THEN NULL ELSE auth.uid() END
   WHERE id = p_id;

  PERFORM public.log_admin_action(
    'feedback_manage', 'feedback_message', p_id,
    jsonb_build_object('status', v_status, 'reply', left(coalesce(v_reply, ''), 200), 'notified', v_sent)
  );

  RETURN jsonb_build_object('ok', true, 'notified', v_sent);
END;
$$;

REVOKE ALL ON FUNCTION public.submit_feedback(text, text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_feedback_list(text, text, text, integer, integer) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_feedback_update(uuid, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_feedback(text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_feedback_list(text, text, text, integer, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_feedback_update(uuid, text, text) TO authenticated;

COMMENT ON FUNCTION public.submit_feedback(text, text, text) IS
  'Murojaatni qabul qiladi: tur/matn tekshiradi, bir soatda 5 ta, 24 soatda takrorlanuvchi matn rad etiladi';
COMMENT ON FUNCTION public.admin_feedback_update(uuid, text, text) IS
  'Holat va javobni faqat admin yozadi; javob o''zgarganda bildirishnoma qo''shadi';
