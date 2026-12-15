-- 60320100 (Jurnalistika) uchun `fan_note` eskirgan edi: u «katalogda jurnalistika
-- alohida kasb sifatida yo'q» deb yozardi, 2026-12-15 kengaytmasidan keyin esa
-- «Jurnalist» kasbi katalogda (careers.slug = 'jurnalist'). Matn interfeysda
-- tarjima bo'lib chiqadi (kalit = o'zbekcha qator), shuning uchun UPDATE ham
-- katalogdagi yangi kalit bilan bir xil bo'lishi kerak.
-- Eski versiya `20261214001000_study_directions_seed.sql` ledjerida qolgan —
-- u fayl qayta ishlanmaydi, shu sabab alohida migratsiya.
UPDATE public.study_directions
   SET fan_note = 'Katalogda «Jurnalist» kasbi bor — bu yo''nalish uni ham qamrab oladi.'
 WHERE code = '60320100'
   AND fan_note = 'Katalogdagi 11 kasb ichida jurnalistika alohida kasb sifatida yo''q — media sohasi uchun qator.';
