/**
 * Til qatlamini tekshiradi: kod normallashtirish, fallback, interpolatsiya,
 * sana/son formatlari va kataloglar kalit pariteti.
 *
 * `npm run verify:i18n`
 */
import fs from 'node:fs';
import path from 'node:path';
import { catalog as enCatalog } from '../src/i18n/strings/en';
import { catalog as kaaCatalog } from '../src/i18n/strings/kaa';
import { catalog as ruCatalog } from '../src/i18n/strings/ru';
import { DEFAULT_LOCALE, detectLocale, normalizeLocale } from '../src/i18n/locale';
import { formatDate, formatMoney, formatNumber } from '../src/i18n/format';
import { interpolate, lookup, registerCatalog, translate } from '../src/i18n/translate';

/* Brauzerda katalog dinamik yuklanadi (bosh chunkka 1,2 MB matn tushmasin).
   Bu skript esa xuddi shu indekslash mantig'ini sinaydi, shuning uchun
   kataloglarni oldindan qo'lda ro'yxatdan o'tkazamiz. */
registerCatalog('en', enCatalog);
registerCatalog('kaa', kaaCatalog);
registerCatalog('ru', ruCatalog);

let failures = 0;
function check(label: string, actual: unknown, expected: unknown) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (!ok) failures += 1;
  console.log(`${ok ? 'ok  ' : 'FAIL'}  ${label}  ${ok ? '' : `→ ${JSON.stringify(actual)} (kutilgan ${JSON.stringify(expected)})`}`);
}

// --- til kodlari -------------------------------------------------------------
check('normalizeLocale kaa-UZ', normalizeLocale('kaa-UZ'), 'kaa');
check('normalizeLocale en-US', normalizeLocale('en-US'), 'en');
check('normalizeLocale RU (katta harf)', normalizeLocale('RU'), 'ru');
check('normalizeLocale ka (gruzin) mos emas', normalizeLocale('ka'), null);
check('normalizeLocale uz-Cyrl', normalizeLocale('uz-Cyrl'), 'uz');
check('normalizeLocale bo‘sh qator', normalizeLocale(''), null);
check('detectLocale: ?lang ustun', detectLocale({ stored: 'ru', query: 'en', navigatorLanguages: ['uz'] }), 'en');
check('detectLocale: saqlangan keyingi', detectLocale({ stored: 'ru', navigatorLanguages: ['en'] }), 'ru');
check('detectLocale: brauzer', detectLocale({ navigatorLanguages: ['de', 'ru'] }), 'ru');
check('detectLocale: standart', detectLocale({ navigatorLanguages: ['de'] }), DEFAULT_LOCALE);
// Qidiruv robotlarining boshli brauzeri `en-US` bildiradi — sahifa
// inglizchaga o'tmasligi kerak, aks holda qidiruv natijasi inglizcha chiqadi.
check('detectLocale: brauzer en — avtomatik olinmaydi', detectLocale({ navigatorLanguages: ['en-US', 'en'] }), DEFAULT_LOCALE);
check('detectLocale: aniq tanlangan en saqlanadi', detectLocale({ stored: 'en', navigatorLanguages: ['uz'] }), 'en');
check('detectLocale: ?lang=en ishlaydi', detectLocale({ query: 'en', navigatorLanguages: ['ru'] }), 'en');

// --- katalog va fallback -----------------------------------------------------
check('tarjima bor', lookup('en', 'Narxlar'), 'Pricing');
check('uz — asl matn qaytadi', lookup('uz', 'Narxlar'), 'Narxlar');
check('yo‘q kalit → asl matn', lookup('ru', 'Umuman yo‘q bo‘lgan qator 42'), 'Umuman yo‘q bo‘lgan qator 42');
check(
  'apostof xil yozuv bitta kalit',
  lookup('ru', "O‘tkazib yuborish") === lookup('ru', "O'tkazib yuborish") && lookup('ru', 'O‘tkazib yuborish').length > 0,
  true,
);
check('qism tarjima — asl matn bilan aralashmaydi', lookup('kaa', 'Interfeys tili'), 'Platforma tili');
// Qiymati kalitning o'zi bo'lgan yozuv (qoldiq scaffold) xavfsiz: natija asl matn.
check('o‘zi qolgan kalit — asl matn', lookup('kaa', 'bakalavr'), 'bakalavr');
check('interpolatsiya', interpolate('{n} kun oldin', { n: 5 }), '5 kun oldin');
check('nomalum o‘rin saqlanadi', interpolate('{x} va {y}', { x: 1 }), '1 va {y}');
check('translate = lookup + interpolate', translate('ru', '{days} kun oldin', { days: 3 }), '3 дн. назад');
// Ko'plik formalari (`|` bilan ajratiladi) — rus va ingliz tilida son otga moslashadi.
check('ru ko‘plik: 1 kurs', interpolate('{n} курс|{n} курса|{n} курсов', { n: 1 }, 'ru'), '1 курс');
check('ru ko‘plik: 2 kurs', interpolate('{n} курс|{n} курса|{n} курсов', { n: 2 }, 'ru'), '2 курса');
check('ru ko‘plik: 11 kurs', interpolate('{n} курс|{n} курса|{n} курсов', { n: 11 }, 'ru'), '11 курсов');
check(
  'en ko‘plik: 1 va 3 dars',
  [
    interpolate('{n} lesson|{n} lessons', { n: 1 }, 'en'),
    interpolate('{n} lesson|{n} lessons', { n: 3 }, 'en'),
  ].join(' / '),
  '1 lesson / 3 lessons',
);
check('uz ko‘plik shakli bitta', interpolate('{n} kurs|{n} kurslari', { n: 5 }, 'uz'), '5 kurs');
// Son `formatNumber` dan o'tib, probelli qator bo'lsa ham shakl to'g'ri tanlanadi.
check(
  'ko‘plik — formatlangan son',
  interpolate('{n} профил|{n} профили|{n} профилей', { n: '12 345' }, 'ru'),
  '12 345 профилей',
);
// Ikkita forma bo'lsa ham (inglizcha) index chegaradan chiqmaydi.
check(
  'ko‘plik — formalar soni cheklangan',
  interpolate('{n} profil|{n} profili', { n: '12 345' }, 'ru'),
  '12 345 profili',
);

