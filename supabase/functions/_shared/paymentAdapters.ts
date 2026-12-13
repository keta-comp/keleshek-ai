/**
 * KELESHEK AI — to'lov provayderlari adapterlari (Payme / Click / Uzum Bank).
 *
 * ⚠️ HALOLAT (yalg'on tasvir qilmaymiz): shartnomalar ochiq hujjatlarga
 * asoslangan, lekin **birorta haqiqiy provayder hisobi bilan sinab ko'rilmagan**
 * — kalitlar hali mavjud emas. Shuning uchun:
 *   * kalit bo'lmasa funksiya `no_provider` qaytaradi va UI "pul yechilmadi"
 *     deb yozadi (soxta "muvaffaqiyat" yo'q);
 *   * har adapter `missingEnv()` orqali qaysi o'zgaruvchilar kerakligini aytadi;
 *   * kiruvchi xabar imzosi tekshirilmasa — to'lov HECH QACHON `captured`
 *     bo'lmaydi (frontent redirect'i holat o'zgartirmaydi).
 *
 * Pul hisobi serverda va butun sonlarda: `payments.amount` — SO'M. Payme va
 * Click tiyin bilan ishlaydi; adapter 100 ga bo'lib so'mga keltiradi
 * (axmat qilish `*_AMOUNT_UNIT` bilan ochiq sozlanadi). Float ishlatilmaydi.
 */

export type ProviderName = 'payme' | 'click' | 'uzum';

/** Provayder xabaridan olingan, bizning tilda normalize qilingan natija. */
export interface NormalizedCallback {
  /** Imzo/autentifikatsiya tekshiruvi oʻtdimi. false → holat oʻzgarmaydi. */
  verified: boolean;
  /** Bizning `payments.id` (UUID). Aniq bo'lmasa null. */
  paymentId: string | null;
  status: 'pending' | 'captured' | 'failed' | 'refunded';
  /** Provayder tranzaksiya identifikatori (hisob-faktura uchun). */
  providerPaymentId: string | null;
  /** SO'Mda; provayder yubormasa null. */
  amount: number | null;
  /** Provayder kutilayotgan javobni yasaydi (Payme JSON-RPC uchun muhim). */
  respond: (extra?: Record<string, unknown>) => unknown;
  event: string;
  error?: string;
}

export interface CheckoutIntent {
  paymentId: string;
  amount: number;
  currency: 'UZS';
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface ProviderEnv {
  [key: string]: string | undefined;
}

export interface ProviderCheckout {
  url: string;
  method: 'GET' | 'POST';
  body?: unknown;
  query?: Record<string, string | number>;
}

export interface Adapter {
  name: ProviderName;
  requiredEnv: string[];
  optionalEnv: string[];
  isConfigured(env: ProviderEnv): boolean;
  missingEnv(env: ProviderEnv): string[];
  /** Brauzerni provayderga yo'naltirish ma'lumotlari. Kalit yo'q/sanoat xatosi → null. */
  createCheckout?(intent: CheckoutIntent, env: ProviderEnv): Promise<ProviderCheckout | null>;
  parseCallback(req: Request, env: ProviderEnv): Promise<NormalizedCallback>;
}

// --------------------------------------------------------------------- kript
const enc = new TextEncoder();

function toHex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
}

export async function hmacSha256Hex(secret: string, data: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'],
  );
  return toHex(await crypto.subtle.sign('HMAC', key, enc.encode(data)));
}

/** Doimiy vaqtda taqqoslash — imzo tekshiruvida vaqt hujumlarini susaytiradi. */
export function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

const S = [
  7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
  5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
  4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
  6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21,
];
const K = Array.from({ length: 64 }, (_, i) => Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296));

/**
 * MD5 (RFC 1321) — faqat Click imzosini tekshirish uchun. Web Crypto MD5'ni
 * bermaydi; provayder shartnomasi uni talab qiladi. Parol/token uchun
 * ishlatilmaydi, shuning uchun "eski hash" xavfi bu chegarada qabul qilingan.
 */
