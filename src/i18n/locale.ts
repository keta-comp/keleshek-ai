export type Locale = 'uz' | 'kaa' | 'ru' | 'en';

export const LOCALES: readonly Locale[] = ['uz', 'kaa', 'ru', 'en'] as const;

export interface LocaleMeta {
  /** Til o'z nomi — almashtirgichda title/aria-label sifatida ko'rsatiladi. */
  endonym: string;
  /** `<html lang>` uchun BCP 47 kod. */
  htmlLang: string;
  /** Segmentli tugmadagi qisqa belgi (ISO kodi qisqa emas: kaa → QA). */
  badge: string;
  /** `og:locale` — sotsial tarmoq preview tili. */
  ogLocale: string;
}

export const LOCALE_META: Record<Locale, LocaleMeta> = {
  uz: { endonym: "O'zbekcha", htmlLang: 'uz', badge: 'UZ', ogLocale: 'uz_UZ' },
  kaa: { endonym: 'Qaraqalpaqsha', htmlLang: 'kaa', badge: 'QA', ogLocale: 'kaa_UZ' },
  ru: { endonym: 'Русский', htmlLang: 'ru', badge: 'RU', ogLocale: 'ru_RU' },
  en: { endonym: 'English', htmlLang: 'en', badge: 'EN', ogLocale: 'en_US' },
};

/**
 * Birinchi kirishdagi til. Qoraqalpog'iston o'quvchilari uchun yasalganidan
 * keyingi til tanlagich ochiq qolsa ham, platforma qaraqalpoqcha ochiladi —
 * qidiruv tizimi sahifani shu tilda indekslaydi.
 */
export const DEFAULT_LOCALE: Locale = 'kaa';

/** `?lang=`, `navigator.language` va saqlangan qiymatni bitta kodga keltiradi. */
export function normalizeLocale(raw: string | null | undefined): Locale | null {
  const value = (raw ?? '').trim().toLowerCase().replace(/_/g, '-');
  if (!value) return null;
  // «ka» — gruzin tili kodi; uni qaraqalpoq deb olmeymiz.
  if (value === 'ka' || value.startsWith('ka-')) return null;
  if ((LOCALES as readonly string[]).includes(value)) return value as Locale;
  // «kk» (qozoq) qaraqalpoq emas — ataylab moslashtirilmaydi.
  if (/^(kaa|karakalpak)/.test(value)) return 'kaa';
  return (LOCALES as readonly string[]).find(code => value.startsWith(code + '-')) as Locale | undefined ?? null;
}

/**
 * Birinchi mos til: so'rov parametri → saqlangan → brauzer ro'yxati → standart.
 * Brauzer ro'yxatidagi `en` ATAYLAB olingan til hisoblanmaydi: qidiruv
 * tizimlarining boshli brauzeri `en-US` bildiradi, shuning uchun avtomatik
 * inglizchaga o'tish sahifani qidiruv natijasida inglizcha qilib qo'yadi.
 * Inglizcha — `?lang=en` yoki tanlagich orqali aniq tanlanganda beriladi.
 */
export function detectLocale(input: {
  stored?: string | null;
  query?: string | null;
  navigatorLanguages?: readonly string[];
}): Locale {
  const browser = (input.navigatorLanguages ?? []).filter(l => normalizeLocale(l) !== 'en');
  const candidates = [input.query, input.stored, ...browser];
  for (const candidate of candidates) {
    const found = normalizeLocale(candidate);
    if (found) return found;
  }
  return DEFAULT_LOCALE;
}

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (LOCALES as readonly string[]).includes(value);
}
