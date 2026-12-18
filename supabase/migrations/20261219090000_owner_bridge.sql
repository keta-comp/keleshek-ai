-- 20261219090000_owner_bridge.sql
-- ---------------------------------------------------------------------------
-- OWNER → QODER ko'prigi: botga yozilgan topshiriq bazada saqlanadi.
--
-- Muammo (o'lchanagan, 18.12): `@keleshekai_bot` PROD'da WEBHOOK orqali
-- ishlaydi (edge `telegram-bot`), Telegram esa webhook turgan botda
-- `getUpdates`ni BO'SH qaytaradi (tekshirildi: count=0). Shu sabab owner
-- botga yozgan xabar hech qayerda qolmaydi — uni o'qishning yagona yo'li
-- webhook'ni bir necha soniyaga buzib tashlash edi, bu esa jonli talaba
-- eslatmalarini risk ostiga qo'yadi.
--
-- Yechim: webhook O'ZGARMAINI (talaba oqimi sinmaydi). Edge funksiya loyiha
-- egasining buyruq bo'lmagan matnini `owner_messages` jadvaliga yozadi va
-- «qabul qilindi» deb javob beradi. Qoder tomoni shu jadvalni service_role
-- orqali o'qiydi (scripts/owner-bridge.mjs), bajarilgach belgilaydi va
-- natijani bot orqali qaytarib yuboradi.
--
-- Xavfsizlik chegarasi:
--   * RLS yoqilgan va BIRORTA SIYOSAT YO'Q ⇒ anon/authenticated hech qanday
--     qatorni ko'rolmaydi, qo'sha olmaydi (siyosat yo'qligi = rad etish).
--   * Yozish/o'qish/yangilash faqat service_role (edge funksiya va ko'prik
--     skripti) orqali. Yangi funksiya nomlari `verify:grants` allowlist'iga
--     KIRMAYDI — mehmonga umulan ochilmaydi.
--   * Matn shaxsiy yozishma: `text` uzunligi CHECK bilan 4000 belgiga
--     qisqartirilgan (jadvallar cheksiz o'smasin).
--
-- Halollik: jadval faqat haqiqiy kelgan xabarlarni saqlaydi; tizim o'zi
-- hech qanday topshiriq uydirmaydi va bajarilgan deb belgilamaydi —
-- `handled_at` faqat Qoder ish tugagach yoziladi.
-- ---------------------------------------------------------------------------

BEGIN;

CREATE TABLE IF NOT EXISTS public.owner_messages (
  id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  telegram_id  bigint NOT NULL,
  username     text,
  text         text   NOT NULL CHECK (char_length(text) BETWEEN 1 AND 4000),
  created_at   timestamptz NOT NULL DEFAULT now(),
  handled_at   timestamptz,
  reply        text CHECK (reply IS NULL OR char_length(reply) <= 4000)
);

COMMENT ON TABLE public.owner_messages IS
  'Loyiha egasining Telegram orqali yuborgan topshiriqlari (Qoder ko''prigi). Faqat service_role.';
COMMENT ON COLUMN public.owner_messages.handled_at IS
  'NULL — kutilmoqda; Qoder ishni tugatgach yoziladi. Siyosat emas, holat.';
COMMENT ON COLUMN public.owner_messages.reply IS
  'Bajarilgandan keyin ownerga qaytarilgan xabarning qisqacha matni (audit izi).';

CREATE INDEX IF NOT EXISTS owner_messages_pending_idx
  ON public.owner_messages (id) WHERE handled_at IS NULL;

ALTER TABLE public.owner_messages ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.owner_messages FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.owner_messages TO service_role;

-- ============================================================ yozish (webhook)
CREATE OR REPLACE FUNCTION public.owner_message_ingest(
  p_telegram_id bigint,
  p_username    text,
  p_text        text
)
RETURNS bigint
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $fn$
DECLARE
  v_id bigint;
  v_text text := btrim(coalesce(p_text, ''));
BEGIN
  IF p_telegram_id IS NULL OR v_text = '' THEN
    RETURN NULL;
  END IF;
  INSERT INTO public.owner_messages (telegram_id, username, text)
       VALUES (p_telegram_id, nullif(btrim(coalesce(p_username, '')), ''), left(v_text, 4000))
    RETURNING id INTO v_id;
  RETURN v_id;
END;
$fn$;

REVOKE ALL ON FUNCTION public.owner_message_ingest(bigint, text, text) FROM PUBLIC, anon, authenticated;

-- ============================================================ o'qish (ko'prik)
CREATE OR REPLACE FUNCTION public.owner_messages_pending(p_limit int DEFAULT 20)
RETURNS TABLE (
  id bigint,
  text text,
  username text,
  created_at timestamptz,
  waiting_sec integer
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $fn$
  SELECT m.id,
         m.text,
         m.username,
         m.created_at,
         greatest(0, floor(extract(epoch FROM (now() - m.created_at)))::int)
       FROM public.owner_messages m
      WHERE m.handled_at IS NULL
      ORDER BY m.id
      LIMIT greatest(1, least(coalesce(p_limit, 20), 100));
$fn$;

REVOKE ALL ON FUNCTION public.owner_messages_pending(int) FROM PUBLIC, anon, authenticated;

-- ==================================================== bajarildi deb belgilash
CREATE OR REPLACE FUNCTION public.owner_message_done(
  p_id    bigint,
  p_reply text DEFAULT NULL
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $fn$
BEGIN
  UPDATE public.owner_messages
     SET handled_at = now(),
         reply = coalesce(left(nullif(btrim(coalesce(p_reply, '')), ''), 4000), reply)
   WHERE id = p_id
     AND handled_at IS NULL;
  RETURN FOUND;
END;
$fn$;

REVOKE ALL ON FUNCTION public.owner_message_done(bigint, text) FROM PUBLIC, anon, authenticated;

COMMIT;
