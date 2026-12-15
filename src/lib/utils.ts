import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { CURRENCY_LABEL, currentLocale, formatNumber, tr } from '../i18n';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** So'mni millionga aylantirib qisqa yozadi: 5000000 -> "5 mln". */
export function mln(val: number) {
  const m = val / 1_000_000;
  const num = Number.isInteger(m) ? formatNumber(m) : formatNumber(m, { digits: 1 });
  return `${num} ${tr('mln')}`;
}

/**
 * O'qish muddati. Kasbning belgilangan o'qish davomiyligi bo'lmasa
 * (masalan tadbirkor) son uydirmaymiz — "Aniqlanmagan" deb yozamiz.
 */
export function studyYearsLabel(years: number | null | undefined) {
  return years ? tr('{years} yil', { years }) : tr('Aniqlanmagan');
}

/**
 * Bozor talabi. Rasmiy qabul hujjatlarida kasb bo'yicha talab ko'rsatkichi
 * yo'q — `null` holatda «o'rta» deb yashirmaymiz, «Aniqlanmagan» chiqadi.
 * `map` — sahifaga xos to'liq ibora («Bozorda talab yuqori» va h.k.).
 */
export function demandText(demand: string | null | undefined, map?: Record<string, string>) {
  if (!demand) return tr('Aniqlanmagan');
  return tr(map?.[demand] ?? demand);
}

/**
 * Maosh oralig'i. Manbada raqam bo'lmasa "0 mln–0 mln" chiqarmaymiz,
 * chegara bittasi bo'lmasa ham son uydirmaymiz.
 */
export function salaryRangeLabel(salary: { min: number | null; max: number | null }) {
  const currency = CURRENCY_LABEL[currentLocale()];
  if (salary.min === null || salary.max === null) return tr("Faoliyatga bog'liq");
  if (salary.min === salary.max) return `${mln(salary.min)} ${currency}`;
  return `${mln(salary.min)}–${mln(salary.max)} ${currency}`;
}

/**
 * `date` ustunlari serverdan `2026-12-24` yoki `2026-12-24T00:00:00.000Z`
 * bo'lib keladi. Sana hisoblari uchun yagona `YYYY-MM-DD` shakli.
 */
export function toDateOnly(value: string | null | undefined): string | null {
  if (!value) return null;
  const m = /^(\d{4}-\d{2}-\d{2})/.exec(value);
  return m ? m[1] : value;
}
