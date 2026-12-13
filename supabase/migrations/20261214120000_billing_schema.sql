-- 20261214120000_billing_schema.sql
-- ---------------------------------------------------------------------------
-- MONETIZATION 1-qadam: tariflar, obunalar, maktablar va «kim Premiumga
-- ega» yagona manbasi.
--
-- Nima uchun shu yerda: `payments` (20261209100500) allaqachon haqiqiy
-- to'lov niyati jadvali — integer UZS, holatlar, provayder ID'si va
-- noyoblik indeksi bor. Uni takrorlamaymiz; obuna/tarif/maktab qatlami
-- ustiga quriladi va `payments.id` orqali bog'lanadi.
--
-- Xavfsizlik modeli (klasterdagi boshqa migratsiyalar bilan bir xil):
--   * lokal stack bootstrap'ida anon/authenticated'ga ALL huquq berilgan,
--     shuning uchun ob'ekt imtiyozi chegarasi EMAS — RLS + funksiya ichidagi
--     tekshiruv chegaradir;
--   * mijoz hech qachon `status='active'` obuna yarata olmaydi: policies
--     faqat o'qishni ochadi, yozish faqat SECURITY DEFINER funksiyalarda;
--   * pul butun sonlarda (UZS) — float yo'q.
-- ---------------------------------------------------------------------------

-- ------------------------------------------------------- 1. rollar kengaytmasi
-- Maktab administratori va maktab o'qituvchisi — platforma roli, lekin
-- platforma admini EMAS (is_admin() ularni qamrab olmaydi).
ALTER TABLE public.user_roles DROP CONSTRAINT IF EXISTS user_roles_role_check;
ALTER TABLE public.user_roles ADD CONSTRAINT user_roles_role_check
  CHECK (role IN (
    'student', 'teacher', 'mentor', 'parent',
    'school_admin', 'school_teacher',
    'admin', 'super_admin'
  ));

ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_role_check;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_role_check
  CHECK (role IN (
    'student', 'teacher', 'mentor', 'parent',
    'school_admin', 'school_teacher',
    'admin', 'super_admin'
  ));

-- profiles.role akslanish tartibi (primary_role) — eng yuqoridan pastga.
CREATE OR REPLACE FUNCTION public.primary_role(p_user_id uuid)
RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT COALESCE(
    (SELECT r.role FROM (VALUES
      (1,'super_admin'),(2,'admin'),(3,'school_admin'),(4,'teacher'),
      (5,'school_teacher'),(6,'mentor'),(7,'parent'),(8,'student')
    ) AS r(prio, role)
     WHERE public.has_role(p_user_id, r.role)
     ORDER BY r.prio LIMIT 1),
    'student'
  );
$$;

-- Maktabga kirish yordamchilari: RLS policy'laridan chaqiriladi.
-- plpgsql tanlandi — LANGUAGE sql jismi yaratish paytida tekshiriladi va
-- school_members hali mavjud emas (policy'lar shu funksiyalarga bog'liq).
CREATE OR REPLACE FUNCTION public.school_role_of(p_user_id uuid)
RETURNS text
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_role text;
BEGIN
  SELECT m.role INTO v_role
    FROM public.school_members m
   WHERE m.user_id = p_user_id
   ORDER BY CASE m.role
              WHEN 'school_admin' THEN 1
              WHEN 'school_teacher' THEN 2
              ELSE 3 END
   LIMIT 1;
  RETURN v_role;
END;
$$;

CREATE OR REPLACE FUNCTION public.school_of(p_user_id uuid)
RETURNS uuid
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_school uuid;
BEGIN
  SELECT school_id INTO v_school FROM public.school_members WHERE user_id = p_user_id LIMIT 1;
  RETURN v_school;
END;
$$;

CREATE OR REPLACE FUNCTION public.is_school_admin()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT public.school_role_of(auth.uid()) = 'school_admin';
$$;

-- ---------------------------------------------------------- 2. subscription_plans
-- Tarif matnlarining kaliti: `code`. Nomlar i18n katalogida (uz asl matn),
-- shuning uchun bazada tarjima saqlanmaydi — owner kaa'ni jonli tuzatadi.
CREATE TABLE IF NOT EXISTS public.subscription_plans (
  code          text PRIMARY KEY CHECK (code ~ '^[a-z0-9_]{3,40}$'),
  kind          text NOT NULL CHECK (kind IN ('student', 'school')),
  amount_uzs    integer CHECK (amount_uzs IS NULL OR amount_uzs >= 0),
  -- 'contact' = narx kelishuv asosida (Enterprise): amount_uzs bo'lishi shart emas.
  price_mode    text NOT NULL DEFAULT 'fixed' CHECK (price_mode IN ('fixed', 'contact')),
  billing_period_days integer NOT NULL DEFAULT 30 CHECK (billing_period_days BETWEEN 1 AND 730),
  -- Maktab tariflari uchun: NULL = cheksiz (Enterprise).
  student_limit integer CHECK (student_limit IS NULL OR student_limit > 0),
  recommended   boolean NOT NULL DEFAULT false,
  is_active     boolean NOT NULL DEFAULT true,
  sort_order    integer NOT NULL DEFAULT 0,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now(),
  -- Kelishuv asosidagi tarifda son bo'lmasligi kerak, aksincha bo'lishi shart.
  CHECK (
    (price_mode = 'contact' AND amount_uzs IS NULL)
    OR (price_mode = 'fixed' AND amount_uzs IS NOT NULL)
  )
);

