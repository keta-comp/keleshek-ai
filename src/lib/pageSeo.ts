import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { ROUTES } from '../config/routes';
import { applyDocumentMeta } from '../i18n/meta';
import { currentLocale } from '../i18n/localeStore';
import { useT } from '../i18n/hooks';
import { applySeo, brandTitle, clearSeoClaim, NO_INDEX, type SeoOptions } from './seo';

/**
 * Yo'l → `<head>` mazmuni.
 *
 * Bitta joyda saqlanadi: qidiruv tizimi uchun muhim narsa — har sahifaning
 * o'ziga xos sarlavhasi va tavsifi, ular esa til katalogida turadi (bu yerdagi
 * matnlar kalit, tarjima `seoForPath`da qilinadi).
 *
 * Detallangan sahifalar (`/kasblar/:slug`, `/kurslar/:id`) tavsifni bazadan
 * olgani uchun `useSeo`ni o'zi chaqiradi; bu ro'yxat ular uchun `null`
 * qaytadi, ya'ni App sahifani bosib qo'ymaydi.
 */
const INDEXABLE: Record<string, { title: string; description: string }> = {
  [ROUTES.careers]: {
    title: 'Kasblar: maosh, talab va oʻqish muddati',
    description:
      "Har bir kasb bo'yicha maosh oralig'i, bozordagi talab, o'qish muddati, kerakli fanlar va mos universitetlar.",
  },
  [ROUTES.universities]: {
    title: 'Universitetlar va kolledjlar',
    description:
      "O'zbekiston OTMlarini dasturlar, fanlar, ta'lim narxi, grant va o'qish tili bo'yicha izlang va solishtiring.",
  },
  [ROUTES.directions]: {
    title: "Rasmiy o'qish yo'nalishlari",
    description:
      "Ta'lim yo'nalishlari: kod, daraja, fan guruhi va qaysi OTMlarda berilishi — kasbga bog'lanishlari bilan.",
  },
  [ROUTES.courses]: {
    title: 'Onlayn kurslar',
    description:
      'Fan va yo\'nalish bo\'yicha kurslar: darslar, video, amaliy topshiriqlar va bepul yoki pullik variantlar.',
  },
  [ROUTES.mentors]: {
    title: "Mentorlar va o'qituvchilar",
    description: "Fan va yo'nalish bo'yicha mentor toping: dars narxi, reytingi va bog'lanish ma'lumotlari.",
  },
  [ROUTES.pricing]: {
    title: 'Tariflar va narxlar',
    description:
      'Bepul va premium tariflar: testdagi savollar soni, AI yordamchi limiti va qaysi tarifda OTM tavsiyalari ochilishi.',
  },
  [ROUTES.about]: {
    title: 'Platforma haqida',
    description:
      "Keleshek AI nimani hal qiladi: qiziqishni aniqlash, kasb va OTM tanlash, bosqichma-bosqich yo'l xaritasi va uning asosidagi ma'lumot.",
  },
  [ROUTES.test]: {
    title: 'Kasbga layoqat testi',
    description:
      'Savollarga javob berib qiziqish va koʻnikmalaringizni tekshiring: har bir natija dalil va ishonch darajasi bilan koʻrsatiladi.',
  },
  [ROUTES.auth]: {
    title: "Kirish va ro'yxatdan o'tish",
    description: 'Akkaunt oching va kasb testini boshlang: email, Google yoki Telegram orqali kirish.',
  },
  [ROUTES.feedback]: {
    title: 'Fikr va tavsiyalar',
    description:
      "Platforma haqidagi fikringizni yuboring: xato, taklif yoki shikoyat — har bir murojaat ko'rib chiqiladi.",
  },
  [ROUTES.terms]: {
    title: 'Foydalanish shartlari: platforma qoidalari',
    description:
      "Keleshek AI'dan foydalanish qoidalari: akkaunt, AI maslahati cheklovlari, katalog ma'lumoti, kurslar, sertifikat va to'lov holati.",
  },
  [ROUTES.privacy]: {
    title: "Maxfiylik siyosati: qaysi ma'lumot yig'iladi",
    description:
      "Yig'iladigan ma'lumot, brauzerda saqlanadigan qatorlar, Google va Telegram orqali kirish, AI'ga uzatiladigan matn va o'chirish tartibi.",
  },
};

/** Shaxsiy ma'lumot yoki faqat kirishdan keyin ochiladigan yo'llar. */
const PRIVATE: Record<string, string> = {
  [ROUTES.dashboard]: 'Panelim',
  [ROUTES.results]: 'Test natijalari',
  [ROUTES.roadmap]: "Yo'l xaritam",
  [ROUTES.aiAnalysis]: 'AI tahlil',
  [ROUTES.mentor]: 'AI mentor',
  [ROUTES.myLearning]: 'Mening kurslarim',
  [ROUTES.certificates]: 'Sertifikatlar',
  [ROUTES.settings]: 'Sozlamalar',
  [ROUTES.resetPassword]: 'Parolni tiklash',
  [ROUTES.certificate]: 'Sertifikat holati',
  '/teacher': "O'qituvchi paneli",
  '/mentor': 'Mentor paneli',
  '/admin': 'Boshqaruv paneli',
};

/**
 * `npm run verify:seo` shu ikki ro'yxatni oladi: sitemap, robots.txt va
 * `_headers` sahifa ro'yxatidan orqada qolmasligi shu yerda sinaladi.
 */
export const SEO_INDEXABLE = INDEXABLE;
export const SEO_PRIVATE = PRIVATE;

export function seoForPath(pathname: string, t: (source: string) => string): SeoOptions | null {
  const path = pathname.replace(/\/+$/, '') || '/';

  const entry = INDEXABLE[path];
  if (entry) return { title: brandTitle(t(entry.title)), description: t(entry.description), path };

  if (path.startsWith(`${ROUTES.careers}/`) || path.startsWith(`${ROUTES.courses}/`)) return null;
  if (path === ROUTES.home) return null; // global sarlavha (`i18n/meta.ts`) yetarli

  const privatePath = Object.keys(PRIVATE).find(p => path === p || path.startsWith(`${p}/`));
  if (privatePath) {
    return {
      title: brandTitle(t(PRIVATE[privatePath])),
      description: '',
      path,
      robots: NO_INDEX,
    };
  }

  // 404: ham sarlavha, ham `noindex` kerak — aks holda bo'sh sahifa indekslanadi.
  return { title: brandTitle(t('Bu sahifa topilmadi')), description: '', path, robots: NO_INDEX };
}

/**
 * App darajasida: yo'l yoki til o'zgarganda `<head>` yangilanadi.
 * Bosh sahifada alohida sarlavha yo'q — unda global brend matni qaytariladi,
 * aks holda oldingi sahifaning title'i qolib ketardi.
 */
export function useRouteMeta() {
  const t = useT();
  const { pathname } = useLocation();

  useEffect(() => {
    const options = seoForPath(pathname, t);
    if (options) {
      applySeo(options);
      return;
    }
    if (pathname.replace(/\/+$/, '') === ROUTES.home) {
      clearSeoClaim();
      applyDocumentMeta(currentLocale());
    }
  }, [pathname, t]);
}
