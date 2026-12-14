-- ============================================================================
-- Xato hisoboti — hisobga kirmagan foydalanuvchi uchun ham
--
-- Muammo: `submit_feedback` `auth.uid()`siz ishlamaydi, `feedback_messages
-- .user_id` esa NOT NULL. Sahifasi chiragan odamlarning aksariyati aynan
-- mehmon (landing, test) — demak «Muammani yuborish» tugmasi ularga har
-- doim «tizimga kirish kerak» deb qaytardi. Bunday tugma bezakdir.
--
-- Yechim: alohida funksiya — faqat ilovaning O'ZI yasadigan matnli xato
-- hisoboti uchun. Erkin matn («fikr», «tavsiya») avvalgidek kirishni
-- talab qiladi, chunki spam xavfi shu yerda boshlanadi.
--
-- Xavfsizlik qoidalari:
--   * `kind` funksiya ichida qattiq 'xato' — mijoz tur tanlay olmaydi.
--   * matn 10..2000 belgi; qurilma kaliti `^[A-Za-z0-9_-]{8,64}$`.
--   * bir qurilmadan soatiga 3 ta; bir qurilmadan 24 soatda takrorlangan
--     matn rad etiladi; butun platforma bo'yicha 24 soatda 300 tadan ko'p
--     mehmon hisoboti kirmaydi — inbox shapaxda o'lmaydi.
--   * anon uchun INSERT siyosati YO'Q: yozuv faqat SECURITY DEFINER
--     funksiyasi orqali o'tadi, `status`/`admin_reply` mijozdan kelmaydi.
--   * qator hisobsiz bo'lsa (`user_id IS NULL`) «Mehmon» deb ko'rinadi —
--     uni hech qanday profile bilan bog'lab bo'lmaydi.
-- ============================================================================
BEGIN;

ALTER TABLE public.feedback_messages ALTER COLUMN user_id DROP NOT NULL;

ALTER TABLE public.feedback_messages
  ADD COLUMN IF NOT EXISTS device_id text;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conrelid = 'public.feedback_messages'::regclass
       AND conname = 'feedback_device_id_shape'
  ) THEN
    ALTER TABLE public.feedback_messages
      ADD CONSTRAINT feedback_device_id_shape
      CHECK (device_id IS NULL OR device_id ~ '^[A-Za-z0-9_-]{8,64}$');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conrelid = 'public.feedback_messages'::regclass
       AND conname = 'feedback_guest_is_error_only'
  ) THEN
    ALTER TABLE public.feedback_messages
      ADD CONSTRAINT feedback_guest_is_error_only
      CHECK (user_id IS NOT NULL OR kind = 'xato');
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS feedback_messages_device_idx
  ON public.feedback_messages (device_id, created_at DESC)
  WHERE device_id IS NOT NULL;

-- -------------------------------------------------------------------------
-- 1. mehmon xato hisobotini qabul qilish
-- Xatolar `error` maydoni bilan qaytadi (EXCEPTION emas): interfeys ularni
-- tilga tarjima qila olsin. Kirgan foydalanuvchi oddiy yo'lga uzatiladi —
-- uning chegaralari (soatiga 5 ta, 24 soatlik takror) o'sha yerda.
-- -------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.submit_error_report(
  p_message text,
  p_page text DEFAULT NULL,
  p_device text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid  uuid := auth.uid();
  v_text text := btrim(coalesce(p_message, ''));
  v_page text := nullif(left(btrim(coalesce(p_page, '')), 200), '');
  v_dev  text := lower(btrim(coalesce(p_device, '')));
  v_id   uuid;
BEGIN
  IF char_length(v_text) < 10 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'too_short');
  END IF;
  IF char_length(v_text) > 2000 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'too_long');
  END IF;

  IF v_uid IS NOT NULL THEN
    RETURN public.submit_feedback('xato', v_text, v_page);
  END IF;

  IF v_dev !~ '^[a-z0-9_-]{8,64}$' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'bad_device');
  END IF;

  IF (
    SELECT count(*) FROM public.feedback_messages
     WHERE device_id = v_dev AND created_at > now() - interval '1 hour'
  ) >= 3 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'rate_limited');
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.feedback_messages
     WHERE device_id = v_dev AND message = v_text
       AND created_at > now() - interval '24 hours'
  ) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'duplicate');
  END IF;

  IF (
    SELECT count(*) FROM public.feedback_messages
     WHERE user_id IS NULL AND created_at > now() - interval '24 hours'
  ) >= 300 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'rate_limited');
  END IF;

  INSERT INTO public.feedback_messages (user_id, kind, message, page_path, device_id)
  VALUES (NULL, 'xato', v_text, v_page, v_dev)
  RETURNING id INTO v_id;

  RETURN jsonb_build_object('ok', true, 'id', v_id);
END;
$$;

REVOKE ALL ON FUNCTION public.submit_error_report(text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_error_report(text, text, text) TO anon, authenticated, service_role;

COMMENT ON TABLE public.feedback_messages IS
  'Foydalanuvchi fikr va tavsiyalari. user_id NULL — mehmonning xato hisoboti (faqat kind = xato).';
COMMENT ON COLUMN public.feedback_messages.device_id IS
  'Mehmon qurilmasining brauzerda generatsiya qilingan kaliti; foydalanuvchi identifikatori EMAS.';
COMMENT ON FUNCTION public.submit_error_report(text, text, text) IS
  'Chirash sahifasi hisoboti: kirgan foydalanuvchi submit_feedbackga uzatiladi, mehmon uchun qurilma bo''yicha soatiga 3 ta va kuniga 300 ta chegara.';

COMMIT;
