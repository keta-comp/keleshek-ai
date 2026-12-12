-- ============================================================================
-- Keleshek AI — Xavfsizlik: meros anon ruxsatlarini yopish
--
-- Ikkita eski siyosat hozirgi ilova tomonidan umuman ishlatilmaydi, lekin
-- ular ochiq qolsa yangi o'rnatishda (local stack, yangi Supabase loyihasi)
-- shaxsiy ma'lumotlar ochiq bo'ladi:
--
-- 1) "profiles_select_public" (20260707104346) — anon'ga BUTUN profiles'ni
--    o'qishni beradi. 20261209100000 RBAC migratsiyasi yangi
--    "profiles_select_own_or_admin"ni qo'shdi, lekin eskisini tushirib
--    qoldirdi. Postgres RLS'da bir nechta permissive siyosat OR qilinadi —
--    ya'ni cheklov yo'qoladi. Shaxsiy maydonlar uchun yagona ochiq manba
--    endi public_profiles viewi.
-- 2) "test_results_select_anon" / "test_results_insert_anon"
--    (20260627095609) — izohda "o'z natijasi" deyilgan, amalda
--    USING (user_id IS NULL) har qanday anon'ga barcha mehmon natijalarini
--    o'qish beradi. Ilova esa mehmon natijasini brauzerda (localStorage)
--    saqlaydi va serverga yozmaydi; yozuvlar assessment_results jadvalida.
--
-- Natijada: anon faqat katalog (careers/universities/courses/...) o'qiydi.
--
-- Tekshirilgan holat (2026-12-12):
--   * hosting: anon so'rovlar profiles va test_results'da 0 qator qaytaradi
--     (careers 11 / universities 217 / courses 6 — sanov usuli ishlashi
--     tekshirildi), ya'ni bu muhitda siyosatlar allaqachon yopiq va
--     `IF EXISTS` tufayli migratsiya hech narsani o'zgartirmaydi.
--   * lokal snapshot (pgdata): bu siyosatlar bor edi — ular shu yerda
--     tushiriladi, yangi o'rnatish ham to'g'ri sxemaga tushadi.
--   * mijoz kodi `test_results` jadvaliga umula murojaat qilmaydi, shuning
--     uchun INSERT siyosatini o'chirish birorta oqimni buzmaydi.
-- ============================================================================

DROP POLICY IF EXISTS "profiles_select_public" ON public.profiles;

DROP POLICY IF EXISTS "test_results_select_anon" ON public.test_results;
DROP POLICY IF EXISTS "test_results_insert_anon" ON public.test_results;
