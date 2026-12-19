
## Lokal stack (maʼlumotlar bazasi)

`node local-stack/cli.mjs start` — PGlite ustida PostgREST-ga oʻxshash HTTP shim
(`http://127.0.0.1:54321`, port `KELESHEK_STACK_PORT` bilan oʻzgartiriladi).

- Server **uzoq muddatli** jarayon sifatida ishga tushiriladi. Uni `run_in_background`
  orqali qoʻyganingizda **timeout kamida 7200000 ms** (2 soat) bering: default 600000 ms
  oʻtgach Bash serverni oʻldiradi va ilova boʻsh maʼlumot qaytaradi.
- `migrate`, `sql`, `admin`, `stats` buyruqlari xuddi shu `pgdata` katalogini ochadi —
  ularni ishga tushirishdan **oldin serverni toʻxtating** (ikki yozuvchi xavfi).
- `db:audit` (`local-stack/policy-audit.mjs`) ham shu ogohlantirishga boʻysunadi: u
  `pgdata` nusxasini ochadi, lekin server yozayotgan paytdagi nusxa nomuvofiq boʻlib,
  PGlite `mutex already locked` / `Aborted()` bilan qulaydi. Serverni toʻxtating →
  audit → serverni qayta ishga tushiring. Auditi boshqa katalogda (`KELESHEK_PGDATA`)
  ochilgan bazani tekshirishi uchun xuddi shu oʻzgaruvchi hurmat qilinadi.
- Serverni **jarayonni oʻldirib toʻxtatmang** (`taskkill /F`, timeout bilan qattiq kill):
  PGlite WAL shikastlanadi va keyingi ochish `could not locate a valid checkpoint
  record` bilan qulaydi (2026-12-12 da `local-stack/pgdata` shu sabab ishlamay qoldi).
  Toʻxtatish — Ctrl+C (`SIGINT`/`SIGTERM`/`SIGBREAK` yopilishni toza bajaradi).
- Uzoq muddatli server kerak boʻlmasa, bir martalik yoʻl tanlang: `npm run
  db:selftest:stack` serverni jarayon ichida ochadi, testlarni yugurtiradi va
  **toza yopadi**. Migratsiyani tekshirish uchun esa:
  `cp -r local-stack/pgdata local-stack/pgdata-mtest && KELESHEK_PGDATA=local-stack/pgdata-mtest node local-stack/cli.mjs migrate`
  — asosiy bazaga tegmaydi.

## Darvozalar (sinaydi, deploy qilmaydi)

- `npm run verify:secrets` — git kuzatayotgan fayllarda `service_role` JWT,
  `sb_secret_…`, Telegram bot tokeni, PEM maxfiy kaliti qoldig'ini izlaydi.
  CI'da `npm ci`dan **oldin** yuradi. Yangi sirli fayl qo'shsang `.gitignore`ga
  yozib, keyin darvozani yurit — bir marta push bo'lsa kalit almashtiriladi.
- Edge funksiyalar: CI `deno check supabase/functions/*/index.ts` (glob).
  Ro'yxat emas, shuning uchun yangi funksiya o'zi qoplanadi. Mashinada `deno`
  kerak: `npx --yes deno …` bu Windows'da ISHLAMAYDI («Системе не удается найти
  указанный путь», 2026-12-19), shuning uchun bir marta:
  `npm i -g --allow-scripts=deno deno@2` → `%APPDATA%/npm/deno.cmd check …`.
- `npm run verify:bundle` — ikkala release bundle'da `react`/`zustand`/`expo`
  kabi singletonlar bitta `node_modules` ildizidan kelishini tekshiradi.
  Manba — release **sourcemap**dagi `sources`, chunk emas.
