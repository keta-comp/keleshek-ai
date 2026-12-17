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
import { ROUTES } from '../config/routes';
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

/**
 * Kirishdan keyin qaysi sahifaga qaytish — foydalanuvchi beradigan qiymat
 * (`?redirect=` URL parametri) va sessionStorage'dagi yozuv. Ikkalasi ham
 * ishonchsiz: tashqi manzilga ruxsat berilsa «open redirect» hosil bo'ladi —
 * foydalanuvchi haqiqiy saytga kirdim deb soxta sahifaga tushadi, token esa
 * URL orqali u yoqqa oqib ketadi. Shuning uchun FAQAT shu saytning ichki yo'li
 * qabul qilinadi: boshlanishi `/`, lekin `//domen` yoki `/\domen` emas.
 *
 * `URL` orqali qayta yig'ish shu sabab kerak: brauzer `/\` ni `/` bilan bir
 * xil deb hisoblaydi, oddiy `startsWith('//')` tekshiruvi aldangan bo'ladi.
 */
export function safeInternalPath(raw: string | null | undefined): string | null {
  const value = (raw ?? '').trim();
  if (!value.startsWith('/')) return null;
  try {
    const parsed = new URL(value, 'https://keleshek.local');
    if (parsed.origin !== 'https://keleshek.local') return null;
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return null;
  }
}

export function saveAuthIntent(redirect: string, role: string): void {
  const safe = safeInternalPath(redirect) ?? ROUTES.dashboard;
  try {
    sessionStorage.setItem(INTENT_KEY, JSON.stringify({ redirect: safe, role, at: Date.now() }));
  } catch {
    /* yashirin rejimda sessionStorage yo'q — qaytish sahifasi default bo'ladi */
  }
}

