import { useMemo } from 'react';
import type { Locale } from './locale';
import { useLocaleStore } from './localeStore';
import { translate, type Vars } from './translate';

export type TFn = (source: string, vars?: Vars) => string;

/** Komponentlar uchun: til o'zgarganda qayta render bo'ladi. */
export function useT(): TFn {
  const locale = useLocaleStore(state => state.locale);
  return useMemo(() => ((source, vars) => translate(locale, source, vars)), [locale]);
}

export function useLocale(): Locale {
  return useLocaleStore(state => state.locale);
}

export function useSetLocale() {
  return useLocaleStore(state => state.setLocale);
}
