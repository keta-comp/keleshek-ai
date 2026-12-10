import { create } from 'zustand';
import { applyDocumentMeta } from './meta';
import { DEFAULT_LOCALE, detectLocale, isLocale, type Locale } from './locale';

const STORAGE_KEY = 'keleshek:locale:v1';

function readStored(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function readQuery(): string | null {
  if (typeof window === 'undefined') return null;
  return new URLSearchParams(window.location.search).get('lang');
}

function initialLocale(): Locale {
  const query = readQuery();
  if (isLocale(query)) return query;
  return detectLocale({
    stored: readStored(),
    query,
    navigatorLanguages: typeof navigator === 'undefined' ? [] : [...navigator.languages],
  });
}

function persist(locale: Locale) {
  try {
    localStorage.setItem(STORAGE_KEY, locale);
  } catch {
    /* yopiq localStorage — til faqat shu sessiya uchun tanlanadi */
  }
}

interface LocaleState {
  locale: Locale;
  setLocale: (locale: Locale) => void;
}

export const useLocaleStore = create<LocaleState>(set => ({
  locale: initialLocale(),
  setLocale: locale => {
    persist(locale);
    applyDocumentMeta(locale);
    set({ locale });
  },
}));

/** React tashqarisidagi kod (lib/, stores/) uchun — store yozuvinisiga qarab o'qiydi. */
export function currentLocale(): Locale {
  return useLocaleStore.getState().locale || DEFAULT_LOCALE;
}

export function setLocale(locale: Locale) {
  useLocaleStore.getState().setLocale(locale);
}

applyDocumentMeta(useLocaleStore.getState().locale);
