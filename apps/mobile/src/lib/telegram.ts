/**
 * Telegram orqali kirish — mobil ilova uchun.
 *
 * Supabase'da Telegram provayderi YO'Q: hisob `telegram-auth` Edge Function'i
 * orqali ochiladi, u payload'ni bot tokeni bilan serverda tekshiradi. Shuning
 * uchun brauzerdan qaytgan ma'lumot hali ishonchli emas — tekshiruv tugaguncha
 * «kirdim» demaymiz.
 *
 * Yo'l: ilova brauzerni ochadi → foydalanuvchi Telegram'da «Allow» basadi
 * → Telegram saytning `/kirish?tg_app=1` sahifasiga `#tgAuthResult` bilan
 * qaytadi → sahifa payload'ni `keleshek://auth/callback?tg_payload=` qilib
 * ilovaga qaytaradi → shu fayl uni serverga yuboradi.
 */
import './storage';
import { useEffect, useState } from 'react';
import { tr } from '@/i18n';
import { authErrorMessage } from '@/lib/authErrors';
import { backendConfigured, backendKey, backendUrl, SITE_URL } from './env';
import { supabase } from './supabase';

const AUTH_ORIGIN = 'https://oauth.telegram.org';
/** Telegram'ning rasmiy tillari ro'yxatida qaraqalpoqchasi yo'q — ruscha beriladi. */
const WIDGET_LANG: Record<string, string> = { uz: 'uz', kaa: 'ru', ru: 'ru', en: 'en' };

export interface AuthOutcome {
  error: string | null;
  cancelled?: boolean;
}

export interface TelegramPayload {
  id: number;
  auth_date: number;
  hash: string;
  first_name?: string;
  last_name?: string;
  username?: string;
  photo_url?: string;
  language_code?: string;
}

/** Faqat ruxsat etilgan maydonlar o'tadi: tashqi URL'dan kelgan JSON'ni shunday olamiz. */
export function readTelegramPayload(raw: string | null): TelegramPayload | null {
  if (!raw || raw.length > 4000) return null;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!data || typeof data !== 'object') return null;
  const rec = data as Record<string, unknown>;
  const id = Number(rec.id);
  const authDate = Number(rec.auth_date);
  const hash = typeof rec.hash === 'string' ? rec.hash : '';
  if (!Number.isInteger(id) || id <= 0 || !Number.isFinite(authDate) || !hash) return null;
  const payload: TelegramPayload = { id, auth_date: authDate, hash };
  for (const key of ['first_name', 'last_name', 'username', 'photo_url', 'language_code'] as const) {
    const value = rec[key];
    if (typeof value === 'string' && value) payload[key] = value.slice(0, 300);
  }
  return payload;
}

/* ------------------------------------------------------- bot sozlanmi?kan */

let cached: { botId: number | null; checked: boolean } = { botId: null, checked: false };
let inflight: Promise<number | null> | null = null;
const watchers = new Set<(botId: number | null) => void>();

async function probe(): Promise<number | null> {
  if (!backendConfigured) return null;
  try {
    const res = await fetch(`${backendUrl}/functions/v1/telegram-auth`, {
      headers: { apikey: backendKey, authorization: `Bearer ${backendKey}` },
    });
    if (!res.ok) return null;
    const data = (await res.json().catch(() => null)) as { enabled?: boolean; bot_id?: number | null } | null;
    if (data?.enabled !== true) return null;
    const botId = Number(data.bot_id);
    return Number.isInteger(botId) && botId > 0 ? botId : null;
  } catch {
    return null;
  }
}

export async function loadTelegramBot(force = false): Promise<number | null> {
  if (cached.checked && !force) return cached.botId;
  if (inflight) return inflight;
  inflight = probe()
    .then(botId => {
      cached = { botId, checked: true };
      watchers.forEach(fn => fn(botId));
      return botId;
    })
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

/** Tugma FAQAT ishlasa ko'rinadi — vebdagi qoida bilan bir xil. */
export function useTelegramBot(): number | null {
  const [botId, setBotId] = useState(cached.botId);
  useEffect(() => {
    const handler = (next: number | null) => setBotId(next);
    watchers.add(handler);
    if (!cached.checked) void loadTelegramBot();
    return () => {
      watchers.delete(handler);
    };
  }, []);
  return botId;
}

/* -------------------------------------------------------------- URL va natija */

export function telegramAuthUrl(botId: number, locale: string, returnTo: string): string {
  const query = new URLSearchParams({
    bot_id: String(botId),
    origin: SITE_URL,
    lang: WIDGET_LANG[locale] ?? 'en',
    return_to: returnTo,
  });
  return `${AUTH_ORIGIN}/auth?${query.toString()}`;
}

export function telegramReturnUrl(): string {
  return `${SITE_URL}/kirish?tg_app=1`;
}

export function telegramWidgetLang(locale: string): string {
  return WIDGET_LANG[locale] ?? 'en';
}

/**
 * Deep-link'dagi payload'ni sessiyaga aylantiradi. Server `hash`ni tekshiradi;
 * javobda token bo'lmasa — halol xato, soxta muvaffaqiyat yo'q.
 */
export async function finishTelegramLogin(raw: string | null): Promise<AuthOutcome> {
  const payload = readTelegramPayload(raw);
  if (!payload) return { error: tr('Kirish yakunlanmadi — qayta urinib ko‘ring.') };
  let response: Response;
  try {
    response = await fetch(`${backendUrl}/functions/v1/telegram-auth`, {
      method: 'POST',
      headers: { apikey: backendKey, authorization: `Bearer ${backendKey}`, 'content-type': 'application/json' },
      body: JSON.stringify({ action: 'login', role: 'student', payload }),
    });
  } catch {
    return { error: tr('Amal bajarilmadi — ulanish sekin. Qayta urinib ko‘ring.') };
  }
  const result = (await response.json().catch(() => null)) as
    | { ok?: boolean; error?: string; session?: { access_token?: string; refresh_token?: string } }
    | null;
  const accessToken = result?.session?.access_token;
  const refreshToken = result?.session?.refresh_token;
  if (!response.ok || result?.ok !== true || !accessToken || !refreshToken) {
    return { error: tr('Telegram orqali kirib bo‘lmadi — pochta yoki Google bilan urinib ko‘ring.') };
  }
  const { error } = await supabase.auth.setSession({
    access_token: accessToken,
    refresh_token: refreshToken,
  });
  // `onAuthStateChange` sessiyani store'ga yozadi — qo'simcha chaqiruv shart emas.
  return { error: error ? authErrorMessage(error.message) : null };
}
