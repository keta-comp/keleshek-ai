-- ============================================================================
-- KELESHEK AI — SEED (avtomatik yaratildi)
-- Ishlatish: supabase db reset  yoki  psql -f supabase/seed.sql
--
-- Diqqat: bu fayl src/data/*.ts dan generatsiya qilinadi
--         (node scripts/generate-seed.mjs). Qo'lda tahrirlama.
--
-- verification_status = 'unverified': ma'lumotlar rasmiy manbadan tasdiqlanmagan.
-- Admin paneli tekshirilgan yozuvlarni 'verified' ga o'tkazadi.
-- ============================================================================

BEGIN;

-- Kategoriyalar (12)
INSERT INTO public.career_categories (slug, name, order_index) VALUES
  ('tibbiyot', 'Tibbiyot', 0),
  ('texnika', 'Texnika', 1),
  ('it', 'IT', 2),
  ('pedagogika', 'Pedagogika', 3),
  ('huquq', 'Huquq', 4),
  ('arxitektura', 'Arxitektura', 5),
  ('iqtisod', 'Iqtisod', 6),
  ('san-at', 'San''at', 7),
  ('psixologiya', 'Psixologiya', 8),
  ('biznes', 'Biznes', 9),
  ('qishloq-xo-jaligi', 'Qishloq xo''jaligi', 10),
  ('filologiya-va-media', 'Filologiya va media', 11)
ON CONFLICT (slug) DO NOTHING;

-- Kasblar (30)
INSERT INTO public.careers (
  slug, category_id, name, description, long_description, icon, image,
  salary_min, salary_max, demand, study_years, education_level, work_type,
  opportunities, tags, verification_status
) VALUES (
  'shifokor',
  (SELECT id FROM public.career_categories WHERE slug = 'tibbiyot'),
  'Shifokor', 'Inson salomatligini saqlash va kasalliklarni davolash mutaxassisi', 'Shifokorlar turli kasalliklarni tashxislash, davolash va bemorlarni sog''lomlashtirish uchun tibbiy bilim va amaliy ko''nikmalardan foydalanadilar. Ular jamiyat salomatligini yaxshilashda muhim rol o''ynaydi.', '🩺', 'https://images.pexels.com/photos/5452201/pexels-photo-5452201.jpeg?auto=compress&cs=tinysrgb&w=800',
  5000000, 15000000, 'yuqori', 6,
  'Oliy ma''lumot', 'Ijtimoiy xizmat',
  ARRAY['Klinikalarda ishlash', 'Xususiy amaliyot ochish', 'Tadqiqot va ilmiy faoliyat', 'Xorijda ishlash imkoniyati']::text[], ARRAY['tibbiyot', 'sog''liqni saqlash', 'ijtimoiy']::text[], 'unverified'
)
ON CONFLICT (slug) DO NOTHING;
WITH target AS (SELECT id FROM public.careers WHERE slug = 'shifokor')
INSERT INTO public.career_skills (career_id, name, level, order_index)
SELECT t.id, v.name, v.level, v.ord FROM target t, (VALUES
  ('Biologiya va anatomiya bilimi', 95, 0),
  ('Muloqot qilish', 90, 1),
  ('Mas''uliyatlilik', 90, 2),
  ('Muammolarni hal qilish', 85, 3),
  ('Diqqat va aniqlik', 95, 4)
) AS v(name, level, ord)
WHERE NOT EXISTS (
  SELECT 1 FROM public.career_skills s WHERE s.career_id = t.id AND s.name = v.name
);
WITH target AS (SELECT id FROM public.careers WHERE slug = 'shifokor')
INSERT INTO public.career_subjects (career_id, subject, importance, order_index)
SELECT t.id, v.subject, v.importance, v.ord FROM target t, (VALUES
  ('Biologiya', 'yuqori', 0),
  ('Kimyo', 'yuqori', 1),
  ('Matematika', 'o''rta', 2),
  ('Fizika', 'o''rta', 3),
  ('Ona tili', 'asosiy', 4)
) AS v(subject, importance, ord)
ON CONFLICT (career_id, subject) DO NOTHING;
INSERT INTO public.careers (
  slug, category_id, name, description, long_description, icon, image,
  salary_min, salary_max, demand, study_years, education_level, work_type,
  opportunities, tags, verification_status
) VALUES (
  'muhandis',
  (SELECT id FROM public.career_categories WHERE slug = 'texnika'),
  'Muhandis', 'Texnik tizimlar, qurilmalar va inshootlarni loyihalash va qurish mutaxassisi', 'Muhandislar fizika, matematika va texnik bilimlarni qo''llab, turli muammolarga innovatsion yechimlar topadi. Ular infratuzilma, sanoat va texnologiya rivojlanishida hal qiluvchi rol o''ynaydi.', '⚙️', 'https://images.pexels.com/photos/3862130/pexels-photo-3862130.jpeg?auto=compress&cs=tinysrgb&w=800',
  6000000, 20000000, 'yuqori', 4,
  'Oliy ma''lumot', 'Texnik',
  ARRAY['Qurilish kompaniyalarida ishlash', 'Sanoat korxonalarida', 'Davlat loyihalarida', 'Xorijiy kompaniyalarda']::text[], ARRAY['texnika', 'muhandislik', 'qurilish']::text[], 'unverified'
)
ON CONFLICT (slug) DO NOTHING;
WITH target AS (SELECT id FROM public.careers WHERE slug = 'muhandis')
INSERT INTO public.career_skills (career_id, name, level, order_index)
SELECT t.id, v.name, v.level, v.ord FROM target t, (VALUES
  ('Matematika va fizika', 95, 0),
  ('Muammolarni hal qilish', 90, 1),
  ('Loyihalash', 85, 2),
  ('Jamoada ishlash', 80, 3),
  ('Texnik bilimlar', 95, 4)
) AS v(name, level, ord)
WHERE NOT EXISTS (
  SELECT 1 FROM public.career_skills s WHERE s.career_id = t.id AND s.name = v.name
);
WITH target AS (SELECT id FROM public.careers WHERE slug = 'muhandis')
INSERT INTO public.career_subjects (career_id, subject, importance, order_index)
SELECT t.id, v.subject, v.importance, v.ord FROM target t, (VALUES
  ('Matematika', 'yuqori', 0),
  ('Fizika', 'yuqori', 1),
  ('Ingliz tili', 'o''rta', 2),
  ('Kimyo', 'o''rta', 3),
  ('Informatika', 'o''rta', 4)
) AS v(subject, importance, ord)
ON CONFLICT (career_id, subject) DO NOTHING;
INSERT INTO public.careers (
  slug, category_id, name, description, long_description, icon, image,
  salary_min, salary_max, demand, study_years, education_level, work_type,
  opportunities, tags, verification_status
) VALUES (
  'dasturchi',
  (SELECT id FROM public.career_categories WHERE slug = 'it'),
  'Dasturchi', 'Dasturiy ta''minot, ilovalar va veb-saytlarni yaratuvchi mutaxassis', 'Dasturchilar kod yozib, turli muammolarga texnologik yechimlar topadi. Ular veb, mobil ilovalar, sun''iy intellekt va ma''lumotlar tahlili kabi ko''plab sohalarda ishlaydi.', '💻', 'https://images.pexels.com/photos/574071/pexels-photo-574071.jpeg?auto=compress&cs=tinysrgb&w=800',
  8000000, 30000000, 'yuqori', 4,
  'Oliy yoki o''z-o''zini o''qitish', 'IT',
  ARRAY['IT kompaniyalarida ishlash', 'Freelance', 'Startup ochish', 'Remote ishlash, xorijiy kompaniyalar']::text[], ARRAY['it', 'dasturlash', 'texnologiya']::text[], 'unverified'
)
ON CONFLICT (slug) DO NOTHING;
WITH target AS (SELECT id FROM public.careers WHERE slug = 'dasturchi')
INSERT INTO public.career_skills (career_id, name, level, order_index)
SELECT t.id, v.name, v.level, v.ord FROM target t, (VALUES
  ('Mantiqiy fikrlash', 95, 0),
  ('Dasturlash tillari', 90, 1),
  ('Muammolarni hal qilish', 95, 2),
  ('Ingliz tili', 85, 3),
  ('Jamoada ishlash', 80, 4)
) AS v(name, level, ord)
WHERE NOT EXISTS (
  SELECT 1 FROM public.career_skills s WHERE s.career_id = t.id AND s.name = v.name
);
WITH target AS (SELECT id FROM public.careers WHERE slug = 'dasturchi')
INSERT INTO public.career_subjects (career_id, subject, importance, order_index)
SELECT t.id, v.subject, v.importance, v.ord FROM target t, (VALUES
  ('Matematika', 'yuqori', 0),
  ('Informatika', 'yuqori', 1),
  ('Ingliz tili', 'yuqori', 2),
  ('Fizika', 'o''rta', 3)
) AS v(subject, importance, ord)
ON CONFLICT (career_id, subject) DO NOTHING;
INSERT INTO public.careers (
  slug, category_id, name, description, long_description, icon, image,
  salary_min, salary_max, demand, study_years, education_level, work_type,
  opportunities, tags, verification_status
) VALUES (
  'o-qituvchi',
  (SELECT id FROM public.career_categories WHERE slug = 'pedagogika'),
  'O''qituvchi', 'Yosh avlodni tarbiyalab, bilim va ko''nikmalar beruvchi mutaxassis', 'O''qituvchilar ta''lim berib, yoshlarning intellektual, ijtimoiy va hissiy rivojlanishiga yordam beradi. Ular jamiyatning poydevori bo''lib, millat kelajagini shakllantiradi.', '📚', 'https://images.pexels.com/photos/5212320/pexels-photo-5212320.jpeg?auto=compress&cs=tinysrgb&w=800',
  3000000, 8000000, 'yuqori', 4,
  'Oliy ma''lumot', 'Ijtimoiy',
  ARRAY['Maktablarda ishlash', 'O''quv markazlarida', 'Xususiy darslar', 'Onlayn ta''lim platformalarida']::text[], ARRAY['pedagogika', 'ta''lim', 'ijtimoiy']::text[], 'unverified'
)
ON CONFLICT (slug) DO NOTHING;
WITH target AS (SELECT id FROM public.careers WHERE slug = 'o-qituvchi')
INSERT INTO public.career_skills (career_id, name, level, order_index)
SELECT t.id, v.name, v.level, v.ord FROM target t, (VALUES
  ('Muloqot qilish', 95, 0),
  ('Sabr-toqat', 90, 1),
  ('Ijodkorlik', 85, 2),
  ('Tashkilotchilik', 85, 3),
  ('Empat', 90, 4)
) AS v(name, level, ord)
WHERE NOT EXISTS (
  SELECT 1 FROM public.career_skills s WHERE s.career_id = t.id AND s.name = v.name
);
WITH target AS (SELECT id FROM public.careers WHERE slug = 'o-qituvchi')
INSERT INTO public.career_subjects (career_id, subject, importance, order_index)
SELECT t.id, v.subject, v.importance, v.ord FROM target t, (VALUES
  ('Ona tili', 'yuqori', 0),
  ('Pedagogika', 'yuqori', 1),
  ('Psixologiya', 'o''rta', 2),
  ('Matematika', 'o''rta', 3)
) AS v(subject, importance, ord)
ON CONFLICT (career_id, subject) DO NOTHING;
INSERT INTO public.careers (
  slug, category_id, name, description, long_description, icon, image,
  salary_min, salary_max, demand, study_years, education_level, work_type,
  opportunities, tags, verification_status
) VALUES (
  'yurist',
  (SELECT id FROM public.career_categories WHERE slug = 'huquq'),
  'Yurist', 'Qonun va huquqiy masalalarda maslahat va himoya ko''rsatuvchi mutaxassis', 'Yuristlar qonunchilikni o''rganib, fuqarolar, kompaniyalar va davlat organlarining huquqiy manfaatlarini himoya qiladi. Ular sud ishlarida, shartnomalar tuzishda va huquqiy maslahatlar berishda faoliyat yuritadi.', '⚖️', 'https://images.pexels.com/photos/5668858/pexels-photo-5668858.jpeg?auto=compress&cs=tinysrgb&w=800',
  5000000, 18000000, 'yuqori', 4,
  'Oliy ma''lumot', 'Huquqiy',
  ARRAY['Advokatura', 'Kompaniya yuridik bo''limida', 'Davlat idoralarida', 'Xalqaro tashkilotlarda']::text[], ARRAY['huquq', 'qonun', 'sud']::text[], 'unverified'
)
ON CONFLICT (slug) DO NOTHING;
WITH target AS (SELECT id FROM public.careers WHERE slug = 'yurist')
INSERT INTO public.career_skills (career_id, name, level, order_index)
SELECT t.id, v.name, v.level, v.ord FROM target t, (VALUES
  ('Tahliliy fikrlash', 95, 0),
  ('Muloqot qilish', 90, 1),
  ('Huquqiy savodxonlik', 95, 2),
  ('Yozish ko''nikmalari', 90, 3),
  ('Muzokaralar', 85, 4)
) AS v(name, level, ord)
WHERE NOT EXISTS (
  SELECT 1 FROM public.career_skills s WHERE s.career_id = t.id AND s.name = v.name
);
WITH target AS (SELECT id FROM public.careers WHERE slug = 'yurist')
INSERT INTO public.career_subjects (career_id, subject, importance, order_index)
SELECT t.id, v.subject, v.importance, v.ord FROM target t, (VALUES
  ('Ona tili', 'yuqori', 0),
  ('Tarix', 'yuqori', 1),
  ('Ijtimoiyot', 'yuqori', 2),
  ('Ingliz tili', 'o''rta', 3)
) AS v(subject, importance, ord)
ON CONFLICT (career_id, subject) DO NOTHING;
INSERT INTO public.careers (
  slug, category_id, name, description, long_description, icon, image,
  salary_min, salary_max, demand, study_years, education_level, work_type,
  opportunities, tags, verification_status
) VALUES (
  'arxitektor',
  (SELECT id FROM public.career_categories WHERE slug = 'arxitektura'),
  'Arxitektor', 'Binolar va inshootlarni badiiy va funktsional loyihalash mutaxassisi', 'Arxitektorlar binolar, shaharsozlik muhiti va ichki dizaynni rejalashtiradi. Ular estetika, texnik muhandislik va funksionallikni birlashtirib, insonlar uchun qulay va chiroyli muhit yaratadi.', '🏛️', 'https://images.pexels.com/photos/1109541/pexels-photo-1109541.jpeg?auto=compress&cs=tinysrgb&w=800',
  5000000, 15000000, 'o''rta', 5,
  'Oliy ma''lumot', 'Ijodiy-texnik',
  ARRAY['Arxitektura firmalarida', 'Qurilish kompaniyalarida', 'Shahar rejalashtirish idoralarida', 'Freelance']::text[], ARRAY['arxitektura', 'dizayn', 'qurilish']::text[], 'unverified'
)
ON CONFLICT (slug) DO NOTHING;
WITH target AS (SELECT id FROM public.careers WHERE slug = 'arxitektor')
INSERT INTO public.career_skills (career_id, name, level, order_index)
SELECT t.id, v.name, v.level, v.ord FROM target t, (VALUES
  ('Badiiy fikrlash', 90, 0),
  ('Texnik bilimlar', 85, 1),
  ('AutoCAD va 3D dizayn', 90, 2),
  ('Matematik hisoblash', 80, 3),
  ('Loyiha boshqaruvi', 80, 4)
) AS v(name, level, ord)
WHERE NOT EXISTS (
  SELECT 1 FROM public.career_skills s WHERE s.career_id = t.id AND s.name = v.name
);
WITH target AS (SELECT id FROM public.careers WHERE slug = 'arxitektor')
INSERT INTO public.career_subjects (career_id, subject, importance, order_index)
SELECT t.id, v.subject, v.importance, v.ord FROM target t, (VALUES
  ('Matematika', 'yuqori', 0),
  ('Chizmachilik', 'yuqori', 1),
  ('Fizika', 'o''rta', 2),
  ('Tasviriy san''at', 'o''rta', 3)
) AS v(subject, importance, ord)
ON CONFLICT (career_id, subject) DO NOTHING;
INSERT INTO public.careers (
  slug, category_id, name, description, long_description, icon, image,
  salary_min, salary_max, demand, study_years, education_level, work_type,
  opportunities, tags, verification_status
) VALUES (
  'iqtisodchi',
  (SELECT id FROM public.career_categories WHERE slug = 'iqtisod'),
  'Iqtisodchi', 'Moliyaviy va iqtisodiy jarayonlarni tahlil qilish va boshqarish mutaxassisi', 'Iqtisodchilar moliya bozorlarini, ishlab chiqarish jarayonlarini va davlat iqtisodiyotini tahlil qiladi. Ular kompaniyalar va davlat uchun strategik qarorlar qabul qilishda yordam beradi.', '📊', 'https://images.pexels.com/photos/7788009/pexels-photo-7788009.jpeg?auto=compress&cs=tinysrgb&w=800',
  5000000, 15000000, 'yuqori', 4,
  'Oliy ma''lumot', 'Iqtisodiy',
  ARRAY['Banklar va moliya muassasalari', 'Kompaniyalar moliya bo''limi', 'Davlat vazirlik va idoralari', 'Xalqaro moliya tashkilotlari']::text[], ARRAY['iqtisod', 'moliya', 'biznes']::text[], 'unverified'
)
ON CONFLICT (slug) DO NOTHING;
WITH target AS (SELECT id FROM public.careers WHERE slug = 'iqtisodchi')
INSERT INTO public.career_skills (career_id, name, level, order_index)
SELECT t.id, v.name, v.level, v.ord FROM target t, (VALUES
  ('Tahliliy fikrlash', 95, 0),
  ('Matematik hisoblash', 90, 1),
  ('Ma''lumotlar tahlili', 85, 2),
  ('Moliyaviy savodxonlik', 95, 3),
  ('Muloqot qilish', 80, 4)
) AS v(name, level, ord)
WHERE NOT EXISTS (
  SELECT 1 FROM public.career_skills s WHERE s.career_id = t.id AND s.name = v.name
);
WITH target AS (SELECT id FROM public.careers WHERE slug = 'iqtisodchi')
INSERT INTO public.career_subjects (career_id, subject, importance, order_index)
SELECT t.id, v.subject, v.importance, v.ord FROM target t, (VALUES
  ('Matematika', 'yuqori', 0),
  ('Ingliz tili', 'yuqori', 1),
  ('Ijtimoiyot', 'o''rta', 2),
  ('Informatika', 'o''rta', 3)
) AS v(subject, importance, ord)
ON CONFLICT (career_id, subject) DO NOTHING;
INSERT INTO public.careers (
  slug, category_id, name, description, long_description, icon, image,
  salary_min, salary_max, demand, study_years, education_level, work_type,
  opportunities, tags, verification_status
) VALUES (
  'dizayner',
  (SELECT id FROM public.career_categories WHERE slug = 'san-at'),
  'Dizayner', 'Badiiy va vizual mahsulotlar yaratuvchi ijodkor mutaxassis', 'Dizaynerlar grafik, UX/UI, brendlash va boshqa vizual yo''nalishlarda ishlaydi. Ular badiiy ijod va texnik ko''nikmalarni birlashtirib, foydalanuvchilar uchun jozibali tajriba yaratadi.', '🎨', 'https://images.pexels.com/photos/196644/pexels-photo-196644.jpeg?auto=compress&cs=tinysrgb&w=800',
  4000000, 20000000, 'yuqori', 4,
  'Oliy yoki o''z-o''zini o''qitish', 'Ijodiy',
  ARRAY['IT kompaniyalarida UX/UI', 'Reklama agentliklarida', 'Brend kompaniyalarida', 'Freelance va remote']::text[], ARRAY['dizayn', 'san''at', 'ijodiy']::text[], 'unverified'
)
ON CONFLICT (slug) DO NOTHING;
WITH target AS (SELECT id FROM public.careers WHERE slug = 'dizayner')
INSERT INTO public.career_skills (career_id, name, level, order_index)
SELECT t.id, v.name, v.level, v.ord FROM target t, (VALUES
  ('Ijodkorlik', 95, 0),
  ('Adobe Suite / Figma', 90, 1),
  ('Ranglarni tushunish', 90, 2),
  ('Foydalanuvchi psixologiyasi', 80, 3),
  ('Muloqot qilish', 80, 4)
) AS v(name, level, ord)
WHERE NOT EXISTS (
  SELECT 1 FROM public.career_skills s WHERE s.career_id = t.id AND s.name = v.name
);
WITH target AS (SELECT id FROM public.careers WHERE slug = 'dizayner')
INSERT INTO public.career_subjects (career_id, subject, importance, order_index)
SELECT t.id, v.subject, v.importance, v.ord FROM target t, (VALUES
  ('Tasviriy san''at', 'yuqori', 0),
  ('Informatika', 'yuqori', 1),
  ('Ingliz tili', 'o''rta', 2),
  ('Matematika', 'o''rta', 3)
) AS v(subject, importance, ord)
ON CONFLICT (career_id, subject) DO NOTHING;
INSERT INTO public.careers (
  slug, category_id, name, description, long_description, icon, image,
  salary_min, salary_max, demand, study_years, education_level, work_type,
  opportunities, tags, verification_status
) VALUES (
  'psixolog',
  (SELECT id FROM public.career_categories WHERE slug = 'psixologiya'),
  'Psixolog', 'Insonning ruhiy sog''ligi va xatti-harakatlarini o''rganuvchi va yordam beruvchi mutaxassis', 'Psixologlar insoning ongi, his-tuyg''ulari va xatti-harakatlarini o''rganib, turli ruhiy muammolarga yechim topadi. Ular klinik, ta''lim, sport va boshqa sohalarda faoliyat yuritadi.', '🧠', 'https://images.pexels.com/photos/6382645/pexels-photo-6382645.jpeg?auto=compress&cs=tinysrgb&w=800',
  4000000, 12000000, 'yuqori', 4,
  'Oliy ma''lumot', 'Ijtimoiy',
  ARRAY['Klinikalar va shifoxonalarda', 'Maktab va universitetlarda', 'HR va kompaniyalarda', 'Xususiy amaliyot']::text[], ARRAY['psixologiya', 'sog''liq', 'ijtimoiy']::text[], 'unverified'
)
ON CONFLICT (slug) DO NOTHING;
WITH target AS (SELECT id FROM public.careers WHERE slug = 'psixolog')
INSERT INTO public.career_skills (career_id, name, level, order_index)
SELECT t.id, v.name, v.level, v.ord FROM target t, (VALUES
  ('Empat', 95, 0),
  ('Faol tinglash', 95, 1),
  ('Tahliliy fikrlash', 85, 2),
  ('Muloqot qilish', 90, 3),
  ('Sabr-toqat', 90, 4)
) AS v(name, level, ord)
WHERE NOT EXISTS (
  SELECT 1 FROM public.career_skills s WHERE s.career_id = t.id AND s.name = v.name
);
WITH target AS (SELECT id FROM public.careers WHERE slug = 'psixolog')
INSERT INTO public.career_subjects (career_id, subject, importance, order_index)
SELECT t.id, v.subject, v.importance, v.ord FROM target t, (VALUES
  ('Biologiya', 'yuqori', 0),
  ('Ijtimoiyot', 'yuqori', 1),
  ('Ona tili', 'o''rta', 2),
  ('Ingliz tili', 'o''rta', 3)
) AS v(subject, importance, ord)
ON CONFLICT (career_id, subject) DO NOTHING;
INSERT INTO public.careers (
  slug, category_id, name, description, long_description, icon, image,
  salary_min, salary_max, demand, study_years, education_level, work_type,
  opportunities, tags, verification_status
) VALUES (
  'tadbirkor',
  (SELECT id FROM public.career_categories WHERE slug = 'biznes'),
  'Tadbirkor', 'O''z biznesini yaratib, rivojlantiradigan va bozorga yangiliklar olib keladigan shaxs', 'Tadbirkorlar yangi g''oyalarni biznesga aylantiradi, ish joylari yaratadi va iqtisodiyotni harakatga keltiradi. Ular risk olishga tayyor, ijodkor va maqsadga intiluvchi shaxslar.', '🚀', 'https://images.pexels.com/photos/3184291/pexels-photo-3184291.jpeg?auto=compress&cs=tinysrgb&w=800',
  null, null, 'yuqori', null,
  'Har xil bo''lishi mumkin', 'Biznes',
  ARRAY['O''z kompaniyasi', 'Startup', 'Franchise', 'Xalqaro biznes']::text[], ARRAY['biznes', 'startup', 'tadbirkorlik']::text[], 'unverified'
)
ON CONFLICT (slug) DO NOTHING;
WITH target AS (SELECT id FROM public.careers WHERE slug = 'tadbirkor')
INSERT INTO public.career_skills (career_id, name, level, order_index)
SELECT t.id, v.name, v.level, v.ord FROM target t, (VALUES
  ('Liderlik', 95, 0),
  ('Muloqot qilish', 90, 1),
  ('Moliyaviy savodxonlik', 85, 2),
  ('Marketing', 85, 3),
  ('Risk boshqaruvi', 90, 4)
) AS v(name, level, ord)
WHERE NOT EXISTS (
  SELECT 1 FROM public.career_skills s WHERE s.career_id = t.id AND s.name = v.name
);
WITH target AS (SELECT id FROM public.careers WHERE slug = 'tadbirkor')
INSERT INTO public.career_subjects (career_id, subject, importance, order_index)
SELECT t.id, v.subject, v.importance, v.ord FROM target t, (VALUES
  ('Matematika', 'yuqori', 0),
  ('Ingliz tili', 'yuqori', 1),
  ('Ijtimoiyot', 'o''rta', 2),
  ('Informatika', 'o''rta', 3)
) AS v(subject, importance, ord)
ON CONFLICT (career_id, subject) DO NOTHING;
INSERT INTO public.careers (
  slug, category_id, name, description, long_description, icon, image,
  salary_min, salary_max, demand, study_years, education_level, work_type,
  opportunities, tags, verification_status
) VALUES (
  'agronoom',
  (SELECT id FROM public.career_categories WHERE slug = 'qishloq-xo-jaligi'),
  'Agronoom', 'Qishloq xo''jaligi va oziq-ovqat ishlab chiqarishni ilmiy asosda boshqarish mutaxassisi', 'Agronomlar o''simlik yetishtirish, tuproqshunoslik va qishloq xo''jaligi texnologiyalari bo''yicha mutaxassis. Ular mamlakat oziq-ovqat xavfsizligini ta''minlashda muhim rol o''ynaydi.', '🌾', 'https://images.pexels.com/photos/2933243/pexels-photo-2933243.jpeg?auto=compress&cs=tinysrgb&w=800',
  3000000, 10000000, 'o''rta', 4,
  'Oliy ma''lumot', 'Qishloq xo''jaligi',
  ARRAY['Fermer xo''jaliklari', 'Agro kompaniyalar', 'Davlat qo''mitalarida', 'Ilmiy tadqiqot institutlarida']::text[], ARRAY['qishloq xo''jaligi', 'tabiat', 'biologiya']::text[], 'unverified'
)
ON CONFLICT (slug) DO NOTHING;
WITH target AS (SELECT id FROM public.careers WHERE slug = 'agronoom')
INSERT INTO public.career_skills (career_id, name, level, order_index)
SELECT t.id, v.name, v.level, v.ord FROM target t, (VALUES
  ('Biologiya bilimlari', 90, 0),
  ('Kimyoviy tahlil', 80, 1),
  ('Tabiatni kuzatish', 85, 2),
  ('Amaliy ko''nikmalar', 90, 3),
  ('Texnika bilimi', 75, 4)
) AS v(name, level, ord)
WHERE NOT EXISTS (
  SELECT 1 FROM public.career_skills s WHERE s.career_id = t.id AND s.name = v.name
);
WITH target AS (SELECT id FROM public.careers WHERE slug = 'agronoom')
INSERT INTO public.career_subjects (career_id, subject, importance, order_index)
SELECT t.id, v.subject, v.importance, v.ord FROM target t, (VALUES
  ('Biologiya', 'yuqori', 0),
  ('Kimyo', 'yuqori', 1),
  ('Matematika', 'o''rta', 2),
  ('Geografiya', 'o''rta', 3)
) AS v(subject, importance, ord)
ON CONFLICT (career_id, subject) DO NOTHING;
INSERT INTO public.careers (
  slug, category_id, name, description, long_description, icon, image,
  salary_min, salary_max, demand, study_years, education_level, work_type,
  opportunities, tags, verification_status
) VALUES (
  'hamshira',
  (SELECT id FROM public.career_categories WHERE slug = 'tibbiyot'),
  'Oliy hamshira', 'Bemorlarga tibbiy parvarish ko''rsatuvchi va davolanish jarayonini kuzatuvchi mutaxassis', 'Oliy hamshira shifokor buyruqlarini bajaradi, dorilarni beradi, bemor holatini kuzatadi va natijalarni qayd etadi. U shifoxonalar, poliklinikalar, tug''ruq bo''limlari va tez yordam bo''limlarida ishlaydi, bemor va uning oilasini parvarish qoidalari bo''yicha yo''l-yo''riq beradi.', '🩹', '',
  null, null, null, null,
  'Oliy ma''lumot', 'Ijtimoiy xizmat',
  ARRAY['Shifoxona va poliklinikalarda ishlash', 'Tez yordam bo''limlari', 'Xususiy tibbiyot markazlari', 'Xorijda ishlash imkoniyati']::text[], ARRAY['tibbiyot', 'parvarish', 'ijtimoiy']::text[], 'unverified'
)
ON CONFLICT (slug) DO NOTHING;
WITH target AS (SELECT id FROM public.careers WHERE slug = 'hamshira')
INSERT INTO public.career_skills (career_id, name, level, order_index)
SELECT t.id, v.name, v.level, v.ord FROM target t, (VALUES
  ('Biologiya va anatomiya bilimi', 90, 0),
  ('Diqqat va aniqlik', 95, 1),
  ('Mas''uliyatlilik', 95, 2),
  ('Muloqot qilish', 90, 3),
  ('Empat', 90, 4)
) AS v(name, level, ord)
WHERE NOT EXISTS (
  SELECT 1 FROM public.career_skills s WHERE s.career_id = t.id AND s.name = v.name
);
WITH target AS (SELECT id FROM public.careers WHERE slug = 'hamshira')
INSERT INTO public.career_subjects (career_id, subject, importance, order_index)
SELECT t.id, v.subject, v.importance, v.ord FROM target t, (VALUES
  ('Biologiya', 'yuqori', 0),
  ('Kimyo', 'yuqori', 1),
  ('Ona tili', 'o''rta', 2),
  ('Ingliz tili', 'o''rta', 3)
) AS v(subject, importance, ord)
ON CONFLICT (career_id, subject) DO NOTHING;
INSERT INTO public.careers (
  slug, category_id, name, description, long_description, icon, image,
  salary_min, salary_max, demand, study_years, education_level, work_type,
  opportunities, tags, verification_status
) VALUES (
  'stomatolog',
  (SELECT id FROM public.career_categories WHERE slug = 'tibbiyot'),
  'Stomatolog', 'Tish va og''iz bo''shligi kasalliklarini davolash, protezlash mutaxassisi', 'Stomatolog tishni davolaydi, oladi, protezlaydi va og''iz bo''shligi gigiyenasini nazorat qiladi. Kasb qo''l mahorati, aniq texnik jihozlar bilan ishlash va bemor bilan ishonchli muloqotni birga talab qiladi.', '🦷', '',
  null, null, null, 5,
  'Oliy ma''lumot', 'Ijtimoiy xizmat',
  ARRAY['Davlat va xususiy stomatologiya poliklinikalari', 'O''z klinikasini ochish', 'Tor sohalar: ortodontiya va implantologiya', 'Ilmiy va pedagogik faoliyat']::text[], ARRAY['tibbiyot', 'stomatologiya', 'amaliy']::text[], 'unverified'
)
ON CONFLICT (slug) DO NOTHING;
WITH target AS (SELECT id FROM public.careers WHERE slug = 'stomatolog')
INSERT INTO public.career_skills (career_id, name, level, order_index)
SELECT t.id, v.name, v.level, v.ord FROM target t, (VALUES
  ('Diqqat va aniqlik', 95, 0),
  ('Biologiya va anatomiya bilimi', 90, 1),
  ('Qo''l mahorati', 95, 2),
  ('Muloqot qilish', 85, 3),
  ('Muammolarni hal qilish', 85, 4)
) AS v(name, level, ord)
WHERE NOT EXISTS (
  SELECT 1 FROM public.career_skills s WHERE s.career_id = t.id AND s.name = v.name
);
WITH target AS (SELECT id FROM public.careers WHERE slug = 'stomatolog')
INSERT INTO public.career_subjects (career_id, subject, importance, order_index)
SELECT t.id, v.subject, v.importance, v.ord FROM target t, (VALUES
  ('Biologiya', 'yuqori', 0),
  ('Kimyo', 'yuqori', 1),
  ('Fizika', 'o''rta', 2),
  ('Ingliz tili', 'o''rta', 3)
) AS v(subject, importance, ord)
ON CONFLICT (career_id, subject) DO NOTHING;
INSERT INTO public.careers (
  slug, category_id, name, description, long_description, icon, image,
  salary_min, salary_max, demand, study_years, education_level, work_type,
  opportunities, tags, verification_status
) VALUES (
  'farmatsevt',
  (SELECT id FROM public.career_categories WHERE slug = 'tibbiyot'),
  'Farmatsevt', 'Dori vositalarini tayyorlash, saqlash va sotish, dorilar xavfsizligini nazorat qiluvchi mutaxassis', 'Farmatsevt shifokor retsepti asosida dori beradi, dorixonadagi dorilar sifatini nazorat qiladi va bemorga dorilarni qabul qilish tartibi bo''yicha ogohlantiradi. Sanoat farmatsiyasi yo''nalishida dorilarni ishlab chiqarish va laborator tekshiruvda ham ishlaydi.', '💊', '',
  null, null, null, 4,
  'Oliy ma''lumot', 'Ijtimoiy xizmat',
  ARRAY['Dorixona tarmoqlari', 'Dori ishlab chiqarish korxonalari', 'Laborator nazorat va ekspertiza', 'Ilmiy tadqiqot institutlari']::text[], ARRAY['tibbiyot', 'dori', 'kimyo']::text[], 'unverified'
)
ON CONFLICT (slug) DO NOTHING;
WITH target AS (SELECT id FROM public.careers WHERE slug = 'farmatsevt')
INSERT INTO public.career_skills (career_id, name, level, order_index)
SELECT t.id, v.name, v.level, v.ord FROM target t, (VALUES
  ('Kimyoviy tahlil', 90, 0),
  ('Diqqat va aniqlik', 95, 1),
  ('Muloqot qilish', 85, 2),
  ('Mas''uliyatlilik', 90, 3),
  ('Hujjat va hisobga aniqlik', 85, 4)
) AS v(name, level, ord)
WHERE NOT EXISTS (
  SELECT 1 FROM public.career_skills s WHERE s.career_id = t.id AND s.name = v.name
);
WITH target AS (SELECT id FROM public.careers WHERE slug = 'farmatsevt')
INSERT INTO public.career_subjects (career_id, subject, importance, order_index)
SELECT t.id, v.subject, v.importance, v.ord FROM target t, (VALUES
  ('Kimyo', 'yuqori', 0),
  ('Biologiya', 'yuqori', 1),
  ('Matematika', 'o''rta', 2),
  ('Ingliz tili', 'o''rta', 3)
) AS v(subject, importance, ord)
ON CONFLICT (career_id, subject) DO NOTHING;
INSERT INTO public.careers (
  slug, category_id, name, description, long_description, icon, image,
  salary_min, salary_max, demand, study_years, education_level, work_type,
  opportunities, tags, verification_status
) VALUES (
  'maktabgacha-tarbiyachi',
  (SELECT id FROM public.career_categories WHERE slug = 'pedagogika'),
  'Maktabgacha ta''lim tarbiyachi', '3–7 yoshli bolalarni tarbiyalaydigan va maktabga tayyorlaydigan mutaxassis', 'Tarbiyachi bolalar bog''chasida o''yin, rasmlash, musiqiy va sog''lomlashtirish mashg''ulotlarini o''tkazadi, bolaning nutq, harakat va ijtimoiy ko''nikmalarini rivojlantiradi. U ota-onalar bilan doimiy aloqada bo''lib, har bir bolaning rivojlanishini kuzatib boradi.', '🧸', '',
  null, null, null, null,
  'Oliy ma''lumot', 'Ijtimoiy',
  ARRAY['Bolalar bog''chalarida tarbiyachi', 'Xususiy bog''cha va club', 'Boshlang''ich sinf o''qituvchiligi', 'Onlayn bolalar ta''lim markazlari']::text[], ARRAY['pedagogika', 'bolalar', 'tarbiya']::text[], 'unverified'
)
ON CONFLICT (slug) DO NOTHING;
WITH target AS (SELECT id FROM public.careers WHERE slug = 'maktabgacha-tarbiyachi')
INSERT INTO public.career_skills (career_id, name, level, order_index)
SELECT t.id, v.name, v.level, v.ord FROM target t, (VALUES
  ('Muloqot qilish', 95, 0),
  ('Sabr-toqat', 95, 1),
  ('Ijodkorlik', 85, 2),
  ('Tashkilotchilik', 85, 3),
  ('Empat', 90, 4)
) AS v(name, level, ord)
WHERE NOT EXISTS (
  SELECT 1 FROM public.career_skills s WHERE s.career_id = t.id AND s.name = v.name
);
WITH target AS (SELECT id FROM public.careers WHERE slug = 'maktabgacha-tarbiyachi')
INSERT INTO public.career_subjects (career_id, subject, importance, order_index)
SELECT t.id, v.subject, v.importance, v.ord FROM target t, (VALUES
  ('Biologiya', 'yuqori', 0),
  ('Ona tili', 'yuqori', 1),
  ('Psixologiya', 'o''rta', 2),
  ('Tasviriy san''at', 'o''rta', 3)
) AS v(subject, importance, ord)
ON CONFLICT (career_id, subject) DO NOTHING;
INSERT INTO public.careers (
  slug, category_id, name, description, long_description, icon, image,
  salary_min, salary_max, demand, study_years, education_level, work_type,
  opportunities, tags, verification_status
) VALUES (
  'logoped',
  (SELECT id FROM public.career_categories WHERE slug = 'pedagogika'),
  'Logoped', 'Bolalar va kattalarda nutq buzilishini tuzatuvchi maxsus pedagog', 'Logoped tovushlarni talaffuz qilish, so''z boyligi va bayon nutqidagi muammolarni aniqlab, maxsus mashqlar orqali tuzatadi. U maktab, logopedik punktsiya va reabilitatsiya markazlarida ishlab, ota-onalarga uyda mashg''ulot tartibini o''rgatadi.', '🗣️', '',
  null, null, null, 4,
  'Oliy ma''lumot', 'Ijtimoiy',
  ARRAY['Maktab va logopedik punktsiyalar', 'Reabilitatsiya markazlari', 'O''z xususiy amaliyoti', 'Maxsus ta''lim markazlarida metodist']::text[], ARRAY['pedagogika', 'nutq', 'ijtimoiy']::text[], 'unverified'
)
ON CONFLICT (slug) DO NOTHING;
WITH target AS (SELECT id FROM public.careers WHERE slug = 'logoped')
INSERT INTO public.career_skills (career_id, name, level, order_index)
SELECT t.id, v.name, v.level, v.ord FROM target t, (VALUES
  ('Faol tinglash', 95, 0),
  ('Empat', 90, 1),
  ('Sabr-toqat', 95, 2),
  ('Muloqot qilish', 90, 3),
  ('Diqqat va aniqlik', 85, 4)
) AS v(name, level, ord)
WHERE NOT EXISTS (
  SELECT 1 FROM public.career_skills s WHERE s.career_id = t.id AND s.name = v.name
);
WITH target AS (SELECT id FROM public.careers WHERE slug = 'logoped')
INSERT INTO public.career_subjects (career_id, subject, importance, order_index)
SELECT t.id, v.subject, v.importance, v.ord FROM target t, (VALUES
  ('Biologiya', 'yuqori', 0),
  ('Ona tili', 'yuqori', 1),
  ('Psixologiya', 'yuqori', 2),
  ('Ingliz tili', 'o''rta', 3)
) AS v(subject, importance, ord)
ON CONFLICT (career_id, subject) DO NOTHING;
INSERT INTO public.careers (
  slug, category_id, name, description, long_description, icon, image,
  salary_min, salary_max, demand, study_years, education_level, work_type,
  opportunities, tags, verification_status
) VALUES (
  'murabbiy',
  (SELECT id FROM public.career_categories WHERE slug = 'pedagogika'),
  'Jismoniy tarbiya murabbiyi', 'Maktab, klub va sport maktablarida mashg''ulot o''tkazuvchi mutaxassis', 'Murabbiy mashg''ulot rejasini tuzadi, harakat texnikasini o''rgatadi, yuklama va tiklanishni nazorat qiladi. U bolalar sport maktablarida, maktablarda, fitnes markazlarida va professional jamoalarda ishlaydi.', '🏃', '',
  null, null, null, null,
  'Oliy ma''lumot', 'Ijtimoiy',
  ARRAY['Maktab va litseyda o''qituvchi', 'Bolalar-o''smirlar sport maktabi', 'Fitnes klub va personal mashqchi', 'Sport federatsiyalari va jamoalar']::text[], ARRAY['sport', 'pedagogika', 'sog''lom turmush']::text[], 'unverified'
)
ON CONFLICT (slug) DO NOTHING;
WITH target AS (SELECT id FROM public.careers WHERE slug = 'murabbiy')
INSERT INTO public.career_skills (career_id, name, level, order_index)
SELECT t.id, v.name, v.level, v.ord FROM target t, (VALUES
  ('Amaliy ko''nikmalar', 95, 0),
  ('Tashkilotchilik', 90, 1),
  ('Muloqot qilish', 85, 2),
  ('Biologiya bilimlari', 80, 3),
  ('Liderlik', 85, 4)
) AS v(name, level, ord)
WHERE NOT EXISTS (
  SELECT 1 FROM public.career_skills s WHERE s.career_id = t.id AND s.name = v.name
);
WITH target AS (SELECT id FROM public.careers WHERE slug = 'murabbiy')
INSERT INTO public.career_subjects (career_id, subject, importance, order_index)
SELECT t.id, v.subject, v.importance, v.ord FROM target t, (VALUES
  ('Biologiya', 'yuqori', 0),
  ('Pedagogika', 'yuqori', 1),
  ('Ona tili', 'o''rta', 2),
  ('Psixologiya', 'o''rta', 3)
) AS v(subject, importance, ord)
ON CONFLICT (career_id, subject) DO NOTHING;
INSERT INTO public.careers (
  slug, category_id, name, description, long_description, icon, image,
  salary_min, salary_max, demand, study_years, education_level, work_type,
  opportunities, tags, verification_status
) VALUES (
  'jurnalist',
  (SELECT id FROM public.career_categories WHERE slug = 'filologiya-va-media'),
  'Jurnalist', 'Yangilik va suhbatlarni yig''uvchi, tekshiruvchi va ommaga yetkazuvchi mutaxassis', 'Jurnalist faktini tekshirib, manbani ko''rsatib, matn, video yoki podkap tayyorlaydi. U tahririyatda, telekanalda, onlayn nashrda yoki mustaqil muhbir sifatida ishlaydi va audiciya uchun tushunarli til yozishga mas''ul.', '🎙️', '',
  null, null, null, 4,
  'Oliy ma''lumot', 'Ijodiy',
  ARRAY['Onlayn nashr va tahririyatlar', 'Teleradio va podkap', 'Press-xizmat va SMM', 'Mustaqil (freelance) muhbirlik']::text[], ARRAY['media', 'matn', 'ijtimoiy']::text[], 'unverified'
)
ON CONFLICT (slug) DO NOTHING;
WITH target AS (SELECT id FROM public.careers WHERE slug = 'jurnalist')
INSERT INTO public.career_skills (career_id, name, level, order_index)
SELECT t.id, v.name, v.level, v.ord FROM target t, (VALUES
  ('Yozish ko''nikmalari', 95, 0),
  ('Muloqot qilish', 95, 1),
  ('Tahliliy fikrlash', 85, 2),
  ('Muammolarni hal qilish', 80, 3),
  ('Dizayn va montaj asoslari', 75, 4)
) AS v(name, level, ord)
WHERE NOT EXISTS (
  SELECT 1 FROM public.career_skills s WHERE s.career_id = t.id AND s.name = v.name
);
WITH target AS (SELECT id FROM public.careers WHERE slug = 'jurnalist')
INSERT INTO public.career_subjects (career_id, subject, importance, order_index)
SELECT t.id, v.subject, v.importance, v.ord FROM target t, (VALUES
  ('Ona tili', 'yuqori', 0),
  ('Tarix', 'yuqori', 1),
  ('Ijtimoiyot', 'o''rta', 2),
  ('Ingliz tili', 'o''rta', 3)
) AS v(subject, importance, ord)
ON CONFLICT (career_id, subject) DO NOTHING;
INSERT INTO public.careers (
  slug, category_id, name, description, long_description, icon, image,
  salary_min, salary_max, demand, study_years, education_level, work_type,
  opportunities, tags, verification_status
) VALUES (
  'tarjimon',
  (SELECT id FROM public.career_categories WHERE slug = 'filologiya-va-media'),
  'Tarjimon', 'Matn va og''zaki nutqni bir tildan ikkinchi tilga o''giruvchi mutaxassis', 'Tarjimon yozma matnni, og''zaki suhbat va hujjatlarni bir tildan ikkinchisiga ma''noni saqlab o''tkazadi. U turjima byurolarida, tashkilotlarda, media va xalqaro loyihalarda ishlaydi; so''z tanlash, madaniy kontekst va terminologiya ustida ishlashni talab qiladi.', '🌐', '',
  null, null, null, null,
  'Oliy ma''lumot', 'Ijodiy',
  ARRAY['Turjima byurosi va agentliklari', 'Xalqaro tashkilot va loyihalar', 'Teleradio va kino tarjimasi', 'Freelance va onlayn buyurtmalar']::text[], ARRAY['til', 'tarjima', 'gumanitar']::text[], 'unverified'
)
ON CONFLICT (slug) DO NOTHING;
WITH target AS (SELECT id FROM public.careers WHERE slug = 'tarjimon')
INSERT INTO public.career_skills (career_id, name, level, order_index)
SELECT t.id, v.name, v.level, v.ord FROM target t, (VALUES
  ('Chet tillari', 95, 0),
  ('Yozish ko''nikmalari', 90, 1),
  ('Diqqat va aniqlik', 90, 2),
  ('Muloqot qilish', 85, 3),
  ('Madaniyatlararo muloqot', 85, 4)
) AS v(name, level, ord)
WHERE NOT EXISTS (
  SELECT 1 FROM public.career_skills s WHERE s.career_id = t.id AND s.name = v.name
);
WITH target AS (SELECT id FROM public.careers WHERE slug = 'tarjimon')
INSERT INTO public.career_subjects (career_id, subject, importance, order_index)
SELECT t.id, v.subject, v.importance, v.ord FROM target t, (VALUES
  ('Ona tili', 'yuqori', 0),
  ('Ingliz tili', 'yuqori', 1),
  ('Adabiyot', 'o''rta', 2),
  ('Tarix', 'o''rta', 3)
) AS v(subject, importance, ord)
ON CONFLICT (career_id, subject) DO NOTHING;
INSERT INTO public.careers (
  slug, category_id, name, description, long_description, icon, image,
  salary_min, salary_max, demand, study_years, education_level, work_type,
  opportunities, tags, verification_status
) VALUES (
  'buxgalter',
  (SELECT id FROM public.career_categories WHERE slug = 'iqtisod'),
  'Buxgalter', 'Tashkilot moliyasini hisobga oluvchi va hisobot tayyorlovchi mutaxassis', 'Buxgalter kirim-chiqimni yuritadi, soliq va statistika hisobotlarini tayyorlaydi, ish haqi va moddiy resurslar harakatini nazorat qiladi. U korxona, bank, byudjet tashkiloti yoki buxgalteriya xizmati ko''rsatuvchi firmada ishlaydi.', '📒', '',
  null, null, null, 4,
  'Oliy ma''lumot', 'Ofis ishi',
  ARRAY['Korxona va tashkilot buxgalteriyasi', 'Soliq va moliya organlari', 'Auditorlik firmalarida yordamchi', 'O''z buxgalteriya xizmati']::text[], ARRAY['iqtisod', 'hisob', 'ofis']::text[], 'unverified'
)
ON CONFLICT (slug) DO NOTHING;
WITH target AS (SELECT id FROM public.careers WHERE slug = 'buxgalter')
INSERT INTO public.career_skills (career_id, name, level, order_index)
SELECT t.id, v.name, v.level, v.ord FROM target t, (VALUES
  ('Hujjat va hisobga aniqlik', 95, 0),
  ('Matematik hisoblash', 90, 1),
  ('Mas''uliyatlilik', 95, 2),
  ('Moliyaviy savodxonlik', 90, 3),
  ('Kompyuter savodxonligi', 85, 4)
) AS v(name, level, ord)
WHERE NOT EXISTS (
  SELECT 1 FROM public.career_skills s WHERE s.career_id = t.id AND s.name = v.name
);
WITH target AS (SELECT id FROM public.careers WHERE slug = 'buxgalter')
INSERT INTO public.career_subjects (career_id, subject, importance, order_index)
SELECT t.id, v.subject, v.importance, v.ord FROM target t, (VALUES
  ('Matematika', 'yuqori', 0),
  ('Informatika', 'o''rta', 1),
  ('Ona tili', 'o''rta', 2),
  ('Iqtisodiyot', 'o''rta', 3)
) AS v(subject, importance, ord)
ON CONFLICT (career_id, subject) DO NOTHING;
INSERT INTO public.careers (
  slug, category_id, name, description, long_description, icon, image,
  salary_min, salary_max, demand, study_years, education_level, work_type,
  opportunities, tags, verification_status
) VALUES (
  'moliyachi',
  (SELECT id FROM public.career_categories WHERE slug = 'iqtisod'),
  'Moliyachi', 'Tashkilot mablag''ini rejalashtiruvchi, kredit va investitsiyani baholovchi mutaxassis', 'Moliyachi byudjet tuzadi, pul oqimini prognozlaydi, loyihalarning foyda-xarajatini baholaydi va kredit yoki investitsiya qarori uchun asos tayyorlaydi. Bank, sug''urta, korporatsiya moliya bo''limlarida ishlaydi.', '📊', '',
  null, null, null, 4,
  'Oliy ma''lumot', 'Ofis ishi',
  ARRAY['Bank moliya bo''limlari', 'Korxona byudjet va rejalashtirish bo''limi', 'Sug''urta va pensiya fondlari', 'Investitsiya va tahlil agentliklari']::text[], ARRAY['iqtisod', 'moliya', 'tahlil']::text[], 'unverified'
)
ON CONFLICT (slug) DO NOTHING;
WITH target AS (SELECT id FROM public.careers WHERE slug = 'moliyachi')
INSERT INTO public.career_skills (career_id, name, level, order_index)
SELECT t.id, v.name, v.level, v.ord FROM target t, (VALUES
  ('Moliyaviy savodxonlik', 95, 0),
  ('Tahliliy fikrlash', 90, 1),
  ('Matematik hisoblash', 90, 2),
  ('Risk boshqaruvi', 85, 3),
  ('Muloqot qilish', 80, 4)
) AS v(name, level, ord)
WHERE NOT EXISTS (
  SELECT 1 FROM public.career_skills s WHERE s.career_id = t.id AND s.name = v.name
);
WITH target AS (SELECT id FROM public.careers WHERE slug = 'moliyachi')
INSERT INTO public.career_subjects (career_id, subject, importance, order_index)
SELECT t.id, v.subject, v.importance, v.ord FROM target t, (VALUES
  ('Matematika', 'yuqori', 0),
  ('Iqtisodiyot', 'yuqori', 1),
  ('Ingliz tili', 'o''rta', 2),
  ('Informatika', 'o''rta', 3)
) AS v(subject, importance, ord)
ON CONFLICT (career_id, subject) DO NOTHING;
INSERT INTO public.careers (
  slug, category_id, name, description, long_description, icon, image,
  salary_min, salary_max, demand, study_years, education_level, work_type,
  opportunities, tags, verification_status
) VALUES (
  'marketolog',
  (SELECT id FROM public.career_categories WHERE slug = 'biznes'),
  'Marketolog', 'Bozorni o''rganib, mahsulotni yetkazish va sotish strategiyasini tuzuvchi mutaxassis', 'Marketolog mijozni, raqobatchini va narxni tahlil qiladi, reklama kanallarini tanlaydi, kampaniya byudjeti va natijalarini o''lchaydi. U korxona bo''limida, agentlikda yoki raqamli marketing yo''nalishida ishlaydi.', '📣', '',
  null, null, null, 4,
  'Oliy ma''lumot', 'Aralash',
  ARRAY['Korxona marketing bo''limi', 'Reklama va SMM agentligi', 'Raqamli marketing va tahlil', 'O''z konsalting xizmati']::text[], ARRAY['biznes', 'marketing', 'tijorat']::text[], 'unverified'
)
ON CONFLICT (slug) DO NOTHING;
WITH target AS (SELECT id FROM public.careers WHERE slug = 'marketolog')
INSERT INTO public.career_skills (career_id, name, level, order_index)
SELECT t.id, v.name, v.level, v.ord FROM target t, (VALUES
  ('Marketing', 95, 0),
  ('Tahliliy fikrlash', 85, 1),
  ('Muloqot qilish', 90, 2),
  ('Ijodkorlik', 85, 3),
  ('Loyiha boshqaruvi', 80, 4)
) AS v(name, level, ord)
WHERE NOT EXISTS (
  SELECT 1 FROM public.career_skills s WHERE s.career_id = t.id AND s.name = v.name
);
WITH target AS (SELECT id FROM public.careers WHERE slug = 'marketolog')
INSERT INTO public.career_subjects (career_id, subject, importance, order_index)
SELECT t.id, v.subject, v.importance, v.ord FROM target t, (VALUES
  ('Matematika', 'yuqori', 0),
  ('Iqtisodiyot', 'yuqori', 1),
  ('Ijtimoiyot', 'o''rta', 2),
  ('Ingliz tili', 'o''rta', 3)
) AS v(subject, importance, ord)
ON CONFLICT (career_id, subject) DO NOTHING;
INSERT INTO public.careers (
  slug, category_id, name, description, long_description, icon, image,
  salary_min, salary_max, demand, study_years, education_level, work_type,
  opportunities, tags, verification_status
) VALUES (
  'logist',
  (SELECT id FROM public.career_categories WHERE slug = 'biznes'),
  'Logistika mutaxassisi', 'Yuk, ombor va transport oqimini rejalashtiruvchi va nazorat qiluvchi mutaxassis', 'Logistika mutaxassisi yuk tashish yo''nalishini tanlaydi, ombor va transport xarajatini hisoblaydi, yetkazib berish muddatini nazorat qiladi. U savdo korxonasi, transport kompaniyasi va xalqaro yuk tashish agentligida ishlaydi.', '🚚', '',
  null, null, null, 4,
  'Oliy ma''lumot', 'Aralash',
  ARRAY['Transport va ekspress kompaniyalar', 'Tiriq va ombor tarmoqlari', 'Xalqaro yuk tashish agentliklari', 'Ishlab chiqarishda ta''minot bo''limi']::text[], ARRAY['biznes', 'logistika', 'transport']::text[], 'unverified'
)
ON CONFLICT (slug) DO NOTHING;
WITH target AS (SELECT id FROM public.careers WHERE slug = 'logist')
INSERT INTO public.career_skills (career_id, name, level, order_index)
SELECT t.id, v.name, v.level, v.ord FROM target t, (VALUES
  ('Tashkilotchilik', 95, 0),
  ('Loyiha boshqaruvi', 85, 1),
  ('Matematik hisoblash', 85, 2),
  ('Muzokaralar', 80, 3),
  ('Tez qaror qabul qilish', 85, 4)
) AS v(name, level, ord)
WHERE NOT EXISTS (
  SELECT 1 FROM public.career_skills s WHERE s.career_id = t.id AND s.name = v.name
);
WITH target AS (SELECT id FROM public.careers WHERE slug = 'logist')
INSERT INTO public.career_subjects (career_id, subject, importance, order_index)
SELECT t.id, v.subject, v.importance, v.ord FROM target t, (VALUES
  ('Matematika', 'yuqori', 0),
  ('Geografiya', 'o''rta', 1),
  ('Ingliz tili', 'o''rta', 2),
  ('Informatika', 'o''rta', 3)
) AS v(subject, importance, ord)
ON CONFLICT (career_id, subject) DO NOTHING;
INSERT INTO public.careers (
  slug, category_id, name, description, long_description, icon, image,
  salary_min, salary_max, demand, study_years, education_level, work_type,
  opportunities, tags, verification_status
) VALUES (
  'sayyohlik-mutaxassisi',
  (SELECT id FROM public.career_categories WHERE slug = 'biznes'),
  'Turizm va mehmondo''stlik mutaxassisi', 'Sayohat marshruti, mehmonxona va qabul xizmatini tashkil etuvchi mutaxassis', 'Bu mutaxassis tur paketi va marshrut tuzadi, mehmonxona yoki agentlikda qabul, joylashtirish va mijoz xizmatini yo''lga qo''yadi. Kasb tillar bilish, muloqot qilish va madaniy merosni yetkazib berish qobiliyatiga asoslanadi.', '🧭', '',
  null, null, null, null,
  'Oliy ma''lumot', 'Aralash',
  ARRAY['Mehmonxona va qabul xizmati', 'Sayohat agentligi va tur-operator', 'Muzey va turizm markazlari', 'Voqealar (event) tashkilotchiligi']::text[], ARRAY['turizm', 'mehmondo''stlik', 'xizmat']::text[], 'unverified'
)
ON CONFLICT (slug) DO NOTHING;
WITH target AS (SELECT id FROM public.careers WHERE slug = 'sayyohlik-mutaxassisi')
INSERT INTO public.career_skills (career_id, name, level, order_index)
SELECT t.id, v.name, v.level, v.ord FROM target t, (VALUES
  ('Muloqot qilish', 95, 0),
  ('Chet tillari', 90, 1),
  ('Tashkilotchilik', 90, 2),
  ('Madaniyatlararo muloqot', 85, 3),
  ('Muammolarni hal qilish', 80, 4)
) AS v(name, level, ord)
WHERE NOT EXISTS (
  SELECT 1 FROM public.career_skills s WHERE s.career_id = t.id AND s.name = v.name
);
WITH target AS (SELECT id FROM public.careers WHERE slug = 'sayyohlik-mutaxassisi')
INSERT INTO public.career_subjects (career_id, subject, importance, order_index)
SELECT t.id, v.subject, v.importance, v.ord FROM target t, (VALUES
  ('Tarix', 'yuqori', 0),
  ('Ingliz tili', 'yuqori', 1),
  ('Geografiya', 'o''rta', 2),
  ('Ijtimoiyot', 'o''rta', 3)
) AS v(subject, importance, ord)
ON CONFLICT (career_id, subject) DO NOTHING;
INSERT INTO public.careers (
  slug, category_id, name, description, long_description, icon, image,
  salary_min, salary_max, demand, study_years, education_level, work_type,
  opportunities, tags, verification_status
) VALUES (
  'energetik',
  (SELECT id FROM public.career_categories WHERE slug = 'texnika'),
  'Energetika muhandisi', 'Elektr stansiyasi, tarmoq va iste''mol tizimlarini loyihalash va ekspluatatsiya qiluvchi muhandis', 'Energetik muhandis elektr ishlab chiqarish, uzatish va taqsimlash uskunalarini hisoblaydi, loyihalaydi va ishlatadi. U stansiya, tarmoq korxonasi yoki sanoat korxonasining energiya bo''limida ishlaydi.', '⚡', '',
  null, null, null, 4,
  'Oliy ma''lumot', 'Muhandislik',
  ARRAY['Elektr stansiya va tarmoqlari', 'Sanoat korxonalarida energiya bo''limi', 'Qayta tiklanuvchi energiya loyihalari', 'Loyihalash institutlari']::text[], ARRAY['muhandislik', 'energetika', 'texnika']::text[], 'unverified'
)
ON CONFLICT (slug) DO NOTHING;
WITH target AS (SELECT id FROM public.careers WHERE slug = 'energetik')
INSERT INTO public.career_skills (career_id, name, level, order_index)
SELECT t.id, v.name, v.level, v.ord FROM target t, (VALUES
  ('Texnik bilimlar', 95, 0),
  ('Matematik hisoblash', 90, 1),
  ('Muammolarni hal qilish', 90, 2),
  ('Mas''uliyatlilik', 90, 3),
  ('Amaliy ko''nikmalar', 85, 4)
) AS v(name, level, ord)
WHERE NOT EXISTS (
  SELECT 1 FROM public.career_skills s WHERE s.career_id = t.id AND s.name = v.name
);
WITH target AS (SELECT id FROM public.careers WHERE slug = 'energetik')
INSERT INTO public.career_subjects (career_id, subject, importance, order_index)
SELECT t.id, v.subject, v.importance, v.ord FROM target t, (VALUES
  ('Fizika', 'yuqori', 0),
  ('Matematika', 'yuqori', 1),
  ('Informatika', 'o''rta', 2),
  ('Kimyo', 'o''rta', 3)
) AS v(subject, importance, ord)
ON CONFLICT (career_id, subject) DO NOTHING;
INSERT INTO public.careers (
  slug, category_id, name, description, long_description, icon, image,
  salary_min, salary_max, demand, study_years, education_level, work_type,
  opportunities, tags, verification_status
) VALUES (
  'konchi',
  (SELECT id FROM public.career_categories WHERE slug = 'texnika'),
  'Konchilik muhandisi', 'Foyli qazilmalarni ochish va qayta ishlash jarayonini loyihalovchi muhandis', 'Konchi muhandis kon maydonini rejalashtiradi, qazib olish va boyitish texnologiyasini tanlaydi, ish xavfsizligi va qishloq/muhit talablarini nazorat qiladi. U kon, boyitish kombinati va geologiya-qidiruv tashkilotlarida ishlaydi.', '⛏️', '',
  null, null, null, 4,
  'Oliy ma''lumot', 'Muhandislik',
  ARRAY['Kon va tog''-boyitish kombinatlari', 'Geologiya-qaidirish ekspeditsiyalari', 'Neft va gaz sanoati', 'Xavfsizlik va nazorat bo''limlari']::text[], ARRAY['muhandislik', 'kon', 'geologiya']::text[], 'unverified'
)
ON CONFLICT (slug) DO NOTHING;
WITH target AS (SELECT id FROM public.careers WHERE slug = 'konchi')
INSERT INTO public.career_skills (career_id, name, level, order_index)
SELECT t.id, v.name, v.level, v.ord FROM target t, (VALUES
  ('Texnik bilimlar', 95, 0),
  ('Muammolarni hal qilish', 90, 1),
  ('Loyihalash', 85, 2),
  ('Mas''uliyatlilik', 95, 3),
  ('Tashkilotchilik', 85, 4)
) AS v(name, level, ord)
WHERE NOT EXISTS (
  SELECT 1 FROM public.career_skills s WHERE s.career_id = t.id AND s.name = v.name
);
WITH target AS (SELECT id FROM public.careers WHERE slug = 'konchi')
INSERT INTO public.career_subjects (career_id, subject, importance, order_index)
SELECT t.id, v.subject, v.importance, v.ord FROM target t, (VALUES
  ('Fizika', 'yuqori', 0),
  ('Matematika', 'yuqori', 1),
  ('Geografiya', 'o''rta', 2),
  ('Kimyo', 'o''rta', 3)
) AS v(subject, importance, ord)
ON CONFLICT (career_id, subject) DO NOTHING;
INSERT INTO public.careers (
  slug, category_id, name, description, long_description, icon, image,
  salary_min, salary_max, demand, study_years, education_level, work_type,
  opportunities, tags, verification_status
) VALUES (
  'veterinar',
  (SELECT id FROM public.career_categories WHERE slug = 'qishloq-xo-jaligi'),
  'Veterinar shifokori', 'Uy hayvonlari va chorva kasalliklarini davolovchi, hayvon mahsuloti xavfsizligini nazorat qiluvchi shifokor', 'Veterinar shifokor hayvonlarni ko''rikdan o''tkazadi, davolaydi, emlaydi va kasallik tarqalishini oldini oladi. U chorva fermalarida, klinikalarda, vetlaboratoriyalarda va hayvon mahsulotini ekspertiza qiluvchi organlarda ishlaydi.', '🐾', '',
  null, null, null, null,
  'Oliy ma''lumot', 'Ijtimoiy xizmat',
  ARRAY['Chorvachilik fermalari va xo''jaliklari', 'Xususiy hayvonlar klinikasi', 'Veterinariya laboratoriyasi va ekspertiza', 'Davlat veterinariya nazorat organlari']::text[], ARRAY['veterinariya', 'chorvachilik', 'biologiya']::text[], 'unverified'
)
ON CONFLICT (slug) DO NOTHING;
WITH target AS (SELECT id FROM public.careers WHERE slug = 'veterinar')
INSERT INTO public.career_skills (career_id, name, level, order_index)
SELECT t.id, v.name, v.level, v.ord FROM target t, (VALUES
  ('Biologiya bilimlari', 95, 0),
  ('Amaliy ko''nikmalar', 90, 1),
  ('Muammolarni hal qilish', 85, 2),
  ('Mas''uliyatlilik', 90, 3),
  ('Tabiatni kuzatish', 85, 4)
) AS v(name, level, ord)
WHERE NOT EXISTS (
  SELECT 1 FROM public.career_skills s WHERE s.career_id = t.id AND s.name = v.name
);
WITH target AS (SELECT id FROM public.careers WHERE slug = 'veterinar')
INSERT INTO public.career_subjects (career_id, subject, importance, order_index)
SELECT t.id, v.subject, v.importance, v.ord FROM target t, (VALUES
  ('Biologiya', 'yuqori', 0),
  ('Kimyo', 'yuqori', 1),
  ('Ona tili', 'o''rta', 2),
  ('Ingliz tili', 'o''rta', 3)
) AS v(subject, importance, ord)
ON CONFLICT (career_id, subject) DO NOTHING;
INSERT INTO public.careers (
  slug, category_id, name, description, long_description, icon, image,
  salary_min, salary_max, demand, study_years, education_level, work_type,
  opportunities, tags, verification_status
) VALUES (
  'meliorator',
  (SELECT id FROM public.career_categories WHERE slug = 'qishloq-xo-jaligi'),
  'Melioratsiya muhandisi', 'Yer sug''orish va drenaj tizimlarini loyihalash va ekspluatatsiya qiluvchi muhandis', 'Melioratsiya muhandisi sug''orish tarmoqlari, drenaj va tuproq sho''rlanishiga qarshi tizimlarni loyihalaydi, suv sarfini hisoblaydi va gidrotexnika inshootlarining holatini nazorat qiladi. U suv xo''jaligi tashkilotlari va quruvchi korxonalarda ishlaydi.', '💧', '',
  null, null, null, null,
  'Oliy ma''lumot', 'Muhandislik',
  ARRAY['Suv xo''jaligi va sug''orish boshqarmalari', 'Irrigatsiya qurilish tashkilotlari', 'Tuproq va suv sifatini nazorat laboratoriyalari', 'Ilmiy va loyihalash institutlari']::text[], ARRAY['muhandislik', 'suv', 'qishloq xo''jaligi']::text[], 'unverified'
)
ON CONFLICT (slug) DO NOTHING;
WITH target AS (SELECT id FROM public.careers WHERE slug = 'meliorator')
INSERT INTO public.career_skills (career_id, name, level, order_index)
SELECT t.id, v.name, v.level, v.ord FROM target t, (VALUES
  ('Texnik bilimlar', 90, 0),
  ('Loyihalash', 90, 1),
  ('Matematik hisoblash', 85, 2),
  ('Tabiatni kuzatish', 85, 3),
  ('Tashkilotchilik', 80, 4)
) AS v(name, level, ord)
WHERE NOT EXISTS (
  SELECT 1 FROM public.career_skills s WHERE s.career_id = t.id AND s.name = v.name
);
WITH target AS (SELECT id FROM public.careers WHERE slug = 'meliorator')
INSERT INTO public.career_subjects (career_id, subject, importance, order_index)
SELECT t.id, v.subject, v.importance, v.ord FROM target t, (VALUES
  ('Fizika', 'yuqori', 0),
  ('Matematika', 'yuqori', 1),
  ('Geografiya', 'o''rta', 2),
  ('Kimyo', 'o''rta', 3)
) AS v(subject, importance, ord)
ON CONFLICT (career_id, subject) DO NOTHING;
INSERT INTO public.careers (
  slug, category_id, name, description, long_description, icon, image,
  salary_min, salary_max, demand, study_years, education_level, work_type,
  opportunities, tags, verification_status
) VALUES (
  'ekolog',
  (SELECT id FROM public.career_categories WHERE slug = 'qishloq-xo-jaligi'),
  'Ekolog', 'Atrof-muhit holatini o''rganuvchi va muhofaza choralarini ishlab chiquvchi mutaxassis', 'Ekolog havo, suv va tuproq namunalarini tahlil qiladi, atrof-muhitga ta''sirni baholaydi va tabiatdan foydalanish bo''yicha chora-tadbirlar rejasini tuzadi. U ekologiya organlari, korxonalarning atrof-muhit bo''limlari, laboratoriyalar va jamoat tashkilotlarida ishlaydi.', '🌱', '',
  null, null, null, null,
  'Oliy ma''lumot', 'Aralash',
  ARRAY['Ekologiya va atrof-muhitni muhofaza qilish organlari', 'Korxona atrof-muhit bo''limi', 'Ekologik laboratoriya va monitoring', 'Jamoat va xalqaro tabiat muhofazasi tashkilotlari']::text[], ARRAY['ekologiya', 'tabiat', 'monitoring']::text[], 'unverified'
)
ON CONFLICT (slug) DO NOTHING;
WITH target AS (SELECT id FROM public.careers WHERE slug = 'ekolog')
INSERT INTO public.career_skills (career_id, name, level, order_index)
SELECT t.id, v.name, v.level, v.ord FROM target t, (VALUES
  ('Tabiatni kuzatish', 95, 0),
  ('Kimyoviy tahlil', 85, 1),
  ('Tahliliy fikrlash', 90, 2),
  ('Biologiya bilimlari', 90, 3),
  ('Yozish ko''nikmalari', 75, 4)
) AS v(name, level, ord)
WHERE NOT EXISTS (
  SELECT 1 FROM public.career_skills s WHERE s.career_id = t.id AND s.name = v.name
);
WITH target AS (SELECT id FROM public.careers WHERE slug = 'ekolog')
INSERT INTO public.career_subjects (career_id, subject, importance, order_index)
SELECT t.id, v.subject, v.importance, v.ord FROM target t, (VALUES
  ('Biologiya', 'yuqori', 0),
  ('Kimyo', 'yuqori', 1),
  ('Geografiya', 'o''rta', 2),
  ('Matematika', 'o''rta', 3)
) AS v(subject, importance, ord)
ON CONFLICT (career_id, subject) DO NOTHING;
INSERT INTO public.careers (
  slug, category_id, name, description, long_description, icon, image,
  salary_min, salary_max, demand, study_years, education_level, work_type,
  opportunities, tags, verification_status
) VALUES (
  'kiberxavfsizlik',
  (SELECT id FROM public.career_categories WHERE slug = 'it'),
  'Kiberxavfsizlik mutaxassisi', 'Axborot tizimlarini hujumdan asrab, xavfsizlikni tekshiruvchi mutaxassis', 'Kiberxavfsizlik mutaxassisi tarmoq va ilovalardagi zaifliklarni topadi, kirish huquqlarini sozlaydi, hodisalarni kuzatadi va buzilishdan keyingi tiklash rejasi tuzadi. U bank, davlat organlari, telekom va IT kompaniyalarining xavfsizlik bo''limlarida ishlaydi.', '🛡️', '',
  null, null, null, 4,
  'Oliy ma''lumot', 'IT',
  ARRAY['Bank va telekom xavfsizlik bo''limlari', 'Davlat axborot xavfsizligi organlari', 'Pentest va audit kompaniyalari', 'SOC — hodisalarni monitoring qilish markazi']::text[], ARRAY['it', 'xavfsizlik', 'texnika']::text[], 'unverified'
)
ON CONFLICT (slug) DO NOTHING;
WITH target AS (SELECT id FROM public.careers WHERE slug = 'kiberxavfsizlik')
INSERT INTO public.career_skills (career_id, name, level, order_index)
SELECT t.id, v.name, v.level, v.ord FROM target t, (VALUES
  ('Dasturlash tillari', 85, 0),
  ('Mantiqiy fikrlash', 95, 1),
  ('Axborot tizimlari bilimi', 90, 2),
  ('Diqqat va aniqlik', 90, 3),
  ('Muammolarni hal qilish', 90, 4)
) AS v(name, level, ord)
WHERE NOT EXISTS (
  SELECT 1 FROM public.career_skills s WHERE s.career_id = t.id AND s.name = v.name
);
WITH target AS (SELECT id FROM public.careers WHERE slug = 'kiberxavfsizlik')
INSERT INTO public.career_subjects (career_id, subject, importance, order_index)
SELECT t.id, v.subject, v.importance, v.ord FROM target t, (VALUES
  ('Matematika', 'yuqori', 0),
  ('Fizika', 'yuqori', 1),
  ('Informatika', 'yuqori', 2),
  ('Ingliz tili', 'o''rta', 3)
) AS v(subject, importance, ord)
ON CONFLICT (career_id, subject) DO NOTHING;

-- Universitetlar (18)
INSERT INTO public.universities (
  slug, name, short_name, city, region, type, logo, image, description,
  rating, review_count, ranking, established, website,
  tuition_min, tuition_max, has_grant, languages, verification_status
) VALUES (
  'toshkent-tibbiyot-akademiyasi',
  'Toshkent Tibbiyot Akademiyasi', 'TTA', 'Toshkent', 'Toshkent', 'davlat',
  'https://images.pexels.com/photos/4386466/pexels-photo-4386466.jpeg?auto=compress&cs=tinysrgb&w=100', 'https://images.pexels.com/photos/1692693/pexels-photo-1692693.jpeg?auto=compress&cs=tinysrgb&w=600', 'O''zbekistondagi eng nufuzli tibbiyot oliy ta''lim muassasasi. 1919-yilda tashkil etilgan.',
  4.8, 512, 1, 1919, 'https://tma.uz',
  12000000, 18000000, true,
  ARRAY['O''zbek', 'Rus', 'Ingliz']::text[], 'unverified'
)
ON CONFLICT (slug) DO NOTHING;
WITH target AS (SELECT id FROM public.universities WHERE slug = 'toshkent-tibbiyot-akademiyasi')
INSERT INTO public.university_programs (university_id, name, degree_level, verification_status)
SELECT t.id, v.name, 'bakalavr', 'unverified' FROM target t, (VALUES
  ('Tibbiyot'),
  ('Stomatologiya'),
  ('Pediatriya'),
  ('Farmatsevtika')
) AS v(name)
ON CONFLICT (university_id, name, degree_level) DO NOTHING;
WITH target AS (SELECT id FROM public.universities WHERE slug = 'toshkent-tibbiyot-akademiyasi')
INSERT INTO public.university_subjects (university_id, subject, is_primary)
SELECT t.id, v.subject, (v.ord = 0) FROM target t, (VALUES
  ('Biologiya', 0),
  ('Kimyo', 1)
) AS v(subject, ord)
WHERE NOT EXISTS (
  SELECT 1 FROM public.university_subjects s
   WHERE s.university_id = t.id AND s.subject = v.subject AND s.program_id IS NULL
);
INSERT INTO public.universities (
  slug, name, short_name, city, region, type, logo, image, description,
  rating, review_count, ranking, established, website,
  tuition_min, tuition_max, has_grant, languages, verification_status
) VALUES (
  'toshkent-davlat-yuridik-universiteti',
  'Toshkent Davlat Yuridik Universiteti', 'TDYU', 'Toshkent', 'Toshkent', 'davlat',
  'https://images.pexels.com/photos/4386466/pexels-photo-4386466.jpeg?auto=compress&cs=tinysrgb&w=100', 'https://images.pexels.com/photos/258154/pexels-photo-258154.jpeg?auto=compress&cs=tinysrgb&w=600', 'O''zbekistonning yetakchi yuridik oliy ta''lim muassasasi.',
  4.7, 320, 2, 1991, 'https://tsul.uz',
  10000000, 14000000, true,
  ARRAY['O''zbek', 'Rus', 'Ingliz']::text[], 'unverified'
)
ON CONFLICT (slug) DO NOTHING;
WITH target AS (SELECT id FROM public.universities WHERE slug = 'toshkent-davlat-yuridik-universiteti')
INSERT INTO public.university_programs (university_id, name, degree_level, verification_status)
SELECT t.id, v.name, 'bakalavr', 'unverified' FROM target t, (VALUES
  ('Huquqshunoslik'),
  ('Xalqaro huquq'),
  ('Biznes huquqi'),
  ('Kriminologiya')
) AS v(name)
ON CONFLICT (university_id, name, degree_level) DO NOTHING;
WITH target AS (SELECT id FROM public.universities WHERE slug = 'toshkent-davlat-yuridik-universiteti')
INSERT INTO public.university_subjects (university_id, subject, is_primary)
SELECT t.id, v.subject, (v.ord = 0) FROM target t, (VALUES
  ('Ona tili', 0),
  ('Tarix', 1)
) AS v(subject, ord)
WHERE NOT EXISTS (
  SELECT 1 FROM public.university_subjects s
   WHERE s.university_id = t.id AND s.subject = v.subject AND s.program_id IS NULL
);
INSERT INTO public.universities (
  slug, name, short_name, city, region, type, logo, image, description,
  rating, review_count, ranking, established, website,
  tuition_min, tuition_max, has_grant, languages, verification_status
) VALUES (
  'toshkent-davlat-iqtisodiyot-universiteti',
  'Toshkent Davlat Iqtisodiyot Universiteti', 'TDIU', 'Toshkent', 'Toshkent', 'davlat',
  'https://images.pexels.com/photos/4386466/pexels-photo-4386466.jpeg?auto=compress&cs=tinysrgb&w=100', 'https://images.pexels.com/photos/1181396/pexels-photo-1181396.jpeg?auto=compress&cs=tinysrgb&w=600', 'Iqtisod va biznes sohasidagi yetakchi oliy ta''lim muassasasi.',
  4.6, 410, 3, 1931, 'https://tdiu.uz',
  8000000, 12000000, true,
  ARRAY['O''zbek', 'Rus', 'Ingliz']::text[], 'unverified'
)
ON CONFLICT (slug) DO NOTHING;
WITH target AS (SELECT id FROM public.universities WHERE slug = 'toshkent-davlat-iqtisodiyot-universiteti')
INSERT INTO public.university_programs (university_id, name, degree_level, verification_status)
SELECT t.id, v.name, 'bakalavr', 'unverified' FROM target t, (VALUES
  ('Iqtisodiyot'),
  ('Moliya'),
  ('Buxgalteriya'),
  ('Marketing'),
  ('Menejment')
) AS v(name)
ON CONFLICT (university_id, name, degree_level) DO NOTHING;
WITH target AS (SELECT id FROM public.universities WHERE slug = 'toshkent-davlat-iqtisodiyot-universiteti')
INSERT INTO public.university_subjects (university_id, subject, is_primary)
SELECT t.id, v.subject, (v.ord = 0) FROM target t, (VALUES
  ('Matematika', 0),
  ('Ingliz tili', 1)
) AS v(subject, ord)
WHERE NOT EXISTS (
  SELECT 1 FROM public.university_subjects s
   WHERE s.university_id = t.id AND s.subject = v.subject AND s.program_id IS NULL
);
INSERT INTO public.universities (
  slug, name, short_name, city, region, type, logo, image, description,
  rating, review_count, ranking, established, website,
  tuition_min, tuition_max, has_grant, languages, verification_status
) VALUES (
  'westminster-international-university-in-tashkent',
  'Westminster International University in Tashkent', 'WIUT', 'Toshkent', 'Toshkent', 'xorijiy',
  'https://images.pexels.com/photos/4386466/pexels-photo-4386466.jpeg?auto=compress&cs=tinysrgb&w=100', 'https://images.pexels.com/photos/207692/pexels-photo-207692.jpeg?auto=compress&cs=tinysrgb&w=600', 'London''s Westminster University bilan hamkorlikdagi Britaniya universiteti.',
  4.5, 220, 4, 2002, 'https://wiut.uz',
  20000000, 35000000, false,
  ARRAY['Ingliz']::text[], 'unverified'
)
ON CONFLICT (slug) DO NOTHING;
WITH target AS (SELECT id FROM public.universities WHERE slug = 'westminster-international-university-in-tashkent')
INSERT INTO public.university_programs (university_id, name, degree_level, verification_status)
SELECT t.id, v.name, 'bakalavr', 'unverified' FROM target t, (VALUES
  ('IT'),
  ('Biznes'),
  ('Huquq'),
  ('Psixologiya'),
  ('Media')
) AS v(name)
ON CONFLICT (university_id, name, degree_level) DO NOTHING;
WITH target AS (SELECT id FROM public.universities WHERE slug = 'westminster-international-university-in-tashkent')
INSERT INTO public.university_subjects (university_id, subject, is_primary)
SELECT t.id, v.subject, (v.ord = 0) FROM target t, (VALUES
  ('Ingliz tili', 0),
  ('Matematika', 1)
) AS v(subject, ord)
WHERE NOT EXISTS (
  SELECT 1 FROM public.university_subjects s
   WHERE s.university_id = t.id AND s.subject = v.subject AND s.program_id IS NULL
);
INSERT INTO public.universities (
  slug, name, short_name, city, region, type, logo, image, description,
  rating, review_count, ranking, established, website,
  tuition_min, tuition_max, has_grant, languages, verification_status
) VALUES (
  'toshkent-axborot-texnologiyalari-universiteti',
  'Toshkent Axborot Texnologiyalari Universiteti', 'TATU', 'Toshkent', 'Toshkent', 'davlat',
  'https://images.pexels.com/photos/4386466/pexels-photo-4386466.jpeg?auto=compress&cs=tinysrgb&w=100', 'https://images.pexels.com/photos/3568521/pexels-photo-3568521.jpeg?auto=compress&cs=tinysrgb&w=600', 'O''zbekistondagi axborot texnologiyalari sohasidagi yetakchi universitet.',
  4.6, 350, 5, 1955, 'https://tatu.uz',
  8000000, 14000000, true,
  ARRAY['O''zbek', 'Rus', 'Ingliz']::text[], 'unverified'
)
ON CONFLICT (slug) DO NOTHING;
WITH target AS (SELECT id FROM public.universities WHERE slug = 'toshkent-axborot-texnologiyalari-universiteti')
INSERT INTO public.university_programs (university_id, name, degree_level, verification_status)
SELECT t.id, v.name, 'bakalavr', 'unverified' FROM target t, (VALUES
  ('Dasturlash'),
  ('Kiberxavfsizlik'),
  ('AI'),
  ('Kompyuter muhandisligi'),
  ('Telekommunikatsiya')
) AS v(name)
ON CONFLICT (university_id, name, degree_level) DO NOTHING;
WITH target AS (SELECT id FROM public.universities WHERE slug = 'toshkent-axborot-texnologiyalari-universiteti')
INSERT INTO public.university_subjects (university_id, subject, is_primary)
SELECT t.id, v.subject, (v.ord = 0) FROM target t, (VALUES
  ('Matematika', 0),
  ('Ingliz tili', 1)
) AS v(subject, ord)
WHERE NOT EXISTS (
  SELECT 1 FROM public.university_subjects s
   WHERE s.university_id = t.id AND s.subject = v.subject AND s.program_id IS NULL
);
INSERT INTO public.universities (
  slug, name, short_name, city, region, type, logo, image, description,
  rating, review_count, ranking, established, website,
  tuition_min, tuition_max, has_grant, languages, verification_status
) VALUES (
  'samarqand-davlat-universiteti',
  'Samarqand Davlat Universiteti', 'SamDU', 'Samarqand', 'Samarqand', 'davlat',
  'https://images.pexels.com/photos/4386466/pexels-photo-4386466.jpeg?auto=compress&cs=tinysrgb&w=100', 'https://images.pexels.com/photos/2351290/pexels-photo-2351290.jpeg?auto=compress&cs=tinysrgb&w=600', 'O''rta Osiyoning eng qadimgi va nufuzli universitetlaridan biri.',
  4.7, 610, 6, 1927, 'https://samdu.uz',
  7000000, 11000000, true,
  ARRAY['O''zbek', 'Rus']::text[], 'unverified'
)
ON CONFLICT (slug) DO NOTHING;
WITH target AS (SELECT id FROM public.universities WHERE slug = 'samarqand-davlat-universiteti')
INSERT INTO public.university_programs (university_id, name, degree_level, verification_status)
SELECT t.id, v.name, 'bakalavr', 'unverified' FROM target t, (VALUES
  ('Tarix'),
  ('Filologiya'),
  ('Matematika'),
  ('Fizika'),
  ('Kimyo'),
  ('Biologiya')
) AS v(name)
ON CONFLICT (university_id, name, degree_level) DO NOTHING;
WITH target AS (SELECT id FROM public.universities WHERE slug = 'samarqand-davlat-universiteti')
INSERT INTO public.university_subjects (university_id, subject, is_primary)
SELECT t.id, v.subject, (v.ord = 0) FROM target t, (VALUES
  ('Ona tili', 0),
  ('Tarix', 1)
) AS v(subject, ord)
WHERE NOT EXISTS (
  SELECT 1 FROM public.university_subjects s
   WHERE s.university_id = t.id AND s.subject = v.subject AND s.program_id IS NULL
);
INSERT INTO public.universities (
  slug, name, short_name, city, region, type, logo, image, description,
  rating, review_count, ranking, established, website,
  tuition_min, tuition_max, has_grant, languages, verification_status
) VALUES (
  'toshkent-xalqaro-yevropa-universiteti',
  'Toshkent Xalqaro Yevropa Universiteti', 'TSUE', 'Toshkent', 'Toshkent', 'xususiy',
  'https://images.pexels.com/photos/4386466/pexels-photo-4386466.jpeg?auto=compress&cs=tinysrgb&w=100', 'https://images.pexels.com/photos/159490/yale-university-landscape-universities-schools-159490.jpeg?auto=compress&cs=tinysrgb&w=600', 'Yevropa ta''lim standartlariga asoslangan xususiy universitet.',
  4.4, 180, 7, 2002, 'https://tsue.uz',
  15000000, 25000000, false,
  ARRAY['O''zbek', 'Ingliz', 'Rus']::text[], 'unverified'
)
ON CONFLICT (slug) DO NOTHING;
WITH target AS (SELECT id FROM public.universities WHERE slug = 'toshkent-xalqaro-yevropa-universiteti')
INSERT INTO public.university_programs (university_id, name, degree_level, verification_status)
SELECT t.id, v.name, 'bakalavr', 'unverified' FROM target t, (VALUES
  ('Menejment'),
  ('Moliya'),
  ('Marketing'),
  ('Turizm'),
  ('Logistika')
) AS v(name)
ON CONFLICT (university_id, name, degree_level) DO NOTHING;
WITH target AS (SELECT id FROM public.universities WHERE slug = 'toshkent-xalqaro-yevropa-universiteti')
INSERT INTO public.university_subjects (university_id, subject, is_primary)
SELECT t.id, v.subject, (v.ord = 0) FROM target t, (VALUES
  ('Matematika', 0),
  ('Ingliz tili', 1)
) AS v(subject, ord)
WHERE NOT EXISTS (
  SELECT 1 FROM public.university_subjects s
   WHERE s.university_id = t.id AND s.subject = v.subject AND s.program_id IS NULL
);
INSERT INTO public.universities (
  slug, name, short_name, city, region, type, logo, image, description,
  rating, review_count, ranking, established, website,
  tuition_min, tuition_max, has_grant, languages, verification_status
) VALUES (
  'buxoro-davlat-universiteti',
  'Buxoro Davlat Universiteti', 'BuxDU', 'Buxoro', 'Buxoro', 'davlat',
  'https://images.pexels.com/photos/4386466/pexels-photo-4386466.jpeg?auto=compress&cs=tinysrgb&w=100', 'https://images.pexels.com/photos/1468096/pexels-photo-1468096.jpeg?auto=compress&cs=tinysrgb&w=600', 'Buxoro viloyatining eng yirik oliy ta''lim muassasasi.',
  4.6, 390, 8, 1930, 'https://buxdu.uz',
  6000000, 9000000, true,
  ARRAY['O''zbek', 'Rus']::text[], 'unverified'
)
ON CONFLICT (slug) DO NOTHING;
WITH target AS (SELECT id FROM public.universities WHERE slug = 'buxoro-davlat-universiteti')
INSERT INTO public.university_programs (university_id, name, degree_level, verification_status)
SELECT t.id, v.name, 'bakalavr', 'unverified' FROM target t, (VALUES
  ('Pedagogika'),
  ('Iqtisod'),
  ('Kimyo'),
  ('Biologiya'),
  ('Matematika')
) AS v(name)
ON CONFLICT (university_id, name, degree_level) DO NOTHING;
WITH target AS (SELECT id FROM public.universities WHERE slug = 'buxoro-davlat-universiteti')
INSERT INTO public.university_subjects (university_id, subject, is_primary)
SELECT t.id, v.subject, (v.ord = 0) FROM target t, (VALUES
  ('Ona tili', 0),
  ('Matematika', 1)
) AS v(subject, ord)
WHERE NOT EXISTS (
  SELECT 1 FROM public.university_subjects s
   WHERE s.university_id = t.id AND s.subject = v.subject AND s.program_id IS NULL
);
INSERT INTO public.universities (
  slug, name, short_name, city, region, type, logo, image, description,
  rating, review_count, ranking, established, website,
  tuition_min, tuition_max, has_grant, languages, verification_status
) VALUES (
  'inha-university-in-tashkent',
  'INHA University in Tashkent', 'INHA', 'Toshkent', 'Toshkent', 'xorijiy',
  'https://images.pexels.com/photos/4386466/pexels-photo-4386466.jpeg?auto=compress&cs=tinysrgb&w=100', 'https://images.pexels.com/photos/1098460/pexels-photo-1098460.jpeg?auto=compress&cs=tinysrgb&w=600', 'Janubiy Koreyadagi INHA Universitetining O''zbekistondagi filiali.',
  4.7, 280, 9, 2014, 'https://inha.uz',
  22000000, 38000000, false,
  ARRAY['Ingliz', 'Koreys']::text[], 'unverified'
)
ON CONFLICT (slug) DO NOTHING;
WITH target AS (SELECT id FROM public.universities WHERE slug = 'inha-university-in-tashkent')
INSERT INTO public.university_programs (university_id, name, degree_level, verification_status)
SELECT t.id, v.name, 'bakalavr', 'unverified' FROM target t, (VALUES
  ('Kompyuter ilmlari'),
  ('Elektrotexnika'),
  ('Sanoat muhandisligi'),
  ('Biznes administratsiya')
) AS v(name)
ON CONFLICT (university_id, name, degree_level) DO NOTHING;
WITH target AS (SELECT id FROM public.universities WHERE slug = 'inha-university-in-tashkent')
INSERT INTO public.university_subjects (university_id, subject, is_primary)
SELECT t.id, v.subject, (v.ord = 0) FROM target t, (VALUES
  ('Matematika', 0),
  ('Ingliz tili', 1)
) AS v(subject, ord)
WHERE NOT EXISTS (
  SELECT 1 FROM public.university_subjects s
   WHERE s.university_id = t.id AND s.subject = v.subject AND s.program_id IS NULL
);
INSERT INTO public.universities (
  slug, name, short_name, city, region, type, logo, image, description,
  rating, review_count, ranking, established, website,
  tuition_min, tuition_max, has_grant, languages, verification_status
) VALUES (
  'turin-politexnika-universiteti-toshkentda',
  'Turin Politexnika Universiteti Toshkentda', 'Turin Poly', 'Toshkent', 'Toshkent', 'xorijiy',
  'https://images.pexels.com/photos/4386466/pexels-photo-4386466.jpeg?auto=compress&cs=tinysrgb&w=100', 'https://images.pexels.com/photos/753331/pexels-photo-753331.jpeg?auto=compress&cs=tinysrgb&w=600', 'Italiyaning Turin Politexnika Universitetining Toshkentdagi kampusi.',
  4.8, 190, 10, 2009, 'https://polito.uz',
  30000000, 50000000, false,
  ARRAY['Ingliz', 'Italyan']::text[], 'unverified'
)
ON CONFLICT (slug) DO NOTHING;
WITH target AS (SELECT id FROM public.universities WHERE slug = 'turin-politexnika-universiteti-toshkentda')
INSERT INTO public.university_programs (university_id, name, degree_level, verification_status)
SELECT t.id, v.name, 'bakalavr', 'unverified' FROM target t, (VALUES
  ('Muhandislik'),
  ('Arxitektura'),
  ('IT'),
  ('Sanoat dizayni')
) AS v(name)
ON CONFLICT (university_id, name, degree_level) DO NOTHING;
WITH target AS (SELECT id FROM public.universities WHERE slug = 'turin-politexnika-universiteti-toshkentda')
INSERT INTO public.university_subjects (university_id, subject, is_primary)
SELECT t.id, v.subject, (v.ord = 0) FROM target t, (VALUES
  ('Matematika', 0),
  ('Fizika', 1),
  ('Ingliz tili', 2)
) AS v(subject, ord)
WHERE NOT EXISTS (
  SELECT 1 FROM public.university_subjects s
   WHERE s.university_id = t.id AND s.subject = v.subject AND s.program_id IS NULL
);
INSERT INTO public.universities (
  slug, name, short_name, city, region, type, logo, image, description,
  rating, review_count, ranking, established, website,
  tuition_min, tuition_max, has_grant, languages, verification_status
) VALUES (
  'o-zbekiston-milliy-universiteti',
  'O''zbekiston Milliy Universiteti', 'O''zMU', 'Toshkent', 'Toshkent', 'davlat',
  'https://images.pexels.com/photos/4386466/pexels-photo-4386466.jpeg?auto=compress&cs=tinysrgb&w=100', 'https://images.pexels.com/photos/256395/pexels-photo-256395.jpeg?auto=compress&cs=tinysrgb&w=600', 'O''zbekistonning eng yirik va qadimgi klassik universiteti.',
  4.7, 480, 11, 1918, 'https://nuu.uz',
  7000000, 11000000, true,
  ARRAY['O''zbek', 'Rus', 'Ingliz']::text[], 'unverified'
)
ON CONFLICT (slug) DO NOTHING;
WITH target AS (SELECT id FROM public.universities WHERE slug = 'o-zbekiston-milliy-universiteti')
INSERT INTO public.university_programs (university_id, name, degree_level, verification_status)
SELECT t.id, v.name, 'bakalavr', 'unverified' FROM target t, (VALUES
  ('Matematika'),
  ('Fizika'),
  ('Kimyo'),
  ('Biologiya'),
  ('Filologiya'),
  ('Tarix'),
  ('Geografiya'),
  ('Psixologiya')
) AS v(name)
ON CONFLICT (university_id, name, degree_level) DO NOTHING;
WITH target AS (SELECT id FROM public.universities WHERE slug = 'o-zbekiston-milliy-universiteti')
INSERT INTO public.university_subjects (university_id, subject, is_primary)
SELECT t.id, v.subject, (v.ord = 0) FROM target t, (VALUES
  ('Matematika', 0),
  ('Ingliz tili', 1)
) AS v(subject, ord)
WHERE NOT EXISTS (
  SELECT 1 FROM public.university_subjects s
   WHERE s.university_id = t.id AND s.subject = v.subject AND s.program_id IS NULL
);
INSERT INTO public.universities (
  slug, name, short_name, city, region, type, logo, image, description,
  rating, review_count, ranking, established, website,
  tuition_min, tuition_max, has_grant, languages, verification_status
) VALUES (
  'toshkent-irrigatsiya-va-qishloq-xo-jaligi-muhandisligi-instituti',
  'Toshkent Irrigatsiya va Qishloq Xo''jaligi Muhandisligi Instituti', 'TIQXMMI', 'Toshkent', 'Toshkent', 'davlat',
  'https://images.pexels.com/photos/4386466/pexels-photo-4386466.jpeg?auto=compress&cs=tinysrgb&w=100', 'https://images.pexels.com/photos/440731/pexels-photo-440731.jpeg?auto=compress&cs=tinysrgb&w=600', 'Qishloq xo''jaligi va irrigatsiya sohasidagi yetakchi institut.',
  4.5, 240, 12, 1934, 'https://tiiame.uz',
  6000000, 10000000, true,
  ARRAY['O''zbek', 'Rus']::text[], 'unverified'
)
ON CONFLICT (slug) DO NOTHING;
WITH target AS (SELECT id FROM public.universities WHERE slug = 'toshkent-irrigatsiya-va-qishloq-xo-jaligi-muhandisligi-instituti')
INSERT INTO public.university_programs (university_id, name, degree_level, verification_status)
SELECT t.id, v.name, 'bakalavr', 'unverified' FROM target t, (VALUES
  ('Irrigatsiya muhandisligi'),
  ('Qishloq xo''jaligi'),
  ('Gidrotexnika'),
  ('Ekologiya')
) AS v(name)
ON CONFLICT (university_id, name, degree_level) DO NOTHING;
WITH target AS (SELECT id FROM public.universities WHERE slug = 'toshkent-irrigatsiya-va-qishloq-xo-jaligi-muhandisligi-instituti')
INSERT INTO public.university_subjects (university_id, subject, is_primary)
SELECT t.id, v.subject, (v.ord = 0) FROM target t, (VALUES
  ('Matematika', 0),
  ('Fizika', 1)
) AS v(subject, ord)
WHERE NOT EXISTS (
  SELECT 1 FROM public.university_subjects s
   WHERE s.university_id = t.id AND s.subject = v.subject AND s.program_id IS NULL
);
INSERT INTO public.universities (
  slug, name, short_name, city, region, type, logo, image, description,
  rating, review_count, ranking, established, website,
  tuition_min, tuition_max, has_grant, languages, verification_status
) VALUES (
  'qoraqalpog-iston-davlat-universiteti',
  'Qoraqalpog''iston Davlat Universiteti', 'QarDU', 'Nukus', 'Nukus', 'davlat',
  'https://images.pexels.com/photos/4386466/pexels-photo-4386466.jpeg?auto=compress&cs=tinysrgb&w=100', 'https://images.pexels.com/photos/159490/yale-university-landscape-universities-schools-159490.jpeg?auto=compress&cs=tinysrgb&w=600', 'Qoraqalpog''istonning eng yirik va asosiy oliy ta''lim muassasasi. 1976-yilda tashkil etilgan.',
  4.4, 310, 13, 1976, 'https://karsu.uz',
  5500000, 9000000, true,
  ARRAY['O''zbek', 'Qoraqalpoq', 'Rus']::text[], 'unverified'
)
ON CONFLICT (slug) DO NOTHING;
WITH target AS (SELECT id FROM public.universities WHERE slug = 'qoraqalpog-iston-davlat-universiteti')
INSERT INTO public.university_programs (university_id, name, degree_level, verification_status)
SELECT t.id, v.name, 'bakalavr', 'unverified' FROM target t, (VALUES
  ('Matematika'),
  ('Fizika'),
  ('Kimyo'),
  ('Biologiya'),
  ('Tarix'),
  ('Filologiya'),
  ('Iqtisodiyot'),
  ('Huquqshunoslik'),
  ('Pedagogika')
) AS v(name)
ON CONFLICT (university_id, name, degree_level) DO NOTHING;
WITH target AS (SELECT id FROM public.universities WHERE slug = 'qoraqalpog-iston-davlat-universiteti')
INSERT INTO public.university_subjects (university_id, subject, is_primary)
SELECT t.id, v.subject, (v.ord = 0) FROM target t, (VALUES
  ('Matematika', 0),
  ('Ona tili', 1),
  ('Tarix', 2)
) AS v(subject, ord)
WHERE NOT EXISTS (
  SELECT 1 FROM public.university_subjects s
   WHERE s.university_id = t.id AND s.subject = v.subject AND s.program_id IS NULL
);
INSERT INTO public.universities (
  slug, name, short_name, city, region, type, logo, image, description,
  rating, review_count, ranking, established, website,
  tuition_min, tuition_max, has_grant, languages, verification_status
) VALUES (
  'nukus-davlat-pedagogika-instituti',
  'Nukus Davlat Pedagogika Instituti', 'NDPI', 'Nukus', 'Nukus', 'davlat',
  'https://images.pexels.com/photos/4386466/pexels-photo-4386466.jpeg?auto=compress&cs=tinysrgb&w=100', 'https://images.pexels.com/photos/256395/pexels-photo-256395.jpeg?auto=compress&cs=tinysrgb&w=600', 'Qoraqalpog''iston Respublikasidagi pedagogik kadrlar tayyorlaydigan yetakchi institut.',
  4.3, 195, 14, 1995, 'https://ndpi.uz',
  4500000, 7500000, true,
  ARRAY['O''zbek', 'Qoraqalpoq', 'Rus']::text[], 'unverified'
)
ON CONFLICT (slug) DO NOTHING;
WITH target AS (SELECT id FROM public.universities WHERE slug = 'nukus-davlat-pedagogika-instituti')
INSERT INTO public.university_programs (university_id, name, degree_level, verification_status)
SELECT t.id, v.name, 'bakalavr', 'unverified' FROM target t, (VALUES
  ('Boshlang''ich ta''lim'),
  ('Maktabgacha ta''lim'),
  ('Jismoniy tarbiya'),
  ('Matematika va Informatika'),
  ('Ingliz tili'),
  ('Tasviriy san''at')
) AS v(name)
ON CONFLICT (university_id, name, degree_level) DO NOTHING;
WITH target AS (SELECT id FROM public.universities WHERE slug = 'nukus-davlat-pedagogika-instituti')
INSERT INTO public.university_subjects (university_id, subject, is_primary)
SELECT t.id, v.subject, (v.ord = 0) FROM target t, (VALUES
  ('Ona tili', 0),
  ('Tarix', 1)
) AS v(subject, ord)
WHERE NOT EXISTS (
  SELECT 1 FROM public.university_subjects s
   WHERE s.university_id = t.id AND s.subject = v.subject AND s.program_id IS NULL
);
INSERT INTO public.universities (
  slug, name, short_name, city, region, type, logo, image, description,
  rating, review_count, ranking, established, website,
  tuition_min, tuition_max, has_grant, languages, verification_status
) VALUES (
  'toshkent-tibbiyot-akademiyasining-nukus-filiali',
  'Toshkent Tibbiyot Akademiyasining Nukus filiali', 'TTA Nukus', 'Nukus', 'Nukus', 'davlat',
  'https://images.pexels.com/photos/4386466/pexels-photo-4386466.jpeg?auto=compress&cs=tinysrgb&w=100', 'https://images.pexels.com/photos/1692693/pexels-photo-1692693.jpeg?auto=compress&cs=tinysrgb&w=600', 'Qoraqalpog''istondagi tibbiy ta''lim markazi. Mintaqaning sog''liqni saqlash sohasiga mutaxassislar tayyorlaydi.',
  4.5, 178, 15, 2012, 'https://tma.uz',
  10000000, 15000000, true,
  ARRAY['O''zbek', 'Qoraqalpoq', 'Rus']::text[], 'unverified'
)
ON CONFLICT (slug) DO NOTHING;
WITH target AS (SELECT id FROM public.universities WHERE slug = 'toshkent-tibbiyot-akademiyasining-nukus-filiali')
INSERT INTO public.university_programs (university_id, name, degree_level, verification_status)
SELECT t.id, v.name, 'bakalavr', 'unverified' FROM target t, (VALUES
  ('Tibbiyot'),
  ('Pediatriya'),
  ('Stomatologiya'),
  ('Farmatsevtika')
) AS v(name)
ON CONFLICT (university_id, name, degree_level) DO NOTHING;
WITH target AS (SELECT id FROM public.universities WHERE slug = 'toshkent-tibbiyot-akademiyasining-nukus-filiali')
INSERT INTO public.university_subjects (university_id, subject, is_primary)
SELECT t.id, v.subject, (v.ord = 0) FROM target t, (VALUES
  ('Biologiya', 0),
  ('Kimyo', 1)
) AS v(subject, ord)
WHERE NOT EXISTS (
  SELECT 1 FROM public.university_subjects s
   WHERE s.university_id = t.id AND s.subject = v.subject AND s.program_id IS NULL
);
INSERT INTO public.universities (
  slug, name, short_name, city, region, type, logo, image, description,
  rating, review_count, ranking, established, website,
  tuition_min, tuition_max, has_grant, languages, verification_status
) VALUES (
  'qoraqalpog-iston-qishloq-xo-jaligi-va-agrotexnologiyalar-instituti',
  'Qoraqalpog''iston Qishloq Xo''jaligi va Agrotexnologiyalar Instituti', 'QQXAI', 'Nukus', 'Nukus', 'davlat',
  'https://images.pexels.com/photos/4386466/pexels-photo-4386466.jpeg?auto=compress&cs=tinysrgb&w=100', 'https://images.pexels.com/photos/440731/pexels-photo-440731.jpeg?auto=compress&cs=tinysrgb&w=600', 'Qoraqalpog''istonda qishloq xo''jaligi va tabiatni muhofaza qilish sohasidagi yetakchi institut.',
  4.2, 142, 16, 2020, 'https://qqxai.uz',
  5000000, 8000000, true,
  ARRAY['O''zbek', 'Qoraqalpoq', 'Rus']::text[], 'unverified'
)
ON CONFLICT (slug) DO NOTHING;
WITH target AS (SELECT id FROM public.universities WHERE slug = 'qoraqalpog-iston-qishloq-xo-jaligi-va-agrotexnologiyalar-instituti')
INSERT INTO public.university_programs (university_id, name, degree_level, verification_status)
SELECT t.id, v.name, 'bakalavr', 'unverified' FROM target t, (VALUES
  ('Agronimiya'),
  ('Zootexnika'),
  ('Veterinariya'),
  ('Qishloq xo''jaligi muhandisligi'),
  ('Ekologiya va Tabiatni muhofaza qilish')
) AS v(name)
ON CONFLICT (university_id, name, degree_level) DO NOTHING;
WITH target AS (SELECT id FROM public.universities WHERE slug = 'qoraqalpog-iston-qishloq-xo-jaligi-va-agrotexnologiyalar-instituti')
INSERT INTO public.university_subjects (university_id, subject, is_primary)
SELECT t.id, v.subject, (v.ord = 0) FROM target t, (VALUES
  ('Biologiya', 0),
  ('Kimyo', 1),
  ('Matematika', 2)
) AS v(subject, ord)
WHERE NOT EXISTS (
  SELECT 1 FROM public.university_subjects s
   WHERE s.university_id = t.id AND s.subject = v.subject AND s.program_id IS NULL
);
INSERT INTO public.universities (
  slug, name, short_name, city, region, type, logo, image, description,
  rating, review_count, ranking, established, website,
  tuition_min, tuition_max, has_grant, languages, verification_status
) VALUES (
  'qoraqalpog-iston-davlat-san-at-va-madaniyat-instituti',
  'Qoraqalpog''iston Davlat San''at va Madaniyat Instituti', 'QDSMI', 'Nukus', 'Nukus', 'davlat',
  'https://images.pexels.com/photos/4386466/pexels-photo-4386466.jpeg?auto=compress&cs=tinysrgb&w=100', 'https://images.pexels.com/photos/1626481/pexels-photo-1626481.jpeg?auto=compress&cs=tinysrgb&w=600', 'Qoraqalpog''iston milliy san''ati va madaniyatini rivojlantirish uchun yuqori malakali mutaxassislar tayyorlaydigan institut.',
  4.3, 98, 17, 1992, 'https://qdsmi.uz',
  4000000, 7000000, true,
  ARRAY['O''zbek', 'Qoraqalpoq', 'Rus']::text[], 'unverified'
)
ON CONFLICT (slug) DO NOTHING;
WITH target AS (SELECT id FROM public.universities WHERE slug = 'qoraqalpog-iston-davlat-san-at-va-madaniyat-instituti')
INSERT INTO public.university_programs (university_id, name, degree_level, verification_status)
SELECT t.id, v.name, 'bakalavr', 'unverified' FROM target t, (VALUES
  ('Musiqiy ta''lim'),
  ('Xoreografiya'),
  ('Tasviriy san''at'),
  ('Madaniy-ma''rifiy ish'),
  ('Dizayn')
) AS v(name)
ON CONFLICT (university_id, name, degree_level) DO NOTHING;
WITH target AS (SELECT id FROM public.universities WHERE slug = 'qoraqalpog-iston-davlat-san-at-va-madaniyat-instituti')
INSERT INTO public.university_subjects (university_id, subject, is_primary)
SELECT t.id, v.subject, (v.ord = 0) FROM target t, (VALUES
  ('Ona tili', 0),
  ('San''at', 1)
) AS v(subject, ord)
WHERE NOT EXISTS (
  SELECT 1 FROM public.university_subjects s
   WHERE s.university_id = t.id AND s.subject = v.subject AND s.program_id IS NULL
);
INSERT INTO public.universities (
  slug, name, short_name, city, region, type, logo, image, description,
  rating, review_count, ranking, established, website,
  tuition_min, tuition_max, has_grant, languages, verification_status
) VALUES (
  'toshkent-axborot-texnologiyalari-universiteti-nukus-filiali',
  'Toshkent Axborot Texnologiyalari Universiteti Nukus filiali', 'TATU Nukus', 'Nukus', 'Nukus', 'davlat',
  'https://images.pexels.com/photos/4386466/pexels-photo-4386466.jpeg?auto=compress&cs=tinysrgb&w=100', 'https://images.pexels.com/photos/3568521/pexels-photo-3568521.jpeg?auto=compress&cs=tinysrgb&w=600', 'O''zbekistondagi IT ta''lim etakchisi TATU ning Nukusdagi filiali. Mintaqada IT mutaxassislar tayyorlaydi.',
  4.4, 163, 18, 2018, 'https://tatu.uz',
  7000000, 12000000, true,
  ARRAY['O''zbek', 'Qoraqalpoq', 'Rus']::text[], 'unverified'
)
ON CONFLICT (slug) DO NOTHING;
WITH target AS (SELECT id FROM public.universities WHERE slug = 'toshkent-axborot-texnologiyalari-universiteti-nukus-filiali')
INSERT INTO public.university_programs (university_id, name, degree_level, verification_status)
SELECT t.id, v.name, 'bakalavr', 'unverified' FROM target t, (VALUES
  ('Dasturlash'),
  ('Kompyuter muhandisligi'),
  ('Axborot xavfsizligi'),
  ('Telekommunikatsiya')
) AS v(name)
ON CONFLICT (university_id, name, degree_level) DO NOTHING;
WITH target AS (SELECT id FROM public.universities WHERE slug = 'toshkent-axborot-texnologiyalari-universiteti-nukus-filiali')
INSERT INTO public.university_subjects (university_id, subject, is_primary)
SELECT t.id, v.subject, (v.ord = 0) FROM target t, (VALUES
  ('Matematika', 0),
  ('Ingliz tili', 1)
) AS v(subject, ord)
WHERE NOT EXISTS (
  SELECT 1 FROM public.university_subjects s
   WHERE s.university_id = t.id AND s.subject = v.subject AND s.program_id IS NULL
);

-- Kasb–universitet bog‘lamalari (nom/qisqartma bo‘yicha moslashtirilgan)
INSERT INTO public.career_universities (career_id, university_id)
SELECT c.id, u.id FROM public.careers c, public.universities u
 WHERE c.slug = 'shifokor' AND u.slug = 'toshkent-tibbiyot-akademiyasi'
ON CONFLICT DO NOTHING;
INSERT INTO public.career_universities (career_id, university_id)
SELECT c.id, u.id FROM public.careers c, public.universities u
 WHERE c.slug = 'muhandis' AND u.slug = 'toshkent-axborot-texnologiyalari-universiteti'
ON CONFLICT DO NOTHING;
INSERT INTO public.career_universities (career_id, university_id)
SELECT c.id, u.id FROM public.careers c, public.universities u
 WHERE c.slug = 'muhandis' AND u.slug = 'turin-politexnika-universiteti-toshkentda'
ON CONFLICT DO NOTHING;
INSERT INTO public.career_universities (career_id, university_id)
SELECT c.id, u.id FROM public.careers c, public.universities u
 WHERE c.slug = 'dasturchi' AND u.slug = 'toshkent-axborot-texnologiyalari-universiteti'
ON CONFLICT DO NOTHING;
INSERT INTO public.career_universities (career_id, university_id)
SELECT c.id, u.id FROM public.careers c, public.universities u
 WHERE c.slug = 'dasturchi' AND u.slug = 'westminster-international-university-in-tashkent'
ON CONFLICT DO NOTHING;
INSERT INTO public.career_universities (career_id, university_id)
SELECT c.id, u.id FROM public.careers c, public.universities u
 WHERE c.slug = 'dasturchi' AND u.slug = 'inha-university-in-tashkent'
ON CONFLICT DO NOTHING;
INSERT INTO public.career_universities (career_id, university_id)
SELECT c.id, u.id FROM public.careers c, public.universities u
 WHERE c.slug = 'dasturchi' AND u.slug = 'turin-politexnika-universiteti-toshkentda'
ON CONFLICT DO NOTHING;
INSERT INTO public.career_universities (career_id, university_id)
SELECT c.id, u.id FROM public.careers c, public.universities u
 WHERE c.slug = 'o-qituvchi' AND u.slug = 'o-zbekiston-milliy-universiteti'
ON CONFLICT DO NOTHING;
INSERT INTO public.career_universities (career_id, university_id)
SELECT c.id, u.id FROM public.careers c, public.universities u
 WHERE c.slug = 'o-qituvchi' AND u.slug = 'samarqand-davlat-universiteti'
ON CONFLICT DO NOTHING;
INSERT INTO public.career_universities (career_id, university_id)
SELECT c.id, u.id FROM public.careers c, public.universities u
 WHERE c.slug = 'o-qituvchi' AND u.slug = 'buxoro-davlat-universiteti'
ON CONFLICT DO NOTHING;
INSERT INTO public.career_universities (career_id, university_id)
SELECT c.id, u.id FROM public.careers c, public.universities u
 WHERE c.slug = 'yurist' AND u.slug = 'toshkent-davlat-yuridik-universiteti'
ON CONFLICT DO NOTHING;
INSERT INTO public.career_universities (career_id, university_id)
SELECT c.id, u.id FROM public.careers c, public.universities u
 WHERE c.slug = 'yurist' AND u.slug = 'o-zbekiston-milliy-universiteti'
ON CONFLICT DO NOTHING;
INSERT INTO public.career_universities (career_id, university_id)
SELECT c.id, u.id FROM public.careers c, public.universities u
 WHERE c.slug = 'yurist' AND u.slug = 'toshkent-davlat-iqtisodiyot-universiteti'
ON CONFLICT DO NOTHING;
INSERT INTO public.career_universities (career_id, university_id)
SELECT c.id, u.id FROM public.careers c, public.universities u
 WHERE c.slug = 'yurist' AND u.slug = 'westminster-international-university-in-tashkent'
ON CONFLICT DO NOTHING;
INSERT INTO public.career_universities (career_id, university_id)
SELECT c.id, u.id FROM public.careers c, public.universities u
 WHERE c.slug = 'arxitektor' AND u.slug = 'turin-politexnika-universiteti-toshkentda'
ON CONFLICT DO NOTHING;
INSERT INTO public.career_universities (career_id, university_id)
SELECT c.id, u.id FROM public.careers c, public.universities u
 WHERE c.slug = 'arxitektor' AND u.slug = 'toshkent-axborot-texnologiyalari-universiteti'
ON CONFLICT DO NOTHING;
INSERT INTO public.career_universities (career_id, university_id)
SELECT c.id, u.id FROM public.careers c, public.universities u
 WHERE c.slug = 'iqtisodchi' AND u.slug = 'toshkent-davlat-iqtisodiyot-universiteti'
ON CONFLICT DO NOTHING;
INSERT INTO public.career_universities (career_id, university_id)
SELECT c.id, u.id FROM public.careers c, public.universities u
 WHERE c.slug = 'iqtisodchi' AND u.slug = 'toshkent-davlat-iqtisodiyot-universiteti'
ON CONFLICT DO NOTHING;
INSERT INTO public.career_universities (career_id, university_id)
SELECT c.id, u.id FROM public.careers c, public.universities u
 WHERE c.slug = 'iqtisodchi' AND u.slug = 'westminster-international-university-in-tashkent'
ON CONFLICT DO NOTHING;
INSERT INTO public.career_universities (career_id, university_id)
SELECT c.id, u.id FROM public.careers c, public.universities u
 WHERE c.slug = 'iqtisodchi' AND u.slug = 'o-zbekiston-milliy-universiteti'
ON CONFLICT DO NOTHING;
INSERT INTO public.career_universities (career_id, university_id)
SELECT c.id, u.id FROM public.careers c, public.universities u
 WHERE c.slug = 'dizayner' AND u.slug = 'toshkent-axborot-texnologiyalari-universiteti'
ON CONFLICT DO NOTHING;
INSERT INTO public.career_universities (career_id, university_id)
SELECT c.id, u.id FROM public.careers c, public.universities u
 WHERE c.slug = 'psixolog' AND u.slug = 'o-zbekiston-milliy-universiteti'
ON CONFLICT DO NOTHING;
INSERT INTO public.career_universities (career_id, university_id)
SELECT c.id, u.id FROM public.careers c, public.universities u
 WHERE c.slug = 'psixolog' AND u.slug = 'westminster-international-university-in-tashkent'
ON CONFLICT DO NOTHING;
INSERT INTO public.career_universities (career_id, university_id)
SELECT c.id, u.id FROM public.careers c, public.universities u
 WHERE c.slug = 'tadbirkor' AND u.slug = 'westminster-international-university-in-tashkent'
ON CONFLICT DO NOTHING;
INSERT INTO public.career_universities (career_id, university_id)
SELECT c.id, u.id FROM public.careers c, public.universities u
 WHERE c.slug = 'tadbirkor' AND u.slug = 'toshkent-davlat-iqtisodiyot-universiteti'
ON CONFLICT DO NOTHING;
INSERT INTO public.career_universities (career_id, university_id)
SELECT c.id, u.id FROM public.careers c, public.universities u
 WHERE c.slug = 'tadbirkor' AND u.slug = 'toshkent-davlat-iqtisodiyot-universiteti'
ON CONFLICT DO NOTHING;
INSERT INTO public.career_universities (career_id, university_id)
SELECT c.id, u.id FROM public.careers c, public.universities u
 WHERE c.slug = 'maktabgacha-tarbiyachi' AND u.slug = 'nukus-davlat-pedagogika-instituti'
ON CONFLICT DO NOTHING;
INSERT INTO public.career_universities (career_id, university_id)
SELECT c.id, u.id FROM public.careers c, public.universities u
 WHERE c.slug = 'logoped' AND u.slug = 'nukus-davlat-pedagogika-instituti'
ON CONFLICT DO NOTHING;
INSERT INTO public.career_universities (career_id, university_id)
SELECT c.id, u.id FROM public.careers c, public.universities u
 WHERE c.slug = 'jurnalist' AND u.slug = 'o-zbekiston-milliy-universiteti'
ON CONFLICT DO NOTHING;
INSERT INTO public.career_universities (career_id, university_id)
SELECT c.id, u.id FROM public.careers c, public.universities u
 WHERE c.slug = 'veterinar' AND u.slug = 'qoraqalpog-iston-qishloq-xo-jaligi-va-agrotexnologiyalar-instituti'
ON CONFLICT DO NOTHING;
INSERT INTO public.career_universities (career_id, university_id)
SELECT c.id, u.id FROM public.careers c, public.universities u
 WHERE c.slug = 'meliorator' AND u.slug = 'qoraqalpog-iston-qishloq-xo-jaligi-va-agrotexnologiyalar-instituti'
ON CONFLICT DO NOTHING;
INSERT INTO public.career_universities (career_id, university_id)
SELECT c.id, u.id FROM public.careers c, public.universities u
 WHERE c.slug = 'ekolog' AND u.slug = 'qoraqalpog-iston-qishloq-xo-jaligi-va-agrotexnologiyalar-instituti'
ON CONFLICT DO NOTHING;
INSERT INTO public.career_universities (career_id, university_id)
SELECT c.id, u.id FROM public.careers c, public.universities u
 WHERE c.slug = 'kiberxavfsizlik' AND u.slug = 'o-zbekiston-milliy-universiteti'
ON CONFLICT DO NOTHING;

-- Test banki: 75 savol (engine 2026.2)
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'INT-01', 'interests', 'single_select',
  'Yangi narsalarni sinab ko‘rish, tadqiqot qilish va savollarga javob izlash meni jonlantiradi.', null, 0,
  1, null,
  '{}', true, true,
  '2026.2', null
)
ON CONFLICT (code) DO NOTHING;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'INT-01')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord
  FROM target t, (VALUES
  ('never', 'Umuman mos emas', null, '{"I":-4}', '{}', 0),
  ('rarely', 'Ko''pincha mos emas', null, '{"I":-2}', '{}', 1),
  ('partly', 'Qisman mos', null, '{}', '{}', 2),
  ('often', 'Ko''pincha mos', null, '{"I":2}', '{}', 3),
  ('always', 'To''liq mos', null, '{"I":4}', '{}', 4)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO NOTHING;
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'INT-02', 'interests', 'single_select',
  'Biror narsani qo‘lim bilan yasash, ta’mirlash yoki o‘rnatish menga yoqadi.', null, 1,
  1, null,
  '{}', true, true,
  '2026.2', null
)
ON CONFLICT (code) DO NOTHING;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'INT-02')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord
  FROM target t, (VALUES
  ('never', 'Umuman mos emas', null, '{"R":-4}', '{"muhandis":-2,"agronoom":-2}', 0),
  ('rarely', 'Ko''pincha mos emas', null, '{"R":-2}', '{"muhandis":-1,"agronoom":-1}', 1),
  ('partly', 'Qisman mos', null, '{}', '{}', 2),
  ('often', 'Ko''pincha mos', null, '{"R":2}', '{"muhandis":1,"agronoom":1}', 3),
  ('always', 'To''liq mos', null, '{"R":4}', '{"muhandis":2,"agronoom":2}', 4)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO NOTHING;
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'INT-03', 'interests', 'single_select',
  'Boshqalarga yordam berish, ularni tushunish va biror narsani o‘rgatish men uchun muhim.', null, 2,
  1, null,
  '{}', true, true,
  '2026.2', null
)
ON CONFLICT (code) DO NOTHING;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'INT-03')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord
  FROM target t, (VALUES
  ('never', 'Umuman mos emas', null, '{"S":-4}', '{"o-qituvchi":-2,"psixolog":-2,"shifokor":-2}', 0),
  ('rarely', 'Ko''pincha mos emas', null, '{"S":-2}', '{"o-qituvchi":-1,"psixolog":-1,"shifokor":-1}', 1),
  ('partly', 'Qisman mos', null, '{}', '{}', 2),
  ('often', 'Ko''pincha mos', null, '{"S":2}', '{"o-qituvchi":1,"psixolog":1,"shifokor":1}', 3),
  ('always', 'To''liq mos', null, '{"S":4}', '{"o-qituvchi":2,"psixolog":2,"shifokor":2}', 4)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO NOTHING;
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'INT-04', 'interests', 'single_select',
  'G‘oyani boshqalarga ishontirish, jamoani boshqarish yoki o‘z ishimni tashkil qilish menga yoqadi.', null, 3,
  1, null,
  '{}', true, true,
  '2026.2', null
)
ON CONFLICT (code) DO NOTHING;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'INT-04')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord
  FROM target t, (VALUES
  ('never', 'Umuman mos emas', null, '{"E":-4}', '{"tadbirkor":-2,"yurist":-2,"iqtisodchi":-2}', 0),
  ('rarely', 'Ko''pincha mos emas', null, '{"E":-2}', '{"tadbirkor":-1,"yurist":-1,"iqtisodchi":-1}', 1),
  ('partly', 'Qisman mos', null, '{}', '{}', 2),
  ('often', 'Ko''pincha mos', null, '{"E":2}', '{"tadbirkor":1,"yurist":1,"iqtisodchi":1}', 3),
  ('always', 'To''liq mos', null, '{"E":4}', '{"tadbirkor":2,"yurist":2,"iqtisodchi":2}', 4)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO NOTHING;
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'INT-05', 'interests', 'single_select',
  'Tartib, aniq qoidalar va batafsil hujjatlashtirish bilan ishlash meni charchatmaydi.', null, 4,
  1, null,
  '{}', true, true,
  '2026.2', null
)
ON CONFLICT (code) DO NOTHING;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'INT-05')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord
  FROM target t, (VALUES
  ('never', 'Umuman mos emas', null, '{"C":-4}', '{"iqtisodchi":-2,"yurist":-2}', 0),
  ('rarely', 'Ko''pincha mos emas', null, '{"C":-2}', '{"iqtisodchi":-1,"yurist":-1}', 1),
  ('partly', 'Qisman mos', null, '{}', '{}', 2),
  ('often', 'Ko''pincha mos', null, '{"C":2}', '{"iqtisodchi":1,"yurist":1}', 3),
  ('always', 'To''liq mos', null, '{"C":4}', '{"iqtisodchi":2,"yurist":2}', 4)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO NOTHING;
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'INT-06', 'interests', 'single_select',
  'Rasm, musiqa, dizayn yoki yozuv orqali o‘zimni ifodalash menga muhim.', null, 5,
  1, null,
  '{}', true, true,
  '2026.2', null
)
ON CONFLICT (code) DO NOTHING;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'INT-06')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord
  FROM target t, (VALUES
  ('never', 'Umuman mos emas', null, '{"A":-4}', '{"dizayner":-2,"arxitektor":-2}', 0),
  ('rarely', 'Ko''pincha mos emas', null, '{"A":-2}', '{"dizayner":-1,"arxitektor":-1}', 1),
  ('partly', 'Qisman mos', null, '{}', '{}', 2),
  ('often', 'Ko''pincha mos', null, '{"A":2}', '{"dizayner":1,"arxitektor":1}', 3),
  ('always', 'To''liq mos', null, '{"A":4}', '{"dizayner":2,"arxitektor":2}', 4)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO NOTHING;
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'INT-07', 'interests', 'multi_select',
  'Qaysi faoliyatlar sizni chindan ham qiziqtiradi?', 'Eng ko‘pi bilan 5 tani belgilang — keyinchalik ular ballga aylanadi.', 6,
  1, 5,
  '{}', true, true,
  '2026.2', null
)
ON CONFLICT (code) DO NOTHING;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'INT-07')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord
  FROM target t, (VALUES
  ('coding', 'Dastur yozish yoki texnologiya bilan ishlash', '💻', '{"I":3,"R":1}', '{"dasturchi":3}', 0),
  ('research', 'Tajriba, tahlil va ilmiy izlanish', '🔬', '{"I":3}', '{"shifokor":2,"muhandis":1}', 1),
  ('drawing', 'Chizish, model yasash, vizual loyihalar', '🎨', '{"A":3}', '{"dizayner":2,"arxitektor":2}', 2),
  ('helping', 'Yordam berish, ko‘ngillilik, g‘amxo‘rlik', '🤝', '{"S":3}', '{"psixolog":2,"o-qituvchi":2,"shifokor":1}', 3),
  ('organizing', 'Tadbir tashkil qilish, jamoani boshqarish', '📣', '{"E":3}', '{"tadbirkor":2,"yurist":1}', 4),
  ('records', 'Jadval, hisob va tartibli hujjat ishlari', '📊', '{"C":3}', '{"iqtisodchi":2}', 5),
  ('building', 'Asbob bilan ishlash, qurish, ta’mirlash', '🔧', '{"R":3}', '{"muhandis":2,"agronoom":1}', 6),
  ('nature', 'Tabiat, o‘simlik va hayvonlar bilan ishlash', '🌱', '{"R":2,"S":1}', '{"agronoom":3,"shifokor":1}', 7),
  ('performing', 'Sahna, musiqa, konsert, ommaviy chiqish', '🎭', '{"A":2,"E":1}', '{"dizayner":1}', 8),
  ('languages', 'Til o‘rganish va muloqot qilish', '🗣️', '{"S":2,"I":1}', '{"o-qituvchi":2,"yurist":1}', 9),
  ('sport', 'Sport va jismoniy faoliyat', '⚽', '{"R":2}', '{}', 10),
  ('money', 'Biznes g‘oyasi bilan pul topish', '💰', '{"E":2,"C":1}', '{"tadbirkor":3,"iqtisodchi":1}', 11)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO NOTHING;
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'INT-08', 'interests', 'multi_select',
  'Qaysi mavzularda kitob o‘qish yoki video ko‘rishni yoqtirasiz?', null, 7,
  1, 4,
  '{}', true, true,
  '2026.2', null
)
ON CONFLICT (code) DO NOTHING;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'INT-08')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord
  FROM target t, (VALUES
  ('medicine', 'Tibbiyot, inson tanasi, salomatlik', null, '{"I":2,"S":1}', '{"shifokor":3}', 0),
  ('physics', 'Fizika, kosmos, texnika prinsiplari', null, '{"I":3}', '{"muhandis":2,"dasturchi":1}', 1),
  ('it', 'IT, sun’iy intellekt, startaplar', null, '{"I":2,"R":1}', '{"dasturchi":3,"tadbirkor":1}', 2),
  ('psychology', 'Psixologiya, inson xatti-harakati', null, '{"S":2,"I":2}', '{"psixolog":3}', 3),
  ('art', 'San’at, dizayn, arxitektura', null, '{"A":3}', '{"dizayner":2,"arxitektor":2}', 4),
  ('business', 'Biznes, iqtisodiyot, bozor', null, '{"E":2,"C":1}', '{"tadbirkor":2,"iqtisodchi":2}', 5),
  ('law', 'Qonun, huquq, adolat masalalari', null, '{"E":2,"C":2}', '{"yurist":3}', 6),
  ('education', 'Ta’lim metodlari, o‘qitish', null, '{"S":3}', '{"o-qituvchi":3}', 7),
  ('agriculture', 'Qishloq xo‘jaligi, ekologiya, oziq-ovqat', null, '{"R":2,"I":1}', '{"agronoom":3}', 8),
  ('finance', 'Moliya, bank, investitsiya', null, '{"C":3}', '{"iqtisodchi":3}', 9)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO NOTHING;
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'INT-09', 'interests', 'single_select',
  'Bo‘sh kuningizda ko‘pincha nima qilasiz?', null, 8,
  1, null,
  '{}', true, true,
  '2026.2', null
)
ON CONFLICT (code) DO NOTHING;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'INT-09')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord
  FROM target t, (VALUES
  ('build', 'Biror narsani yasayman yoki ta’mirlayman', null, '{"R":2}', '{}', 0),
  ('explore', 'Savollarga javob izlayman, ma’lumot o‘qiyman', null, '{"I":2}', '{}', 1),
  ('create', 'Chizaman, montaj qilaman, ijod bilan shug‘ullanaman', null, '{"A":2}', '{}', 2),
  ('people', 'Do‘stlar bilan suhbat, yordam, ko‘ngillilik', null, '{"S":2}', '{"psixolog":1,"o-qituvchi":1}', 3),
  ('lead', 'Loyiha, jamoa yoki sotuv bilan band bo‘laman', null, '{"E":2}', '{"tadbirkor":1}', 4),
  ('order', 'Rejalashtiraman, tartibga solaman, hisob-kitob qilaman', null, '{"C":2}', '{"iqtisodchi":1}', 5)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO NOTHING;
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'INT-10', 'interests', 'multi_select',
  'Kelajakdagi ish kuningiz qanday ko‘rinishi sizni xursand qiladi?', null, 9,
  1, 3,
  '{}', true, true,
  '2026.2', null
)
ON CONFLICT (code) DO NOTHING;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'INT-10')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord
  FROM target t, (VALUES
  ('hands', 'Qo‘l ostida real narsa: mexanizm, qurilish, dala', null, '{"R":3}', '{"muhandis":2,"agronoom":2}', 0),
  ('lab', 'Laboratoriya, tahlil, kasbiy izlanish', null, '{"I":3}', '{"shifokor":2,"dasturchi":1}', 1),
  ('studio', 'Ijodiy studio, loyiha va estetika', null, '{"A":3}', '{"dizayner":2,"arxitektor":2}', 2),
  ('classroom', 'Sinfxona, auditoriya, odamlar bilan muloqot', null, '{"S":3}', '{"o-qituvchi":2,"psixolog":2}', 3),
  ('boardroom', 'Muzokara, kelishuv, mas’uliyat va qarorlar', null, '{"E":3}', '{"tadbirkor":2,"yurist":2}', 4),
  ('office', 'Tartibli ofis: hisobot, tizim, aniqlik', null, '{"C":3}', '{"iqtisodchi":2}', 5)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO NOTHING;
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'INT-11', 'interests', 'single_select',
  'Murakkad muammoni yechishni oxirigacha davom ettirish meni zeriktirmaydi.', null, 10,
  1, null,
  '{}', true, true,
  '2026.2', null
)
ON CONFLICT (code) DO NOTHING;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'INT-11')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord
  FROM target t, (VALUES
  ('never', 'Umuman mos emas', null, '{"I":-4,"C":-2}', '{"dasturchi":-2,"shifokor":-2}', 0),
  ('rarely', 'Ko''pincha mos emas', null, '{"I":-2,"C":-1}', '{"dasturchi":-1,"shifokor":-1}', 1),
  ('partly', 'Qisman mos', null, '{}', '{}', 2),
  ('often', 'Ko''pincha mos', null, '{"I":2,"C":1}', '{"dasturchi":1,"shifokor":1}', 3),
  ('always', 'To''liq mos', null, '{"I":4,"C":2}', '{"dasturchi":2,"shifokor":2}', 4)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO NOTHING;
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'INT-12', 'interests', 'single_select',
  'Natija o‘z qo‘lim bilan tekshirib bo‘ladigan darajada aniq bo‘lsa, menga ma’qul.', null, 11,
  1, null,
  '{}', true, true,
  '2026.2', null
)
ON CONFLICT (code) DO NOTHING;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'INT-12')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord
  FROM target t, (VALUES
  ('never', 'Umuman mos emas', null, '{"R":-4,"C":-2}', '{"muhandis":-2,"agronoom":-2}', 0),
  ('rarely', 'Ko''pincha mos emas', null, '{"R":-2,"C":-1}', '{"muhandis":-1,"agronoom":-1}', 1),
  ('partly', 'Qisman mos', null, '{}', '{}', 2),
  ('often', 'Ko''pincha mos', null, '{"R":2,"C":1}', '{"muhandis":1,"agronoom":1}', 3),
  ('always', 'To''liq mos', null, '{"R":4,"C":2}', '{"muhandis":2,"agronoom":2}', 4)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO NOTHING;
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'INT-13', 'interests', 'single_select',
  'Kompyuter bilan ishlashda sizni nimasi tortadi?', 'Bu savol faqat texnologiyaga qiziqishingiz bo‘lsa chiqadi — yo‘nalishni aniqroq o‘lchash uchun.', 12,
  1, null,
  '{}', false, true,
  '2026.2', '[{"when":"INT-07","options":["coding"]},{"when":"INT-08","options":["it"]}]'
)
ON CONFLICT (code) DO NOTHING;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'INT-13')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord
  FROM target t, (VALUES
  ('graphics', 'Grafika, rasm va vizual dizayn', null, '{"A":3,"I":1}', '{"dizayner":3}', 0),
  ('security', 'Tarmoq, server va axborot xavfsizligi', null, '{"I":2,"C":2}', '{"dasturchi":2,"muhandis":1}', 1),
  ('data', 'Ma’lumot yig‘ish va tahlil qilish', null, '{"C":2,"I":2}', '{"iqtisodchi":2,"dasturchi":1}', 2),
  ('hardware', 'Kompyuter yig‘ish, ta’mirlash, ustxona', null, '{"R":2,"I":1}', '{"muhandis":2}', 3),
  ('code', 'Dastur yozish, kod va algoritmlar', null, '{"I":3}', '{"dasturchi":3}', 4)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO NOTHING;
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'INT-14', 'interests', 'single_select',
  'Vizual ishda qaysi natija sizni ko‘proq quvontiradi?', null, 13,
  1, null,
  '{}', false, true,
  '2026.2', '[{"when":"INT-07","options":["drawing","performing"]},{"when":"INT-08","options":["art"]}]'
)
ON CONFLICT (code) DO NOTHING;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'INT-14')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord
  FROM target t, (VALUES
  ('ux', 'Ilova va sayt interfeysi (UX)', null, '{"A":2,"I":2}', '{"dizayner":2,"dasturchi":2}', 0),
  ('architecture', 'Bino va maket chizmalari', null, '{"A":2,"R":2}', '{"arxitektor":3}', 1),
  ('craft', 'Haykal, kulolchilik, amaliy san’at', null, '{"A":3,"R":1}', '{"dizayner":1,"arxitektor":1}', 2),
  ('illustration', 'Badiiy rasm, illyustratsiya', null, '{"A":3}', '{"dizayner":2}', 3),
  ('brand', 'Logo, brend va uslub qoidalari', null, '{"A":2,"C":1}', '{"dizayner":3}', 4)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO NOTHING;
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'INT-15', 'interests', 'single_select',
  'Yordam berishning qaysi ko‘rinishi sizga eng yaqin?', null, 14,
  1, null,
  '{}', false, true,
  '2026.2', '[{"when":"INT-07","options":["helping"]},{"when":"INT-08","options":["education","psychology"]}]'
)
ON CONFLICT (code) DO NOTHING;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'INT-15')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord
  FROM target t, (VALUES
  ('community', 'Ko‘ngillilar jamoasi bilan ijtimoiy ish', null, '{"S":2,"E":2}', '{"o-qituvchi":1,"tadbirkor":1}', 0),
  ('counsel', 'Birma-bir suhbat qilib muammoni tushunish', null, '{"S":3}', '{"psixolog":3}', 1),
  ('teach', 'Biror narsani o‘rgatib, natijani ko‘rish', null, '{"S":3,"E":1}', '{"o-qituvchi":3}', 2),
  ('care', 'Bemorning holatini kuzatish va davolash', null, '{"S":2,"I":2}', '{"shifokor":3}', 3)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO NOTHING;
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'INT-16', 'interests', 'single_select',
  'Qo‘l bilan ishlashda qaysi muhit sizniki?', null, 15,
  1, null,
  '{}', false, true,
  '2026.2', '[{"when":"INT-07","options":["building","nature"]}]'
)
ON CONFLICT (code) DO NOTHING;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'INT-16')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord
  FROM target t, (VALUES
  ('mechanics', 'Mexanizm, asbob-uskuna va ta’mir', null, '{"R":3}', '{"muhandis":3}', 0),
  ('field', 'O‘simlik, hayvon va dalada ish', null, '{"R":2,"I":1}', '{"agronoom":3}', 1),
  ('lab', 'Laboratoriya tajribasi va o‘lchov', null, '{"I":2,"R":2}', '{"shifokor":1,"agronoom":1}', 2),
  ('construction', 'Qurilish, konstruktsiya, chizma bo‘yicha ishlash', null, '{"R":3,"I":1}', '{"arxitektor":2,"muhandis":2}', 3)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO NOTHING;
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'INT-17', 'interests', 'multi_select',
  'Tibbiyotda sizni aynan nima jalb qiladi?', null, 16,
  1, 2,
  '{}', false, true,
  '2026.2', '[{"when":"INT-08","options":["medicine"]}]'
)
ON CONFLICT (code) DO NOTHING;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'INT-17')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord
  FROM target t, (VALUES
  ('drugs', 'Dori-darmon, kimyoviy tahlil', null, '{"I":2,"C":2}', '{"shifokor":1}', 0),
  ('prevent', 'Kasallikning oldini olish, gigiyena nazorati', null, '{"C":2,"I":1}', '{"shifokor":1}', 1),
  ('children', 'Bolalar va oilalar bilan ishlash', null, '{"S":3}', '{"shifokor":2}', 2),
  ('patient', 'Bemor bilan muloqot, tashhis qo‘yish', null, '{"S":3,"I":1}', '{"shifokor":2}', 3),
  ('surgery', 'Anatomija, jarrohlik aniqligi', null, '{"R":3,"I":2}', '{"shifokor":2}', 4)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO NOTHING;
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'INT-18', 'interests', 'single_select',
  'Psixologiyani qaysi tomoni qiziqtiradi?', null, 17,
  1, null,
  '{}', false, true,
  '2026.2', '[{"when":"INT-08","options":["psychology"]}]'
)
ON CONFLICT (code) DO NOTHING;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'INT-18')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord
  FROM target t, (VALUES
  ('hr', 'Xodimlar tanlash va o‘quv markazi', null, '{"E":2,"S":2}', '{"psixolog":1,"tadbirkor":2}', 0),
  ('counseling', 'Individual konsultatsiya', null, '{"S":3,"I":1}', '{"psixolog":3}', 1),
  ('groups', 'Guruh, jamoa va konfliktlar bilan ishlash', null, '{"S":2,"E":1}', '{"psixolog":2,"tadbirkor":1}', 2),
  ('research', 'Izlanish, diagnostika, metod yaratish', null, '{"I":3,"S":1}', '{"psixolog":2,"o-qituvchi":1}', 3)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO NOTHING;
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'INT-19', 'interests', 'single_select',
  'Huquq sohasida qaysi rol sizga mos?', null, 18,
  1, null,
  '{}', false, true,
  '2026.2', '[{"when":"INT-08","options":["law"]}]'
)
ON CONFLICT (code) DO NOTHING;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'INT-19')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord
  FROM target t, (VALUES
  ('documents', 'Shartnoma, hujjat va ichki nazorat', null, '{"C":3}', '{"yurist":3,"iqtisodchi":1}', 0),
  ('investigation', 'Tergov, ekspertiza, dalil tahlili', null, '{"I":3,"C":1}', '{"yurist":2}', 1),
  ('rights', 'Huquqiy madaniyat, murojaatlar bilan ish', null, '{"S":2,"E":1}', '{"yurist":1,"o-qituvchi":1}', 2),
  ('court', 'Sudda himoya qilish, da’vo va muzokara', null, '{"E":3}', '{"yurist":3}', 3)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO NOTHING;
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'INT-20', 'interests', 'single_select',
  'Biznes yoki moliyada qaysi ish sizni tortadi?', null, 19,
  1, null,
  '{}', false, true,
  '2026.2', '[{"when":"INT-08","options":["business","finance"]},{"when":"INT-07","options":["money","organizing"]}]'
)
ON CONFLICT (code) DO NOTHING;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'INT-20')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord
  FROM target t, (VALUES
  ('startup', 'Yangi mahsulot yoki startap yaratish', null, '{"E":2,"A":1}', '{"tadbirkor":2,"dizayner":1}', 0),
  ('operations', 'Yetkazib berish, ombor, logistika', null, '{"C":2,"E":1}', '{"iqtisodchi":1,"tadbirkor":1}', 1),
  ('sales', 'Sotuv, muzokara, mijoz topish', null, '{"E":3}', '{"tadbirkor":3}', 2),
  ('finance', 'Moliyaviy hisobot, byudjet, soliq', null, '{"C":3,"I":1}', '{"iqtisodchi":3}', 3)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO NOTHING;
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'INT-21', 'interests', 'single_select',
  'O‘qitishda o‘zingizni qaysi bosqichda yaxshiroq his qilasiz?', null, 20,
  1, null,
  '{}', false, true,
  '2026.2', '[{"when":"INT-08","options":["education"]}]'
)
ON CONFLICT (code) DO NOTHING;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'INT-21')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord
  FROM target t, (VALUES
  ('curriculum', 'Metodika, o‘quv dasturi tuzish', null, '{"S":2,"I":2}', '{"o-qituvchi":2}', 0),
  ('little', 'Kichik yoshdagi bolalar bilan ishlash', null, '{"S":3}', '{"o-qituvchi":3}', 1),
  ('school', 'Maktab yoki kollej darsi', null, '{"S":3,"I":1}', '{"o-qituvchi":3}', 2),
  ('content', 'Dars materiali, video va kurs yaratish', null, '{"S":2,"A":2}', '{"o-qituvchi":2,"dizayner":1}', 3)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO NOTHING;
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'INT-22', 'interests', 'single_select',
  'Tadbir yoki jamoa ishida odatda qaysi yuk sizga tushadi?', null, 21,
  1, null,
  '{}', false, true,
  '2026.2', '[{"when":"INT-07","options":["organizing"]}]'
)
ON CONFLICT (code) DO NOTHING;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'INT-22')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord
  FROM target t, (VALUES
  ('mediator', 'Ziddiyatlarni yumshatib, hamkorlikni saqlash', null, '{"S":3}', '{"psixolog":2,"o-qituvchi":1}', 0),
  ('admin', 'Byudjet, jadval va hujjatlarni yuritish', null, '{"C":3}', '{"iqtisodchi":2,"yurist":1}', 1),
  ('creative', 'Sahna, dizayn va dastur g‘oyasi', null, '{"A":3}', '{"dizayner":2}', 2),
  ('lead', 'Qaror qabul qilib, jamoani yurib borish', null, '{"E":3}', '{"tadbirkor":3}', 3)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO NOTHING;
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'SUB-01', 'school_subjects', 'multi_select',
  'Qaysi fanlarni o‘qish sizga eng ko‘p zavq beradi?', null, 22,
  1, 4,
  '{}', true, true,
  '2026.2', null
)
ON CONFLICT (code) DO NOTHING;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'SUB-01')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord
  FROM target t, (VALUES
  ('matematika', 'Matematika', '➗', '{"I":3,"C":1}', '{"dasturchi":2,"muhandis":2,"iqtisodchi":2,"arxitektor":1}', 0),
  ('fizika', 'Fizika', '⚛️', '{"I":3,"R":1}', '{"muhandis":3,"dasturchi":1}', 1),
  ('informatika', 'Informatika', '🖥️', '{"I":2,"R":1}', '{"dasturchi":3}', 2),
  ('biologiya', 'Biologiya', '🧬', '{"I":2,"S":1}', '{"shifokor":3,"agronoom":2,"psixolog":1}', 3),
  ('kimyo', 'Kimyo', '⚗️', '{"I":2,"C":1}', '{"shifokor":2,"agronoom":1}', 4),
  ('geografiya', 'Geografiya', '🗺️', '{"R":1,"I":1}', '{"agronoom":2,"arxitektor":1}', 5),
  ('tarix', 'Tarix', '📜', '{"I":1,"E":1}', '{"yurist":2,"o-qituvchi":1}', 6),
  ('huquq', 'Huquqshunoslik asoslari', '⚖️', '{"E":2,"C":2}', '{"yurist":3}', 7),
  ('iqtisod', 'Iqtisodiyot', '📈', '{"C":2,"E":1}', '{"iqtisodchi":3,"tadbirkor":1}', 8),
  ('adabiyot', 'Ona tili va adabiyot', '📖', '{"A":2,"S":1}', '{"o-qituvchi":1,"psixolog":1,"yurist":1}', 9),
  ('ingliz', 'Ingliz tili', '🇬🇧', '{"S":1,"A":1}', '{"dasturchi":1,"o-qituvchi":2}', 10),
  ('sanat', 'San’at va chizmachilik', '🎨', '{"A":3}', '{"dizayner":3,"arxitektor":2}', 11),
  ('musiqa', 'Musiqa', '🎵', '{"A":3}', '{"dizayner":1}', 12),
  ('jb', 'Jismoniy tarbiya', '🏃', '{"R":2}', '{}', 13)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO NOTHING;
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'SUB-02', 'school_subjects', 'single_select',
  'Qaysi fanda o‘zingizni eng kuchli his qilasiz?', null, 23,
  1, null,
  '{}', true, true,
  '2026.2', null
)
ON CONFLICT (code) DO NOTHING;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'SUB-02')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord
  FROM target t, (VALUES
  ('matematika', 'Matematika', null, '{"I":2,"C":1}', '{"dasturchi":2,"muhandis":2,"iqtisodchi":1}', 0),
  ('fizika', 'Fizika', null, '{"I":3}', '{"muhandis":3}', 1),
  ('biologiya', 'Biologiya', null, '{"I":2,"S":1}', '{"shifokor":3,"agronoom":2}', 2),
  ('informatika', 'Informatika', null, '{"I":2,"R":1}', '{"dasturchi":3}', 3),
  ('til', 'Ona tili / adabiyot / tillar', null, '{"A":2,"S":1}', '{"o-qituvchi":2,"yurist":1}', 4),
  ('ijtimoiy', 'Tarix, huquq, iqtisodiyot', null, '{"E":2,"C":1}', '{"yurist":2,"iqtisodchi":2}', 5),
  ('sanat', 'San’at, musiqa, dizayn', null, '{"A":3}', '{"dizayner":2,"arxitektor":2}', 6)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO NOTHING;
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'SUB-03', 'school_subjects', 'multi_select',
  'Qaysi fanlarni kuchaytirmoqchisiz?', null, 24,
  1, 3,
  '{}', false, true,
  '2026.2', null
)
ON CONFLICT (code) DO NOTHING;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'SUB-03')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord
  FROM target t, (VALUES
  ('matematika', 'Matematika', null, '{"I":1,"C":1}', '{"dasturchi":1,"muhandis":1,"iqtisodchi":1}', 0),
  ('fizika', 'Fizika', null, '{"I":1,"R":1}', '{"muhandis":1}', 1),
  ('biologiya', 'Biologiya', null, '{"I":1}', '{"shifokor":1,"agronoom":1}', 2),
  ('kimyo', 'Kimyo', null, '{"I":1,"C":1}', '{"shifokor":1}', 3),
  ('informatika', 'Informatika', null, '{"I":1,"R":1}', '{"dasturchi":2}', 4),
  ('ingliz', 'Ingliz tili', null, '{"S":1,"I":1}', '{"o-qituvchi":1,"dasturchi":1}', 5),
  ('huquq', 'Huquq', null, '{"E":1,"C":1}', '{"yurist":2}', 6),
  ('chizma', 'Chizmachilik', null, '{"A":1,"R":1}', '{"arxitektor":2,"dizayner":1}', 7)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO NOTHING;
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'SUB-04', 'school_subjects', 'slider',
  'Hozirgi o‘rtacha bahoyingiz taxminan qancha?', 'Bu ball karyera matritsasiga kirmaydi — faqat tavsiya va reja sifatini yaxshilaydi.', 25,
  0, null,
  '{"min":2,"max":5,"step":0.5,"minLabel":"2 (zaif)","maxLabel":"5 (alo)"}', true, true,
  '2026.2', null
)
ON CONFLICT (code) DO NOTHING;
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'SUB-05', 'school_subjects', 'single_select',
  'Mavzuni qanday usulda o‘rganish sizga yaxshiroq mos?', null, 26,
  1, null,
  '{}', true, true,
  '2026.2', null
)
ON CONFLICT (code) DO NOTHING;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'SUB-05')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord
  FROM target t, (VALUES
  ('practice', 'Qo‘lab sinab, tajribada o‘rganish', null, '{"R":2}', '{"muhandis":1,"agronoom":1}', 0),
  ('theory', 'Nazariyani chuqur o‘qib, tahlil qilish', null, '{"I":2}', '{"shifokor":1,"dasturchi":1}', 1),
  ('visual', 'Vizual sxema, chizma va ijodiy usulda', null, '{"A":2}', '{"arxitektor":1,"dizayner":1}', 2),
  ('together', 'Guruhda muhokama qilib, bir-birimizdan', null, '{"S":2}', '{"o-qituvchi":1,"psixolog":1}', 3),
  ('structured', 'Qadam-baqadam yo‘riqnoma va mashq bilan', null, '{"C":2}', '{"iqtisodchi":1,"yurist":1}', 4)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO NOTHING;
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'SUB-06', 'school_subjects', 'multi_select',
  'Maktabdan tashqari hozircha nimaga vaqt sarflaysiz?', null, 27,
  1, 4,
  '{}', false, true,
  '2026.2', null
)
ON CONFLICT (code) DO NOTHING;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'SUB-06')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord
  FROM target t, (VALUES
  ('kurs_it', 'IT/dasturlash kurslari', null, '{"I":2,"R":1}', '{"dasturchi":3}', 0),
  ('olimpiada', 'Fan olimpiadalariga tayyorgarlik', null, '{"I":3}', '{"shifokor":1,"muhandis":1,"o-qituvchi":1}', 1),
  ('til', 'Til kurslari (IELTS va h.k.)', null, '{"S":1,"I":1}', '{"o-qituvchi":2}', 2),
  ('sport', 'Sport togaragi', null, '{"R":2}', '{}', 3),
  ('musiqai', 'Musiqa, rassomlik, sahna', null, '{"A":3}', '{"dizayner":1}', 4),
  ('volunteer', 'Ko‘ngillilik, ijtimoiy loyihalar', null, '{"S":3}', '{"psixolog":1,"o-qituvchi":1,"shifokor":1}', 5),
  ('ish', 'Ish, sotuv yoki kichik biznes', null, '{"E":2,"C":1}', '{"tadbirkor":3,"iqtisodchi":1}', 6),
  ('reading', 'Mustaqil o''qish, podcast, ma’ruza', null, '{"I":2}', '{}', 7)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO NOTHING;
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'SUB-07', 'school_subjects', 'single_select',
  'Informatika darsida sizga aynan nima qiziq?', null, 28,
  1, null,
  '{}', false, true,
  '2026.2', '[{"when":"SUB-01","options":["informatika"]},{"when":"SUB-02","options":["informatika"]}]'
)
ON CONFLICT (code) DO NOTHING;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'SUB-07')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord
  FROM target t, (VALUES
  ('network', 'Kompyuter yig‘ish, tarmoq ulash', null, '{"R":2,"I":1}', '{"muhandis":2}', 0),
  ('data', 'Ma’lumotlarni tartibga solish, jadval', null, '{"C":2,"I":1}', '{"iqtisodchi":2}', 1),
  ('programming', 'Dastur yozish va masala yechish', null, '{"I":3}', '{"dasturchi":3}', 2),
  ('visual', 'Sayt va rasm-tasarvuyi yaratish', null, '{"A":2,"I":1}', '{"dizayner":2}', 3)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO NOTHING;
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'SUB-08', 'school_subjects', 'single_select',
  'Biologiya sizga nimasi bilan qiziq?', null, 29,
  1, null,
  '{}', false, true,
  '2026.2', '[{"when":"SUB-01","options":["biologiya"]},{"when":"SUB-02","options":["biologiya"]}]'
)
ON CONFLICT (code) DO NOTHING;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'SUB-08')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord
  FROM target t, (VALUES
  ('teaching', 'O‘qitish va ma’ruza qilish', null, '{"S":2,"I":1}', '{"o-qituvchi":2}', 0),
  ('human', 'Inson tanasi va kasalliklar', null, '{"I":2,"S":2}', '{"shifokor":3}', 1),
  ('nature', 'O''simlik, hayvon va ekologiya', null, '{"R":2,"I":1}', '{"agronoom":3}', 2),
  ('micro', 'Hujayra, genetika, mikroskop', null, '{"I":3}', '{"shifokor":1,"agronoom":1}', 3)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO NOTHING;
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'SUB-09', 'school_subjects', 'single_select',
  'Matematika sizga qaysi maqsadda kerak bo‘ladi?', null, 30,
  1, null,
  '{}', false, true,
  '2026.2', '[{"when":"SUB-01","options":["matematika"]},{"when":"SUB-02","options":["matematika"]}]'
)
ON CONFLICT (code) DO NOTHING;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'SUB-09')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord
  FROM target t, (VALUES
  ('engineering', 'Konstruksiya, mexanika hisoblari', null, '{"R":2,"I":2}', '{"muhandis":3,"arxitektor":1}', 0),
  ('finance', 'Hisob-kitob, byudjet, statistika', null, '{"C":3}', '{"iqtisodchi":3}', 1),
  ('proportion', 'Proporsiya, o‘lcham va kompozitsiya', null, '{"A":2,"I":1}', '{"arxitektor":2,"dizayner":1}', 2),
  ('logic', 'Mantiq, algoritmlar va kod yozish', null, '{"I":3}', '{"dasturchi":3}', 3)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO NOTHING;
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'SUB-10', 'school_subjects', 'single_select',
  'Texnikani qaysi ko‘rinishi sizga yaqin?', null, 31,
  1, null,
  '{}', false, true,
  '2026.2', '[{"when":"SUB-01","options":["fizika"]},{"when":"SUB-02","options":["fizika"]}]'
)
ON CONFLICT (code) DO NOTHING;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'SUB-10')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord
  FROM target t, (VALUES
  ('energy', 'Energetika, quyosh va yel', null, '{"I":2,"A":1}', '{"muhandis":2}', 0),
  ('structures', 'Bino, inshoot va geometriya', null, '{"R":2,"A":2}', '{"arxitektor":3}', 1),
  ('electronics', 'Elektr, elektronika, sxemalar', null, '{"R":2,"I":2}', '{"muhandis":3}', 2),
  ('mechanics', 'Mexanizm, dvigatel, detallar', null, '{"R":3}', '{"muhandis":3}', 3)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO NOTHING;
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'SUB-11', 'school_subjects', 'single_select',
  'Til va matn bilan qanday ishni yoqtirasiz?', null, 32,
  1, null,
  '{}', false, true,
  '2026.2', '[{"when":"SUB-01","options":["adabiyot","ingliz","musiqa"]},{"when":"INT-07","options":["languages"]}]'
)
ON CONFLICT (code) DO NOTHING;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'SUB-11')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord
  FROM target t, (VALUES
  ('formal', 'Rasmiy xat, hujjat va qoidaga rioya', null, '{"C":2}', '{"yurist":2}', 0),
  ('translate', 'Tarjima qilish, ikki til o‘rtasida ishlash', null, '{"A":2,"I":1}', '{"o-qituvchi":1,"yurist":1}', 1),
  ('teach', 'Tilni o‘rgatish', null, '{"S":3}', '{"o-qituvchi":3}', 2),
  ('writing', 'Matn yozish, reporting, publikatsiya', null, '{"A":2,"E":1}', '{"o-qituvchi":1}', 3)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO NOTHING;
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'SKI-01', 'skills', 'multi_select',
  'Hozircha qaysi ko‘nikmalaringiz kuchli?', null, 33,
  1, 5,
  '{}', true, true,
  '2026.2', null
)
ON CONFLICT (code) DO NOTHING;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'SKI-01')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord
  FROM target t, (VALUES
  ('logic', 'Mantiqiy va matematik fikrlash', null, '{"I":2,"C":1}', '{"dasturchi":2,"muhandis":2,"iqtisodchi":1}', 0),
  ('writing', 'Yozma nutq, matn tuzish', null, '{"A":1,"I":1}', '{"yurist":2,"o-qituvchi":1}', 1),
  ('speaking', 'Ommaviy nutq, ishontirish', null, '{"E":2,"S":1}', '{"yurist":2,"tadbirkor":2,"o-qituvchi":1}', 2),
  ('team', 'Jamoada ishlash', null, '{"S":2}', '{"o-qituvchi":1,"psixolog":1}', 3),
  ('lead', 'Loyihani boshqarish', null, '{"E":3,"C":1}', '{"tadbirkor":2,"muhandis":1}', 4),
  ('visual', 'Vizal tasavvur, kompozitsiya', null, '{"A":3}', '{"dizayner":3,"arxitektor":3}', 5),
  ('tech', 'Texnik asbob va dasturlarni o‘zlashtirish', null, '{"R":2,"I":1}', '{"muhandis":2,"dasturchi":1}', 6),
  ('empathy', 'Odamlarni tushunish, sabr bilan tinglash', null, '{"S":3}', '{"psixolog":3,"shifokor":2}', 7),
  ('hands', 'Qo''l mehnati, aniqlik bilan ishlash', null, '{"R":3}', '{"muhandis":1,"agronoom":2}', 8),
  ('research', 'Ma’lumot izlash va tekshirish', null, '{"I":3}', '{"shifokor":2,"yurist":1}', 9),
  ('details', 'Tafsilotlarga e’tibor, tekshirib chiqish', null, '{"C":3}', '{"iqtisodchi":2,"yurist":1}', 10),
  ('numbers', 'Tez hisob-kitob, moliyaviy fikrlash', null, '{"C":2,"I":1}', '{"iqtisodchi":3}', 11)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO NOTHING;
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'SKI-02', 'skills', 'single_select',
  'Birgina narsani tanlash kerak bo‘lsa, kuchli tomoningiz qaysi?', null, 34,
  1, null,
  '{}', true, true,
  '2026.2', null
)
ON CONFLICT (code) DO NOTHING;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'SKI-02')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord
  FROM target t, (VALUES
  ('analyze', 'Tahlil qilish va tushunish', null, '{"I":3}', '{"shifokor":1,"dasturchi":1}', 0),
  ('craft', 'Qo‘lim bilan aniq narsa yaratish', null, '{"R":3}', '{"muhandis":2,"agronoom":1}', 1),
  ('design', 'G‘oyani chiroyli ko‘rinishga keltirish', null, '{"A":3}', '{"dizayner":2,"arxitektor":2}', 2),
  ('support', 'Odamlarga yordam berish', null, '{"S":3}', '{"psixolog":2,"o-qituvchi":2}', 3),
  ('decide', 'Qaror qabul qilish va boshqarish', null, '{"E":3}', '{"tadbirkor":2,"yurist":1}', 4),
  ('systematize', 'Tizim va tartib o‘rnatish', null, '{"C":3}', '{"iqtisodchi":2}', 5)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO NOTHING;
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'SKI-03', 'skills', 'single_select',
  'Atrofdagilar menga tez-tez maslahat so‘rab murojaat qiladi.', null, 35,
  1, null,
  '{}', true, true,
  '2026.2', null
)
ON CONFLICT (code) DO NOTHING;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'SKI-03')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord
  FROM target t, (VALUES
  ('never', 'Umuman mos emas', null, '{"S":-4,"E":-2}', '{"psixolog":-2,"o-qituvchi":-2}', 0),
  ('rarely', 'Ko''pincha mos emas', null, '{"S":-2,"E":-1}', '{"psixolog":-1,"o-qituvchi":-1}', 1),
  ('partly', 'Qisman mos', null, '{}', '{}', 2),
  ('often', 'Ko''pincha mos', null, '{"S":2,"E":1}', '{"psixolog":1,"o-qituvchi":1}', 3),
  ('always', 'To''liq mos', null, '{"S":4,"E":2}', '{"psixolog":2,"o-qituvchi":2}', 4)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO NOTHING;
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'SKI-04', 'skills', 'single_select',
  'Yangi dastur yoki asbobni qo‘llanmasiz o‘zim o‘rganib olaman.', null, 36,
  1, null,
  '{}', true, true,
  '2026.2', null
)
ON CONFLICT (code) DO NOTHING;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'SKI-04')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord
  FROM target t, (VALUES
  ('never', 'Umuman mos emas', null, '{"I":-4,"R":-2}', '{"dasturchi":-4,"muhandis":-2}', 0),
  ('rarely', 'Ko''pincha mos emas', null, '{"I":-2,"R":-1}', '{"dasturchi":-2,"muhandis":-1}', 1),
  ('partly', 'Qisman mos', null, '{}', '{}', 2),
  ('often', 'Ko''pincha mos', null, '{"I":2,"R":1}', '{"dasturchi":2,"muhandis":1}', 3),
  ('always', 'To''liq mos', null, '{"I":4,"R":2}', '{"dasturchi":4,"muhandis":2}', 4)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO NOTHING;
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'SKI-05', 'skills', 'single_select',
  'Atrofdagi tartibsizlik menga xalaqit beradi — tertibli ish joyi muhim.', null, 37,
  1, null,
  '{}', true, true,
  '2026.2', null
)
ON CONFLICT (code) DO NOTHING;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'SKI-05')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord
  FROM target t, (VALUES
  ('never', 'Umuman mos emas', null, '{"C":-4}', '{}', 0),
  ('rarely', 'Ko''pincha mos emas', null, '{"C":-2}', '{}', 1),
  ('partly', 'Qisman mos', null, '{}', '{}', 2),
  ('often', 'Ko''pincha mos', null, '{"C":2}', '{}', 3),
  ('always', 'To''liq mos', null, '{"C":4}', '{}', 4)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO NOTHING;
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'SKI-06', 'skills', 'single_select',
  'Qo‘limdan chiqqan real narsa (yasalgan, o‘stirilgan, tuzilgan) meni xursand qiladi.', null, 38,
  1, null,
  '{}', true, true,
  '2026.2', null
)
ON CONFLICT (code) DO NOTHING;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'SKI-06')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord
  FROM target t, (VALUES
  ('never', 'Umuman mos emas', null, '{"R":-4,"A":-2}', '{"agronoom":-2,"muhandis":-2}', 0),
  ('rarely', 'Ko''pincha mos emas', null, '{"R":-2,"A":-1}', '{"agronoom":-1,"muhandis":-1}', 1),
  ('partly', 'Qisman mos', null, '{}', '{}', 2),
  ('often', 'Ko''pincha mos', null, '{"R":2,"A":1}', '{"agronoom":1,"muhandis":1}', 3),
  ('always', 'To''liq mos', null, '{"R":4,"A":2}', '{"agronoom":2,"muhandis":2}', 4)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO NOTHING;
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'SKI-07', 'skills', 'multi_select',
  'Keyingi 3 yilda qaysi ko‘nikmani rivojlantirmoqchisiz?', null, 39,
  1, 3,
  '{}', true, true,
  '2026.2', null
)
ON CONFLICT (code) DO NOTHING;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'SKI-07')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord
  FROM target t, (VALUES
  ('code', 'Dasturlash va ma’lumotlar tahlili', null, '{"I":2}', '{"dasturchi":3}', 0),
  ('design', 'Dizayn, 3D modellashtirish', null, '{"A":2,"R":1}', '{"dizayner":2,"arxitektor":2}', 1),
  ('medicine', 'Klinik ko‘nikmalar, bemor bilan ishlash', null, '{"S":2,"I":1}', '{"shifokor":3}', 2),
  ('teaching', 'O‘qitish metodikasi', null, '{"S":2,"E":1}', '{"o-qituvchi":3}', 3),
  ('law', 'Hujjat, kelishuv, huquqiy tahlil', null, '{"C":2,"E":1}', '{"yurist":3}', 4),
  ('business', 'Sotuv, moliya, liderlik', null, '{"E":3}', '{"tadbirkor":3,"iqtisodchi":1}', 5),
  ('engineering', 'Loyihalash, konstruktorlik', null, '{"I":1,"R":2}', '{"muhandis":3}', 6),
  ('agriculture', 'Agrotexnologiya, urug''chilik, fermerlik', null, '{"R":2,"I":1}', '{"agronoom":3}', 7),
  ('psychology', 'Konsultatsiya, psixologik amaliyot', null, '{"S":3}', '{"psixolog":3}', 8)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO NOTHING;
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'SKI-08', 'skills', 'slider',
  'Ingliz tili darajangizni baholang.', null, 40,
  0, null,
  '{"min":0,"max":5,"step":1,"minLabel":"Umuman bilmayman","maxLabel":"Erkin muloqot","effect":{"domains":{"I":1,"S":1},"careers":{"dasturchi":1,"o-qituvchi":1}}}', false, true,
  '2026.2', null
)
ON CONFLICT (code) DO NOTHING;
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'SKI-09', 'skills', 'multi_select',
  'Vizual dasturlardan birortasida ishlaganmisiz?', 'Tajriba ballni oshirmaydi — qaysi yo‘nalishda davom etishni aniqlash uchun so‘ralmoqda.', 41,
  1, 3,
  '{}', false, true,
  '2026.2', '[{"when":"SKI-01","options":["visual"]},{"when":"INT-07","options":["drawing"]}]'
)
ON CONFLICT (code) DO NOTHING;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'SKI-09')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord
  FROM target t, (VALUES
  ('adobe', 'Photoshop, Illustrator, Premiere', null, '{"A":3}', '{"dizayner":3}', 0),
  ('cad', 'AutoCAD, SketchUp, 3D modellashtirish', null, '{"A":2,"R":2}', '{"arxitektor":3,"muhandis":1}', 1),
  ('paper', 'Qog‘ozda, qo‘lda chizaman', null, '{"A":3}', '{"dizayner":1,"arxitektor":1}', 2),
  ('none', 'Hali hech birini sinab ko‘rmadim', null, '{"A":1}', '{}', 3),
  ('figma', 'Figma yoki interfeys muharriri', null, '{"A":2,"I":1}', '{"dizayner":2,"dasturchi":1}', 4)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO NOTHING;
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'SKI-10', 'skills', 'single_select',
  'Dasturlash bo‘yicha hozirgi holatingiz qanday?', null, 42,
  1, null,
  '{}', false, true,
  '2026.2', '[{"when":"SKI-01","options":["logic"]},{"when":"SKI-07","options":["code"]}]'
)
ON CONFLICT (code) DO NOTHING;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'SKI-10')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord
  FROM target t, (VALUES
  ('starting', 'O‘rganishni boshladim, hali boshidaman', null, '{"I":1,"R":1}', '{"dasturchi":1}', 0),
  ('visual', 'Kod emas, vizual tomoni qiziqtiradi', null, '{"A":2}', '{"dizayner":2}', 1),
  ('advanced', 'Bir tilda yozib, loyiha qila olaman', null, '{"I":3}', '{"dasturchi":3}', 2),
  ('basic', 'Boshlang‘ich darajada mashq qildim', null, '{"I":2}', '{"dasturchi":2}', 3)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO NOTHING;
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'SKI-11', 'skills', 'single_select',
  'Odamlar bilan qanday vaziyatda o‘zingizni erkin his qilasiz?', null, 43,
  1, null,
  '{}', false, true,
  '2026.2', '[{"when":"SKI-01","options":["empathy"]},{"when":"INT-07","options":["helping"]}]'
)
ON CONFLICT (code) DO NOTHING;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'SKI-11')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord
  FROM target t, (VALUES
  ('mobilize', 'Guruhni bir maqsadga yo‘naltirish', null, '{"E":3}', '{"tadbirkor":2}', 0),
  ('difficult', 'Og‘riqli yoki qiyin suhbatni tinch olib borish', null, '{"S":3}', '{"psixolog":3,"shifokor":1}', 1),
  ('explain', 'Yangi adamga biror narsani tushuntirish', null, '{"S":3,"A":1}', '{"o-qituvchi":3}', 2),
  ('conflict', 'Nizoni hal qilib, haqiqatni isbotlash', null, '{"E":2,"C":2}', '{"yurist":2}', 3)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO NOTHING;
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'SKI-12', 'skills', 'single_select',
  'Qaysi asbob bilan ishlash sizga zavq beradi?', null, 44,
  1, null,
  '{}', false, true,
  '2026.2', '[{"when":"SKI-01","options":["hands","tech"]}]'
)
ON CONFLICT (code) DO NOTHING;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'SKI-12')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord
  FROM target t, (VALUES
  ('drafting', 'Chizg‘ich, kulonchik, planher', null, '{"A":2,"R":1}', '{"arxitektor":3,"dizayner":1}', 0),
  ('lab', 'Mikroskop, o‘lchov asbobi, laboratoriya', null, '{"I":3}', '{"shifokor":2,"agronoom":1}', 1),
  ('spreadsheet', 'Jadval, kalkulyator, hisobot', null, '{"C":3}', '{"iqtisodchi":3}', 2),
  ('tools', 'Otvertka, payvand, qurilish asbobi', null, '{"R":3}', '{"muhandis":3,"agronoom":1}', 3)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO NOTHING;
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'WOR-01', 'work_style', 'single_select',
  'Qaysi ish muhiti sizga eng qulay?', null, 45,
  1, null,
  '{}', true, true,
  '2026.2', null
)
ON CONFLICT (code) DO NOTHING;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'WOR-01')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord
  FROM target t, (VALUES
  ('field', 'Dala, ustaxona yoki ochiq joy', null, '{"R":3}', '{"agronoom":2,"muhandis":1}', 0),
  ('lab', 'Laboratoriya yoki ilmiy markaz', null, '{"I":3}', '{"shifokor":2,"dasturchi":1}', 1),
  ('studio', 'Ijodiy studio yoki erkin masofaviy ish', null, '{"A":3}', '{"dizayner":2,"arxitektor":2}', 2),
  ('people', 'Sinfxona, klinik yoki jamoa orasida', null, '{"S":3}', '{"o-qituvchi":2,"psixolog":2,"shifokor":1}', 3),
  ('mobile', 'Ziyorat, muzokara, har xil joyda uchrashuv', null, '{"E":3}', '{"yurist":1,"tadbirkor":2}', 4),
  ('office', 'Barqaror ofis, aniq tizim ichida', null, '{"C":3}', '{"iqtisodchi":2}', 5)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO NOTHING;
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'WOR-02', 'work_style', 'single_select',
  'Vazifa qanday qo‘yilishini xohlaysiz?', null, 46,
  1, null,
  '{}', true, true,
  '2026.2', null
)
ON CONFLICT (code) DO NOTHING;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'WOR-02')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord
  FROM target t, (VALUES
  ('clear', 'Aniq yo‘riqnoma va belgilangan qadamlar bilan', null, '{"C":3,"R":1}', '{"iqtisodchi":1,"yurist":1}', 0),
  ('goal', 'Maqsad aytilsin, yo‘lini o‘zim topsin', null, '{"I":2,"A":1}', '{"dasturchi":2,"muhandis":1}', 1),
  ('free', 'To‘liq erkinlik — mavzuni o‘zim tanlayman', null, '{"A":3,"E":1}', '{"dizayner":2,"tadbirkor":1}', 2),
  ('team', 'Jamoa bilan kelishib, birga rejalashtiramiz', null, '{"S":3}', '{"o-qituvchi":1,"psixolog":1}', 3)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO NOTHING;
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'WOR-03', 'work_style', 'single_select',
  'Ish sur’ati bo‘yicha qaysi biri sizga mos?', null, 47,
  1, null,
  '{}', true, true,
  '2026.2', null
)
ON CONFLICT (code) DO NOTHING;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'WOR-03')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord
  FROM target t, (VALUES
  ('steady', 'Barqaror, bir maromda, reja bo‘yicha', null, '{"C":2,"R":1}', '{"iqtisodchi":1,"agronoom":1}', 0),
  ('deep', 'O‘z tempimda, chuqurlashib', null, '{"I":2}', '{"dasturchi":1,"shifokor":1}', 1),
  ('fast', 'Tez, o‘zgaruvchan, bir necha ish parallel', null, '{"E":2,"A":1}', '{"tadbirkor":2}', 2),
  ('social', 'Odamlar bilan, muloqot ritmida', null, '{"S":2}', '{"o-qituvchi":1,"psixolog":1}', 3)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO NOTHING;
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'WOR-04', 'work_style', 'single_select',
  'Kun davomida odamlar bilan aloqa qanday bo‘lishini xohlaysiz?', null, 48,
  1, null,
  '{}', true, true,
  '2026.2', null
)
ON CONFLICT (code) DO NOTHING;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'WOR-04')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord
  FROM target t, (VALUES
  ('alone', 'Kam — asosan o‘zim ishlayman', null, '{"I":2,"R":1}', '{}', 0),
  ('constant', 'Doimiy — odamlar bilan ishlash asosiy qism', null, '{"S":2}', '{"psixolog":2,"o-qituvchi":2}', 1),
  ('many', 'Ko‘p — uchrashuv, muzokara, auditoriya', null, '{"E":2}', '{"yurist":2,"tadbirkor":2}', 2),
  ('balanced', 'O‘rtacha, asosan jamoa ichida', null, '{"C":2,"A":1}', '{"iqtisodchi":1}', 3)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO NOTHING;
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'WOR-05', 'work_style', 'single_select',
  'Qanday mas’uliyat sizni bosim ostida qoldirmaydi?', null, 49,
  1, null,
  '{}', true, true,
  '2026.2', null
)
ON CONFLICT (code) DO NOTHING;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'WOR-05')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord
  FROM target t, (VALUES
  ('self', 'Faqat o‘z natijam uchun javob beraman', null, '{"I":2,"C":1}', '{}', 0),
  ('team', 'Jamoaning umumiy natijasi', null, '{"S":2,"R":1}', '{"o-qituvchi":1,"agronoom":1}', 1),
  ('others', 'Boshqalar natijasi va qarorlari uchun ham', null, '{"E":3}', '{"tadbirkor":2,"yurist":1}', 2),
  ('serious', 'Bemor/o‘quvchi taqdiri kabi jiddiy javobgarlik', null, '{"S":2,"I":1}', '{"shifokor":2,"psixolog":1}', 3)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO NOTHING;
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'WOR-06', 'work_style', 'single_select',
  'Menga vazifani oxiriga yetkazish uchun aniq muddat kerak.', null, 50,
  1, null,
  '{}', true, true,
  '2026.2', null
)
ON CONFLICT (code) DO NOTHING;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'WOR-06')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord
  FROM target t, (VALUES
  ('never', 'Umuman mos emas', null, '{"C":-4,"E":-2}', '{}', 0),
  ('rarely', 'Ko''pincha mos emas', null, '{"C":-2,"E":-1}', '{}', 1),
  ('partly', 'Qisman mos', null, '{}', '{}', 2),
  ('often', 'Ko''pincha mos', null, '{"C":2,"E":1}', '{}', 3),
  ('always', 'To''liq mos', null, '{"C":4,"E":2}', '{}', 4)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO NOTHING;
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'WOR-07', 'work_style', 'single_select',
  'Noaniq vaziyatda tez qaror qabul qilish menga oson.', null, 51,
  1, null,
  '{}', true, true,
  '2026.2', null
)
ON CONFLICT (code) DO NOTHING;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'WOR-07')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord
  FROM target t, (VALUES
  ('never', 'Umuman mos emas', null, '{"E":-4,"R":-2}', '{"tadbirkor":-2,"yurist":-2}', 0),
  ('rarely', 'Ko''pincha mos emas', null, '{"E":-2,"R":-1}', '{"tadbirkor":-1,"yurist":-1}', 1),
  ('partly', 'Qisman mos', null, '{}', '{}', 2),
  ('often', 'Ko''pincha mos', null, '{"E":2,"R":1}', '{"tadbirkor":1,"yurist":1}', 3),
  ('always', 'To''liq mos', null, '{"E":4,"R":2}', '{"tadbirkor":2,"yurist":2}', 4)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO NOTHING;
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'WOR-08', 'work_style', 'single_select',
  'Qaysi turdagi baho sizni rag’batlantiradi?', null, 52,
  1, null,
  '{}', true, true,
  '2026.2', null
)
ON CONFLICT (code) DO NOTHING;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'WOR-08')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord
  FROM target t, (VALUES
  ('praise', 'Ishim yuqori baholanishi va e’tirof etilishi', null, '{"A":2,"S":1}', '{"dizayner":1}', 0),
  ('critique', 'Aniq tanqid va nima yaxshilanishini aytish', null, '{"I":2,"R":1}', '{}', 1),
  ('numbers', 'Raqam va statistik natija', null, '{"C":3}', '{"iqtisodchi":2}', 2),
  ('growth', 'Jamoa yutug‘i va o‘sish darajasi', null, '{"E":2}', '{"tadbirkor":2}', 3)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO NOTHING;
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'WOR-09', 'work_style', 'single_select',
  'Ishni oxiriga yetkazishda sizga nima yordam beradi?', null, 53,
  1, null,
  '{}', false, true,
  '2026.2', '[{"when":"INT-07","options":["coding","records","organizing"]}]'
)
ON CONFLICT (code) DO NOTHING;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'WOR-09')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord
  FROM target t, (VALUES
  ('sync', 'Jamoa bilan tez kelishib olish', null, '{"E":2,"S":1}', '{"tadbirkor":2}', 0),
  ('inspiration', 'Ilhom kelganda, erkin rejimda', null, '{"A":2}', '{"dizayner":2}', 1),
  ('checklist', 'Belgilangan bosqichlar va tekshiruv ro‘yxati', null, '{"C":3}', '{"iqtisodchi":2,"yurist":1}', 2),
  ('prototype', 'Ishlayotgan namuna — sinab ko‘rish', null, '{"I":2,"R":1}', '{"dasturchi":2,"muhandis":2}', 3)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO NOTHING;
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'WOR-10', 'work_style', 'single_select',
  'Qanday ish sizni eng ko‘p charchatadi?', null, 54,
  1, null,
  '{}', false, true,
  '2026.2', '[{"when":"WOR-01","options":["lab","studio","people","office"]}]'
)
ON CONFLICT (code) DO NOTHING;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'WOR-10')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord
  FROM target t, (VALUES
  ('vague', 'Natijani o‘lchab bo‘lmaydigan xomaki vaziyat', null, '{"E":2,"C":1}', '{"muhandis":1}', 0),
  ('routine', 'Takroriy, ijodsiz tartiblash ishi', null, '{"A":2}', '{"dizayner":1}', 1),
  ('interrupt', 'Tez-tez joyidan ko‘tarib turadigan muloqot', null, '{"I":2}', '{"shifokor":1}', 2),
  ('isolation', 'Uzoq vaqt yolg‘iz, jim o‘tirish', null, '{"S":2}', '{"psixolog":1}', 3)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO NOTHING;
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'GOA-01', 'goals', 'multi_select',
  'Ishdan asosiy kutganingiz nima?', null, 55,
  1, 3,
  '{}', true, true,
  '2026.2', null
)
ON CONFLICT (code) DO NOTHING;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'GOA-01')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord
  FROM target t, (VALUES
  ('stable', 'Barqaror daromad va kafolat', null, '{"C":2}', '{"iqtisodchi":1}', 0),
  ('meaning', 'Ma’nosi bor ish, foyda', null, '{"S":2,"I":1}', '{"shifokor":2,"o-qituvchi":2,"psixolog":1}', 1),
  ('creative', 'Ijodiy erkinlik', null, '{"A":3}', '{"dizayner":2,"arxitektor":2}', 2),
  ('influence', 'Ta’sir, nufuz, rahbarlik', null, '{"E":3}', '{"tadbirkor":2,"yurist":1}', 3),
  ('growth', 'Doim o‘sish va yangi bilim', null, '{"I":2}', '{"dasturchi":2}', 4),
  ('money', 'Yuqori daromad', null, '{"E":1,"C":1}', '{"tadbirkor":1,"iqtisodchi":1}', 5),
  ('balance', 'Oilaviy va shaxsiy vaqt muvozanati', null, '{"S":1,"C":1}', '{}', 6)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO NOTHING;
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'GOA-02', 'goals', 'slider',
  'Maosh siz uchun qanchalik hal qiluvchi?', null, 56,
  0, null,
  '{"min":0,"max":10,"step":1,"minLabel":"Umuman birinchi o‘rinda emas","maxLabel":"Eng asosiy mezon","effect":{"domains":{"E":1,"C":1},"careers":{"tadbirkor":1,"iqtisodchi":1}}}', true, true,
  '2026.2', null
)
ON CONFLICT (code) DO NOTHING;
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'GOA-03', 'goals', 'single_select',
  'Jamiyatga foydam aniq sezilsa, kamroq maoshga ham roziman.', null, 57,
  1, null,
  '{}', true, true,
  '2026.2', null
)
ON CONFLICT (code) DO NOTHING;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'GOA-03')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord
  FROM target t, (VALUES
  ('never', 'Umuman mos emas', null, '{"S":-4}', '{"shifokor":-2,"o-qituvchi":-2,"psixolog":-2}', 0),
  ('rarely', 'Ko''pincha mos emas', null, '{"S":-2}', '{"shifokor":-1,"o-qituvchi":-1,"psixolog":-1}', 1),
  ('partly', 'Qisman mos', null, '{}', '{}', 2),
  ('often', 'Ko''pincha mos', null, '{"S":2}', '{"shifokor":1,"o-qituvchi":1,"psixolog":1}', 3),
  ('always', 'To''liq mos', null, '{"S":4}', '{"shifokor":2,"o-qituvchi":2,"psixolog":2}', 4)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO NOTHING;
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'GOA-04', 'goals', 'single_select',
  'Ish joyi geografik jihatdan qayerda bo‘lishini xohlaysiz?', null, 58,
  1, null,
  '{}', true, true,
  '2026.2', null
)
ON CONFLICT (code) DO NOTHING;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'GOA-04')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord
  FROM target t, (VALUES
  ('home', 'O‘z hududimda (Nukus/viloyat)', null, '{"S":1}', '{"agronoom":1,"o-qituvchi":1}', 0),
  ('tashkent', 'Toshkent yoki yirik shahar', null, '{"I":1,"E":1}', '{"dasturchi":1,"muhandis":1,"yurist":1}', 1),
  ('abroad', 'Xorijda o‘qib/yashab ishlash', null, '{"I":2}', '{"dasturchi":1,"shifokor":1}', 2),
  ('remote', 'Qayerda bo‘lishi muhim emas — masofaviy ish', null, '{"A":2}', '{"dizayner":2,"dasturchi":1}', 3)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO NOTHING;
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'GOA-05', 'goals', 'single_select',
  'Kelajakda o‘z ishimning xo‘jayini bo‘lishni xohlayman.', null, 59,
  1, null,
  '{}', true, true,
  '2026.2', null
)
ON CONFLICT (code) DO NOTHING;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'GOA-05')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord
  FROM target t, (VALUES
  ('never', 'Umuman mos emas', null, '{"E":-4,"A":-2}', '{"tadbirkor":-4}', 0),
  ('rarely', 'Ko''pincha mos emas', null, '{"E":-2,"A":-1}', '{"tadbirkor":-2}', 1),
  ('partly', 'Qisman mos', null, '{}', '{}', 2),
  ('often', 'Ko''pincha mos', null, '{"E":2,"A":1}', '{"tadbirkor":2}', 3),
  ('always', 'To''liq mos', null, '{"E":4,"A":2}', '{"tadbirkor":4}', 4)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO NOTHING;
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'GOA-06', 'goals', 'multi_select',
  'Oilangiz sizdan asosan nimani kutayotgan?', null, 60,
  1, 2,
  '{}', false, true,
  '2026.2', null
)
ON CONFLICT (code) DO NOTHING;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'GOA-06')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord
  FROM target t, (VALUES
  ('family_med', 'Shifokor bo‘lishimni', null, '{"I":1,"S":1}', '{"shifokor":2}', 0),
  ('family_eng', 'Muhandis yoki texnolog bo‘lishimni', null, '{"R":1,"I":1}', '{"muhandis":2}', 1),
  ('family_teach', 'O''qituvchi bo‘lishimni', null, '{"S":1}', '{"o-qituvchi":2}', 2),
  ('family_biz', 'Biznes qilishimni', null, '{"E":1}', '{"tadbirkor":2}', 3),
  ('family_gov', 'Davlat idorasida ishlashimni', null, '{"C":1}', '{"yurist":1,"iqtisodchi":1}', 4),
  ('family_free', 'O‘zim tanlashimni', null, '{"I":1}', '{}', 5)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO NOTHING;
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'GOA-07', 'goals', 'single_select',
  'Ingliz tilingiz kuchli — buni ishda qanday ishlatishni xohlaysiz?', null, 61,
  1, null,
  '{}', false, true,
  '2026.2', '[{"when":"SKI-08","min":4},{"when":"SUB-01","options":["ingliz"]}]'
)
ON CONFLICT (code) DO NOTHING;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'GOA-07')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord
  FROM target t, (VALUES
  ('teach', 'Til o‘qitish yoki tarjima', null, '{"S":3}', '{"o-qituvchi":3}', 0),
  ('trade', 'Xalqaro bozor, eksport, logistika', null, '{"E":2,"I":1}', '{"tadbirkor":2,"iqtisodchi":1}', 1),
  ('study', 'Xorijda o‘qib, kasbiy izlanish', null, '{"I":3}', '{"shifokor":1,"muhandis":1}', 2),
  ('remote', 'Chet el mijoz yoki masofaviy jamoa bilan ishlash', null, '{"I":2,"C":1}', '{"dasturchi":2,"dizayner":1}', 3)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO NOTHING;
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'GOA-08', 'goals', 'single_select',
  'O‘z hududingizda qanday ish bo‘lishini xohlaysiz?', null, 62,
  1, null,
  '{}', false, true,
  '2026.2', '[{"when":"GOA-04","options":["home"]}]'
)
ON CONFLICT (code) DO NOTHING;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'GOA-08')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord
  FROM target t, (VALUES
  ('own', 'O‘z biznesi yoki ustaxonasi', null, '{"E":3}', '{"tadbirkor":3}', 0),
  ('admin', 'Davlat idorasi, hujjat va moliya ishi', null, '{"C":2,"E":1}', '{"iqtisodchi":2,"yurist":1}', 1),
  ('public', 'Maktab, poliklinika yoki ijtimoiy muassasa', null, '{"S":3}', '{"o-qituvchi":2,"shifokor":2}', 2),
  ('industry', 'Ishlab chiqarish, servis, texnika', null, '{"R":2,"I":1}', '{"muhandis":2,"agronoom":1}', 3)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO NOTHING;
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'GOA-09', 'goals', 'single_select',
  'Masofaviy ishda qaysi natijani topshirish osonroq?', null, 63,
  1, null,
  '{}', false, true,
  '2026.2', '[{"when":"GOA-04","options":["remote"]}]'
)
ON CONFLICT (code) DO NOTHING;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'GOA-09')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord
  FROM target t, (VALUES
  ('lessons', 'Onlayn dars, konsultatsiya, metodistlik', null, '{"S":3}', '{"o-qituvchi":2,"psixolog":2}', 0),
  ('code', 'Dastur, tizim yoki avtomatlashtirish', null, '{"I":3}', '{"dasturchi":3}', 1),
  ('design', 'Grafik dizayn, brend va kontent', null, '{"A":3}', '{"dizayner":3}', 2),
  ('analytics', 'Ma’lumot tahlili, hisobot, virtual buxgalteriya', null, '{"C":2,"I":1}', '{"iqtisodchi":3}', 3)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO NOTHING;
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'PER-01', 'personality', 'single_select',
  'Qaysi holat sizga ko‘proq kuch beradi?', null, 64,
  1, null,
  '{}', true, true,
  '2026.2', null
)
ON CONFLICT (code) DO NOTHING;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'PER-01')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord
  FROM target t, (VALUES
  ('extrovert', 'Odamlar orasida, harakat va suhbatda', null, '{"E":2,"S":2}', '{"tadbirkor":1,"o-qituvchi":1}', 0),
  ('introvert', 'Yolg‘iz, chuqur fikr va tahlilda', null, '{"I":2,"C":1}', '{"dasturchi":2,"shifokor":1}', 1),
  ('creative', 'O''z dunyomda ijod qilganda', null, '{"A":2}', '{}', 2),
  ('hands', 'Biror narsa bilan band bo‘lganda, jim ishda', null, '{"R":2}', '{}', 3)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO NOTHING;
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'PER-02', 'personality', 'single_select',
  'Yangi va g‘ayriodadi vaziyat meni qo‘rqitmaydi, qiziqtiradi.', null, 65,
  1, null,
  '{}', true, true,
  '2026.2', null
)
ON CONFLICT (code) DO NOTHING;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'PER-02')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord
  FROM target t, (VALUES
  ('never', 'Umuman mos emas', null, '{"E":-2,"A":-2,"I":-2}', '{"tadbirkor":-2,"dizayner":-2}', 0),
  ('rarely', 'Ko''pincha mos emas', null, '{"E":-1,"A":-1,"I":-1}', '{"tadbirkor":-1,"dizayner":-1}', 1),
  ('partly', 'Qisman mos', null, '{}', '{}', 2),
  ('often', 'Ko''pincha mos', null, '{"E":1,"A":1,"I":1}', '{"tadbirkor":1,"dizayner":1}', 3),
  ('always', 'To''liq mos', null, '{"E":2,"A":2,"I":2}', '{"tadbirkor":2,"dizayner":2}', 4)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO NOTHING;
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'PER-03', 'personality', 'single_select',
  'Do‘stimning muammosini tinglash va uni tushunish menga oson.', null, 66,
  1, null,
  '{}', true, true,
  '2026.2', null
)
ON CONFLICT (code) DO NOTHING;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'PER-03')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord
  FROM target t, (VALUES
  ('never', 'Umuman mos emas', null, '{"S":-4}', '{"psixolog":-4,"shifokor":-2}', 0),
  ('rarely', 'Ko''pincha mos emas', null, '{"S":-2}', '{"psixolog":-2,"shifokor":-1}', 1),
  ('partly', 'Qisman mos', null, '{}', '{}', 2),
  ('often', 'Ko''pincha mos', null, '{"S":2}', '{"psixolog":2,"shifokor":1}', 3),
  ('always', 'To''liq mos', null, '{"S":4}', '{"psixolog":4,"shifokor":2}', 4)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO NOTHING;
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'PER-04', 'personality', 'single_select',
  'Chiroyli yoki original narsalarga e’tiborim tortiladi (rang, shakl, ohang).', null, 67,
  1, null,
  '{}', true, true,
  '2026.2', null
)
ON CONFLICT (code) DO NOTHING;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'PER-04')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord
  FROM target t, (VALUES
  ('never', 'Umuman mos emas', null, '{"A":-4}', '{"dizayner":-2,"arxitektor":-2}', 0),
  ('rarely', 'Ko''pincha mos emas', null, '{"A":-2}', '{"dizayner":-1,"arxitektor":-1}', 1),
  ('partly', 'Qisman mos', null, '{}', '{}', 2),
  ('often', 'Ko''pincha mos', null, '{"A":2}', '{"dizayner":1,"arxitektor":1}', 3),
  ('always', 'To''liq mos', null, '{"A":4}', '{"dizayner":2,"arxitektor":2}', 4)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO NOTHING;
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'PER-05', 'personality', 'single_select',
  'Boshlagan ishimni qiyinchilik bo‘lsa ham oxirigacha yetkazaman.', null, 68,
  1, null,
  '{}', true, true,
  '2026.2', null
)
ON CONFLICT (code) DO NOTHING;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'PER-05')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord
  FROM target t, (VALUES
  ('never', 'Umuman mos emas', null, '{"C":-4,"I":-2}', '{"muhandis":-2,"shifokor":-2}', 0),
  ('rarely', 'Ko''pincha mos emas', null, '{"C":-2,"I":-1}', '{"muhandis":-1,"shifokor":-1}', 1),
  ('partly', 'Qisman mos', null, '{}', '{}', 2),
  ('often', 'Ko''pincha mos', null, '{"C":2,"I":1}', '{"muhandis":1,"shifokor":1}', 3),
  ('always', 'To''liq mos', null, '{"C":4,"I":2}', '{"muhandis":2,"shifokor":2}', 4)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO NOTHING;
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'PER-06', 'personality', 'single_select',
  'Ziddiyat yoki bahs-yo‘l-qo‘yishda odatda qanday bo‘lasiz?', null, 69,
  1, null,
  '{}', true, true,
  '2026.2', null
)
ON CONFLICT (code) DO NOTHING;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'PER-06')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord
  FROM target t, (VALUES
  ('assert', 'O‘z fikrimni ochiq himoya qilaman', null, '{"E":2}', '{"yurist":2,"tadbirkor":1}', 0),
  ('mediate', 'Ikkala tarafni ham tushunishga harakat qilaman', null, '{"S":2}', '{"psixolog":2}', 1),
  ('argue', 'Dalil va fakt yig‘ib, xotirjam javob beraman', null, '{"I":2}', '{"shifokor":1}', 2),
  ('rules', 'Qoida va rasmiy tartibga tayanaman', null, '{"C":1}', '{"yurist":1,"iqtisodchi":1}', 3),
  ('avoid', 'Mavzuni yopib, ishimga qaytaman', null, '{"R":1}', '{}', 4)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO NOTHING;
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'PER-07', 'personality', 'single_select',
  'Guruhda ko‘pincha kim bo‘lasiz?', null, 70,
  1, null,
  '{}', true, true,
  '2026.2', null
)
ON CONFLICT (code) DO NOTHING;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'PER-07')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord
  FROM target t, (VALUES
  ('leader', 'Yo‘l ko‘rsatuvchi va qaror qabul qiluvchi', null, '{"E":3}', '{"tadbirkor":2,"yurist":1}', 0),
  ('analyst', 'G‘oya va tahlil beruvchi', null, '{"I":2}', '{"dasturchi":1,"shifokor":1}', 1),
  ('harmonizer', 'Hammani ushlab turuvchi, muzolatchi', null, '{"S":2}', '{"psixolog":1,"o-qituvchi":1}', 2),
  ('organizer', 'Muddat va tartibni kuzatib boruvchi', null, '{"C":2}', '{"iqtisodchi":1}', 3),
  ('presenter', 'Vizual va taqdimot qiluvchi', null, '{"A":2}', '{"dizayner":1,"arxitektor":1}', 4),
  ('executor', 'Amaliy qismni bajaruvchi', null, '{"R":2}', '{"muhandis":1,"agronoom":1}', 5)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO NOTHING;
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'PER-08', 'personality', 'single_select',
  'Mayli ishni sekinroq qilay, lekin tafsilotlar to‘g‘ri bo‘lsin.', null, 71,
  1, null,
  '{}', true, true,
  '2026.2', null
)
ON CONFLICT (code) DO NOTHING;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'PER-08')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord
  FROM target t, (VALUES
  ('never', 'Umuman mos emas', null, '{"C":-4,"I":-2}', '{"iqtisodchi":-2,"shifokor":-2}', 0),
  ('rarely', 'Ko''pincha mos emas', null, '{"C":-2,"I":-1}', '{"iqtisodchi":-1,"shifokor":-1}', 1),
  ('partly', 'Qisman mos', null, '{}', '{}', 2),
  ('often', 'Ko''pincha mos', null, '{"C":2,"I":1}', '{"iqtisodchi":1,"shifokor":1}', 3),
  ('always', 'To''liq mos', null, '{"C":4,"I":2}', '{"iqtisodchi":2,"shifokor":2}', 4)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO NOTHING;
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'PER-09', 'personality', 'single_select',
  'Yolg‘iz ishlayotganda qaysi vaziyat sizga yoqadi?', null, 72,
  1, null,
  '{}', false, true,
  '2026.2', '[{"when":"PER-01","options":["introvert","hands"]}]'
)
ON CONFLICT (code) DO NOTHING;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'PER-09')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord
  FROM target t, (VALUES
  ('order', 'Tartibga solish, tekshirish, hisoblash', null, '{"C":3}', '{"iqtisodchi":3,"yurist":1}', 0),
  ('make', 'Biror narsani yaratish, bezash, chizish', null, '{"A":3}', '{"dizayner":2,"arxitektor":1}', 1),
  ('hands', 'Qo‘l bilan, asbob bilan band bo‘lish', null, '{"R":3}', '{"muhandis":2,"agronoom":1}', 2),
  ('deep', 'Bir muammoni uzoq va chuqur yechish', null, '{"I":3}', '{"dasturchi":2,"shifokor":1}', 3)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO NOTHING;
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'PER-10', 'personality', 'single_select',
  'Odamlar orasida bo‘lganda o‘zingizni qanday his qilasiz?', null, 73,
  1, null,
  '{}', false, true,
  '2026.2', '[{"when":"PER-01","options":["extrovert","creative"]}]'
)
ON CONFLICT (code) DO NOTHING;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'PER-10')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord
  FROM target t, (VALUES
  ('stage', 'Sahna, musiqa, ommaviy tadbir', null, '{"E":2,"A":1}', '{"dizayner":1}', 0),
  ('together', 'Birga bajariladigan amaliy ish', null, '{"S":2,"R":1}', '{"muhandis":1,"agronoom":1}', 1),
  ('present', 'Guruh oldida gapirish, taqdimot qilish', null, '{"E":3}', '{"tadbirkor":2,"yurist":1}', 2),
  ('coach', 'Birma-bir tushuntirish, maslahat berish', null, '{"S":3}', '{"o-qituvchi":2,"psixolog":2}', 3)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO NOTHING;
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'PER-11', 'personality', 'single_select',
  'Mas’uliyat bosimi ostida siz odatda qanday bo‘lasiz?', null, 74,
  1, null,
  '{}', false, true,
  '2026.2', '[{"when":"WOR-05","options":["others","serious"]}]'
)
ON CONFLICT (code) DO NOTHING;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'PER-11')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord
  FROM target t, (VALUES
  ('analyze', 'To‘xtab, sababini tahlil qilaman', null, '{"I":2}', '{"dasturchi":1,"shifokor":1}', 0),
  ('calm', 'Sovuqqonlik bilan tartib va tekshiruvga o‘taman', null, '{"C":3}', '{"iqtisodchi":2,"yurist":1}', 1),
  ('act', 'Tez qaror qilib, harakatga o‘taman', null, '{"E":2,"R":1}', '{"tadbirkor":2,"muhandis":1}', 2),
  ('support', 'Odamlarni tinchlantirib, birga yechim izlayman', null, '{"S":3}', '{"shifokor":2,"psixolog":2,"o-qituvchi":1}', 3)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO NOTHING;

-- Sarlavha: nechta yozuv kirdi (tekshiruv uchun)
SELECT 'careers' AS tbl, count(*) FROM public.careers
UNION ALL SELECT 'universities', count(*) FROM public.universities
UNION ALL SELECT 'career_universities', count(*) FROM public.career_universities
UNION ALL SELECT 'assessment_questions', count(*) FROM public.assessment_questions
UNION ALL SELECT 'assessment_options', count(*) FROM public.assessment_options;

COMMIT;
