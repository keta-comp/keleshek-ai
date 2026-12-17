-- ============================================================================
-- Test banki — kod bilan sinxronlash (avtomatik yaratildi, QO'LLMA tahrirlama).
-- Generator: node scripts/generate-bank-sync.mjs
--
-- Nima uchun: seed ON CONFLICT DO NOTHING qiladi, shuning uchun oldin tushgan
-- savollar yangilanib qolmaydi (shu sabab PROD'da aralash engine versiyali
-- bank qolib ketgan edi). Bu fayl koddagi bankni — 76
-- savol, engine 2026.4 — variantlari bilan DO UPDATE qayta yozadi.
--
-- Xavfsizlik: javoblar (assessment_answers) o'chirilmaydi. Bankda qolmagan
-- variantlar faolsizlantiriladi (mapper is_active=false ni olmaysiz qilmaydi).
-- ============================================================================

BEGIN;

-- INT-01 · interests · single_select
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'INT-01', 'interests', 'single_select',
  'Yangi narsalarni sinab ko‘rish, tadqiqot qilish va savollarga javob izlash meni jonlantiradi.', null, 1,
  1, null,
  '{}', true, true,
  '2026.4', null
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'INT-01')
UPDATE public.assessment_options o SET is_active = false
  FROM target t
 WHERE o.question_id = t.id
   AND o.value_key <> ALL(ARRAY['never', 'rarely', 'partly', 'often', 'always']::text[]);
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'INT-01')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index, is_active)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord, true
  FROM target t, (VALUES
  ('never', 'Umuman mos emas', null, '{"I":-4}', '{"shifokor":-2,"ekolog":-2,"farmatsevt":-2}', 0),
  ('rarely', 'Ko''pincha mos emas', null, '{"I":-2}', '{"shifokor":-1,"ekolog":-1,"farmatsevt":-1}', 1),
  ('partly', 'Qisman mos', null, '{}', '{}', 2),
  ('often', 'Ko''pincha mos', null, '{"I":2}', '{"shifokor":1,"ekolog":1,"farmatsevt":1}', 3),
  ('always', 'To''liq mos', null, '{"I":4}', '{"shifokor":2,"ekolog":2,"farmatsevt":2}', 4)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO UPDATE SET
  label = EXCLUDED.label,
  icon = EXCLUDED.icon,
  domain_weights = EXCLUDED.domain_weights,
  career_weights = EXCLUDED.career_weights,
  order_index = EXCLUDED.order_index,
  is_active = true;

-- INT-02 · interests · single_select
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'INT-02', 'interests', 'single_select',
  'Biror narsani qo‘lim bilan yasash, ta’mirlash yoki o‘rnatish menga yoqadi.', null, 2,
  1, null,
  '{}', true, true,
  '2026.4', null
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'INT-02')
UPDATE public.assessment_options o SET is_active = false
  FROM target t
 WHERE o.question_id = t.id
   AND o.value_key <> ALL(ARRAY['never', 'rarely', 'partly', 'often', 'always']::text[]);
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'INT-02')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index, is_active)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord, true
  FROM target t, (VALUES
  ('never', 'Umuman mos emas', null, '{"R":-4}', '{"muhandis":-2,"agronoom":-2,"energetik":-2,"konchi":-2,"veterinar":-2,"murabbiy":-2,"meliorator":-2,"stomatolog":-2}', 0),
  ('rarely', 'Ko''pincha mos emas', null, '{"R":-2}', '{"muhandis":-1,"agronoom":-1,"energetik":-1,"konchi":-1,"veterinar":-1,"murabbiy":-1,"meliorator":-1,"stomatolog":-1}', 1),
  ('partly', 'Qisman mos', null, '{}', '{}', 2),
  ('often', 'Ko''pincha mos', null, '{"R":2}', '{"muhandis":1,"agronoom":1,"energetik":1,"konchi":1,"veterinar":1,"murabbiy":1,"meliorator":1,"stomatolog":1}', 3),
  ('always', 'To''liq mos', null, '{"R":4}', '{"muhandis":2,"agronoom":2,"energetik":2,"konchi":2,"veterinar":2,"murabbiy":2,"meliorator":2,"stomatolog":2}', 4)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO UPDATE SET
  label = EXCLUDED.label,
  icon = EXCLUDED.icon,
  domain_weights = EXCLUDED.domain_weights,
  career_weights = EXCLUDED.career_weights,
  order_index = EXCLUDED.order_index,
  is_active = true;

-- INT-03 · interests · single_select
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'INT-03', 'interests', 'single_select',
  'Boshqalarga yordam berish, ularni tushunish va biror narsani o‘rgatish men uchun muhim.', null, 3,
  1, null,
  '{}', true, true,
  '2026.4', null
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'INT-03')
UPDATE public.assessment_options o SET is_active = false
  FROM target t
 WHERE o.question_id = t.id
   AND o.value_key <> ALL(ARRAY['never', 'rarely', 'partly', 'often', 'always']::text[]);
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'INT-03')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index, is_active)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord, true
  FROM target t, (VALUES
  ('never', 'Umuman mos emas', null, '{"S":-4}', '{"o-qituvchi":-2,"psixolog":-2,"shifokor":-2,"hamshira":-2,"maktabgacha-tarbiyachi":-2,"logoped":-2,"murabbiy":-2}', 0),
  ('rarely', 'Ko''pincha mos emas', null, '{"S":-2}', '{"o-qituvchi":-1,"psixolog":-1,"shifokor":-1,"hamshira":-1,"maktabgacha-tarbiyachi":-1,"logoped":-1,"murabbiy":-1}', 1),
  ('partly', 'Qisman mos', null, '{}', '{}', 2),
  ('often', 'Ko''pincha mos', null, '{"S":2}', '{"o-qituvchi":1,"psixolog":1,"shifokor":1,"hamshira":1,"maktabgacha-tarbiyachi":1,"logoped":1,"murabbiy":1}', 3),
  ('always', 'To''liq mos', null, '{"S":4}', '{"o-qituvchi":2,"psixolog":2,"shifokor":2,"hamshira":2,"maktabgacha-tarbiyachi":2,"logoped":2,"murabbiy":2}', 4)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO UPDATE SET
  label = EXCLUDED.label,
  icon = EXCLUDED.icon,
  domain_weights = EXCLUDED.domain_weights,
  career_weights = EXCLUDED.career_weights,
  order_index = EXCLUDED.order_index,
  is_active = true;

-- INT-04 · interests · single_select
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'INT-04', 'interests', 'single_select',
  'G‘oyani boshqalarga ishontirish, jamoani boshqarish yoki o‘z ishimni tashkil qilish menga yoqadi.', null, 4,
  1, null,
  '{}', true, true,
  '2026.4', null
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'INT-04')
UPDATE public.assessment_options o SET is_active = false
  FROM target t
 WHERE o.question_id = t.id
   AND o.value_key <> ALL(ARRAY['never', 'rarely', 'partly', 'often', 'always']::text[]);
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'INT-04')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index, is_active)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord, true
  FROM target t, (VALUES
  ('never', 'Umuman mos emas', null, '{"E":-4}', '{"tadbirkor":-2,"yurist":-2,"iqtisodchi":-2,"marketolog":-2,"sayyohlik-mutaxassisi":-2,"moliyachi":-2}', 0),
  ('rarely', 'Ko''pincha mos emas', null, '{"E":-2}', '{"tadbirkor":-1,"yurist":-1,"iqtisodchi":-1,"marketolog":-1,"sayyohlik-mutaxassisi":-1,"moliyachi":-1}', 1),
  ('partly', 'Qisman mos', null, '{}', '{}', 2),
  ('often', 'Ko''pincha mos', null, '{"E":2}', '{"tadbirkor":1,"yurist":1,"iqtisodchi":1,"marketolog":1,"sayyohlik-mutaxassisi":1,"moliyachi":1}', 3),
  ('always', 'To''liq mos', null, '{"E":4}', '{"tadbirkor":2,"yurist":2,"iqtisodchi":2,"marketolog":2,"sayyohlik-mutaxassisi":2,"moliyachi":2}', 4)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO UPDATE SET
  label = EXCLUDED.label,
  icon = EXCLUDED.icon,
  domain_weights = EXCLUDED.domain_weights,
  career_weights = EXCLUDED.career_weights,
  order_index = EXCLUDED.order_index,
  is_active = true;

-- INT-05 · interests · single_select
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'INT-05', 'interests', 'single_select',
  'Tartib, aniq qoidalar va batafsil hujjatlashtirish bilan ishlash meni charchatmaydi.', null, 5,
  1, null,
  '{}', true, true,
  '2026.4', null
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'INT-05')
UPDATE public.assessment_options o SET is_active = false
  FROM target t
 WHERE o.question_id = t.id
   AND o.value_key <> ALL(ARRAY['never', 'rarely', 'partly', 'often', 'always']::text[]);
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'INT-05')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index, is_active)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord, true
  FROM target t, (VALUES
  ('never', 'Umuman mos emas', null, '{"C":-4}', '{"iqtisodchi":-2,"yurist":-2,"buxgalter":-2,"logist":-2}', 0),
  ('rarely', 'Ko''pincha mos emas', null, '{"C":-2}', '{"iqtisodchi":-1,"yurist":-1,"buxgalter":-1,"logist":-1}', 1),
  ('partly', 'Qisman mos', null, '{}', '{}', 2),
  ('often', 'Ko''pincha mos', null, '{"C":2}', '{"iqtisodchi":1,"yurist":1,"buxgalter":1,"logist":1}', 3),
  ('always', 'To''liq mos', null, '{"C":4}', '{"iqtisodchi":2,"yurist":2,"buxgalter":2,"logist":2}', 4)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO UPDATE SET
  label = EXCLUDED.label,
  icon = EXCLUDED.icon,
  domain_weights = EXCLUDED.domain_weights,
  career_weights = EXCLUDED.career_weights,
  order_index = EXCLUDED.order_index,
  is_active = true;

-- INT-06 · interests · single_select
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'INT-06', 'interests', 'single_select',
  'Rasm, musiqa, dizayn yoki yozuv orqali o‘zimni ifodalash menga muhim.', null, 6,
  1, null,
  '{}', true, true,
  '2026.4', null
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'INT-06')
UPDATE public.assessment_options o SET is_active = false
  FROM target t
 WHERE o.question_id = t.id
   AND o.value_key <> ALL(ARRAY['never', 'rarely', 'partly', 'often', 'always']::text[]);
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'INT-06')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index, is_active)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord, true
  FROM target t, (VALUES
  ('never', 'Umuman mos emas', null, '{"A":-4}', '{"dizayner":-2,"arxitektor":-2,"jurnalist":-2,"tarjimon":-2}', 0),
  ('rarely', 'Ko''pincha mos emas', null, '{"A":-2}', '{"dizayner":-1,"arxitektor":-1,"jurnalist":-1,"tarjimon":-1}', 1),
  ('partly', 'Qisman mos', null, '{}', '{}', 2),
  ('often', 'Ko''pincha mos', null, '{"A":2}', '{"dizayner":1,"arxitektor":1,"jurnalist":1,"tarjimon":1}', 3),
  ('always', 'To''liq mos', null, '{"A":4}', '{"dizayner":2,"arxitektor":2,"jurnalist":2,"tarjimon":2}', 4)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO UPDATE SET
  label = EXCLUDED.label,
  icon = EXCLUDED.icon,
  domain_weights = EXCLUDED.domain_weights,
  career_weights = EXCLUDED.career_weights,
  order_index = EXCLUDED.order_index,
  is_active = true;

-- INT-07 · interests · multi_select
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'INT-07', 'interests', 'multi_select',
  'Qaysi faoliyatlar sizni chindan ham qiziqtiradi?', 'Eng ko‘pi bilan 5 tani belgilang — keyinchalik ular ballga aylanadi.', 7,
  1, 5,
  '{}', true, true,
  '2026.4', null
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'INT-07')
UPDATE public.assessment_options o SET is_active = false
  FROM target t
 WHERE o.question_id = t.id
   AND o.value_key <> ALL(ARRAY['coding', 'research', 'drawing', 'helping', 'organizing', 'records', 'building', 'nature', 'performing', 'languages', 'sport', 'money']::text[]);
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'INT-07')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index, is_active)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord, true
  FROM target t, (VALUES
  ('coding', 'Dastur yozish yoki texnologiya bilan ishlash', '💻', '{"I":3,"R":1}', '{"dasturchi":3,"kiberxavfsizlik":1}', 0),
  ('research', 'Tajriba, tahlil va ilmiy izlanish', '🔬', '{"I":3}', '{"shifokor":2,"muhandis":1,"farmatsevt":1,"ekolog":1}', 1),
  ('drawing', 'Chizish, model yasash, vizual loyihalar', '🎨', '{"A":3}', '{"dizayner":2,"arxitektor":2,"jurnalist":1}', 2),
  ('helping', 'Yordam berish, ko‘ngillilik, g‘amxo‘rlik', '🤝', '{"S":3}', '{"psixolog":2,"o-qituvchi":2,"shifokor":1,"hamshira":2,"maktabgacha-tarbiyachi":1}', 3),
  ('organizing', 'Tadbir tashkil qilish, jamoani boshqarish', '📣', '{"E":3}', '{"tadbirkor":2,"yurist":1,"logist":2,"sayyohlik-mutaxassisi":1}', 4),
  ('records', 'Jadval, hisob va tartibli hujjat ishlari', '📊', '{"C":3}', '{"iqtisodchi":2,"buxgalter":3,"logist":1}', 5),
  ('building', 'Asbob bilan ishlash, qurish, ta’mirlash', '🔧', '{"R":3}', '{"muhandis":2,"agronoom":1,"energetik":1,"konchi":1,"meliorator":1}', 6),
  ('nature', 'Tabiat, o‘simlik va hayvonlar bilan ishlash', '🌱', '{"R":2,"S":1}', '{"agronoom":3,"shifokor":1,"veterinar":2,"ekolog":2}', 7),
  ('performing', 'Sahna, musiqa, konsert, ommaviy chiqish', '🎭', '{"A":2,"E":1}', '{"dizayner":1,"jurnalist":2,"marketolog":1,"sayyohlik-mutaxassisi":1}', 8),
  ('languages', 'Til o‘rganish va muloqot qilish', '🗣️', '{"S":2,"I":1}', '{"o-qituvchi":2,"yurist":1,"tarjimon":3,"sayyohlik-mutaxassisi":1}', 9),
  ('sport', 'Sport va jismoniy faoliyat', '⚽', '{"R":2}', '{"murabbiy":3,"hamshira":1}', 10),
  ('money', 'Biznes g‘oyasi bilan pul topish', '💰', '{"E":2,"C":1}', '{"tadbirkor":3,"iqtisodchi":1,"moliyachi":2,"marketolog":1}', 11)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO UPDATE SET
  label = EXCLUDED.label,
  icon = EXCLUDED.icon,
  domain_weights = EXCLUDED.domain_weights,
  career_weights = EXCLUDED.career_weights,
  order_index = EXCLUDED.order_index,
  is_active = true;

-- INT-08 · interests · multi_select
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'INT-08', 'interests', 'multi_select',
  'Qaysi mavzularda kitob o‘qish yoki video ko‘rishni yoqtirasiz?', null, 8,
  1, 4,
  '{}', true, true,
  '2026.4', null
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'INT-08')
UPDATE public.assessment_options o SET is_active = false
  FROM target t
 WHERE o.question_id = t.id
   AND o.value_key <> ALL(ARRAY['medicine', 'physics', 'it', 'psychology', 'art', 'business', 'law', 'education', 'agriculture', 'finance']::text[]);
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'INT-08')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index, is_active)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord, true
  FROM target t, (VALUES
  ('medicine', 'Tibbiyot, inson tanasi, salomatlik', null, '{"I":2,"S":1}', '{"shifokor":3,"hamshira":2,"farmatsevt":2,"stomatolog":2,"veterinar":1}', 0),
  ('physics', 'Fizika, kosmos, texnika prinsiplari', null, '{"I":3}', '{"muhandis":2,"dasturchi":1,"energetik":2,"konchi":1}', 1),
  ('it', 'IT, sun’iy intellekt, startaplar', null, '{"I":2,"R":1}', '{"dasturchi":3,"tadbirkor":1,"kiberxavfsizlik":2}', 2),
  ('psychology', 'Psixologiya, inson xatti-harakati', null, '{"S":2,"I":2}', '{"psixolog":3,"logoped":2,"hamshira":1}', 3),
  ('art', 'San’at, dizayn, arxitektura', null, '{"A":3}', '{"dizayner":2,"arxitektor":2,"jurnalist":1,"tarjimon":1}', 4),
  ('business', 'Biznes, iqtisodiyot, bozor', null, '{"E":2,"C":1}', '{"tadbirkor":2,"iqtisodchi":2,"marketolog":2,"buxgalter":1,"moliyachi":1}', 5),
  ('law', 'Qonun, huquq, adolat masalalari', null, '{"E":2,"C":2}', '{"yurist":3}', 6),
  ('education', 'Ta’lim metodlari, o‘qitish', null, '{"S":3}', '{"o-qituvchi":3,"maktabgacha-tarbiyachi":2,"logoped":1,"murabbiy":1}', 7),
  ('agriculture', 'Qishloq xo‘jaligi, ekologiya, oziq-ovqat', null, '{"R":2,"I":1}', '{"agronoom":3,"ekolog":3,"veterinar":2,"meliorator":2}', 8),
  ('finance', 'Moliya, bank, investitsiya', null, '{"C":3}', '{"iqtisodchi":3,"moliyachi":3,"buxgalter":2,"logist":1}', 9)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO UPDATE SET
  label = EXCLUDED.label,
  icon = EXCLUDED.icon,
  domain_weights = EXCLUDED.domain_weights,
  career_weights = EXCLUDED.career_weights,
  order_index = EXCLUDED.order_index,
  is_active = true;

-- INT-09 · interests · single_select
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'INT-09', 'interests', 'single_select',
  'Bo‘sh kuningizda ko‘pincha nima qilasiz?', null, 9,
  1, null,
  '{}', true, true,
  '2026.4', null
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'INT-09')
UPDATE public.assessment_options o SET is_active = false
  FROM target t
 WHERE o.question_id = t.id
   AND o.value_key <> ALL(ARRAY['build', 'explore', 'create', 'people', 'lead', 'order']::text[]);
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'INT-09')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index, is_active)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord, true
  FROM target t, (VALUES
  ('build', 'Biror narsani yasayman yoki ta’mirlayman', null, '{"R":2}', '{"muhandis":1,"agronoom":1,"energetik":1}', 0),
  ('explore', 'Savollarga javob izlayman, ma’lumot o‘qiyman', null, '{"I":2}', '{"shifokor":1,"ekolog":1,"dasturchi":1}', 1),
  ('create', 'Chizaman, montaj qilaman, ijod bilan shug‘ullanaman', null, '{"A":2}', '{"dizayner":2,"jurnalist":2,"tarjimon":1}', 2),
  ('people', 'Do‘stlar bilan suhbat, yordam, ko‘ngillilik', null, '{"S":2}', '{"psixolog":1,"o-qituvchi":1}', 3),
  ('lead', 'Loyiha, jamoa yoki sotuv bilan band bo‘laman', null, '{"E":2}', '{"tadbirkor":1,"marketolog":1}', 4),
  ('order', 'Rejalashtiraman, tartibga solaman, hisob-kitob qilaman', null, '{"C":2}', '{"iqtisodchi":1,"buxgalter":2,"logist":1}', 5)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO UPDATE SET
  label = EXCLUDED.label,
  icon = EXCLUDED.icon,
  domain_weights = EXCLUDED.domain_weights,
  career_weights = EXCLUDED.career_weights,
  order_index = EXCLUDED.order_index,
  is_active = true;

-- INT-10 · interests · multi_select
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'INT-10', 'interests', 'multi_select',
  'Kelajakdagi ish kuningiz qanday ko‘rinishi sizni xursand qiladi?', null, 10,
  1, 3,
  '{}', true, true,
  '2026.4', null
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'INT-10')
UPDATE public.assessment_options o SET is_active = false
  FROM target t
 WHERE o.question_id = t.id
   AND o.value_key <> ALL(ARRAY['hands', 'lab', 'studio', 'classroom', 'boardroom', 'office']::text[]);
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'INT-10')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index, is_active)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord, true
  FROM target t, (VALUES
  ('hands', 'Qo‘l ostida real narsa: mexanizm, qurilish, dala', null, '{"R":3}', '{"muhandis":2,"agronoom":2,"energetik":1,"konchi":1,"meliorator":1,"murabbiy":1,"veterinar":1}', 0),
  ('lab', 'Laboratoriya, tahlil, kasbiy izlanish', null, '{"I":3}', '{"shifokor":2,"dasturchi":1,"farmatsevt":2,"ekolog":1,"kiberxavfsizlik":1}', 1),
  ('studio', 'Ijodiy studio, loyiha va estetika', null, '{"A":3}', '{"dizayner":2,"arxitektor":2,"jurnalist":1,"tarjimon":1}', 2),
  ('classroom', 'Sinfxona, auditoriya, odamlar bilan muloqot', null, '{"S":3}', '{"o-qituvchi":2,"psixolog":2,"maktabgacha-tarbiyachi":2,"logoped":1,"hamshira":1}', 3),
  ('boardroom', 'Muzokara, kelishuv, mas’uliyat va qarorlar', null, '{"E":3}', '{"tadbirkor":2,"yurist":2,"marketolog":1,"moliyachi":1}', 4),
  ('office', 'Tartibli ofis: hisobot, tizim, aniqlik', null, '{"C":3}', '{"iqtisodchi":2,"buxgalter":3,"logist":2,"moliyachi":1}', 5)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO UPDATE SET
  label = EXCLUDED.label,
  icon = EXCLUDED.icon,
  domain_weights = EXCLUDED.domain_weights,
  career_weights = EXCLUDED.career_weights,
  order_index = EXCLUDED.order_index,
  is_active = true;

-- INT-11 · interests · single_select
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'INT-11', 'interests', 'single_select',
  'Murakkad muammoni yechishni oxirigacha davom ettirish meni zeriktirmaydi.', null, 11,
  1, null,
  '{}', true, true,
  '2026.4', null
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'INT-11')
UPDATE public.assessment_options o SET is_active = false
  FROM target t
 WHERE o.question_id = t.id
   AND o.value_key <> ALL(ARRAY['never', 'rarely', 'partly', 'often', 'always']::text[]);
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'INT-11')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index, is_active)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord, true
  FROM target t, (VALUES
  ('never', 'Umuman mos emas', null, '{"I":-4,"C":-2}', '{"dasturchi":-2,"shifokor":-2,"kiberxavfsizlik":-2,"farmatsevt":-2,"ekolog":-2}', 0),
  ('rarely', 'Ko''pincha mos emas', null, '{"I":-2,"C":-1}', '{"dasturchi":-1,"shifokor":-1,"kiberxavfsizlik":-1,"farmatsevt":-1,"ekolog":-1}', 1),
  ('partly', 'Qisman mos', null, '{}', '{}', 2),
  ('often', 'Ko''pincha mos', null, '{"I":2,"C":1}', '{"dasturchi":1,"shifokor":1,"kiberxavfsizlik":1,"farmatsevt":1,"ekolog":1}', 3),
  ('always', 'To''liq mos', null, '{"I":4,"C":2}', '{"dasturchi":2,"shifokor":2,"kiberxavfsizlik":2,"farmatsevt":2,"ekolog":2}', 4)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO UPDATE SET
  label = EXCLUDED.label,
  icon = EXCLUDED.icon,
  domain_weights = EXCLUDED.domain_weights,
  career_weights = EXCLUDED.career_weights,
  order_index = EXCLUDED.order_index,
  is_active = true;

-- INT-12 · interests · single_select
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'INT-12', 'interests', 'single_select',
  'Natija o‘z qo‘lim bilan tekshirib bo‘ladigan darajada aniq bo‘lsa, menga ma’qul.', null, 12,
  1, null,
  '{}', true, true,
  '2026.4', null
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'INT-12')
UPDATE public.assessment_options o SET is_active = false
  FROM target t
 WHERE o.question_id = t.id
   AND o.value_key <> ALL(ARRAY['never', 'rarely', 'partly', 'often', 'always']::text[]);
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'INT-12')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index, is_active)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord, true
  FROM target t, (VALUES
  ('never', 'Umuman mos emas', null, '{"R":-4,"C":-2}', '{"muhandis":-2,"agronoom":-2,"energetik":-2,"konchi":-2,"meliorator":-2,"veterinar":-2,"stomatolog":-2}', 0),
  ('rarely', 'Ko''pincha mos emas', null, '{"R":-2,"C":-1}', '{"muhandis":-1,"agronoom":-1,"energetik":-1,"konchi":-1,"meliorator":-1,"veterinar":-1,"stomatolog":-1}', 1),
  ('partly', 'Qisman mos', null, '{}', '{}', 2),
  ('often', 'Ko''pincha mos', null, '{"R":2,"C":1}', '{"muhandis":1,"agronoom":1,"energetik":1,"konchi":1,"meliorator":1,"veterinar":1,"stomatolog":1}', 3),
  ('always', 'To''liq mos', null, '{"R":4,"C":2}', '{"muhandis":2,"agronoom":2,"energetik":2,"konchi":2,"meliorator":2,"veterinar":2,"stomatolog":2}', 4)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO UPDATE SET
  label = EXCLUDED.label,
  icon = EXCLUDED.icon,
  domain_weights = EXCLUDED.domain_weights,
  career_weights = EXCLUDED.career_weights,
  order_index = EXCLUDED.order_index,
  is_active = true;

-- INT-13 · interests · single_select · shox
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'INT-13', 'interests', 'single_select',
  'Kompyuter bilan ishlashda sizni nimasi tortadi?', 'Bu savol faqat texnologiyaga qiziqishingiz bo‘lsa chiqadi — yo‘nalishni aniqroq o‘lchash uchun.', 13,
  1, null,
  '{}', false, true,
  '2026.4', '[{"when":"INT-07","options":["coding"]},{"when":"INT-08","options":["it"]}]'
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'INT-13')
UPDATE public.assessment_options o SET is_active = false
  FROM target t
 WHERE o.question_id = t.id
   AND o.value_key <> ALL(ARRAY['graphics', 'security', 'data', 'hardware', 'code']::text[]);
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'INT-13')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index, is_active)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord, true
  FROM target t, (VALUES
  ('graphics', 'Grafika, rasm va vizual dizayn', null, '{"A":3,"I":1}', '{"dizayner":3}', 0),
  ('security', 'Tarmoq, server va axborot xavfsizligi', null, '{"I":2,"C":2}', '{"dasturchi":2,"muhandis":1,"kiberxavfsizlik":3}', 1),
  ('data', 'Ma’lumot yig‘ish va tahlil qilish', null, '{"C":2,"I":2}', '{"iqtisodchi":2,"dasturchi":1,"buxgalter":2}', 2),
  ('hardware', 'Kompyuter yig‘ish, ta’mirlash, ustxona', null, '{"R":2,"I":1}', '{"muhandis":2,"energetik":2}', 3),
  ('code', 'Dastur yozish, kod va algoritmlar', null, '{"I":3}', '{"dasturchi":3}', 4)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO UPDATE SET
  label = EXCLUDED.label,
  icon = EXCLUDED.icon,
  domain_weights = EXCLUDED.domain_weights,
  career_weights = EXCLUDED.career_weights,
  order_index = EXCLUDED.order_index,
  is_active = true;

-- INT-14 · interests · single_select · shox
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'INT-14', 'interests', 'single_select',
  'Vizual ishda qaysi natija sizni ko‘proq quvontiradi?', null, 14,
  1, null,
  '{}', false, true,
  '2026.4', '[{"when":"INT-07","options":["drawing","performing"]},{"when":"INT-08","options":["art"]}]'
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'INT-14')
UPDATE public.assessment_options o SET is_active = false
  FROM target t
 WHERE o.question_id = t.id
   AND o.value_key <> ALL(ARRAY['ux', 'architecture', 'craft', 'illustration', 'brand']::text[]);
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'INT-14')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index, is_active)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord, true
  FROM target t, (VALUES
  ('ux', 'Ilova va sayt interfeysi (UX)', null, '{"A":2,"I":2}', '{"dizayner":2,"dasturchi":2}', 0),
  ('architecture', 'Bino va maket chizmalari', null, '{"A":2,"R":2}', '{"arxitektor":3}', 1),
  ('craft', 'Haykal, kulolchilik, amaliy san’at', null, '{"A":3,"R":1}', '{"dizayner":1,"arxitektor":1}', 2),
  ('illustration', 'Badiiy rasm, illyustratsiya', null, '{"A":3}', '{"dizayner":2,"jurnalist":1}', 3),
  ('brand', 'Logo, brend va uslub qoidalari', null, '{"A":2,"C":1}', '{"dizayner":3,"marketolog":2}', 4)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO UPDATE SET
  label = EXCLUDED.label,
  icon = EXCLUDED.icon,
  domain_weights = EXCLUDED.domain_weights,
  career_weights = EXCLUDED.career_weights,
  order_index = EXCLUDED.order_index,
  is_active = true;

-- INT-15 · interests · single_select · shox
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'INT-15', 'interests', 'single_select',
  'Yordam berishning qaysi ko‘rinishi sizga eng yaqin?', null, 15,
  1, null,
  '{}', false, true,
  '2026.4', '[{"when":"INT-07","options":["helping"]},{"when":"INT-08","options":["education","psychology"]}]'
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'INT-15')
UPDATE public.assessment_options o SET is_active = false
  FROM target t
 WHERE o.question_id = t.id
   AND o.value_key <> ALL(ARRAY['community', 'counsel', 'teach', 'care']::text[]);
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'INT-15')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index, is_active)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord, true
  FROM target t, (VALUES
  ('community', 'Ko‘ngillilar jamoasi bilan ijtimoiy ish', null, '{"S":2,"E":2}', '{"o-qituvchi":1,"tadbirkor":1,"hamshira":1}', 0),
  ('counsel', 'Birma-bir suhbat qilib muammoni tushunish', null, '{"S":3}', '{"psixolog":3,"logoped":1}', 1),
  ('teach', 'Biror narsani o‘rgatib, natijani ko‘rish', null, '{"S":3,"E":1}', '{"o-qituvchi":3,"maktabgacha-tarbiyachi":1,"murabbiy":1}', 2),
  ('care', 'Bemorning holatini kuzatish va davolash', null, '{"S":2,"I":2}', '{"shifokor":3,"hamshira":3}', 3)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO UPDATE SET
  label = EXCLUDED.label,
  icon = EXCLUDED.icon,
  domain_weights = EXCLUDED.domain_weights,
  career_weights = EXCLUDED.career_weights,
  order_index = EXCLUDED.order_index,
  is_active = true;

-- INT-16 · interests · single_select · shox
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'INT-16', 'interests', 'single_select',
  'Qo‘l bilan ishlashda qaysi muhit sizniki?', null, 16,
  1, null,
  '{}', false, true,
  '2026.4', '[{"when":"INT-07","options":["building","nature"]}]'
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'INT-16')
UPDATE public.assessment_options o SET is_active = false
  FROM target t
 WHERE o.question_id = t.id
   AND o.value_key <> ALL(ARRAY['mechanics', 'field', 'lab', 'construction']::text[]);
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'INT-16')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index, is_active)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord, true
  FROM target t, (VALUES
  ('mechanics', 'Mexanizm, asbob-uskuna va ta’mir', null, '{"R":3}', '{"muhandis":3,"energetik":2,"konchi":1}', 0),
  ('field', 'O‘simlik, hayvon va dalada ish', null, '{"R":2,"I":1}', '{"agronoom":3,"veterinar":2,"meliorator":2,"ekolog":1}', 1),
  ('lab', 'Laboratoriya tajribasi va o‘lchov', null, '{"I":2,"R":2}', '{"shifokor":1,"agronoom":1,"farmatsevt":2,"stomatolog":1,"veterinar":1}', 2),
  ('construction', 'Qurilish, konstruktsiya, chizma bo‘yicha ishlash', null, '{"R":3,"I":1}', '{"arxitektor":2,"muhandis":2,"konchi":1,"energetik":1}', 3)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO UPDATE SET
  label = EXCLUDED.label,
  icon = EXCLUDED.icon,
  domain_weights = EXCLUDED.domain_weights,
  career_weights = EXCLUDED.career_weights,
  order_index = EXCLUDED.order_index,
  is_active = true;

-- INT-17 · interests · multi_select · shox
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'INT-17', 'interests', 'multi_select',
  'Tibbiyotda sizni aynan nima jalb qiladi?', null, 17,
  1, 2,
  '{}', false, true,
  '2026.4', '[{"when":"INT-08","options":["medicine"]}]'
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'INT-17')
UPDATE public.assessment_options o SET is_active = false
  FROM target t
 WHERE o.question_id = t.id
   AND o.value_key <> ALL(ARRAY['drugs', 'prevent', 'children', 'patient', 'surgery']::text[]);
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'INT-17')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index, is_active)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord, true
  FROM target t, (VALUES
  ('drugs', 'Dori-darmon, kimyoviy tahlil', null, '{"I":2,"C":2}', '{"shifokor":1,"farmatsevt":3}', 0),
  ('prevent', 'Kasallikning oldini olish, gigiyena nazorati', null, '{"C":2,"I":1}', '{"shifokor":1,"hamshira":2,"ekolog":1}', 1),
  ('children', 'Bolalar va oilalar bilan ishlash', null, '{"S":3}', '{"shifokor":2,"maktabgacha-tarbiyachi":1,"veterinar":1}', 2),
  ('patient', 'Bemor bilan muloqot, tashhis qo‘yish', null, '{"S":3,"I":1}', '{"shifokor":2,"hamshira":2}', 3),
  ('surgery', 'Anatomija, jarrohlik aniqligi', null, '{"R":3,"I":2}', '{"shifokor":2,"stomatolog":2}', 4)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO UPDATE SET
  label = EXCLUDED.label,
  icon = EXCLUDED.icon,
  domain_weights = EXCLUDED.domain_weights,
  career_weights = EXCLUDED.career_weights,
  order_index = EXCLUDED.order_index,
  is_active = true;

-- INT-18 · interests · single_select · shox
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'INT-18', 'interests', 'single_select',
  'Psixologiyani qaysi tomoni qiziqtiradi?', null, 18,
  1, null,
  '{}', false, true,
  '2026.4', '[{"when":"INT-08","options":["psychology"]}]'
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'INT-18')
UPDATE public.assessment_options o SET is_active = false
  FROM target t
 WHERE o.question_id = t.id
   AND o.value_key <> ALL(ARRAY['hr', 'counseling', 'groups', 'research']::text[]);
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'INT-18')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index, is_active)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord, true
  FROM target t, (VALUES
  ('hr', 'Xodimlar tanlash va o‘quv markazi', null, '{"E":2,"S":2}', '{"psixolog":1,"tadbirkor":2}', 0),
  ('counseling', 'Individual konsultatsiya', null, '{"S":3,"I":1}', '{"psixolog":3,"logoped":1}', 1),
  ('groups', 'Guruh, jamoa va konfliktlar bilan ishlash', null, '{"S":2,"E":1}', '{"psixolog":2,"tadbirkor":1}', 2),
  ('research', 'Izlanish, diagnostika, metod yaratish', null, '{"I":3,"S":1}', '{"psixolog":2,"o-qituvchi":1,"ekolog":1}', 3)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO UPDATE SET
  label = EXCLUDED.label,
  icon = EXCLUDED.icon,
  domain_weights = EXCLUDED.domain_weights,
  career_weights = EXCLUDED.career_weights,
  order_index = EXCLUDED.order_index,
  is_active = true;

-- INT-19 · interests · single_select · shox
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'INT-19', 'interests', 'single_select',
  'Huquq sohasida qaysi rol sizga mos?', null, 19,
  1, null,
  '{}', false, true,
  '2026.4', '[{"when":"INT-08","options":["law"]}]'
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'INT-19')
UPDATE public.assessment_options o SET is_active = false
  FROM target t
 WHERE o.question_id = t.id
   AND o.value_key <> ALL(ARRAY['documents', 'investigation', 'rights', 'court']::text[]);
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'INT-19')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index, is_active)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord, true
  FROM target t, (VALUES
  ('documents', 'Shartnoma, hujjat va ichki nazorat', null, '{"C":3}', '{"yurist":3,"iqtisodchi":1,"buxgalter":2}', 0),
  ('investigation', 'Tergov, ekspertiza, dalil tahlili', null, '{"I":3,"C":1}', '{"yurist":2}', 1),
  ('rights', 'Huquqiy madaniyat, murojaatlar bilan ish', null, '{"S":2,"E":1}', '{"yurist":1,"o-qituvchi":1}', 2),
  ('court', 'Sudda himoya qilish, da’vo va muzokara', null, '{"E":3}', '{"yurist":3}', 3)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO UPDATE SET
  label = EXCLUDED.label,
  icon = EXCLUDED.icon,
  domain_weights = EXCLUDED.domain_weights,
  career_weights = EXCLUDED.career_weights,
  order_index = EXCLUDED.order_index,
  is_active = true;

-- INT-20 · interests · single_select · shox
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'INT-20', 'interests', 'single_select',
  'Biznes yoki moliyada qaysi ish sizni tortadi?', null, 20,
  1, null,
  '{}', false, true,
  '2026.4', '[{"when":"INT-08","options":["business","finance"]},{"when":"INT-07","options":["money","organizing"]}]'
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'INT-20')
UPDATE public.assessment_options o SET is_active = false
  FROM target t
 WHERE o.question_id = t.id
   AND o.value_key <> ALL(ARRAY['startup', 'operations', 'sales', 'finance']::text[]);
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'INT-20')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index, is_active)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord, true
  FROM target t, (VALUES
  ('startup', 'Yangi mahsulot yoki startap yaratish', null, '{"E":2,"A":1}', '{"tadbirkor":2,"dizayner":1,"marketolog":1}', 0),
  ('operations', 'Yetkazib berish, ombor, logistika', null, '{"C":2,"E":1}', '{"iqtisodchi":1,"tadbirkor":1,"logist":3}', 1),
  ('sales', 'Sotuv, muzokara, mijoz topish', null, '{"E":3}', '{"tadbirkor":3,"marketolog":2,"sayyohlik-mutaxassisi":1}', 2),
  ('finance', 'Moliyaviy hisobot, byudjet, soliq', null, '{"C":3,"I":1}', '{"iqtisodchi":3,"buxgalter":3,"moliyachi":3}', 3)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO UPDATE SET
  label = EXCLUDED.label,
  icon = EXCLUDED.icon,
  domain_weights = EXCLUDED.domain_weights,
  career_weights = EXCLUDED.career_weights,
  order_index = EXCLUDED.order_index,
  is_active = true;

-- INT-21 · interests · single_select · shox
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'INT-21', 'interests', 'single_select',
  'O‘qitishda o‘zingizni qaysi bosqichda yaxshiroq his qilasiz?', null, 21,
  1, null,
  '{}', false, true,
  '2026.4', '[{"when":"INT-08","options":["education"]}]'
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'INT-21')
UPDATE public.assessment_options o SET is_active = false
  FROM target t
 WHERE o.question_id = t.id
   AND o.value_key <> ALL(ARRAY['curriculum', 'little', 'school', 'content']::text[]);
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'INT-21')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index, is_active)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord, true
  FROM target t, (VALUES
  ('curriculum', 'Metodika, o‘quv dasturi tuzish', null, '{"S":2,"I":2}', '{"o-qituvchi":2,"logoped":1}', 0),
  ('little', 'Kichik yoshdagi bolalar bilan ishlash', null, '{"S":3}', '{"o-qituvchi":3,"maktabgacha-tarbiyachi":3,"logoped":2}', 1),
  ('school', 'Maktab yoki kollej darsi', null, '{"S":3,"I":1}', '{"o-qituvchi":3,"murabbiy":1}', 2),
  ('content', 'Dars materiali, video va kurs yaratish', null, '{"S":2,"A":2}', '{"o-qituvchi":2,"dizayner":1,"jurnalist":2}', 3)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO UPDATE SET
  label = EXCLUDED.label,
  icon = EXCLUDED.icon,
  domain_weights = EXCLUDED.domain_weights,
  career_weights = EXCLUDED.career_weights,
  order_index = EXCLUDED.order_index,
  is_active = true;

-- INT-22 · interests · single_select · shox
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'INT-22', 'interests', 'single_select',
  'Tadbir yoki jamoa ishida odatda qaysi yuk sizga tushadi?', null, 22,
  1, null,
  '{}', false, true,
  '2026.4', '[{"when":"INT-07","options":["organizing"]}]'
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'INT-22')
UPDATE public.assessment_options o SET is_active = false
  FROM target t
 WHERE o.question_id = t.id
   AND o.value_key <> ALL(ARRAY['mediator', 'admin', 'creative', 'lead']::text[]);
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'INT-22')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index, is_active)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord, true
  FROM target t, (VALUES
  ('mediator', 'Ziddiyatlarni yumshatib, hamkorlikni saqlash', null, '{"S":3}', '{"psixolog":2,"o-qituvchi":1,"logoped":1}', 0),
  ('admin', 'Byudjet, jadval va hujjatlarni yuritish', null, '{"C":3}', '{"iqtisodchi":2,"yurist":1,"buxgalter":2,"logist":1}', 1),
  ('creative', 'Sahna, dizayn va dastur g‘oyasi', null, '{"A":3}', '{"dizayner":2,"jurnalist":1,"marketolog":2}', 2),
  ('lead', 'Qaror qabul qilib, jamoani yurib borish', null, '{"E":3}', '{"tadbirkor":3,"marketolog":1}', 3)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO UPDATE SET
  label = EXCLUDED.label,
  icon = EXCLUDED.icon,
  domain_weights = EXCLUDED.domain_weights,
  career_weights = EXCLUDED.career_weights,
  order_index = EXCLUDED.order_index,
  is_active = true;

-- INT-23 · interests · single_select · shox
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'INT-23', 'interests', 'single_select',
  'Bularning qaysi biri sizni eng ko‘p qiziqtiradi?', 'Bitta aniq narsani tanlang — o‘xshash kasblar shu javobdan ajraladi.', 23,
  1, null,
  '{}', false, true,
  '2026.4', '[{"when":"INT-07","options":["nature","building","drawing","research","helping"]},{"when":"INT-16","options":["field","mechanics","construction","lab"]}]'
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'INT-23')
UPDATE public.assessment_options o SET is_active = false
  FROM target t
 WHERE o.question_id = t.id
   AND o.value_key <> ALL(ARRAY['animals', 'plants', 'energy', 'mining', 'water', 'text', 'visual']::text[]);
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'INT-23')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index, is_active)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord, true
  FROM target t, (VALUES
  ('animals', 'Jonivorlar, ularni davolash va parvarishi', null, '{"R":2,"S":1}', '{"veterinar":4,"shifokor":1,"agronoom":-2,"ekolog":-1}', 0),
  ('plants', 'O‘simliklar, urug‘ va hosil', null, '{"R":2,"I":1}', '{"agronoom":4,"ekolog":1,"veterinar":-2}', 1),
  ('energy', 'Elektr, tarmoq va energiya', null, '{"R":2,"I":1}', '{"energetik":4,"muhandis":-1}', 2),
  ('mining', 'Yer qatlamlari, qazishma va kon', null, '{"R":2,"C":1}', '{"konchi":4,"muhandis":1,"meliorator":-2}', 3),
  ('water', 'Sug‘orish, drenaj va yer islohatlari', null, '{"R":2,"I":1}', '{"meliorator":4,"agronoom":1,"konchi":-2}', 4),
  ('text', 'Matn, yangilik va publitsistika', null, '{"A":2,"I":1}', '{"jurnalist":4,"tarjimon":1,"dizayner":-2}', 5),
  ('visual', 'Rasm, rang va vizual kompozitsiya', null, '{"A":3}', '{"dizayner":4,"arxitektor":1,"marketolog":1,"jurnalist":-2}', 6)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO UPDATE SET
  label = EXCLUDED.label,
  icon = EXCLUDED.icon,
  domain_weights = EXCLUDED.domain_weights,
  career_weights = EXCLUDED.career_weights,
  order_index = EXCLUDED.order_index,
  is_active = true;

-- SUB-01 · school_subjects · multi_select
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'SUB-01', 'school_subjects', 'multi_select',
  'Qaysi fanlarni o‘qish sizga eng ko‘p zavq beradi?', null, 24,
  1, 4,
  '{}', true, true,
  '2026.4', null
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'SUB-01')
UPDATE public.assessment_options o SET is_active = false
  FROM target t
 WHERE o.question_id = t.id
   AND o.value_key <> ALL(ARRAY['matematika', 'fizika', 'informatika', 'biologiya', 'kimyo', 'geografiya', 'tarix', 'huquq', 'iqtisod', 'adabiyot', 'ingliz', 'sanat', 'musiqa', 'jb']::text[]);
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'SUB-01')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index, is_active)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord, true
  FROM target t, (VALUES
  ('matematika', 'Matematika', '➗', '{"I":3,"C":1}', '{"dasturchi":2,"muhandis":2,"iqtisodchi":2,"arxitektor":1,"buxgalter":1,"kiberxavfsizlik":1}', 0),
  ('fizika', 'Fizika', '⚛️', '{"I":3,"R":1}', '{"muhandis":3,"dasturchi":1,"energetik":2,"konchi":1}', 1),
  ('informatika', 'Informatika', '🖥️', '{"I":2,"R":1}', '{"dasturchi":3,"kiberxavfsizlik":2}', 2),
  ('biologiya', 'Biologiya', '🧬', '{"I":2,"S":1}', '{"shifokor":3,"agronoom":2,"psixolog":1,"veterinar":2,"ekolog":2,"farmatsevt":1,"hamshira":1}', 3),
  ('kimyo', 'Kimyo', '⚗️', '{"I":2,"C":1}', '{"shifokor":2,"agronoom":1,"farmatsevt":2,"konchi":1}', 4),
  ('geografiya', 'Geografiya', '🗺️', '{"R":1,"I":1}', '{"agronoom":2,"arxitektor":1,"ekolog":2,"sayyohlik-mutaxassisi":1,"meliorator":1,"konchi":1}', 5),
  ('tarix', 'Tarix', '📜', '{"I":1,"E":1}', '{"yurist":2,"o-qituvchi":1,"jurnalist":1}', 6),
  ('huquq', 'Huquqshunoslik asoslari', '⚖️', '{"E":2,"C":2}', '{"yurist":3}', 7),
  ('iqtisod', 'Iqtisodiyot', '📈', '{"C":2,"E":1}', '{"iqtisodchi":3,"tadbirkor":1,"buxgalter":2,"moliyachi":2}', 8),
  ('adabiyot', 'Ona tili va adabiyot', '📖', '{"A":2,"S":1}', '{"o-qituvchi":1,"psixolog":1,"yurist":1,"jurnalist":2,"tarjimon":1}', 9),
  ('ingliz', 'Ingliz tili', '🇬🇧', '{"S":1,"A":1}', '{"dasturchi":1,"o-qituvchi":2,"tarjimon":3,"sayyohlik-mutaxassisi":1}', 10),
  ('sanat', 'San’at va chizmachilik', '🎨', '{"A":3}', '{"dizayner":3,"arxitektor":2}', 11),
  ('musiqa', 'Musiqa', '🎵', '{"A":3}', '{"dizayner":1}', 12),
  ('jb', 'Jismoniy tarbiya', '🏃', '{"R":2}', '{"murabbiy":3}', 13)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO UPDATE SET
  label = EXCLUDED.label,
  icon = EXCLUDED.icon,
  domain_weights = EXCLUDED.domain_weights,
  career_weights = EXCLUDED.career_weights,
  order_index = EXCLUDED.order_index,
  is_active = true;

-- SUB-02 · school_subjects · single_select
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'SUB-02', 'school_subjects', 'single_select',
  'Qaysi fanda o‘zingizni eng kuchli his qilasiz?', null, 25,
  1, null,
  '{}', true, true,
  '2026.4', null
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'SUB-02')
UPDATE public.assessment_options o SET is_active = false
  FROM target t
 WHERE o.question_id = t.id
   AND o.value_key <> ALL(ARRAY['matematika', 'fizika', 'biologiya', 'informatika', 'til', 'ijtimoiy', 'sanat']::text[]);
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'SUB-02')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index, is_active)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord, true
  FROM target t, (VALUES
  ('matematika', 'Matematika', null, '{"I":2,"C":1}', '{"dasturchi":2,"muhandis":2,"iqtisodchi":1,"buxgalter":1}', 0),
  ('fizika', 'Fizika', null, '{"I":3}', '{"muhandis":3,"energetik":2,"konchi":1}', 1),
  ('biologiya', 'Biologiya', null, '{"I":2,"S":1}', '{"shifokor":3,"agronoom":2,"veterinar":2,"farmatsevt":1,"ekolog":1}', 2),
  ('informatika', 'Informatika', null, '{"I":2,"R":1}', '{"dasturchi":3,"kiberxavfsizlik":2}', 3),
  ('til', 'Ona tili / adabiyot / tillar', null, '{"A":2,"S":1}', '{"o-qituvchi":2,"yurist":1,"tarjimon":3,"jurnalist":2}', 4),
  ('ijtimoiy', 'Tarix, huquq, iqtisodiyot', null, '{"E":2,"C":1}', '{"yurist":2,"iqtisodchi":2,"buxgalter":1,"sayyohlik-mutaxassisi":1}', 5),
  ('sanat', 'San’at, musiqa, dizayn', null, '{"A":3}', '{"dizayner":2,"arxitektor":2}', 6)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO UPDATE SET
  label = EXCLUDED.label,
  icon = EXCLUDED.icon,
  domain_weights = EXCLUDED.domain_weights,
  career_weights = EXCLUDED.career_weights,
  order_index = EXCLUDED.order_index,
  is_active = true;

-- SUB-03 · school_subjects · multi_select
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'SUB-03', 'school_subjects', 'multi_select',
  'Qaysi fanlarni kuchaytirmoqchisiz?', null, 26,
  1, 3,
  '{}', false, true,
  '2026.4', null
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'SUB-03')
UPDATE public.assessment_options o SET is_active = false
  FROM target t
 WHERE o.question_id = t.id
   AND o.value_key <> ALL(ARRAY['matematika', 'fizika', 'biologiya', 'kimyo', 'informatika', 'ingliz', 'huquq', 'chizma']::text[]);
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'SUB-03')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index, is_active)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord, true
  FROM target t, (VALUES
  ('matematika', 'Matematika', null, '{"I":1,"C":1}', '{"dasturchi":1,"muhandis":1,"iqtisodchi":1}', 0),
  ('fizika', 'Fizika', null, '{"I":1,"R":1}', '{"muhandis":1}', 1),
  ('biologiya', 'Biologiya', null, '{"I":1}', '{"shifokor":1,"agronoom":1,"veterinar":1}', 2),
  ('kimyo', 'Kimyo', null, '{"I":1,"C":1}', '{"shifokor":1,"farmatsevt":2}', 3),
  ('informatika', 'Informatika', null, '{"I":1,"R":1}', '{"dasturchi":2,"kiberxavfsizlik":1}', 4),
  ('ingliz', 'Ingliz tili', null, '{"S":1,"I":1}', '{"o-qituvchi":1,"dasturchi":1,"tarjimon":2}', 5),
  ('huquq', 'Huquq', null, '{"E":1,"C":1}', '{"yurist":2}', 6),
  ('chizma', 'Chizmachilik', null, '{"A":1,"R":1}', '{"arxitektor":2,"dizayner":1}', 7)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO UPDATE SET
  label = EXCLUDED.label,
  icon = EXCLUDED.icon,
  domain_weights = EXCLUDED.domain_weights,
  career_weights = EXCLUDED.career_weights,
  order_index = EXCLUDED.order_index,
  is_active = true;

-- SUB-04 · school_subjects · slider
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'SUB-04', 'school_subjects', 'slider',
  'Hozirgi o‘rtacha bahoyingiz taxminan qancha?', 'Bu ball karyera matritsasiga kirmaydi — faqat tavsiya va reja sifatini yaxshilaydi.', 27,
  0, null,
  '{"min":2,"max":5,"step":0.5,"minLabel":"2 (zaif)","maxLabel":"5 (alo)"}', true, true,
  '2026.4', null
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;

-- SUB-05 · school_subjects · single_select
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'SUB-05', 'school_subjects', 'single_select',
  'Mavzuni qanday usulda o‘rganish sizga yaxshiroq mos?', null, 28,
  1, null,
  '{}', true, true,
  '2026.4', null
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'SUB-05')
UPDATE public.assessment_options o SET is_active = false
  FROM target t
 WHERE o.question_id = t.id
   AND o.value_key <> ALL(ARRAY['practice', 'theory', 'visual', 'together', 'structured']::text[]);
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'SUB-05')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index, is_active)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord, true
  FROM target t, (VALUES
  ('practice', 'Qo‘lab sinab, tajribada o‘rganish', null, '{"R":2}', '{"muhandis":1,"agronoom":1,"murabbiy":1,"stomatolog":1,"veterinar":1}', 0),
  ('theory', 'Nazariyani chuqur o‘qib, tahlil qilish', null, '{"I":2}', '{"shifokor":1,"dasturchi":1,"farmatsevt":1,"ekolog":1}', 1),
  ('visual', 'Vizual sxema, chizma va ijodiy usulda', null, '{"A":2}', '{"arxitektor":1,"dizayner":1}', 2),
  ('together', 'Guruhda muhokama qilib, bir-birimizdan', null, '{"S":2}', '{"o-qituvchi":1,"psixolog":1}', 3),
  ('structured', 'Qadam-baqadam yo‘riqnoma va mashq bilan', null, '{"C":2}', '{"iqtisodchi":1,"yurist":1,"buxgalter":2}', 4)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO UPDATE SET
  label = EXCLUDED.label,
  icon = EXCLUDED.icon,
  domain_weights = EXCLUDED.domain_weights,
  career_weights = EXCLUDED.career_weights,
  order_index = EXCLUDED.order_index,
  is_active = true;

-- SUB-06 · school_subjects · multi_select
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'SUB-06', 'school_subjects', 'multi_select',
  'Maktabdan tashqari hozircha nimaga vaqt sarflaysiz?', null, 29,
  1, 4,
  '{}', false, true,
  '2026.4', null
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'SUB-06')
UPDATE public.assessment_options o SET is_active = false
  FROM target t
 WHERE o.question_id = t.id
   AND o.value_key <> ALL(ARRAY['kurs_it', 'olimpiada', 'til', 'sport', 'musiqai', 'volunteer', 'ish', 'reading']::text[]);
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'SUB-06')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index, is_active)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord, true
  FROM target t, (VALUES
  ('kurs_it', 'IT/dasturlash kurslari', null, '{"I":2,"R":1}', '{"dasturchi":3,"kiberxavfsizlik":2}', 0),
  ('olimpiada', 'Fan olimpiadalariga tayyorgarlik', null, '{"I":3}', '{"shifokor":1,"muhandis":1,"o-qituvchi":1,"farmatsevt":1}', 1),
  ('til', 'Til kurslari (IELTS va h.k.)', null, '{"S":1,"I":1}', '{"o-qituvchi":2,"tarjimon":3,"sayyohlik-mutaxassisi":1}', 2),
  ('sport', 'Sport togaragi', null, '{"R":2}', '{"murabbiy":3}', 3),
  ('musiqai', 'Musiqa, rassomlik, sahna', null, '{"A":3}', '{"dizayner":1,"jurnalist":1}', 4),
  ('volunteer', 'Ko‘ngillilik, ijtimoiy loyihalar', null, '{"S":3}', '{"psixolog":1,"o-qituvchi":1,"shifokor":1,"hamshira":2,"maktabgacha-tarbiyachi":1,"ekolog":1}', 5),
  ('ish', 'Ish, sotuv yoki kichik biznes', null, '{"E":2,"C":1}', '{"tadbirkor":3,"iqtisodchi":1,"marketolog":2,"logist":1}', 6),
  ('reading', 'Mustaqil o''qish, podcast, ma’ruza', null, '{"I":2}', '{"jurnalist":2,"tarjimon":1}', 7)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO UPDATE SET
  label = EXCLUDED.label,
  icon = EXCLUDED.icon,
  domain_weights = EXCLUDED.domain_weights,
  career_weights = EXCLUDED.career_weights,
  order_index = EXCLUDED.order_index,
  is_active = true;

-- SUB-07 · school_subjects · single_select · shox
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'SUB-07', 'school_subjects', 'single_select',
  'Informatika darsida sizga aynan nima qiziq?', null, 30,
  1, null,
  '{}', false, true,
  '2026.4', '[{"when":"SUB-01","options":["informatika"]},{"when":"SUB-02","options":["informatika"]}]'
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'SUB-07')
UPDATE public.assessment_options o SET is_active = false
  FROM target t
 WHERE o.question_id = t.id
   AND o.value_key <> ALL(ARRAY['network', 'data', 'programming', 'visual']::text[]);
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'SUB-07')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index, is_active)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord, true
  FROM target t, (VALUES
  ('network', 'Kompyuter yig‘ish, tarmoq ulash', null, '{"R":2,"I":1}', '{"muhandis":2,"kiberxavfsizlik":2,"energetik":1}', 0),
  ('data', 'Ma’lumotlarni tartibga solish, jadval', null, '{"C":2,"I":1}', '{"iqtisodchi":2,"buxgalter":2,"logist":1}', 1),
  ('programming', 'Dastur yozish va masala yechish', null, '{"I":3}', '{"dasturchi":3,"kiberxavfsizlik":1}', 2),
  ('visual', 'Sayt va rasm-tasarvuyi yaratish', null, '{"A":2,"I":1}', '{"dizayner":2}', 3)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO UPDATE SET
  label = EXCLUDED.label,
  icon = EXCLUDED.icon,
  domain_weights = EXCLUDED.domain_weights,
  career_weights = EXCLUDED.career_weights,
  order_index = EXCLUDED.order_index,
  is_active = true;

-- SUB-08 · school_subjects · single_select · shox
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'SUB-08', 'school_subjects', 'single_select',
  'Biologiya sizga nimasi bilan qiziq?', null, 31,
  1, null,
  '{}', false, true,
  '2026.4', '[{"when":"SUB-01","options":["biologiya"]},{"when":"SUB-02","options":["biologiya"]}]'
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'SUB-08')
UPDATE public.assessment_options o SET is_active = false
  FROM target t
 WHERE o.question_id = t.id
   AND o.value_key <> ALL(ARRAY['teaching', 'human', 'nature', 'micro']::text[]);
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'SUB-08')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index, is_active)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord, true
  FROM target t, (VALUES
  ('teaching', 'O‘qitish va ma’ruza qilish', null, '{"S":2,"I":1}', '{"o-qituvchi":2,"maktabgacha-tarbiyachi":1}', 0),
  ('human', 'Inson tanasi va kasalliklar', null, '{"I":2,"S":2}', '{"shifokor":3,"hamshira":2,"stomatolog":1}', 1),
  ('nature', 'O''simlik, hayvon va ekologiya', null, '{"R":2,"I":1}', '{"agronoom":3,"veterinar":2,"ekolog":3}', 2),
  ('micro', 'Hujayra, genetika, mikroskop', null, '{"I":3}', '{"shifokor":1,"agronoom":1,"farmatsevt":2}', 3)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO UPDATE SET
  label = EXCLUDED.label,
  icon = EXCLUDED.icon,
  domain_weights = EXCLUDED.domain_weights,
  career_weights = EXCLUDED.career_weights,
  order_index = EXCLUDED.order_index,
  is_active = true;

-- SUB-09 · school_subjects · single_select · shox
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'SUB-09', 'school_subjects', 'single_select',
  'Matematika sizga qaysi maqsadda kerak bo‘ladi?', null, 32,
  1, null,
  '{}', false, true,
  '2026.4', '[{"when":"SUB-01","options":["matematika"]},{"when":"SUB-02","options":["matematika"]}]'
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'SUB-09')
UPDATE public.assessment_options o SET is_active = false
  FROM target t
 WHERE o.question_id = t.id
   AND o.value_key <> ALL(ARRAY['engineering', 'finance', 'proportion', 'logic']::text[]);
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'SUB-09')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index, is_active)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord, true
  FROM target t, (VALUES
  ('engineering', 'Konstruksiya, mexanika hisoblari', null, '{"R":2,"I":2}', '{"muhandis":3,"arxitektor":1,"energetik":1,"konchi":1,"meliorator":1}', 0),
  ('finance', 'Hisob-kitob, byudjet, statistika', null, '{"C":3}', '{"iqtisodchi":3,"buxgalter":3,"moliyachi":2}', 1),
  ('proportion', 'Proporsiya, o‘lcham va kompozitsiya', null, '{"A":2,"I":1}', '{"arxitektor":2,"dizayner":1}', 2),
  ('logic', 'Mantiq, algoritmlar va kod yozish', null, '{"I":3}', '{"dasturchi":3,"kiberxavfsizlik":1}', 3)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO UPDATE SET
  label = EXCLUDED.label,
  icon = EXCLUDED.icon,
  domain_weights = EXCLUDED.domain_weights,
  career_weights = EXCLUDED.career_weights,
  order_index = EXCLUDED.order_index,
  is_active = true;

-- SUB-10 · school_subjects · single_select · shox
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'SUB-10', 'school_subjects', 'single_select',
  'Texnikani qaysi ko‘rinishi sizga yaqin?', null, 33,
  1, null,
  '{}', false, true,
  '2026.4', '[{"when":"SUB-01","options":["fizika"]},{"when":"SUB-02","options":["fizika"]}]'
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'SUB-10')
UPDATE public.assessment_options o SET is_active = false
  FROM target t
 WHERE o.question_id = t.id
   AND o.value_key <> ALL(ARRAY['energy', 'structures', 'electronics', 'mechanics']::text[]);
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'SUB-10')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index, is_active)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord, true
  FROM target t, (VALUES
  ('energy', 'Energetika, quyosh va yel', null, '{"I":2,"A":1}', '{"muhandis":2,"energetik":3,"ekolog":1}', 0),
  ('structures', 'Bino, inshoot va geometriya', null, '{"R":2,"A":2}', '{"arxitektor":3}', 1),
  ('electronics', 'Elektr, elektronika, sxemalar', null, '{"R":2,"I":2}', '{"muhandis":3,"kiberxavfsizlik":1,"energetik":1}', 2),
  ('mechanics', 'Mexanizm, dvigatel, detallar', null, '{"R":3}', '{"muhandis":3,"konchi":1}', 3)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO UPDATE SET
  label = EXCLUDED.label,
  icon = EXCLUDED.icon,
  domain_weights = EXCLUDED.domain_weights,
  career_weights = EXCLUDED.career_weights,
  order_index = EXCLUDED.order_index,
  is_active = true;

-- SUB-11 · school_subjects · single_select · shox
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'SUB-11', 'school_subjects', 'single_select',
  'Til va matn bilan qanday ishni yoqtirasiz?', null, 34,
  1, null,
  '{}', false, true,
  '2026.4', '[{"when":"SUB-01","options":["adabiyot","ingliz","musiqa"]},{"when":"INT-07","options":["languages"]}]'
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'SUB-11')
UPDATE public.assessment_options o SET is_active = false
  FROM target t
 WHERE o.question_id = t.id
   AND o.value_key <> ALL(ARRAY['formal', 'translate', 'teach', 'writing']::text[]);
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'SUB-11')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index, is_active)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord, true
  FROM target t, (VALUES
  ('formal', 'Rasmiy xat, hujjat va qoidaga rioya', null, '{"C":2}', '{"yurist":2,"buxgalter":1}', 0),
  ('translate', 'Tarjima qilish, ikki til o‘rtasida ishlash', null, '{"A":2,"I":1}', '{"o-qituvchi":1,"yurist":1,"tarjimon":3}', 1),
  ('teach', 'Tilni o‘rgatish', null, '{"S":3}', '{"o-qituvchi":3,"tarjimon":1}', 2),
  ('writing', 'Matn yozish, reporting, publikatsiya', null, '{"A":2,"E":1}', '{"o-qituvchi":1,"jurnalist":3}', 3)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO UPDATE SET
  label = EXCLUDED.label,
  icon = EXCLUDED.icon,
  domain_weights = EXCLUDED.domain_weights,
  career_weights = EXCLUDED.career_weights,
  order_index = EXCLUDED.order_index,
  is_active = true;

-- SKI-01 · skills · multi_select
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'SKI-01', 'skills', 'multi_select',
  'Hozircha qaysi ko‘nikmalaringiz kuchli?', null, 35,
  1, 5,
  '{}', true, true,
  '2026.4', null
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'SKI-01')
UPDATE public.assessment_options o SET is_active = false
  FROM target t
 WHERE o.question_id = t.id
   AND o.value_key <> ALL(ARRAY['logic', 'writing', 'speaking', 'team', 'lead', 'visual', 'tech', 'empathy', 'hands', 'research', 'details', 'numbers']::text[]);
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'SKI-01')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index, is_active)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord, true
  FROM target t, (VALUES
  ('logic', 'Mantiqiy va matematik fikrlash', null, '{"I":2,"C":1}', '{"dasturchi":2,"muhandis":2,"iqtisodchi":1,"kiberxavfsizlik":1}', 0),
  ('writing', 'Yozma nutq, matn tuzish', null, '{"A":1,"I":1}', '{"yurist":2,"o-qituvchi":1,"jurnalist":3,"tarjimon":1}', 1),
  ('speaking', 'Ommaviy nutq, ishontirish', null, '{"E":2,"S":1}', '{"yurist":2,"tadbirkor":2,"o-qituvchi":1,"jurnalist":1,"marketolog":1,"sayyohlik-mutaxassisi":1}', 2),
  ('team', 'Jamoada ishlash', null, '{"S":2}', '{"o-qituvchi":1,"psixolog":1,"maktabgacha-tarbiyachi":1,"hamshira":1,"sayyohlik-mutaxassisi":1}', 3),
  ('lead', 'Loyihani boshqarish', null, '{"E":3,"C":1}', '{"tadbirkor":2,"muhandis":1,"marketolog":1,"logist":1}', 4),
  ('visual', 'Vizal tasavvur, kompozitsiya', null, '{"A":3}', '{"dizayner":3,"arxitektor":3}', 5),
  ('tech', 'Texnik asbob va dasturlarni o‘zlashtirish', null, '{"R":2,"I":1}', '{"muhandis":2,"dasturchi":1,"energetik":1,"kiberxavfsizlik":1}', 6),
  ('empathy', 'Odamlarni tushunish, sabr bilan tinglash', null, '{"S":3}', '{"psixolog":3,"shifokor":2,"hamshira":2,"maktabgacha-tarbiyachi":1,"logoped":1}', 7),
  ('hands', 'Qo''l mehnati, aniqlik bilan ishlash', null, '{"R":3}', '{"muhandis":1,"agronoom":2,"veterinar":1,"murabbiy":1,"stomatolog":1}', 8),
  ('research', 'Ma’lumot izlash va tekshirish', null, '{"I":3}', '{"shifokor":2,"yurist":1,"ekolog":1,"farmatsevt":1,"jurnalist":1}', 9),
  ('details', 'Tafsilotlarga e’tibor, tekshirib chiqish', null, '{"C":3}', '{"iqtisodchi":2,"yurist":1,"buxgalter":3,"logist":1,"farmatsevt":1}', 10),
  ('numbers', 'Tez hisob-kitob, moliyaviy fikrlash', null, '{"C":2,"I":1}', '{"iqtisodchi":3,"buxgalter":3,"moliyachi":2}', 11)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO UPDATE SET
  label = EXCLUDED.label,
  icon = EXCLUDED.icon,
  domain_weights = EXCLUDED.domain_weights,
  career_weights = EXCLUDED.career_weights,
  order_index = EXCLUDED.order_index,
  is_active = true;

-- SKI-02 · skills · single_select
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'SKI-02', 'skills', 'single_select',
  'Birgina narsani tanlash kerak bo‘lsa, kuchli tomoningiz qaysi?', null, 36,
  1, null,
  '{}', true, true,
  '2026.4', null
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'SKI-02')
UPDATE public.assessment_options o SET is_active = false
  FROM target t
 WHERE o.question_id = t.id
   AND o.value_key <> ALL(ARRAY['analyze', 'craft', 'design', 'support', 'decide', 'systematize']::text[]);
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'SKI-02')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index, is_active)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord, true
  FROM target t, (VALUES
  ('analyze', 'Tahlil qilish va tushunish', null, '{"I":3}', '{"shifokor":1,"dasturchi":1,"farmatsevt":1,"ekolog":1}', 0),
  ('craft', 'Qo‘lim bilan aniq narsa yaratish', null, '{"R":3}', '{"muhandis":2,"agronoom":1,"konchi":1,"veterinar":1,"murabbiy":1}', 1),
  ('design', 'G‘oyani chiroyli ko‘rinishga keltirish', null, '{"A":3}', '{"dizayner":2,"arxitektor":2}', 2),
  ('support', 'Odamlarga yordam berish', null, '{"S":3}', '{"psixolog":2,"o-qituvchi":2,"hamshira":3,"maktabgacha-tarbiyachi":1,"logoped":1}', 3),
  ('decide', 'Qaror qabul qilish va boshqarish', null, '{"E":3}', '{"tadbirkor":2,"yurist":1,"moliyachi":1,"sayyohlik-mutaxassisi":1}', 4),
  ('systematize', 'Tizim va tartib o‘rnatish', null, '{"C":3}', '{"iqtisodchi":2,"buxgalter":3,"logist":2}', 5)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO UPDATE SET
  label = EXCLUDED.label,
  icon = EXCLUDED.icon,
  domain_weights = EXCLUDED.domain_weights,
  career_weights = EXCLUDED.career_weights,
  order_index = EXCLUDED.order_index,
  is_active = true;

-- SKI-03 · skills · single_select
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'SKI-03', 'skills', 'single_select',
  'Atrofdagilar menga tez-tez maslahat so‘rab murojaat qiladi.', null, 37,
  1, null,
  '{}', true, true,
  '2026.4', null
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'SKI-03')
UPDATE public.assessment_options o SET is_active = false
  FROM target t
 WHERE o.question_id = t.id
   AND o.value_key <> ALL(ARRAY['never', 'rarely', 'partly', 'often', 'always']::text[]);
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'SKI-03')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index, is_active)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord, true
  FROM target t, (VALUES
  ('never', 'Umuman mos emas', null, '{"S":-4,"E":-2}', '{"psixolog":-2,"o-qituvchi":-2,"hamshira":-2,"logoped":-2,"maktabgacha-tarbiyachi":-2}', 0),
  ('rarely', 'Ko''pincha mos emas', null, '{"S":-2,"E":-1}', '{"psixolog":-1,"o-qituvchi":-1,"hamshira":-1,"logoped":-1,"maktabgacha-tarbiyachi":-1}', 1),
  ('partly', 'Qisman mos', null, '{}', '{}', 2),
  ('often', 'Ko''pincha mos', null, '{"S":2,"E":1}', '{"psixolog":1,"o-qituvchi":1,"hamshira":1,"logoped":1,"maktabgacha-tarbiyachi":1}', 3),
  ('always', 'To''liq mos', null, '{"S":4,"E":2}', '{"psixolog":2,"o-qituvchi":2,"hamshira":2,"logoped":2,"maktabgacha-tarbiyachi":2}', 4)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO UPDATE SET
  label = EXCLUDED.label,
  icon = EXCLUDED.icon,
  domain_weights = EXCLUDED.domain_weights,
  career_weights = EXCLUDED.career_weights,
  order_index = EXCLUDED.order_index,
  is_active = true;

-- SKI-04 · skills · single_select
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'SKI-04', 'skills', 'single_select',
  'Yangi dastur yoki asbobni qo‘llanmasiz o‘zim o‘rganib olaman.', null, 38,
  1, null,
  '{}', true, true,
  '2026.4', null
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'SKI-04')
UPDATE public.assessment_options o SET is_active = false
  FROM target t
 WHERE o.question_id = t.id
   AND o.value_key <> ALL(ARRAY['never', 'rarely', 'partly', 'often', 'always']::text[]);
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'SKI-04')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index, is_active)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord, true
  FROM target t, (VALUES
  ('never', 'Umuman mos emas', null, '{"I":-4,"R":-2}', '{"dasturchi":-4,"muhandis":-2,"kiberxavfsizlik":-4,"energetik":-2}', 0),
  ('rarely', 'Ko''pincha mos emas', null, '{"I":-2,"R":-1}', '{"dasturchi":-2,"muhandis":-1,"kiberxavfsizlik":-2,"energetik":-1}', 1),
  ('partly', 'Qisman mos', null, '{}', '{}', 2),
  ('often', 'Ko''pincha mos', null, '{"I":2,"R":1}', '{"dasturchi":2,"muhandis":1,"kiberxavfsizlik":2,"energetik":1}', 3),
  ('always', 'To''liq mos', null, '{"I":4,"R":2}', '{"dasturchi":4,"muhandis":2,"kiberxavfsizlik":4,"energetik":2}', 4)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO UPDATE SET
  label = EXCLUDED.label,
  icon = EXCLUDED.icon,
  domain_weights = EXCLUDED.domain_weights,
  career_weights = EXCLUDED.career_weights,
  order_index = EXCLUDED.order_index,
  is_active = true;

-- SKI-05 · skills · single_select
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'SKI-05', 'skills', 'single_select',
  'Atrofdagi tartibsizlik menga xalaqit beradi — tertibli ish joyi muhim.', null, 39,
  1, null,
  '{}', true, true,
  '2026.4', null
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'SKI-05')
UPDATE public.assessment_options o SET is_active = false
  FROM target t
 WHERE o.question_id = t.id
   AND o.value_key <> ALL(ARRAY['never', 'rarely', 'partly', 'often', 'always']::text[]);
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'SKI-05')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index, is_active)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord, true
  FROM target t, (VALUES
  ('never', 'Umuman mos emas', null, '{"C":-4}', '{"buxgalter":-2,"logist":-2,"iqtisodchi":-2}', 0),
  ('rarely', 'Ko''pincha mos emas', null, '{"C":-2}', '{"buxgalter":-1,"logist":-1,"iqtisodchi":-1}', 1),
  ('partly', 'Qisman mos', null, '{}', '{}', 2),
  ('often', 'Ko''pincha mos', null, '{"C":2}', '{"buxgalter":1,"logist":1,"iqtisodchi":1}', 3),
  ('always', 'To''liq mos', null, '{"C":4}', '{"buxgalter":2,"logist":2,"iqtisodchi":2}', 4)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO UPDATE SET
  label = EXCLUDED.label,
  icon = EXCLUDED.icon,
  domain_weights = EXCLUDED.domain_weights,
  career_weights = EXCLUDED.career_weights,
  order_index = EXCLUDED.order_index,
  is_active = true;

-- SKI-06 · skills · single_select
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'SKI-06', 'skills', 'single_select',
  'Qo‘limdan chiqqan real narsa (yasalgan, o‘stirilgan, tuzilgan) meni xursand qiladi.', null, 40,
  1, null,
  '{}', true, true,
  '2026.4', null
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'SKI-06')
UPDATE public.assessment_options o SET is_active = false
  FROM target t
 WHERE o.question_id = t.id
   AND o.value_key <> ALL(ARRAY['never', 'rarely', 'partly', 'often', 'always']::text[]);
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'SKI-06')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index, is_active)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord, true
  FROM target t, (VALUES
  ('never', 'Umuman mos emas', null, '{"R":-4,"A":-2}', '{"agronoom":-2,"muhandis":-2,"veterinar":-2,"meliorator":-2,"murabbiy":-2}', 0),
  ('rarely', 'Ko''pincha mos emas', null, '{"R":-2,"A":-1}', '{"agronoom":-1,"muhandis":-1,"veterinar":-1,"meliorator":-1,"murabbiy":-1}', 1),
  ('partly', 'Qisman mos', null, '{}', '{}', 2),
  ('often', 'Ko''pincha mos', null, '{"R":2,"A":1}', '{"agronoom":1,"muhandis":1,"veterinar":1,"meliorator":1,"murabbiy":1}', 3),
  ('always', 'To''liq mos', null, '{"R":4,"A":2}', '{"agronoom":2,"muhandis":2,"veterinar":2,"meliorator":2,"murabbiy":2}', 4)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO UPDATE SET
  label = EXCLUDED.label,
  icon = EXCLUDED.icon,
  domain_weights = EXCLUDED.domain_weights,
  career_weights = EXCLUDED.career_weights,
  order_index = EXCLUDED.order_index,
  is_active = true;

-- SKI-07 · skills · multi_select
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'SKI-07', 'skills', 'multi_select',
  'Keyingi 3 yilda qaysi ko‘nikmani rivojlantirmoqchisiz?', null, 41,
  1, 3,
  '{}', true, true,
  '2026.4', null
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'SKI-07')
UPDATE public.assessment_options o SET is_active = false
  FROM target t
 WHERE o.question_id = t.id
   AND o.value_key <> ALL(ARRAY['code', 'design', 'medicine', 'teaching', 'law', 'business', 'engineering', 'agriculture', 'psychology']::text[]);
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'SKI-07')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index, is_active)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord, true
  FROM target t, (VALUES
  ('code', 'Dasturlash va ma’lumotlar tahlili', null, '{"I":2}', '{"dasturchi":3,"kiberxavfsizlik":2}', 0),
  ('design', 'Dizayn, 3D modellashtirish', null, '{"A":2,"R":1}', '{"dizayner":2,"arxitektor":2,"marketolog":1,"jurnalist":1}', 1),
  ('medicine', 'Klinik ko‘nikmalar, bemor bilan ishlash', null, '{"S":2,"I":1}', '{"shifokor":3,"hamshira":3,"stomatolog":2,"farmatsevt":1,"veterinar":1}', 2),
  ('teaching', 'O‘qitish metodikasi', null, '{"S":2,"E":1}', '{"o-qituvchi":3,"maktabgacha-tarbiyachi":2,"logoped":1,"murabbiy":1}', 3),
  ('law', 'Hujjat, kelishuv, huquqiy tahlil', null, '{"C":2,"E":1}', '{"yurist":3,"buxgalter":1}', 4),
  ('business', 'Sotuv, moliya, liderlik', null, '{"E":3}', '{"tadbirkor":3,"iqtisodchi":1,"moliyachi":2,"marketolog":2}', 5),
  ('engineering', 'Loyihalash, konstruktorlik', null, '{"I":1,"R":2}', '{"muhandis":3,"energetik":2,"konchi":2,"meliorator":2,"arxitektor":1}', 6),
  ('agriculture', 'Agrotexnologiya, urug''chilik, fermerlik', null, '{"R":2,"I":1}', '{"agronoom":3,"veterinar":2,"ekolog":2,"meliorator":1}', 7),
  ('psychology', 'Konsultatsiya, psixologik amaliyot', null, '{"S":3}', '{"psixolog":3,"logoped":2,"maktabgacha-tarbiyachi":1}', 8)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO UPDATE SET
  label = EXCLUDED.label,
  icon = EXCLUDED.icon,
  domain_weights = EXCLUDED.domain_weights,
  career_weights = EXCLUDED.career_weights,
  order_index = EXCLUDED.order_index,
  is_active = true;

-- SKI-08 · skills · slider
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'SKI-08', 'skills', 'slider',
  'Ingliz tili darajangizni baholang.', null, 42,
  0, null,
  '{"min":0,"max":5,"step":1,"minLabel":"Umuman bilmayman","maxLabel":"Erkin muloqot","effect":{"domains":{"I":1,"S":1},"careers":{"dasturchi":1,"o-qituvchi":1,"tarjimon":2,"sayyohlik-mutaxassisi":1}}}', false, true,
  '2026.4', null
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;

-- SKI-09 · skills · multi_select · shox
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'SKI-09', 'skills', 'multi_select',
  'Vizual dasturlardan birortasida ishlaganmisiz?', 'Tajriba ballni oshirmaydi — qaysi yo‘nalishda davom etishni aniqlash uchun so‘ralmoqda.', 43,
  1, 3,
  '{}', false, true,
  '2026.4', '[{"when":"SKI-01","options":["visual"]},{"when":"INT-07","options":["drawing"]}]'
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'SKI-09')
UPDATE public.assessment_options o SET is_active = false
  FROM target t
 WHERE o.question_id = t.id
   AND o.value_key <> ALL(ARRAY['adobe', 'cad', 'paper', 'none', 'figma']::text[]);
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'SKI-09')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index, is_active)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord, true
  FROM target t, (VALUES
  ('adobe', 'Photoshop, Illustrator, Premiere', null, '{"A":3}', '{"dizayner":3,"jurnalist":1,"marketolog":2}', 0),
  ('cad', 'AutoCAD, SketchUp, 3D modellashtirish', null, '{"A":2,"R":2}', '{"arxitektor":3,"muhandis":1,"energetik":1,"meliorator":1}', 1),
  ('paper', 'Qog‘ozda, qo‘lda chizaman', null, '{"A":3}', '{"dizayner":1,"arxitektor":1}', 2),
  ('none', 'Hali hech birini sinab ko‘rmadim', null, '{"A":1}', '{}', 3),
  ('figma', 'Figma yoki interfeys muharriri', null, '{"A":2,"I":1}', '{"dizayner":2,"dasturchi":1,"marketolog":1}', 4)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO UPDATE SET
  label = EXCLUDED.label,
  icon = EXCLUDED.icon,
  domain_weights = EXCLUDED.domain_weights,
  career_weights = EXCLUDED.career_weights,
  order_index = EXCLUDED.order_index,
  is_active = true;

-- SKI-10 · skills · single_select · shox
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'SKI-10', 'skills', 'single_select',
  'Dasturlash bo‘yicha hozirgi holatingiz qanday?', null, 44,
  1, null,
  '{}', false, true,
  '2026.4', '[{"when":"SKI-01","options":["logic"]},{"when":"SKI-07","options":["code"]}]'
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'SKI-10')
UPDATE public.assessment_options o SET is_active = false
  FROM target t
 WHERE o.question_id = t.id
   AND o.value_key <> ALL(ARRAY['starting', 'visual', 'advanced', 'basic']::text[]);
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'SKI-10')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index, is_active)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord, true
  FROM target t, (VALUES
  ('starting', 'O‘rganishni boshladim, hali boshidaman', null, '{"I":1,"R":1}', '{"dasturchi":1}', 0),
  ('visual', 'Kod emas, vizual tomoni qiziqtiradi', null, '{"A":2}', '{"dizayner":2}', 1),
  ('advanced', 'Bir tilda yozib, loyiha qila olaman', null, '{"I":3}', '{"dasturchi":3,"kiberxavfsizlik":1}', 2),
  ('basic', 'Boshlang‘ich darajada mashq qildim', null, '{"I":2}', '{"dasturchi":2}', 3)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO UPDATE SET
  label = EXCLUDED.label,
  icon = EXCLUDED.icon,
  domain_weights = EXCLUDED.domain_weights,
  career_weights = EXCLUDED.career_weights,
  order_index = EXCLUDED.order_index,
  is_active = true;

-- SKI-11 · skills · single_select · shox
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'SKI-11', 'skills', 'single_select',
  'Odamlar bilan qanday vaziyatda o‘zingizni erkin his qilasiz?', null, 45,
  1, null,
  '{}', false, true,
  '2026.4', '[{"when":"SKI-01","options":["empathy"]},{"when":"INT-07","options":["helping"]}]'
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'SKI-11')
UPDATE public.assessment_options o SET is_active = false
  FROM target t
 WHERE o.question_id = t.id
   AND o.value_key <> ALL(ARRAY['mobilize', 'difficult', 'explain', 'conflict']::text[]);
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'SKI-11')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index, is_active)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord, true
  FROM target t, (VALUES
  ('mobilize', 'Guruhni bir maqsadga yo‘naltirish', null, '{"E":3}', '{"tadbirkor":2,"murabbiy":2,"sayyohlik-mutaxassisi":1}', 0),
  ('difficult', 'Og‘riqli yoki qiyin suhbatni tinch olib borish', null, '{"S":3}', '{"psixolog":3,"shifokor":1,"hamshira":2,"logoped":1}', 1),
  ('explain', 'Yangi adamga biror narsani tushuntirish', null, '{"S":3,"A":1}', '{"o-qituvchi":3,"logoped":2,"maktabgacha-tarbiyachi":1}', 2),
  ('conflict', 'Nizoni hal qilib, haqiqatni isbotlash', null, '{"E":2,"C":2}', '{"yurist":2}', 3)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO UPDATE SET
  label = EXCLUDED.label,
  icon = EXCLUDED.icon,
  domain_weights = EXCLUDED.domain_weights,
  career_weights = EXCLUDED.career_weights,
  order_index = EXCLUDED.order_index,
  is_active = true;

-- SKI-12 · skills · single_select · shox
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'SKI-12', 'skills', 'single_select',
  'Qaysi asbob bilan ishlash sizga zavq beradi?', null, 46,
  1, null,
  '{}', false, true,
  '2026.4', '[{"when":"SKI-01","options":["hands","tech"]}]'
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'SKI-12')
UPDATE public.assessment_options o SET is_active = false
  FROM target t
 WHERE o.question_id = t.id
   AND o.value_key <> ALL(ARRAY['drafting', 'lab', 'spreadsheet', 'tools']::text[]);
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'SKI-12')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index, is_active)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord, true
  FROM target t, (VALUES
  ('drafting', 'Chizg‘ich, kulonchik, planher', null, '{"A":2,"R":1}', '{"arxitektor":3,"dizayner":1}', 0),
  ('lab', 'Mikroskop, o‘lchov asbobi, laboratoriya', null, '{"I":3}', '{"shifokor":2,"agronoom":1,"farmatsevt":2,"veterinar":1,"ekolog":1}', 1),
  ('spreadsheet', 'Jadval, kalkulyator, hisobot', null, '{"C":3}', '{"iqtisodchi":3,"buxgalter":3,"logist":1}', 2),
  ('tools', 'Otvertka, payvand, qurilish asbobi', null, '{"R":3}', '{"muhandis":3,"agronoom":1,"energetik":2,"konchi":2,"meliorator":1}', 3)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO UPDATE SET
  label = EXCLUDED.label,
  icon = EXCLUDED.icon,
  domain_weights = EXCLUDED.domain_weights,
  career_weights = EXCLUDED.career_weights,
  order_index = EXCLUDED.order_index,
  is_active = true;

-- WOR-01 · work_style · single_select
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'WOR-01', 'work_style', 'single_select',
  'Qaysi ish muhiti sizga eng qulay?', null, 47,
  1, null,
  '{}', true, true,
  '2026.4', null
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'WOR-01')
UPDATE public.assessment_options o SET is_active = false
  FROM target t
 WHERE o.question_id = t.id
   AND o.value_key <> ALL(ARRAY['field', 'lab', 'studio', 'people', 'mobile', 'office']::text[]);
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'WOR-01')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index, is_active)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord, true
  FROM target t, (VALUES
  ('field', 'Dala, ustaxona yoki ochiq joy', null, '{"R":3}', '{"agronoom":2,"muhandis":1,"meliorator":2,"konchi":2,"ekolog":1,"murabbiy":1}', 0),
  ('lab', 'Laboratoriya yoki ilmiy markaz', null, '{"I":3}', '{"shifokor":2,"dasturchi":1,"farmatsevt":2,"ekolog":1}', 1),
  ('studio', 'Ijodiy studio yoki erkin masofaviy ish', null, '{"A":3}', '{"dizayner":2,"arxitektor":2,"jurnalist":1}', 2),
  ('people', 'Sinfxona, klinik yoki jamoa orasida', null, '{"S":3}', '{"o-qituvchi":2,"psixolog":2,"shifokor":1,"hamshira":2,"maktabgacha-tarbiyachi":2,"logoped":1}', 3),
  ('mobile', 'Ziyorat, muzokara, har xil joyda uchrashuv', null, '{"E":3}', '{"yurist":1,"tadbirkor":2,"logist":2,"sayyohlik-mutaxassisi":2}', 4),
  ('office', 'Barqaror ofis, aniq tizim ichida', null, '{"C":3}', '{"iqtisodchi":2,"buxgalter":2,"logist":1}', 5)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO UPDATE SET
  label = EXCLUDED.label,
  icon = EXCLUDED.icon,
  domain_weights = EXCLUDED.domain_weights,
  career_weights = EXCLUDED.career_weights,
  order_index = EXCLUDED.order_index,
  is_active = true;

-- WOR-02 · work_style · single_select
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'WOR-02', 'work_style', 'single_select',
  'Vazifa qanday qo‘yilishini xohlaysiz?', null, 48,
  1, null,
  '{}', true, true,
  '2026.4', null
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'WOR-02')
UPDATE public.assessment_options o SET is_active = false
  FROM target t
 WHERE o.question_id = t.id
   AND o.value_key <> ALL(ARRAY['clear', 'goal', 'free', 'team']::text[]);
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'WOR-02')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index, is_active)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord, true
  FROM target t, (VALUES
  ('clear', 'Aniq yo‘riqnoma va belgilangan qadamlar bilan', null, '{"C":3,"R":1}', '{"iqtisodchi":1,"yurist":1,"buxgalter":2,"logist":1}', 0),
  ('goal', 'Maqsad aytilsin, yo‘lini o‘zim topsin', null, '{"I":2,"A":1}', '{"dasturchi":2,"muhandis":1,"kiberxavfsizlik":1}', 1),
  ('free', 'To‘liq erkinlik — mavzuni o‘zim tanlayman', null, '{"A":3,"E":1}', '{"dizayner":2,"tadbirkor":1,"jurnalist":1}', 2),
  ('team', 'Jamoa bilan kelishib, birga rejalashtiramiz', null, '{"S":3}', '{"o-qituvchi":1,"psixolog":1,"maktabgacha-tarbiyachi":1}', 3)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO UPDATE SET
  label = EXCLUDED.label,
  icon = EXCLUDED.icon,
  domain_weights = EXCLUDED.domain_weights,
  career_weights = EXCLUDED.career_weights,
  order_index = EXCLUDED.order_index,
  is_active = true;

-- WOR-03 · work_style · single_select
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'WOR-03', 'work_style', 'single_select',
  'Ish sur’ati bo‘yicha qaysi biri sizga mos?', null, 49,
  1, null,
  '{}', true, true,
  '2026.4', null
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'WOR-03')
UPDATE public.assessment_options o SET is_active = false
  FROM target t
 WHERE o.question_id = t.id
   AND o.value_key <> ALL(ARRAY['steady', 'deep', 'fast', 'social']::text[]);
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'WOR-03')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index, is_active)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord, true
  FROM target t, (VALUES
  ('steady', 'Barqaror, bir maromda, reja bo‘yicha', null, '{"C":2,"R":1}', '{"iqtisodchi":1,"agronoom":1,"buxgalter":2,"meliorator":1}', 0),
  ('deep', 'O‘z tempimda, chuqurlashib', null, '{"I":2}', '{"dasturchi":1,"shifokor":1,"farmatsevt":1,"ekolog":1}', 1),
  ('fast', 'Tez, o‘zgaruvchan, bir necha ish parallel', null, '{"E":2,"A":1}', '{"tadbirkor":2,"logist":1,"marketolog":1,"sayyohlik-mutaxassisi":1}', 2),
  ('social', 'Odamlar bilan, muloqot ritmida', null, '{"S":2}', '{"o-qituvchi":1,"psixolog":1,"sayyohlik-mutaxassisi":2,"hamshira":1}', 3)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO UPDATE SET
  label = EXCLUDED.label,
  icon = EXCLUDED.icon,
  domain_weights = EXCLUDED.domain_weights,
  career_weights = EXCLUDED.career_weights,
  order_index = EXCLUDED.order_index,
  is_active = true;

-- WOR-04 · work_style · single_select
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'WOR-04', 'work_style', 'single_select',
  'Kun davomida odamlar bilan aloqa qanday bo‘lishini xohlaysiz?', null, 50,
  1, null,
  '{}', true, true,
  '2026.4', null
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'WOR-04')
UPDATE public.assessment_options o SET is_active = false
  FROM target t
 WHERE o.question_id = t.id
   AND o.value_key <> ALL(ARRAY['alone', 'constant', 'many', 'balanced']::text[]);
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'WOR-04')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index, is_active)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord, true
  FROM target t, (VALUES
  ('alone', 'Kam — asosan o‘zim ishlayman', null, '{"I":2,"R":1}', '{"dasturchi":1,"buxgalter":1}', 0),
  ('constant', 'Doimiy — odamlar bilan ishlash asosiy qism', null, '{"S":2}', '{"psixolog":2,"o-qituvchi":2,"hamshira":2,"sayyohlik-mutaxassisi":2,"maktabgacha-tarbiyachi":1}', 1),
  ('many', 'Ko‘p — uchrashuv, muzokara, auditoriya', null, '{"E":2}', '{"yurist":2,"tadbirkor":2,"marketolog":2,"jurnalist":2}', 2),
  ('balanced', 'O‘rtacha, asosan jamoa ichida', null, '{"C":2,"A":1}', '{"iqtisodchi":1,"buxgalter":1,"logist":1}', 3)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO UPDATE SET
  label = EXCLUDED.label,
  icon = EXCLUDED.icon,
  domain_weights = EXCLUDED.domain_weights,
  career_weights = EXCLUDED.career_weights,
  order_index = EXCLUDED.order_index,
  is_active = true;

-- WOR-05 · work_style · single_select
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'WOR-05', 'work_style', 'single_select',
  'Qanday mas’uliyat sizni bosim ostida qoldirmaydi?', null, 51,
  1, null,
  '{}', true, true,
  '2026.4', null
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'WOR-05')
UPDATE public.assessment_options o SET is_active = false
  FROM target t
 WHERE o.question_id = t.id
   AND o.value_key <> ALL(ARRAY['self', 'team', 'others', 'serious']::text[]);
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'WOR-05')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index, is_active)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord, true
  FROM target t, (VALUES
  ('self', 'Faqat o‘z natijam uchun javob beraman', null, '{"I":2,"C":1}', '{"dasturchi":1,"murabbiy":1}', 0),
  ('team', 'Jamoaning umumiy natijasi', null, '{"S":2,"R":1}', '{"o-qituvchi":1,"agronoom":1,"logist":1,"energetik":1}', 1),
  ('others', 'Boshqalar natijasi va qarorlari uchun ham', null, '{"E":3}', '{"tadbirkor":2,"yurist":1,"moliyachi":2,"marketolog":1}', 2),
  ('serious', 'Bemor/o‘quvchi taqdiri kabi jiddiy javobgarlik', null, '{"S":2,"I":1}', '{"shifokor":2,"psixolog":1,"hamshira":2,"stomatolog":1,"veterinar":1}', 3)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO UPDATE SET
  label = EXCLUDED.label,
  icon = EXCLUDED.icon,
  domain_weights = EXCLUDED.domain_weights,
  career_weights = EXCLUDED.career_weights,
  order_index = EXCLUDED.order_index,
  is_active = true;

-- WOR-06 · work_style · single_select
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'WOR-06', 'work_style', 'single_select',
  'Menga vazifani oxiriga yetkazish uchun aniq muddat kerak.', null, 52,
  1, null,
  '{}', true, true,
  '2026.4', null
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'WOR-06')
UPDATE public.assessment_options o SET is_active = false
  FROM target t
 WHERE o.question_id = t.id
   AND o.value_key <> ALL(ARRAY['never', 'rarely', 'partly', 'often', 'always']::text[]);
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'WOR-06')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index, is_active)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord, true
  FROM target t, (VALUES
  ('never', 'Umuman mos emas', null, '{"C":-4,"E":-2}', '{}', 0),
  ('rarely', 'Ko''pincha mos emas', null, '{"C":-2,"E":-1}', '{}', 1),
  ('partly', 'Qisman mos', null, '{}', '{}', 2),
  ('often', 'Ko''pincha mos', null, '{"C":2,"E":1}', '{}', 3),
  ('always', 'To''liq mos', null, '{"C":4,"E":2}', '{}', 4)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO UPDATE SET
  label = EXCLUDED.label,
  icon = EXCLUDED.icon,
  domain_weights = EXCLUDED.domain_weights,
  career_weights = EXCLUDED.career_weights,
  order_index = EXCLUDED.order_index,
  is_active = true;

-- WOR-07 · work_style · single_select
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'WOR-07', 'work_style', 'single_select',
  'Noaniq vaziyatda tez qaror qabul qilish menga oson.', null, 53,
  1, null,
  '{}', true, true,
  '2026.4', null
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'WOR-07')
UPDATE public.assessment_options o SET is_active = false
  FROM target t
 WHERE o.question_id = t.id
   AND o.value_key <> ALL(ARRAY['never', 'rarely', 'partly', 'often', 'always']::text[]);
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'WOR-07')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index, is_active)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord, true
  FROM target t, (VALUES
  ('never', 'Umuman mos emas', null, '{"E":-4,"R":-2}', '{"tadbirkor":-2,"yurist":-2}', 0),
  ('rarely', 'Ko''pincha mos emas', null, '{"E":-2,"R":-1}', '{"tadbirkor":-1,"yurist":-1}', 1),
  ('partly', 'Qisman mos', null, '{}', '{}', 2),
  ('often', 'Ko''pincha mos', null, '{"E":2,"R":1}', '{"tadbirkor":1,"yurist":1}', 3),
  ('always', 'To''liq mos', null, '{"E":4,"R":2}', '{"tadbirkor":2,"yurist":2}', 4)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO UPDATE SET
  label = EXCLUDED.label,
  icon = EXCLUDED.icon,
  domain_weights = EXCLUDED.domain_weights,
  career_weights = EXCLUDED.career_weights,
  order_index = EXCLUDED.order_index,
  is_active = true;

-- WOR-08 · work_style · single_select
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'WOR-08', 'work_style', 'single_select',
  'Qaysi turdagi baho sizni rag’batlantiradi?', null, 54,
  1, null,
  '{}', true, true,
  '2026.4', null
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'WOR-08')
UPDATE public.assessment_options o SET is_active = false
  FROM target t
 WHERE o.question_id = t.id
   AND o.value_key <> ALL(ARRAY['praise', 'critique', 'numbers', 'growth']::text[]);
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'WOR-08')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index, is_active)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord, true
  FROM target t, (VALUES
  ('praise', 'Ishim yuqori baholanishi va e’tirof etilishi', null, '{"A":2,"S":1}', '{"dizayner":1,"jurnalist":1,"marketolog":1}', 0),
  ('critique', 'Aniq tanqid va nima yaxshilanishini aytish', null, '{"I":2,"R":1}', '{}', 1),
  ('numbers', 'Raqam va statistik natija', null, '{"C":3}', '{"iqtisodchi":2,"buxgalter":2,"logist":1}', 2),
  ('growth', 'Jamoa yutug‘i va o‘sish darajasi', null, '{"E":2}', '{"tadbirkor":2}', 3)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO UPDATE SET
  label = EXCLUDED.label,
  icon = EXCLUDED.icon,
  domain_weights = EXCLUDED.domain_weights,
  career_weights = EXCLUDED.career_weights,
  order_index = EXCLUDED.order_index,
  is_active = true;

-- WOR-09 · work_style · single_select · shox
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'WOR-09', 'work_style', 'single_select',
  'Ishni oxiriga yetkazishda sizga nima yordam beradi?', null, 55,
  1, null,
  '{}', false, true,
  '2026.4', '[{"when":"INT-07","options":["coding","records","organizing"]}]'
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'WOR-09')
UPDATE public.assessment_options o SET is_active = false
  FROM target t
 WHERE o.question_id = t.id
   AND o.value_key <> ALL(ARRAY['sync', 'inspiration', 'checklist', 'prototype']::text[]);
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'WOR-09')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index, is_active)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord, true
  FROM target t, (VALUES
  ('sync', 'Jamoa bilan tez kelishib olish', null, '{"E":2,"S":1}', '{"tadbirkor":2}', 0),
  ('inspiration', 'Ilhom kelganda, erkin rejimda', null, '{"A":2}', '{"dizayner":2}', 1),
  ('checklist', 'Belgilangan bosqichlar va tekshiruv ro‘yxati', null, '{"C":3}', '{"iqtisodchi":2,"yurist":1,"buxgalter":2,"logist":2}', 2),
  ('prototype', 'Ishlayotgan namuna — sinab ko‘rish', null, '{"I":2,"R":1}', '{"dasturchi":2,"muhandis":2,"energetik":1}', 3)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO UPDATE SET
  label = EXCLUDED.label,
  icon = EXCLUDED.icon,
  domain_weights = EXCLUDED.domain_weights,
  career_weights = EXCLUDED.career_weights,
  order_index = EXCLUDED.order_index,
  is_active = true;

-- WOR-10 · work_style · single_select · shox
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'WOR-10', 'work_style', 'single_select',
  'Qanday ish sizni eng ko‘p charchatadi?', null, 56,
  1, null,
  '{}', false, true,
  '2026.4', '[{"when":"WOR-01","options":["lab","studio","people","office"]}]'
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'WOR-10')
UPDATE public.assessment_options o SET is_active = false
  FROM target t
 WHERE o.question_id = t.id
   AND o.value_key <> ALL(ARRAY['vague', 'routine', 'interrupt', 'isolation']::text[]);
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'WOR-10')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index, is_active)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord, true
  FROM target t, (VALUES
  ('vague', 'Natijani o‘lchab bo‘lmaydigan xomaki vaziyat', null, '{"E":2,"C":1}', '{"muhandis":1}', 0),
  ('routine', 'Takroriy, ijodsiz tartiblash ishi', null, '{"A":2}', '{"dizayner":1}', 1),
  ('interrupt', 'Tez-tez joyidan ko‘tarib turadigan muloqot', null, '{"I":2}', '{"shifokor":1}', 2),
  ('isolation', 'Uzoq vaqt yolg‘iz, jim o‘tirish', null, '{"S":2}', '{"psixolog":1}', 3)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO UPDATE SET
  label = EXCLUDED.label,
  icon = EXCLUDED.icon,
  domain_weights = EXCLUDED.domain_weights,
  career_weights = EXCLUDED.career_weights,
  order_index = EXCLUDED.order_index,
  is_active = true;

-- GOA-01 · goals · multi_select
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'GOA-01', 'goals', 'multi_select',
  'Ishdan asosiy kutganingiz nima?', null, 57,
  1, 3,
  '{}', true, true,
  '2026.4', null
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'GOA-01')
UPDATE public.assessment_options o SET is_active = false
  FROM target t
 WHERE o.question_id = t.id
   AND o.value_key <> ALL(ARRAY['stable', 'meaning', 'creative', 'influence', 'growth', 'money', 'balance']::text[]);
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'GOA-01')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index, is_active)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord, true
  FROM target t, (VALUES
  ('stable', 'Barqaror daromad va kafolat', null, '{"C":2}', '{"iqtisodchi":1,"buxgalter":2,"energetik":1}', 0),
  ('meaning', 'Ma’nosi bor ish, foyda', null, '{"S":2,"I":1}', '{"shifokor":2,"o-qituvchi":2,"psixolog":1,"hamshira":2,"maktabgacha-tarbiyachi":1,"veterinar":1,"ekolog":1}', 1),
  ('creative', 'Ijodiy erkinlik', null, '{"A":3}', '{"dizayner":2,"arxitektor":2,"jurnalist":2}', 2),
  ('influence', 'Ta’sir, nufuz, rahbarlik', null, '{"E":3}', '{"tadbirkor":2,"yurist":1,"marketolog":1,"sayyohlik-mutaxassisi":1}', 3),
  ('growth', 'Doim o‘sish va yangi bilim', null, '{"I":2}', '{"dasturchi":2,"kiberxavfsizlik":1}', 4),
  ('money', 'Yuqori daromad', null, '{"E":1,"C":1}', '{"tadbirkor":1,"iqtisodchi":1,"moliyachi":2}', 5),
  ('balance', 'Oilaviy va shaxsiy vaqt muvozanati', null, '{"S":1,"C":1}', '{"hamshira":1,"maktabgacha-tarbiyachi":1}', 6)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO UPDATE SET
  label = EXCLUDED.label,
  icon = EXCLUDED.icon,
  domain_weights = EXCLUDED.domain_weights,
  career_weights = EXCLUDED.career_weights,
  order_index = EXCLUDED.order_index,
  is_active = true;

-- GOA-02 · goals · slider
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'GOA-02', 'goals', 'slider',
  'Maosh siz uchun qanchalik hal qiluvchi?', null, 58,
  0, null,
  '{"min":0,"max":10,"step":1,"minLabel":"Umuman birinchi o‘rinda emas","maxLabel":"Eng asosiy mezon","effect":{"domains":{"E":1,"C":1},"careers":{"tadbirkor":1,"iqtisodchi":1,"moliyachi":2,"buxgalter":1}}}', true, true,
  '2026.4', null
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;

-- GOA-03 · goals · single_select
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'GOA-03', 'goals', 'single_select',
  'Jamiyatga foydam aniq sezilsa, kamroq maoshga ham roziman.', null, 59,
  1, null,
  '{}', true, true,
  '2026.4', null
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'GOA-03')
UPDATE public.assessment_options o SET is_active = false
  FROM target t
 WHERE o.question_id = t.id
   AND o.value_key <> ALL(ARRAY['never', 'rarely', 'partly', 'often', 'always']::text[]);
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'GOA-03')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index, is_active)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord, true
  FROM target t, (VALUES
  ('never', 'Umuman mos emas', null, '{"S":-4}', '{"shifokor":-2,"o-qituvchi":-2,"psixolog":-2,"hamshira":-2,"maktabgacha-tarbiyachi":-2,"veterinar":-2,"ekolog":-2}', 0),
  ('rarely', 'Ko''pincha mos emas', null, '{"S":-2}', '{"shifokor":-1,"o-qituvchi":-1,"psixolog":-1,"hamshira":-1,"maktabgacha-tarbiyachi":-1,"veterinar":-1,"ekolog":-1}', 1),
  ('partly', 'Qisman mos', null, '{}', '{}', 2),
  ('often', 'Ko''pincha mos', null, '{"S":2}', '{"shifokor":1,"o-qituvchi":1,"psixolog":1,"hamshira":1,"maktabgacha-tarbiyachi":1,"veterinar":1,"ekolog":1}', 3),
  ('always', 'To''liq mos', null, '{"S":4}', '{"shifokor":2,"o-qituvchi":2,"psixolog":2,"hamshira":2,"maktabgacha-tarbiyachi":2,"veterinar":2,"ekolog":2}', 4)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO UPDATE SET
  label = EXCLUDED.label,
  icon = EXCLUDED.icon,
  domain_weights = EXCLUDED.domain_weights,
  career_weights = EXCLUDED.career_weights,
  order_index = EXCLUDED.order_index,
  is_active = true;

-- GOA-04 · goals · single_select
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'GOA-04', 'goals', 'single_select',
  'Ish joyi geografik jihatdan qayerda bo‘lishini xohlaysiz?', null, 60,
  1, null,
  '{}', true, true,
  '2026.4', null
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'GOA-04')
UPDATE public.assessment_options o SET is_active = false
  FROM target t
 WHERE o.question_id = t.id
   AND o.value_key <> ALL(ARRAY['home', 'tashkent', 'abroad', 'remote']::text[]);
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'GOA-04')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index, is_active)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord, true
  FROM target t, (VALUES
  ('home', 'O‘z hududimda (Nukus/viloyat)', null, '{"S":1}', '{"agronoom":1,"o-qituvchi":1,"meliorator":1,"murabbiy":1,"maktabgacha-tarbiyachi":1,"veterinar":1}', 0),
  ('tashkent', 'Toshkent yoki yirik shahar', null, '{"I":1,"E":1}', '{"dasturchi":1,"muhandis":1,"yurist":1,"marketolog":1,"moliyachi":1,"logist":1}', 1),
  ('abroad', 'Xorijda o‘qib/yashab ishlash', null, '{"I":2}', '{"dasturchi":1,"shifokor":1,"tarjimon":1,"ekolog":1}', 2),
  ('remote', 'Qayerda bo‘lishi muhim emas — masofaviy ish', null, '{"A":2}', '{"dizayner":2,"dasturchi":1,"tarjimon":1,"kiberxavfsizlik":1,"buxgalter":1}', 3)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO UPDATE SET
  label = EXCLUDED.label,
  icon = EXCLUDED.icon,
  domain_weights = EXCLUDED.domain_weights,
  career_weights = EXCLUDED.career_weights,
  order_index = EXCLUDED.order_index,
  is_active = true;

-- GOA-05 · goals · single_select
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'GOA-05', 'goals', 'single_select',
  'Kelajakda o‘z ishimning xo‘jayini bo‘lishni xohlayman.', null, 61,
  1, null,
  '{}', true, true,
  '2026.4', null
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'GOA-05')
UPDATE public.assessment_options o SET is_active = false
  FROM target t
 WHERE o.question_id = t.id
   AND o.value_key <> ALL(ARRAY['never', 'rarely', 'partly', 'often', 'always']::text[]);
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'GOA-05')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index, is_active)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord, true
  FROM target t, (VALUES
  ('never', 'Umuman mos emas', null, '{"E":-4,"A":-2}', '{"tadbirkor":-4}', 0),
  ('rarely', 'Ko''pincha mos emas', null, '{"E":-2,"A":-1}', '{"tadbirkor":-2}', 1),
  ('partly', 'Qisman mos', null, '{}', '{}', 2),
  ('often', 'Ko''pincha mos', null, '{"E":2,"A":1}', '{"tadbirkor":2}', 3),
  ('always', 'To''liq mos', null, '{"E":4,"A":2}', '{"tadbirkor":4}', 4)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO UPDATE SET
  label = EXCLUDED.label,
  icon = EXCLUDED.icon,
  domain_weights = EXCLUDED.domain_weights,
  career_weights = EXCLUDED.career_weights,
  order_index = EXCLUDED.order_index,
  is_active = true;

-- GOA-06 · goals · multi_select
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'GOA-06', 'goals', 'multi_select',
  'Oilangiz sizdan asosan nimani kutayotgan?', null, 62,
  1, 2,
  '{}', false, true,
  '2026.4', null
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'GOA-06')
UPDATE public.assessment_options o SET is_active = false
  FROM target t
 WHERE o.question_id = t.id
   AND o.value_key <> ALL(ARRAY['family_med', 'family_eng', 'family_teach', 'family_biz', 'family_gov', 'family_free']::text[]);
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'GOA-06')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index, is_active)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord, true
  FROM target t, (VALUES
  ('family_med', 'Shifokor bo‘lishimni', null, '{"I":1,"S":1}', '{"shifokor":2,"farmatsevt":1,"stomatolog":1}', 0),
  ('family_eng', 'Muhandis yoki texnolog bo‘lishimni', null, '{"R":1,"I":1}', '{"muhandis":2,"energetik":2,"konchi":1}', 1),
  ('family_teach', 'O''qituvchi bo‘lishimni', null, '{"S":1}', '{"o-qituvchi":2,"maktabgacha-tarbiyachi":1}', 2),
  ('family_biz', 'Biznes qilishimni', null, '{"E":1}', '{"tadbirkor":2,"marketolog":1,"logist":1}', 3),
  ('family_gov', 'Davlat idorasida ishlashimni', null, '{"C":1}', '{"yurist":1,"iqtisodchi":1,"buxgalter":1}', 4),
  ('family_free', 'O‘zim tanlashimni', null, '{"I":1}', '{}', 5)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO UPDATE SET
  label = EXCLUDED.label,
  icon = EXCLUDED.icon,
  domain_weights = EXCLUDED.domain_weights,
  career_weights = EXCLUDED.career_weights,
  order_index = EXCLUDED.order_index,
  is_active = true;

-- GOA-07 · goals · single_select · shox
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'GOA-07', 'goals', 'single_select',
  'Ingliz tilingiz kuchli — buni ishda qanday ishlatishni xohlaysiz?', null, 63,
  1, null,
  '{}', false, true,
  '2026.4', '[{"when":"SKI-08","min":4},{"when":"SUB-01","options":["ingliz"]}]'
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'GOA-07')
UPDATE public.assessment_options o SET is_active = false
  FROM target t
 WHERE o.question_id = t.id
   AND o.value_key <> ALL(ARRAY['teach', 'trade', 'study', 'remote']::text[]);
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'GOA-07')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index, is_active)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord, true
  FROM target t, (VALUES
  ('teach', 'Til o‘qitish yoki tarjima', null, '{"S":3}', '{"o-qituvchi":3,"tarjimon":3}', 0),
  ('trade', 'Xalqaro bozor, eksport, logistika', null, '{"E":2,"I":1}', '{"tadbirkor":2,"iqtisodchi":1,"logist":3,"sayyohlik-mutaxassisi":2}', 1),
  ('study', 'Xorijda o‘qib, kasbiy izlanish', null, '{"I":3}', '{"shifokor":1,"muhandis":1,"ekolog":1,"veterinar":1}', 2),
  ('remote', 'Chet el mijoz yoki masofaviy jamoa bilan ishlash', null, '{"I":2,"C":1}', '{"dasturchi":2,"dizayner":1,"tarjimon":1,"kiberxavfsizlik":1}', 3)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO UPDATE SET
  label = EXCLUDED.label,
  icon = EXCLUDED.icon,
  domain_weights = EXCLUDED.domain_weights,
  career_weights = EXCLUDED.career_weights,
  order_index = EXCLUDED.order_index,
  is_active = true;

-- GOA-08 · goals · single_select · shox
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'GOA-08', 'goals', 'single_select',
  'O‘z hududingizda qanday ish bo‘lishini xohlaysiz?', null, 64,
  1, null,
  '{}', false, true,
  '2026.4', '[{"when":"GOA-04","options":["home"]}]'
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'GOA-08')
UPDATE public.assessment_options o SET is_active = false
  FROM target t
 WHERE o.question_id = t.id
   AND o.value_key <> ALL(ARRAY['own', 'admin', 'public', 'industry']::text[]);
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'GOA-08')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index, is_active)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord, true
  FROM target t, (VALUES
  ('own', 'O‘z biznesi yoki ustaxonasi', null, '{"E":3}', '{"tadbirkor":3,"marketolog":1,"stomatolog":1,"farmatsevt":1}', 0),
  ('admin', 'Davlat idorasi, hujjat va moliya ishi', null, '{"C":2,"E":1}', '{"iqtisodchi":2,"yurist":1,"buxgalter":2,"logist":1}', 1),
  ('public', 'Maktab, poliklinika yoki ijtimoiy muassasa', null, '{"S":3}', '{"o-qituvchi":2,"shifokor":2,"maktabgacha-tarbiyachi":2,"hamshira":2,"logoped":1,"murabbiy":1}', 2),
  ('industry', 'Ishlab chiqarish, servis, texnika', null, '{"R":2,"I":1}', '{"muhandis":2,"agronoom":1,"energetik":2,"konchi":2,"meliorator":1,"veterinar":1}', 3)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO UPDATE SET
  label = EXCLUDED.label,
  icon = EXCLUDED.icon,
  domain_weights = EXCLUDED.domain_weights,
  career_weights = EXCLUDED.career_weights,
  order_index = EXCLUDED.order_index,
  is_active = true;

-- GOA-09 · goals · single_select · shox
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'GOA-09', 'goals', 'single_select',
  'Masofaviy ishda qaysi natijani topshirish osonroq?', null, 65,
  1, null,
  '{}', false, true,
  '2026.4', '[{"when":"GOA-04","options":["remote"]}]'
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'GOA-09')
UPDATE public.assessment_options o SET is_active = false
  FROM target t
 WHERE o.question_id = t.id
   AND o.value_key <> ALL(ARRAY['lessons', 'code', 'design', 'analytics']::text[]);
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'GOA-09')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index, is_active)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord, true
  FROM target t, (VALUES
  ('lessons', 'Onlayn dars, konsultatsiya, metodistlik', null, '{"S":3}', '{"o-qituvchi":2,"psixolog":2,"maktabgacha-tarbiyachi":1,"tarjimon":1,"murabbiy":1}', 0),
  ('code', 'Dastur, tizim yoki avtomatlashtirish', null, '{"I":3}', '{"dasturchi":3,"kiberxavfsizlik":2}', 1),
  ('design', 'Grafik dizayn, brend va kontent', null, '{"A":3}', '{"dizayner":3,"marketolog":2,"jurnalist":2}', 2),
  ('analytics', 'Ma’lumot tahlili, hisobot, virtual buxgalteriya', null, '{"C":2,"I":1}', '{"iqtisodchi":3,"buxgalter":3,"moliyachi":2,"logist":1}', 3)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO UPDATE SET
  label = EXCLUDED.label,
  icon = EXCLUDED.icon,
  domain_weights = EXCLUDED.domain_weights,
  career_weights = EXCLUDED.career_weights,
  order_index = EXCLUDED.order_index,
  is_active = true;

-- PER-01 · personality · single_select
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'PER-01', 'personality', 'single_select',
  'Qaysi holat sizga ko‘proq kuch beradi?', null, 66,
  1, null,
  '{}', true, true,
  '2026.4', null
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'PER-01')
UPDATE public.assessment_options o SET is_active = false
  FROM target t
 WHERE o.question_id = t.id
   AND o.value_key <> ALL(ARRAY['extrovert', 'introvert', 'creative', 'hands']::text[]);
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'PER-01')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index, is_active)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord, true
  FROM target t, (VALUES
  ('extrovert', 'Odamlar orasida, harakat va suhbatda', null, '{"E":2,"S":2}', '{"tadbirkor":1,"o-qituvchi":1,"jurnalist":2,"sayyohlik-mutaxassisi":2,"marketolog":1}', 0),
  ('introvert', 'Yolg‘iz, chuqur fikr va tahlilda', null, '{"I":2,"C":1}', '{"dasturchi":2,"shifokor":1,"kiberxavfsizlik":2,"farmatsevt":1,"buxgalter":1}', 1),
  ('creative', 'O''z dunyomda ijod qilganda', null, '{"A":2}', '{"dizayner":1,"jurnalist":1}', 2),
  ('hands', 'Biror narsa bilan band bo‘lganda, jim ishda', null, '{"R":2}', '{"muhandis":1,"veterinar":1,"murabbiy":1}', 3)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO UPDATE SET
  label = EXCLUDED.label,
  icon = EXCLUDED.icon,
  domain_weights = EXCLUDED.domain_weights,
  career_weights = EXCLUDED.career_weights,
  order_index = EXCLUDED.order_index,
  is_active = true;

-- PER-02 · personality · single_select
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'PER-02', 'personality', 'single_select',
  'Yangi va g‘ayriodadi vaziyat meni qo‘rqitmaydi, qiziqtiradi.', null, 67,
  1, null,
  '{}', true, true,
  '2026.4', null
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'PER-02')
UPDATE public.assessment_options o SET is_active = false
  FROM target t
 WHERE o.question_id = t.id
   AND o.value_key <> ALL(ARRAY['never', 'rarely', 'partly', 'often', 'always']::text[]);
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'PER-02')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index, is_active)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord, true
  FROM target t, (VALUES
  ('never', 'Umuman mos emas', null, '{"E":-2,"A":-2,"I":-2}', '{"tadbirkor":-2,"dizayner":-2,"jurnalist":-2,"marketolog":-2}', 0),
  ('rarely', 'Ko''pincha mos emas', null, '{"E":-1,"A":-1,"I":-1}', '{"tadbirkor":-1,"dizayner":-1,"jurnalist":-1,"marketolog":-1}', 1),
  ('partly', 'Qisman mos', null, '{}', '{}', 2),
  ('often', 'Ko''pincha mos', null, '{"E":1,"A":1,"I":1}', '{"tadbirkor":1,"dizayner":1,"jurnalist":1,"marketolog":1}', 3),
  ('always', 'To''liq mos', null, '{"E":2,"A":2,"I":2}', '{"tadbirkor":2,"dizayner":2,"jurnalist":2,"marketolog":2}', 4)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO UPDATE SET
  label = EXCLUDED.label,
  icon = EXCLUDED.icon,
  domain_weights = EXCLUDED.domain_weights,
  career_weights = EXCLUDED.career_weights,
  order_index = EXCLUDED.order_index,
  is_active = true;

-- PER-03 · personality · single_select
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'PER-03', 'personality', 'single_select',
  'Do‘stimning muammosini tinglash va uni tushunish menga oson.', null, 68,
  1, null,
  '{}', true, true,
  '2026.4', null
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'PER-03')
UPDATE public.assessment_options o SET is_active = false
  FROM target t
 WHERE o.question_id = t.id
   AND o.value_key <> ALL(ARRAY['never', 'rarely', 'partly', 'often', 'always']::text[]);
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'PER-03')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index, is_active)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord, true
  FROM target t, (VALUES
  ('never', 'Umuman mos emas', null, '{"S":-4}', '{"psixolog":-4,"shifokor":-2,"hamshira":-4,"logoped":-2,"maktabgacha-tarbiyachi":-2}', 0),
  ('rarely', 'Ko''pincha mos emas', null, '{"S":-2}', '{"psixolog":-2,"shifokor":-1,"hamshira":-2,"logoped":-1,"maktabgacha-tarbiyachi":-1}', 1),
  ('partly', 'Qisman mos', null, '{}', '{}', 2),
  ('often', 'Ko''pincha mos', null, '{"S":2}', '{"psixolog":2,"shifokor":1,"hamshira":2,"logoped":1,"maktabgacha-tarbiyachi":1}', 3),
  ('always', 'To''liq mos', null, '{"S":4}', '{"psixolog":4,"shifokor":2,"hamshira":4,"logoped":2,"maktabgacha-tarbiyachi":2}', 4)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO UPDATE SET
  label = EXCLUDED.label,
  icon = EXCLUDED.icon,
  domain_weights = EXCLUDED.domain_weights,
  career_weights = EXCLUDED.career_weights,
  order_index = EXCLUDED.order_index,
  is_active = true;

-- PER-04 · personality · single_select
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'PER-04', 'personality', 'single_select',
  'Chiroyli yoki original narsalarga e’tiborim tortiladi (rang, shakl, ohang).', null, 69,
  1, null,
  '{}', true, true,
  '2026.4', null
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'PER-04')
UPDATE public.assessment_options o SET is_active = false
  FROM target t
 WHERE o.question_id = t.id
   AND o.value_key <> ALL(ARRAY['never', 'rarely', 'partly', 'often', 'always']::text[]);
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'PER-04')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index, is_active)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord, true
  FROM target t, (VALUES
  ('never', 'Umuman mos emas', null, '{"A":-4}', '{"dizayner":-2,"arxitektor":-2,"jurnalist":-2,"marketolog":-2}', 0),
  ('rarely', 'Ko''pincha mos emas', null, '{"A":-2}', '{"dizayner":-1,"arxitektor":-1,"jurnalist":-1,"marketolog":-1}', 1),
  ('partly', 'Qisman mos', null, '{}', '{}', 2),
  ('often', 'Ko''pincha mos', null, '{"A":2}', '{"dizayner":1,"arxitektor":1,"jurnalist":1,"marketolog":1}', 3),
  ('always', 'To''liq mos', null, '{"A":4}', '{"dizayner":2,"arxitektor":2,"jurnalist":2,"marketolog":2}', 4)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO UPDATE SET
  label = EXCLUDED.label,
  icon = EXCLUDED.icon,
  domain_weights = EXCLUDED.domain_weights,
  career_weights = EXCLUDED.career_weights,
  order_index = EXCLUDED.order_index,
  is_active = true;

-- PER-05 · personality · single_select
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'PER-05', 'personality', 'single_select',
  'Boshlagan ishimni qiyinchilik bo‘lsa ham oxirigacha yetkazaman.', null, 70,
  1, null,
  '{}', true, true,
  '2026.4', null
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'PER-05')
UPDATE public.assessment_options o SET is_active = false
  FROM target t
 WHERE o.question_id = t.id
   AND o.value_key <> ALL(ARRAY['never', 'rarely', 'partly', 'often', 'always']::text[]);
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'PER-05')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index, is_active)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord, true
  FROM target t, (VALUES
  ('never', 'Umuman mos emas', null, '{"C":-4,"I":-2}', '{"muhandis":-2,"shifokor":-2,"energetik":-2,"konchi":-2,"veterinar":-2,"meliorator":-2}', 0),
  ('rarely', 'Ko''pincha mos emas', null, '{"C":-2,"I":-1}', '{"muhandis":-1,"shifokor":-1,"energetik":-1,"konchi":-1,"veterinar":-1,"meliorator":-1}', 1),
  ('partly', 'Qisman mos', null, '{}', '{}', 2),
  ('often', 'Ko''pincha mos', null, '{"C":2,"I":1}', '{"muhandis":1,"shifokor":1,"energetik":1,"konchi":1,"veterinar":1,"meliorator":1}', 3),
  ('always', 'To''liq mos', null, '{"C":4,"I":2}', '{"muhandis":2,"shifokor":2,"energetik":2,"konchi":2,"veterinar":2,"meliorator":2}', 4)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO UPDATE SET
  label = EXCLUDED.label,
  icon = EXCLUDED.icon,
  domain_weights = EXCLUDED.domain_weights,
  career_weights = EXCLUDED.career_weights,
  order_index = EXCLUDED.order_index,
  is_active = true;

-- PER-06 · personality · single_select
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'PER-06', 'personality', 'single_select',
  'Ziddiyat yoki bahs-yo‘l-qo‘yishda odatda qanday bo‘lasiz?', null, 71,
  1, null,
  '{}', true, true,
  '2026.4', null
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'PER-06')
UPDATE public.assessment_options o SET is_active = false
  FROM target t
 WHERE o.question_id = t.id
   AND o.value_key <> ALL(ARRAY['assert', 'mediate', 'argue', 'rules', 'avoid']::text[]);
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'PER-06')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index, is_active)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord, true
  FROM target t, (VALUES
  ('assert', 'O‘z fikrimni ochiq himoya qilaman', null, '{"E":2}', '{"yurist":2,"tadbirkor":1,"jurnalist":1,"marketolog":1}', 0),
  ('mediate', 'Ikkala tarafni ham tushunishga harakat qilaman', null, '{"S":2}', '{"psixolog":2,"logoped":1,"maktabgacha-tarbiyachi":1}', 1),
  ('argue', 'Dalil va fakt yig‘ib, xotirjam javob beraman', null, '{"I":2}', '{"shifokor":1,"farmatsevt":1,"ekolog":1}', 2),
  ('rules', 'Qoida va rasmiy tartibga tayanaman', null, '{"C":1}', '{"yurist":1,"iqtisodchi":1,"buxgalter":2}', 3),
  ('avoid', 'Mavzuni yopib, ishimga qaytaman', null, '{"R":1}', '{}', 4)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO UPDATE SET
  label = EXCLUDED.label,
  icon = EXCLUDED.icon,
  domain_weights = EXCLUDED.domain_weights,
  career_weights = EXCLUDED.career_weights,
  order_index = EXCLUDED.order_index,
  is_active = true;

-- PER-07 · personality · single_select
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'PER-07', 'personality', 'single_select',
  'Guruhda ko‘pincha kim bo‘lasiz?', null, 72,
  1, null,
  '{}', true, true,
  '2026.4', null
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'PER-07')
UPDATE public.assessment_options o SET is_active = false
  FROM target t
 WHERE o.question_id = t.id
   AND o.value_key <> ALL(ARRAY['leader', 'analyst', 'harmonizer', 'organizer', 'presenter', 'executor']::text[]);
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'PER-07')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index, is_active)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord, true
  FROM target t, (VALUES
  ('leader', 'Yo‘l ko‘rsatuvchi va qaror qabul qiluvchi', null, '{"E":3}', '{"tadbirkor":2,"yurist":1,"sayyohlik-mutaxassisi":1,"murabbiy":1}', 0),
  ('analyst', 'G‘oya va tahlil beruvchi', null, '{"I":2}', '{"dasturchi":1,"shifokor":1,"kiberxavfsizlik":1,"ekolog":1}', 1),
  ('harmonizer', 'Hammani ushlab turuvchi, muzolatchi', null, '{"S":2}', '{"psixolog":1,"o-qituvchi":1,"hamshira":1,"logoped":1}', 2),
  ('organizer', 'Muddat va tartibni kuzatib boruvchi', null, '{"C":2}', '{"iqtisodchi":1,"logist":2,"buxgalter":1}', 3),
  ('presenter', 'Vizual va taqdimot qiluvchi', null, '{"A":2}', '{"dizayner":1,"arxitektor":1,"jurnalist":2,"marketolog":2}', 4),
  ('executor', 'Amaliy qismni bajaruvchi', null, '{"R":2}', '{"muhandis":1,"agronoom":1,"murabbiy":1,"energetik":1}', 5)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO UPDATE SET
  label = EXCLUDED.label,
  icon = EXCLUDED.icon,
  domain_weights = EXCLUDED.domain_weights,
  career_weights = EXCLUDED.career_weights,
  order_index = EXCLUDED.order_index,
  is_active = true;

-- PER-08 · personality · single_select
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'PER-08', 'personality', 'single_select',
  'Mayli ishni sekinroq qilay, lekin tafsilotlar to‘g‘ri bo‘lsin.', null, 73,
  1, null,
  '{}', true, true,
  '2026.4', null
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'PER-08')
UPDATE public.assessment_options o SET is_active = false
  FROM target t
 WHERE o.question_id = t.id
   AND o.value_key <> ALL(ARRAY['never', 'rarely', 'partly', 'often', 'always']::text[]);
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'PER-08')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index, is_active)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord, true
  FROM target t, (VALUES
  ('never', 'Umuman mos emas', null, '{"C":-4,"I":-2}', '{"iqtisodchi":-2,"shifokor":-2,"buxgalter":-2,"farmatsevt":-2}', 0),
  ('rarely', 'Ko''pincha mos emas', null, '{"C":-2,"I":-1}', '{"iqtisodchi":-1,"shifokor":-1,"buxgalter":-1,"farmatsevt":-1}', 1),
  ('partly', 'Qisman mos', null, '{}', '{}', 2),
  ('often', 'Ko''pincha mos', null, '{"C":2,"I":1}', '{"iqtisodchi":1,"shifokor":1,"buxgalter":1,"farmatsevt":1}', 3),
  ('always', 'To''liq mos', null, '{"C":4,"I":2}', '{"iqtisodchi":2,"shifokor":2,"buxgalter":2,"farmatsevt":2}', 4)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO UPDATE SET
  label = EXCLUDED.label,
  icon = EXCLUDED.icon,
  domain_weights = EXCLUDED.domain_weights,
  career_weights = EXCLUDED.career_weights,
  order_index = EXCLUDED.order_index,
  is_active = true;

-- PER-09 · personality · single_select · shox
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'PER-09', 'personality', 'single_select',
  'Yolg‘iz ishlayotganda qaysi vaziyat sizga yoqadi?', null, 74,
  1, null,
  '{}', false, true,
  '2026.4', '[{"when":"PER-01","options":["introvert","hands"]}]'
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'PER-09')
UPDATE public.assessment_options o SET is_active = false
  FROM target t
 WHERE o.question_id = t.id
   AND o.value_key <> ALL(ARRAY['order', 'make', 'hands', 'deep']::text[]);
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'PER-09')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index, is_active)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord, true
  FROM target t, (VALUES
  ('order', 'Tartibga solish, tekshirish, hisoblash', null, '{"C":3}', '{"iqtisodchi":3,"yurist":1,"buxgalter":3,"logist":1}', 0),
  ('make', 'Biror narsani yaratish, bezash, chizish', null, '{"A":3}', '{"dizayner":2,"arxitektor":1,"stomatolog":1}', 1),
  ('hands', 'Qo‘l bilan, asbob bilan band bo‘lish', null, '{"R":3}', '{"muhandis":2,"agronoom":1,"murabbiy":1,"veterinar":1}', 2),
  ('deep', 'Bir muammoni uzoq va chuqur yechish', null, '{"I":3}', '{"dasturchi":2,"shifokor":1,"ekolog":1,"farmatsevt":1}', 3)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO UPDATE SET
  label = EXCLUDED.label,
  icon = EXCLUDED.icon,
  domain_weights = EXCLUDED.domain_weights,
  career_weights = EXCLUDED.career_weights,
  order_index = EXCLUDED.order_index,
  is_active = true;

-- PER-10 · personality · single_select · shox
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'PER-10', 'personality', 'single_select',
  'Odamlar orasida bo‘lganda o‘zingizni qanday his qilasiz?', null, 75,
  1, null,
  '{}', false, true,
  '2026.4', '[{"when":"PER-01","options":["extrovert","creative"]}]'
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'PER-10')
UPDATE public.assessment_options o SET is_active = false
  FROM target t
 WHERE o.question_id = t.id
   AND o.value_key <> ALL(ARRAY['stage', 'together', 'present', 'coach']::text[]);
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'PER-10')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index, is_active)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord, true
  FROM target t, (VALUES
  ('stage', 'Sahna, musiqa, ommaviy tadbir', null, '{"E":2,"A":1}', '{"dizayner":1,"jurnalist":1,"sayyohlik-mutaxassisi":1}', 0),
  ('together', 'Birga bajariladigan amaliy ish', null, '{"S":2,"R":1}', '{"muhandis":1,"agronoom":1,"veterinar":1,"murabbiy":1}', 1),
  ('present', 'Guruh oldida gapirish, taqdimot qilish', null, '{"E":3}', '{"tadbirkor":2,"yurist":1,"marketolog":2,"jurnalist":1}', 2),
  ('coach', 'Birma-bir tushuntirish, maslahat berish', null, '{"S":3}', '{"o-qituvchi":2,"psixolog":2,"murabbiy":3,"logoped":2,"maktabgacha-tarbiyachi":2}', 3)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO UPDATE SET
  label = EXCLUDED.label,
  icon = EXCLUDED.icon,
  domain_weights = EXCLUDED.domain_weights,
  career_weights = EXCLUDED.career_weights,
  order_index = EXCLUDED.order_index,
  is_active = true;

-- PER-11 · personality · single_select · shox
INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  'PER-11', 'personality', 'single_select',
  'Mas’uliyat bosimi ostida siz odatda qanday bo‘lasiz?', null, 76,
  1, null,
  '{}', false, true,
  '2026.4', '[{"when":"WOR-05","options":["others","serious"]}]'
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'PER-11')
UPDATE public.assessment_options o SET is_active = false
  FROM target t
 WHERE o.question_id = t.id
   AND o.value_key <> ALL(ARRAY['analyze', 'calm', 'act', 'support']::text[]);
