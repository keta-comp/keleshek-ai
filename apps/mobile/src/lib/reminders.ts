/**
 * Telegram eslatmalari — mobil ilova uchun server shartnomasi.
 *
 * Vebdagi `src/lib/telegramReminders.ts` bilan bitta uchta RPC va bitta edge
 * so'rovi ishlatiladi; limitlar serverda (`telegram_reminders` ustun GRANTi +
 * `telegram-bot` funksiyasi). Ilova xabar YUBORMAYDI va matn TUZMAYDI.
 *
 * Bog'lanish modellari qalbakilashtirib bo'lmaydi: kodni faqat sayt beradi,
 * Telegram `id`ni faqat Telegram beradi — shu yerda ular uchrashadi.
 *
 * Matnlar veb kalitlaridan olingan: yangi tarjima qatori qo'silmaydi.
 */
import { serverErrorMessage } from '@/lib/serverErrors';
import { withTimeout } from './timeout';
import { supabase } from './supabase';

export type ReminderLocale = 'uz' | 'kaa' | 'ru' | 'en';

export interface ReminderState {
  linked: boolean;
  enabled: boolean;
  locale: ReminderLocale;
  digest_hour: number;
  username: string | null;
  /** Kutilayotgan bir martalik kod (bog'langan bo'lsa null). */
  pending_code: string | null;
  /** Kod nechchi soniya oldin yaratilgan — muddati 1800 s. */
  code_age: number | null;
  last_digest_at: string | null;
  has_roadmap: boolean;
}

const CODE_TTL_SECONDS = 1800;

export const LOCALE_NAMES: { value: ReminderLocale; name: string }[] = [
  { value: 'uz', name: "Oʻzbekcha" },
  { value: 'kaa', name: 'Qaraqalpaqsha' },
  { value: 'ru', name: 'Русский' },
  { value: 'en', name: 'English' },
];

/** Tong 06:00 dan kech 23:00 gacha — bot tuni xabar yubormaydi. */
export const HOURS: number[] = Array.from({ length: 18 }, (_, i) => i + 6);

function messageOf(error: unknown, fallback: string): string {
  return serverErrorMessage((error as { message?: string } | null)?.message, fallback);
}

/**
 * Holat + bot manzili. Bot nomi aniq bo'lmasa `botUsername: null` — xato emas,
 * tugma shunda ko'rinmaydi (vebdagi halollik qoidasi).
 */
export async function fetchReminderState(): Promise<{
  state: ReminderState | null;
  botUsername: string | null;
  error: string | null;
}> {
  const [stateRes, configRes] = await Promise.all([
    withTimeout(supabase.rpc('telegram_reminder_state'), null, 20000),
    withTimeout(
      supabase.functions.invoke('telegram-auth', { body: { action: 'config' } }),
      null,
      12000
    ),
  ]);
  if (!stateRes) return { state: null, botUsername: null, error: 'offline' };
  if (stateRes.error) {
    return { state: null, botUsername: null, error: messageOf(stateRes.error, 'telegram_state_failed') };
  }
  const raw = stateRes.data as unknown as Partial<ReminderState> | null;
  if (!raw) return { state: null, botUsername: null, error: 'telegram_state_empty' };
  const config = configRes?.data as unknown as { bot_username?: string | null } | null;
  const username = typeof config?.bot_username === 'string' ? config.bot_username.trim() : '';
  return {
    state: {
      linked: raw.linked === true,
      enabled: raw.enabled === true,
      locale: (['uz', 'kaa', 'ru', 'en'] as const).includes(raw.locale as ReminderLocale)
        ? (raw.locale as ReminderLocale)
        : 'uz',
      digest_hour: Number.isFinite(raw.digest_hour) ? Number(raw.digest_hour) : 20,
      username: typeof raw.username === 'string' && raw.username ? raw.username : null,
      pending_code: typeof raw.pending_code === 'string' && raw.pending_code ? raw.pending_code : null,
      code_age: Number.isFinite(raw.code_age as number) ? Number(raw.code_age) : null,
      last_digest_at: typeof raw.last_digest_at === 'string' ? raw.last_digest_at : null,
      has_roadmap: raw.has_roadmap === true,
    },
    botUsername: username || null,
    error: null,
  };
}

/** Yangi bir martalik kod so'raydi; akkaunt allaqachon bog'langan bo'lsa linked=true. */
export async function requestLinkCode(): Promise<{ code: string | null; linked: boolean; error: string | null }> {
  const res = await withTimeout(supabase.rpc('telegram_link_start'), null, 20000);
  if (!res) return { code: null, linked: false, error: 'offline' };
  if (res.error) return { code: null, linked: false, error: messageOf(res.error, 'telegram_code_failed') };
  const row = (res.data ?? {}) as { code?: string | null; linked?: boolean };
  if (row.code) return { code: row.code, linked: false, error: null };
  if (row.linked === true) return { code: null, linked: true, error: null };
  return { code: null, linked: false, error: 'telegram_code_missing' };
}

export type PrefPatch = { enabled?: boolean; locale?: ReminderLocale; hour?: number };

/** `telegram_update_prefs` — JWT orqali, faqat o'z qatori. */
export async function updateReminderPrefs(patch: PrefPatch): Promise<string | null> {
  const args: Record<string, unknown> = {};
  if (patch.enabled !== undefined) args.p_enabled = patch.enabled;
  if (patch.locale !== undefined) args.p_locale = patch.locale;
  if (patch.hour !== undefined) args.p_hour = Math.trunc(patch.hour);
  const res = await withTimeout(supabase.rpc('telegram_update_prefs', args), null, 20000);
  if (!res) return 'offline';
  return res.error ? messageOf(res.error, 'telegram_prefs_failed') : null;
}

/** Telegram rasmiy deep link formati. */
export function startLink(botUsername: string, code: string): string {
  return `https://t.me/${encodeURIComponent(botUsername)}?start=${encodeURIComponent(code)}`;
}

export function codeExpired(ageSeconds: number | null): boolean {
  if (ageSeconds === null) return false;
  return ageSeconds > CODE_TTL_SECONDS;
}
