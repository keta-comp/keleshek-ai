#!/usr/bin/env node
/**
 * Kasblar bazasini kengaytirish migratsiyasi (12→30 kasb).
 *
 * `src/data/careers.ts` va `src/data/studyDirections.ts` yagona manba: bu
 * skript ularni o'qib, FAQAT qo'shimcha (additive) SQL chiqaradi — hech qanday
 * UPDATE yoki DELETE yo'q, shuning uchun admin paneli allaqachon o'zgartirgan
 * qatorlar buzilmaydi (`ON CONFLICT DO NOTHING`).
 *
 * `career_universities` ixtiyoriy tanlanmaydi: kartadagi har bir OTM nomi PROD
 * `universities` jadvalidan topilishi va o'sha OTMda shu kasbning yo'nalish
 * kodli (yoki nomu mos) dasturi bo'lishi kerak. Shart bajarlmasa bog'lanish
 * yaratilmaydi — tasdiqlanmagan havola yozilmaydi.
 *
 * Ishlatish: node scripts/generate-careers-expansion-sql.mjs
 * Chiqadi:  supabase/migrations/<VERSION>_careers_expansion.sql
 */
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const VERSION = process.env.KELESHEK_CAREERS_VERSION ?? '20261215235000';
const OUT = join(root, 'supabase/migrations', `${VERSION}_careers_expansion.sql`);

const { careers } = await import(pathToFileURL(join(root, 'src/data/careers.ts')).href);
const { STUDY_DIRECTIONS } = await import(pathToFileURL(join(root, 'src/data/studyDirections.ts')).href);

const q = v => (v === null || v === undefined ? 'null' : `'${String(v).replace(/'/g, "''")}'`);
const n = v => (v === null || v === undefined ? 'null' : String(v));
const arr = list =>
  Array.isArray(list) && list.length ? `ARRAY[${list.map(q).join(', ')}]::text[]` : `'{}'::text[]`;
