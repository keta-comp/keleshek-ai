-- ============================================================================
-- KELESHEK AI — Owner konsoli (faqat platforma egasi uchun)
--
-- Maqsad: super_admin huquqidan ham toraytirilgan «platformani to'liq
-- boshqarish» darajasi. Panelning `?tab=owner` bo'limi shu funksiyalarga
-- ulanadi: har qanday jadvalni ko'rish, ustunini tahrirlash, qator qo'shish va
-- o'chirish.
--
-- Xavfsizlik yondashuvi:
--   1. Har bir funksiyaning BIRINCHI qadami — `require_admin('owner_console')`.
--      `admin_can('owner_console')` esa `is_platform_owner()`ni qaytaradi:
--      super_admin bo'lish shart, ustiga `platform_settings`
--      ('owner_console_accounts') ro'yxati to'ldirilgan bo'lsa — faqat shu
--      hisoblar kira oladi. Ro'yxat bo'sh bootstrap holatida har qanday
--      super_admin kira oladi (aks holda egani hech kim ichkara olmaydi).
--   2. Dinamik SQL faqat `pg_catalog`dan o'qilgan identifikatorlar bilan
--      quriladi: jadval nomi `pg_class`da, ustun nomi `pg_attribute`da bo'lishi
--      shart. Foydalanuvchi yuborgan matn SQL'ga hech qachon ulanmaydi — faqat
--      $1/$2 parametrlari orqali beriladi.
--   3. Funksiyalar SECURITY DEFINER (RLS dan tashqarida), shuning uchun har bir
--      yozuv `activity_logs`ga tushadi: kim, qaysi jadval, qaysi qator.
--   4. Bu migratsiya XOM SQL bajarishni BERMAYDI. Murakkab so'rov kerak bo'lsa
--      — Supabase dashboard → SQL editor (service_role).
-- ============================================================================

-- ------------------------------------------------------------ 1. egani aniqlash
-- Owner yozuvlari (`owner_write`, `owner_insert`, `owner_delete`,
-- `owner_console_accounts`) jurnalga tushishi uchun ularni auditable ro'yxatga
-- qo'shamiz. Aslida funksiya shu ro'yxat orqali istalgan amalni yozishga
-- ruxsat bermaydi — chaqimchili (nomni almashtirib yozish) yo'li yopiq qoladi.
CREATE OR REPLACE FUNCTION public.is_auditable_admin_action(p_action text)
RETURNS boolean
LANGUAGE sql STABLE
AS $$
  SELECT p_action ~ '^[a-z][a-z0-9_]{2,63}$' AND (
    p_action IN (
      'announce', 'notify_users', 'user_activate', 'user_deactivate',
      'role_grant', 'role_revoke', 'user_delete', 'review_remove',
      'setting_write', 'teacher_verify', 'teacher_unverify',
      'owner_write', 'owner_insert', 'owner_delete', 'owner_console_accounts'
    )
    OR p_action LIKE 'course\_%' ESCAPE '\'
    OR p_action LIKE 'payment\_%' ESCAPE '\'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_platform_owner()
RETURNS boolean
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_accounts jsonb;
BEGIN
  IF NOT public.is_super_admin() THEN
    RETURN false;
  END IF;
  SELECT value INTO v_accounts
    FROM public.platform_settings
   WHERE key = 'owner_console_accounts';
  IF v_accounts IS NULL
     OR jsonb_typeof(v_accounts) <> 'array'
     OR jsonb_array_length(v_accounts) = 0 THEN
    RETURN true;
  END IF;
  RETURN EXISTS (
    SELECT 1
      FROM jsonb_array_elements_text(v_accounts) AS e(id)
     WHERE e.id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
       AND e.id::uuid = auth.uid()
  );
END;
$$;

-- `owner_console` — boshqa amallardan mustaqil: super_admin bo'lish ham
-- yetarli emas, ro'yxat ham tekshiriladi.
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
      'announce', 'review_moderate', 'export'
    )
  END;
$$;