export function md5(input: string): string {
  const bytes = enc.encode(input);
  const bitLen = bytes.length * 8;
  const total = (((bytes.length + 8) >> 6) + 1) * 64;
  const buf = new Uint8Array(total);
  buf.set(bytes);
  buf[bytes.length] = 0x80;
  const view = new DataView(buf.buffer);
  view.setUint32(total - 8, bitLen >>> 0, true);
  view.setUint32(total - 4, Math.floor(bitLen / 4294967296), true);

  let a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476;
  for (let off = 0; off < total; off += 64) {
    const m: number[] = [];
    for (let j = 0; j < 16; j++) m[j] = view.getUint32(off + j * 4, true);
    let A = a0, B = b0, C = c0, D = d0;
    for (let j = 0; j < 64; j++) {
      let F: number, g: number;
      if (j < 16) { F = (B & C) | (~B & D); g = j; }
      else if (j < 32) { F = (D & B) | (~D & C); g = (5 * j + 1) % 16; }
      else if (j < 48) { F = B ^ C ^ D; g = (3 * j + 5) % 16; }
      else { F = C ^ (B | ~D); g = (7 * j) % 16; }
      F = (F + A + K[j] + m[g]) | 0;
      A = D; D = C; C = B;
      B = (B + ((F << S[j]) | (F >>> (32 - S[j])))) | 0;
    }
    a0 = (a0 + A) | 0; b0 = (b0 + B) | 0; c0 = (c0 + C) | 0; d0 = (d0 + D) | 0;
  }
  return [a0, b0, c0, d0].map(v => {
    let out = '';
    for (let i = 0; i < 4; i++) out += ((v >> (i * 8)) & 0xff).toString(16).padStart(2, '0');
    return out;
  }).join('');
}

function basicAuth(user: string, pass: string): string {
  const pair = `${user}:${pass}`;
  let bin = '';
  for (const ch of pair) bin += String.fromCharCode(ch.codePointAt(0)! & 0xff);
  return 'Basic ' + btoa(bin);
}

function envList(env: ProviderEnv, keys: string[]): string[] {
  return keys.filter(k => !env[k] || /replace|your[-_]|changeme|placeholder|example\.com/i.test(env[k]!));
}

function readEnv(env: ProviderEnv, key: string, fallback = ''): string {
  return (env[key] ?? '').trim() || fallback;
}

