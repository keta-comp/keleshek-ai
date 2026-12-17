import { currentLocale } from './localeStore';
import type { Locale } from './locale';

/**
 * San, son va pul — har tilde o'z tabelasi bilan.
 * `toLocaleDateString('uz-UZ')` ishlatilmaydi: brauzer ICU'si oylarni "M12"
 * deb chiqaradi (qarang src/config/locality.ts). Shu sabab oy nomlari qo'lda.
 */
const MONTHS: Record<Locale, readonly string[]> = {
  uz: ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun',
    'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'],
  kaa: ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun',
    'iyul', 'avgust', 'sentabr', 'oktyabr', 'noyabr', 'dekabr'],
  ru: ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
    'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'],
  en: ['January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'],
};

const MONTHS_SHORT: Record<Locale, readonly string[]> = {
  uz: ['yan', 'fev', 'mar', 'apr', 'may', 'iyn', 'iyl', 'avg', 'sen', 'okt', 'noy', 'dek'],
  kaa: ['yan', 'fev', 'mar', 'apr', 'may', 'iyn', 'iyl', 'avg', 'sen', 'okt', 'noy', 'dek'],
  ru: ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
};

/** uz/kaa/ru — ajratgich uzilmas bo'sh joy, en — vergul (xalqo amaliyot). */
const GROUP_SEP: Record<Locale, string> = { uz: '\u00A0', kaa: '\u00A0', ru: '\u00A0', en: ',' };
const DEC_SEP: Record<Locale, string> = { uz: '.', kaa: '.', ru: ',', en: '.' };

export const CURRENCY_LABEL: Record<Locale, string> = {
  uz: "so'm",
  kaa: "so'm",
  ru: 'сом',
  en: 'UZS',
};

function toDay(value: string | number | Date | null | undefined): Date | null {
  if (value === null || value === undefined || value === '') return null;
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** `2026-12-10T…` → uz `10-dekabr, 2026`, ru `10 декабря 2026`, en `10 December 2026`. */
export function formatDate(
  value: string | number | Date | null | undefined,
  locale: Locale = currentLocale(),
): string {
  const d = toDay(value);
  if (!d) return '—';
  const month = MONTHS[locale][d.getMonth()];
  if (locale === 'ru') return `${d.getDate()} ${month} ${d.getFullYear()}`;
  if (locale === 'en') return `${d.getDate()} ${month} ${d.getFullYear()}`;
  return `${d.getDate()}-${month}, ${d.getFullYear()}`;
}

/** Qisqa sana: uz `10-dekabr`, en `10 Dec`. Bo'sh joylarni uzilmasdan ushlaydi. */
export function formatDayMonth(
  value: string | number | Date | null | undefined,
  locale: Locale = currentLocale(),
): string {
  const d = toDay(value);
  if (!d) return '—';
  const month = MONTHS_SHORT[locale][d.getMonth()];
  return locale === 'uz' || locale === 'kaa' ? `${d.getDate()}-${month}` : `${d.getDate()} ${month}`;
}

/**
 * Oy nomi mustaqil yozilganda ru kelishik javobi ketadi: `декабрь`, `декабря`
 * emas. Qolgan tillar `MONTHS`da allaqachon ataus (nominativ) holatda.
 */
const MONTHS_NOM: Record<Locale, readonly string[]> = {
  uz: MONTHS.uz,
  kaa: MONTHS.kaa,
  en: MONTHS.en,
  ru: ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь',
    'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь'],
};

/** uz/kaa `dekabr, 2026`, ru/en `декабрь 2026` — oy sarlavhasi uchun. */
export function formatMonth(
  value: string | number | Date | null | undefined,
  locale: Locale = currentLocale(),
): string {
  const d = toDay(value);
  if (!d) return '—';
  const month = MONTHS_NOM[locale][d.getMonth()];
  return locale === 'uz' || locale === 'kaa' ? `${month}, ${d.getFullYear()}` : `${month} ${d.getFullYear()}`;
}

/** Sana + soat: `10-dekabr, 2026 · 14:05`. */
export function formatDateTime(
  value: string | number | Date | null | undefined,
  locale: Locale = currentLocale(),
): string {
  const d = toDay(value);
  if (!d) return '—';
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${formatDate(d, locale)} · ${hh}:${mm}`;
}

export function formatNumber(
  value: number | null | undefined,
  options: { locale?: Locale; digits?: number } = {},
): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  const locale = options.locale ?? currentLocale();
  const digits = options.digits ?? 0;
  const fixed = Math.abs(value).toFixed(digits);
  const [intPart, fracPart] = fixed.split('.');
  const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, GROUP_SEP[locale]);
  const sign = value < 0 ? '-' : '';
  return fracPart ? `${sign}${grouped}${DEC_SEP[locale]}${fracPart}` : `${sign}${grouped}`;
}

/** Narx: `19 900 so'm` / `19 900 сом` / `19,900 UZS`. */
export function formatMoney(
  value: number | null | undefined,
  options: { locale?: Locale; suffix?: string } = {},
): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  const locale = options.locale ?? currentLocale();
  return `${formatNumber(value, { locale })} ${options.suffix ?? CURRENCY_LABEL[locale]}`;
}