-- ------------------------------------------------ 2. jadvallar va ularning kaliti
CREATE OR REPLACE FUNCTION public.owner_tables()
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  rec record;
  v_rows bigint;
  v_out jsonb := '[]'::jsonb;
BEGIN
  PERFORM public.require_admin('owner_console');
  FOR rec IN
    SELECT c.relname,
           (
             SELECT a.attname::text
               FROM pg_index i
               JOIN pg_attribute a ON a.attrelid = i.indrelid AND a.attnum = i.indkey[0]
              WHERE i.indrelid = c.oid AND i.indisprimary AND i.indnatts = 1
           ) AS pk
      FROM pg_class c
      JOIN pg_namespace n ON n.oid = c.relnamespace
     WHERE n.nspname = 'public'
       AND c.relkind = 'r'
       AND c.relname <> 'spatial_ref_sys'
     ORDER BY c.relname
  LOOP
    BEGIN
      EXECUTE format('SELECT count(*) FROM public.%I', rec.relname) INTO v_rows;
    EXCEPTION WHEN OTHERS THEN
      v_rows := -1;
    END;
    v_out := v_out || jsonb_build_object('table', rec.relname, 'pk', rec.pk, 'rows', v_rows);
  END LOOP;
  RETURN v_out;
END;
$$;