function isSomUnit(value: string): boolean {
  const v = value.toLowerCase().replace(/[ʻ’'`]/g, '');
  return v === 'som' || v === 'sum' || v === 'uzs';
}

/** Turli versiyalarda `account` satr, son yoki obyekt bo'lishi mumkin. */
function accountToId(account: unknown): string | null {
  if (typeof account === 'string' || typeof account === 'number') return String(account);
  if (account && typeof account === 'object') {
    const rec = account as Record<string, unknown>;
    const id = rec.id ?? rec.payment_id ?? rec.order;
    if (typeof id === 'string' || typeof id === 'number') return String(id);
  }
  return null;
}

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isUuid(value: string | null): value is string {
  return !!value && UUID_RE.test(value);
}

function normalizeAmount(raw: unknown, env: ProviderEnv, key: string): number | null {
  const n = typeof raw === 'string' ? Number(raw) : raw;
  if (typeof n !== 'number' || !Number.isFinite(n)) return null;
  return isSomUnit(readEnv(env, key, 'tiyin')) ? Math.round(n) : Math.round(n / 100);
}

// ---------------------------------------------------------------------- PAYME
/**
 * Payme Merchant API — JSON-RPC 2.0, HTTP Basic (parol = PAYME_SECRET_KEY).
 * Holat: CreateTransaction → `pending`, PerformTransaction/Confirm → `captured`,
 * CancelTransaction → `refunded` (agar summa qaytarilgan bo'lsa).
 */
export const paymeAdapter: Adapter = {
  name: 'payme',
  requiredEnv: ['PAYME_MERCHANT_ID', 'PAYME_SECRET_KEY'],
  optionalEnv: ['PAYME_API_URL', 'PAYME_RETURN_URL', 'PAYME_AMOUNT_UNIT'],
  isConfigured(env) { return envList(env, this.requiredEnv).length === 0; },
  missingEnv(env) { return envList(env, this.requiredEnv); },
  async createCheckout(intent, env) {
    if (!this.isConfigured(env)) return null;
    const api = readEnv(env, 'PAYME_API_URL', 'https://merchant.payme.uz/api/merchants/checkouts');
    const back = readEnv(env, 'PAYME_RETURN_URL', 'https://keleshek-ai.uz/narxlar?payment=pending');
    const res = await fetch(api, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        accept: 'application/json',
        authorization: basicAuth(readEnv(env, 'PAYME_MERCHANT_ID'), readEnv(env, 'PAYME_SECRET_KEY')),
      },
      body: JSON.stringify({
        amount: intent.amount * 100,
        fee: 0,
        order_id: intent.paymentId,
        description: String(intent.metadata.plan_code ?? 'KELESHEK AI'),
        return_url: back,
        pay: { length: 30, commission: 0 },
      }),
    }).catch(() => null);
    if (!res || !res.ok) return null;
    const json = (await res.json().catch(() => null)) as { redirect?: { redirect_url?: string }; id?: string } | null;
    const url = json?.redirect?.redirect_url;
    if (!url) return null;
    return { url, method: 'GET' };
  },
  async parseCallback(req, env) {
    const secret = readEnv(env, 'PAYME_SECRET_KEY');
    const header = req.headers.get('authorization') ?? '';
    let authed = false;
    if (secret && header.toLowerCase().startsWith('basic ')) {
      let pair = '';
      try { pair = atob(header.slice(6).trim()); } catch { pair = ''; }
      authed = timingSafeEqual(pair.slice(pair.indexOf(':') + 1), secret);
    }
    let body: Record<string, unknown> = {};
    try { body = (await req.json()) as Record<string, unknown>; } catch { /* notoʻgʻri JSON */ }
    const method = String(body.method ?? '');
    const params = (body.params ?? {}) as Record<string, unknown>;
    const rpcId = (body.id ?? null) as string | number | null;
    // `extra.error` boʻlsa — JSON-RPC xato konvertatsiyasi qilinadi (Payme
    // obyektni kutadi), aks holda `result` ichiga birlashtiriladi.
    const ok = (result: unknown): NormalizedCallback['respond'] =>
      (extra: Record<string, unknown> = {}) => {
        if (extra && extra.error !== undefined) {
          const code = typeof extra.error === 'number' ? extra.error : -31000;
          return { jsonrpc: '2.0', id: rpcId, error: { code, message: String(extra.error_reason ?? 'xato') } };
        }
        return { jsonrpc: '2.0', id: rpcId, result: { ...(result as Record<string, unknown>), ...extra } };
      };
    const err = (code: number, message: string, extra: Record<string, unknown> = {}): NormalizedCallback => ({
      verified: false, paymentId: null, status: 'pending', providerPaymentId: null, amount: null,
      respond: () => ({ jsonrpc: '2.0', id: rpcId, error: { code, message, data: extra } }),
      event: method, error: message,
    });

    if (!authed) return err(-32504, 'authorizatsiya yopilmadi');
    const account = accountToId(params.account);
    const txId = params.transaction == null ? null : String(params.transaction);
    const amount = normalizeAmount(params.amount, env, 'PAYME_AMOUNT_UNIT');

    if (method === 'DoNothing' || method === 'GetStatement') {
      return { verified: true, paymentId: null, status: 'pending', providerPaymentId: null, amount: null, respond: ok(method === 'DoNothing' ? {} : []), event: method };
    }
    if (!isUuid(account)) return err(-31050, 'toʻlov topilmadi', { account });

    const time = Date.now();
    switch (method) {
      case 'CheckPerformTransaction':
        return { verified: true, paymentId: account, status: 'pending', providerPaymentId: txId, amount, respond: ok({}), event: method };
      case 'CreateTransaction':
        return { verified: true, paymentId: account, status: 'pending', providerPaymentId: txId, amount,
          respond: ok({ create_time: time, perform_time: 0, cancel_time: 0, transaction: txId ?? account }), event: method };
      case 'PerformTransaction':
      case 'ConfirmTransaction':
      case 'CaptureTransaction':
        return { verified: true, paymentId: account, status: 'captured', providerPaymentId: txId, amount,
          respond: ok({ create_time: time, perform_time: time, cancel_time: 0, transaction: txId ?? account, state: 2 }), event: method };
      case 'CancelTransaction':
        return { verified: true, paymentId: account, status: amount === null ? 'failed' : 'refunded', providerPaymentId: txId, amount,
          respond: ok({ create_time: time, perform_time: 0, cancel_time: time, transaction: txId ?? account, state: amount === null ? -1 : -2 }), event: method };
      case 'CheckTransaction':
        return { verified: true, paymentId: account, status: 'pending', providerPaymentId: txId, amount,
          respond: ok({ create_time: time, perform_time: 0, cancel_time: 0, transaction: txId ?? account, pay_type: 1, state: 1 }), event: method };
      default:
        return err(-32601, 'nomaʼlum usul', { method });
    }
  },
};

