#!/usr/bin/env node
/**
 * Til qamrovini o'lchaydi:
 *   1) kataloglar kalitlari (takror kalitlar bilan),
 *   2) `t('…')` / `tr('…')` ichidagi manba qatorlar va ularning tarjima holati,
 *   3) t('…') ichiga olinmagan o'zbekcha qatorlar (taxminiy, tekshirish uchun).
 *
 * Ishlatish: node scripts/i18n-audit.mjs [--missing 40] [--json] [--files]
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(new URL('.', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'), '..');
const SRC = path.join(ROOT, 'src');
const LOCALES = ['kaa', 'ru', 'en'];

const argv = process.argv.slice(2);
const flagNumber = (name, fallback) => {
  const i = argv.indexOf('--' + name);
  return i >= 0 && argv[i + 1] ? Number(argv[i + 1]) : fallback;
};
const asJson = argv.includes('--json');
const showFiles = argv.includes('--files');
const missingLimit = flagNumber('missing', 25);

const APOSTROPHES = /[\u02BB\u02BC\u2018\u2019`']/g;
const canonical = text => text.replace(APOSTROPHES, "'").replace(/\s+/g, ' ').trim();

/** Katalog faylini chiziqlar bo'yicha o'qiydi (TS import qilmasdan). */
function parseCatalog(locale) {
  const dir = path.join(SRC, 'i18n', 'strings', locale);
  if (!fs.existsSync(dir)) return { keys: new Map(), dupes: [] };
  const keys = new Map();
  const dupes = [];
  const ENTRY_RE =
    /^\s*(?:"((?:\\.|[^"\\])*)"|'((?:\\.|[^'\\])*)'|([A-Za-z_$][\w$]*))\s*:\s*(?:"((?:\\.|[^"\\])*)"|'((?:\\.|[^'\\])*)')\s*,?\s*$/;
  // Ikki qatorli yozuv: kalit alohida qatorda, qiymati keyingi qatorda.
  const KEY_ONLY_RE = /^\s*("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[A-Za-z_$][\w$]*)\s*:\s*$/;
  const VALUE_RE = /^\s*("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')\s*,?\s*$/;
  for (const file of fs.readdirSync(dir)) {
    if (file === 'index.ts' || !file.endsWith('.ts')) continue;
    const lines = fs.readFileSync(path.join(dir, file), 'utf8').split('\n');
    lines.forEach((line, i) => {
      let key;
      let value;
      const m = line.match(ENTRY_RE);
      if (m) {
        key = m[1] ?? m[2] ?? m[3] ?? '';
        value = m[4] ?? m[5] ?? '';
      } else {
        const solo = line.match(KEY_ONLY_RE);
        const next = lines[i + 1]?.match(VALUE_RE);
        if (!solo || !next) return;
        key = solo[1].slice(1, -1);
        value = next[1].slice(1, -1);
      }
      key = key.replace(/\\(.)/g, '$1');
      value = value.replace(/\\(.)/g, '$1');
      if (!key || key.startsWith('//')) return;
      const canon = canonical(key);
      const translated = Boolean(value.trim()) && value !== key;
      // Takror kalit faqat *xil natija* berganda muammo: `i18n-merge --unify`
      // barcha yozuvarlarni bitta qiymatga keltiradi, shuning uchun bir xil
      // qiymatli takror shunchaki arxiv shovqini.
      const prev = keys.get(canon);
      if (prev) {
        if (prev.value !== value || prev.translated !== translated) {
          dupes.push({ key: canon, first: prev.file, again: file, a: prev.value, b: value });
        }
        if (!prev.translated && translated) keys.set(canon, { file, translated, value });
      } else keys.set(canon, { file, translated, value });
    });
  }
  return { keys, dupes };
}

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(p, out);
    else if (/\.(ts|tsx)$/.test(entry.name) && !p.includes(path.join('i18n', 'strings'))) out.push(p);
  }
  return out;
}

