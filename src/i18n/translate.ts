import type { Locale } from './locale';
import { catalog as kaa } from './strings/kaa';
import { catalog as ru } from './strings/ru';
import { catalog as en } from './strings/en';

export type Vars = Record<string, string | number>;

type Catalog = Record<string, string>;

/**
 * Kalit — o'zbekcha asl matn. Shuning uchun tarjimasi bo'lmagan qator avtomatik
 * o'zbekchada qoladi: bo'sh joy yoki «translation missing» chiqmaydi.
 */
const CATALOGS: Record<Exclude<Locale, 'uz'>, Catalog> = { kaa, ru, en };

const APOSTROPHES = /[\u02BB\u02BC\u2018\u2019`']/g;

/** `o‘`/`oʻ`/`o'` — uch xil yozuv bitta kalitga tushishi uchun indekslangan. */
function canonical(text: string) {
  return text.replace(APOSTROPHES, "'").replace(/\s+/g, ' ').trim();
}

/**
 * `index.ts` qismlarni ustunlik tartibida yoyadi (core → chrome → kontent), shuning
 * uchun birinchi uchragan kalit yutadi: oddiy obyekt birlashtirishida keyin kelgan
 * qism g‘alaba qozonardi va past ustunli qism asosiy UI atamasini bosib qo‘yardi.
 * Bo‘sh qiymat to‘ldirilgani bilan almashtiriladi.
 */
const INDEXES: Record<string, Map<string, string>> = Object.fromEntries(
  (Object.keys(CATALOGS) as string[]).map(code => {
    const table = new Map<string, string>();
    for (const [key, value] of Object.entries(CATALOGS[code as keyof typeof CATALOGS])) {
      const canon = canonical(key);
      const prev = table.get(canon);
      if (prev === undefined || (!prev && value)) table.set(canon, value);
    }
    return [code, table];
  }),
);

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
  return locale === 'uz' ? 0 : Object.keys(CATALOGS[locale as Exclude<Locale, 'uz'>]).length;
}
