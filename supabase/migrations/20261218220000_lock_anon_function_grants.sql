-- 20261218220000_lock_anon_function_grants.sql
--
-- Muammo. PROD'da 143 ta `public` funksiyani MEHMON (anon) ham chaqira olardi.
-- Ikki sabab bor:
--   1) platforma default privilege'lari har yangi funksiyani anon/authenticated/
--      service_role'ga beradi (migratsiyalarda `ALTER DEFAULT PRIVILEGES` yo'q);
--   2) 71 funksiyaning ACL'ida `=X/postgres` — ya'ni PUBLIC qatori bor. Anon
--      individual ruxsat olmasa ham shu qator orqali kiradi, shuning uchun faqat
--      `FROM anon` bilan revoke yetmaydi.
-- Natijada kalit so'zsiz, faqat brauzerdagi anon key bilan
-- `POST /rpc/admin_delete_user`, `/rpc/admin_set_user_role`,
-- `/rpc/notify_all_users`, `/rpc/refund_issue`, `/rpc/wallet_post` so'rovi
-- serverga yetib borardi (ichida qanday tekshiruv bo'lishidan qat'i nazar).
--
-- Yechim. Mehmon haqiqatan ishlatadigan funksiyalar ro'yxati (allowlist)
-- saqlanadi; qolgan barcha public funksiya va protseduralardan EXECUTE
-- `anon`dan va `PUBLIC`dan qaytariladi. authenticated/service_role individual
-- grantlari tegilmaydi — kirish uchun ro'yxatga kirgan foydalanuvchi yo'liga
-- hech narsa bo'lmaydi.
--
-- Allowlist tanlovi (har biri tekshirilgan):
--   landing_counters, direction_universities, norm_program_name — bosh sahifa va
--     kataloglardagi statistika (20261213220000, 20261214*_directions);
--   certificate_verify — sertifikat tekshirish sahifasi hisobsiz ochiladi;
--   submit_error_report — chirash sahifasi hisoboti mehmondan ham qabul qilinadi
--     (20261215190000), spam chegarasi device_id bo'yicha;
--   is_admin, can_view_module, is_enrolled — ayni shu nomlar anon ko'radigan RLS
--     siyosatlarining ifodasida turadi (pg_policy tekshirildi). Birlarini
--     qaytarsak mehmon SELECT'i "permission denied" bilan qulaydi;
--   can_view_lesson, can_manage_lesson, my_lesson_lock, notification_allowed,
--     has_premium, tier_limits_enforced, user_entitlement — migratsiyalarda
--     anon uchun aniq ochilgan (o'qish siyosatlari va kurs preview yo'li).
--
-- Xavfsizlik choralari:
--   * trigger funksiyalari saqlanmaydi, ammo ularni chaqiradigan jadval
--     egalari (masalan auth.users => supabase_auth_admin) uchun oldindan
--     individual grant yozib qo'yiladi — aks holda PUBLICga tangan ichki rol
--     ro'yxatdan o'tishni buzardi;
--   * ACL'i NULL (faqat default) bo'lsa, authenticated/service_role avval
--     individual grant bilan ta'minlanadi;
--   * oxirida uchta DO tekshiruvi: mehmonga ochiq qolgan tashqi funksiya
--     soni = 0, authenticated soni kamaymagan, allowlist to'liq ochiq.
--
-- Qayta ochish (zarur bo'lsa): shu fayldagi allowlist'ga nom qo'shib,
-- migratsiyani qayta qo'llash yetarli — revoke idempotent.
-- Darvoza: `npm run verify:grants`.

BEGIN;

DO $anon_lock$
DECLARE
  v_allow text[] := ARRAY[
    'can_manage_lesson', 'can_view_lesson', 'can_view_module', 'certificate_verify',
    'direction_universities', 'has_premium', 'is_admin', 'is_enrolled',
    'landing_counters', 'my_lesson_lock', 'norm_program_name', 'notification_allowed',
    'submit_error_report', 'tier_limits_enforced', 'user_entitlement'
  ];
  r record;
  v_sig text;
  v_keep text;
  v_before_auth bigint;
  v_after_auth bigint;
  v_revoked int := 0;
  v_left int;
BEGIN
  IF to_regrole('anon') IS NULL OR to_regrole('authenticated') IS NULL THEN
    RAISE NOTICE 'anon/authenticated rollari yoq — grant holati bazada emulatsiya qilinadi, chetlanadi';
    RETURN;
  END IF;

  SELECT count(*) INTO v_before_auth
    FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
   WHERE n.nspname = 'public' AND has_function_privilege('authenticated', p.oid, 'EXECUTE');

  FOR r IN
    SELECT p.oid, p.proname, pg_get_function_identity_arguments(p.oid) AS args, p.proacl
      FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
     WHERE n.nspname = 'public'
       AND p.prokind IN ('f', 'p')
       AND p.proname <> ALL (v_allow)
       AND has_function_privilege('anon', p.oid, 'EXECUTE')
     ORDER BY p.proname, args
  LOOP
    v_sig := format('%I.%I(%s)', 'public', r.proname, r.args);

    -- 1) Saqlash. PUBLIC qatorini qaytarishdan oldin, ayni shu qatorga
    --    tangan bo'lgan amaliy rollarga individual grant yozamiz:
    --      * authenticated/service_role — foydalanuvchi yo'li (triggerlar
    --        ular nomidan ishga tushadi);
    --      * trigger funksiyasining jadval egalari — masalan auth.users
    --        triggeri supabase_auth_admin nomi bilan chaqiriladi.
    --    Individual granti allaqachon borgan rolga tegmaymiz.
    SELECT string_agg(quote_ident(q.rolname), ', ' ORDER BY q.rolname) INTO v_keep
      FROM (
        SELECT DISTINCT g.rolname
          FROM pg_roles g
         WHERE g.rolname IN ('authenticated', 'service_role')
           AND has_function_privilege(g.rolname, r.oid, 'EXECUTE')
           AND NOT (
                 r.proacl IS NOT NULL
                 AND EXISTS (
                       SELECT 1 FROM aclexplode(r.proacl) e
                        WHERE e.privilege_type = 'EXECUTE' AND e.grantee = g.oid
                     )
               )
        UNION
        SELECT DISTINCT o.rolname
          FROM pg_trigger t
          JOIN pg_class c ON c.oid = t.tgrelid
          JOIN pg_roles o ON o.oid = c.relowner
         WHERE t.tgfoid = r.oid
           AND NOT t.tgisinternal
           AND o.rolname <> 'postgres'
           AND NOT o.rolsuper
           AND has_function_privilege(o.rolname, r.oid, 'EXECUTE')
           AND NOT (
                 r.proacl IS NOT NULL
                 AND EXISTS (
                       SELECT 1 FROM aclexplode(r.proacl) e
                        WHERE e.privilege_type = 'EXECUTE' AND e.grantee = o.oid
                     )
               )
      ) q;
    IF v_keep IS NOT NULL THEN
      EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO %s', v_sig, v_keep);
    END IF;

    -- 2) Mehmon va PUBLIC ruxsatini qaytarish.
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon', v_sig);
    v_revoked := v_revoked + 1;
  END LOOP;

  -- 3) Tekshiruvlar. Biri buzilsa tranzaksiya qaytadi — bazada orasidagi
  --    holat qolmaydi.
  SELECT count(*) INTO v_left
    FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
   WHERE n.nspname = 'public'
     AND p.prokind IN ('f', 'p')
     AND p.proname <> ALL (v_allow)
     AND has_function_privilege('anon', p.oid, 'EXECUTE');
  IF v_left > 0 THEN
    RAISE EXCEPTION 'Mehmonga yopilmagan funksiya soni: %', v_left;
  END IF;

  SELECT count(*) INTO v_after_auth
    FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
   WHERE n.nspname = 'public' AND has_function_privilege('authenticated', p.oid, 'EXECUTE');
  IF v_after_auth < v_before_auth THEN
    RAISE EXCEPTION 'authenticated yoqitildi: % -> %', v_before_auth, v_after_auth;
  END IF;

  SELECT count(*) INTO v_left
    FROM unnest(v_allow) AS a(name)
   WHERE EXISTS (
           SELECT 1 FROM pg_proc p
            WHERE p.pronamespace = 'public'::regnamespace AND p.proname = a.name
         )
     AND NOT EXISTS (
           SELECT 1 FROM pg_proc p
            WHERE p.pronamespace = 'public'::regnamespace AND p.proname = a.name
              AND has_function_privilege('anon', p.oid, 'EXECUTE')
         );
  IF v_left > 0 THEN
    RAISE EXCEPTION 'Allowlist funksiyasi mehmonga yopildi: % ta', v_left;
  END IF;

  RAISE NOTICE 'Anon EXECUTE yopildi: % ta funksiya, saqlandi: %', v_revoked, array_length(v_allow, 1);
END
$anon_lock$;

COMMIT;
