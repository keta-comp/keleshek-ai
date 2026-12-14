/**
 * OTM saytlaridan yig'ilgan bakalavr dasturlarini tekshirib bazaga kiritadi.
 *
 * Ishlatish:
 *   node local-stack/import-programs.mjs --file local-stack/tmp-programs-x.json [--write] [--apply]
 *
 *   --file   staging JSON (format pastda yozilgan)
 *   --write  supabase/migrations/20261215120000_programs_from_sites.sql yozadi
 *   --apply  lokal stack'da bajaradi (server TO'XTATILGAN bo'lishi shart — AGENTS.md)
 *   --out    migratsiya fayli nomi (--write bilan)
 *   --delete-from <url-oldi>  shu manbaning eski qatorlarini bir tranzaksiyada almashtiradi
 *
 * Uydirma ma'lumot kiritilmaydi: `source_url`i bo'lmagan butun mancha rad
 * etiladi, `has_grant` faqat manba ochiq aytgan bo'lsa true, yozilgan qatorlar
 * `needs_review` holatida kiradi (inson ko'rigi kerak).
 *
 * Staging formati:
 * {
 *   "fetched_at": "2026-12-15",
 *   "sources": [{
 *     "university_id": "uuid",
 *     "university": "nom (faqat hisobot uchun)",
 *     "source_url": "https://…",
 *     "source_note": "…",
 *     "status": "found" | "no_public_list" | "site_dead" | "not_found",
 *     "programs": [{ "name": "…", "code": "60110100", "duration": 4,
 *                    "tuition_min": 12000000, "tuition_max": null,
 *                    "language": "o'zbek", "grant": false }]
 *   }]
 * }
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..');
const arg = name => {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : null;
};
const flag = name => process.argv.includes(name);

const FILE = arg('--file') ? resolve(arg('--file')) : '';
const OUT_NAME = arg('--out') || '20261215120000_programs_from_sites.sql';
if (!FILE || !existsSync(FILE)) {
  console.error("Ishlatish: node local-stack/import-programs.mjs --file <staging.json> [--write] [--apply]");
  process.exit(1);
}

/** Dastursiz 114 OTM ro'yxati — yozuvlar shu to'plamdan chiqmasligi kerak. */
const ALLOW_LIST = join(HERE, 'tmp-no-programs-unis.json');
const allowed = existsSync(ALLOW_LIST)
  ? new Map(JSON.parse(readFileSync(ALLOW_LIST, 'utf8')).map(u => [u.id, u]))
  : null;
if (!allowed) console.log("Ogohlantirish: tmp-no-programs-unis.json topilmadi — ID tekshiruvi o'tkazib yuborildi.");

