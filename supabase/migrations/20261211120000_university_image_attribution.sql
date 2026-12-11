-- Universitet rasmlari uchun litsenziya maʼlumoti (qoʻshimcha, qaytariladigan).
--
-- Nima uchun: `universities.image` endi Vikimediya/Vikipediyadagi haqiqiy
-- muassasa fotosuratlari bilan toʻldiriladi. CC BY-SA kabi litsenziyalar
-- muallifni koʻrsatishni talab qiladi, shuning uchun manba, muallif va
-- litsenziya bazada saqlanadi — UI ularni koʻrsatishi mumkin.
--
-- Avvalgi qiymatlar `images.pexels.com` stok fotolari edi (muassasa binosi
-- emas); ular local-stack/fetch-university-images.mjs orqali tozalanadi.

alter table public.universities add column if not exists image_credit text;
alter table public.universities add column if not exists image_license text;
alter table public.universities add column if not exists image_source_url text;
alter table public.universities add column if not exists image_updated_at timestamptz;

comment on column public.universities.image_credit is 'Rasm muallifi yoki manba sarlavhasi (CC litsenziya talabi)';
comment on column public.universities.image_license is 'Qisqa litsenziya nomi, mas. CC BY-SA 4.0, CC0';
comment on column public.universities.image_source_url is 'Rasm faylining original sahifasi (tekshirish uchun)';
