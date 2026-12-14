import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * data.egov.uz 4-007-0006 — «Oliy ta'lim muassasalarining bakalavriat
 * yo'nalishlariga ... tanlov va o'tish ballari» (Bilim va malakalarni
 * baholash agentligi). Har qator: OTM | 8 xonali kod (+variant) | nom |
 * ta'lim shakli | til | grant | kontrakt | passing ball.
 *
 * Bu skript shu reyestrdan `university_programs` uchun idempotent SQL
 * migratsiya tayyorlaydi: mavjud qatorlarni boyitadi (kod + grant),
 * yo'q qatorlarni qo'shadi. Uydirma nom yo'q — faqat datasetdagi nom.
 */
const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..');
const DATASET_ID = '611122b5db32b99538e08274';
const SOURCE_URL = `https://data.egov.uz/data/${DATASET_ID}`;
const CACHE = resolve(ROOT, 'local-stack/.egov-dataset-cache.json');
const UNI_CACHE = resolve(ROOT, 'local-stack/.egov-universities-cache.json');
const OUT = resolve(ROOT, 'supabase/migrations/20261215151000_egov_bakalavr_programs.sql');
const PAGE = 2000;

/** Rasmiy nomlarimizdagi apostrof uslubi: to'g'ridan-to'g'ri ' (U+0027). */
function toDbApostrophe(value) {
  return String(value).replace(/[ʻʼ’‘`´]/g, "'");
}

/** Solishtirish uchun: kichik harf, qo'shimcha belgilar bo'shliqqa. */
function norm(value) {
  return toDbApostrophe(value)
    .toLowerCase()
    .replace(/[()[\].,;:«»"“”–—-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Reyestr (1-005-0028) bilan qabul qilish reyestridagi (4-007-0006) OTM nomlari
 * farq qiladi: rasmiy qayta nomlashlar, qisqartmalar va ter xatolari. Faqat
 * qo'lda tekshirilgan juftliklar — umumiy "fuzzy" moslash yo'q, chunki noto'g'ri
 * biriktirish boshqa universitetga yo'nalish yozish demakdir.
 */
const ALIAS_PAIRS = [
  ['Navoiy davlat univeristeti', 'Navoiy davlat universiteti'], // reyestr: ter xatosisiz
  ['Buxoro davlat tibbiyot instituti', 'Buxoro tibbiyot instituti'],
  ['“Cyber university” davlat universiteti', 'Cyber university'],
  ['Namangan davlat chet tillari instituti', 'Namangan davlat chet tillar instituti'],
  ['Toshkent davlat tibbiyot akademiyasi Termiz filiali', 'Toshkent davlat tibbiyot universiteti Termiz filiali'],
  ['Toshkent davlat tibbiyot akademiyasi Chirchiq filiali', 'Toshkent davlat tibbiyot universiteti Chirchiq filiali'],
  [
    '“Toshkent irrigatsiya va qishloq xo‘jaligini mexanizatsiyalash muhandislari instituti” milliy tadqiqotlar universiteti',
    '"Toshkent irrigatsiya va qishloq xo\'jaligini mexanizatsiyalash muhandislari instituti" milliy tadqiqot universiteti',
  ],
  ['Denov tadbirkorlik va pedagogika instituti', 'Samarqand davlat universitetining Denov tadbirkorlik va pedagogika instituti'],
  ['Milliy estrada san\'ati instituti', 'O\'zbekiston davlat konservatoriyasi huzuridagi Milliy estrada san\'ati instituti'],
];
const ALIAS = new Map(ALIAS_PAIRS.map(([from, to]) => [norm(from), norm(to)]));
// Kalit — aliasdan KEYINGI nom (agregatsiya shu kalit saqlanadi), qiymat —
// bizning katalogdagi yozuv shakli (SQL shu nom orqali ulanadi).
const ALIAS_LABEL = new Map(ALIAS_PAIRS.map(([, to]) => [norm(to), to]));

function otmKey(name) {
  const n = norm(name);
  return ALIAS.get(n) ?? n;
}

async function fetchDataset() {
  if (existsSync(CACHE) && process.argv.includes('--cached')) {
    return JSON.parse(readFileSync(CACHE, 'utf8'));
  }
  const all = [];
  let count = null;
  for (let offset = 0; count === null || offset < count; offset += PAGE) {
    const res = await fetch('https://data.egov.uz/apiClient/Main/GetMainData?GuidId=' + DATASET_ID, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'user-agent': 'Mozilla/5.0',
        referer: SOURCE_URL,
      },
      body: JSON.stringify({ guidId: DATASET_ID, fields: {}, limit: PAGE, offset }),
    });
    if (!res.ok) throw new Error(`dataset ${res.status}`);
    const json = await res.json();
    const result = json.result ?? {};
    count = Number(result.count ?? 0);
    const data = result.data ?? [];
    if (!data.length) break;
    for (const r of data) {
      const c = r.tableColumn;
      all.push({
        otm: c.OTM.data,
        dirid: String(c.dirid.data),
        dirnm: c.dirnm.data,
        emnm: c.emnm.data,
        langnm: c.langnm.data,
        grant: Number(c.grantnm.data || 0),
      });
    }
    console.log(`  yuklandi: ${all.length}/${count}`);
  }
  writeFileSync(CACHE, JSON.stringify(all));
  return all;
}

/**
 * OTM katalogi (prod anon REST) — SQL yozuvlari shu nomlar orqali ulanadi.
 * Skript tashqi dump fayliga muhtoj bo'lmasligi uchun shu yerda tortiladi.
 */
async function fetchUniversities() {
  if (existsSync(UNI_CACHE) && process.argv.includes('--cached')) {
    return JSON.parse(readFileSync(UNI_CACHE, 'utf8'));
  }
  let baseUrl = '';
  let anonKey = '';
  for (const file of ['.env.local', '.env.production', '.env']) {
    const p = resolve(ROOT, file);
    if (!existsSync(p)) continue;
    const src = readFileSync(p, 'utf8');
    baseUrl ||= src.match(/^VITE_SUPABASE_URL=(.+)$/m)?.[1].trim().replace(/^"|"$/g, '') ?? '';
    anonKey ||=
      src.match(/^VITE_SUPABASE_ANON_KEY=(.+)$/m)?.[1].trim().replace(/^"|"$/g, '') ??
      src.match(/^VITE_SUPABASE_PUBLISHABLE_KEY=(.+)$/m)?.[1].trim().replace(/^"|"$/g, '') ??
      '';
  }
  if (!baseUrl || !anonKey) {
    throw new Error('.env* ichida VITE_SUPABASE_URL / ANON_KEY topilmadi — OTM katalogi o‘qilmadi.');
  }
  const all = [];
  for (let from = 0; ; from += 1000) {
    const qs = new URLSearchParams({
      select: 'id,slug,name', order: 'slug.asc', offset: String(from), limit: '1000',
    });
    const res = await fetch(`${baseUrl}/rest/v1/universities?${qs}`, {
      headers: { apikey: anonKey, authorization: `Bearer ${anonKey}` },
    });
    if (!res.ok) throw new Error(`universities ${res.status}`);
    const rows = await res.json();
    all.push(...rows);
    if (rows.length < 1000) break;
  }
  if (!all.length) throw new Error('OTM katalogi bo‘sh — migratsiya nomlarni bog‘lay olmaydi.');
  writeFileSync(UNI_CACHE, JSON.stringify(all));
  return all;
}

const q = v => (v === null || v === undefined ? 'null' : `'${String(v).replace(/'/g, "''")}'`);
const qn = v => q(toDbApostrophe(v));

const rows = await fetchDataset();
const catalogSrc = readFileSync(resolve(ROOT, 'src/data/studyDirections.ts'), 'utf8');
const catalog = new Map();
for (const m of catalogSrc.matchAll(/row\('(\d{8})',\s*'([^']*)'/g)) catalog.set(m[1], m[2]);

// (OTM, nom) → { kodlar:Set, grant, eng koproq dirnm }
const agg = new Map();
for (const r of rows) {
  const key = otmKey(r.otm);
  const nm = norm(r.dirnm);
  const slot = agg.get(key) || { otm: r.otm, key, names: new Map() };
  const entry = slot.names.get(nm) || { display: r.dirnm, codes: new Map(), grant: false, seen: 0 };
  entry.display = r.dirnm;
  entry.seen++;
  const code = r.dirid.slice(0, 8);
  if (/^\d{8}$/.test(code)) entry.codes.set(code, (entry.codes.get(code) ?? 0) + 1);
  if (r.grant > 0) entry.grant = true;
  slot.names.set(nm, entry);
  agg.set(key, slot);
}

const out = [];
let ambiguous = 0;
let catalogNamed = 0;
for (const slot of agg.values()) {
  for (const entry of slot.names.values()) {
    // Kod faqat bitta 8 xonali kod ishonchli bo'lsa yoziladi va u bizning
    // milliy tasnifimizda (gov.uz PDF) bo'lishi kerak.
    let code = null;
    if (entry.codes.size === 1) {
      const [only] = entry.codes.keys();
      if (catalog.has(only)) code = only;
    } else if (entry.codes.size > 1) {
      const sorted = [...entry.codes.entries()].sort((a, b) => b[1] - a[1]);
      if (sorted[0][1] > sorted[1][1] && catalog.has(sorted[0][0])) code = sorted[0][0];
      else ambiguous++;
    }
    const name = code ? catalog.get(code) : toDbApostrophe(entry.display);
    if (code && name !== toDbApostrophe(entry.display)) catalogNamed++;
    out.push({
      otm: ALIAS_LABEL.get(slot.key) ?? slot.otm,
      otmKey: slot.key,
      name,
      code,
      grant: entry.grant,
    });
  }
}

// Universitet nomlari bizning katalogimizda borligi tekshiriladi (prod katalogi).
const unis = await fetchUniversities();
const uniByKey = new Map(unis.map(u => [norm(u.name), u]));
const linked = out.filter(o => uniByKey.has(o.otmKey));
const orphan = out.filter(o => !uniByKey.has(o.otmKey));
const orphanOtm = [...new Set(orphan.map(o => o.otm))];

console.log('\n=== hisobot ===');
const aliasHits = [...agg.values()].filter(s => norm(s.otm) !== s.key);
for (const s of aliasHits) {
  console.log(`  alias: "${s.otm}" → ${uniByKey.get(s.key)?.name ?? '(katalogda yoq)'}`);
}
console.log('dataset qatori:', rows.length, '| (OTM, nom) juftligi:', out.length);
console.log('katalogga moslashgan OTM:', new Set(linked.map(o => o.otmKey)).size, '| nomdan tashqari:', orphanOtm.length);
console.log('  yo‘nalish kodi qo‘yildi:', linked.filter(o => o.code).length);
console.log('  kod noaniq (bir nom → bir necha kod):', ambiguous);
console.log('  grant qatori:', linked.filter(o => o.grant).length);
console.log('  nom milliy tasnif bo‘yicha tiklandi:', catalogNamed);
console.log('katalogda topilmagan OTM nomlari:');
for (const n of orphanOtm) console.log('   -', n, `(${out.filter(o => o.otm === n).length} yo‘nalish)`);

const values = linked
  .sort((a, b) => a.otmKey.localeCompare(b.otmKey) || a.name.localeCompare(b.name, 'uz'))
  .map(o => `  (${qn(o.otm)}, ${qn(o.name)}, ${o.code ? q(o.code) : 'null'}, ${o.grant ? 'true' : 'false'})`)
  .join(',\n');

const today = new Date().toISOString().slice(0, 10);
const sql = `-- data.egov.uz 4-007-0006 reyestridagi bakalavriat yo'nalishlari — yangilanish.
--
-- Manba: ${SOURCE_URL}
-- (Bilim va malakalarni baholash agentligi; qatorlar ${today} holatiga yuklab olindi).
--
-- Nima qilinadi:
--   1) mavjud \`university_programs\` qatorlariga milliy tasnif kodi (8 xonali) va
--      rasmiy grant ma'lumoti yoziladi;
--   2) reyestrda bor, lekin bazamizda yo'q yo'nalish qatorlari qo'shiladi;
--   3) nomlar solishtirishda apostrof/vergul farqi hisobga olinmaydi
--      (\`public.norm_program_name\`).
--
-- Hech narsa uydirmaydi: nom — datasetdagi rasmiy nom (milliy tasnifda bo'lsa
-- shu yerdagi imlo), \`direction_code\` faqat kod bitta nomga ishonchli
-- bog'lansa qo'yiladi, aks holda NULL. \`verification_status\` o'zgarmaydi.
-- Qatorlar soni: ${linked.length} (OTM lar: ${new Set(linked.map(o => o.otmKey)).size}).

BEGIN;

CREATE TEMP TABLE _egov_src ON COMMIT DROP AS
SELECT min(x.otm) AS otm,
       min(x.name) AS name,
       min(x.code) AS code,
       bool_or(x.is_grant) AS is_grant,
       x.otm_key,
       x.name_key
  FROM (
    SELECT v.otm, v.name, v.code, v.is_grant,
           public.norm_program_name(v.otm) AS otm_key,
           public.norm_program_name(v.name) AS name_key
      FROM (VALUES
${values}
) AS v(otm, name, code, is_grant)
  ) x
 GROUP BY x.otm_key, x.name_key;

-- 1) Mavjud qatorlarni boyitish: kod, grant va (agar bo'lmasa) manba.
UPDATE public.university_programs p
   SET direction_code = COALESCE(p.direction_code, s.code),
       has_grant = p.has_grant OR s.is_grant,
       source_url = COALESCE(p.source_url, ${q(SOURCE_URL)})
  FROM public.universities u
  JOIN _egov_src s ON s.otm_key = public.norm_program_name(u.name)
 WHERE u.id = p.university_id
   AND p.degree_level = 'bakalavr'
   AND public.norm_program_name(p.name) = s.name_key;

-- 2) Reyestrda bor, bazada yo'q qatorlar.
INSERT INTO public.university_programs (
  university_id, name, degree_level, has_grant, direction_code, verification_status, source_url
)
SELECT u.id, s.name, 'bakalavr', s.is_grant, s.code, 'unverified', ${q(SOURCE_URL)}
  FROM _egov_src s
  JOIN public.universities u ON public.norm_program_name(u.name) = s.otm_key
 WHERE NOT EXISTS (
   SELECT 1 FROM public.university_programs p
    WHERE p.university_id = u.id
      AND p.degree_level = 'bakalavr'
      AND public.norm_program_name(p.name) = s.name_key
 );

COMMIT;
`;
writeFileSync(OUT, sql);
console.log('\nyozildi:', OUT, '| hajmi:', (sql.length / 1024).toFixed(1), 'KB');
