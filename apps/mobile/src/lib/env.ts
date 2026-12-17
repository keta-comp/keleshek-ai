/**
 * Mobil ilova PROD Supabase'iga ulanadi: brauzerda ishlatiladigan `anon`
 * (publishable) kalit — ochiq qiymat, RLS serverda himoyalaydi. Web app'dagi
 * `import.meta.env` Metro'da ishlamaydi, shuning uchun bu yerda EXPO_PUBLIC_
 * prefiksi ishlatiladi. Qiymatlar .env.local'da (commit qilinmaydi).
 */
const rawUrl = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const rawKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

const HOSTED = /^https:\/\/[a-z0-9]{15,}\.supabase\.co$/;
const PUBLISHABLE = /^(eyJ[\w-]+\.[\w-]+\.[\w-]+|sb_publishable_[\w-]+)$/;
// `local-stack` shimi (`http://127.0.0.1:54321`) — FAQAT dev serverda.
// Release bundle'da `__DEV__` false: bunday manzil bilan ilova PROD sozlamasi
// buzilgan deb halol xabar beradi, shunchaki ishlamay qolmaydi.
const LOCAL = /^http:\/\/(127\.0\.0\.1|localhost):\d{2,5}$/;
declare const __DEV__: boolean | undefined;
const DEV_MODE = typeof __DEV__ === 'boolean' && __DEV__;

export const backendUrl = rawUrl.replace(/\/+$/, '');
export const backendKey = rawKey;

/** Sozlanmagan holatda ilova ochiq qoladi va sababni halol ko'rsatadi. */
export const backendConfigured =
  (HOSTED.test(backendUrl) || (DEV_MODE && LOCAL.test(backendUrl))) && PUBLISHABLE.test(backendKey);

export const backendProblem = backendConfigured
  ? null
  : !backendUrl || !backendKey
    ? 'missing'
    : 'malformed';

export const APP_VERSION = '1.0.0';

/** Huquqiy matnlar veb-saytda — mobil ilova ularni brauzerda ochadi. */
export const SITE_URL = (process.env.EXPO_PUBLIC_SITE_URL ?? 'https://keleshek-ai.uz').replace(/\/+$/, '');

/** GoTrue qoidasi (web app'dagi `src/config/env.ts` bilan bir xil). */
export const MIN_PASSWORD_LENGTH = 8;
