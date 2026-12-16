/**
 * Telegram eslatmalari — brauzer tomoni.
 *
 * Backend: `supabase/migrations/20261216100000_telegram_reminders.sql` +
 * `supabase/functions/telegram-bot/index.ts`. Bu yerdagi kod xabarni
 * YUBORMAYDI va matn TUZMAYDI: u faqat holatni o'qiydi va 3 ta RPC chaqiradi.
 *
 * Bog'lanish modellari (qalbakilashtirib bo'lmaydi):
 *   1) brauzer `telegram_link_start()` orqali BIR MARTALIK kod oladi;
 *   2) foydalanuvchi `t.me/<bot>?start=<kod>` havolasini ochib /start yuboradi;
 *   3) Telegram o'zi `id`ni yuboradi, funksiya kod bilan juftlaydi.
 * Ya'ni hech qaysi tomon boshqaniki uchun «men shu Telegram hisobiman» dey
 * olmaydi — Telegram `id`ni faqat Telegram beradi, kodni esa faqat sayt.
 *
 * Chegaralar serverda: `telegram_reminders`ga mijoz faqat `enabled`ni yozadi
 * (ustun darajasidagi GRANT + RLS), `telegram_id`/`linked`ni emas.
 */
import { supabase } from './supabase';

export type ReminderLocale = 'uz' | 'kaa' | 'ru' | 'en';

export interface ReminderState {
  linked: boolean;
  enabled: boolean;
  locale: ReminderLocale;
  digest_hour: number;
  username: string | null;
  /** Kutilayotgan bir martalik kod (bogʻlangan boʻlsa null). */
  pending_code: string | null;
  /** Kod nechchi soniya oldin yaratilgan — muddati 1800 s. */
  code_age: number | null;
  last_digest_at: string | null;
  has_roadmap: boolean;
}

export interface StateResult {
  state: ReminderState | null;
  /** Bot foydalanuvchi nomi (`@` siz). Aniq bo'lmasa — null, havola ko'rsatilmaydi. */
  botUsername: string | null;
  error: string | null;
}

const CODE_TTL_SECONDS = 1800;

function messageOf(error: unknown, fallback: string): string {
  const text = (error as { message?: string } | null)?.message ?? '';
  return text.trim() || fallback;
}

/**
 * Sozlama holati. Bot manzili `telegram-auth` funksiyaning `config` javobidan
 * olinadi — ro'yxatga qo'lda yozilmaydi: bot almashtirilsa havola ham
 * almasheinadi. So'rov muvaffaqiyatsiz bo'lsa `botUsername: null` (xato
 * EMAS — holat baribir ko'rinadi), tugma shunda yashiriladi.
 */
export async function fetchReminderState(): Promise<StateResult> {
  const [stateRes, configRes] = await Promise.all([
    supabase.rpc('telegram_reminder_state'),
    supabase.functions
      .invoke('telegram-auth', { body: { action: 'config' } })
      .then(r => (r.data ?? null) as { bot_username?: string | null; enabled?: boolean } | null)
      .catch(() => null),
  ]);
  if (stateRes.error) {
    return { state: null, botUsername: null, error: messageOf(stateRes.error, 'telegram_state_failed') };
  }
  const raw = (stateRes.data ?? null) as Partial<ReminderState> | null;
  if (!raw) return { state: null, botUsername: null, error: 'telegram_state_empty' };
  const username = (configRes?.bot_username ?? '').trim();
  return {
    state: {
      linked: raw.linked === true,
      enabled: raw.enabled === true,
      locale: (['uz', 'kaa', 'ru', 'en'] as const).includes(raw.locale as ReminderLocale)
        ? (raw.locale as ReminderLocale) : 'uz',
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

/** Yangi bir martalik kod soʻraydi. Mavjud kodni almashtiradi. */
export async function requestLinkCode(): Promise<{ code: string | null; linked: boolean; error: string | null }> {
  const { data, error } = await supabase.rpc('telegram_link_start');
  if (error) return { code: null, linked: false, error: messageOf(error, 'telegram_code_failed') };
  const row = (data ?? {}) as { code?: string | null; linked?: boolean };
  if (row.code) return { code: row.code, linked: false, error: null };
  // Bogʻlangan akkaunt: kod kerak emas — interfeys bogʻlangan holatga oʻtadi.
  if (row.linked === true) return { code: null, linked: true, error: null };
  return { code: null, linked: false, error: 'telegram_code_missing' };
}

export type PrefPatch = { enabled?: boolean; locale?: ReminderLocale; hour?: number };

/** `telegram_update_prefs` — JWT orqali, faqat oʻz qatori. */
export async function updateReminderPrefs(patch: PrefPatch): Promise<string | null> {
  const args: Record<string, unknown> = {};
  if (patch.enabled !== undefined) args.p_enabled = patch.enabled;
  if (patch.locale !== undefined) args.p_locale = patch.locale;
  if (patch.hour !== undefined) args.p_hour = Math.trunc(patch.hour);
  const { error } = await supabase.rpc('telegram_update_prefs', args);
  return error ? messageOf(error, 'telegram_prefs_failed') : null;
}

/** Kod havolasi — Telegram rasmiy deep link formati. */
export function startLink(botUsername: string, code: string): string {
  return `https://t.me/${encodeURIComponent(botUsername)}?start=${encodeURIComponent(code)}`;
}

/** Kod muddati tugaganmi (30 daqiqa) — interfeys «yangilash» deydi. */
export function codeExpired(ageSeconds: number | null): boolean {
  if (ageSeconds === null) return false;
  return ageSeconds > CODE_TTL_SECONDS;
}

export const REMINDER_CODE_TTL_SECONDS = CODE_TTL_SECONDS;
