/**
 * payment-webhook — provayder tasdig'ini qabul qiluvchi yagona eshik.
 *
 * Xavfsizlik modeli (frontent redirect'i HECH qanday rol o'ynamaydi):
 *   1. So'rov kelganda provayder nomi/kanali aniqlanadi (`?provider=` yoki
 *      jism shakli), so'ng adapter IMZONI tekshiradi:
 *        * Payme — HTTP Basic, parol = PAYME_SECRET_KEY (doimiy vaqtda);
 *        * Click — MD5 imzo (CLICK_SECRET_KEY);
 *        * Uzum  — HMAC-SHA256(xom jism, UZUM_CALLBACK_SECRET).
 *   2. Imzo o'tmasa: holat o'zgarmaydi, javob provayder tilida xato, log yo'q.
 *   3. Imzo o'tsa — baza funksiyasi `billing_record_payment_event` chaqiriladi.
 *      Summa tekshiruvi, idempotentlik, `captured` → obuna/buyurtma ulanishi,
 *      kalkbsek ta'yini — hammasi SQL ichida (testlangan).
 *   4. Funksiya `verify_jwt=off` bilan deploy qilinadi (provayderda Supabase
 *      token'i yo'q). Himoya — imzo + bazadagi rol tekshiruvi.
 *
 * So'rov yo'li: POST /functions/v1/payment-webhook?provider=payme
 * GET  → sozlanish holati (kalit qiymatlari chiqarilmaydi).
 */
import { createClient } from 'npm:@supabase/supabase-js@2';
import {
  adapters, paymentEnvDocs, pickAdapter, PROVIDER_NAMES,
  type NormalizedCallback, type ProviderEnv, type ProviderName,
} from '../_shared/paymentAdapters.ts';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? '';
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
const ENV = Deno.env;

// SITE_ORIGIN sozlanmasa `*` qaytmasligi kerak: aks holda istalgan sayt bu
// eshik javobini o'qiy oladi. Lokal stackda `*` ataylab beriladi
// (local-stack/server.mjs), production'da esa o'z manzilimiz — xavfsiz sukut.
const SITE_ORIGIN = Deno.env.get('SITE_ORIGIN') || 'https://keleshek-ai.uz';

const CORS: Record<string, string> = {
  'access-control-allow-origin': SITE_ORIGIN,
  'access-control-allow-headers': 'authorization,apikey,content-type,x-signature',
  'access-control-allow-methods': 'POST,GET,OPTIONS',
};

function reply(body: unknown, status: number): Response {
  return new Response(typeof body === 'string' ? body : JSON.stringify(body), {
    status, headers: { ...CORS, 'content-type': 'application/json' },
  });
}

function readEnv(): ProviderEnv {
  const keys: string[] = [];
  for (const name of PROVIDER_NAMES) keys.push(...adapters[name].requiredEnv, ...adapters[name].optionalEnv);
  keys.push('PAYMENTS_LIVE');
  const env: ProviderEnv = {};
  for (const key of keys) env[key] = ENV.get(key);
  return env;
}

/** Jismni oʻqib boʻlmagan paytda `cb` yoʻq, lekin javob baribir provayder
 *  tilida boʻlishi kerak: Payme — JSON-RPC xatosi, Click — `error` maydoni,
 *  Uzum — `{ ok:false }`. */
function parseFailure(name: ProviderName, message: string): unknown {
  if (name === 'payme') return { jsonrpc: '2.0', id: null, error: { code: -32700, message, data: {} } };
  if (name === 'click') return { error: '-1', error_reason: message };
  return { ok: false, error: message };
}

/** Provayder kanalini aniqlash: so'rov parametrlari > imzo/jism shakli. */
function detectProvider(url: URL, req: Request, raw: string): ProviderName | null {
  const explicit = (url.searchParams.get('provider')
    ?? url.searchParams.get('service_type')
    ?? req.headers.get('x-keleshek-provider') ?? '').trim().toLowerCase();
  if (pickAdapter(explicit)) return explicit as ProviderName;
  if (req.headers.get('x-signature')) return 'uzum';
  const auth = (req.headers.get('authorization') ?? '').toLowerCase();
  const ctype = (req.headers.get('content-type') ?? '').toLowerCase();
  if (auth.startsWith('basic ') && ctype.includes('json')) return 'payme';
  if (ctype.includes('form')) return 'click';
  if (raw.includes('"method"') && raw.includes('Transaction')) return 'payme';
  if (raw.includes('click_paydoc_id') || raw.includes('order_id=')) return 'click';
  if (raw.includes('payment_no') || raw.includes('"state"')) return 'uzum';
  return null;
}

