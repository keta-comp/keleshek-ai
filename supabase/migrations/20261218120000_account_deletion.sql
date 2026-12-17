-- Hisobni butunlay o'chirish — Play Market talabi: tizimga kirish imkoni bo'lgan
-- har bir ilova foydalanuvchiga o'z ma'lumotini O'CHIRISH yo'lini berishi kerak
-- (nafaqat «Chiqish»). Ilova ichida va saytda tugma shu funksiya bilan ishlaydi.
--
-- Nima o'chiriladi (PROD grafi 2026-12-17'da tekshirildi):
--   * 53 ta jadval `profiles`ga ON DELETE CASCADE bilan bog'langan — reja, test
--     natijalari, dars progressi, xabarlar, arena, kurslar/videolar, ustozlik;
--   * auth.users o'chsa parol, Google identity, sessiya va refresh tokenlar
--     (ularga FK'li 20+ jadval) birga ketadi;
--   * FK'i YO'Q bo'lganlar qo'lda: ai_usage, storage.objects, auth.scim_users —
--     ular yetim bo'lib qolmasligi kerak;
--   * marketplace_orders — yagona RESTRICT (buyer_id/seller_id) tufayli ularni
--     o'chirmasang profil o'chmaydi.
--
-- Nima QOLADI: moderatsiya va administrator amali yozuvlaridagi ism (SET NULL) —
-- bu boshqa foydalanuvchilarning huquqini himoya qiladigan operatsion jurnal,
-- shuning uchun u foydalanuvchi ma'lumoti hisoblanmaydi.
--
-- Xavfsizlik: SECURITY DEFINER, lekin faqat O'Z hisobini — `auth.uid()`dan
-- boshqa hech qanday parametr yo'q. Anon 42501 oladi; `anon`ga EXECUTE alohida
-- yopiladi (Supabase default privileges `FROM PUBLIC` revoke'idan keyin ham
-- anon'ga ruxsat berib qo'yadi). Oxirgi super_admin o'zini o'chira olmaydi.

CREATE OR REPLACE FUNCTION public.delete_account()
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp AS $$
DECLARE
  v_role text := coalesce(
    nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role', 'anon');
  v_uid uuid := auth.uid();
  n_tmp int := 0;
  n_orphan int := 0;
  n_order int := 0;
  n_prof int := 0;
  n_auth int := 0;
BEGIN
  IF v_role = 'anon' OR v_uid IS NULL THEN
    RAISE EXCEPTION 'Hisobni o‘chirish uchun tizimga kiring' USING ERRCODE = '42501';
  END IF;

  -- Platforma boshqaruvisiz qolmasin: yagona administrator hisobini o'chirish
  -- rad etiladi (avval boshqasini tayinlash kerak).
  IF EXISTS (SELECT 1 FROM public.user_roles r
              WHERE r.user_id = v_uid AND r.role = 'super_admin')
     AND (SELECT count(*) FROM public.user_roles WHERE role = 'super_admin') = 1 THEN
    RAISE EXCEPTION 'Oxirgi administrator hisobini o‘chirib bo‘lmaydi'
      USING ERRCODE = 'P0001';
  END IF;

  -- 1) Hech qanday FK zanjiriga kirmaydigan yozuvlar. (`mentor_directory` — bu
  -- VIEW, ostidagi `teacher_profiles` cascade orqali ketadi.)
  DELETE FROM public.ai_usage WHERE user_id = v_uid;
  GET DIAGNOSTICS n_tmp = ROW_COUNT; n_orphan := n_orphan + n_tmp;
  DELETE FROM auth.scim_users WHERE user_id = v_uid;
  GET DIAGNOSTICS n_tmp = ROW_COUNT; n_orphan := n_orphan + n_tmp;
  -- `storage.objects`ga SQL orqali tegib bo'lmaydi: Supabase'da
  -- `storage.protect_delete()` triggeri bor va u `Direct deletion from storage
  -- tables is not allowed` bilan javob beradi. Fayllar (avatar `<uid>/avatar.jpg`
  -- va video `<uid>/<course>/…`) shu funksiya CHAQIRILISHIDAN OLDIN Storage API
  -- orqali o'chiriladi — web va mobilda `purgeOwnFiles()`.

  -- 2) RESTRICT bilan himoyalangan buyurtmalar (to'lov tizimi yopiq — hozircha 0 qator).
  DELETE FROM public.marketplace_orders
   WHERE buyer_id = v_uid OR seller_id = v_uid;
  GET DIAGNOSTICS n_order = ROW_COUNT;

  -- Rol yozuvlarini oldidan o'chiramiz: `guard_user_roles()` triggersi
  -- «hech kim o'z rolini o'zi ola olmaydi» degan qoida bilan cascade'ni ham
  -- to'xtatadi. Bu taqiq platforma boshqaruvsiz qolmasligi uchun yozilgan —
  -- hisobini butunlay o'chirayotgan odamda ma'nosi yo'q. Shuning uchun
  -- trigger'da allaqachon bor bo'lgan `self_signup_role` yo'lidan
  -- (DELETE'da OLD qaytaradi) faqat shu ikki operator uchun o'tamiz.
  PERFORM set_config('keleshek.self_signup_role', 'on', true);
  DELETE FROM public.user_roles WHERE user_id = v_uid;
  GET DIAGNOSTICS n_tmp = ROW_COUNT; n_orphan := n_orphan + n_tmp;
  PERFORM set_config('keleshek.self_signup_role', '', true);

  -- 3) Profil — qolgan 53 cascade shu yerdan ketadi.
  DELETE FROM public.profiles WHERE id = v_uid;
  GET DIAGNOSTICS n_prof = ROW_COUNT;

  -- 4) Auth yozuvi: email, parol g'ishti, Google identity, sessiyalar.
  DELETE FROM auth.users WHERE id = v_uid;
  GET DIAGNOSTICS n_auth = ROW_COUNT;

  RETURN jsonb_build_object(
    'deleted', n_auth > 0,
    'profile', n_prof,
    'auth', n_auth,
    'orphan', n_orphan,
    'orders', n_order);
END;
$$;

REVOKE ALL ON FUNCTION public.delete_account() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.delete_account() TO authenticated, service_role;