CREATE INDEX IF NOT EXISTS subscription_plans_kind_idx
  ON public.subscription_plans (kind, is_active, sort_order);

ALTER TABLE public.subscription_plans ENABLE ROW LEVEL SECURITY;

-- O'qish hamma uchun ochiq (narx sahifasi sessiyasiz ham ko'rsatiladi),
-- yozish faqat admin — va u ham REST orqali emas, funksiya orqali.
CREATE POLICY "subscription_plans_read" ON public.subscription_plans
  FOR SELECT TO anon, authenticated USING (is_active);

DROP TRIGGER IF EXISTS subscription_plans_set_updated_at ON public.subscription_plans;
CREATE TRIGGER subscription_plans_set_updated_at BEFORE UPDATE ON public.subscription_plans
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ------------------------------------------------------------- 3. school_accounts
CREATE TABLE IF NOT EXISTS public.school_accounts (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name          text NOT NULL CHECK (length(trim(name)) BETWEEN 2 AND 200),
  region        text,
  district      text,
  -- Rasmiy kod (maktab raqami) — bo'lsa noyob.
  external_code text,
  contact_name  text,
  contact_phone text,
  contact_email text,
  -- 'pending' = ariza, 'active' = faol mijoz, 'archived' = yopilgan.
  status        text NOT NULL DEFAULT 'pending'
                  CHECK (status IN ('pending', 'active', 'archived')),
  created_by    uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  note          text,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS school_accounts_code_key
  ON public.school_accounts (external_code) WHERE external_code IS NOT NULL AND external_code <> '';
CREATE INDEX IF NOT EXISTS school_accounts_status_idx ON public.school_accounts (status, created_at DESC);

ALTER TABLE public.school_accounts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "school_accounts_read_member" ON public.school_accounts
  FOR SELECT TO authenticated
  USING (
    public.is_admin()
    OR id = public.school_of(auth.uid())
    OR created_by = auth.uid()
  );

CREATE POLICY "school_accounts_insert_own_school" ON public.school_accounts
  FOR INSERT TO authenticated
  WITH CHECK (
    -- Arizani faqat tizimga kirgan odam qoldiradi; egasi keyin maktab
    -- a'zoligi orqali bog'lanadi (school_create RPC).
    created_by = auth.uid() OR public.is_admin()
  );

-- Statusni/himiya o'zgartirishni mijoz qila olmaydi: UPDATE policy yo'q →
-- REST'da 0 qator. Faqat funksiya (SECURITY DEFINER) yozadi.

DROP TRIGGER IF EXISTS school_accounts_set_updated_at ON public.school_accounts;
CREATE TRIGGER school_accounts_set_updated_at BEFORE UPDATE ON public.school_accounts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ------------------------------------------------------------- 4. school_classes
CREATE TABLE IF NOT EXISTS public.school_classes (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id   uuid NOT NULL REFERENCES public.school_accounts(id) ON DELETE CASCADE,
  name        text NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 80),
  grade       smallint CHECK (grade IS NULL OR grade BETWEEN 1 AND 12),
  created_by  uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS school_classes_name_key
  ON public.school_classes (school_id, lower(name));

ALTER TABLE public.school_classes ENABLE ROW LEVEL SECURITY;

-- Sinf — maktab ichidagi ma'lumot: faqat shu maktab admini/o'qituvchisi va
-- platforma admini ko'radi (boshqa maktablar ko'rmaydi).
CREATE POLICY "school_classes_read_school" ON public.school_classes
  FOR SELECT TO authenticated
  USING (
    public.is_admin()
    OR (public.school_role_of(auth.uid()) = 'school_admin' AND school_id = public.school_of(auth.uid()))
    OR (public.school_role_of(auth.uid()) = 'school_teacher' AND school_id = public.school_of(auth.uid()))
  );

-- ------------------------------------------------------------- 5. school_members
CREATE TABLE IF NOT EXISTS public.school_members (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id  uuid NOT NULL REFERENCES public.school_accounts(id) ON DELETE CASCADE,
  user_id    uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role       text NOT NULL CHECK (role IN ('school_admin', 'school_teacher', 'student')),
  class_id   uuid REFERENCES public.school_classes(id) ON DELETE SET NULL,
  added_by   uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  joined_at  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id)
);

