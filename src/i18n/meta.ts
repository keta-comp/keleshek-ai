import type { Locale } from './locale';
import { LOCALE_META } from './locale';
import { translate } from './translate';

const TITLE = 'Keleshek AI — Kelajagingizni AI bilan rejalashtiring';
const DESCRIPTION =
  "Keleshek AI — sun'iy intellekt asosida ishlovchi ta'lim va karyera platformasi. Kasb tanlash, universitet topish, shaxsiy roadmap.";

const OGTITLE = 'Keleshek AI';
const OGDESCRIPTION = 'Kelajagingizni AI yordamida rejalashtiring';

/**
 * `<html lang>`, tab sarlavhasi va tavsif — tanlangan tilga mos yoziladi.
 * Brauzer/sotsial tarmoq bu matnlarni sahifa tashqarisida ko'rsatadi,
 * shuning uchun ular React daraxtidan tashqarida yangilanadi.
 */
export function applyDocumentMeta(locale: Locale) {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = LOCALE_META[locale].htmlLang;
  document.title = translate(locale, TITLE);

  const set = (selector: string, value: string) => {
    const node = document.head.querySelector(selector);
    if (node) node.setAttribute('content', value);
  };
  set('meta[name="description"]', translate(locale, DESCRIPTION));
  set('meta[property="og:title"]', translate(locale, OGTITLE));
  set('meta[property="og:description"]', translate(locale, OGDESCRIPTION));
}

export const META_SOURCES = [TITLE, DESCRIPTION, OGDESCRIPTION];
