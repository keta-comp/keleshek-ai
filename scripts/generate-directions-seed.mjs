/**
 * Rasmiy o'qish yo'nalishlari migratsiyasini generatsiya qiladi.
 *
 * Manba: src/data/studyDirections.ts (har qator source_url bilan keladi).
 * Chiqish: supabase/migrations/20261214001000_study_directions_seed.sql
 *
 * Ishlatish: node scripts/generate-directions-seed.mjs
 *
 * Nima uchun migratsiya: seed.sql `ON CONFLICT DO NOTHING` qiladi — ya'ni
 * kod o'zgarsa (fanlar majmuasi yangilansa) eski qator turgan joyida qoladi.
 * Bu fayl DO UPDATE bilan yozadi, shuning uchun PROD va lokal bir xil bankda.
 */
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const OUT = join(root, 'supabase', 'migrations', '20261214001000_study_directions_seed.sql');

const { STUDY_DIRECTIONS } = await import(pathToFileURL(join(root, 'src/data/studyDirections.ts')).href);

const q = v => (v === null || v === undefined ? 'null' : `'${String(v).replace(/'/g, "''")}'`);

const seen = new Set();
const rows = STUDY_DIRECTIONS.filter(d => {
  if (!/^\d{8}$/.test(d.code) || seen.has(d.code)) return false;
  seen.add(d.code);
  return true;
});
if (rows.length !== new Set(STUDY_DIRECTIONS.map(d => d.code)).size) {
  console.warn('Ogohlantirish: takrorlangan kodlar bitta qatorga birlashtirildi.');
}

const out = [];
const line = s => out.push(s);

line(`-- ============================================================================
-- Rasmiy o'qish yo'nalishlari — manba bilan qatorlar (avtomatik yaratildi).
-- Generator: node scripts/generate-directions-seed.mjs
--
-- Qoida: qatorsiz ma'lumot YO'Q. Har bir qator source_url va source_year bilan
-- keladi (rasmiy fanlar majmuasi PDFi yoki OTMning qabul sahifasi). Kod
-- bo'yicha DO UPDATE — fanlar majmuasi yangilanganda qator eski holatda
-- qolmaydi.
-- ============================================================================

BEGIN;`);

line(`
-- Yo'nalishlar (${rows.length})`);
line(`INSERT INTO public.study_directions
  (code, name, group_name, degree_level, fan1, fan2, fan_note, source_row, source_url, source_year, verification_status) VALUES`);
line(
  rows
    .map(d =>
      `  (${q(d.code)}, ${q(d.name)}, ${q(d.group ?? null)}, ${q(d.degree ?? 'bakalavr')}, ${q(d.fan1)}, ${q(d.fan2)}, ${q(d.note ?? null)}, ${d.sourceRow ?? 'null'}, ${q(d.sourceUrl)}, ${q(d.sourceYear ?? null)}, ${q(d.verification ?? 'verified')})`,
    )
    .join(',\n'),
);
line(`ON CONFLICT (code) DO UPDATE SET
  name = EXCLUDED.name,
  group_name = EXCLUDED.group_name,
  degree_level = EXCLUDED.degree_level,
  fan1 = EXCLUDED.fan1,
  fan2 = EXCLUDED.fan2,
  fan_note = EXCLUDED.fan_note,
  source_row = EXCLUDED.source_row,
  source_url = EXCLUDED.source_url,
  source_year = EXCLUDED.source_year,
  verification_status = EXCLUDED.verification_status,
  is_active = true,
  updated_at = now();`);

line('\n-- Kasb → yo\'nalish bog\'lanishlari');
for (const d of rows) {
  if (!d.careers?.length) continue;
  line(
    `INSERT INTO public.career_directions (career_id, direction_id, priority, note)\nSELECT c.id, sd.id, ${Number(d.priority ?? 0)}, ${q(`${d.sourceYear ?? ''} fanlar majmuasi`)}\n  FROM public.careers c JOIN public.study_directions sd ON sd.code = ${q(d.code)}\n WHERE c.slug = ANY(ARRAY[${d.careers.map(q).join(', ')}]::text[])\nON CONFLICT (career_id, direction_id) DO UPDATE SET priority = EXCLUDED.priority;`,
  );
}

line(`
-- Tekshiruv: har yo'nalishda manba va kamida bitta kasb bog'lanishi bo'lishi kerak.
SELECT count(*) AS yonalish, count(*) FILTER (WHERE source_url IS NULL) AS manbasiz,
       count(*) FILTER (WHERE source_row IS NULL) AS qatorsiz
  FROM public.study_directions;
SELECT c.slug, count(*) AS yonalish FROM public.career_directions cd
  JOIN public.careers c ON c.id = cd.career_id GROUP BY c.slug ORDER BY c.slug;

COMMIT;
`);

writeFileSync(OUT, out.join('\n'), 'utf8');
const links = rows.reduce((s, d) => s + (d.careers?.length ?? 0), 0);
console.log(`${OUT.replace(root + '\\', '')} yozildi: ${rows.length} yo'nalish, ${links} kasb bog'lanishi`);