WITH target AS (SELECT id FROM public.assessment_questions WHERE code = 'PER-11')
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index, is_active)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord, true
  FROM target t, (VALUES
  ('analyze', 'To‘xtab, sababini tahlil qilaman', null, '{"I":2}', '{"dasturchi":1,"shifokor":1,"kiberxavfsizlik":1}', 0),
  ('calm', 'Sovuqqonlik bilan tartib va tekshiruvga o‘taman', null, '{"C":3}', '{"iqtisodchi":2,"yurist":1,"buxgalter":2}', 1),
  ('act', 'Tez qaror qilib, harakatga o‘taman', null, '{"E":2,"R":1}', '{"tadbirkor":2,"muhandis":1,"murabbiy":1}', 2),
  ('support', 'Odamlarni tinchlantirib, birga yechim izlayman', null, '{"S":3}', '{"shifokor":2,"psixolog":2,"o-qituvchi":1,"hamshira":2}', 3)
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO UPDATE SET
  label = EXCLUDED.label,
  icon = EXCLUDED.icon,
  domain_weights = EXCLUDED.domain_weights,
  career_weights = EXCLUDED.career_weights,
  order_index = EXCLUDED.order_index,
  is_active = true;

-- Tekshiruv: bank to'liq va bitta versiyada bo'lishi kerak.
SELECT engine_version, count(*) AS savol FROM public.assessment_questions
 WHERE code = ANY(ARRAY['INT-01', 'INT-02', 'INT-03', 'INT-04', 'INT-05', 'INT-06', 'INT-07', 'INT-08', 'INT-09', 'INT-10', 'INT-11', 'INT-12', 'INT-13', 'INT-14', 'INT-15', 'INT-16', 'INT-17', 'INT-18', 'INT-19', 'INT-20', 'INT-21', 'INT-22', 'INT-23', 'SUB-01', 'SUB-02', 'SUB-03', 'SUB-04', 'SUB-05', 'SUB-06', 'SUB-07', 'SUB-08', 'SUB-09', 'SUB-10', 'SUB-11', 'SKI-01', 'SKI-02', 'SKI-03', 'SKI-04', 'SKI-05', 'SKI-06', 'SKI-07', 'SKI-08', 'SKI-09', 'SKI-10', 'SKI-11', 'SKI-12', 'WOR-01', 'WOR-02', 'WOR-03', 'WOR-04', 'WOR-05', 'WOR-06', 'WOR-07', 'WOR-08', 'WOR-09', 'WOR-10', 'GOA-01', 'GOA-02', 'GOA-03', 'GOA-04', 'GOA-05', 'GOA-06', 'GOA-07', 'GOA-08', 'GOA-09', 'PER-01', 'PER-02', 'PER-03', 'PER-04', 'PER-05', 'PER-06', 'PER-07', 'PER-08', 'PER-09', 'PER-10', 'PER-11']::text[]) GROUP BY engine_version;
SELECT count(*) FILTER (WHERE jsonb_typeof(show_if) = 'array') AS shox_savol
  FROM public.assessment_questions;

COMMIT;
