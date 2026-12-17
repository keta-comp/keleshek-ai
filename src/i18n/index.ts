export type { Locale } from './locale';
export { DEFAULT_LOCALE, LOCALES, LOCALE_META, isLocale, normalizeLocale } from './locale';
export { currentLocale, initLocale, setLocale, useLocaleStore } from './localeStore';
export { useLocale, useSetLocale, useT, type TFn } from './hooks';
export {
  catalogSize,
  interpolate,
  isCatalogLoaded,
  loadCatalog,
  lookup,
  registerCatalog,
  translate,
  type Vars,
} from './translate';
export {
  CURRENCY_LABEL,
  formatDateTime,
  formatDayMonth,
  formatDate,
  formatMoney,
  formatMonth,
  formatNumber,
} from './format';

import type { Locale } from './locale';
import { currentLocale } from './localeStore';
import { translate, type Vars } from './translate';

/**
 * React tashqarisidagi matnlar (lib/, stores/) uchun. Chaqiruv paytida
 * o'qiladi, ya'ni xabar tilga mos chiqadi — modul yuklanish vaqtida emas.
 */
export function tr(source: string, vars?: Vars, locale: Locale = currentLocale()): string {
  return translate(locale, source, vars);
}
