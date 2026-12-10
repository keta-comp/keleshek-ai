-- ============================================================================
-- Keleshek AI — Faza 2.5: AI Mentor suhbatlari, token hisobi, platform sozlamalari
--
-- Eski holat: suhbat tarixi faqat onboarding_profiles.interview_messages jsonb
-- ichida yashardi, alohida suhbatlar/token hisobi yo'q edi.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.conversations (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title           text NOT NULL DEFAULT 'Yangi suhbat',
  purpose         text NOT NULL DEFAULT 'mentor'
                    CHECK (purpose IN ('mentor','career_report','roadmap','onboarding_interview')),
  context         jsonb NOT NULL DEFAULT '{}'::jsonb,
  model           text,
  locale          text NOT NULL DEFAULT 'uz',
  status          text NOT NULL DEFAULT 'active' CHECK (status IN ('active','archived')),
  started_at      timestamptz NOT NULL DEFAULT now(),
  last_message_at timestamptz,
  updated_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS conversations_user_idx
  ON public.conversations (user_id, last_message_at DESC NULLS LAST);

CREATE TABLE IF NOT EXISTS public.chat_messages (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id  uuid NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  role             text NOT NULL CHECK (role IN ('user','assistant','system')),
  content          text NOT NULL,
  content_format   text NOT NULL DEFAULT 'markdown' CHECK (content_format IN ('markdown','plain')),
  model            text,
  prompt_tokens    integer CHECK (prompt_tokens IS NULL OR prompt_tokens >= 0),
  completion_tokens integer CHECK (completion_tokens IS NULL OR completion_tokens >= 0),
  latency_ms       integer CHECK (latency_ms IS NULL OR latency_ms >= 0),
  created_at       timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS chat_messages_conversation_idx
  ON public.chat_messages (conversation_id, created_at);

-- --------------------------------------------------------- AI ishlatish hisobi
CREATE TABLE IF NOT EXISTS public.ai_usage (
  id                 bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id            uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  function_name      text NOT NULL,
  model              text,
  status             text NOT NULL CHECK (status IN ('ok','rate_limited','unconfigured','error')),
  error_code         text,
  prompt_tokens      integer NOT NULL DEFAULT 0 CHECK (prompt_tokens >= 0),
  completion_tokens  integer NOT NULL DEFAULT 0 CHECK (completion_tokens >= 0),
  total_tokens       integer GENERATED ALWAYS AS (prompt_tokens + completion_tokens) STORED,
  latency_ms         integer,
  created_at         timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS ai_usage_user_time_idx ON public.ai_usage (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS ai_usage_created_idx  ON public.ai_usage (created_at DESC);

ALTER TABLE public.ai_usage ENABLE ROW LEVEL SECURITY;
-- Hisob — faqat xizmat (service role) yozadi, admin o'qiydi.
CREATE POLICY "ai_usage_read_admin" ON public.ai_usage
  FOR SELECT TO authenticated USING (public.is_admin());

-- ------------------------------------------------------------- platform sozlari
CREATE TABLE IF NOT EXISTS public.platform_settings (
  key         text PRIMARY KEY,
  value       jsonb NOT NULL,
  description text,
  is_public   boolean NOT NULL DEFAULT false,
  updated_by  uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at  timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "platform_settings_read_public" ON public.platform_settings
  FOR SELECT TO anon, authenticated USING (is_public);
CREATE POLICY "platform_settings_read_admin" ON public.platform_settings
  FOR SELECT TO authenticated USING (public.is_admin());
CREATE POLICY "platform_settings_write_admin" ON public.platform_settings
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- AI sozlamalari uchun boshlang'ich qiymatlar (kalitlar bu yerda EMAS —
-- maxfiy kalitlar faqat Edge Function environment'ida saqlanadi).
INSERT INTO public.platform_settings (key, value, description, is_public) VALUES
  ('ai.provider',        '{"value": "gemini"}',            'Faol AI provayder', false),
  ('ai.model',           '{"value": "gemini-2.0-flash"}',  'Ishlatiladigan model', false),
  ('ai.daily_limit',     '{"value": 60}',                  'Bir foydalanuvchiga kunlik so''rovlar', false),
  ('ai.mentor_enabled',  '{"value": true}',                'AI Mentor yoqilganmi', true),
  ('ai.configured',      '{"value": false}',               'Edge function kalit tekshiruvi natijasi', true)
ON CONFLICT (key) DO NOTHING;

-- --------------------------------------------------------- rate limit yordamchisi
-- Edge function so''rovdan oldin qo''ng''iroq qiladi.
CREATE OR REPLACE FUNCTION public.ai_requests_today(p_user_id uuid, p_day date DEFAULT current_date)
RETURNS integer
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT count(*)::int
    FROM public.ai_usage
   WHERE user_id = p_user_id
     AND status = 'ok'
     AND created_at::date = p_day;
$$;

CREATE OR REPLACE FUNCTION public.ai_rate_limit_remaining(p_user_id uuid)
RETURNS integer
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT greatest(
    coalesce((value->>'value')::int, 60) - public.ai_requests_today(p_user_id),
    0
  )
    FROM public.platform_settings
   WHERE key = 'ai.daily_limit';
$$;

REVOKE ALL ON FUNCTION public.ai_requests_today(uuid, date) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.ai_rate_limit_remaining(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.ai_requests_today(uuid, date) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.ai_rate_limit_remaining(uuid) TO authenticated, service_role;

-- ------------------------------------------------------------------------- RLS
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "conversations_own" ON public.conversations
  FOR ALL TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE POLICY "chat_messages_own" ON public.chat_messages
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.conversations c WHERE c.id = conversation_id AND c.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.conversations c WHERE c.id = conversation_id AND c.user_id = auth.uid()));

DROP TRIGGER IF EXISTS conversations_set_updated_at ON public.conversations;
CREATE TRIGGER conversations_set_updated_at BEFORE UPDATE ON public.conversations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Suhbat xabari kelganda oxirgi vaqtni yangilash.
CREATE OR REPLACE FUNCTION public.touch_conversation_activity()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
BEGIN
  UPDATE public.conversations
     SET last_message_at = NEW.created_at,
         updated_at = NEW.created_at
   WHERE id = NEW.conversation_id;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS chat_messages_touch_conversation ON public.chat_messages;
CREATE TRIGGER chat_messages_touch_conversation
  AFTER INSERT ON public.chat_messages
  FOR EACH ROW EXECUTE FUNCTION public.touch_conversation_activity();