/** Milliy tasnif (src/data/studyDirections.ts) — 8 xonali kodlar shu yerda. */
const catalog = new Map();
const catalogSrc = readFileSync(join(ROOT, 'src', 'data', 'studyDirections.ts'), 'utf8');
for (const m of catalogSrc.matchAll(/row\('(\d{8})',\s*'([^']*)'/g)) catalog.set(m[1], m[2]);

/** Bazadagi imlo uslubi: apostrof — oddiy ' (U+0027). */
const toDbApostrophe = v => String(v).replace(/[ʻʼ‘`´]/g, "'");
const clean = v => toDbApostrophe(String(v ?? '').replace(/\s+/g, ' ').trim());

// Menyu/sarlavha chiqindilari dastur nomi bo'la olmaydi.
const JUNK = /^(bosh sahifa|asosiy sahifa|yangiliklar|tadbirlar|abituriyent(lar)?|kontakt(lar)?|about|home|news|yo'nalishlar)$/i;
const CODE_RE = /^\d{8}$/;

function toInt(v, { min, max } = {}) {
  if (v === null || v === undefined || v === '') return null;
  const n = Math.round(Number(String(v).replace(/[\s,\u00a0]/g, '').replace(/[^\d.-]/g, '')));
  if (!Number.isFinite(n)) return null;
  if (min !== undefined && n < min) return null;
  if (max !== undefined && n > max) return null;
  return n;
}

const q = v => (v === null || v === undefined ? 'null' : `'${String(v).replace(/'/g, "''")}'`);

const staging = JSON.parse(readFileSync(FILE, 'utf8'));
const fetchedAt = clean(staging.fetched_at) || new Date().toISOString().slice(0, 10);
const problems = [];
const rows = [];
const skipped = [];

for (const src of staging.sources ?? []) {
  const uni = allowed?.get(src.university_id);
  if (allowed && !uni) {
    problems.push(`Noma'lum university_id: ${src.university_id} (${src.university ?? '—'})`);
    continue;
  }
  const name0 = uni?.name ?? src.university ?? src.university_id;
  const status = clean(src.status) || 'found';
  if (status !== 'found') {
    skipped.push({ name: name0, status, note: clean(src.source_note) });
    continue;
  }
  const sourceUrl = clean(src.source_url);
  if (!/^https?:\/\//i.test(sourceUrl)) {
    problems.push(`${name0}: source_url yo'q yoki noto'g'ri — butun mancha o'tkazib yuborildi`);
    continue;
  }
  const uniName = clean(name0).toLowerCase();
  const seen = new Set();
  for (const p of src.programs ?? []) {
    const name = clean(p.name);
    if (name.length < 4 || name.length > 220) {
      problems.push(`${name0}: nom juda qisqa yoki uzun — "${name}"`);
      continue;
    }
    if (JUNK.test(name) || !/[a-zəҹ]/i.test(name)) {
      problems.push(`${name0}: nom dasturga o'xshamaydi — "${name}"`);
      continue;
    }
    if (name.toLowerCase() === uniName) {
      problems.push(`${name0}: dastur nomi universitet nomi bilan bir xil`);
      continue;
    }
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    const code = clean(p.code);
    if (code && !CODE_RE.test(code)) problems.push(`${name0}: kod 8 raqamli emas — "${code}" (${name})`);
    else if (code && catalog.size && !catalog.has(code)) problems.push(`${name0}: kod tasnifda yo'q — ${code} (${name})`);
    rows.push({
      university_id: src.university_id,
      name,
      degree_level: clean(p.degree_level) || 'bakalavr',
      code: CODE_RE.test(code) && (!catalog.size || catalog.has(code)) ? code : null,
      duration: toInt(p.duration, { min: 1, max: 8 }),
      // `tuition_min/max` — `integer` (2147483647 gacha); yillik narx shu
      // chegaradan chiqsa umuman yozilmaydi ( noto'g'ri son ko'rsatishdan
      // ko'ra ma'lumotsiz yaxshi).
      tuition_min: toInt(p.tuition_min, { min: 100000, max: 2_147_483_647 }),
      tuition_max: toInt(p.tuition_max, { min: 100000, max: 2_147_483_647 }),
      language: clean(p.language) || null,
      grant: p.grant === true,
      source_url: sourceUrl,
    });
  }
}

const byUni = new Map();
for (const r of rows) byUni.set(r.university_id, (byUni.get(r.university_id) ?? 0) + 1);

console.log(`Manbalar: ${(staging.sources ?? []).length} ta`);
console.log(`Yozuvlar: ${rows.length} ta, ${byUni.size} ta OTMda`);
if (skipped.length) {
  console.log(`Ochiq dasturlar ro'yxati topilmagan: ${skipped.length} ta OTM`);
  for (const s of skipped) console.log(`  – ${s.name} [${s.status}]${s.note ? ' ' + s.note : ''}`);
}
if (problems.length) {
  console.log(`Rad etilgan: ${problems.length} ta`);
  for (const p of problems.slice(0, 40)) console.log(`  ! ${p}`);
  if (problems.length > 40) console.log(`  … yana ${problems.length - 40} ta`);
}
if (!rows.length) {
  console.log("Yozuv yo'q — hech narsa yozilmadi.");
  process.exit(0);
}

const values = rows
  .map(r =>
    `  (${q(r.university_id)}, ${q(r.name)}, ${q(r.degree_level)}, ${q(r.code)}, ${r.duration ?? 'null'}, ` +
    `${r.tuition_min ?? 'null'}, ${r.tuition_max ?? 'null'}, ${q(r.language)}, ${r.grant ? 'true' : 'false'}, ${q(r.source_url)})`
  )
  .join(',\n');

const insertSql = `-- Oliy ta'lim dasturlari — tashqi rasmiy manbadan (${fetchedAt}).
--
-- Har qator o'z source_url'idagi sahifadan olingan; uydirma nom yo'q.
-- Portaldagi nomlar faqat imlo bo'yicha tozalanadi (tutuq belgisi, turkcha
-- atamalar) — ma'no va manba o'zgarmaydi, qatorlar «needs_review» holatida.
-- Tekshiruv: node local-stack/import-programs.mjs --file <staging.json>
-- Maqbuli hali inson ko'rigidan o'tmagan — verification_status = 'needs_review'.
-- Takror ishlatish mumkin: (university_id, name, degree_level) unikal.
-- Qatorlar soni: ${(rows.length).toLocaleString('uz-UZ')}, OTMlar: ${byUni.size}.

INSERT INTO public.university_programs (
  id, university_id, name, degree_level, direction_code, duration_years,
  tuition_min, tuition_max, language, has_grant, verification_status, source_url, created_at
)
SELECT gen_random_uuid(), v.university_id::uuid, v.name::text, v.degree_level::text,
       v.direction_code::text, v.duration_years::int, v.tuition_min::int, v.tuition_max::int,
       v.language::text, v.has_grant::boolean, 'needs_review', v.source_url::text, now()
  FROM (VALUES
${values}
) AS v(university_id, name, degree_level, direction_code, duration_years, tuition_min, tuition_max, language, has_grant, source_url)
ON CONFLICT (university_id, name, degree_level) DO UPDATE
   SET direction_code = COALESCE(excluded.direction_code, university_programs.direction_code),
       duration_years = COALESCE(excluded.duration_years, university_programs.duration_years),
       tuition_min    = COALESCE(excluded.tuition_min, university_programs.tuition_min),
       tuition_max    = COALESCE(excluded.tuition_max, university_programs.tuition_max),
       language       = COALESCE(excluded.language, university_programs.language),
       has_grant      = university_programs.has_grant OR excluded.has_grant,
       source_url     = excluded.source_url;
`;

/**
 * `--delete-from <url-oldi>` — shu manbadan avval yozilgan qatorlarni yangilari
 * bilan almashtiradi (masalan imlo tuzatilgandan keyin qayta import). Bir
 * tranzaksiyada bajariladi: qatorlar bir zumda yo'qolib qolmaydi.
 */
const WIPE = arg('--delete-from');
const sql = WIPE
  ? `BEGIN;

DELETE FROM public.university_programs
 WHERE source_url LIKE ${q(WIPE + '%')};

${insertSql}
COMMIT;
`
  : insertSql;

if (flag('--write')) {
  const out = join(ROOT, 'supabase', 'migrations', OUT_NAME);
  if (existsSync(out) && !flag('--force')) {
    console.error(`Mavjud: ${out} (yozish uchun --force qo'shing)`);
    process.exit(1);
  }
  writeFileSync(out, sql, 'utf8');
  console.log(`Yozildi: ${out}`);
} else {
  const preview = join(HERE, 'tmp-programs-preview.sql');
  writeFileSync(preview, sql, 'utf8');
  console.log(`Preview: ${preview} (--write bilan migratsiyaga chiqariladi)`);
}

if (flag('--apply')) {
  const { openStack } = await import('./db.mjs');
  const stack = await openStack({});
  await stack.exec(sql);
  const n = await stack.query('select count(*)::int as n from public.university_programs');
  console.log(`Lokal bazada jami dasturlar: ${n.rows[0].n}`);
  await stack.close();
}
