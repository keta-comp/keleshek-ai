import type { Locale } from './locale';

export type Vars = Record<string, string | number>;

type Catalog = Record<string, string>;
type Translatable = Exclude<Locale, 'uz'>;

/**
 * Kalit — o'zbekcha asl matn. Shuning uchun tarjimasi bo'lmagan qator avtomatik
 * o'zbekchada qoladi: bo'sh joy yoki «translation missing» chiqmaydi.
 *
 * Kataloglar statik import qilinmaydi: uch katalogning o'zi bosh chunkka ~1,2 MB
 * matn solib, asosiy auditoriya (o'zbekcha — katalogi yo'q) uchun ham yuklatilardi.
 * Endi har bir til alohida bo'lakka ajraladi va faqat tanlanganda o'qiladi.
 */
const LOADERS: Record<Translatable, () => Promise<{ catalog: Catalog }>> = {
  kaa: () => import('./strings/kaa'),
  ru: () => import('./strings/ru'),
  en: () => import('./strings/en'),
};

const APOSTROPHES = /[\u02BB\u02BC\u2018\u2019`']/g;

/** `o‘`/`oʻ`/`o'` — uch xil yozuv bitta kalitga tushishi uchun indekslangan. */
function canonical(text: string) {
  return text.replace(APOSTROPHES, "'").replace(/\s+/g, ' ').trim();
}

const INDEXES: Partial<Record<Translatable, Map<string, string>>> = {};

/**
 * `index.ts` qismlarni ustunlik tartibida yoyadi (core → chrome → kontent), shuning
 * uchun birinchi uchragan kalit yutadi: oddiy obyekt birlashtirishida keyin kelgan
 * qism g‘alaba qozonardi va past ustunli qism asosiy UI atamasini bosib qo‘yardi.
 * Bo‘sh qiymat to‘ldirilgani bilan almashtiriladi.
 */
export function registerCatalog(code: Translatable, catalog: Catalog) {
  const table = INDEXES[code] ?? new Map<string, string>();
  for (const [key, value] of Object.entries(catalog)) {
    const canon = canonical(key);
    const prev = table.get(canon);
    if (prev === undefined || (!prev && value)) table.set(canon, value);
  }
  INDEXES[code] = table;
}

const inflight: Partial<Record<Translatable, Promise<boolean>>> = {};

/**
 * Katalogni yuklaydi. Bir marta yetsa — keyin chaqiruv darhol tugaydi.
 * Tarmoq uzilса `false` qaytadi va matn asl (o'zbekcha) ko'rinishida qoladi:
 * xato holati uchun alohida ogohlantirish yo'q, chunki har qanday holatda
 * foydalanuvchi o'qiy oladigan matn ko'radi.
 */
export function loadCatalog(locale: Locale): Promise<boolean> {
  if (locale === 'uz') return Promise.resolve(true);
  if (INDEXES[locale]) return Promise.resolve(true);
  const running = inflight[locale];
  if (running) return running;
  const task = LOADERS[locale]()
    .then(mod => {
      registerCatalog(locale, mod.catalog);
      inflight[locale] = undefined;
      return true;
    })
    .catch(() => {
      inflight[locale] = undefined;
      return false;
    });
  inflight[locale] = task;
  return task;
}

export function isCatalogLoaded(locale: Locale) {
  return locale === 'uz' || Boolean(INDEXES[locale]);
}

export function lookup(locale: Locale, source: string): string {
  if (locale === 'uz') return source;
  const table = INDEXES[locale];
  if (!table) return source;
  const hit = table.get(canonical(source));
  // Bo'sh qator — to'ldirilmagan scaffold kaliti — asl matnga qaytadi.
  return hit ? hit : source;
}

/**
 * Ko'plik formasi. Rus va ingliz tilida son ot shaklini belgilaydi
 * («1 курс», «2 курса», «5 курсов»), o'zbek va qoraqalpoq tilida bunday
 * kelishuv yo'q — birinchi shakl ishlatiladi.
 * Katalogda shakllar `|` bilan ajratiladi.
 */
function pluralIndex(locale: Locale, n: number): number {
  const a = Math.abs(Math.trunc(n));
  if (locale === 'en') return a === 1 ? 0 : 1;
  if (locale === 'ru') {
    if (a % 10 === 1 && a % 100 !== 11) return 0;
    if (a % 10 >= 2 && a % 10 <= 4 && (a % 100 < 10 || a % 100 >= 20)) return 1;
    return 2;
  }
  return 0;
}

/** `{name}` ko'rinishidagi o'rniga qo'yishlarni ishlaydi. */
export function interpolate(text: string, vars?: Vars, locale: Locale = 'uz'): string {
  let out = text;
  if (out.includes('|')) {
    // Shaklni matndagi birinchi son hal qiladi: `{total} kurs…` → `{total}`.
    let n: number | null = null;
    for (const [, key] of out.matchAll(/\{(\w+)\}/g)) {
      const value = vars?.[key];
      if (value === undefined) continue;
      // `formatNumber` dan o'tgan qator ham son bo'lishi mumkin: "19 900" yoki "1,900".
      const num = Number(typeof value === 'string' ? value.replace(/[\s\u00A0,\u02BB]/g, '') : value);
      if (Number.isFinite(num)) {
        n = num;
        break;
      }
    }
    const forms = out.split('|');
    const index = Math.min(pluralIndex(locale, n ?? 1), forms.length - 1);
    out = forms[index];
  }
  if (!vars) return out;
  return out.replace(/\{(\w+)\}/g, (whole, key: string) =>
    key in vars ? String(vars[key]) : whole,
  );
}

export function translate(locale: Locale, source: string, vars?: Vars): string {
  return interpolate(lookup(locale, source), vars, locale);
}

/** Tarjima holati — qopish-nisbatini o'lchash uchun (scripts/i18n-audit.mjs). */
export function catalogSize(locale: Locale) {
  if (locale === 'uz') return 0;
  const table = INDEXES[locale];
  return table ? table.size : 0;
}
