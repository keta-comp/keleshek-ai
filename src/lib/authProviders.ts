/**
 * Tashqi kirish provayderlari: Google va Telegram.
 *
 * Asosiy qoida — tugma FAQAT ISHLASA ko'rinadi. Sayt «provayder yoqilgan
 * bo'lsa kerak» deb taxmin qilmaydi va «tez orada» deb va'da bermaydi:
 *   * Google — Supabase `/auth/v1/settings` javobida `external.google: true`
 *     bo'lsa yoqilgan hisoblanadi (kalitlar server tomonida sozlanadi);
 *   * Telegram — `telegram-auth` Edge Function'i o'zi `enabled: true` va bot
 *     raqamini qaytarsa yoqilgan hisoblanadi (bot token serverda, brauzerga
 *     token HECH QACHON chiqmaydi).
 * Shuning uchun bulutda provayderni yoqish — kodni o'zgartirmasdan, faqat
 * sozlash bilan bo'ladigan ish.
 *
 * `intent` — provayderga ketishdan oldin saqlanadi (qaysi sahifaga qaytish va
 * kim bo'lishi: o'quvchi/o'qituvchi/ota-ona). Google sahifani almashtirib
 * yuboradi, shuning uchun holat sessionStorage'da saqlanadi va qaytgandan
 * keyin o'qiladi. 15 daqiqadan eski niyat e'tiborga olinmaydi.
 */
import { useEffect, useState } from 'react';
import { backendKey, backendUrl, isSupabaseConfigured } from './supabase';

export interface AuthProviders {
  google: boolean;
  /** Telegram bot raqami (ommaviy ma'lumot). `null` — provayder yoqilmagan. */
  telegramBotId: number | null;
  checked: boolean;
}

export interface AuthIntent {
  redirect: string;
  role: string;
  at: number;
}

const EMPTY: AuthProviders = { google: false, telegramBotId: null, checked: false };
const INTENT_KEY = 'keleshek:auth-intent';
const INTENT_TTL_MS = 15 * 60 * 1000;
const WIDGET_SRC = 'https://telegram.org/js/telegram-widget.js?22';

let cache: AuthProviders = EMPTY;
let inflight: Promise<AuthProviders> | null = null;
const listeners = new Set<(next: AuthProviders) => void>();

const headers = () => ({
  apikey: backendKey,
  authorization: `Bearer ${backendKey}`,
  'content-type': 'application/json',
});

async function probeGoogle(): Promise<boolean> {
  try {
    const res = await fetch(`${backendUrl}/auth/v1/settings`, { headers: headers() });
    if (!res.ok) return false;
    const data = (await res.json()) as { external?: Record<string, boolean> };
    return data?.external?.google === true;
  } catch {
    return false;
  }
}

async function probeTelegram(): Promise<number | null> {
  try {
    const res = await fetch(`${backendUrl}/functions/v1/telegram-auth`, { headers: headers() });
    if (!res.ok) return null;
    const data = (await res.json()) as { enabled?: boolean; bot_id?: number | null };
    if (data?.enabled !== true) return null;
    const botId = Number(data.bot_id);
    return Number.isInteger(botId) && botId > 0 ? botId : null;
  } catch {
    return null;
  }
}

export async function loadAuthProviders(force = false): Promise<AuthProviders> {
  if (!isSupabaseConfigured) return { ...EMPTY, checked: true };
  if (cache.checked && !force) return cache;
  if (inflight) return inflight;

  inflight = (async () => {
    const [google, telegramBotId] = await Promise.all([probeGoogle(), probeTelegram()]);
    const next: AuthProviders = { google, telegramBotId, checked: true };
    cache = next;
    listeners.forEach(fn => fn(next));
    return next;
  })().finally(() => {
    inflight = null;
  });

  return inflight;
}

export function useAuthProviders(): AuthProviders {
  const [providers, setProviders] = useState<AuthProviders>(cache);

  useEffect(() => {
    listeners.add(setProviders);
    if (!cache.checked) void loadAuthProviders();
    return () => {
      listeners.delete(setProviders);
    };
  }, []);

  return providers;
}

/* ------------------------------------------------------------------ niyat */