/** t('...') / tr('...') — birinchi argumentdagi har qanday qotirish turi. */
const CALL_RE = /\b(?:t|tr)\(\s*('(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\])*`)/g;
/** O'zbekcha qator belgilari: tutash belgisi yoki tez-tez uchraydigan so'zlar. */
const UZ_SIGNAL =
  /(^|\s)(va|bilan|uchun|haqida|emas|emassiz|mavjud|yuz berdi|qayta|davom|savol|natija|natijalar|kurs|kurslar|talaba|o'quvchi|to'lov|xabar|sana|oylik|kunlik|bepul|narx|imkoniyat|tekshir|ishlash|qo'sh|o'rniga)(\s|$|[!?.:])/i;
const LITERAL_RE = /('(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*")/g;
/**
 * Tarjimasi kalitning o'zi bilan bir xil bo'lgan yozmalar — bu «unutilgan»
 * emas, shuning uchun qamrovdan tashqarida hisoblanadi:
 *  - `INVARIANT_ALL`: qisqartma, brend va texnika atamalari;
 *  - `INVARIANT_LOCALES`: o'sha tilda ham xuddi shunday yoziladigan so'zlar
 *    (qaraqalpoq lotin yozuvidagi xalqara atamalar);
 *  - shablonlar: `{…}` bo'laklarini olib tashlaganda harf qolmaydi.
 */
const INVARIANT_ALL = ['CSV', 'PDF', '.', 'Keleshek AI', 'Brain Arena', 'video', 'test', '10s'];
const INVARIANT_LOCALES = {
  kaa: [
    'Katalog', 'Kurslar', 'Kurs', 'Jurnal', 'Statistika', 'Kim', 'Sertifikat', 'Pauza', 'Tezlik', 'modul', 'Modul', 'Foto', 'Berildi',
    // Qaraqalpoq lotin yozuwinda bu so'zler o'zbekcha bilan bir xil jazıladı.
    'Til', 'Profil', 'Universitet', 'Rejam', 'ta',
  ],
  en: ['Mentor', 'video: {filename}', 'KELESHEK AI mentor'],
  ru: [],
};
const PLACEHOLDER_RE = /\{[^}]*\}/;
const isInvariant = (locale, canon) =>
  INVARIANT_ALL.includes(canon) ||
  (INVARIANT_LOCALES[locale] ?? []).includes(canon) ||
  (PLACEHOLDER_RE.test(canon) && !/[a-zʻʼ'’]/i.test(canon.replace(/\{[^}]*\}/g, ' ')));

const sources = new Map();
const unwrapped = new Map();
// Kataloglar avval o'qiladi: yuqoridagi kalitlar quyidagi "o'rmalanmagan"
// taxminini to'g'irlash uchun kerak (qator `t(ozgaruvchi)` orqali chiqadi).
const catalogs = Object.fromEntries(LOCALES.map(l => [l, parseCatalog(l)]));
const knownKeys = new Set(LOCALES.flatMap(l => [...catalogs[l].keys.keys()]));

/** Mobil ilova ham shu katalogdan foydalanadi — qamrovga u ham kiradi.
 *  `apps/mobile-teacher` ustozlar uchun alohida qobiq: o'z `t()` qatorlari bor,
 *  shuning uchun u ham skanlanishi shart (aks holda yangi so'z kuzatuvsiz qoladi). */
const SCAN_ROOTS = [
  SRC,
  path.join(ROOT, 'apps', 'mobile', 'src'),
  path.join(ROOT, 'apps', 'mobile-teacher', 'src'),
].filter(d => fs.existsSync(d));

for (const file of SCAN_ROOTS.map(d => walk(d)).flat()) {
  const raw = fs.readFileSync(file, 'utf8');
  const rel = path.relative(ROOT, file).replace(/\\/g, '/');
  const withoutCalls = raw.replace(CALL_RE, (whole, first) => {
    let value = first.slice(1, -1);
    if (first[0] === '`' && value.includes('${')) {
      value = value.split(/\$\{[^}]*\}/).map(part => part.trim()).filter(Boolean).join(' {x} ');
    }
    value = value.replace(/\\(['"`\\])/g, '$1').trim();
    if (value) sources.set(canonical(value), { display: value, files: (sources.get(canonical(value))?.files ?? 0) + 1 });
    return '';
  });

  /* `src/data` — davlat tasnifidagi rasmiy nomlar (yo'nalish kodlari, fanlar,
     O'TM nomlari): ular tarjima qilinmaydi, shuning uchun «o'rmalanmagan»
     taxmini bu fayllarga qo'llanilmaydi. `t()`/`tr()` ichidagi qatorlar
     yuqoridagi siklda allaqachon hisobga olindi. */
  if (rel.startsWith('src/data/')) continue;

  let hits = 0;
  for (const [, literal] of withoutCalls.matchAll(LITERAL_RE)) {
    const inner = literal.slice(1, -1).replace(/\\(['"`\\])/g, '$1');
    if (!/[a-zʻʼ]/i.test(inner)) continue;
    if (/\b(class|href|to|path|key|id|type|from|import)$/i.test(inner)) continue;
    // Katalogda bor kalit — demak qator `t(ozgaruvchi)` orqali o'ralgan.
    if (knownKeys.has(canonical(inner))) continue;
    // Apostrof shart emas edi: `t(ozgaruvchi)` bilan chiqadigan massivlar
    // (masalan PREF_LABELS) katalogda kalit bo'lmasa ham bu yerdan
    // butunlay ko'rinmasdan o'tib ketardi.
    if (UZ_SIGNAL.test(inner) && (/[ʻʼ‘'’]/.test(inner) || inner.trim().split(/\s+/).length >= 3)) {
      hits += 1;
    }
  }
  // JSX matn bloklari: `<p>…</p>` ichidagi tutash so'zlar
  for (const [, text] of withoutCalls.matchAll(/>([^<>{}]*[ʻʼ][^<>{}]*)</g)) {
    if (knownKeys.has(canonical(text))) continue;
    hits += 1;
  }
  if (hits) unwrapped.set(rel, hits);
}

const perLocale = {};
const missing = {};
const isTranslated = (locale, canon) => Boolean(catalogs[locale].keys.get(canon)?.translated);
for (const locale of LOCALES) {
  const keys = catalogs[locale].keys;
  const lost = [...sources.keys()].filter(
    canon => !isTranslated(locale, canon) && !isInvariant(locale, canon),
  );
  perLocale[locale] = { total: keys.size, covered: sources.size - lost.length, pct: sources.size ? Math.round(((sources.size - lost.length) / sources.size) * 100) : 0 };
  missing[locale] = lost;
}
const commonMissing = [...sources.keys()].filter(c =>
  LOCALES.every(l => !isTranslated(l, c) && !isInvariant(l, c)),
);

if (asJson) {
  console.log(JSON.stringify({ sources: sources.size, perLocale, commonMissing: commonMissing.length, missing: Object.fromEntries(LOCALES.map(l => [l, missing[l].slice(0, missingLimit)])) }, null, 2));
} else {
  console.log(`Manba qatorlar (t/tr ichida): ${sources.size}`);
  for (const locale of LOCALES) {
    const s = perLocale[locale];
    console.log(`  ${locale}: katalog ${s.total} ta, qamrov ${s.covered}/${sources.size} = ${s.pct}%`);
  }
  console.log(`\nHech bir tilda tarjimasi yo'q: ${commonMissing.length} ta`);
  for (const key of commonMissing.slice(0, missingLimit)) console.log('  - ' + key.slice(0, 90));
  const dupes = LOCALES.flatMap(l =>
    catalogs[l].dupes.map(d => `${l}: ${d.key.slice(0, 60)} — “${String(d.a).slice(0, 40)}” (${d.first}) / “${String(d.b).slice(0, 40)}” (${d.again})`),
  );
  if (dupes.length) {
    console.log(`\nKALIT XIL TARJIMALAR (${dupes.length}) — \`i18n:merge --unify\` bitta qilib biriktiradi:`);
    for (const d of dupes.slice(0, 30)) console.log('  ! ' + d);
  }
  const totalUnwrapped = [...unwrapped.values()].reduce((a, b) => a + b, 0);
  console.log(`\nO'rmalanmagan o'zbekcha qatorlar (taxmin): ${totalUnwrapped} ta, ${unwrapped.size} faylda`);
  if (showFiles) {
    for (const [file, count] of [...unwrapped.entries()].sort((a, b) => b[1] - a[1]).slice(0, 40)) {
      console.log(`  ${String(count).padStart(4)}  ${file}`);
    }
  }
}
const uncovered = LOCALES.filter(l => missing[l].length);
if (uncovered.length) {
  for (const l of uncovered) {
    console.log(`\nQAMROV TO‘LIQ EMAS: ${l} — ${missing[l].length} ta manba qator katalogda yo‘q`);
    for (const key of missing[l].slice(0, 25)) console.log('  ? ' + key.slice(0, 90));
  }
}
process.exit(LOCALES.some(l => catalogs[l].dupes.length) || uncovered.length ? 1 : 0);
