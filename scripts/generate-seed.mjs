/**
 * supabase/seed.sql generatori.
 *
 * Manba: src/data/*.ts (ilovada hozir ishlatilayotgan statik ma'lumot).
 * Maqsad: backend ulanganida katalog va test banki DB'da ham paydo bo'ladi.
 *
 * Ishga tushirish:  node scripts/generate-seed.mjs
 *
 * Barcha yozuvlar verification_status='unverified' bilan tushadi — ma'lumot
 * manbalari qayta tekshirilmagan. Admin paneli tekshirilganini 'verified' qiladi.
 */
import { writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');

const { careers } = await import(pathToFileURL(join(root, 'src/data/careers.ts')).href);
const { universities } = await import(pathToFileURL(join(root, 'src/data/universities.ts')).href);
const { assessmentQuestions, ENGINE_VERSION } = await import(
  pathToFileURL(join(root, 'src/data/assessmentBank.ts')).href
);

// ------------------------------------------------------------------ formatlash
const q = v => (v === null || v === undefined ? 'null' : `'${String(v).replace(/'/g, "''")}'`);
const n = v => (v === null || v === undefined || Number.isNaN(Number(v)) ? 'null' : String(v));
const json = v => q(JSON.stringify(v ?? {}));
const textArray = arr =>
  Array.isArray(arr) && arr.length ? `ARRAY[${arr.map(q).join(', ')}]::text[]` : `'{}'::text[]`;
const slugify = s =>
  String(s)
    .toLowerCase()
    .replace(/['’]/g, '-')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const out = [];
const line = s => out.push(s);

line(`-- ============================================================================
-- KELESHEK AI — SEED (avtomatik yaratildi)
-- Ishlatish: supabase db reset  yoki  psql -f supabase/seed.sql
--
-- Diqqat: bu fayl src/data/*.ts dan generatsiya qilinadi
--         (node scripts/generate-seed.mjs). Qo'lda tahrirlama.
--
-- verification_status = 'unverified': ma'lumotlar rasmiy manbadan tasdiqlanmagan.
-- Admin paneli tekshirilgan yozuvlarni 'verified' ga o'tkazadi.
-- ============================================================================

BEGIN;`);

// ------------------------------------------------------- career_categories
const categories = [...new Set(careers.map(c => c.category))];
line('\n-- Kategoriyalar (' + categories.length + ')');
line('INSERT INTO public.career_categories (slug, name, order_index) VALUES');
line(
  categories
    .map((c, i) => `  (${q(slugify(c))}, ${q(c)}, ${i})`)
    .join(',\n') + '\nON CONFLICT (slug) DO NOTHING;'
);

// ---------------------------------------------------------------- careers
line('\n-- Kasblar (' + careers.length + ')');
for (const c of careers) {
  line(`INSERT INTO public.careers (
  slug, category_id, name, description, long_description, icon, image,
  salary_min, salary_max, demand, study_years, education_level, work_type,
  opportunities, tags, verification_status
) VALUES (
  ${q(c.slug)},
  (SELECT id FROM public.career_categories WHERE slug = ${q(slugify(c.category))}),
  ${q(c.title)}, ${q(c.description)}, ${q(c.longDescription)}, ${q(c.icon)}, ${q(c.image)},
  ${n(c.salary?.min)}, ${n(c.salary?.max)}, ${q(c.demand)}, ${n(c.studyYears)},
  ${q(c.educationLevel)}, ${q(c.type)},
  ${textArray(c.opportunities)}, ${textArray(c.tags)}, 'unverified'
)
ON CONFLICT (slug) DO NOTHING;`);

  if (c.skills?.length) {
    line(`WITH target AS (SELECT id FROM public.careers WHERE slug = ${q(c.slug)})
INSERT INTO public.career_skills (career_id, name, level, order_index)
SELECT t.id, v.name, v.level, v.ord FROM target t, (VALUES
${c.skills.map((s, i) => `  (${q(s.name)}, ${n(Math.round(s.level))}, ${i})`).join(',\n')}
) AS v(name, level, ord)
WHERE NOT EXISTS (
  SELECT 1 FROM public.career_skills s WHERE s.career_id = t.id AND s.name = v.name
);`);
  }

  if (c.subjects?.length) {
    line(`WITH target AS (SELECT id FROM public.careers WHERE slug = ${q(c.slug)})
INSERT INTO public.career_subjects (career_id, subject, importance, order_index)
SELECT t.id, v.subject, v.importance, v.ord FROM target t, (VALUES
${c.subjects.map((s, i) => `  (${q(s.name)}, ${q(s.importance)}, ${i})`).join(',\n')}
) AS v(subject, importance, ord)
ON CONFLICT (career_id, subject) DO NOTHING;`);
  }
}

// ------------------------------------------------------------ universities
line('\n-- Universitetlar (' + universities.length + ')');
for (const u of universities) {
  line(`INSERT INTO public.universities (
  slug, name, short_name, city, region, type, logo, image, description,
  rating, review_count, ranking, established, website,
  tuition_min, tuition_max, has_grant, languages, verification_status
) VALUES (
  ${q(slugify(u.name))},
  ${q(u.name)}, ${q(u.shortName)}, ${q(u.city)}, ${q(u.city)}, ${q(u.type)},
  ${q(u.logo)}, ${q(u.image)}, ${q(u.description)},
  ${n(u.rating)}, ${n(u.reviewCount)}, ${n(u.ranking)}, ${n(u.established)}, ${q(u.website)},
  ${n(u.tuitionMin)}, ${n(u.tuitionMax)}, ${u.hasGrant ? 'true' : 'false'},
  ${textArray(u.language)}, 'unverified'
)
ON CONFLICT (slug) DO NOTHING;`);

  if (u.programs?.length) {
    line(`WITH target AS (SELECT id FROM public.universities WHERE slug = ${q(slugify(u.name))})
INSERT INTO public.university_programs (university_id, name, degree_level, verification_status)
SELECT t.id, v.name, 'bakalavr', 'unverified' FROM target t, (VALUES
${u.programs.map(p => `  (${q(p)})`).join(',\n')}
) AS v(name)
ON CONFLICT (university_id, name, degree_level) DO NOTHING;`);
  }

  if (u.admissionSubjects?.length) {
    line(`WITH target AS (SELECT id FROM public.universities WHERE slug = ${q(slugify(u.name))})
INSERT INTO public.university_subjects (university_id, subject, is_primary)
SELECT t.id, v.subject, (v.ord = 0) FROM target t, (VALUES
${u.admissionSubjects.map((s, i) => `  (${q(s)}, ${i})`).join(',\n')}
) AS v(subject, ord)
WHERE NOT EXISTS (
  SELECT 1 FROM public.university_subjects s
   WHERE s.university_id = t.id AND s.subject = v.subject AND s.program_id IS NULL
);`);
  }
}

// ------------------------------------------- kasb <-> universitet bog'lanishi
// Kasb ro'yxatidagi nomlar ko'pincha qisqartma yoki eski nom ("Webster
// University Tashkent" 2021-yildan beri "Westminster..."). Moslashtirmasdan
// bog'lash noto'g'ri universitetni yozadi, shuning uchun faqat aniq nom,
// aniq qisqartma va quyidagi tasdiqlangan taxalluslar qabul qilinadi.
// Qolgan nomlar katalogda (universities) hozircha yo'q — ular hisobotga chiqadi
// va to'liq real katalog kelgach avtomatik bog'lanadi.
const CAREER_NAME_ALIASES = {
  'Webster University Tashkent': 'Westminster International University in Tashkent',
  'Westminster Tashkent': 'Westminster International University in Tashkent',
  'INHA University': 'INHA University in Tashkent',
  'Turin Politexnika': 'Turin Politexnika Universiteti Toshkentda',
  'Turin Politexnika Universiteti': 'Turin Politexnika Universiteti Toshkentda',
  'Samarqand DU': 'Samarqand Davlat Universiteti',
  'Buxoro DU': 'Buxoro Davlat Universiteti',
  "O'zMU": "O'zbekiston Milliy Universiteti",
  "O'zMU Psixologiya fakulteti": "O'zbekiston Milliy Universiteti",
  "O'zMU Huquq fakulteti": "O'zbekiston Milliy Universiteti",
  'TATU': 'Toshkent Axborot Texnologiyalari Universiteti',
  'TATU Nukus filiali': "Toshkent Axborot Texnologiyalari Universiteti Nukus filiali",
  'TDIU': 'Toshkent Davlat Iqtisodiyot Universiteti',
  'TTA': 'Toshkent Tibbiyot Akademiyasi',
};

const norm = s => String(s).toLowerCase().replace(/['’]/g, '').replace(/\s+/g, ' ').trim();

function resolveCareerUniversity(name) {
  const wanted = norm(CAREER_NAME_ALIASES[name] ?? name);
  return (
    universities.find(u => norm(u.name) === wanted) ??
    universities.find(u => norm(u.shortName ?? '') === wanted) ??
    null
  );
}

line('\n-- Kasb–universitet bog‘lamalari (nom/qisqartma bo‘yicha moslashtirilgan)');
let linked = 0;
const unmatched = [];
for (const c of careers) {
  for (const name of c.universities ?? []) {
    const uni = resolveCareerUniversity(name);
    if (!uni) {
      unmatched.push(`${c.slug} -> ${name}`);
      continue;
    }
    linked++;
    line(
      `INSERT INTO public.career_universities (career_id, university_id)\nSELECT c.id, u.id FROM public.careers c, public.universities u\n WHERE c.slug = ${q(c.slug)} AND u.slug = ${q(slugify(uni.name))}\nON CONFLICT DO NOTHING;`
    );
  }
}

// ------------------------------------------------------------ test banki
line(`\n-- Test banki: ${assessmentQuestions.length} savol (engine ${ENGINE_VERSION})`);
for (const [idx, question] of assessmentQuestions.entries()) {
  line(`INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  ${q(question.code)}, ${q(question.category)}, ${q(question.type)},
  ${q(question.text)}, ${q(question.help ?? null)}, ${idx},
  ${n(question.minSelect ?? (question.type === 'slider' ? 0 : 1))}, ${n(question.maxSelect ?? null)},
  ${json(question.scale ?? {})}, ${question.isRequired ? 'true' : 'false'}, true,
  ${q(ENGINE_VERSION)}, ${question.followUp?.length ? q(JSON.stringify(question.followUp)) : 'null'}
)
ON CONFLICT (code) DO NOTHING;`);

  if (question.options?.length) {
    line(`WITH target AS (SELECT id FROM public.assessment_questions WHERE code = ${q(question.code)})
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord
  FROM target t, (VALUES
${question.options
  .map(
    (o, i) =>
      `  (${q(o.key)}, ${q(o.label)}, ${q(o.icon ?? null)}, ${json(o.domains ?? {})}, ${json(o.careers ?? {})}, ${i})`
  )
  .join(',\n')}
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO NOTHING;`);
  }
}

line(`
-- Sarlavha: nechta yozuv kirdi (tekshiruv uchun)
SELECT 'careers' AS tbl, count(*) FROM public.careers
UNION ALL SELECT 'universities', count(*) FROM public.universities
UNION ALL SELECT 'career_universities', count(*) FROM public.career_universities
UNION ALL SELECT 'assessment_questions', count(*) FROM public.assessment_questions
UNION ALL SELECT 'assessment_options', count(*) FROM public.assessment_options;

COMMIT;
`);

writeFileSync(join(root, 'supabase/seed.sql'), out.join('\n'), 'utf8');

const optionCount = assessmentQuestions.reduce((s, x) => s + (x.options?.length ?? 0), 0);
console.log(
  [
    `seed.sql yozildi: ${careers.length} kasb, ${universities.length} universitet,`,
    `  ${linked} kasb-uni bog'lamasi, ${assessmentQuestions.length} savol, ${optionCount} variant`,
    unmatched.length ? `  MOS KELMAGAN universitet nomlari (${unmatched.length}):` : '  barcha universitet nomlari mos keldi',
    ...unmatched.map(u => `    - ${u}`),
  ].join('\n')
);
