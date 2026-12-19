# Keleshek AI

O'zbekistonlik o'quvchilar uchun karyera yo'nalishi platformasi: RIASEC asosidagi kasb testi,
AI Mentor, yo'l xaritasi, kurs bozori va admin paneli.

- Frontend: Vite + React 18 + TypeScript + Tailwind
- Backend: Supabase (Postgres + Auth + RLS + Edge Functions)
- AI provayder: Gemini (asosiy) yoki OpenAI (muqobil)

## Lokal ishga tushirish

```bash
npm install
cp .env.example .env      # kalitlarni to'ldiring
npm run dev               # http://localhost:5173
```

`.env` to'ldirilmagan holda ham ilova ishlaydi: test natijalari brauzerda saqlanadi, AI
bo'limlari esa «backend ulanmagan» holatini ochiq ko'rsatadi (soxta ma'lumot chiqarilmaydi).

## Lokal ma'lumot stacki (Supabasiz)

`local-stack/` — PGlite ustida PostgREST/GoTrue/Edge Function API'sini taqlid qiluvchi
server. Ma'lumot shu kompyuterdagi `local-stack/pgdata`da yashaydi, `.env`da esa
`VITE_SUPABASE_URL=http://127.0.0.1:54321` va `local-stack/dev-secret.json` kalitlari
ishlatiladi, ya'ni ilova haqiqiy mijoz kutubxonasi bilan ishlaydi.

```bash
npm run db:up                              # http://127.0.0.1:54321
npm run db:migrate                         # migratsiyalar + seed
npm run db:stats                           # jadvallar hajmi
npm run db:admin -- <email> <parol>        # birinchi super_admin
npm run db:selftest                        # 29 ta RLS/funksiya tekshiruvi
npm run db:audit                           # siyosat/guard hisoboti
node local-stack/demo-paid-course.mjs      # demo pullik kurs (xarid oqimini sinash uchun)
```

Ikkita ogohlantirish: `start` uzoq muddatli jarayon — uni orqaga qo'yishda timeout kamida
`7200000` ms bo'lishi kerak; `migrate`/`sql`/`admin`/`stats` shu `pgdata`ni ochadi,
shuning uchun server ishlayotgan holda ularni ishga tushirmang (ikki yozuvchi xavfi).
`db:audit` ham shu qoidaga bo'ysunadi: u `pgdata` nusxasini ochadi, yozuvlar ostidagi
nusxa nomuvofiq bo'lsa PGlite `mutex already locked` / `Aborted()` bilan qulaydi.

`demo-paid-course.mjs` — bazada «Oʻsimlik fiziologiyasi: amaliy tayyorgarlik» (250 000 soʻm,
bitta ochiq preview dars + bitta yopiq dars) bo'lmasa yaratadi; mavjud bo'lsa tinch chiqadi.

**Lokal muhitda ishonmang narsa:** PGlite klasterida `REVOKE ... FROM
authenticated` amalda ishlamaydi — revoke'dan keyin ham
`has_function_privilege(...) = true` qoladi (tekshirib ko'rilgan). Shuning uchun
bu muhitda funksiya ruxsati xavfsizlik chegarasi emas: haqiqiy chek RLS siyosati
yoki funksiya ichidagi JWT-rol tekshiruvi (`20261211002000`), grantlar esa real
Supabase'da qo'shimcha qatlam bo'lib turadi.

## Muhit o'zgaruvchilari

### Frontend (`VITE_` — brauzerga chiqadi, faqat ochiq kalitlar)

| Kalit | Mazmuni |
| --- | --- |
| `VITE_SUPABASE_URL` | Supabase loyiha URL'i (`https://<ref>.supabase.co`) |
| `VITE_SUPABASE_ANON_KEY` | Anonymous (public) kalit — RLS uni cheklar |

### Edge function `ai-career-advice` (faqat serverda — brauzerga chiqmaydi)

```bash
supabase secrets set \
  SUPABASE_URL=https://<ref>.supabase.co \
  SUPABASE_ANON_KEY=<anon-kalit> \
  SUPABASE_SERVICE_ROLE_KEY=<service-role-kalit> \
  GEMINI_API_KEY=<gemini-kalit> \
  SITE_ORIGIN=https://<doi>
```

| Kalit | Majburiy | Izoh |
| --- | --- | --- |
| `SUPABASE_URL`, `SUPABASE_ANON_KEY` | ha | JWT tekshiruvi va `ai_rate_limit_remaining()` uchun |
| `SUPABASE_SERVICE_ROLE_KEY` | ha | `ai_usage` jadvaliga token hisobini yozish (RLS'dan tashqari) |
| `GEMINI_API_KEY` | yo'q | Bo'lmasa funksiya qoidali (data-derived) javob qaytaradi va buni e'lon qiladi |
| `OPENAI_API_KEY` | yo'q | Gemini bo'lmasa ishlatiladi |
| `AI_MODEL` | yo'q | `gemini-2.0-flash` / `gpt-4o-mini` standart |
| `SITE_ORIGIN` | yo'q | CORS `Access-Control-Allow-Origin`; sozlanmasa `*` |

Gemini kaliti so'rov URL'iga emas, `x-goog-api-key` header'iga yoziladi — loglarda qolmaydi.

## Funksiyani deploy qilish

```bash
supabase functions deploy ai-career-advice --no-verify-jwt
```

Funksiya o'zi foydalanuvchi JWT'sini tekshiradi (`--no-verify-jwt` bilan deploy qilingani
uchun gateway tokenni rad etmaydi). Haqiqiy va yaroqli JWT bo'lsa — foydalanuvchi limiti
`ai_rate_limit_remaining()`dan o'qiladi va qolgan son javobda ko'rsatiladi. `Authorization`
bo'lmasa, anon kalit bo'lsa yoki token yaroqsiz/chiqqan bo'lsa — funksiya **401 qaytarmaydi**,
so'rovni **mehmon** sifatida davom ettiradi. Mehmon ikki qatlam bilan cheklangan: IP bo'yicha
kunlik 20 so'rov (izolyat xotira — qulaylik uchun, almashtirilsa aylanib o'tiladi) va
`ai_usage`'dagi `user_id`-siz yozuvlardan sanaladigan umumiy kunlik kvota (200 so'rov/kun —
buni mijoz sho'rlay olmaydi). Ikkalasi ham to'lganda `429 { code: "rate_limited" }`.

## Tashqi kirish provayderlari (Google va Telegram)

Tugmalar **imkoniyat aniqlanib** ko'rsatiladi — sozlanmagan provayder uchun
tugma umuman chiqmaydi, «tez orada» va'dasi ham yo'q:

| Provayder | Nima tekshiriladi | Manba |
| --- | --- | --- |
| Google | `GET /auth/v1/settings` → `external.google === true` | Supabase GoTrue |
| Telegram | `GET /functions/v1/telegram-auth` → `enabled: true` va `bot_id` | `telegram-auth` Edge Function |

Aniqlash natijasi `src/lib/authProviders.ts`da bir marta saqlanadi; brauzer
sozlamalarini o'zgartirish tugmani darhol ko'rsatmaydi yoki yashirmaydi —
sahifa qayta yuklanadi.

**Google yoqish:** Google Cloud → Credentials → OAuth client (Web), authorized
origin = sayt manzili, redirect URI = sayt + kirish yo'nalishi. So'ng Supabase →
Authentication → Providers → Google → Enable va client ID/secret. Shundan keyin
`external.google` `true` bo'ladi — kod o'zgarmaydi.

**Telegram yoqish:** @BotFather'dan bot (`/newbot`), `/setdomain` yoki
`/widget:domains` orqali sayt manzilini tasdiqlash, keyin:

```bash
supabase secrets set TELEGRAM_BOT_TOKEN=... TELEGRAM_BOT_USERNAME=... SITE_ORIGIN=https://keleshek-ai.uz
supabase functions deploy telegram-auth --no-verify-jwt
```

Bu mashinada `supabase` CLI ishlamaydi, shuning uchun muqobil yo'l —
Management API skripti: dashboard → Account settings → Access tokens →
«New token» qiymatini `local-stack/supabase-token.txt` fayliga yozing
(fayl `.gitignore`da, hech qachon repo'ga yoki chatga tushmaydi), so'ng:

```bash
npm run edge:deploy telegram-auth -- --no-verify-jwt
```

«Verify JWT» o'chiriq bo'lishi shart: kirish paytida foydalanuvchida hali JWT
bo'lmaydi. Xavfsizlik JWT'da emas — Telegram payload'i serverda bot token bilan
tekshiriladi (`SHA256(bot_token)` kalitli HMAC-SHA256), `auth_date` 5 daqiqadan
eskirgan bo'lsa rad etiladi. Token brauzerga hech qachon chiqmaydi.

Telegram hisobiga elektron pochta so'ralmaydi: hisob
`tg_<id>@telegram.invalid` (RFC 6761 — yetkazib bo'lmaydigan domeyn) va bot
token'dan keltirib chiqarilgan parol bilan ochiladi. Parol saqlanmaydi, javobga
chiqmaydi, aylantirib yangilanmaydi (GoTrue parol o'zgarganda barcha eski
sessiyalarni bekor qiladi).

Rol tanlovi: OAuth hisobi ochilganda foydalanuvchi student/teacher/parent
tanlaydi (`confirm_signup_role`), admin/mentor/super_admin bu yo'l bilan
**berilmaydi**. Funksiya faqat o'z hisobiga, faqat hisob ochilganidan keyingi
24 soat ichida va faqat `student` bilan boshlangan hisobda ishlaydi;
`telegram_accounts` jadvali brauzerdan to'liq yashirin (RLS + grantlar
`service_role`da).

Tekshirish: `npm run db:telegram:test` (bazaning alohida nusxasida, jonli
ma'lumotlarga tegmaydi).

## Ma'lumot bazasi

```bash
supabase db push          # supabase/migrations/*.sql ketma-ket qo'llanadi
```

AI uchun muhim migratsiya: `20261209100400_ai_mentor.sql`

- `conversations` / `chat_messages` — mentor suhbatlari (token va latency bilan)
- `ai_usage` — har bir AI so'rovi; kunlik limit shu jadvaldan sanaladi
- `platform_settings` — `ai.daily_limit` (standart 60), `ai.provider`, `ai.model`,
  `ai.mentor_enabled`

Video uchun muhim ustunlar: `video_files.storage_path` (`20261210235500` —
transkodlanmagan asl fayl kaliti) va `video_playback_sessions.lesson_id`
(`20261210235000` — yurish nuqtasi qaysi darsga tegishli ekanini saqlaydi).

Limitni o'zgartirish:

```sql
update public.platform_settings
   set value = '{"value": 100}'::jsonb
 where key = 'ai.daily_limit';
```

AI kalitining haqiqiy holati `platform_settings`da saqlanmaydi: Edge Function kalitni
oʻz muhitidan tekshiradi va har javobga `configured` (`true`/`false`) hamda `source`
(`gemini`/`openai` yoki `rules`) qoʻshadi. Kalit boʻlmasa javob test javoblaridan
qoida boʻyicha hisoblanadi va buni foydalanuvchiga ochiq aytadi.

## Admin hisobi

Rol manbai — `public.user_roles` jadvali: `is_admin()` → `has_role(auth.uid(), 'admin')`
(`20261209100000_rbac_roles_and_guard.sql`). JWT `app_metadata` rol emas, token faqat
`sub` beradi; `profiles.role` esa `sync_profile_role()` triggeri orqali `user_roles`dan
qayta yoziladi, o'zgartirishsa `guard_profile_role_change()` bilan faqat admin ishida.
Birinchi admin (real Supabase):

```sql
insert into public.user_roles (user_id, role) values ('<uuid>', 'admin'), ('<uuid>', 'super_admin');
update public.profiles set role = 'super_admin' where id = '<uuid>';
```

Lokal stackda bitta buyruq: `node local-stack/cli.mjs admin siz@pochta.uz <parol>`.

## Xavfsizlik chegarasi

Server tomonida qat'iy qilinadiganlar (mijoz kodiga ishonilmaydi):

| Nima | Qayerda |
| --- | --- |
| Rol, `is_active`, o'z hisobini o'chirish | `guard_user_roles`, `guard_profile_role_change`, `admin_*` RPC'lar |
| Kurs egasi va moderatsiya | `guard_course_ownership`, `reset_moderation_on_publish` |
| Kurs reytingi (`rating`, `review_count`) | `guard_course_trust_fields` — faqat sharhlardan |
| Ustoz «tasdiqlangan» belgisi va reytingi | `guard_teacher_profile_trust_fields` |
| To'lov holati | `guard_enrollment_payment` + `payments_insert_own` (mijoz faqat `pending`) |
| Pullik kurs yozuvi | `start_course_purchase(p_course_id)` (`20261211007000`) — SECURITY DEFINER RPC: `pending` yozuv + `manual` toʻlov niyati + bildirishnoma yaratadi. Funksiya ichida JWT roli (`authenticated`), `auth.uid()`, kursning `published`/pullikligi va «muallif oʻz kursini sotmaydi» tekshiriladi; bepul kurs va takroriy soʻrov rad etiladi (iddempotent) |
| Kurs bosqichi (`progress`, `completed`, `completed_at`) | `enrollments_guard_progress` — `lesson_progress`dan serverda qayta hisoblanadi, mijoz yozgan foiz emas |
| Yozuvidan chiqish | `enrollments_delete_own` (`20261211006000`) — faqat oʻz qatori; mijoz oʻchirgandan keyin qatorni qayta oʻqib tekshiradi (RLS DELETEʼni 0 qator bilan «muvaffaqiyat» qilib qaytaradi) |
| Darsga kirish huquqi | `can_view_lesson(lesson_id, user_id)` — RLS siyosati va `video-playback` bitta shu qoidani chaqiradi. Yozilmagan oʻquvchiga darslar koʻrinmaydi, shuning uchun `CourseDetail` «darslar yoʻq» demaydi — «kursga yozilgunicha koʻrinmaydi» yozadi |
| Video sessiyasi | `video-playback` edge funksiyasi: JWT + yozuv tekshiruvi, 3 qurilma, 60 daqiqalik signed URL |
| Video chunklarini yuklash | `video-upload` edge funksiyasi + `can_manage_lesson(lesson_id, user_id)` (`20261211012000`): token bo'lmasa 401, `video_uploads.user_id ≠ JWT sub` bo'lsa 403, dars ustozning bo'lmasa 403, `chunkIndex ≥ total_chunks` bo'lsa 400. `total_chunks` mijoz so'zidan emas, baza qatoridan olinadi; chunk yetishmasa fayl «tayyor» deb yozilmaydi — upload `failed` |
| Video fayli qatori (`video_files`) | `videofiles_select` endi `can_view_lesson(lesson_id, auth.uid())` — sotib olmagan o'quvchi fayl yo'li, hajmi va `processing_error` matnini o'qiy olmaydi |
| Transkod yo'q muhitda metadata | `video-upload` `qualities: []` va `hls_playlist_path: null` yozadi — soxta «480p/720p/1080p» ro'yxati yaratilmaydi, pleyer asl faylni signed URL orqali oladi |
| Video bo'yicha yakun | `video_watch_history` — mijoz INSERT/UPDATE siyosati yo'q; `apply_watch_completion` faqat `service_role` JWT bilan (95% → dars bajarilgan) |
| Darsni qo'lda «bajarildi» deb yozish | `lesson_progress_completion_guard` — yuklangan video fayli (`video_files.processing_status = 'completed'`) bo'lgan darsni mijoz yakunlay olmaydi, faqat server |
| Sertifikat (`certificates`) | `20261211003000` — jadvalda mijoz uchun INSERT/UPDATE/DELETE siyosati yo'q; qatorni faqat `certificates_on_completion` triggeri (`issue_certificate_for`) ochadi, raqam (`KELESHEK-YYYY-XXXXXXXXXX`), URL va sanani server yasaydi. Bosqich `enrollment_progress_of()` 100 bo'lmasa funksiya `course_not_completed` qaytaradi; `certificate_verify(number)` RPC'si ega ismi, kurs nomi, ustoz va sanadan boshqa ustun chiqarmaydi |
| Katalog (kasblar/universitetlar) | `20261209100100` — o'qish `is_active OR is_admin()`, yozish faqat `is_admin()`. Admin paneli — yagona yozuvchi; RLS PATCH/DELETE'ni xato emas, «0 qator» qilib qaytaradi, shuning uchun tekshiruv qatorning o'zi o'zgarmaganini ham solishtiradi |
| Test banki (`assessment_questions`) | `20261209100200` — o'qish `is_active OR is_admin()`, yozish faqat `is_admin()`. Ball beruvchi variantlar `domain_weights`da saqlanadi, interfeysda emas — o'quvchi qaysi javob qancha ballini oldindan bilmaydi. `db:selftest` qoralama savol anonga ko'rinmasligini va o'quvchi INSERT/PATCH qila olmasligini tekshiradi |
| Natija — dalilsiz yozilmaydi | `guard_assessment_result_evidence`: urinish va javoblar shart |
| Test javoblari va baholash | `grade_quiz()` RPC — to'g'ri javob mijozga chiqmaydi |
| Video tahlili | `video_analytics` INSERT faqat o'z `user_id`si yoki `NULL` |
| AI limiti, kvota | `ai_usage` (yozuvi faqat Edge Function'da), `ai_rate_limit_remaining()`. Mehmon (JWT'siz) limiti ikki qatlam: IP bo'yicha 20/kun + `ai_usage`'dagi `user_id`-siz yozuvlardan sanaladigan 200/kun umumiy kvota — ikkinchisi `x-forwarded-for`ni almashtirib aylanib o'tib bo'lmaydi |
| Tarif darvozalari | Yagona manba — `has_premium()` / `has_premium(uuid)` (`user_entitlement()` iqlimi). Klient (`src/lib/entitlement.ts`), yo'l xaritasi INSERT RLS siyosatlari va AI kvotasi shu bitta functionni o'qiydi. `platform_settings.billing.tier_limits_enabled = false` bo'lsa function hammasiga `true` qaytaradi, ya'ni cheklovlar vaqtincha o'chiq (2026-12-15 holati); `true` yoki qator bo'lmasa obuna bo'yicha hisoblanadi. Qaytarish — bitta UPDATE, redeploy shart emas: `node scripts/apply-prod-sql.mjs --sql "update public.platform_settings set value='{\"value\": true}'::jsonb where key='billing.tier_limits_enabled'"` |
| Anon o'qish doirasi | `20261212120000_close_legacy_anon_read_policies.sql` — erta bosqichdagi uchta `USING (true)` siyosatni o'chiradi (`profiles_select_public`, `test_results_select_anon`, `test_results_insert_anon`). Keyinroq qo'shilgan cheklovli siyosatlar eski og'ni yopmaydi: Postgres RLS'da bir necha permissive siyosat OR qilinadi, ya'ni bittasi `true` bo'lsa jadval ochiq qoladi |
| Murojaat qutisi (`feedback_messages`) | `20261215130000` — anon uchun siyosat yo'q, `authenticated` faqat o'z qatorini ko'radi/yozadi. `status`, `admin_reply`, `replied_at`, `replied_by` mijozdan kelmaydi: INSERT siyosati ularni NULL/majburiy `yangi` qiladi, UPDATE ruxsati umuman berilmagan. Holat va javobni faqat `admin_feedback_update` (`require_admin('feedback_manage')`) yozadi va `activity_logs`ga tushadi |
| Chirash hisoboti (mehmon) | `20261215190000` — `submit_error_report(p_message, p_page, p_device)`: matnni ilova yasaydi (`errorDigest()`), shuning uchun bu yo'l hisobsiz ham ishlaydi; `kind` funksiya ichida qattiq `xato`, `user_id IS NULL → kind='xato'` CHECK bilan boglangan. Chegaralar serverda: qurilma bo'yicha soatiga 3, qurilma bo'yicha 24 soatlik takror, butun platforma bo'yicha 24 soatda 300. `device_id` — foydalanuvchi identifikatori emas, faqat spam chegarasi; erkin matnli «fikr/tavsiya» kirishni talab qiladi |

O'z-o'zini kuzatishdan voz kechilgan chegaralar (mahsulot dizayni mijoz trafigiga
asoslangan, shuning uchun trigger qilinmagan): `lesson_progress` («darsni bajardim»
tugmasi — yuklangan video fayli bo'lgan darslar bundan mustasno, ular `20261211005000`
guard triggeri orqali faqat serverda yakunlanadi),
`roadmaps/roadmap_stages/roadmap_tasks`. `course_enrollments` endi shu
ro'yxatda emas: bosqich `lesson_progress`dan serverda qayta hisoblanadi, ya'ni
o'quvchi foizni o'zi ko'tara olmaydi — faqat video bo'lmagan darslarni belgilay oladi.
Sertifikat shu zanjirning natijasi — uni mijoz so'ray olmaydi:
`certificates` jadvaliga INSERT/UPDATE/DELETE siyosatlari ataylab yo'q, qatorni
faqat `course_enrollments.completed` haqiqatan 100% bo'lgandagi trigger ochadi
(`db:selftest`dagi «sertifikat» tekshiruvi 50% da qator yo'qligini, 100% da bitta
raqam chiqishini va mijoz yozib bo'olmasligini tekshiradi). Brauzerda ham shu
haqiqat ko'rinadi: `KursDetail`da «Bajarildi» bosilgach bosqich 100% ga chiqadi,
`/sertifikatlar` serverdagi raqamni (`KELESHEK-2026-…`) ko'rsatadi, `/sertifikat/<raqam>`
esa `certificate_verify` RPC javobini — «kurs bahosi, imzo yoki qog'oz nusxasi unda
tasdiqlanmaydi» degan eslatma bilan.

Sessiya tiklanishi (`authStore.initialize` / `onAuthStateChange`): profil bitta so'rov bilan
o'qiladi — qayta-urinish sikli faqat ro'yxatdan o'tish/sign-in paytida kerak, chunki qatorni
trigger o'sha vaqtda yaratadi. Javob bo'sh kelsa va xato bo'lmasa qator rostdan yo'q
(hisob o'chirilgan) — keshlangan profil tushirib tashlanadi; so'rov umundan chiqmasa
(offlayn) eski qiymat saqlanadi.

## Kurs sotib olish oqimi

Provayder ulanmagan muhitda pullik kurs «sotib olish mumkin emas» degani emas —
toʻlov **niyati** yaratiladi va hech qayerda «toʻlov oʻtdi» deb yozilmaydi:

1. **Mehmon** tugma bosmaydi: «Sotib olish uchun tizimga kiring» havolasi
   `/kirish?redirect=/kurslar/<id>` ga olib boradi. Yozuv hisobga bogʻlanadi,
   bepul kursdagi kabi brauzerga tushirib qoldirilmaydi.
2. **Kirgan oʻquvchi** `start_course_purchase` RPCʼsini chaqiradi:
   `course_enrollments` → `pending`, `payments` → `pending` + `is_test=true`,
   foydalanuvchiga «Toʻlov soʻrovi yuborildi» bildirishnomasi. `CourseDetail`
   va `MyLearning` «Toʻlov tasdiqlanishi kutilmoqda» deydi, darslar roʻyxati esa
   `is_preview` darslar bilan cheklangan qoladi (sarlavhadagi hisob
   «N ochiq dars» deb belgilanadi, bosqich hisoblanmaydi).
3. **Mijoz holatni oʻzgartira olmaydi**: `payment_status` PATCHʼi
   `guard_enrollment_payment` (42501) bilan qaytadi, toʻlovsiz yozuv INSERTʼi
   `enrollments_insert_own` bilan rad etiladi. Eskirgan sessiya (JWTʼdagi
   `sub` bazada yoʻq) `user_id_fkey` xatosini beradi — interfeys SQL matnini
   koʻrsatmaydi, «tizimga kirish kerak» deydi.
4. **Administrator** (`Boshqaruv paneli → Toʻlovlar → Holatni oʻzgartirish`)
   `tushgan` deb belgilasa, `admin_verify_payment` yozuvni `completed`ga
   oʻtkazadi, `provider='manual'` boʻlgani uchun `is_test=false` boʻladi,
   bildirishnoma yuboradi va faoliyat jurnaliga yozadi. Oʻquvchi sahifani
   yangilasa darslar ochiladi.

Zanjir `npm run db:selftest`da qoplangan: anon/bepul rad etilishi, niyat tanasi,
RLS bilan yopilgan dars, mijozning PATCH/INSERT urinishlari, idempotentlik va
admin tasdiqidan keyin darsning ochilishi.

## Hozircha bajarilmaydigan va'dalar

To'lov provayderi ulanmagan: `start_course_purchase` haqiqiy toʻlov
redirectʼini emas, `pending` niyat qatorini yaratadi («pul hali yechilmadi»
deb yoziladi), «toʻlov muvaffaqiyatli» xabari esa umuman berilmaydi. Real
Payme/Click/Uzum integratsiyasi Edge Function tomonida redirect + webhook
qoʻshilguncha tasdiq administrator qoʻlida qoladi.

`notification_preferences` hozir server tomonida to'rt yo'lda o'qiladi:
`announcement` turidagi xabar `notify_users()` ichida `prefs->>'offers'`ni tekshiradi
(`20261211008000_announcement_preferences.sql:37-40`), `test_results`, `new_mentors` va
`university_news` esa `notif_pref_enabled()` orqali
(`20261211193000_notification_kinds.sql:46, 109, 149`). Tanlovni o'chirgan hisob xabar
oluvchilar ro'yxatidan chiqarib tashlanadi, administrator esa hisobotda qancha kishi
olmaganini ko'radi (`20261211008000:130`). `ai_tips` uchun manba yo'q (pg_cron/pg_net yo'q)
— bu tugma Sozlamalarda bloklangan holatda ko'rsatiladi. Qolgan kalitlar (`course`,
`lesson`, `payment`, `roadmap`, `mentor`, `system`) hali hech qayerda o'qilmaydi.

### Sozlamalar — bildirishnoma tanlamalari (`src/pages/Settings.tsx`)

Bu yerda uchta halollik xatosi tuzatildi:

1. **Besh tugmadan toʻrtasi hech narsani toʻxtatmas edi.** `new_mentors`,
   `test_results` va `university_news` qatorga yozilardi, lekin bunday
   bildirishnomani yaratadigan manba umuman yoʻq edi. Keyinroq ularning
   uchtasi server tomonida ulandi (`20261211193000_notification_kinds.sql`),
   shuning uchun interfeysda `enforced: true` belgilangan. Hozir manbasiz
   qolgan yagona tugma — `ai_tips`: u oʻchirilgan holatda koʻrsatiladi,
   yonida «platforma bu xabarni hozir yubormaydi» belgisi, switch bloklangan
   va `title`da sababi yozilgan (`src/pages/Settings.tsx:42-50`).
2. **Standart qiymat serverga mos kelmas edi.** `offers: false` deb
   koʻrsatilardi, ammo `notify_users()`da qator yoki kalit boʻlmasa xabar
   yuboriladi — yaʼni foydalanuvchi «oʻchirilgan» deb oʻylab yurganida
   eʼlonlar boraverardi. Endi default `true`; qator umuman boʻlmasa esa
   «Tanlamalar hali bazada saqlanmagan» ogohlantirishi chiqadi.
3. **«Saqlandi» yolgʻon boʻlishi mumkin edi.** RLS ostida `upsert` xato
   qaytarmay, birorta qatorga tegmasdan qolishi mumkin. `handleSavePrefs`
   endi yozuvni qayta oʻqib tekshiradi: qator topilmasa xabar chiqmaydi,
   «saqlanmadi» degan error koʻrsatiladi.

Qoʻshimcha tuzatish: `/sozlamalar` sahifasi `AuthGate` ichida emas va
`initialized`ni kutmasdan `!user` bilan `/kirish`ga haydayotgan edi —
sahifani F5 qilgan foydalanuvchi sessiyasi tirik boʻlsa ham chiqib
ketgan holatda qolardi. Endi yoʻnaltirish `initialized && !user`
shartiga bogʻlangan, tekshiruv tugaguncha «Sessiya tekshirilmoqda…» chiqadi.
Xuddi shu xato `/natijalar`da ham bor edi: sessiya hali oʻqilmaganida sahifa
«natija yoʻq» deb `Test.tsx`ga qaytarib yuborardi, yaʼni refresh saqlangan
natijani koʻrsatmas edi. Endi `Results.tsx` ham `initialized`ni kutadi.

Video uchun chunkli (uzilmasdan davom etadigan) yuklash funksiyasi
`supabase/functions/video-upload`da tayyor va `db:selftest`da qoplangan, lekin
interfeysda ulanmagan: `src/components/VideoUpload.tsx` sahifalarga
joylashtirilmagan, chunki u muvaffaqiyatni brauzerda `setTimeout` bilan
«simulyatsiya» qiladi — bunday tasdiqni koʻrsatmaymiz. Ustoz `TeacherDashboard`da
faylni bitta soʻrovda yuklaydi.

`src/pages/Dashboard.tsx` ham marshrutda emas: `src/config/routes.ts` uni
chaqirmaydi, o'quvchi vazifalari `StudentDashboard`da (`dashboardStore.fetchTasks`)
ko'rsatiladi. Fayl saqlangan, lekin interfeysda hech qanday ma'lumot chiqarmaydi —
shuning uchun uni «bajarilgan sahifa» deb hisoblamaymiz.

## Video o'ynatish

`videos` bucketi yopiq (`public = false`), shuning uchun fayl manzili brauzerga
hech qachon berilmaydi. Oqim:

1. Ustoz `TeacherDashboard → ManageCourse`da faylni `videos` bucketiga
   `<ustoz_id>/<kurs_id>/<vaqt>-<nom>` kaliti bilan yuklaydi; dars saqlanganda
   `video_files` qatoriga shu kalit `storage_path` ustunida yoziladi
   (`processing_status = 'completed'`).
2. `SecureVideoPlayer` `video-playback` funksiyasiga `init_session` yuboradi.
   Funksiya JWT egasidan `can_view_lesson()` shartini so'raydi (ochiq dars, yoki
   tasdiqlangan yozuv, yoki kurs ustoz/admin), sessiya ochadi va 60 daqiqalik
   signed URL + suv belgisi matnini qaytaradi.
3. Har 10 sekundda `heartbeat`: `video_watch_history` shu yerdan yangilanadi va
   95% dan oshirasi dars `lesson_progress`da server tomonida «bajarilgan» deb
   belgilanadi (`apply_watch_completion`), kurs bosqichi esa
   `enrollments_guard_progress` triggeri orqali shundan qayta hisoblanadi; bir
   foydalanuvchining 3 ta faol sessiyasidan ko'pi yopiladi.

`video_watch_history`ga mijoz yozmaydi (INSERT/UPDATE siyosatlari olib
tashlangan — `20261211001000`), `apply_watch_completion`ni esa mijoz chaqira
olmaydi: funksiya `request.jwt.claims`dagi rolni tekshiradi va `service_role`
bo'lmasa 42501 qaytaradi (`20261211002000`). Ya'ni «videoni ko'rdim» degan
holat faqat imzolangan sessiya orqali keladi, brauzerdan emas.

Lokal stack signed URL'ni HMAC bilan o'zi imzolar (`local-stack/storage.mjs`):
muddati o'tgan yoki buzilgan token 403 qaytadi va fayl berilmaydi — bu
`db:selftest`dagi «kurs bosqichi va video huquqi» tekshiruvida qat'iy sinovdan o'tadi.

**Bu lokal muhitda tekshirilmagan narsa:** ffmpeg yo'q, shuning uchun HLS
(`master.m3u8` / sifat darajalari) yaratilmaydi. Kod signed URL va sessiya
mantiqini isbotlaydi, lekin haqiqiy kadr-dekodlash va sifat almashtirish faqat
transkod quvshuri bo'lgan muhitda sinovdan o'tadi.

### Videolar Oracle Cloud'da (Always Free, 20 GB)

Supabase Free planida video uchun joy kam: 50 MB/fayl va oyiga 10 GB chiqish
trafigi ≈ 25 dars / ~250 ko'rish. Oracle Cloud Always Free buche: 20 GB
(standart) va oyiga 10 GB chiqish trafigi, hajm orttacha $0. Shuning uchun
`video_files.storage_backend` ustuni qatorning **qayerda** yotishini yozadi
(`supabase` | `oracle`, `20261219120000`) — bitta `storage_path` ustuni
ikkala manbaga ham havola bera oladi, farqini taxmin qilish esa o'quvchiga
tushunarsiz 404 bo'ladi.

**OCI konsolda qadamlar** (bitta marta, owner amali):

1. Oracle hesab → *Object Storage* → yuqoridagi **Namespace** ni yozib oling.
2. *Compatibility* → *Create Bucket*: `keleshek-videos`, **Private**.
   Bucket tashqariga o'qilmasin — fayllar faqat muddatli havola orqali beriladi.
3. Profile (ruhdagi ism) → *My credentials* → *Auth tokens* → **Customer Secret
   Keys** → *Create Secret Key*. Chiqqan **Access Key** va **Secret Key** ni
   darhol saqlab oling (bet yopilsa secret qayta ko'rsatilmaydi).
4. Endpoint — mintaqangizga qarab:
   `https://<namespace>.compat.objectstorage.<region>.oraclecloud.com`
   (path-style, `forcePathStyle: true`). Virtual-host ko'rinishi ham ishlaydi:
   `https://<bucket>.vhcompat.objectstorage.<region>.oraclecloud.com`.
   Home region `us-ashburn-1` bo'lsa ham S3-uyg'un uchun istalgan mintaqani
   tanlash mumkin — `OBJECT_REGION` shunga mos bo'lsin.
5. Siyosaga ehtiyoj yo'q (Customer Secret Key to'g'ridan-to'g'ri foydalanuvchi
   nomidan ishlaydi), lekin IAM'da *objectstorage* read/write huquqi bo'lgan
   guruhga kirganingizni tekshiring.
6. `cp local-stack/oracle-secret.example.json local-stack/oracle-secret.json`
   va qiymatlarni yozing. **Fayl gitignore'da** — kalit repo'ga tushsa butun
   bucket ochiladi.

```bash
node scripts/oracle-video.mjs check                 # sozlama + bog'lanish
node scripts/oracle-video.mjs probe                 # yoz→o'q→o'chir (imzo sinovi)
node scripts/oracle-video.mjs upload dars01.mp4 \
  --lesson <dars-uuid> --duration 842 --title "Frontend asoslari" --register
node scripts/oracle-video.mjs list --prefix videos/
```

Yuklash **multipart**: 16 MB bo'laklar (`--part-mb`), uzilsa bo'lak qayta
yuboriladi, edge/brauzer xotirasiga cheksiz fayl sig'dirilmaydi.
`--register` `video_files` qatorini Management API orqali PROD'ga yozadi
(`storage_backend='oracle'`); `--register` siz CLI tayyor SQL chiqaradi —
lokal stackda `node local-stack/cli.mjs sql` bilan sinash mumkin.

Edge tomoni: `video-playback` qatorning `storage_backend`iga qarab Supabase
signed URL yoki OCI presigned URL beradi. Faqatlash uchun 4 ta secret yetarli —
`deploy-edge.mjs` orqali qayta joylangandan keyin:

```bash
npx supabase functions secrets set VIDEO_PROVIDER=oracle \
  OBJECT_ENDPOINT=https://<namespace>.compat.objectstorage.<region>.oraclecloud.com \
  OBJECT_REGION=<region> OBJECT_BUCKET=keleshek-videos \
  OBJECT_ACCESS_KEY_ID=... OBJECT_SECRET_ACCESS_KEY=...
```

`VIDEO_PROVIDER` sozlanmasa (hozirgi holat) **hech narsa o'zgarmaydi** —
funksiya avvalgi Supabase yo'lidan ishlaydi. Shu sabab kalitlar paydo
bo'lgunicha edge qayta joylanmadi.

**Sinalgan / sinalmagan:** imzo mantig'i botocore (AWS rasmiy kutubxonasi) bilan
54 ta tekshiruvda solishtiriladi — `npm run verify:oracle` (header imzolari,
multipart create/list/complete, bo'shliq/kirill/qavsli kalitlar, presigned
URL'lar). Ustoz paneli + edge funksiyalari esa S3-uyg'un **emulyatori** ustida
to'liq oqim sifatida sinaladi:

```bash
npm run db:oracle:test    # supabase 21/21 + oracle 44/44 (nusxa bazada)
```

Test `local-stack/oracle-upload-test.mjs` ikki jarayonda yuradi (edge funksiyasi
env'ni modul yuklanishida o'qiydi): birinchi fazada `VIDEO_PROVIDER` sozlanmagan
— eski chunk yo'li, ikkinchisida kalitlar berilgan — `init → presigned PUT →
complete → video-playback` haqiqiy `supabase/functions/*` kodi orqali. Haqiqiy
OCI so'rovlari (check/probe/upload) tenancy kalitlari bo'lganda birinchi marta
sinovdan o'tadi; shuning uchun birinchi kurs videosi `probe` → kichik fayl →
`--register` tartibida tekshirilsin.

**Brauzer → Oracle.** Ustoz paneli vidoni endi `video-upload` orqali yuboradi
(`src/lib/videoUpload.ts`): `init` qaysi manba ishlatilishini aytadi
(`backend`), Oracle bo'lsa funksiya bo'lakkalab presigned PUT havolalarini
beradi, brauzer ularni to'g'ridan-to'g'ri bucketga yozadi, `complete` esa
ro'yxatni **serverdan** (ListParts) oladi — mijozning «men yubordim» degani
hech qayerda ishonilmaydi. Qaysi manba ishlatilgani `video_uploads.storage_backend`
da qoladi va `video_files`ga ko'chiriladi. Kurs hali saqlanmagan (qoralama)
bo'lsa `video_files` qatori dars yaratilganda qo'shiladi.

Buning ishlashi uchun bucketda **CORS** qoidasi kerak (owner amali, OCI konsol
→ bucket → *Bucket Pre-configured CORS* yoki *Edit CORS configuration*):

```xml
<?xml version="1.0" encoding="UTF-8"?>
<CORSConfig>
  <CORSRule>
    <AllowedOrigin>https://keleshek-ai.uz</AllowedOrigin>
    <AllowedMethod>PUT</AllowedMethod>
    <AllowedHeader>*</AllowedHeader>
    <ExposeHeader>ETag</ExposeHeader>
    <MaxAgeSeconds>3600</MaxAgeSeconds>
  </CORSRule>
</CORSConfig>
```

`ExposeHeader ETag` shart: bo'lak javobidagi ETag brauzerda o'qilmasa ham
server ListParts orqali oladi, lekin CORS'da bo'lmasa PUT bloklanadi.

## Ma'lumot kelib chiqishi

- `universities` (217) va `university_programs` (1706) — `local-stack/import-universities.mjs`
  kataloqdan yuklagan yozuvlari, `verification_status = 'unverified'`; UI buni har bir
  kartada va «tasdiqlanmagan» bannerida aytadi. `seed.sql`dagi 18 OTMning reytingi, sharh
  soni va rankingi `0 / 0 / NULL` qilib qoldirilgan — ular hech qanday haqiqiy sharhga
  asoslanmagan namuna sonlari edi, interfeys endi «baholanmagan» deydi. Backend ulanmagan
  holda ishlatiladigan statik katalog (`src/data/universities.ts`) ham shu qiymatlarni
  `universitySource.ts:fromStatic()`da nolga aylantiradi.
- `careers` (11), `assessment_questions` (75 — 48 asosiy + 27 adaptiv shox) — `supabase/seed.sql`.
- `university_programs` (1706) — vazirlik toʻplamida faqat ayrim OTMlarning
  dasturlari bor: 217 universitetning 121 tasida hali bitta ham dastur yoʻq.
  Dasturlarni admin «Universitetlar → Taʼlim dasturlari» boʻlimidan qoʻlda
  kiritadi (`listPrograms/saveProgram/deleteProgram`, RLS: `is_admin()`), biz
  yoʻq dasturni oʻylab topmaymiz — panel boʻsh boʻlsa «hali bitta ham dastur
  kiritilmagan» deb yoziladi.
- Demo hisoblar (`Dilnoza`, `Aziza`, `Sardor`, `Nodira`) — namoyish uchun, ro'yxatdan
  o'tish orqali yaratilgan; `teacher_profiles` yozuvi ham shu foydalanuvchi formasi
  (`src/components/TeacherProfilePanel.tsx`) orqali qo'lda kiritilgan.
- `course_reviews`, `video_files`, `video_watch_history` — boʻsh; hech qanday
  soxta sharh yoki koʻrilgan dars qoʻshilmagan. Reyting boʻlmasa UI «baholanmagan»
  deydi, `0` chiqarmaydi. `payments` va `course_enrollments`da esa bittadan
  namoyish yozuvi bor: `demo-paid-course.mjs` kursiga `gulnora.xarid@example.uz`
  hisobi brauzerda sotib olingan (toʻlov `captured`, yozuv `completed`) —
  xarid oqimini koʻrsatish uchun, haqiqiy pul yechilmagan.
- Bosh sahifadagi «Mos kasblar ekrani» (`src/pages/Home.tsx`) endi oʻylab topilgan
  foiz koʻrsatmaydi. Avval u statik kartalarning yoniga `96 / 92 / 88%` yozib
  qoʻygan edi. Test topshirilmagan boʻlsa katalogdagi haqiqiy kasblar raqamsiz va
  progressiz chiqadi («Katalogdan»); natija boʻlsa `scoreAssessment` chiqargan
  haqiqiy ballar («Sizning natijangiz»), kartalar esa `resolveCareer` orqali
  bazodan yangilanadi. Sahifadagi «Test boʻlimi» soni ham `BANK_CATEGORIES.length`dan
  olinadi — avval «5» deb yozilgan edi, aslida 6. Maketdagi 65% progress qoldi:
  ustida «Namoyish» yozuvi va «haqiqiy hisob-kitob panel va yoʻl xaritasida» degan
  izoh bor.

## Test savollar banki

`src/lib/assessmentSource.ts` — `Test.tsx` savollarni endi `assessment_questions` +
`assessment_options` embed so'rovi orqali oladi. Avval savollar faqat
`src/data/assessmentBank.ts`dan o'qilardi, admin paneli (`QuestionsSection.tsx`) esa
bazani tahrirlayotgan edi: administrator matnni o'zgartirsa yoki savolni o'chirsa,
o'quvchi baribir eski savolni ko'rardi. Endi tahrir ko'rinadi — INT-01 matni bazada
almashtirilib brauzerda tekshirildi, so'ng qaytarildi.

Statik fayl fallback bo'lib qoladi va bu holat yashirilmaydi: sahifa «Savollar banki
ma'lumot bazasidan o'qildi — 75 ta savol» yoki «…statik bank ishlatilmoqda» deb yozadi.
Bank quyidagi holatlarda rad etiladi (qisman bank natijani buzadi): biror savolning
turi interfeysda yo'q (`ranking`), bitta ham varianti yo'q yoki shkalasi buzilgan,
yoki savollar soni statik bankdan kam. Masalan, bazada bitta savolni
o'chirganda ilova 74 savollik bankni bermaydi — 74 va 75 savolning ballari bir xil
maxrajga bo'linmaydi.

## Adaptiv shoxlanish (show_if)

Bankdagi 48 savol har bir o'quvchiga ko'rinadi (`CORE_QUESTIONS`), qolgan 27 tasi
esa javoblarga qarab ochiladi (`TOTAL_QUESTIONS` = 75). Shart `show_if` ustunida
(saqlanadi) va `followUp` maydonida (kodda) turadi:
`[{"when":"INT-07","options":["coding"]}]` — ya'ni savol faqat INT-07 da «coding»
tanlanganda ko'rinadi; bir nechta shart OR ma'nosida. Slider triggerlari `min`
bilan tekshiriladi (`{"when":"SKI-08","min":4}`).

- `src/lib/adaptiveBank.ts` — ko'rinish filtrı (`visibleQuestions`) va bankni
  tekshiruvchi `branchIssues` / `branchOrderIssues` (trigger bankda bor, o'zini
  chaqirmaydi, variant kaliti mavjud, shox o'z triggeridan KEYIN turadi).
- `Test.tsx`, `testStore.ts`, `scoreAssessment` — indeks, progress va ballar
  faqat KO'RINGAN savollar bo'yicha yuradi. Yashirin shoxga javob hisobga
  kirmaydi va serverga yuborilmaydi; qamrov yashirin savollar uchun jazolanmaydi.
- Tekshiruv: `npm run verify:scoring` (§10 adaptiv simulyatsiya) va
  `npm run verify:bank` (bazadagi `show_if` tuzilmasi + shoxlar soni).
- Baza tomonda `20261213220000_assessment_show_if.sql` `show_if jsonb` ustuni va
  uning shaklini `jsonb_path_exists` bilan tekshiruvchi CHECK qo'yadi.

`npm run verify:bank` ikkala tomonni solishtiradi: kodlar, turlar, variantlar,
RIASEC/kasb og'irliklari, shkala va bo'lim ichidagi tartib. Matn farqi xato emas —
admin tahriri bazada yashaydi; og'irlik yoki tuzilma farqi esa xato, chunki
fallback ishlatilganda boshqa ball chiqadi. Hozir 75/75 savol bir xil.

`scoreAssessment(answers, questions)` bankni parametr sifatida oladi (kiritilmasa
statik bank) — natija va uni qayta hisoblash bir xil bankdan chiqishi kerak.
`Test.tsx`dagi bo'limlar ro'yxati ham endi `BANK_CATEGORIES`dan olinadi: avval
sahifada alohida yozilgan edi va «5 ta bo'lim» kabi eski son interfeysda qolib
ketgan edi (aslida 6).
Javoblar serverga yuborilganda bazada faol bo'lmagan savolning javobi qatordan
tushib qoladi; sahifa endi «N ta javob serverga yuborilmadi — bu savollar bazada
faol emas» deb yozadi (avval bu ko'rinmasdan yo'qolardi).

## Yo'l xaritasi dvigateli

`src/lib/roadmapEngine.ts` — reja faqat mavjud ma'lumotdan tuziladi: kasb testi natijasi
(`assessmentScoring`) + kasb kartasi (`careerCardStore`dagi fanlar, bosqichlar, OTMlar).
Test natijasi bo'lmasa dvigatel umuman reja chiqarmaydi va UI buni ochiq aytadi.

- Bosqichlar: tanlovni tasdiqlash → asosiy fanlar (kartadagi eng muhim 3 fan + dvigatel
  «kuchsiz» deb topgan omillar) → kasb kartasidagi bosqichlar (3 tagacha) → hujjat topshirish.
- Muddat sinfli darajaga qarab: 11-sinf ≈ 210 kun, 10-sinf ≈ 600 kun, 9-sinf va kichik ≈ 720 kun.
- Oynalar uzluksiz va bir-biri bilan kesishmaydi; `dueInDays` o'z bosqichi ichida qoladi.
- Reja `roadmapStore` orqali saqlanadi: backend sozlangan bo'lsa `roadmaps / roadmap_stages /
  roadmap_tasks` jadvallariga yoziladi, bo'lmasa `localStorage` (`keleshek:roadmap:v1`) va UI
  «reja faqat shu brauzerda» deb yozadi.
- Progress (`progressOf`) vazifalardan qayta hisoblanadi — saqlangan `progress_percent`
  ustuniga ishonilmaydi.

Migratsiya `20261210120000_fix_roadmap_triggers.sql`: `sync_roadmap_progress()` avval
`recalc_roadmap_progress(NEW.stage_id)` ga bosqich ID'sini berib progressni doim 0 ushlab
kelgan; endi `stage_id`dan `roadmap_id` topiladi va trigger `DELETE` holatini ham qamraydi.

## Universitet katalogi va tavsiya

`src/lib/universitySource.ts` — `loadUniversityCatalog()` ma'lumot bazasidagi
`universities / university_programs / university_subjects`ni o'qiydi; backend bo'lmasa
`src/data/universities.ts` statik katalogi ishlatiladi va barcha yozuvlar
`verification: 'unverified'` bilan, «hech bir yozuv tasdiqlanmagan» e'loni bilan chiqadi.
Hero raqamlari katalogdan hisoblanadi (statik sonlar emas).

Katalog bitta so'rov bilan yuklanadi: dasturlar va fanlar `universities` ichida embed
qilib o'qiladi (avval 217 UUID'li ikkita `in (...)` so'rovi ~8 KB URL yozardi — haqiqiy
PostgREST chegarasiga uriladigan xavf). Embed ichida `is_primary` mijoz tomonida qayta
saralanadi, shuning uchun ro'yxat tartibi server tartibiga bog'liq emas.
`db:selftest` shu so'rovni tekshiradi — embed uzilsa katalog bo'sh ko'rinadi.

Haqiqiy qamrov (lokal baza, 2026-12-10): 217 faol OTM, 96 tasida `university_programs`
qatori bor — qolgan 121ida interfeys «yo'nalishlar soni kiritilmagan» deydi, 0 deb
yozmaydi.

`recommendUniversities(catalog, career)` — +45 kasb kartasida ko'rsatilgan OTM, +30 gacha
kirish fanlari mosligi, +20 gacha yo'nalish/teg mosligi; har bir sabob ochiq yoziladi va
«ball — faqat tartib uchun, kirish kafolati emas» deb ogohlantiriladi. Xuddi shu dvigatel
`CareerDetail` → «Qayerda o'qish mumkin» bo'limida ishlatiladi (statik massivni to'g'ridan-
to'g'ri o'qimaydi, katalog manbayiga bo'ysunadi).

Saqlangan universitetlar (`savedUniversitiesStore`): server yozuvi faqat UUID'li katalog
ID'lari bilan; statik ID'lar (`'1'..'18'`) `localStorage`da qoladi va «faqat shu brauzerda»
belgilanadi.

Saralash variantlari — `Nukus avval, so'ng nomi bo'yicha`, `Nomi bo'yicha (A–Z)`,
`Yo'nalishlar soni bo'yicha`. «Reyting bo'yicha» varianti olib tashlandi: katalogda
tasdiqlangan reyting yo'q, variant hech narsa qilmas edi va reytinglar bor degan
tasavur uyg'otardi. Kartada reyting o'rnini `baholanmagan` oladi, yo'nalishlar soni
bo'sh bo'lsa «kiritilmagan» deb yoziladi.

`AIAnalysis` ham xuddi shu katalogdan foydalanadi (`useUniversityCatalog`): sonlar
bazadan keladi, statik qolganda «(statik katalog)» qo'shimchasi bilan ko'rsatiladi.

## Kasblar katalogi

`src/lib/careerSource.ts` — `loadCareerCatalog()` bitta so'rovda `careers` jadvalini
`career_categories(name)`, `career_skills(name, level)`, `career_subjects(subject, importance)`
va `career_universities(universities(name))` embedlari bilan o'qiydi. Avval `Careers`,
`CareerDetail`, `Home`, `About`, `Auth`, `Results` va `Roadmap` `src/data/careers.ts`
massivini to'g'ridan-to'g'ri chaqirayotgan edi: administrator `careers` jadvalidagi maoshni
yoki ko'nikmani o'zgartirsa, o'quvchi buni ko'rmaydi. Endi ular `useCareerCatalog()` orqali
bazani o'qiydi, backend ulang bo'lmasa yoki jadval bo'sh bo'lsa statik karta ishlatiladi va
sahifa «statik katalog (backend ulanmagan)» deb buni ochiq yozadi.

`resolveCareer(card, catalog)` saqlangan test natijasi va yo'l xaritasidagi kartani ham
joriy katalogga bog'laydi — administrator maoshni o'zgartirgach, eski sessiyadan tiklangan
natijada ham yangi son ko'rinadi.

Diqqat: `career_categories(name)` — **to-one** embed. PostgREST uni massiv emas, obyekt
qaytaradi (`{"name":"Tibbiyot"}`). Mobilgrafikda bu xato tip bilan yozilgani uchun kasb
ekrani `.slice` da qulayardi; `apps/mobile/src/lib/api.ts`dagi `careerCategory()` yordamchisi
shu shaklni hisobga oladi.

Bo'sh qiymatlar son bo'lib chiqmaydi: maosh chegarasi `NULL` bo'lsa «Faoliyatga bogʻliq»,
o'qish muddati bo'lmasa «Aniqlanmagan», bozor talabi `NULL` bo'lsa «Aniqlanmagan» va izohda
«rasmiy manbada ko'rsatilmagan» deyiladi, kasb turi bo'lmasa «Ko‘rsatilmagan».
`career_skills`
bo'lmasa ko'nikmalar bo'limi bo'sh qolmaydi — «bazada hali kiritilmagan» deyiladi; ko'nikma
foizlari esa «katalogga kiritilgan taxminiy miqyos, o'lchangan imtihon natijasi emas» deb
belgilanadi. `career_roadmap` jadvali yo'q (yo'l xaritasi — tahririyat matni), shuning
uchun bazadagi yangi kasbda «Karyera yo'li» bo'limi va hero'dagi bosqich soni chiqmaydi,
«reja kiritilmagan» yoziladi.

Bosh sahifadagi «Mos kasblar ekrani» — ilustratsiya: u «Namuna» belgisi bilan chiqadi va
«foizlar haqiqiy natija emas» deb yozadi; haqiqiy foizlar faqat test dvigatelidan keladi.

`db:selftest`dagi «kasblar katalogi» tekshiruvi shu so'rovni qoplaydi: 30 ta faol karta
embedlar bilan anon uchun ochiq, `is_active=false` qoralama ne anon ne oddiy o'quvchiga
ko'rinmaydi, o'quvchining INSERT/UPDATE/DELETE amali esa ma'lumotni o'zgartirmaydi.

Katalog 2026-12-15 kuni 11 tadan 30 taga ko'baytirildi (`src/data/careers.ts` 12–30-kartalar,
`scripts/generate-careers-expansion-sql.mjs` → `20261215235000_careers_expansion.sql`).
Yangi kartalarda `salary` va `demand` ataylab `NULL`: daromad va bozor talabi bo'yicha
ishonchli manba topilmagani uchun son yoki «o'rta» degani uydirilmaydi (`careers.demand`
ustuni shu sabab `NULL` bo'ladigan qilib o'zgartirildi — `20261215234000`). Fanlar va
kirish imtihonlari 2025/2026 qabul uchun rasmiy fanlar majmuasidan (`studyDirections.ts`),
OTM bog'lanishlari esa PROD bazadagi `university_programs` qatorlaridan olingan — nom
bo'yicha emas, `direction_code` orqali.

## Fan ↔ kurs ko'prigi (`course_fans`, `20261219180000` + `20261219200000`)

Kirish fanlari (`career_subjects.subject`, `study_directions.fan1/fan2`) va kurs
kategoriyalari (`courses.category`) uch xil yozilgani uchun «shu kasbga tayyorlaydigan
kurs» degan havola umuman ishlamasdi. Migratsiya bitta kanonikal kalitni joriy qiladi:

- `public.fan_key(text)` — IMMUTABLE. Apostrof xillarini (ʻ ʼ ‘ ’ ` ´) `translate()`
  bilan **oldin** tashlaydi: `ʻ`/`ʼ` — Unicode toifasi «modifier letter», ya'ni
  `[:alnum:]` ularni HARF deb hisoblaydi va «Oʻzbek tili va adabiyoti» kaliti
  `oʻzbek-tili-va-adabiyoti` bo'lib qolardi (CASE shobiga tushmaydi, zanjir uziladi).
  Bo'shliqqa aylantirish ham noto'g'ri («o zbek»). So'ng sinonimlar bitta kalitga
  yig'iladi: `Dasturlash`/`Informatika` → `informatika`, `Ona tili`/`Adabiyot`/
  `Oʻzbek tili va adabiyoti`/`Qoraqalpoq tili va adabiyoti` → `ana-tili`,
  `Biznes` → `iqtisodiyot`, `Kasbiy (ijodiy imtihon)` → `kasbiy-imtihon`,
  `Huquqshunoslik fanlari` → `huquq`, `Boshqa` → `''` (hech narsaga mos kelmaydi).
- `course_fans(course_id, fan_key, source)` — `courses.category` trigger
  (`course_fans_sync`) va backfill orqali to'ldiriladi. O'qish hamma uchun ochiq: qator
  faqat (kurs, kalit) juftligini beradi, kursning o'zi ko'rinishi `courses` RLS'ida hal
  bo'ladi; yozish faqat administrator (`is_admin()`).
- **Trigger `SECURITY DEFINER` bo'lishi shart** (`20261219200000`). Trigger chaqiruvchi
  rolida ishlaydi: `authenticated` ustoz nomidan `course_fans`ga yozish RLS to'sig'iga
  uriladi va butun `PATCH /courses` 403 qaytadi — ya'ni kurs tahrirlash butunlay
  ishlamay qoladi. Siyosatga «o'z kursiga yozish» shobini qo'shish ham yaramaydi:
  `course_fans` siyosati `courses`ga EXISTS qilsa RLS rekursiyasi boshlanadi
  (`20261210222000`).
- `career_subjects.fan_key`, `study_directions.fan1_key`, `study_directions.fan2_key` —
  GENERATED STORED ustunlar. Ilova kalitni shu ustunlardan oladi, JS'da **ikkinchi
  normalizator yozilmaydi** (dvigatel pariteti). Funksiyani o'zgartirsang STORED
  qiymatlar QAYTA HISOBOLMAYDI — `SET subject = subject` bilan «urib» chiqish kerak.
- `fan_key` va `sync_course_fans` `PUBLIC`/`anon`dan qaytarib olinadi; trigger funksiyasi
  `authenticated`ga ochiq qoladi (else PATCH yana sinadi) — `npm run verify:grants`.
- `career_subjects.importance` — SON EMBAS, `CHECK` bilan qo'llanadigan matn
  (`asosiy`/`yuqori`/`oʻrta`). `(b ?? 0) - (a ?? 0)` ko'rinishidagi tartib `NaN` berib
  jim-jit ishlamay qoladi; mobil ekran `FAN_RANK` ro'yxati bo'yicha saralaydi.

Darvoza: `npm run db:fans:test` (`local-stack/fan-test.mjs`, 37 tekshiruv — alohida
katalogda yangi baza, jonli `pgdata`ga tegmaydi). Yuqoridagi ikki xato shu darvozada
topilgan.

PROD + lokal holat (19.12): `course_fans` 12 qator / 8 kalit, kalat kalit 0
(`career_subjects` 122 qatorning hammasi kanonik); 30 ta kasbning 30 tasida kamida bitta
kurs. Mobil `career/[slug]` ekranida «Bu kasbga tayyorlaydigan kurslar» kartasi shu
ko'prikdan quriladi.

**Veb tomoni (2-qadam, `9ea731c`)** — `src/lib/fanCourses.ts` bir marta ikki so'rov bilan
indeks quradi (`course_fans` → `status=eq.published` kurslar), `src/components/shared/FanCourses.tsx`
esa kartaga chiqadi: `/yonalishlar` kartalari `study_directions.fan1_key/fan2_key`,
kasb «Fanlar» bo'limi `career_subjects.fan_key` bo'yicha. Uch hol farq qiladi va
halol yuritiladi: indeks kelmasa yoki kalit bo'lmasa (statik kataloq) blok **umuman
chiqmaydi**; kalit bor-u mos kurs yo'q bo'lsa ham jim qolamiz — bo'lim bo'shligini
«bu yo'nalishda kurs yo'q» degan xulosa qilib yozmaymiz. Kartadagi «sabab» yorlig'i
kalit emas, fan nomi (`directionFanLabels`). Kurslar `src/lib/courseCatalog.ts` orqali
EMAS (u butun `course_modules(*, lessons(*))`ni tortadi), `course_fans` bo'yicha
mayda ikki so'rov orqali olinadi. `course_fans`da `ana-tili` kaliti yo'q — «Ona tili»
juftlikli yo'nalishlarda kurs bloki bitta fan bo'yicha keladi.

## Dizayn va o‘qilish chegaralari

Binafsha palitra saqlanadi, lekin matn fon ustida o‘lchanadigan darajada o‘qilishi shart.
Qoidalar `src/index.css` va `tailwind.config.js` ichida yashaydi:

- **Kontrast — WCAG AA:** oddiy matn 4.5:1, yirik matn (≥24 px yoki ≥18.66 px va 700 ochiq) 3:1.
- **13 px pastki chegara:** `text-xs` 0.8125rem ga ko‘tarildi — 12 px matn ham qog‘ozda,
  ham shisha ustida o‘qilmaydi.
- **`.clay` `@layer components` ichida.** Qatlamsiz yozilganda u Tailwind utilitylaridan
  keyin keladi va `bg-gradient-* text-white` panellarni oq fon ustida oq matnga aylantirardi.
- **`.glass` o‘rniga `.glass-frost`.** `.glass` fondagi `background` qisqartmasi deyarli oq
  gradient qoldiradi, `bg-white/10` esa uni tozalay olmaydi; frost sinfi faqat bulut va
  chet yorug‘ligini beradi.
- **Deep glass gradienti** `rgba(75,47,214) → rgba(38,22,96)`: yengilroq variantda oq matn
  4.5:1 ga yetmas edi.
- **Binafsha hero paneldagi `.halo` 12% dan oshmaydi**, ustidagi kichik matn `text-white/95`
  bilan yoziladi.
- **Kulrang matn — `text-keleshek-muted` (#524C70) yoki `--muted-foreground` (37% yorqinlik);
  qo‘lda yozilgan `#6B6B7B` ishlatilmaydi.
- **Status ranglari:** 12–18 px o‘lchamda emerald/amber 600 yetarli emas, 700 yoki 800 olinadi.

Yangi sahifa qo‘shishda matn kontrasti brauzerda tekshiriladi: shaffof qatlamlar fon bilan
birlashtirilib, har bir matn tuguni uchun nisbat hisoblanadi.

## Interfeys tillari (uz / kaa / ru / en)

Kalit — **oʻzbekcha asl matinning oʻzi**: `t('Kasblar')` `src/i18n/strings/<til>/*.ts`
ichidagi `'Kasblar': 'Kásipler'` juftligini qidiradi. Shuning uchun tarjimasi
boʻlmagan qator avtomatik oʻzbekchada qoladi — interfeysda «translation missing»
yoki boʻsh joy chiqmaydi, qamrov esa oʻlchanadigan son boʻlib qoladi.

| Qatlam | Fayl | Vazifa |
| --- | --- | --- |
| Til holati | `src/i18n/localeStore.ts` | localStorage `keleshek:locale:v1`; `?lang=` kirishda saqlangan tildan ustun, keyin brauzer tili |
| Qidiruv | `src/i18n/translate.ts` | tutash belgisi kanoniklashtiriladi (`ʻ ʼ ’ ` bir xil kalitga tushadi); boʻsh qiymat asl matnga qaytadi |
| React | `src/i18n/hooks.ts` | `useT()` — komponentlar, til almashganda qayta render |
| React boʻlmagan joy | `src/i18n/index.ts` | `tr()` — store va liblar; chaqiruv paytida hisoblanadi (modul darajasida emas) |
| Son va sana | `src/i18n/format.ts` | oy nomlari qoʻlda yozilgan (browser ICU oʻzbekcha oylarni «M12» deb chiqaradi); uz/kaa/ru — no-break probel, en — vergul bilan guruhlaydi |
| Sahifa meta | `src/i18n/meta.ts` | `<html lang>`, title va description tarjimasi (brend sarlavhasi — sahifa o'znikini e'lon qilmaganida) |
| Sahifa SEO | `src/lib/seo.ts`, `src/lib/pageSeo.ts` | har yo'l uchun title/description/canonical/OG/JSON-LD; yopiq yo'llar `noindex` |
| Qismlar birlashishi | `scripts/i18n-merge.mjs` | har til uchun `strings/<til>/index.ts` qayta yoziladi |

**Indekslash.** `public/robots.txt` ochiq, `public/sitemap.xml` esa haqiqiy URL'lar
ro'yxati — ular `npm run sitemap` (`scripts/generate-sitemap.mjs`) bilan prod
bazasidagi faol kasblar va e'lon qilingan kurslardan yasaladi; baza o'qilmasa
skript faqat statik yo'llar bilan fayl yozadi va ogohlantiradi. Shu sabab
sitemap'ni deploy oldidan yangilash kerak. Server tomonida qo'shimcha
`X-Robots-Tag: noindex, nofollow` `public/_headers`da (panel, yo'l xaritasi,
sertifikat holati, sozlamalar) — brauzer JavaScript'ni bajarmagan krawler ham
shu belgini oladi. `npm run verify:seo` (`scripts/verify-seo.ts`) shu to'rtasini
bir-biri bilan solishtiradi: indekslanadigan har yo'l sitemap'da, sitemap'da
robots.txt taqiqlagan yo'l, yopiq yo'llardan esa `X-Robots-Tag` bloksiz qolgani
bo'lmasin.

**Brend rasmi.** `public/favicon.ico` va `public/images/icons/icon-*.png`
`npm run favicon` (`scripts/make-favicon.mjs`) bilan
`public/images/logo.png`dan yasaladi — qidiruv natijasi va brauzer yorlig'idagi
rasm shu fayllardan olinadi (Yandex birinchi navbatda `/favicon.ico`ni
so'raydi, SPA fallback esa unga HTML qaytarmasin). Logo almashtirilsa shu
buyruq qayta ishga tushiriladi va `npm run verify:seo` fayllar o'rnida turishini
tekshiradi.

**Katalog yuklanishi.** `translate.ts` kataloglarni statik import qilmaydi — har til
`strings/<til>` boʻlagiga alohida ajraladi va `loadCatalog()` orqali faqat tanlangan
payda oʻqiladi. `main.tsx` birinchi rendergacha `initLocale()` ni kutadi, shuning
uchun ru/en/kaa foydalanuvchisi avval oʻzbekcha kadr, keyin tarjimani koʻrmaydi;
`uz` — katalogi yoʻq, shu sababli asosiy auditoriya umuman tarjima boʻlagini
yuklamaydi. Boʻlak yuklanmasa (tarmoq uzilsa) matn asl holicha qoladi, xato
koʻrsatilmaydi. `scripts/verify-i18n.ts` shu sabab kataloglarni `registerCatalog()`
bilan oldindan qoʻlda ulaydi.

Kontent ham shu mexanizmdan foydalanadi: kasblar va test banki statik fayllarda
yozilgan oʻzbekcha matnlar, `npm run i18n:content` ularning kalitlarini avtomatik
yigʻadi. Foydalanuvchi yoki administrator bazaga yozgan matnlar tarjimalanmaydi —
qaysi tilda yozilgan boʻlsa shu tilida chiqadi. Roʻyxatdan tanlashda `<option value>`
oʻzbekcha qoladi, koʻrinadigan yozuv tarjima qilinadi — shuning uchun tilni
almashtirish profil yozuvini buzmaydi.

**Bildirishnomalar — istisno.** Server yozgan xabarlar ham interfeys tilida
oʻqilishi uchun `notifications` jadvalida `template_key` + `params` ustunlari bor
(`20261218231000_notification_templates.sql`). Yorliqni `BEFORE INSERT OR UPDATE`
triggeri qoʻyadi: sarlavha/body aniq bir producer shakliga toʻgʻri kelsa kalit
yoziladi, mos kelmasa (admin eʼloni, erkin javob) `NULL` qoladi. RENDER
`src/lib/notificationText.ts` (`renderNote`) — veb va mobil shu bitta modulni
ishlatadi; kalit yoki parametr yetishmasa SAQLANGAN matn koʻrsatiladi, tarjima
deb taxmin qilinmaydi. `title/body` ustunlari oʻzgarmaydi (admin auditi
haqiqiy yuborilgan matnni koʻradi). Yangi producer qoʻshilsa: triggerga shakl
qoʻshing, `renderNote`ga `case` va uch katalogga literal yozing — shablon
`t()` ichida literal boʻlishi shart, aks holda `i18n:audit` uni koʻrmaydi.

**`kaa` (qaraqalpaqsha) — Lotin yozuvi**, 2016 imlosi; ana tili qaraqalpoq boʻlgan
muharrir koʻrigidan oʻtmagan. Baʼzi atamalar kontekstga qarab ikki xil beriladi
(masalan `Oʻqituvchi` — rol sifatida `Ustaz`, kasb sifatida `Ustoz`), ular katalogda
alohida kalit.

Tekshirish:

```bash
npm run verify:i18n     # qidiruv, kanonik tutash belgisi, son/sana formati, fallback
npm run i18n:status     # har qismda boʻsh va oʻzi bilan belgilangan kalitlar
npm run i18n:audit      # qamrov foizi + katalogdagi takror kalitlar
npm run i18n:merge      # qism fayllardan strings/<til>/index.ts yasash
npm run i18n:maps       # label jadvallari (Record<string,string>) kalitlari katalogda borligini tekshiradi
```

## Tekshiruvlar

```bash
npm run typecheck         # tsc --noEmit
npm run lint
npm run verify:scoring    # baholash dvigatelining sonli tekshiruvi
npm run verify:bank       # bazadagi savollar banki ↔ statik bank: kodlar, ogʻirliklar, tartib
npm run verify:roadmap    # reja dvigateli: uzluksiz oynalar, determinizm, soxta belgilar yo'qligi
npm run verify:i18n       # til qatlami: qidiruv, fallback, sana/son formati
npm run verify:seo        # head matnlari ↔ sitemap ↔ robots.txt ↔ noindex sarlavhalari mosligi
npm run verify:ai         # AI javoblari: manba, limit, «sozlanmagan» holati ochiqmi
npm run verify:guards     # admin_can/guard_* funksiyalarida yoʻqolgan ruxsat/tokenlar (drift)
npm run verify:grants     # PROD'da mehmonga (anon) ochiq funksiyalar — faqat allowlist
npm run verify:mobile     # ikkala APK (talaba + ustoz): yo'l xaritasi, brauzerlik API, shimlar
npm run verify:bundle     # release bundle'da react/zustand/expo — har biri bitta nusxada
npm run verify:oracle     # OCI SigV4 imzosi botocore bilan 54 tekshiruvda bir xilmi
npm run verify:secrets    # git kuzatayotgan fayllarda service_role / bot token / PEM qoldig'i
npm run db:selftest       # server + haqiqiy supabase-js: RLS, triggerlar, RPC, storage
npm run db:selftest:stack # shu testlarni serverni o'zi ochib, TOZA yopib bajaradi
npm run db:money:test     # monetizatsiya: RLS, tarif kaliti, maktab, marketplace (138 tekshiruv)
npm run db:teacher:test   # ustoz roli → teacher_profiles triggeri va admin tasdiqi (20 tekshiruv)
npm run db:teachmob:test  # mobil ustoz paneli: kurs/modul/dars RLS, roʻyxat maxfiyligi (19 tekshiruv)
npm run db:oracle:test    # kurs videosi: Supabase chunk + OCI multipart (emulyator) + playback (21 + 44)
npm run db:audit          # RLS/guard hisoboti — server to'xtatilgan holda ishga tushiriladi
npm run build
```

`verify:grants` PROD'ga qaraydi: `supabase/migrations/20261218220000_lock_anon_function_grants.sql`
ichidagi `v_allow` ro'yxatidan tashqari biror `public` funksiya `anon`ga ochiq bo'lsa
yoki ro'yxatdagi funksiya yopilib qolsa qizil beradi. Yangi migratsiya `GRANT ... TO anon`
qilsa — shu ro'yxatga qo'shib, migratsiyani PROD'ga qayta qo'llash kerak.

`.github/workflows/ci.yml` har push'da quyidagilarni bajardi: `verify:secrets`
(`npm ci`dan oldin — sir bir marta kirsa tarixda qoladi), `typecheck`, `lint`,
`build`, `verify:scoring`, `verify:roadmap`, `verify:directions`, `verify:i18n`,
`verify:seo`, `i18n:audit`, `i18n:maps`, `i18n:content`, `verify:mobile`
va edge funksiyalar uchun `deno check supabase/functions/*/index.ts`.
`db:selftest`, `verify:bank`, `verify:ai` va
`db:audit` CI'da YO'Q — ular lokal PGlite serverini va `local-stack/dev-secret.json`ni
(repo'da kirmaydi) talab qiladi, shuning uchun mashinada qo'lda ishga tushiriladi.
`verify:grants` ham CI'da YO'Q: u `local-stack/supabase-token.txt` orqali PROD'ga
qaraydi.

Edge funksiyalarni mashinada tekshirish uchun Deno kerak (`deno` o'rnatilmagan bo'lsa):
`npx --yes deno check supabase/functions/*/index.ts` — npm paketi prebuilt
binarni oladi. Ro'yxat glob: 2026-12-18 gacha `telegram-auth`/`telegram-bot`
umuman tekshirilmayotgani shu yo'l bilan topildi (birga `ai-career-advice`dagi
`SupabaseClientish` interfeysining yetishmayotgan `.eq()`/`.maybeSingle()`
metodlari ham — ikkalasi faqat tur xatosi, ish vaqti xulqi o'zgarmadi).

Serverni qattiq o'ldirish (masalan `taskkill /F`) PGlite WAL'ini buzadi: keyingi ochish
`could not locate a valid checkpoint record` xatosi bilan qulaydi (2026-12-12 shu bo'ldi,
`local-stack/pgdata` tiklanmas holga keldi). To'xtatish — Ctrl+C, yoki umuman ochmasdan
`npm run db:selftest:stack`.

## Hozircha kerak bo'ladigan tashqi kalitlar

| Nima | Kalit | Kalitsiz xatti-harakat |
| --- | --- | --- |
| Auth, DB, Storage | `VITE_SUPABASE_*` | Lokal rejim: natija brauzerda saqlanadi, UI buni yozib turadi |
| AI maslahat/hisobot | `GEMINI_API_KEY` yoki `OPENAI_API_KEY` | Test javoblaridan hisoblangan qoidali javob + «AI sozlanmagan» e'loni |
| Google bilan kirish | Supabase → Auth → Providers → Google (client ID/secret) | Kirish sahifasida Google tugmasi umuman chiqmaydi |
| Telegram bilan kirish | `TELEGRAM_BOT_TOKEN`, `TELEGRAM_BOT_USERNAME` + BotFather'da sayt domeni | Kirish sahifasida Telegram tugmasi umuman chiqmaydi |
| To'lov | `VITE_PAYMENT_PROVIDER` + server kalitlari (hali ulanmagan) | Kurs uchun `pending` niyat yaratiladi (pul yechilmaydi, kurs ochilmaydi), tasdiq adminda; narxlar bo'limida «provayder sozlanmagan» deyiladi |

## Cloudflare Workers orqali deploy

Deploy `wrangler.jsonc` orqali ishlaydi: u `dist` papkani Workers statik
assetlari sifatida yuklaydi va SPA fallback'ni o'zi qo'llaydi. Framework
avtomatik sozlanishi ishlatilmaydi — u Vite >= 6 ni talab qiladi va
Vite 5 da «cannot be automatically configured» xatosi beradi.

Build sozlamalari (Workers & Pages → loyiha → Settings → Build):

| Maydon | Qiymat |
| --- | --- |
| Build command | `npm run build` |
| Deploy command | `npx wrangler deploy` |
| Build output directory | `dist` |
| Node versiyasi | `.nvmrc` (22) orqali olinadi |

Muhit o'zgaruvchilari (Pages → Settings → Environment variables). `VITE_`
prefiksli qiymatlar **build paytida** bundle'ga yoziladi, deploy paytida emas:

- `VITE_SUPABASE_URL` — `https://<ref>.supabase.co`
- `VITE_SUPABASE_ANON_KEY` — project API key (anon), **service_role emas**

Bular bo'sh qolsa ilova buzilmaydi: soxta ma'lumot ko'rsatmaydi va ochiq
holatda «backend ulanmagan» belgisini chiqaradi — katalogda faqat shu
brauzerda yaratilgan kurslar qoladi.

Texnik eslatmalar:

- `wrangler.jsonc` — asset katalogi (`dist`) va `not_found_handling:
  single-page-application`. O'chirilsa, deploy Vite 5 ni avtomatik
  sozlab ololmaydi va xato bilan to'xtaydi.
- `public/_redirects` — SPA fallback (`/* → /index.html 200`). Workers
  statik assetlari ham `_redirects`/`_headers` ni qo'llab-quvvatlaydi.
  O'chirilsa, `/kurslar/<id>` yoki `/dashboard` manziliga to'g'ridan-to'g'ri
  kirish 404 beradi.
- `public/_headers` + `worker.mjs` — xavfsizlik sarlavhalari
  (`X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, HSTS va
  `Content-Security-Policy-Report-Only`). Workers asset'lari `_headers`ni
  qo'llamasligi mumkin, shuning uchun `wrangler.jsonc`da
  `run_worker_first: ["/*"]` qilingan va sarlavhalar `worker.mjs`da ham
  qo'yiladi. CSP hozircha Report-Only rejimda: buzilgan resurs sayt
  ishlashini to'xtatmasin, qoida konsolda tekshirilgach "Report-Only"
  qismi olib tashlanadi. `script-src 'self' blob:` — pdfmake worker'i
  blob orqali ochiladi; `style-src 'unsafe-inline'` — framer-motion inline
  uslub yozadi.
- `worker.mjs` — `/assets/*` ichida topilmagan faylga SPA fallback
  (index.html, `immutable` bir yil kesh bilan) berilmasin: HTML JS modul
  sifatida import bo'lsa brauzer MIME xatosi bilan qulaydi va javob bir
  yilga keshlanadi. Yo'l haqiqiy `404` + `no-store` oladi.
- Edge funksiyalar (`supabase/functions/*`) Cloudflare'da EMAS, Supabase'da
  ishga tushiriladi (`supabase functions deploy`). Ularning `SITE_ORIGIN`
  sozlamasiga Cloudflare domeni qo'shilishi kerak, aks holda CORS sababli
  AI Mentor va video pleyter ishlamaydi.
- Video va avatar fayllari Supabase Storage'da turadi; lokal
  `local-stack/storage` papkasi repo'ga kirmaydi.

Bir martalik tekshiruv:

```bash
npm run build   # dist/ hosil bo'ladi (dist/.gitignore'da)
npx wrangler deploy   # wrangler.jsonc dagi sozlamalar bilan
```
