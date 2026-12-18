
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
  Ro'yxat emas, shuning uchun yangi funksiya o'zi qoplanadi — `deno` o'rnatilmagan
  bo'lsa `npx --yes deno check …` bilan mashinada ham yugurtirsa bo'ladi.
- `.gitattributes` LF majburlaydi: indeksda CRLF yo'q edi, lekin bu
  `core.autocrlf=true` (mashina sozlamasi) hisobiga saqlanib kelgan.

## Ilova papkalari (ikkita Android APK)

`apps/mobile` — talaba ilovasi (`uz.keleshek.mobile`), `apps/mobile-teacher` —
ustozlar uchun **qobiq** (`uz.keleshek.teacher`). Qobiq ekranlarni nusxalamaydi:
`export { default } from 'mobile/app/…'` orqali `apps/mobile/src`ni qayta
ishlatadi (Metro `watchFolders` + `mobile/*`, `~/*` aliaslari).

- `npm run verify:mobile` (CI qadami, `node_modules` talab qilmaydi) ikkala APK
  uchun: ishlatilgan yoʻl o'sha ilovada mavjudmi, brauzerlik API/web store
  mobil grafikka kirib qolmadimi, shim tirikmi, `<Stack.Screen>` nomlari va
  `tsconfig` tuzog'i. `import type` — bundlda yo'qoladi, shuning uchun web
  storelardan faqat tip olish halokat hisoblanmaydi.
- `apps/mobile-teacher/tsconfig.json` `include`iga **`../mobile/src/**`
  qoʻshilmaydi**: talaba ekranlari boshqa route toʻplamiga yozilgan, ikkalasi
  bitta loyihaga kiritilsa `Href` tiplari urishib oʻnlab soxta xato chiqadi.
- Yangi ekran qoʻshilsa uch joy birga: shim fayli, `_layout.tsx`da
  `<Stack.Screen>`, `.expo/types/router.d.ts` qayta generatsiyasi (Metro'ni bir
  marta `CI=1 npx expo start` koʻtarish yetarli).
- `android/` papkasi CNG bilan qayta yoziladi — imzo va
  `buildFeatures { buildConfig true }` ni `scripts/prepare-release.mjs` qoʻyadi;
  qoʻlda tahrirlash saqlanmaydi.
