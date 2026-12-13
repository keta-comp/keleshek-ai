# Supabase'ga ulash qoʻllanmasi

Lokal stack (PGlite) bilan bir xil sxema va maʼlumotlarni haqiqiy Supabase loyihasiga koʻchirish.

## 1. Supabase loyihasi yaratish

1. [supabase.com](https://supabase.com) → **New project**.
2. Parolni saqlab qoʻying (keyin kerak boʻladi).
3. Loyiha tayyor boʻlgach **Project Settings → API** dan oling:
   - **Project URL** — `VITE_SUPABASE_URL` uchun;
   - **anon / publishable key** — `VITE_SUPABASE_ANON_KEY` uchun.

`service_role` kalitni **hech qachon** frontendga yoki repoga qoʻymang.

## 2. Sxema va seed maʼlumotlarini yuklash

Fayllar `supabase/generated/` ichida yaratilgan (git'ga kirmaydi). Yetishmasa, yaratish:

```bash
node local-stack/supabase-prepare.mjs          # schema-full.sql + seed-data.sql
node .cache/split-schema.mjs                   # schema-part-1/2/3.sql (editor uchun)
```

Keyin Supabase **SQL Editor**'da **ketma-ket** bajaring (har birini alohida query'da):

1. `schema-part-1.sql` → Run
2. `schema-part-2.sql` → Run
3. `schema-part-3.sql` → Run (bu — seed.sql: savollar, kasblar, bogʻlamalar)
4. `seed-data.sql` → Run (217 universitet, slug boʻyicha upsert; rasm atributlari saqlanadi)

Butun sxema bitta faylda ham bor: `schema-full.sql` (≈370 KB). Agar SQL editor
katta pasteni qabul qilsa, shu bitta fayl va `seed-data.sql` ni ketma-ket
bajarish kifoya. Tartib oʻzgarmasligi kerak: migratsiyalar → seed.sql → universitetlar.

Tekshirish uchun SQL Editor'da:

```sql
select count(*) from public.universities; -- 217 boʻlishi kerak
select count(*) from public.assessment_questions; -- 75 (48 asosiy + 27 adaptiv shox)
```

## 3. Auth sozlamalari

- **Authentication → Providers → Email**: yangi loyihada "Confirm email" standart ravishda yoqil boʻladi. Yoqil boʻlsa, roʻyxatdan oʻtgan foydalanuvchi "email tasdiqlash kerak" xabarini koʻradi — ilova buni halol koʻrsatadi. Test uchun oʻchirib qoʻysangiz ham boʻladi.
- Parol uzunligi: ilova va Supabase ikkalasi ham kamida 8 belgi talab qiladi — mos keladi.

## 4. Edge Functions

```bash
supabase functions deploy ai-career-advice
supabase functions deploy video-upload
supabase functions deploy video-playback
```

Kalitlarni qoʻying (faqat AI kalitlari qoʻlda kerak — `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` deploy paytida avtomatik beriladi):

```bash
supabase secrets set GEMINI_API_KEY=...
# yoki
supabase secrets set OPENAI_API_KEY=...
```

Kalit qoʻyilmasa, `ai-career-advice` halol xato qaytaradi ("AI sozlanmagan") — soxta javob chiqarmaydi.

Bucketlar (`videos` — yopiq, `avatars` — ochiq) migratsiyalar bilan avtomatik yaratiladi.

## 5. Cloudflare (frontend)

Cloudflare dashboard → **Workers → keleshek-ai → Settings → Variables**:

| Nom | Qiymat |
| --- | --- |
| `VITE_SUPABASE_URL` | Project URL (masalan `https://xxxx.supabase.co`) |
| `VITE_SUPABASE_ANON_KEY` | anon / publishable key |

Keyin **Redeploy** bosing. Lokalda esa `.env.local` ga shu ikki oʻzgaruvchini yozing.

## 6. Nima koʻchirilmaydi

- **Foydalanuvchilar, sessiyalar, yozuvlar** (test javoblari, kurslar, videolar) — lokal stackdan koʻchmaydi; Supabase'da bo'sh boshlanadi.
- **Videolar fayllari** — `videos` bucket bo'sh; yuklash edge function orqali ishlaydi (transkodlash yoʻq).
- **AI kalitlari** — qoʻyilmaguncha AI funksiyalar "sozlanmagan" holatda.
