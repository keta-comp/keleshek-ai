# KELESHEK AI · Ustoz — ustozlar uchun alohida APK

Telefon bir vaqtning o'zida **ikki ilovani** ko'taradi:

| Ilova | Paket | Kim uchun |
| --- | --- | --- |
| Keleshek AI | `uz.keleshek.mobile` | o'quvchi (test, reja, kurslar, yutuqlar) |
| Keleshek AI · Ustoz | `uz.keleshek.teacher` | ustoz / admin (kurslar, modullar, darslar, o'quvchilar) |

Paket nomi va `applicationId` har xil, **imzo kaliti bitta**
(`~/.keleshek-keystore/release.keystore`, SHA-256 `df7dc783…ddf1a`) — shuning
uchun ikkalasi bir telefonda yonma-yon turadi va yangilanishlar ma'lumotni
o'chirib tashlamaydi.

## Nega alohida ilova, nega nusxa emas

Bu papka — **qobiq**, logika nusxasi emas. Ekranlar `apps/mobile/src` dan
qayta ishlatiladi:

- `src/app/*.tsx` — deyarli har biri `export { default } from 'mobile/app/…'`;
- Metro (`metro.config.js`) `watchFolders` orqali `apps/mobile/src` va repo
  `src/` ni ko'radi, `nodeModulesPaths` uch darajali (teacher → mobile → root);
- `tsconfig.json` da `mobile/*` va `~/*` aliaslari shu papkani ko'rsatadi.

Shu sabab kurs/dars yozish, sessiya, tema va tarjima katalogi bitta manbada
qoladi — ustoz panelini tuzatsang, ikkala ilova ham tuzaladi.

Ilova faqat ustoz ruhiga ochiladi: `src/app/index.tsx` rolni tekshiradi va
`teacher`/`admin`/`super_admin` bo'lmasa ochiq aytiladi («administrator
tasdiqlagach kirishingiz mumkin»), boshqa hisobga o'tish va chiqish
tugmalari bilan. Hisob `student` bo'lsa ustoz paneli majburan ko'rsatilmaydi.

## Yangi talaba ekraniga havola berish — ehtiyot bo'ling

Ustoz qobig'ida `(tabs)`, `test`, `roadmap`, `courses` kabi yo'nalishlar YO'Q.
`router.push('/courses')` bunday havola expo-router'da «Unmatched Route»
ekrani bilan app'ni yopadi. Yangi ekran qo'shilganda uchta joy birga yoziladi:

1. `src/app/…` shim fayli;
2. `src/app/_layout.tsx` da `<Stack.Screen name="…">`;
3. `.expo/types/router.d.ts` qayta generatsiyasi (Metro'ni bir marta
   `CI=1 npx expo start --port 8098` ko'tarish yetarli).

`tsconfig.json` da `include`ga `../mobile/src/**` qo'shilmasligi kerak: talaba
ekranlari boshqa route to'plamiga yozilgan, ularni shu dasturga kiritilsa
`Href` tiplari urishadi. Talaba fayllari shims orqali allaqachon tekshiriladi.

## Qurilish

```bash
cd apps/mobile-teacher
npm install
npx tsc --noEmit
EXPO_NO_TELEMETRY=1 npx expo lint
npm run android:apk    # telefonga o'rnatish uchun
npm run android:aab    # Google Play uchun
```

`android/` papkasi CNG bilan qayta yoziladi — imzo ulanishi va
`buildFeatures { buildConfig true }` blokini `scripts/prepare-release.mjs`
qo'yadi (qo'lda tahrirlash saqlanmaydi). Parollar faqat gitignore'dagi
`android/app/keystore.properties` da.

## Ma'lumot va maxfiylik

Backend — veb bilan **bitta Supabase**: `courses`, `course_modules`,
`lessons`, `course_enrollments`. Ustoz faqat o'z kurslarini yozadi,
o'quvchilar ro'yxatini ko'radi, lekin **darsma-dars holatni ko'ra olmaydi**
(umumiy foizdan tashqari) — bu RLS chegarasi `npm run db:teachmob:test`
(19 tekshiruv) bilan haqiqiy bazada tasdiqlangan. Ma'lumot bo'lmagan joyda
«0» emas, «—» chiqadi; moderatsiyadan o'tmagan kurs katalogga chiqmaydi.

Videoni telefon orqali yuklab bo'lmaydi (100 MB chegarasi va tra'nik) —
darsga havola kiritiladi.
