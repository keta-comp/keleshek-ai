import { useEffect } from 'react';

/**
 * Sahifa sarlavhasi, tavsifi va strukturaviy ma'lumoti `<head>`da yashaydi —
 * React daraxtidan tashqarida. Qidiruv tizimi ularni JavaScript bajarilgach
 * o'qiydi, shuning uchun bu yerdagi har bir qiymat haqiqiy: kanonil manzil
 * shu domen, tavsif tarjima katalogidan, JSON-LD esa bazadan keladi.
 */
export const SITE_ORIGIN = 'https://keleshek-ai.uz';
export const SITE_NAME = 'Keleshek AI';
export const OG_IMAGE = `${SITE_ORIGIN}/images/og.png`;
const OG_IMAGE_ALT = "Keleshek AI — kelajagingizni AI bilan rejalashtiring";

export interface SeoOptions {
  /** To'liq `<title>` matni (tarjima qilingan holda). */
  title: string;
  /** 300 belgigacha bo'lgan tavsif; qisqartirish shu yerda qilinadi. */
  description: string;
  /** Kanonil yo'l, masalan `/kasblar`. Yo'q bo'lsa joriy yo'l olinadi. */
  path?: string;
  /** Standart — 'index,follow'. Yopiq sahifalar uchun 'noindex,nofollow'. */
  robots?: string;
  /** schema.org obyekti yoki obyektlar ro'yxati. */
  jsonLd?: Record<string, unknown> | Record<string, unknown>[];
}

const CLAIM = 'page-seo';
/** Yopiq sahifalar uchun yagona qiymat — matn xatolarini oldini oladi. */
export const NO_INDEX = 'noindex,nofollow';

function upsert(attr: 'name' | 'property', key: string, content: string) {
  let node = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!node) {
    node = document.createElement('meta');
    node.setAttribute(attr, key);
    document.head.appendChild(node);
  }
  node.setAttribute('content', content);
}

function upsertLink(rel: string, href: string) {
  let node = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
  if (!node) {
    node = document.createElement('link');
    node.setAttribute('rel', rel);
    document.head.appendChild(node);
  }
  node.setAttribute('href', href);
}

/**
 * Sahifada bitta JSON-LD bloki bo'ladi: eski kontent yangisiga almashtiriladi,
 * ma'lumot bo'lmasa tugma butunlay olib tashlanadi (bo'sh blok — yolg'on).
 */
function writeJsonLd(data: SeoOptions['jsonLd']) {
  const id = 'seo-jsonld';
  let node = document.getElementById(id) as HTMLScriptElement | null;
  if (!data) {
    node?.remove();
    return;
  }
  if (!node) {
    node = document.createElement('script');
    node.id = id;
    node.type = 'application/ld+json';
    document.head.appendChild(node);
  }
  node.textContent = JSON.stringify(data);
}

export function applySeo(options: SeoOptions) {
  if (typeof document === 'undefined') return;
  const { title, jsonLd } = options;
  const path = options.path ?? window.location.pathname;
  const clean = path === '/' ? '/' : path.replace(/\/+$/, '');
  const url = `${SITE_ORIGIN}${clean}`;
  const desc = (options.description ?? '').replace(/\s+/g, ' ').trim().slice(0, 300);
  const indexed = options.robots !== NO_INDEX;

  document.title = title;
  upsert('name', 'robots', options.robots ?? 'index,follow');
  upsert('property', 'og:title', title);
  upsert('property', 'og:url', url);
  upsert('property', 'og:type', 'website');
  upsert('property', 'og:site_name', SITE_NAME);
  upsert('property', 'og:image', OG_IMAGE);
  upsert('property', 'og:image:alt', OG_IMAGE_ALT);
  upsert('name', 'twitter:title', title);

  // Tavsif bo'lmasa eskisini o'chirmaymiz: yopiq sahifada kontent yo'q,
  // lekin bo'sh `<meta name="description">` qidiruv natijasida yoqimsiz ko'rinadi.
  if (desc) {
    upsert('name', 'description', desc);
    upsert('property', 'og:description', desc);
    upsert('name', 'twitter:description', desc);
  }

  if (indexed) upsertLink('canonical', url);
  else document.head.querySelector('link[rel="canonical"]')?.remove();
  writeJsonLd(jsonLd);

  // Til almashganda global sarlavha sahifani bosib ketmasligi uchun belgi.
  document.documentElement.setAttribute('data-page-seo', CLAIM);
}

export function clearSeoClaim() {
  if (typeof document === 'undefined') return;
  if (document.documentElement.getAttribute('data-page-seo') === CLAIM) {
    document.documentElement.removeAttribute('data-page-seo');
  }
}

/**
 * `useT()` til o'zgarganda qayta render qiladi, shuning uchun bog'liqlik
 * sifatida tarjima bo'lgan matnlarning o'zi olinadi — obyekt har renderda
 * yangi bo'lgani uchun uni solishtirib bo'lmaydi.
 */
export function useSeo(options: SeoOptions) {
  const deps = [
    options.title,
    options.description,
    options.path ?? '',
    options.robots ?? '',
    options.jsonLd ? JSON.stringify(options.jsonLd) : '',
  ].join('¦');

  useEffect(() => {
    applySeo(options);
    return clearSeoClaim;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deps]);
}

/** Sahifa sarlavhasi uchun brend qo'shimchasi: «… — Keleshek AI». */
export function brandTitle(part: string) {
  return `${part} — ${SITE_NAME}`;
}

/** JSON-LD yordamchilari — faqat bazada haqiqatan bor maydonlar yoziladi. */
export function organizationNode(url: string, name: string, logo?: string) {
  return {
    '@type': 'Organization',
    '@id': `${SITE_ORIGIN}/#organization`,
    name,
    url,
    ...(logo ? { logo: { '@type': 'ImageObject', inLanguage: 'uz', url: logo } } : {}),
  };
}

export function breadcrumbNode(items: { name: string; path: string }[]) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: it.name,
      item: `${SITE_ORIGIN}${it.path}`,
    })),
  };
}
