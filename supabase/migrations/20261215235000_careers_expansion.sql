-- ============================================================================
-- Kasblar bazasi: 11 → 30 ta karta
--
-- Generator: node scripts/generate-careers-expansion-sql.mjs
-- Manba: src/data/careers.ts va src/data/studyDirections.ts.
--
-- Nima uchun migratsiya, admin paneli emas: kartalar matni uch tilda katalogga
-- (src/i18n/strings/*/career-content-*.ts) bog'langan — ular bir joyda yuradi.
--
-- Ixtiyoriy raqam yo'q: yangi kartalarda salary_min/max, demand va study_years
-- (manba bo'lmasa) — NULL. Interfeys NULLni «Aniqlanmagan» deb ko'rsatadi;
-- «o'rta talab» yoki «5 mln so'm» kabi uydirma qiymat yozilmaydi.
--
-- Qatorlar faqat qo'shiladi (ON CONFLICT DO NOTHING / NOT EXISTS): admin
-- panelida tahrirlangan 11 ta eski kasbga tegilmaydi.
-- ============================================================================

BEGIN;

-- Kategoriyalar (8 ta yangi)
INSERT INTO public.career_categories (slug, name, order_index) VALUES
  ('tibbiyot', 'Tibbiyot', 100),
  ('pedagogika', 'Pedagogika', 101),
  ('filologiya-va-media', 'Filologiya va media', 102),
  ('iqtisod', 'Iqtisod', 103),
  ('biznes', 'Biznes', 104),
  ('texnika', 'Texnika', 105),
  ('qishloq-xo-jaligi', 'Qishloq xo''jaligi', 106),
  ('it', 'IT', 107)
ON CONFLICT (slug) DO NOTHING;

-- Kasblar (19 ta)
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

-- Kasb → OTM: faqat PROD'da shu yo'nalishdagi dasturi bor muassasa.
WITH v(career_slug, uni_name, codes, kw) AS (VALUES
  ('hamshira', 'Qoraqalpog''iston tibbiyot instituti', '60910600', 'hamshiralik'),
  ('hamshira', 'Andijon davlat tibbiyot instituti', '60910600', 'hamshiralik'),
  ('hamshira', 'Buxoro tibbiyot instituti', '60910600', 'hamshiralik'),
  ('hamshira', 'Farg''ona jamoat salomatligi tibbiyot instituti', '60910600', 'hamshiralik'),
  ('stomatolog', 'Qoraqalpog''iston tibbiyot instituti', '60910100', 'stomatolog'),
  ('stomatolog', 'Andijon davlat tibbiyot instituti', '60910100', 'stomatolog'),
  ('stomatolog', 'Buxoro tibbiyot instituti', '60910100', 'stomatolog'),
  ('stomatolog', 'Alfraganus universiteti', '60910100', 'stomatolog'),
  ('farmatsevt', 'Farmatsevtika ta''lim va tadqiqot instituti', '60910800,60910900', 'farmatsev'),
  ('farmatsevt', 'Qoraqalpog''iston tibbiyot instituti', '60910800,60910900', 'farmatsev'),
  ('farmatsevt', 'Samarqand davlat tibbiyot universiteti', '60910800,60910900', 'farmatsev'),
  ('farmatsevt', 'Toshkent farmatsevtika instituti', '60910800,60910900', 'farmatsev'),
  ('maktabgacha-tarbiyachi', 'Nukus Davlat Pedagogika Instituti', '60110200', 'maktabgacha'),
  ('maktabgacha-tarbiyachi', 'University of innovation technologies (Nukus innovatsion instituti)', '60110200', 'maktabgacha'),
  ('maktabgacha-tarbiyachi', 'Andijon davlat pedagogika instituti', '60110200', 'maktabgacha'),
  ('maktabgacha-tarbiyachi', 'Alfraganus universiteti', '60110200', 'maktabgacha'),
  ('logoped', 'Nukus Davlat Pedagogika Instituti', '60110300', 'logoped'),
  ('logoped', 'Alfraganus universiteti', '60110300', 'logoped'),
  ('logoped', 'Andijon davlat pedagogika instituti', '60110300', 'logoped'),
  ('logoped', 'Buxoro davlat pedagogika instituti', '60110300', 'logoped'),
  ('murabbiy', 'O''zbekiston davlat jismoniy tarbiya va sport universiteti Nukus filiali', '60111200,61010200', 'jismoniy madaniyat'),
  ('murabbiy', 'Qoraqalpoq davlat universiteti', '60111200,61010200', 'jismoniy madaniyat'),
  ('murabbiy', 'Guliston davlat pedagogika instituti', '60111200,61010200', 'jismoniy madaniyat'),
  ('murabbiy', 'Buxoro davlat pedagogika instituti', '60111200,61010200', 'jismoniy madaniyat'),
  ('jurnalist', 'O''zbekiston jurnalistika va ommaviy kommunikatsiyalar universiteti', '60320100,60320200', 'jurnalistika'),
  ('jurnalist', 'Qoraqalpoq davlat universiteti', '60320100,60320200', 'jurnalistika'),
  ('jurnalist', 'O''zbekiston milliy universiteti', '60320100,60320200', 'jurnalistika'),
  ('jurnalist', 'Namangan davlat universiteti', '60320100,60320200', 'jurnalistika'),
  ('tarjimon', 'Andijon davlat chet tillari instituti', '60230200', 'tarjim'),
  ('tarjimon', 'Namangan davlat chet tillar instituti', '60230200', 'tarjim'),
  ('tarjimon', 'Guliston davlat universiteti', '60230200', 'tarjim'),
  ('tarjimon', 'Chirchiq davlat pedagogika universiteti', '60230200', 'tarjim'),
  ('buxgalter', 'Qoraqalpoq davlat universiteti', '60410200,60410300', 'buxgalter'),
  ('buxgalter', 'Nukus davlat texnika universiteti', '60410200,60410300', 'buxgalter'),
  ('buxgalter', 'University of innovation technologies (Nukus innovatsion instituti)', '60410200,60410300', 'buxgalter'),
  ('buxgalter', 'Alfraganus universiteti', '60410200,60410300', 'buxgalter'),
  ('moliyachi', 'Axborot texnologiyalari va menejment universiteti', '60410500,60410600', 'moliya'),
  ('moliyachi', 'Alfraganus universiteti', '60410500,60410600', 'moliya'),
  ('moliyachi', 'Andijon davlat universiteti', '60410500,60410600', 'moliya'),
  ('moliyachi', '"TMC" instituti', '60410500,60410600', 'moliya'),
  ('marketolog', 'Qoraqalpoq davlat universiteti', '60411200,60411300', 'marketing'),
  ('marketolog', 'Toshkent gumanitar fanlar universiteti', '60411200,60411300', 'marketing'),
  ('marketolog', 'Buxoro davlat texnika universiteti', '60411200,60411300', 'marketing'),
  ('marketolog', 'Alfraganus universiteti', '60411200,60411300', 'marketing'),
  ('logist', 'Qoraqalpoq davlat universiteti', '61010400,61040200', 'logistik'),
  ('logist', 'Alfraganus universiteti', '61010400,61040200', 'logistik'),
  ('logist', 'Andijon davlat texnika instituti', '61010400,61040200', 'logistik'),
  ('logist', '"Ipak yo''li" turizm va madaniy meros xalqaro universiteti', '61010400,61040200', 'logistik'),
  ('sayyohlik-mutaxassisi', '"Ipak yo''li" turizm va madaniy meros xalqaro universiteti', '61010100', 'turizm'),
  ('sayyohlik-mutaxassisi', 'Alfraganus universiteti', '61010100', 'turizm'),
  ('sayyohlik-mutaxassisi', 'Andijon davlat chet tillari instituti', '61010100', 'turizm'),
  ('sayyohlik-mutaxassisi', 'Amerika texnologiyalar universiteti', '61010100', 'turizm'),
  ('energetik', 'Nukus davlat texnika universiteti', '60710400,60710500,60710600', 'energetik'),
  ('energetik', 'Farg''ona davlat texnika universiteti', '60710400,60710500,60710600', 'energetik'),
  ('energetik', 'Buxoro davlat texnika universiteti', '60710400,60710500,60710600', 'energetik'),
  ('energetik', 'Jizzax politexnika instituti', '60710400,60710500,60710600', 'energetik'),
  ('konchi', 'Nukus davlat texnika universiteti', '60720800,60721100,60720600', 'konch'),
  ('konchi', 'Navoiy davlat konchilik va texnologiyalar universiteti', '60720800,60721100,60720600', 'konch'),
  ('konchi', 'Geologiya fanlari universiteti', '60720800,60721100,60720600', 'konch'),
  ('konchi', 'Olmaliq davlat texnika instituti', '60720800,60721100,60720600', 'konch'),
  ('veterinar', 'Qoraqalpog''iston qishloq xo''jaligi va agrotexnologiyalar instituti', '60840100,60840200,60840300', 'veterinar'),
  ('veterinar', 'Samarqand davlat veterinariya meditsinasi, chorvachilik va biotexnologiyalar universiteti Nukus filiali', '60840100,60840200,60840300', 'veterinar'),
  ('veterinar', 'Andijon qishloq xo''jaligi va agrotexnologiyalar instituti', '60840100,60840200,60840300', 'veterinar'),
  ('veterinar', 'Samarqand agroinnovatsiyalar va tadqiqotlar instituti', '60840100,60840200,60840300', 'veterinar'),
  ('meliorator', 'Qoraqalpog''iston qishloq xo''jaligi va agrotexnologiyalar instituti', '60811200,60811500', 'meliorat'),
  ('meliorator', '"Toshkent irrigatsiya va qishloq xo''jaligini mexanizatsiyalash muhandislari instituti" milliy tadqiqot universiteti', '60811200,60811500', 'meliorat'),
  ('meliorator', 'Guliston davlat universiteti', '60811200,60811500', 'meliorat'),
  ('meliorator', 'Qarshi davlat texnika universiteti', '60811200,60811500', 'meliorat'),
  ('ekolog', 'Nukus davlat texnika universiteti', '60520200,60520100', 'ekolog'),
  ('ekolog', 'Qoraqalpog''iston qishloq xo''jaligi va agrotexnologiyalar instituti', '60520200,60520100', 'ekolog'),
  ('ekolog', 'Qoraqalpoq davlat universiteti', '60520200,60520100', 'ekolog'),
  ('ekolog', 'Farg''ona jamoat salomatligi tibbiyot instituti', '60520200,60520100', 'ekolog'),
  ('kiberxavfsizlik', 'Nukus davlat texnika universiteti', '60610200,60611200', 'xavfsizlik'),
  ('kiberxavfsizlik', 'Cyber university', '60610200,60611200', 'xavfsizlik'),
  ('kiberxavfsizlik', 'Al-Xorazmiy universiteti', '60610200,60611200', 'xavfsizlik'),
  ('kiberxavfsizlik', 'O''zbekiston milliy universiteti', '60610200,60611200', 'xavfsizlik')
)
INSERT INTO public.career_universities (career_id, university_id, note)
SELECT c.id, u.id,
       'Kasb kartasi — PROD dasturlari bo''yicha tekshirilgan (2026-12-15)'
FROM v
JOIN public.careers c ON c.slug = v.career_slug
JOIN public.universities u ON u.name = v.uni_name
WHERE EXISTS (
  SELECT 1 FROM public.university_programs p
   WHERE p.university_id = u.id
     AND (p.direction_code = ANY(string_to_array(v.codes, ','))
          OR p.name ILIKE '%' || v.kw || '%')
)
ON CONFLICT (career_id, university_id) DO NOTHING;

-- Kasb → ta'lim yo'nalishlari (yangi kasblar uchun)
INSERT INTO public.career_directions (career_id, direction_id, priority, note)
SELECT c.id, sd.id, 10, '2025 fanlar majmuasi — kasb kartasi kengaytirildi (2026-12-15)'
  FROM public.careers c
  JOIN public.study_directions sd ON sd.code = ANY(ARRAY['60910600']::text[]::text[])
 WHERE c.slug = 'hamshira'
ON CONFLICT (career_id, direction_id) DO NOTHING;
INSERT INTO public.career_directions (career_id, direction_id, priority, note)
SELECT c.id, sd.id, 10, '2025 fanlar majmuasi — kasb kartasi kengaytirildi (2026-12-15)'
  FROM public.careers c
  JOIN public.study_directions sd ON sd.code = ANY(ARRAY['60910100']::text[]::text[])
 WHERE c.slug = 'stomatolog'
ON CONFLICT (career_id, direction_id) DO NOTHING;
INSERT INTO public.career_directions (career_id, direction_id, priority, note)
SELECT c.id, sd.id, 10, '2025 fanlar majmuasi — kasb kartasi kengaytirildi (2026-12-15)'
  FROM public.careers c
  JOIN public.study_directions sd ON sd.code = ANY(ARRAY['60910800', '60910900']::text[]::text[])
 WHERE c.slug = 'farmatsevt'
ON CONFLICT (career_id, direction_id) DO NOTHING;
INSERT INTO public.career_directions (career_id, direction_id, priority, note)
SELECT c.id, sd.id, 10, '2025 fanlar majmuasi — kasb kartasi kengaytirildi (2026-12-15)'
  FROM public.careers c
  JOIN public.study_directions sd ON sd.code = ANY(ARRAY['60110200']::text[]::text[])
 WHERE c.slug = 'maktabgacha-tarbiyachi'
ON CONFLICT (career_id, direction_id) DO NOTHING;
INSERT INTO public.career_directions (career_id, direction_id, priority, note)
SELECT c.id, sd.id, 10, '2025 fanlar majmuasi — kasb kartasi kengaytirildi (2026-12-15)'
  FROM public.careers c
  JOIN public.study_directions sd ON sd.code = ANY(ARRAY['60110300']::text[]::text[])
 WHERE c.slug = 'logoped'
ON CONFLICT (career_id, direction_id) DO NOTHING;
INSERT INTO public.career_directions (career_id, direction_id, priority, note)
SELECT c.id, sd.id, 10, '2025 fanlar majmuasi — kasb kartasi kengaytirildi (2026-12-15)'
  FROM public.careers c
  JOIN public.study_directions sd ON sd.code = ANY(ARRAY['60111200', '61010200']::text[]::text[])
 WHERE c.slug = 'murabbiy'
ON CONFLICT (career_id, direction_id) DO NOTHING;
INSERT INTO public.career_directions (career_id, direction_id, priority, note)
SELECT c.id, sd.id, 10, '2025 fanlar majmuasi — kasb kartasi kengaytirildi (2026-12-15)'
  FROM public.careers c
  JOIN public.study_directions sd ON sd.code = ANY(ARRAY['60320100', '60320200']::text[]::text[])
 WHERE c.slug = 'jurnalist'
ON CONFLICT (career_id, direction_id) DO NOTHING;
INSERT INTO public.career_directions (career_id, direction_id, priority, note)
SELECT c.id, sd.id, 10, '2025 fanlar majmuasi — kasb kartasi kengaytirildi (2026-12-15)'
  FROM public.careers c
  JOIN public.study_directions sd ON sd.code = ANY(ARRAY['60230200']::text[]::text[])
 WHERE c.slug = 'tarjimon'
ON CONFLICT (career_id, direction_id) DO NOTHING;
INSERT INTO public.career_directions (career_id, direction_id, priority, note)
SELECT c.id, sd.id, 10, '2025 fanlar majmuasi — kasb kartasi kengaytirildi (2026-12-15)'
  FROM public.careers c
  JOIN public.study_directions sd ON sd.code = ANY(ARRAY['60410200', '60410300']::text[]::text[])
 WHERE c.slug = 'buxgalter'
ON CONFLICT (career_id, direction_id) DO NOTHING;
INSERT INTO public.career_directions (career_id, direction_id, priority, note)
SELECT c.id, sd.id, 10, '2025 fanlar majmuasi — kasb kartasi kengaytirildi (2026-12-15)'
  FROM public.careers c
  JOIN public.study_directions sd ON sd.code = ANY(ARRAY['60410500', '60410600', '60410300']::text[]::text[])
 WHERE c.slug = 'moliyachi'
ON CONFLICT (career_id, direction_id) DO NOTHING;
INSERT INTO public.career_directions (career_id, direction_id, priority, note)
SELECT c.id, sd.id, 10, '2025 fanlar majmuasi — kasb kartasi kengaytirildi (2026-12-15)'
  FROM public.careers c
  JOIN public.study_directions sd ON sd.code = ANY(ARRAY['60411200', '60411300']::text[]::text[])
 WHERE c.slug = 'marketolog'
ON CONFLICT (career_id, direction_id) DO NOTHING;
INSERT INTO public.career_directions (career_id, direction_id, priority, note)
SELECT c.id, sd.id, 10, '2025 fanlar majmuasi — kasb kartasi kengaytirildi (2026-12-15)'
  FROM public.careers c
  JOIN public.study_directions sd ON sd.code = ANY(ARRAY['61040200', '61010400']::text[]::text[])
 WHERE c.slug = 'logist'
ON CONFLICT (career_id, direction_id) DO NOTHING;
INSERT INTO public.career_directions (career_id, direction_id, priority, note)
SELECT c.id, sd.id, 10, '2025 fanlar majmuasi — kasb kartasi kengaytirildi (2026-12-15)'
  FROM public.careers c
  JOIN public.study_directions sd ON sd.code = ANY(ARRAY['61010100']::text[]::text[])
 WHERE c.slug = 'sayyohlik-mutaxassisi'
ON CONFLICT (career_id, direction_id) DO NOTHING;
INSERT INTO public.career_directions (career_id, direction_id, priority, note)
SELECT c.id, sd.id, 10, '2025 fanlar majmuasi — kasb kartasi kengaytirildi (2026-12-15)'
  FROM public.careers c
  JOIN public.study_directions sd ON sd.code = ANY(ARRAY['60710400', '60710500', '60710600']::text[]::text[])
 WHERE c.slug = 'energetik'
ON CONFLICT (career_id, direction_id) DO NOTHING;
INSERT INTO public.career_directions (career_id, direction_id, priority, note)
SELECT c.id, sd.id, 10, '2025 fanlar majmuasi — kasb kartasi kengaytirildi (2026-12-15)'
  FROM public.careers c
  JOIN public.study_directions sd ON sd.code = ANY(ARRAY['60720800', '60721100', '60720600']::text[]::text[])
 WHERE c.slug = 'konchi'
ON CONFLICT (career_id, direction_id) DO NOTHING;
INSERT INTO public.career_directions (career_id, direction_id, priority, note)
SELECT c.id, sd.id, 10, '2025 fanlar majmuasi — kasb kartasi kengaytirildi (2026-12-15)'
  FROM public.careers c
  JOIN public.study_directions sd ON sd.code = ANY(ARRAY['60840100', '60840200', '60840300']::text[]::text[])
 WHERE c.slug = 'veterinar'
ON CONFLICT (career_id, direction_id) DO NOTHING;
INSERT INTO public.career_directions (career_id, direction_id, priority, note)
SELECT c.id, sd.id, 10, '2025 fanlar majmuasi — kasb kartasi kengaytirildi (2026-12-15)'
  FROM public.careers c
  JOIN public.study_directions sd ON sd.code = ANY(ARRAY['60811200', '60811500']::text[]::text[])
 WHERE c.slug = 'meliorator'
ON CONFLICT (career_id, direction_id) DO NOTHING;
INSERT INTO public.career_directions (career_id, direction_id, priority, note)
SELECT c.id, sd.id, 10, '2025 fanlar majmuasi — kasb kartasi kengaytirildi (2026-12-15)'
  FROM public.careers c
  JOIN public.study_directions sd ON sd.code = ANY(ARRAY['60520200']::text[]::text[])
 WHERE c.slug = 'ekolog'
ON CONFLICT (career_id, direction_id) DO NOTHING;
INSERT INTO public.career_directions (career_id, direction_id, priority, note)
SELECT c.id, sd.id, 10, '2025 fanlar majmuasi — kasb kartasi kengaytirildi (2026-12-15)'
  FROM public.careers c
  JOIN public.study_directions sd ON sd.code = ANY(ARRAY['60610200', '60611200']::text[]::text[])
 WHERE c.slug = 'kiberxavfsizlik'
ON CONFLICT (career_id, direction_id) DO NOTHING;

-- Tekshiruv: kartalar soni, manbasiz-bo'sh maydonlar va bog'lanishlar.
SELECT count(*) AS kasb,
       count(*) FILTER (WHERE demand IS NULL) AS talabsiz,
       count(*) FILTER (WHERE salary_min IS NULL) AS maoshsize,
       count(*) FILTER (WHERE study_years IS NULL) AS muddatsiz
  FROM public.careers WHERE is_active;
SELECT c.slug,
       (SELECT count(*) FROM public.career_skills s WHERE s.career_id = c.id) AS konikma,
       (SELECT count(*) FROM public.career_subjects s WHERE s.career_id = c.id) AS fan,
       (SELECT count(*) FROM public.career_universities cu WHERE cu.career_id = c.id) AS otm,
       (SELECT count(*) FROM public.career_directions cd WHERE cd.career_id = c.id) AS yonalish
  FROM public.careers c ORDER BY c.slug;

COMMIT;