export function saveAuthIntent(redirect: string, role: string): void {
  try {
    sessionStorage.setItem(INTENT_KEY, JSON.stringify({ redirect, role, at: Date.now() }));
  } catch {
    /* yashirin rejimda sessionStorage yo'q — qaytish sahifasi default bo'ladi */
  }
}

export function readAuthIntent(): AuthIntent | null {
  try {
    const stored = sessionStorage.getItem(INTENT_KEY);
    if (!stored) return null;
    const parsed = JSON.parse(stored) as Partial<AuthIntent>;
    const redirect = typeof parsed.redirect === 'string' ? parsed.redirect : '';
    const role = typeof parsed.role === 'string' ? parsed.role : 'student';
    if (!redirect || typeof parsed.at !== 'number') return null;
    if (Date.now() - parsed.at > INTENT_TTL_MS) {
      sessionStorage.removeItem(INTENT_KEY);
      return null;
    }
    return { redirect, role, at: parsed.at };
  } catch {
    return null;
  }
}

export function clearAuthIntent(): void {
  try {
    sessionStorage.removeItem(INTENT_KEY);
  } catch {
    /* e'tiborsiz */
  }
}

/* ------------------------------------------------- Telegram widget skripti */

let widgetLoaded: Promise<boolean> | null = null;

interface TelegramLoginApi {
  init: (options: { bot_id: number; lang?: string; origin?: string }, callback: (user: unknown) => void) => void;
  open: (callback?: (auth: unknown) => void) => void;
}

function telegramLogin(): TelegramLoginApi | null {
  const api = (window as unknown as { Telegram?: { Login?: TelegramLoginApi } }).Telegram;
  return api?.Login ?? null;
}

/**
 * Telegram'ning rasmiy skripti bir marta yuklanadi. Skript `Telegram.Login`
 * obyektini beradi: ochiladigan oyna Telegramniki, tugma esa bizniki.
 */
export function loadTelegramWidget(): Promise<boolean> {
  if (typeof document === 'undefined') return Promise.resolve(false);
  if (telegramLogin()) return Promise.resolve(true);
  if (widgetLoaded) return widgetLoaded;

  widgetLoaded = new Promise<boolean>(resolve => {
    const script = document.createElement('script');
    script.src = WIDGET_SRC;
    script.async = true;
    script.onload = () => resolve(Boolean(telegramLogin()));
    script.onerror = () => {
      widgetLoaded = null;
      resolve(false);
    };
    document.head.appendChild(script);
  });

  return widgetLoaded;
}

/**
 * Telegram kirish oynasini ochadi. `window.open` brauzer ruxsati faqat
 * foydalanuvchi bosgan paytda ishlaydi, shuning uchun funksiya SINXRON
 * bo'lishi kerak — skript oldindan yuklangan bo'ladi (`prepareTelegramWidget`).
 */
export function openTelegramLogin(
  botId: number,
  lang: string | undefined,
  onResult: (user: unknown) => void,
): 'opened' | 'unavailable' {
  const api = telegramLogin();
  if (!api || !Number.isInteger(botId) || botId <= 0) return 'unavailable';
  api.init({ bot_id: botId, lang, origin: window.location.origin }, onResult);
  api.open();
  return 'opened';
}

/** Skriptni bosishgacha tayyorlab qo'yish uchun. */
export function prepareTelegramWidget(): void {
  void loadTelegramWidget();
}

/** Telegram payload'i — `hash` bilan birga serverda tekshiriladi. */
export interface TelegramAuthPayload {
  id: number;
  auth_date: number;
  hash: string;
  first_name?: string;
  last_name?: string;
  username?: string;
  photo_url?: string;
  language_code?: string;
}

export function normalizeTelegramPayload(raw: unknown): TelegramAuthPayload | null {
  if (!raw || typeof raw !== 'object') return null;
  const data = raw as Record<string, unknown>;
  const id = Number(data.id);
  const authDate = Number(data.auth_date);
  const hash = typeof data.hash === 'string' ? data.hash : '';
  if (!Number.isInteger(id) || id <= 0 || !Number.isFinite(authDate) || !hash) return null;

  const payload: TelegramAuthPayload = { id, auth_date: authDate, hash };
  for (const key of ['first_name', 'last_name', 'username', 'photo_url', 'language_code'] as const) {
    const value = data[key];
    if (typeof value === 'string' && value) payload[key] = value.slice(0, 300);
  }
  return payload;
}