/** Xato kodini provayder tushunadigan holatga keltirish. */
function providerStatus(name: ProviderName, verified: boolean): number {
  if (verified) return 200;
  // Click javobni `error` maydonidan o'qiydi (HTTP 200); Payme/Uzum qayta
  // urinish uchun 401'ni ko'radi.
  return name === 'click' ? 200 : 401;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  const env = readEnv();

  if (req.method === 'GET') {
    return reply({
      ok: true,
      live: (env.PAYMENTS_LIVE ?? '').toLowerCase() === 'true',
      providers: PROVIDER_NAMES.map(n => ({
        name: n,
        configured: adapters[n].isConfigured(env),
        missing_env: adapters[n].missingEnv(env),
      })),
      docs: paymentEnvDocs,
      note: 'Webhook kalit qiymatlarini qaytarmaydi.',
    }, 200);
  }
  if (req.method !== 'POST') return reply({ ok: false, kind: 'bad_method' }, 405);
  if (!SUPABASE_URL || !SERVICE_KEY) {
    return reply({ ok: false, kind: 'no_backend', message: 'SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY yoʻq.' }, 500);
  }

  const url = new URL(req.url);
  const raw = await req.text().catch(() => '');
  // Imzo xom jism hisoblanadi — shu sabab body ni qayta JSON qilmaymiz.
  const fwd = new Headers(req.headers);
  fwd.delete('content-length');
  fwd.delete('host');
  const bodyReq = new Request(req.url, { method: 'POST', headers: fwd, body: raw });
  const name = detectProvider(url, req, raw);
  const adapter = name ? pickAdapter(name) : null;

  if (!adapter) {
    return reply({ ok: false, kind: 'unknown_provider', hint: '?provider=payme|click|uzum qoʻshing.' }, 400);
  }
  if (!adapter.isConfigured(env)) {
    return reply({
      ok: false, kind: 'no_provider', provider: adapter.name,
      missing_env: adapter.missingEnv(env),
      message: 'Provayder kalitlari serverda sozlanmagan — holat oʻzgarmadi.',
    }, 503);
  }

  let cb: NormalizedCallback;
  try {
    cb = await adapter.parseCallback(bodyReq, env);
  } catch (e) {
    return reply(parseFailure(adapter.name, String((e as Error)?.message ?? e).slice(0, 200)), 400);
  }

  if (!cb.verified) {
    console.warn(`[payment-webhook] ${adapter.name}: tekshiruv oʻtmadi (${cb.error ?? 'nomaʼlum'})`);
    return reply(cb.respond(), providerStatus(adapter.name, false));
  }
  if (!cb.paymentId) {
    // GetStatement / DoNothing / nomaʼlum tranzaksiya — holat oʻzgarmaydi.
    return reply(cb.respond(), 200);
  }

  const admin = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } });
  const { data, error } = await admin.rpc('billing_record_payment_event', {
    p_payment_id: cb.paymentId,
    p_status: cb.status,
    p_provider_payment_id: cb.providerPaymentId,
    p_amount_uzs: cb.amount,
    p_provider: adapter.name,
    p_event: cb.event.slice(0, 40),
    p_is_live: (env.PAYMENTS_LIVE ?? '').toLowerCase() === 'true',
  });

  if (error) {
    const msg = String(error.message ?? '').slice(0, 200);
    // Tranzaksiya/buyurtma bazada yoʻq — bu qayta urinish bilan tuzalmaydi,
    // shuning uchun provayder tilida "topilmadi" deb javob beramiz.
    if (/topilmadi|mavjud emas/.test(msg)) {
      return reply(cb.respond({ error: -31050, error_reason: msg }), 200);
    }
    // Boshqa xato (ulaniş, trigger, vaqtinchalik) — 500: provayder qayta urinadi.
    console.error(`[payment-webhook] ${adapter.name} → baza xatosi: ${msg}`);
    return reply(cb.respond({ error: -31000, error_reason: msg }), 500);
  }

  const res = (data ?? {}) as Record<string, unknown>;
  if (res.ok === false) {
    return reply(cb.respond({ error: -31050, error_reason: String(res.kind ?? 'rad etildi') }), 200);
  }
  console.log(`[payment-webhook] ${adapter.name} ${cb.event} → ${res.kind ?? cb.status} (${String(cb.paymentId).slice(0, 8)})`);
  return reply(cb.respond(), 200);
});