// --- sana, son, pul ----------------------------------------------------------
const iso = '2026-12-10T14:05:00';
check('formatDate uz', formatDate(iso, 'uz'), '10-dekabr, 2026');
check('formatDate kaa', formatDate(iso, 'kaa'), '10-dekabr, 2026');
check('formatDate ru', formatDate(iso, 'ru'), '10 декабря 2026');
check('formatDate en', formatDate(iso, 'en'), '10 December 2026');
check('formatDate bo‘sh', formatDate(null, 'ru'), '—');
check('formatDate buziq', formatDate('shnargalak', 'en'), '—');
check('formatNumber ru — uzilmas bo‘sh joy', formatNumber(19900, { locale: 'ru' }), '19\u00A0900');
check('formatNumber en — vergul', formatNumber(19900, { locale: 'en' }), '19,900');
check('formatNumber kasr', formatNumber(4.567, { locale: 'ru', digits: 2 }), '4,57');
check('formatNumber manfiy', formatNumber(-1234, { locale: 'en' }), '-1,234');
check('formatMoney ru', formatMoney(19900, { locale: 'ru' }), '19\u00A0900 сом');
check('formatMoney en', formatMoney(19900, { locale: 'en' }), '19,900 UZS');
check('formatMoney bo‘sh', formatMoney(null, { locale: 'uz' }), '—');

// --- katalog pariteti --------------------------------------------------------
const keySets = { en: enCatalog, ru: ruCatalog, kaa: kaaCatalog };
const norm = (s: string) => s.replace(/[‘’ʻʼ`']/g, "'").replace(/\s+/g, ' ').trim();
const normIndexed: Record<string, Map<string, string>> = Object.fromEntries(
  Object.entries(keySets).map(([locale, catalog]) => [locale, new Map(Object.entries(catalog).map(([k, v]) => [norm(k), v]))]),
);
for (const [locale, catalog] of Object.entries(keySets)) {
  const other = locale === 'en' ? 'ru' : 'en';
  const a = new Set(Object.keys(catalog).map(norm));
  const b = new Set(Object.keys(keySets[other as 'en' | 'ru']).map(norm));
  const missing = [...b].filter(k => !a.has(k));
  check(`${locale} katalogi ${other} bilan paritet`, missing.length === 0 ? [] : missing.slice(0, 5), []);
  const empty = Object.entries(catalog).filter(([, v]) => !v.trim()).map(([k]) => k);
  check(`${locale} bo‘sh qiymatlar yo‘q`, empty, []);
}

// --- arxiv qatori: bitta kalitning barcha yozuvari bir xil tarjimani bersin ----
// Xil apostrof yozuvlari (`Yo'l` ↔ `Yo‘l`) kanoniklashtirishdan keyin bitta bo'ladi;
// `translate.ts` birinchi (eng ustun) yozuvni oladi, shuning uchun qiymatlar
// bir xil bo'lishi shart — aks holda qaysi qism yengishi fayl tartibiga qoladi.
for (const [locale, catalog] of Object.entries(keySets)) {
  const seen = new Map<string, string>();
  const dupes: string[] = [];
  for (const [key, value] of Object.entries(catalog)) {
    const c = norm(key);
    if (seen.has(c)) {
      if (seen.get(c) !== value) dupes.push(`${c} — “${seen.get(c)}” ↔ “${value}”`);
    } else seen.set(c, value);
  }
  check(`${locale}: takror kalitlar bir xil tarjimasi`, dupes, []);
}

/* Landing va About prozasi `t(ozgaruvchi)` orqali o'raladi: manba matni
   tahrirlansa, katalog kaliti yetim qoladi va sahifa boshqa tillarda
   o'zbekchaga qaytadi. Shu sinfdagi siljishni shu yerda ushlaymiz. */
const PROSE_FILES = ['src/pages/Home.tsx', 'src/pages/About.tsx'];
const PROSE_FIELD_RE = /(?:text|title|q|a):\s*('(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*")/g;
const here = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const proseMissed: string[] = [];
for (const rel of PROSE_FILES) {
  const raw = fs.readFileSync(path.resolve(here, '..', rel), 'utf8');
  for (const [, literal] of raw.matchAll(PROSE_FIELD_RE)) {
    const inner = literal.slice(1, -1).replace(/\\(['"`\\])/g, '$1');
    if (inner.length < 25) continue;
    const key = norm(inner);
    for (const locale of ['kaa', 'ru', 'en']) {
      const value = normIndexed[locale].get(key);
      if (!value || norm(value) === key) proseMissed.push(`${rel} [${locale}] ${key.slice(0, 60)}`);
    }
  }
}
check('Home/About prozasi 3 tilda ham tarjimlangan', proseMissed, []);

console.log(failures ? `\n${failures} TA XATO` : '\nBarcha tekshiruvlar o‘tdi');
process.exit(failures ? 1 : 0);
