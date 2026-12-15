#!/usr/bin/env node
/**
 * SEO qatlamini bir-biriga moslab qo'yadi: `src/lib/pageSeo.ts` ro'yxatlari,
 * `public/sitemap.xml`, `public/robots.txt`, `public/_headers`, `index.html`
 * va til kataloglari.
 *
 * Nima uchun: yo'sh yangilanish — masalan /fikr kabi ochiq sahifa — bitta
 * faylda qolsa, qolganlari orqada qoladi. Natijada indekslanmaydigan yo'l
 * sitemap'ga tushadi yoki sarlavhasi tarjimassiz chiqadi. Bularning hammasi
 * sezilmaydi, shuning uchun darvoza (gate) sifatida sinaladi.
 *
 * Ishlatish: npm run verify:seo
 */
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { catalog as enCatalog } from '../src/i18n/strings/en';
import { catalog as kaaCatalog } from '../src/i18n/strings/kaa';
import { catalog as ruCatalog } from '../src/i18n/strings/ru';
import { DEFAULT_LOCALE, LOCALE_META } from '../src/i18n/locale';
import { META_SOURCES } from '../src/i18n/meta';
import { SITE_ORIGIN } from '../src/lib/seo';
import { SEO_INDEXABLE, SEO_PRIVATE } from '../src/lib/pageSeo';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel: string) => readFileSync(join(ROOT, rel), 'utf8');

let failures = 0;
let notes = 0;
function check(label: string, ok: boolean, detail?: string) {
  if (!ok) failures += 1;
  console.log(`${ok ? 'ok  ' : 'FAIL'}  ${label}${ok || !detail ? '' : `  → ${detail}`}`);
}
function note(label: string) {
  notes += 1;
  console.log(`not   ${label}`);
}

/* --- 1. robots.txt ---------------------------------------------------------- */
const robots = read('public/robots.txt');
const disallow = [...robots.matchAll(/^Disallow:\s*(\S+)\s*$/gm)].map(m => m[1]);
check('robots.txt: sitemap manzili', robots.includes(`Sitemap: ${SITE_ORIGIN}/sitemap.xml`));
check('robots.txt: Disallow yozuvlari bor', disallow.length > 0, `${disallow.length} ta`);

/* --- 2. sitemap.xml --------------------------------------------------------- */
const sitemap = read('public/sitemap.xml');
const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
const paths = locs.map(loc => {
  try {
    const u = new URL(loc);
    return u.origin === SITE_ORIGIN ? u.pathname : `__tashqari__:${loc}`;
  } catch {
    return `__buzilgan__:${loc}`;
  }
});
check('sitemap: URL lar aynan shu domenda', paths.every(p => !p.startsWith('__')), paths.filter(p => p.startsWith('__')).join(', '));
check('sitemap: takrorlar yo\'q', new Set(paths).size === paths.length);
const leaked = paths.filter(p => disallow.some(d => d !== '/' && (p === d.replace(/\/+$/, '') || p.startsWith(d.endsWith('/') ? d : `${d}/`))));
check('sitemap: robots.txt taqiqlagan yo\'li yo\'q', leaked.length === 0, leaked.join(', '));
const missingIndexable = Object.keys(SEO_INDEXABLE).filter(p => !paths.includes(p));
check('sitemap: barcha indekslanadigan statik yo\'l kiritilgan', missingIndexable.length === 0, missingIndexable.join(', '));
const badDates = [...sitemap.matchAll(/<lastmod>([^<]+)<\/lastmod>/g)].map(m => m[1]).filter(d => !/^\d{4}-\d{2}-\d{2}/.test(d));
check('sitemap: lastmod sana formati', badDates.length === 0, badDates.join(', '));

/* --- 3. _headers — noindex qoplovi ----------------------------------------- */
const headers = read('public/_headers');
const blocks = [...headers.matchAll(/^(\/[^:\s][^\s]*)[ \t]*\r?\n((?:[ \t]+\S.*(?:\r?\n|$))+)/gm)].map(m => ({
  glob: m[1],
  noindex: /^\s*X-Robots-Tag:\s*noindex/im.test(m[2]),
}));
const covered = (path: string) =>
  blocks.some(b => b.noindex && (b.glob === path || (b.glob.endsWith('/*') && path.startsWith(b.glob.slice(0, -1)))));
