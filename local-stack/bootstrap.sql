-- ============================================================================
-- KELESHEK AI — lokal stack bootstrap (Supabase muhiti o'rniga)
--
-- Bu fayl supabase/migrations/*.sql ISHLAMASDAN oldin bajariladi va haqiqiy
-- Supabase loyihasida avtomatan bo'ladigan narsalarni yaratadi:
--   * rollar: anon, authenticated, service_role, storage, authenticator
--   * auth shemasi: auth.users, auth.uid(), auth.jwt(), auth.role(), auth.email()
--   * storage shemasi: storage.buckets, storage.objects, storage.foldername()
--   * Supabase'dagi standart GRANT / ALTER DEFAULT PRIVILEGES
--
-- Maqsad: migratsiyalarni O'ZGARTIRMASDAN lokal Postgres'da ishga tushirish va
-- RLS'ni haqiqiy kuchga kiritish. Server har bir so'rovni `SET LOCAL ROLE`
-- bilan ochadi, shuning uchun policy'lar shu kompyuterda ham buzilmaydi va
-- bulutga ko'chganda xulq bir xil bo'ladi.
--
-- DIQQAT: bu — lokal dasturlash muhiti. Ma'lumotlar shu kompyuterdagi
-- `local-stack/pgdata` papkasida, parol hashlari va JWT kaliti esa ochiq
-- holda turadi. Bulutda bular Supabase tomonida bo'ladi.
-- ============================================================================

-- ------------------------------------------------------------------- rollar
DO $$
DECLARE r text;
BEGIN
  FOREACH r IN ARRAY ARRAY['anon','authenticated','service_role','storage','authenticator'] LOOP
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = r) THEN
      EXECUTE format('CREATE ROLE %I NOLOGIN', r);
    END IF;
  END LOOP;
END $$;

-- Supabase'da service_role RLS'ni chetlab o'tadi (xavfsiz saqlash bo'yicha
-- javobgarlik server tomonida). Brauzer tokenlari hech qachon bu rolni olmaydi.
ALTER ROLE service_role BYPASSRLS;

-- Server o'zi postgres (superuser) bo'lib turadi, lekin rol almashtirishni
-- ruxsat etilgan holatga keltiramiz.
GRANT anon TO CURRENT_USER;
GRANT authenticated TO CURRENT_USER;
GRANT service_role TO CURRENT_USER;
GRANT storage TO CURRENT_USER;

-- -------------------------------------------------------------- auth shemasi
CREATE SCHEMA IF NOT EXISTS auth;

CREATE TABLE IF NOT EXISTS auth.users (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  instance_id        uuid,
  aud                text NOT NULL DEFAULT 'authenticated',
  role               text NOT NULL DEFAULT 'authenticated',
  email              text UNIQUE,
  email_confirmed_at timestamptz,
  invited_at         timestamptz,
  phone              text,
  encrypted_password text NOT NULL DEFAULT '',
  raw_app_meta_data  jsonb NOT NULL DEFAULT '{"provider":"email","providers":["email"]}'::jsonb,
  raw_user_meta_data jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_super_admin     boolean NOT NULL DEFAULT false,
  last_sign_in_at    timestamptz,
  confirmation_token text,
  confirmation_sent_at timestamptz,
  recovery_token     text,
  recovery_sent_at   timestamptz,
  created_at         timestamptz NOT NULL DEFAULT now(),
  updated_at         timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS auth.refresh_tokens (
  token      text PRIMARY KEY,
  user_id    uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  revoked    boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Haqiqiy Supabase implementatsiyasi bilan bir xil manba: JWT claims GUC'i.
CREATE OR REPLACE FUNCTION auth.uid() RETURNS uuid
LANGUAGE sql STABLE AS $$
  SELECT (nullif(current_setting('request.jwt.claims', true), '')::jsonb->>'sub')::uuid
$$;

CREATE OR REPLACE FUNCTION auth.role() RETURNS text
LANGUAGE sql STABLE AS $$
  SELECT coalesce(
    nullif(current_setting('request.jwt.claims', true), '')::jsonb->>'role',
    session_user::text
  )
$$;

CREATE OR REPLACE FUNCTION auth.email() RETURNS text
LANGUAGE sql STABLE AS $$
  SELECT nullif(current_setting('request.jwt.claims', true), '')::jsonb->>'email'
$$;

CREATE OR REPLACE FUNCTION auth.jwt() RETURNS jsonb
LANGUAGE sql STABLE AS $$
  SELECT coalesce(
    nullif(current_setting('request.jwt.claims', true), '')::jsonb,
    '{}'::jsonb
  )
$$;

CREATE OR REPLACE FUNCTION auth.touch_updated_at() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS users_touch_updated_at ON auth.users;
CREATE TRIGGER users_touch_updated_at
  BEFORE UPDATE ON auth.users
  FOR EACH ROW EXECUTE FUNCTION auth.touch_updated_at();

-- --------------------------------------------------------- yordamchi funksiya
-- storage.objects.path_tokens GENERATED ustuni quyidagi funksiyaga tayanadi,
-- shuning uchun funksiya JADVALDAN OLDIN yaratilishi kerak.
CREATE SCHEMA IF NOT EXISTS storage;

CREATE OR REPLACE FUNCTION storage.foldername(name text) RETURNS text[]
LANGUAGE sql IMMUTABLE AS $$
  SELECT (string_to_array(name, '/'))[1 : greatest(array_length(string_to_array(name, '/'), 1) - 1, 0)]
$$;

CREATE OR REPLACE FUNCTION storage.filename(name text) RETURNS text
LANGUAGE sql IMMUTABLE AS $$
  SELECT (string_to_array(name, '/'))[array_length(string_to_array(name, '/'), 1)]
$$;

CREATE OR REPLACE FUNCTION storage.extension(name text) RETURNS text
LANGUAGE sql IMMUTABLE AS $$
  SELECT (string_to_array(name, '.'))[array_length(string_to_array(name, '.'), 1)]
$$;

-- ------------------------------------------------------------ storage shemasi
CREATE TABLE IF NOT EXISTS storage.buckets (
  id                 text PRIMARY KEY,
  name               text NOT NULL UNIQUE,
  type               text NOT NULL DEFAULT 'BUCKET',
  owner              uuid,
  created_at         timestamptz NOT NULL DEFAULT now(),
  updated_at         timestamptz NOT NULL DEFAULT now(),
  public             boolean NOT NULL DEFAULT false,
  avif_autodetection boolean NOT NULL DEFAULT false,
  file_size_limit    bigint,
  allowed_mime_types text[]
);

CREATE TABLE IF NOT EXISTS storage.objects (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bucket_id  text REFERENCES storage.buckets(id) ON DELETE CASCADE,
  owner      uuid,
  name       text NOT NULL,
  metadata   jsonb NOT NULL DEFAULT '{}'::jsonb,
  path_tokens text[] GENERATED ALWAYS AS (storage.foldername(name)) STORED,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  last_accessed_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (bucket_id, name)
);

ALTER TABLE storage.buckets ENABLE ROW LEVEL SECURITY;
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;
-- Bu yerda ATAYIN hech qanday permissive "hammasi ochiq" policy yo'q:
-- migratsiyalardagi avatars/videos policy'lari yagona ruxsat manbayi bo'ladi.
-- Shu sababli lokal muhit ham RLS'ni haqiqatan tekshiradi.

-- ------------------------------------------------------- extensions stub
CREATE SCHEMA IF NOT EXISTS extensions;

-- Migratsiyalar `ALTER PUBLICATION supabase_realtime ADD TABLE ...` ni ishlatadi;
-- haqiqiy Supabase'de bu publication tayyor keladi. Lokal muhitda yaratamiz
-- (realtime serveri ishlamaydi, lekin sxema ustidagi buyruqlar bajariladi).
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    EXECUTE 'CREATE PUBLICATION supabase_realtime';
  END IF;
END $$;

-- ------------------------------------------------------------ privilege'lar
GRANT USAGE ON SCHEMA public, auth, storage, extensions TO anon, authenticated, service_role, storage;

GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL FUNCTIONS IN SCHEMA public TO anon, authenticated, service_role;
GRANT SELECT ON ALL TABLES IN SCHEMA auth TO authenticated, service_role;
GRANT USAGE ON ALL SEQUENCES IN SCHEMA auth TO authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA storage TO anon, authenticated, service_role, storage;

ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON FUNCTIONS TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA storage GRANT ALL ON TABLES TO anon, authenticated, service_role, storage;