CREATE INDEX IF NOT EXISTS school_members_school_idx
  ON public.school_members (school_id, role, joined_at DESC);

ALTER TABLE public.school_members ENABLE ROW LEVEL SECURITY;

-- UNIQUE(user_id) — «bitta o'quvchi, bitta maktab» = yagona huquq manbai.
-- Bu shuni kafolatlaydi: maktab litsenziyasi bor o'quvchidan 19 000 so'm
-- ikkinchi marta undirilmaydi (bizning biznes qoidamiz).

CREATE POLICY "school_members_read_school" ON public.school_members
  FOR SELECT TO authenticated
  USING (
    public.is_admin()
    OR user_id = auth.uid()
    OR (school_id = public.school_of(auth.uid())
        AND public.school_role_of(auth.uid()) IN ('school_admin', 'school_teacher'))
  );

-- ---------------------------------------------------------------- 6. subscriptions
CREATE TABLE IF NOT EXISTS public.subscriptions (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_code             text NOT NULL REFERENCES public.subscription_plans(code),
  -- Biri bo'lishi shart, ikkalasi birga bo'lmaydi: o'quvchi obunasi yoki maktab obunasi.
  user_id               uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  school_id             uuid REFERENCES public.school_accounts(id) ON DELETE CASCADE,
  status                text NOT NULL DEFAULT 'active'
                          CHECK (status IN ('trialing', 'active', 'past_due', 'canceled', 'expired')),
  current_period_start  timestamptz NOT NULL DEFAULT now(),
  current_period_end    timestamptz NOT NULL,
  cancel_at_period_end  boolean NOT NULL DEFAULT false,
  -- 'true' bo'lsa muddat tugaganda yangilanadi; provayder recurring ulangaguncha
  -- pullik yechilmaydi — holat 'past_due' bo'ladi (halol xatti-harakat).
  auto_renew            boolean NOT NULL DEFAULT true,
  created_payment_id    uuid REFERENCES public.payments(id) ON DELETE SET NULL,
  last_payment_id       uuid REFERENCES public.payments(id) ON DELETE SET NULL,
  -- Haqiqiy undirilgan summa (snapshot) — tarif keyin o'zgarsa ham qoladi.
  paid_amount_uzs       integer CHECK (paid_amount_uzs IS NULL OR paid_amount_uzs >= 0),
  -- "Muddat tugaydi" xabari bir marta yuborilganini belgilaydi.
  metadata_warnings     jsonb NOT NULL DEFAULT '{}'::jsonb,
  provider              text CHECK (provider IS NULL OR provider IN
                          ('test', 'payme', 'click', 'uzum', 'manual')),
  note                  text,
  created_at            timestamptz NOT NULL DEFAULT now(),
  updated_at            timestamptz NOT NULL DEFAULT now(),
  CHECK ((user_id IS NULL) <> (school_id IS NULL)),
  CHECK (current_period_end > current_period_start)
);

CREATE INDEX IF NOT EXISTS subscriptions_user_idx ON public.subscriptions (user_id, current_period_end DESC);
CREATE INDEX IF NOT EXISTS subscriptions_school_idx ON public.subscriptions (school_id, current_period_end DESC);
CREATE INDEX IF NOT EXISTS subscriptions_due_idx ON public.subscriptions (status, current_period_end)
  WHERE status IN ('active', 'trialing', 'past_due');

-- Bitta foydalanuvchi/bitta maktab uchun bir vaqtda bitta «tirik» obuna.
CREATE UNIQUE INDEX IF NOT EXISTS subscriptions_one_live_user
  ON public.subscriptions (user_id)
  WHERE user_id IS NOT NULL AND status IN ('trialing', 'active', 'past_due');
CREATE UNIQUE INDEX IF NOT EXISTS subscriptions_one_live_school
  ON public.subscriptions (school_id)
  WHERE school_id IS NOT NULL AND status IN ('trialing', 'active', 'past_due');

ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "subscriptions_read_own" ON public.subscriptions
  FOR SELECT TO authenticated
  USING (
    public.is_admin()
    OR user_id = auth.uid()
    OR (school_id IS NOT NULL AND school_id = public.school_of(auth.uid())
        AND public.school_role_of(auth.uid()) = 'school_admin')
  );

-- INSERT/UPDATE/DELETE policy'lar ATALMAYDI: obunani faqat funksiya yaratadi
-- (to'lov tasdig'idan keyin). Mijoz o'zini Premium qila olmasligi shu orqali
-- kafolatlanadi, UI tugmasi orqali emas.

