-- ============================================================================
-- Keleshek AI — Faza 2.6: Bildirishnomalar, to'lovlar, faoliyat jurnali
-- ============================================================================

-- ------------------------------------------------------------ notifications
CREATE TABLE IF NOT EXISTS public.notifications (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  kind        text NOT NULL CHECK (kind IN
                ('welcome','roadmap','course','lesson','announcement','payment','system')),
  title       text NOT NULL,
  body        text,
  action_url  text,
  icon        text,
  is_read     boolean NOT NULL DEFAULT false,
  read_at     timestamptz,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS notifications_user_unread_idx
  ON public.notifications (user_id, is_read, created_at DESC);

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "notifications_own_select" ON public.notifications
  FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "notifications_own_insert" ON public.notifications
  FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid() OR public.is_admin());
CREATE POLICY "notifications_own_update" ON public.notifications
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid() AND is_read = true);
CREATE POLICY "notifications_own_delete" ON public.notifications
  FOR DELETE TO authenticated USING (user_id = auth.uid());

-- Xabar yuborish yordamchisi (admin e'lonlari bitta chaqiruv bilan).
CREATE OR REPLACE FUNCTION public.notify_users(
  p_user_ids uuid[],
  p_kind text,
  p_title text,
  p_body text DEFAULT NULL,
  p_action_url text DEFAULT NULL
)
RETURNS integer
LANGUAGE sql SECURITY DEFINER SET search_path = public, pg_temp AS $$
  WITH inserted AS (
    INSERT INTO public.notifications (user_id, kind, title, body, action_url)
    SELECT u, p_kind, p_title, p_body, p_action_url
      FROM unnest(p_user_ids) AS u
    RETURNING 1
  )
  SELECT count(*)::int FROM inserted;
$$;

CREATE OR REPLACE FUNCTION public.notify_all_users(
  p_kind text,
  p_title text,
  p_body text DEFAULT NULL,
  p_action_url text DEFAULT NULL
)
RETURNS integer
LANGUAGE sql SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT public.notify_users(
    ARRAY(SELECT id FROM public.profiles),
    p_kind, p_title, p_body, p_action_url
  );
$$;

REVOKE ALL ON FUNCTION public.notify_users(uuid[], text, text, text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.notify_all_users(text, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.notify_users(uuid[], text, text, text, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.notify_all_users(text, text, text, text) TO authenticated, service_role;

-- ---------------------------------------------------------------- payments
-- Haqiqiy to'lov provayderi (Payme/Click) ulanmaguncha status 'test' da
-- qoladi va hech qanday pullik kirish ochilmaydi.
CREATE TABLE IF NOT EXISTS public.payments (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  course_id         uuid REFERENCES public.courses(id) ON DELETE SET NULL,
  enrollment_id     uuid REFERENCES public.course_enrollments(id) ON DELETE SET NULL,
  amount            integer NOT NULL CHECK (amount >= 0),
  currency          text NOT NULL DEFAULT 'UZS' CHECK (currency IN ('UZS','USD','EUR')),
  provider          text NOT NULL DEFAULT 'test'
                      CHECK (provider IN ('test','payme','click','uzum','manual')),
  provider_payment_id text,
  status            text NOT NULL DEFAULT 'pending'
                      CHECK (status IN ('pending','authorized','captured','failed','refunded','cancelled')),
  is_test           boolean NOT NULL DEFAULT true,
  verified_at       timestamptz,
  verified_by       uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  failure_reason    text,
  metadata          jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now(),
  -- Tasdiqlangan to'lov provayder ID'sisiz "captured" bo'la olmaydi.
  CHECK (status <> 'captured' OR provider_payment_id IS NOT NULL OR provider = 'manual')
);

CREATE INDEX IF NOT EXISTS payments_user_idx ON public.payments (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS payments_status_idx ON public.payments (status, provider);
CREATE UNIQUE INDEX IF NOT EXISTS payments_provider_unique
  ON public.payments (provider, provider_payment_id) WHERE provider_payment_id IS NOT NULL;

ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "payments_select_own_or_admin" ON public.payments
  FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.is_admin());
CREATE POLICY "payments_insert_own" ON public.payments
  FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
-- Statusni faqat backend (service role) yoki admin o'zgartiradi.
CREATE POLICY "payments_update_admin" ON public.payments
  FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP TRIGGER IF EXISTS payments_set_updated_at ON public.payments;
CREATE TRIGGER payments_set_updated_at BEFORE UPDATE ON public.payments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------- activity_logs
CREATE TABLE IF NOT EXISTS public.activity_logs (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  actor_id    uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  action      text NOT NULL,
  entity_type text,
  entity_id   uuid,
  ip_address  inet,
  user_agent  text,
  metadata    jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS activity_logs_actor_idx ON public.activity_logs (actor_id, created_at DESC);
CREATE INDEX IF NOT EXISTS activity_logs_entity_idx ON public.activity_logs (entity_type, entity_id);
CREATE INDEX IF NOT EXISTS activity_logs_time_idx ON public.activity_logs (created_at DESC);

ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

-- Jurnal — faqat admin o'qiydi; yozuvni backend qiladi.
CREATE POLICY "activity_logs_read_admin" ON public.activity_logs
  FOR SELECT TO authenticated USING (public.is_admin());
CREATE POLICY "activity_logs_insert_admin" ON public.activity_logs
  FOR INSERT TO authenticated WITH CHECK (public.is_admin());

-- --------------------------------------------- bildirishnoma tanlamalari
-- Sozlamalar > Bildirishnomalar sahifasi shu yozuvga yozadi.
CREATE TABLE IF NOT EXISTS public.notification_preferences (
  user_id    uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  prefs      jsonb NOT NULL DEFAULT '{"new_mentors":true,"test_results":true,"university_news":false,"ai_tips":true,"offers":false}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.notification_preferences ENABLE ROW LEVEL SECURITY;

CREATE POLICY "notif_prefs_select_own" ON public.notification_preferences
  FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "notif_prefs_upsert_own" ON public.notification_preferences
  FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "notif_prefs_update_own" ON public.notification_preferences
  FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