// ---------------------------------------------------------------------- CLICK
/**
 * Click uz — form-encoded POST, imzo MD5. `CLICK_PROJECT_ID` = merchant_id,
 * `CLICK_SERVICE_ID` + `CLICK_SECRET_KEY` hisobdan olinadi.
 * Imzo ketma-ketligi hujjatdagi `protect_params` tartibiga mos; provayder
 * hisobi bilan birinchi sinovda shu ro'yxat tasdiqlanishi shart ( quyidagi
 * `clickSignature` yagona joy — o'zgartirish shu yerda).
 */
export const clickAdapter: Adapter = {
  name: 'click',
  requiredEnv: ['CLICK_PROJECT_ID', 'CLICK_SERVICE_ID', 'CLICK_SECRET_KEY'],
  optionalEnv: ['CLICK_LANDING_URL', 'CLICK_RETURN_URL', 'CLICK_AMOUNT_UNIT'],
  isConfigured(env) { return envList(env, this.requiredEnv).length === 0; },
  missingEnv(env) { return envList(env, this.requiredEnv); },
  async createCheckout(intent, env) {
    if (!this.isConfigured(env)) return null;
    const projectId = readEnv(env, 'CLICK_PROJECT_ID');
    const serviceId = readEnv(env, 'CLICK_SERVICE_ID');
    const secret = readEnv(env, 'CLICK_SECRET_KEY');
    const landing = readEnv(env, 'CLICK_LANDING_URL', 'https://api.click.uz/v2/merchant/paymentform');
    const orderId = intent.paymentId;
    const returnParams: Record<string, string | number> = {
      lfp: landing,
      return: readEnv(env, 'CLICK_RETURN_URL', 'https://keleshek-ai.uz/narxlar?payment=pending'),
      select: 2,
    };
    const tp = {
      action: 'PAYORDER',
      order_id: orderId,
      amount: intent.amount,
      duration: 0,
      params_json: JSON.stringify({ payment_id: orderId, plan: String(intent.metadata.plan_code ?? '') }),
      return: JSON.stringify(returnParams),
      sign_time: Math.floor(Date.now() / 1000),
    };
    const signature = clickSignature([
      projectId, tp.action, tp.order_id, tp.amount, tp.duration, tp.params_json,
      JSON.stringify(returnParams), tp.sign_time, serviceId, secret,
    ]);
    return {
      url: landing, method: 'GET',
      query: {
        click_trans_type: 'PAYMENT_ORDER',
        click_trans_id: orderId,
        click_error_return: returnParams.return,
        click_amount: tp.amount,
        click_paydoc_return: 0,
        click_currency: '20000',
        service_id: serviceId,
        project_id: projectId,
        action: tp.action,
        order_id: tp.order_id,
        amount: tp.amount,
        duration: tp.duration,
        params_json: tp.params_json,
        sign_time: tp.sign_time,
        signature,
      },
    };
  },
  async parseCallback(req, env) {
    const projectId = readEnv(env, 'CLICK_PROJECT_ID');
    const serviceId = readEnv(env, 'CLICK_SERVICE_ID');
    const secret = readEnv(env, 'CLICK_SECRET_KEY');
    const respond: NormalizedCallback['respond'] = (extra: Record<string, unknown> = {}) => ({
      error: extra.error === undefined ? '0' : String(extra.error),
      error_reason: String(extra.error_reason ?? ''),
    });
    if (!projectId || !secret) {
      return { verified: false, paymentId: null, status: 'pending', providerPaymentId: null, amount: null, respond, event: 'click', error: 'sozlanmagan' };
    }
    const form = new URLSearchParams(await req.text().catch(() => ''));
    const get = (k: string) => form.get(k) ?? '';
    const action = get('action') || 'prepare';
    const paymentId = get('order_id') || get('click_trans_id') || get('order_id_merchant');
    const paydoc = get('click_paydoc_id') || get('trans_id');
    const amount = normalizeAmount(get('amount'), env, 'CLICK_AMOUNT_UNIT');
    const expected = action === 'complete'
      ? clickSignature([projectId, get('click_prepare_id'), paydoc, get('order_id'), get('amount'), serviceId, secret])
      : clickSignature([projectId, get('click_prepare_id'), paydoc, get('order_id'), get('amount'), get('user_phone'), serviceId, secret]);
    const provided = get('signature').toLowerCase();
    if (!provided || !timingSafeEqual(expected, provided)) {
      return { verified: false, paymentId: null, status: 'pending', providerPaymentId: paydoc || null, amount,
        respond: () => ({ error: '-9', error_reason: 'imzo mos kelmadi' }), event: `click_${action}`, error: 'signature' };
    }
    if (!isUuid(paymentId)) {
      return { verified: true, paymentId: null, status: 'pending', providerPaymentId: paydoc || null, amount,
        respond: () => ({ error: '-5', error_reason: 'tranzaksiya topilmadi' }), event: `click_${action}` };
    }
    return {
      verified: true, paymentId, status: action === 'complete' ? 'captured' : 'pending',
      providerPaymentId: paydoc || null, amount, respond, event: `click_${action}`,
    };
  },
};