- `npm run verify:oracle` — qo'lda yozilgan SigV4 imzosi botocore (AWS rasmiy
  kutubxonasi) bilan 9 holatda solishtiriladi. Etalon topilmasa (python/
  botocore yo'q) darvoza **skip** qilib yashil chiqadi — Oracle yo'liga
  tegishli kodni o'zgartirsangiz lokal yugurtiring.

- `.gitattributes` LF majburlaydi: indeksda CRLF yo'q edi, lekin bu
  `core.autocrlf=true` (mashina sozlamasi) hisobiga saqlanib kelgan.

## Videolar: Supabase ↔ Oracle

`video_files.storage_backend` (`supabase` | `oracle`, `20261219120000`) fayl
qayerda yotishini aytadi — `storage_path` ikkala manbaga ham o'xshash, taxmin
qilsak o'quvchi tushunarsiz 404 oladi. `video-playback` shu ustun bo'yicha
Supabase signed URL yoki OCI presigned havola beradi.

- **Kalit `VIDEO_PROVIDER` sozlanmagan (hozirgi holat) — hech narsa o'zgarmaydi**,
  eski Supabase yo'li ishlaydi. O'chirish uchun `supabase secrets set
  VIDEO_PROVIDER=oracle OBJECT_ENDPOINT=… OBJECT_REGION=… OBJECT_BUCKET=…
  OBJECT_ACCESS_KEY_ID=… OBJECT_SECRET_ACCESS_KEY=…` yetarli (edge v12 qayta
  joylanishi shart emas).
- Yuklash: `node scripts/oracle-video.mjs upload <fayl> --lesson <uuid>
  --duration <sekund> --register` (multipart, 16 MB bo'lak). Brauzer orqali
  yuklash ham `video-upload` orqali ketadi: `VIDEO_PROVIDER=oracle` bo'lsa
  bo'laklar presigned PUT bilan to'g'ridan-to'g'ri bucketga yoziladi
  (`src/lib/videoUpload.ts`). Shart: OCI bucketida **CORS** qoidasi (`PUT` +
  `https://keleshek-ai.uz` + `ExposeHeader ETag`, namuna README'da) — brauzer
  403/CORS xatosi bersa birinchi qariladigan joy shu.
- Test: `npm run db:oracle:test` — haqiqiy edge kodu S3-emulyatori ustida ikki
  fazada (Supabase chunk 21/21, OCI multipart 44/44). Edge env'ni modul
  yuklanishida o'qiydi, shuning uchun fazalar IKKI jarayonda (`&&` bilan).
- Kalitlar: `local-stack/oracle-secret.json` (gitignore'da, `example` fayli
  bilan shu papkada). OCI'da Customer Secret Key faqat BIR marta ko'rsatiladi —
  yo'qolsa yangisini yaratish kerak. Cheklov: Supabase Free 50 MB/fayl.

## Ilova papkalari (ikkita Android APK)

`apps/mobile` — talaba ilovasi (`uz.keleshek.mobile`), `apps/mobile-teacher` —
ustozlar uchun **qobiq** (`uz.keleshek.teacher`). Qobiq ekranlarni nusxalamaydi:
`export { default } from 'mobile/app/…'` orqali `apps/mobile/src`ni qayta
ishlatadi (Metro `watchFolders` + `mobile/*`, `~/*` aliaslari).

- `npm run verify:mobile` (CI qadami, `node_modules` talab qilmaydi) ikkala APK
  uchun: ishlatilgan yoʻl o'sha ilovada mavjudmi, brauzerlik API/web store
  mobil grafikka kirib qolmadimi, shim tirikmi, `<Stack.Screen>` nomlari va
  `tsconfig` tuzog'i, server/maktab xabarlari tarjimadan oʻtadimi, kun chegarasi
  `new Date().toISOString()` (UTC) bilan sanalmaydimi. `import type` — bundlda
  yo'qoladi, shuning uchun web storelardan faqat tip olish halokat hisoblanmaydi.
- `apps/mobile-teacher/tsconfig.json` `include`iga **`../mobile/src/**`
  qoʻshilmaydi**: talaba ekranlari boshqa route toʻplamiga yozilgan, ikkalasi
  bitta loyihaga kiritilsa `Href` tiplari urishib oʻnlab soxta xato chiqadi.
- Ustoz Metro grafigi talaba `node_modules`ini ham koʻradi: Metro har bir faylni
  oʻz papkasidan yuqoriga qidirgani uchun talaba ekranlari `react`ni OWN
  nusxasidan oladi. Buni `resolver.resolveRequest` (har bir bare import shu
  hookʼdan oʻtadi — roʻyxat `node_modules`dan olinadi) **bitta** nusxaga qaytaradi.
  Aks holda ikkita `react`/`zustand` paydo boʻladi: hook dispatcher `null`,
  ildiz ekran mount boʻlmaydi, ilova splashʼda qotadi (2026-12-19 telefon QAʼsida
  shu boʻlgan). `extraNodeModules` — yetarli EMAS (u faqat qoʻshimcha nomzod
  beradi), `Proxy` bilan esa umboʻ ishlamaydi: `metro-config` obyektlarni
  `{...resolver}` bilan yoyganda Proxy yoʻqoladi — ikkalasi sinab koʻrildi.
- Tekshirish — qurilishdan keyin: `npm run verify:bundle` (ichki nomzodlar
  roʻyxatini `scripts/check-bundle-singletons.mjs`dagi `SINGLETONS` belgilaydi).
  Manba — release sourcemapʼdagi `sources`, chunk emas: Hermes bytecode grepʼi
  ishonchsiz. `android:apk` faqat APK quradi, AAB eskirib qoladi — panelni
  ikkalasi uchun ham yurit.
- Yangi ekran qoʻshilsa uch joy birga: shim fayli, `_layout.tsx`da
  `<Stack.Screen>`, `.expo/types/router.d.ts` qayta generatsiyasi (Metro'ni bir
  marta `CI=1 npx expo start` koʻtarish yetarli).
- `android/` papkasi CNG bilan qayta yoziladi — imzo va
  `buildFeatures { buildConfig true }` ni `scripts/prepare-release.mjs` qoʻyadi;
  qoʻlda tahrirlash saqlanmaydi.

## Owner ⇄ Qoder ko'prigi (Telegram)

Loyiha egasi @keleshekai_bot'ga yozgan matn bazada saqlanadi va Qoder shu
jadvalni kutadi — chat Telegram'ga ko'chirilgan bo'ladi.

- Oqim: webhook (`edge/telegram-bot`) → `owner_message_ingest()` →
  `public.owner_messages` → `node scripts/owner-bridge.mjs watch` (yoki
  `npm run bridge:pull`) → Qoder bajaradi → `bridge:done <id> --file javob.txt`
  natijani bot orqali qaytaradi.
- **Webhook'ni O'CHIRMANG**: botda webhook turgani uchun `getUpdates` doim
  bo'sh qaytadi; xabarlarni o'qishning yagona yo'li shu jadval. Webhook'ni
  vaqtincha buzish talaba eslatmalarini sinishiga olib keladi.
- RLS yoqilgan va siyosat YO'Q ⇒ anon/authenticated jadvalga kira olmaydi,
  faqat service_role. Shu sabab `bridge:*` skriptlari Management API tokeni
  (`local-stack/supabase-token.txt`) bilan ishlaydi.
- `local-stack/telegram-secret.json`da `owner_chat_id` bo'lishi shart
  (yo'qligida skript qiymat so'raydi); `OWNER_TELEGRAM_ID` edge secret'i ham
  sozlangan bo'lishi kerak — aks holda owner xabari «noma'lum buyruq»ga tushadi.
- Owner uchun qoida: oddiy matn = topshiriq; `/start`, `/kun`, `/til`, `/stop`
  buyruqlari avvalgidek ishlaydi (bog'lash kodi `/start KOD` orqali).