export function readAuthIntent(): AuthIntent | null {
  try {
    const stored = sessionStorage.getItem(INTENT_KEY);
    if (!stored) return null;
    const parsed = JSON.parse(stored) as Partial<AuthIntent>;
    // Yozuv foydalanuvchi qo'lida (devtools orqali yoziladi) — qayta tekshiramiz.
    const redirect = safeInternalPath(parsed.redirect) ?? '';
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

/* ------------------------------------- Qaytish oynasi: `#tgAuthResult` payload'i
 *
 * Telegram tasdiqlashdan so'ng ikki yo'l bilan qaytadi:
 *   1) popupda `postMessage` — buni `Telegram.Login` o'zi eshitadi;
 *   2) `return_to` sahifasiga `#tgAuthResult=<base64 JSON>` — mobil/whicha-savatli
 *      brauzerlarda asosiy yo'l.
 * Ikkinchisini skript faqat `init()` chaqirilgan oynada o'qiydi. Qaytish oynasi esa
 * bizning `/kirish` sahifamiz: agar uni o'zimiz o'qimasak, foydalanuvchi Telegram'da
 * «Allow» bosib, hech narsa bo'lmagan tab'da qoladi. Shu uchun payload'ni shu yerda
 * o'qib, asl ko'zmaga (opener) uzatamiz; opener bo'lmasa — kirishni shu oynada
 * tugatamiz.
 *
 * Xavfsizlik: uzatilgan payload qayta tekshirilmaydi, lekin bu xavfsiz — HISOB
 * faqat server Telegram imzosini (`hash`) bot tokeni bilan tekshirgach ochiladi,
 * shuning uchun soxta xabar biror imtiyoz bermaydi.
 */

const RELAY_TYPE = 'keleshek:telegram-result';
const RELAY_ACK = 'keleshek:telegram-ack';
const RELAY_DONE = 'keleshek:telegram-relayed';
const HASH_RE = /([#&?])tgAuthResult=([A-Za-z0-9\-_=]*)$/;
const RELAY_WAIT_MS = 1500;

/** Mobil ilova `?tg_app=1` bilan ochilgan qaytish oynasi — payload unga qaytariladi. */
const APP_REQUEST_RE = /[?&]tg_app=1(?:&|$)/;
const APP_NOTICE_KEY = 'keleshek:telegram-to-app';
const APP_CALLBACK_DEEP_LINK = 'keleshek://auth/callback';

/** URL-safe base64 → obyekt. `atob` latin1 beradi, shuning uchun UTF-8 deb yechamiz. */
function decodeBase64Json(raw: string): unknown {
  let b64 = raw.replace(/-/g, '+').replace(/_/g, '/');
  const pad = b64.length % 4;
  if (pad === 1) return null;
  if (pad > 0) b64 += '='.repeat(4 - pad);
  const bytes = Uint8Array.from(window.atob(b64), ch => ch.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes));
}

/** Hash'dagi payload'ni o'qiydi va URL'dan tozalaydi (qayta bosilmasligi uchun). */
export function takeTelegramHashPayload(): TelegramAuthPayload | null {
  if (typeof window === 'undefined') return null;
  const match = window.location.hash.match(HASH_RE);
  if (!match) return null;
  const rest = window.location.hash.replace(HASH_RE, match[1] === '#' ? '' : match[1]);
  window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}${rest}`);
  try {
    return normalizeTelegramPayload(decodeBase64Json(match[2]));
  } catch {
    return null;
  }
}

let handoffStarted = false;

/**
 * Mobil ilova brauzerni to'liq ekran ochadi (popup bloklanadi), shuning uchun
 * Telegram tasdig'i shu oynaga `#tgAuthResult` bilan qaytadi. Payload ilovaga
 * `keleshek://` havolasi orqali uzatiladi — ilova uni o'qib serverda tekshiradi.
 *
 * Brauzerda `keleshek://` ochilmasa (ilova o'rnatilmagan) sahifa shu yerda
 * qoladi: foydalanuvchi veb-kirishda davom eta oladi, payload yo'qolmaydi.
 */
function relayPayloadToApp(payload: TelegramAuthPayload): boolean {
  if (!APP_REQUEST_RE.test(window.location.search)) return false;
  try {
    window.sessionStorage.setItem(APP_NOTICE_KEY, '1');
  } catch {
    /* xotira band — xabar ko'rsatilmaydi, relay baribir ishlaydi */
  }
  window.location.replace(
    `${APP_CALLBACK_DEEP_LINK}?tg_payload=${encodeURIComponent(JSON.stringify(payload))}`,
  );
  return true;
}

/** Qaytish oynasi ilovaga uzatilganini bir marta xabar qilish uchun. */
export function consumeAppRelayNotice(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const hit = window.sessionStorage.getItem(APP_NOTICE_KEY) === '1';
    if (hit) window.sessionStorage.removeItem(APP_NOTICE_KEY);
    return hit;
  } catch {
    return false;
  }
}

/**
 * Qaytish oynasida bir marta chaqiriladi. Hash'ni o'qish React umridan MUSTAQIL:
 * StrictMode effektni ikki marta ishga tushiradi — birinchi yurishda yo'qolgan
 * payload ikkinchisida bo'lmaydi, shuning uchun ishni modul darajasida bajarib,
 * natijani `onTelegramHandoff` orqali qaytaramiz.
 *
 * Yo'llar: asl ko'zma bor va javob bersa — kirishni o'sha ochadi; javob bo'lmasa
 * (sahifa yopilgan/yangilangan yoki mobil brauzer `opener` bog'lamini uzgan) —
 * o'zimizda ochamiz.
 */
export function startTelegramHandoff(): void {
  if (handoffStarted || typeof window === 'undefined') return;
  handoffStarted = true;
  const payload = takeTelegramHashPayload();
  if (!payload) return;
  if (relayPayloadToApp(payload)) return;

  const finishHere = () => window.postMessage({ type: RELAY_TYPE, payload }, window.location.origin);
  const opener = window.opener as Window | null;
  if (!opener) return finishHere();

  let acked = false;
  const onAck = (event: MessageEvent) => {
    if (event.origin !== window.location.origin) return;
    if ((event.data as { type?: string } | null)?.type === RELAY_ACK) acked = true;
  };
  window.addEventListener('message', onAck);
  try {
    opener.postMessage({ type: RELAY_TYPE, payload }, window.location.origin);
  } catch {
    window.removeEventListener('message', onAck);
    return finishHere();
  }
  window.setTimeout(() => {
    window.removeEventListener('message', onAck);
    if (acked) {
      window.postMessage({ type: RELAY_DONE }, window.location.origin);
    } else {
      finishHere();
    }
  }, RELAY_WAIT_MS);
}

export interface TelegramHandoffHandlers {
  /** Payload shu oynada kirishni tugatishi kerak. */
  onPayload: (payload: TelegramAuthPayload) => void;
  /** Payload asl ko'zmaga uzatildi — bu oyna keraksiz. */
  onRelayed: () => void;
}

/** Qaytish oynasidan (yoki o'zimizdan) kelgan xabarlarni eshitadi. */
export function onTelegramHandoff(handlers: TelegramHandoffHandlers): () => void {
  const handler = (event: MessageEvent) => {
    if (event.origin !== window.location.origin) return;
    const data = event.data as { type?: string; payload?: unknown } | null;
    if (!data || typeof data.type !== 'string') return;
    if (data.type === RELAY_DONE) return handlers.onRelayed();
    if (data.type !== RELAY_TYPE) return;
    const payload = normalizeTelegramPayload(data.payload);
    if (!payload) return;
    try {
      (event.source as Window | null)?.postMessage({ type: RELAY_ACK }, window.location.origin);
    } catch {
      /* oyna yopilgan — natijaga ta'siri yo'q */
    }
    handlers.onPayload(payload);
  };
  window.addEventListener('message', handler);
  return () => window.removeEventListener('message', handler);
}