function clickSignature(parts: (string | number | undefined)[]): string {
  return md5(parts.map(p => String(p ?? '')).join(''));
}

// ----------------------------------------------------------------------- UZUM
/**
 * Uzum Bank Checkout — init OAuth token orqali; callback imzosi
 * `X-Signature: sha256=<HMAC-SHA256(xom jism, UZUM_CALLBACK_SECRET)>`.
 * Jism qayta JSON qilinmaydi: tartib o'zgarsa imzo buziladi.
 */
export const uzumAdapter: Adapter = {
  name: 'uzum',
  requiredEnv: ['UZUM_CLIENT_ID', 'UZUM_CLIENT_SECRET', 'UZUM_CALLBACK_SECRET'],
  optionalEnv: ['UZUM_API_URL', 'UZUM_SUCCESS_URL', 'UZUM_FAIL_URL'],
  isConfigured(env) { return envList(env, this.requiredEnv).length === 0; },
  missingEnv(env) { return envList(env, this.requiredEnv); },
  async createCheckout(intent, env) {
    if (!this.isConfigured(env)) return null;
    const api = readEnv(env, 'UZUM_API_URL', 'https://checkout.uzum.uz/api/v1');
    const tokenRes = await fetch(`${api}/oauth/token`, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'client_credentials',
        client_id: readEnv(env, 'UZUM_CLIENT_ID'),
        client_secret: readEnv(env, 'UZUM_CLIENT_SECRET'),
      }).toString(),
    }).catch(() => null);
    if (!tokenRes || !tokenRes.ok) return null;
    const token = String(((await tokenRes.json().catch(() => null)) as { access_token?: string } | null)?.access_token ?? '');
    if (!token) return null;
    const res = await fetch(`${api}/checkout`, {
      method: 'POST',
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        amount: intent.amount,
        currency: 'UZS',
        payment_no: intent.paymentId,
        description: String(intent.metadata.plan_code ?? 'KELESHEK AI'),
        success_url: readEnv(env, 'UZUM_SUCCESS_URL', 'https://keleshek-ai.uz/narxlar?payment=pending'),
        fail_url: readEnv(env, 'UZUM_FAIL_URL', 'https://keleshek-ai.uz/narxlar?payment=failed'),
        checkout_setting: { integration_type: 'POPUP' },
      }),
    }).catch(() => null);
    if (!res || !res.ok) return null;
    const url = ((await res.json().catch(() => null)) as { data?: { redirect_url?: string } } | null)?.data?.redirect_url;
    return url ? { url, method: 'GET' } : null;
  },
  async parseCallback(req, env) {
    const secret = readEnv(env, 'UZUM_CALLBACK_SECRET');
    const raw = await req.text().catch(() => '');
    const respond: NormalizedCallback['respond'] = (extra: Record<string, unknown> = {}) => (
      extra.error !== undefined
        ? { ok: false, error: String(extra.error_reason ?? extra.error) }
        : { ok: true, ...extra }
    );
    const provided = (req.headers.get('x-signature') ?? '').replace(/^sha256=/i, '').toLowerCase();
    if (!secret) {
      return { verified: false, paymentId: null, status: 'pending', providerPaymentId: null, amount: null, respond, event: 'uzum', error: 'sozlanmagan' };
    }
    if (!provided) {
      return { verified: false, paymentId: null, status: 'pending', providerPaymentId: null, amount: null, respond, event: 'uzum', error: 'imzo yoʻq' };
    }
    if (!timingSafeEqual(await hmacSha256Hex(secret, raw), provided)) {
      return { verified: false, paymentId: null, status: 'pending', providerPaymentId: null, amount: null,
        respond: () => ({ ok: false, error: 'invalid signature' }), event: 'uzum', error: 'signature' };
    }
    let body: Record<string, unknown> = {};
    try { body = JSON.parse(raw) as Record<string, unknown>; } catch {
      return { verified: true, paymentId: null, status: 'pending', providerPaymentId: null, amount: null, respond, event: 'uzum', error: 'notoʻgʻri jism' };
    }
    const ref = accountToId(body.payment_no ?? body.checkout_id ?? body.id);
    const state = String(body.state ?? body.status ?? '').toLowerCase();
    return {
      verified: true,
      paymentId: isUuid(ref) ? ref : null,
      status: state === 'paid' || state === 'approved' || state === 'captured' ? 'captured'
        : state === 'refunded' || state === 'returned' ? 'refunded'
        : state === 'failed' || state === 'declined' || state === 'expired' || state === 'cancelled' || state === 'canceled' ? 'failed'
        : 'pending',
      providerPaymentId: ref, amount: typeof body.amount === 'number' ? Math.round(body.amount) : null,
      respond, event: `uzum_${state || 'notify'}`,
    };
  },
};

export const adapters: Record<ProviderName, Adapter> = { payme: paymeAdapter, click: clickAdapter, uzum: uzumAdapter };
export const PROVIDER_NAMES: ProviderName[] = ['payme', 'click', 'uzum'];

export function pickAdapter(name: unknown): Adapter | null {
  return name === 'payme' || name === 'click' || name === 'uzum' ? adapters[name] : null;
}

/** Barcha provayderlar uchun env hujjati (xato holatida UI ko'rsatadi). */
export const paymentEnvDocs = PROVIDER_NAMES.map(n => ({
  provider: n,
  required: adapters[n].requiredEnv,
  optional: adapters[n].optionalEnv,
}));
