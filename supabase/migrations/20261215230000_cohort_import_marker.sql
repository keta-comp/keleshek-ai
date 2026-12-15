/*
# Guruh importi belgisi

## Nima uchun
Texnikum guruhlarini platforma o'qituvchisi ro'yxat bo'yicha akkaunt ochib
kiritadi. Bunday hisoblar o'zi ro'yxatdan o'tganlardan farq qilishi kerak:
admin panelida ular sanaladi, filtr qilinadi va hisobotda «guruh importi» deb
ko'rsatiladi. Shu sabab qator yashirin emas — `import_batch` NULL bo'lmasa,
hisob ommaviy kiritilganini anglatadi.

## Yangi ustun

| Ustun         | Type | Izoh                                                   |
|---------------|------|--------------------------------------------------------|
| import_batch  | text | Import partiyasi kodi (masalan `texnikum-2026-12`). NULL — o'zi ro'yxatdan o'tgan. |

## Xavfsizlik
Ustun `profiles`da qoladi; `public_profiles` viewi faqat o'z ustunlarini
tanlaydi, shuning uchun u ommaga chiqmaydi. Yozuvni faqat `postgres`
(service/SQL) yozadi — foydalanuvchi REST orqali `profiles`ni yangilaganda
RLS bilan birga bu ustun ham ro'yxatdan tashqarida.
*/

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS import_batch text;

COMMENT ON COLUMN public.profiles.import_batch IS
  'Ommaviy guruh importi partiyasi kodi; NULL — foydalanuvchi o''zi ro''yxatdan o''tgan.';

CREATE INDEX IF NOT EXISTS profiles_import_batch_idx
  ON public.profiles (import_batch)
  WHERE import_batch IS NOT NULL;