const slugify = s =>
  String(s).toLowerCase()
    .replace(/['’]/g, '-')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

/** Kartaga qo'shiladigan OTM nomlarini tekshirish kaliti (dastur nomi yoki kodi). */
const EVIDENCE = {
  hamshira: ['60910600', 'hamshiralik'],
  stomatolog: ['60910100', 'stomatolog'],
  farmatsevt: ['60910800,60910900', 'farmatsev'],
  'maktabgacha-tarbiyachi': ['60110200', 'maktabgacha'],
  logoped: ['60110300', 'logoped'],
  murabbiy: ['60111200,61010200', 'jismoniy madaniyat'],
  jurnalist: ['60320100,60320200', 'jurnalistika'],
  tarjimon: ['60230200', 'tarjim'],
  buxgalter: ['60410200,60410300', 'buxgalter'],
  moliyachi: ['60410500,60410600', 'moliya'],
  marketolog: ['60411200,60411300', 'marketing'],
  logist: ['61010400,61040200', 'logistik'],
  'sayyohlik-mutaxassisi': ['61010100', 'turizm'],
  energetik: ['60710400,60710500,60710600', 'energetik'],
  konchi: ['60720800,60721100,60720600', 'konch'],
  veterinar: ['60840100,60840200,60840300', 'veterinar'],
  meliorator: ['60811200,60811500', 'meliorat'],
  ekolog: ['60520200,60520100', 'ekolog'],
  kiberxavfsizlik: ['60610200,60611200', 'xavfsizlik'],
};

const OLD_SLUGS = new Set([
  'shifokor', 'muhandis', 'dasturchi', 'o-qituvchi', 'yurist', 'arxitektor',
  'iqtisodchi', 'dizayner', 'psixolog', 'tadbirkor', 'agronoom',
]);
const fresh = careers.filter(c => !OLD_SLUGS.has(c.slug));
if (!fresh.length) throw new Error('Kasblar topilmadi — careers.ts o\'qilmadi?');

const missingEvidence = fresh.filter(c => !EVIDENCE[c.slug]);
if (missingEvidence.length) {
  throw new Error(`EVIDENCE jadvalida yo'q kasblar: ${missingEvidence.map(c => c.slug).join(', ')}`);
}

/** Kasb → yo'nalish kodlari (studyDirections.ts dagi bog'lanishlar). */
const codesByCareer = {};
for (const d of STUDY_DIRECTIONS) {
  for (const slug of d.careers ?? []) (codesByCareer[slug] ??= []).push(d.code);
}

const out = [];
const line = s => out.push(s);

line(`-- ============================================================================
-- Kasblar bazasi: 11 → ${careers.length} ta karta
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

BEGIN;`);

// --------------------------------------------------------------- kategoriyalar
const categories = [...new Set(fresh.map(c => c.category))];
line(`\n-- Kategoriyalar (${categories.length} ta yangi)`);
line('INSERT INTO public.career_categories (slug, name, order_index) VALUES');
line(categories.map((c, i) => `  (${q(slugify(c))}, ${q(c)}, ${100 + i})`).join(',\n'));
line('ON CONFLICT (slug) DO NOTHING;');

// -------------------------------------------------------------------- kasblar
line(`\n-- Kasblar (${fresh.length} ta)`);
for (const c of fresh) {
  line(`INSERT INTO public.careers (
  slug, category_id, name, description, long_description, icon, image,
  salary_min, salary_max, demand, study_years, education_level, work_type,
  opportunities, tags, verification_status
) VALUES (
  ${q(c.slug)},
  (SELECT id FROM public.career_categories WHERE slug = ${q(slugify(c.category))}),
  ${q(c.title)}, ${q(c.description)}, ${q(c.longDescription)}, ${q(c.icon)}, ${q(c.image || '')},
  ${n(c.salary.min)}, ${n(c.salary.max)}, ${q(c.demand)}, ${n(c.studyYears)},
  ${q(c.educationLevel)}, ${q(c.type)},
  ${arr(c.opportunities)}, ${arr(c.tags)}, 'unverified'
)
ON CONFLICT (slug) DO NOTHING;`);

  line(`WITH target AS (SELECT id FROM public.careers WHERE slug = ${q(c.slug)})
INSERT INTO public.career_skills (career_id, name, level, order_index)
SELECT t.id, v.name, v.level, v.ord FROM target t, (VALUES
${c.skills.map((s, i) => `  (${q(s.name)}, ${n(s.level)}, ${i})`).join(',\n')}
) AS v(name, level, ord)
WHERE NOT EXISTS (
  SELECT 1 FROM public.career_skills s WHERE s.career_id = t.id AND s.name = v.name
);`);

  line(`WITH target AS (SELECT id FROM public.careers WHERE slug = ${q(c.slug)})
INSERT INTO public.career_subjects (career_id, subject, importance, order_index)
SELECT t.id, v.subject, v.importance, v.ord FROM target t, (VALUES
${c.subjects.map((s, i) => `  (${q(s.name)}, ${q(s.importance)}, ${i})`).join(',\n')}
) AS v(subject, importance, ord)
ON CONFLICT (career_id, subject) DO NOTHING;`);
}

// ------------------------------------------------------ kasb–universitet bog'lash
line(`\n-- Kasb → OTM: faqat PROD'da shu yo'nalishdagi dasturi bor muassasa.`);
const pairs = fresh.flatMap(c => {
  const [codes, kw] = EVIDENCE[c.slug];
  return (c.universities ?? []).map(u => `  (${q(c.slug)}, ${q(u)}, ${q(codes)}, ${q(kw)})`);
});
line(`WITH v(career_slug, uni_name, codes, kw) AS (VALUES
${pairs.join(',\n')}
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
ON CONFLICT (career_id, university_id) DO NOTHING;`);

// ---------------------------------------------------------- kasb → yo'nalishlar
line(`\n-- Kasb → ta'lim yo'nalishlari (yangi kasblar uchun)`);
for (const c of fresh) {
  const codes = [...new Set(codesByCareer[c.slug] ?? [])];
  if (!codes.length) continue;
  line(`INSERT INTO public.career_directions (career_id, direction_id, priority, note)
SELECT c.id, sd.id, 10, ${q('2025 fanlar majmuasi — kasb kartasi kengaytirildi (2026-12-15)')}
  FROM public.careers c
  JOIN public.study_directions sd ON sd.code = ANY(${arr(codes)}::text[])
 WHERE c.slug = ${q(c.slug)}
ON CONFLICT (career_id, direction_id) DO NOTHING;`);
}

line(`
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
`);

writeFileSync(OUT, out.join('\n'), 'utf8');
console.log(
  `${OUT.replace(join(root, '\\'), '')} yozildi: ${fresh.length} kasb, ` +
    `${fresh.reduce((s, c) => s + c.skills.length, 0)} konikma, ` +
    `${fresh.reduce((s, c) => s + c.subjects.length, 0)} fan, ${pairs.length} OTM havolasi, ` +
    `${fresh.reduce((s, c) => s + new Set(codesByCareer[c.slug] ?? []).size, 0)} yo'nalish bog'lanishi`,
);