-- ------------------------------------------------------------ 3. jadvalni ko'rish
CREATE OR REPLACE FUNCTION public.owner_browse(
  p_table text,
  p_q text DEFAULT NULL,
  p_order text DEFAULT NULL,
  p_desc boolean DEFAULT false,
  p_limit integer DEFAULT 50,
  p_offset integer DEFAULT 0
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_oid oid;
  v_pk text;
  v_cols text[];
  v_where text := '';
  v_order text;
  v_limit int;
  v_total bigint;
  v_rows jsonb;
BEGIN
  PERFORM public.require_admin('owner_console');

  SELECT c.oid INTO v_oid
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
   WHERE n.nspname = 'public' AND c.relkind = 'r' AND c.relname = p_table;
  IF v_oid IS NULL THEN
    RAISE EXCEPTION 'Bunday jadval yoʻq: %', p_table USING ERRCODE = '42501';
  END IF;

  SELECT array_agg(a.attname::text ORDER BY a.attnum) INTO v_cols
    FROM pg_attribute a
   WHERE a.attrelid = v_oid AND a.attnum > 0 AND NOT a.attisdropped;

  SELECT a.attname::text INTO v_pk
    FROM pg_index i
    JOIN pg_attribute a ON a.attrelid = i.indrelid AND a.attnum = i.indkey[0]
   WHERE i.indrelid = v_oid AND i.indisprimary AND i.indnatts = 1;

  v_limit := least(greatest(coalesce(p_limit, 50), 1), 200);
  v_order := coalesce(p_order, v_pk, v_cols[1]);
  IF p_order IS NOT NULL AND NOT (p_order = ANY (v_cols)) THEN
    RAISE EXCEPTION 'Bunday ustun yoʻq: %', p_order USING ERRCODE = '42703';
  END IF;

  IF p_q IS NOT NULL AND btrim(p_q) <> '' THEN
    SELECT ' WHERE (' || string_agg(format('(%I)::text ilike $1', c), ' OR ') || ')'
      INTO v_where
      FROM unnest(v_cols) AS c;
  END IF;

  EXECUTE format('SELECT count(*) FROM public.%I%s', p_table, v_where)
    INTO v_total USING '%' || btrim(coalesce(p_q, '')) || '%';

  EXECUTE format(
    'SELECT coalesce(jsonb_agg(row_json ORDER BY ord), ''[]''::jsonb)
       FROM (SELECT to_jsonb(t) AS row_json,
                    row_number() OVER (ORDER BY %I %s NULLS LAST) AS ord
               FROM public.%I t%s
              LIMIT %s OFFSET %s) s',
    v_order,
    CASE WHEN coalesce(p_desc, false) THEN 'DESC' ELSE 'ASC' END,
    p_table,
    v_where,
    v_limit,
    greatest(coalesce(p_offset, 0), 0)
  ) INTO v_rows USING btrim(coalesce(p_q, ''));

  RETURN jsonb_build_object(
    'table', p_table,
    'pk', v_pk,
    'columns', to_jsonb(v_cols),
    'rows', coalesce(v_rows, '[]'::jsonb),
    'total', v_total,
    'limit', v_limit,
    'offset', greatest(coalesce(p_offset, 0), 0)
  );
END;
$$;

-- ------------------------------------------------------- 4. yozish va o'chirish
CREATE OR REPLACE FUNCTION public.owner_set_field(
  p_table text,
  p_id text,
  p_field text,
  p_value jsonb
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_oid oid;
  v_pk text;
  v_pk_type text;
  v_type text;
  v_writable boolean;
  v_text text;
  v_row jsonb;
  v_has_updated boolean;
BEGIN
  PERFORM public.require_admin('owner_console');

  SELECT c.oid INTO v_oid
    FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
   WHERE n.nspname = 'public' AND c.relkind = 'r' AND c.relname = p_table;
  IF v_oid IS NULL THEN
    RAISE EXCEPTION 'Bunday jadval yoʻq: %', p_table USING ERRCODE = '42501';
  END IF;

  SELECT format_type(a.atttypid, a.atttypmod), a.attgenerated <> 's'
    INTO v_type, v_writable
    FROM pg_attribute a
   WHERE a.attrelid = v_oid AND a.attname = p_field AND a.attnum > 0 AND NOT a.attisdropped;
  IF v_type IS NULL THEN
    RAISE EXCEPTION 'Bunday ustun yoʻq: %', p_field USING ERRCODE = '42703';
  END IF;
  IF NOT v_writable THEN
    RAISE EXCEPTION 'Ustun hisoblangan (generated), uni yozib boʻlmaydi: %', p_field USING ERRCODE = '42P10';
  END IF;

  SELECT a.attname::text, format_type(a.atttypid, a.atttypmod) INTO v_pk, v_pk_type
    FROM pg_index i
    JOIN pg_attribute a ON a.attrelid = i.indrelid AND a.attnum = i.indkey[0]
   WHERE i.indrelid = v_oid AND i.indisprimary AND i.indnatts = 1;
  IF v_pk IS NULL THEN
    RAISE EXCEPTION 'Jadwalda bitta ustunli asosiy kalit yoʻq: %', p_table USING ERRCODE = '42P10';
  END IF;
  IF p_field = v_pk THEN
    RAISE EXCEPTION 'Asosiy kalitni oʻzgartirish mumkin emas: %', v_pk USING ERRCODE = '42501';
  END IF;

  SELECT exists (
    SELECT 1 FROM pg_attribute
     WHERE attrelid = v_oid AND attname = 'updated_at' AND attnum > 0 AND NOT attisdropped
  ) INTO v_has_updated;

  IF p_value IS NULL OR p_value = 'null'::jsonb THEN
    v_text := NULL;
  ELSE
    v_text := p_value #>> '{}';
  END IF;

  -- Ma'lumot o'zgartiruvchi so'rov faqat CTE ichida bo'lishi mumkin:
  -- `FROM (UPDATE ... RETURNING *)` PostgreSQL'da sintaksis xatosi.
  EXECUTE format(
    'WITH d AS (UPDATE public.%I SET %I = $2::%s%s WHERE %I = $1::%s RETURNING *)
     SELECT to_jsonb(d) FROM d',
    p_table, p_field, v_type,
    CASE WHEN v_has_updated THEN ', updated_at = now()' ELSE '' END,
    v_pk, v_pk_type
  ) INTO v_row USING p_id, v_text;

  IF v_row IS NULL THEN
    RAISE EXCEPTION 'Qator topilmadi: % / %', p_table, p_id USING ERRCODE = 'P0002';
  END IF;

  PERFORM public.log_admin_action(
    'owner_write', p_table,
    CASE WHEN v_pk_type = 'uuid' THEN p_id::uuid ELSE NULL END,
    jsonb_build_object('field', p_field, 'value', p_value, 'id', p_id)
  );
  RETURN v_row;
END;
$$;

CREATE OR REPLACE FUNCTION public.owner_insert_row(p_table text, p_values jsonb)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_oid oid;
  v_bad text;
  v_cols text := '';
  v_sel text := '';
  v_row jsonb;
BEGIN
  PERFORM public.require_admin('owner_console');

  SELECT c.oid INTO v_oid
    FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
   WHERE n.nspname = 'public' AND c.relkind = 'r' AND c.relname = p_table;
  IF v_oid IS NULL THEN
    RAISE EXCEPTION 'Bunday jadval yoʻq: %', p_table USING ERRCODE = '42501';
  END IF;
  IF p_values IS NULL OR jsonb_typeof(p_values) <> 'object'
     OR (SELECT count(*) FROM jsonb_object_keys(p_values)) = 0 THEN
    RAISE EXCEPTION 'Kamida bitta ustun berilishi kerak';
  END IF;

  -- Notegid ustunlarni bir tekshiruvda rad etamiz (default/nullable emas ustun
  -- xatosidan oldin tushunarli xabar).
  SELECT string_agg(k.key, ', ') INTO v_bad
    FROM jsonb_object_keys(p_values) AS k(key)
   WHERE NOT exists (
     SELECT 1 FROM pg_attribute a
      WHERE a.attrelid = v_oid AND a.attname = k.key
        AND a.attnum > 0 AND NOT a.attisdropped AND a.attgenerated <> 's'
   );
  IF v_bad IS NOT NULL THEN
    RAISE EXCEPTION 'Bunday ustunlar yoʻq: %', v_bad USING ERRCODE = '42703';
  END IF;

  SELECT string_agg(quote_ident(k.key), ', ' ORDER BY k.key),
         string_agg('r.' || quote_ident(k.key), ', ' ORDER BY k.key)
    INTO v_cols, v_sel
    FROM jsonb_object_keys(p_values) AS k(key);

  EXECUTE format(
    'WITH d AS (
        INSERT INTO public.%I (%s)
        SELECT %s FROM (SELECT (jsonb_populate_record(NULL::public.%I, $1)).*) r
        RETURNING *)
     SELECT to_jsonb(d) FROM d',
    p_table, v_cols, v_sel, p_table
  ) INTO v_row USING p_values;

  PERFORM public.log_admin_action('owner_insert', p_table, NULL,
    jsonb_build_object('row', v_row));
  RETURN v_row;
END;
$$;

CREATE OR REPLACE FUNCTION public.owner_delete_row(p_table text, p_id text)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_oid oid;
  v_pk text;
  v_pk_type text;
  v_row jsonb;
BEGIN
  PERFORM public.require_admin('owner_console');

  SELECT c.oid INTO v_oid
    FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
   WHERE n.nspname = 'public' AND c.relkind = 'r' AND c.relname = p_table;
  IF v_oid IS NULL THEN
    RAISE EXCEPTION 'Bunday jadval yoʻq: %', p_table USING ERRCODE = '42501';
  END IF;

  IF p_table IN ('profiles', 'user_roles') THEN
    RAISE EXCEPTION 'Hisob yoki rol qatorini shu yerdan oʻchirmang — «Super-admin» boʻlimidagi maxsus amallarni ishlatging';
  END IF;

  SELECT a.attname::text, format_type(a.atttypid, a.atttypmod) INTO v_pk, v_pk_type
    FROM pg_index i
    JOIN pg_attribute a ON a.attrelid = i.indrelid AND a.attnum = i.indkey[0]
   WHERE i.indrelid = v_oid AND i.indisprimary AND i.indnatts = 1;
  IF v_pk IS NULL THEN
    RAISE EXCEPTION 'Jadwalda bitta ustunli asosiy kalit yoʻq: %', p_table USING ERRCODE = '42P10';
  END IF;

  EXECUTE format('WITH d AS (DELETE FROM public.%I WHERE %I = $1::%s RETURNING *) SELECT to_jsonb(d) FROM d',
                 p_table, v_pk, v_pk_type)
    INTO v_row USING p_id;

  IF v_row IS NULL THEN
    RAISE EXCEPTION 'Qator topilmadi: % / %', p_table, p_id USING ERRCODE = 'P0002';
  END IF;

  PERFORM public.log_admin_action('owner_delete', p_table,
    CASE WHEN v_pk_type = 'uuid' THEN p_id::uuid ELSE NULL END,
    jsonb_build_object('id', p_id, 'row', v_row));
  RETURN v_row;
END;
$$;

-- ------------------------------------------- 5. kira oladigan hisoblar ro'yxati
-- O'zini ro'yxatdan chiqarish taqiqlanadi: aks holda konsolni hech kim ochol-
-- maydi (uni faqat service_role orqali SQL tiklay oladi).
CREATE OR REPLACE FUNCTION public.owner_set_accounts(p_accounts jsonb)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_self int;
  v_bad text;
BEGIN
  -- `owner_console` talab qilinadi, `is_super_admin()` emas: aks holda
  -- ro'yxatdan tashqaridagi super_admin ro'yxatni o'zgartirib, konsolga
  -- o'zini qo'sha olardi (gate aylanib o'tiladigan bo'lib qolardi).
  PERFORM public.require_admin('owner_console');
  IF p_accounts IS NULL OR jsonb_typeof(p_accounts) <> 'array' THEN
    RAISE EXCEPTION 'Hisoblar roʻyxati massiv boʻlishi kerak';
  END IF;

  SELECT string_agg(e.id, ', ') INTO v_bad
    FROM jsonb_array_elements_text(p_accounts) AS e(id)
   WHERE e.id !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$';
  IF v_bad IS NOT NULL THEN
    RAISE EXCEPTION 'UUID boʻlmagan yozuv(lar): %', v_bad;
  END IF;

  IF jsonb_array_length(p_accounts) > 0 THEN
    SELECT count(*) INTO v_self
      FROM jsonb_array_elements_text(p_accounts) AS e(id)
     WHERE e.id::uuid = auth.uid();
    IF v_self = 0 THEN
      RAISE EXCEPTION 'Oʻzingizni roʻyxatdan ola olmaysiz — konsol siz uchun yopiladi';
    END IF;
  END IF;

  INSERT INTO public.platform_settings (key, value, description, is_public, updated_by, updated_at)
  VALUES ('owner_console_accounts', p_accounts,
          'Owner konsoliga kira oladigan auth.users idlari. Boʻsh massiv = har qanday super_admin.',
          false, auth.uid(), now())
  ON CONFLICT (key) DO UPDATE
     SET value = EXCLUDED.value, updated_by = EXCLUDED.updated_by, updated_at = now();

  PERFORM public.log_admin_action('owner_console_accounts', 'platform_settings', NULL,
    jsonb_build_object('accounts', p_accounts));
  RETURN p_accounts;
END;
$$;

CREATE OR REPLACE FUNCTION public.owner_get_accounts()
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_accounts jsonb;
BEGIN
  PERFORM public.require_admin('owner_console');
  SELECT value INTO v_accounts FROM public.platform_settings WHERE key = 'owner_console_accounts';
  RETURN coalesce(v_accounts, '[]'::jsonb);
END;
$$;

-- --------------------------------------------------------------- 6. ruxsatlar
REVOKE ALL ON FUNCTION public.is_platform_owner() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.owner_tables() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.owner_browse(text, text, text, boolean, integer, integer) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.owner_set_field(text, text, text, jsonb) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.owner_insert_row(text, jsonb) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.owner_delete_row(text, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.owner_set_accounts(jsonb) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.owner_get_accounts() FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.is_platform_owner() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.owner_tables() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.owner_browse(text, text, text, boolean, integer, integer) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.owner_set_field(text, text, text, jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.owner_insert_row(text, jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.owner_delete_row(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.owner_set_accounts(jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.owner_get_accounts() TO authenticated, service_role;