DROP TRIGGER IF EXISTS subscriptions_set_updated_at ON public.subscriptions;
CREATE TRIGGER subscriptions_set_updated_at BEFORE UPDATE ON public.subscriptions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ------------------------------------------------- 7. Yagona huquq (entitlement)
-- «Premium» degani nima: yoki shaxsiy faol obuna, YOKI faol maktab obunasi
-- bo'lgan maktabning a'zosi. Manba qaytadi — UI «maktabingiz hisobidan» deb
-- ochiq yozishi uchun.
CREATE OR REPLACE FUNCTION public.user_entitlement(p_user_id uuid)
RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  WITH individual AS (
    SELECT s.id, s.plan_code, s.status, s.current_period_end, s.cancel_at_period_end,
           p.kind, p.amount_uzs
      FROM public.subscriptions s
      JOIN public.subscription_plans p ON p.code = s.plan_code
     WHERE s.user_id = p_user_id
       AND s.status IN ('trialing', 'active', 'past_due')
       AND s.current_period_end > now()
       AND p.kind = 'student'
     ORDER BY s.current_period_end DESC
     LIMIT 1
  ),
  school AS (
    SELECT sa.id AS school_id, sa.name, s.id AS subscription_id, s.plan_code,
           s.status, s.current_period_end
      FROM public.school_members m
      JOIN public.school_accounts sa ON sa.id = m.school_id AND sa.status = 'active'
      JOIN public.subscriptions s ON s.school_id = sa.id
      JOIN public.subscription_plans p ON p.code = s.plan_code
     WHERE m.user_id = p_user_id
       AND m.role IN ('student', 'school_teacher', 'school_admin')
       AND s.status IN ('trialing', 'active', 'past_due')
       AND s.current_period_end > now()
       AND p.kind = 'school'
     ORDER BY s.current_period_end DESC
     LIMIT 1
  )
  SELECT jsonb_build_object(
    'tier', CASE WHEN i.id IS NOT NULL THEN 'premium'
                 WHEN sc.subscription_id IS NOT NULL THEN 'premium'
                 ELSE 'free' END,
    'source', CASE WHEN i.id IS NOT NULL THEN 'individual'
                   WHEN sc.subscription_id IS NOT NULL THEN 'school'
                   ELSE 'none' END,
    'plan_code', coalesce(i.plan_code, sc.plan_code),
    'subscription_id', coalesce(i.id, sc.subscription_id),
    'status', coalesce(i.status, sc.status),
    'expires_at', coalesce(i.current_period_end, sc.current_period_end),
    'cancel_at_period_end', coalesce(i.cancel_at_period_end, false),
    'amount_uzs', i.amount_uzs,
    'school_id', sc.school_id,
    'school_name', sc.name
  )
  FROM (SELECT 1) d
  LEFT JOIN individual i ON true
  LEFT JOIN school sc ON true;
$$;

CREATE OR REPLACE FUNCTION public.has_premium()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT coalesce((public.user_entitlement(auth.uid()) ->> 'tier') = 'premium', false);
$$;

CREATE OR REPLACE FUNCTION public.has_premium(p_user_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT coalesce((public.user_entitlement(p_user_id) ->> 'tier') = 'premium', false);
$$;

REVOKE ALL ON FUNCTION public.user_entitlement(uuid)     FROM PUBLIC;
REVOKE ALL ON FUNCTION public.has_premium()              FROM PUBLIC;
REVOKE ALL ON FUNCTION public.has_premium(uuid)          FROM PUBLIC;
REVOKE ALL ON FUNCTION public.school_role_of(uuid)       FROM PUBLIC;
REVOKE ALL ON FUNCTION public.school_of(uuid)            FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_school_admin()          FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.user_entitlement(uuid) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.has_premium()          TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.has_premium(uuid)      TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.school_role_of(uuid)   TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.school_of(uuid)        TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_school_admin()      TO authenticated, service_role;

-- AI kvotasi obunaga real bog'lanadi: bepul foydalanuvchi `ai.daily_limit`,
-- Premium (shaxsiy yoki maktab) `ai.daily_limit_premium` oladi. Kalit
-- bo'lmasa bepul limit qo'llanadi — ya'ni hech narsa buzilmaydi.
CREATE OR REPLACE FUNCTION public.ai_rate_limit_remaining(p_user_id uuid)
RETURNS integer
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT greatest(
    coalesce(
      CASE WHEN public.has_premium(p_user_id) THEN
        (SELECT (value ->> 'value')::int FROM public.platform_settings
          WHERE key = 'ai.daily_limit_premium')
      END,
      (SELECT (value ->> 'value')::int FROM public.platform_settings
        WHERE key = 'ai.daily_limit'),
      60
    ) - public.ai_requests_today(p_user_id),
    0
  );
$$;

COMMENT ON FUNCTION public.ai_rate_limit_remaining(uuid) IS
  'Premium obuna (shaxsiy yoki maktab) yuqori kunlik AI limitini oladi; kalit bo''lmasa 60.';
