# KELESHEK AI — mobil ilova

Expo SDK 58 / React Native 0.88 asosidagi tabiiy (native) mijoz. Web sayti
(`https://keleshek-ai.uz`) bilan **bitta Supabase** backendini, bitta RLS
siyosatini va bitta tarjima katalogini (`src/i18n`) ishlatadi — ma'lumot
manbai ikki, ilova bitta.

## Ishga tushirish

```bash
cd apps/mobile
npm install
cp .env.example .env.local      # haqiqiy URL va anon kalitni yozing
npx expo start                  # keyin Android qurilmada "expo start --android"
```

Tekshiruv buyruqlari:

```bash
npx tsc --noEmit                # tiplar
npx expo lint                   # ESLint
npx expo export --platform android --output-dir dist-android   # haqiqiy Metro/Hermes bundle
npm run db:mobile:test          # (loyiya ildizida) gamification SQL testi
```

## Nima haqiqiy ma'lumotdan olinadi

| Ekran | Manba |
| --- | --- |
| Bosh sahifa, XP, daraja, seriya | `mobile_home()` RPC — `roadmap_tasks`, `dashboard_tasks`, `lesson_progress`, `chat_messages`, `assessment_results`, `arena_sessions`, `study_streak()` |
| Kundalik challenge | `mobile_home().challenge` + `dashboard_tasks` |
| Brain Arena | `universities`, `careers`/`subject_lessons` kataloglari; natija `arena_record()` orqali `arena_sessions`ga yoziladi |
| Kasb testi | `assessment_questions/options/answers/results` (web bilan bir xil bank) |
| AI mentor | `conversations`, `chat_messages` + `ai-career-advice` funksiyasi |
| Mening rejaim | `roadmaps`, `roadmap_stages`, `roadmap_tasks` |
| Universitetlar | `universities`, `university_programs` |
| Oylik hisobot | `study_day_stats`, `lesson_progress`, `user_achievements` |
| Bildirishnomalar | `notifications` |

Ilova hech qanday sonni o'zi uydirmaydi: XP faqat server hisoblaydi, mijoz
faqat `arena_record(p_game, p_questions, p_correct)` uchun san beradi va ular
serverda tekshiriladi (`correct <= questions`, kunlik limit).

## Web kodidan nima qayta yozildi

`src/stores/*` va `src/lib/supabase.ts` brauzerga bog'langan
(`window`, `document`, `import.meta.env`) — Metro ularni o'qiy olmaydi.
Shu sabab mobil qatlamda `src/lib/supabase.ts` (Expo SecureStorage),
`src/lib/session.ts`, `src/lib/api.ts`, `src/lib/gamify.ts`,
`src/lib/monthReport.ts` va `src/lib/date.ts` alohida yozilgan. Sof
modullar (`src/i18n/*`, `src/lib/studySchedule.ts`, `src/lib/studyStats.ts`,
kasb testi dvigatellari) `metro.config.js` dagi `watchFolders` orqali
bevosita web katalogidan olinadi.

## Play Market

Ustozlar uchun alohida APK bor: `apps/mobile-teacher` (`uz.keleshek.teacher`) —
shu papkadagi ekranlarni `mobile/*` orqali qayta ishlatadi, nusxa emas.

```bash
npm run android:prepare   # expo prebuild + imzolashni android/app/build.gradle'ga ulash
npm run android:aab       # Play Market uchun → android/app/build/outputs/bundle/release/
npm run android:apk       # telefonga to'g'ridan-to'g'ri o'rnatish uchun → .../outputs/apk/release/
```

Imzolash `scripts/prepare-release.mjs` orqali ulanadi: `android/` papkasi
`expo prebuild` har safar qayta yozilgani uchun qo'lda tahrirlash saqlanmaydi.
Kalit va parollar repo'da YO'Q — ular `~/.keleshek-keystore/` (keystore) va
gitignore'dagi `android/app/keystore.properties` (parollar) da turadi;
`build.gradle` faqat faylni o'qiydigan blok ko'rinishida yoziladi.

Maxfiylik siyosati: `https://keleshek-ai.uz/maxfiylik`.
To'lov tizimi hozircha ishga tushirilmagan — ilova hech qanday pul olmaydi.
