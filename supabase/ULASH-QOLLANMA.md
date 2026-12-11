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
node local-stack/supabase-prepare.mjs
```

Keyin Supabase **SQL Editor**'da **ketma-ket** bajaring:

1. `supabase/generated/schema-full.sql` — 54 migratsiya + seed.sql (savollar, kasblar, bogʻlamalar, bucketlar, RLS siyosatlari);
2. `supabase/generated/schema-full.sql` tugagach — `supabase/generated/seed-data.sql` — 217 universitet (slug boʻyicha upsert; rasm atributlari saqlanadi).

Tekshirish uchun SQL Editor'da:

```sql
select count(*) from public.universities; -- 217 boʻlishi kerak
select count(*) from public.assessment_questions; -- 48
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
