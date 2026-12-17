import { create } from 'zustand';
import { applyDocumentMeta } from './meta';
import { DEFAULT_LOCALE, detectLocale, isLocale, type Locale } from './locale';
import { loadCatalog } from './translate';

const STORAGE_KEY = 'keleshek:locale:v1';

function readStored(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function readQuery(): string | null {
  // React Native'da `window` bor, lekin `window.location` yo'q.
  if (typeof window === 'undefined' || !window.location) return null;
  return new URLSearchParams(window.location.search).get('lang');
}

function initialLocale(): Locale {
  const query = readQuery();
  if (isLocale(query)) return query;
  // RN'da `navigator.languages` bo'lmasligi mumkin — ro'yxatsiz ham ishlaydi.
  const languages =
    typeof navigator === 'undefined' ? [] : Array.from(navigator.languages ?? []);
  return detectLocale({
    stored: readStored(),
    query,
    navigatorLanguages: languages,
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

/** Ketma-ket bosishlarda eski kutish yangi tanlovni bosib qo'ymasligi uchun. */
let switchSeq = 0;

async function applyLocale(locale: Locale, commit: (locale: Locale) => void) {
  const mine = ++switchSeq;
  await loadCatalog(locale);
  if (mine !== switchSeq) return;
  applyDocumentMeta(locale);
  commit(locale);
}

export const useLocaleStore = create<LocaleState>(set => ({
  locale: initialLocale(),
  setLocale: locale => {
    // Tanlov darhol saqlanadi, lekin interfeys katalogi yetib kelgach
    // o'zgaradi — aralash tilli bir lahzalik holat ko'rsatilmaydi.
    persist(locale);
    void applyLocale(locale, next => set({ locale: next }));
  },
}));

/** React tashqarisidagi kod (lib/, stores/) uchun — store yozuvinisiga qarab o'qiydi. */
export function currentLocale(): Locale {
  return useLocaleStore.getState().locale || DEFAULT_LOCALE;
}

export function setLocale(locale: Locale) {
  useLocaleStore.getState().setLocale(locale);
}

/**
 * Boot: birinchi renderga qadar tanlangan til katalogini yuklaydi. Shunda
 * ru/en/kaa foydalanuvchisi avval butunlay o'zbekcha, keyin tarjimani
 * ko'rmaydi. `uz` — katalogi yo'q, chaqiruv darhol tugaydi.
 */
export function initLocale() {
  return applyLocale(useLocaleStore.getState().locale, () => {});
}

applyDocumentMeta(useLocaleStore.getState().locale);
