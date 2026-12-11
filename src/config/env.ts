const raw = import.meta.env as unknown as Record<string, string | undefined>;

const SUPABASE_URL = (raw.VITE_SUPABASE_URL ?? '').trim();
const SUPABASE_ANON_KEY = (raw.VITE_SUPABASE_ANON_KEY ?? '').trim();

const PLACEHOLDER_PATTERN = /replace|your[-_]|changeme|xxxx|placeholder|example\.com/i;

// Anon key ikki ko'rinishda keladi: eski JWT (`eyJ...`) va yangi
// `sb_publishable_...` formati (Supabase 2025-yildagi API kalitlari).
const isJwt = (value: string) => /^eyJ[\w-]+\.[\w-]+\.[\w-]+$/.test(value);
const isPublishableKey = (value: string) => /^sb_publishable_[\w-]{20,}$/.test(value);
const isValidAnonKey = (value: string) => isJwt(value) || isPublishableKey(value);

const isRealSupabaseUrl = (value: string) => {
  if (!value || PLACEHOLDER_PATTERN.test(value)) return false;
  return (
    /^https:\/\/[a-z0-9-]+\.supabase\.(co|in|red)$/i.test(value) ||
    /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(value)
  );
};

export const env = {
  supabaseUrl: SUPABASE_URL,
  supabaseAnonKey: SUPABASE_ANON_KEY,
  isProd: raw.MODE === 'production',
};

export const isSupabaseConfigured =
  isRealSupabaseUrl(SUPABASE_URL) && isValidAnonKey(SUPABASE_ANON_KEY);

/**
 * Faqat hosted Supabase elektron pochta haqiqatan yuboradi. Lokal shimda
 * (`/auth/v1/recover`) xat jo‘natilmaydi, shuning uchun UI «havola yubordik»
 * deb da'vo qila olmaydi.
 */
export const isHostedSupabase = /^https:\/\/[a-z0-9-]+\.supabase\.(co|in|red)$/i.test(SUPABASE_URL);

// GoTrue va lokal shim bir xil qoida: parol kamida 8 belgi.
export const MIN_PASSWORD_LENGTH = 8;

export const missingBackendKeys: string[] = [
  ...(!isRealSupabaseUrl(SUPABASE_URL) ? ['VITE_SUPABASE_URL'] : []),
  ...(!isValidAnonKey(SUPABASE_ANON_KEY) ? ['VITE_SUPABASE_ANON_KEY'] : []),
];

export const app = {
  name: 'Keleshek AI',
  tagline: 'Kelajagingiz bugundan boshlanadi',
  language: 'uz',
  supportedGrades: [9, 10, 11] as const,
};