for (const path of Object.keys(SEO_PRIVATE)) {
  check(`_headers: ${path} noindex`, covered(path));
}
const orphan = blocks.filter(b => b.noindex && !Object.keys(SEO_PRIVATE).some(p => p === b.glob.replace(/\/\*$/, '')));
if (orphan.length) note(`_headers: ro'yxatdan tashqari noindex bloklar: ${orphan.map(b => b.glob).join(', ')}`);
for (const path of Object.keys(SEO_PRIVATE)) {
  if (!disallow.some(d => d.replace(/\/+$/, '') === path)) note(`robots.txt: ${path} taqiqlanmagan (noindex sarlavhasi yetarli)`);
}

/* --- 4. tarjimalar ---------------------------------------------------------- */
/* `lookup()` birinchi argument sifatida TIL KODINI oladi va yuklanmagan
   katalogda asl matnni qaytaradi. Avval bu yerga katalog OBYEKTIBERILIB
   KELGAN — tekshiruv har doim o'zbekcha qatorni olib, «tarjima bor» deb
   o'tkazib yuborardi. Darvoza endi kalitni katalogdan bevosita qidiradi. */
const canon = (t: string) => t.replace(/[\u02BB\u02BC\u2018\u2019`']/g, "'").replace(/\s+/g, ' ').trim();
const catalogs: Record<string, Map<string, string>> = {
  ru: new Map(Object.entries(ruCatalog).map(([k, v]) => [canon(k), v])),
  en: new Map(Object.entries(enCatalog).map(([k, v]) => [canon(k), v])),
  kaa: new Map(Object.entries(kaaCatalog).map(([k, v]) => [canon(k), v])),
};
const tr = (locale: string, key: string) => catalogs[locale]?.get(canon(key)) ?? '';
const tooLong: string[] = [];
const untranslated: string[] = [];
for (const [path, entry] of Object.entries(SEO_INDEXABLE)) {
  for (const locale of Object.keys(catalogs)) {
    const title = tr(locale, entry.title);
    const description = tr(locale, entry.description);
    check(`${locale}: ${path} sarlavha tarjimasi`, Boolean(title), entry.title);
    check(`${locale}: ${path} tavsif tarjimasi`, Boolean(description), entry.description);
    if (!title) untranslated.push(`${locale} ${path} sarlavha`);
    if (!description) untranslated.push(`${locale} ${path} tavsif`);
    if (description && description.length > 220) tooLong.push(`${locale} ${path} (${description.length})`);
    if (title && title.length > 90) tooLong.push(`${locale} ${path} sarlavha (${title.length})`);
  }
}
check('SEO matnlari uzunligi (tavsif ≤220, sarlavha ≤90)', tooLong.length === 0, tooLong.join(', '));
check('SEO matnlari 3 tilda ham tarjimlangan', untranslated.length === 0, untranslated.join(', '));
for (const key of ['Bu sahifa topilmadi', "Yo'l xaritam", 'Sertifikat holati']) {
  check(`kalit ${key} 3 tilda`, Object.keys(catalogs).every(l => Boolean(tr(l, key))));
}

/* --- 5. index.html va statik fayllar --------------------------------------- */
const html = read('index.html');
const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1] ?? null;
check('index.html: absolyut canonical', canonical === `${SITE_ORIGIN}/`, String(canonical));
const ogImage = html.match(/<meta property="og:image" content="([^"]+)"/)?.[1] ?? null;
check('index.html: absolyut og:image', Boolean(ogImage) && String(ogImage).startsWith(SITE_ORIGIN), String(ogImage));
const ogRel = ogImage ? ogImage.slice(SITE_ORIGIN.length) : '';
check('og:image fayli mavjud', Boolean(ogRel) && existsSync(join(ROOT, 'public', ogRel)), ogRel);
check('index.html: twitter:card', /<meta name="twitter:card"/.test(html));
/* Head tili — qidiruv natijasi shu tilcha chiqadi. Brauzer tili inglizcha
   bo'lgan qidiruv roboti sahifani inglizchaga o'tkazmasin uchun
   `detectLocale` `en`ni avtomatik olmaydi, `DEFAULT_LOCALE` esa `kaa`. */
const htmlLang = html.match(/<html lang="([^"]+)"/)?.[1] ?? null;
check('index.html: <html lang> birinchi kirish tili bilan bir xil', htmlLang === DEFAULT_LOCALE, `${htmlLang} ≠ ${DEFAULT_LOCALE}`);
const headTitle = html.match(/<title>([^<]*)<\/title>/)?.[1] ?? '';
const headDesc = html.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? '';
const headOgDesc = html.match(/<meta property="og:description" content="([^"]*)"/)?.[1] ?? '';
const headOgLocale = html.match(/<meta property="og:locale" content="([^"]*)"/)?.[1] ?? '';
check('index.html: <title> kaa katalogidagi bilan bir xil', headTitle === tr('kaa', META_SOURCES[0]), `${headTitle} ≠ ${tr('kaa', META_SOURCES[0])}`);
check('index.html: description kaa katalogidagi bilan bir xil', headDesc === tr('kaa', META_SOURCES[1]), `${headDesc} ≠ ${tr('kaa', META_SOURCES[1])}`);
check('index.html: og:description kaa katalogidagi bilan bir xil', headOgDesc === tr('kaa', META_SOURCES[2]), `${headOgDesc} ≠ ${tr('kaa', META_SOURCES[2])}`);
check('index.html: og:locale qaraqalpoqcha', headOgLocale === LOCALE_META[DEFAULT_LOCALE].ogLocale, headOgLocale);
const ld = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => m[1]);
let ldTypes: string[] = [];
let ldBroken = false;
for (const block of ld) {
  try {
    const data = JSON.parse(block);
    ldTypes = ldTypes.concat(Array.isArray(data) ? data.map(d => d['@type']) : [data['@type'], ...(data['@graph'] ?? []).map((g: { '@type'?: string }) => g['@type'])]);
  } catch {
    ldBroken = true;
  }
}
check('index.html: JSON-LD parse qilinadi', ld.length > 0 && !ldBroken, `${ld.length} blok`);
check('index.html: WebSite + Organization', ldTypes.includes('WebSite') && ldTypes.includes('Organization'), ldTypes.join(', '));
const manifest = JSON.parse(read('public/manifest.webmanifest')) as {
  name?: string;
  start_url?: string;
  lang?: string;
  icons?: { src?: string }[];
};
check('manifest: name/start_url/icons', Boolean(manifest.name) && manifest.start_url === '/' && (manifest.icons?.length ?? 0) > 0);
check('manifest: lang birinchi kirish tili', manifest.lang === DEFAULT_LOCALE, String(manifest.lang));
check(
  'manifest: ikon fayllari mavjud',
  (manifest.icons ?? []).every(i => i.src && existsSync(join(ROOT, 'public', i.src.replace(/^\//, '')))),
  (manifest.icons ?? []).map(i => i.src).join(', ')
);

/* --- 6. favicon ------------------------------------------------------------- */
const ico = readFileSync(join(ROOT, 'public', 'favicon.ico'));
const icoCount = ico.length > 4 ? ico.readUInt16LE(4) : 0;
check('favicon.ico: haqiqiy ICO fayli', ico.length > 6 && ico.readUInt16LE(0) === 0 && ico.readUInt16LE(2) === 1 && icoCount > 0, `${ico.length} bayt, ${icoCount} rasm`);
check('index.html: favicon.ico eʼlon qilingan', /<link rel="icon" href="\/favicon\.ico"/.test(html));
const pngIcon = html.match(/<link rel="icon" type="image\/png" sizes="192x192" href="([^"]+)"/)?.[1] ?? null;
check('index.html: 192px PNG ikon', Boolean(pngIcon) && existsSync(join(ROOT, 'public', String(pngIcon).replace(/^\//, ''))), String(pngIcon));
const apple = html.match(/<link rel="apple-touch-icon" href="([^"]+)"/)?.[1] ?? null;
check('index.html: apple-touch-icon fayli', Boolean(apple) && existsSync(join(ROOT, 'public', String(apple).replace(/^\//, ''))), String(apple));
const ogBytes = ogRel && existsSync(join(ROOT, 'public', ogRel)) ? statSync(join(ROOT, 'public', ogRel)).size : 0;
check('og:image hajmi ≤3 MB', ogBytes > 0 && ogBytes <= 3 * 1024 * 1024, `${Math.round(ogBytes / 1024)} kB`);

console.log(`\nverify:seo — ${failures ? `${failures} xato` : 'xato yo\'q'}, ${notes} eslatma, sitemap'da ${paths.length} URL.`);
if (failures) process.exitCode = 1;
