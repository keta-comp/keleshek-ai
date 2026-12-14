/**
 * payment-init — to'lov niyatini SERVER tomonida boshlaydi.
 *
 * Nima qiladi:
 *   1. Foydalanuvchi JWT'sini o'zgartirmaydi: baza so'rovlari shu token bilan
 *      ketadi, ya'ni `auth.uid()` va RLS o'z kuchini saqlaydi.
 *   2. `premium_checkout_start` / `school_checkout_start` /
 *      `marketplace_order_start` orqali `pending` to'lov qatorini yaratadi
 *      (summa, tarif, ulush — hammasi bazada hisoblanadi).
 *   3. Provayder kalitlari sozlangan bo'lsa — yo'naltirish manzilini oladi.
 *
 * Nima QILMAYDI:
 *   * pul yechish;
 *   * `payments.status`ni o'zgartirish (bu faqat payment-webhook vazifasi);
 *   * kalit bo'lmasa soxta "muvaffaqiyat" qaytarish — `no_provider` va
 *     qaysi o'zgaruvchilar kerakligi ochiq yoziladi.
 *
 * Deploy: SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY,
 * SITE_ORIGIN + provayder kalitlari (paymentAdapters.ts dagi requiredEnv).
 * `GET /functions/v1/payment-init` — sozlanmagan provayderlar ro'yxati
 * (kalit qiymatlari QAYTARILMAYDI, faqat nomlari).
 */
import { createClient } from 'npm:@supabase/supabase-js@2';
import {
  adapters, paymentEnvDocs, pickAdapter,
  type CheckoutIntent, type ProviderCheckout, type ProviderEnv,
} from '../_shared/paymentAdapters.ts';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? '';
const ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';

// Eslatma: lokal stack `globalThis.Deno` ni faqat modul import qilingan payt
// ushlab turadi, shuning uchun obyektni shu yerda ushlab qolamiz (handler
// ichida `Deno.env` endi mavjud bo'lmas edi).
const ENV = Deno.env;

// SITE_ORIGIN sozlanmasa `*` qaytmasligi kerak: aks holda istalgan sayt bu
// funksiyaning javobini o'qiy oladi. Lokal stackda `*` ataylab beriladi
// (local-stack/server.mjs), production'da esa o'z manzilimiz — xavfsiz sukut.
const CORS: Record<string, string> = {
  'access-control-allow-origin': Deno.env.get('SITE_ORIGIN') || 'https://keleshek-ai.uz',
  'access-control-allow-headers': 'authorization,apikey,content-type,x-client-info',
  'access-control-allow-methods': 'GET,POST,OPTIONS',
};

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...CORS, 'content-type': 'application/json' } });
}

/** So'rov paytida o'qiladi: lokal stackda process.env keyinroq to'ldirilishi mumkin. */
function readEnv(): ProviderEnv {
  const keys = [
    ...adapters.payme.requiredEnv, ...adapters.payme.optionalEnv,
    ...adapters.click.requiredEnv, ...adapters.click.optionalEnv,
    ...adapters.uzum.requiredEnv, ...adapters.uzum.optionalEnv,
    'PAYMENT_PROVIDER', 'PAYMENTS_LIVE',
  ];
  const env: ProviderEnv = {};
  for (const key of keys) env[key] = ENV.get(key);
  return env;
}

const FLOWS = {
  premium: { rpc: 'premium_checkout_start', args: (b: Record<string, unknown>) => ({ p_plan_code: b.plan_code ?? 'student_premium', p_provider: b.provider ?? 'payme' }) },
  school: { rpc: 'school_checkout_start', args: (b: Record<string, unknown>) => ({ p_school_id: b.school_id, p_plan_code: b.plan_code, p_provider: b.provider ?? 'payme' }) },
  marketplace: { rpc: 'marketplace_order_start', args: (b: Record<string, unknown>) => ({ p_product_id: b.product_id, p_provider: b.provider ?? 'payme', p_idempotency_key: b.idempotency_key ?? null }) },
  course: { rpc: 'start_course_purchase', args: (b: Record<string, unknown>) => ({ p_course_id: b.course_id }) },
} as const;

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });

  const env = readEnv();
  const providerNames = Object.keys(adapters) as Array<keyof typeof adapters>;

  // Holat so'rovi — frontend "to'lov yoqilganmi" ni shu yerdan biladi.
  if (req.method === 'GET') {
    return json({
      ok: true,
      live: (env.PAYMENTS_LIVE ?? '').toLowerCase() === 'true',
      default_provider: (env.PAYMENT_PROVIDER ?? '').toLowerCase() || null,
      providers: providerNames.map(name => ({
        name,
        configured: adapters[name].isConfigured(env),
        missing_env: adapters[name].missingEnv(env),
      })),
      docs: paymentEnvDocs,
      note: 'Kalit qiymatlari qaytarilmaydi — faqat sozlangan/sozlanmagan holati.',
    });
  }
  if (req.method !== 'POST') return json({ ok: false, kind: 'bad_method' }, 405);

  const token = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  if (!token) return json({ ok: false, kind: 'auth_required', message: 'Kirish talab qilinadi.' }, 401);
  if (!SUPABASE_URL || !ANON_KEY || !SERVICE_KEY) {
    return json({ ok: false, kind: 'no_backend', message: 'SUPABASE_URL / SUPABASE_ANON_KEY / SUPABASE_SERVICE_ROLE_KEY sozlanmagan.' }, 500);
  }

  let body: Record<string, unknown>;
  try { body = (await req.json()) as Record<string, unknown>; } catch { return json({ ok: false, kind: 'bad_json' }, 400); }
  const flow = String(body.flow ?? 'premium');
  const spec = (FLOWS as Record<string, { rpc: string; args: (b: Record<string, unknown>) => Record<string, unknown> }>)[flow];
  if (!spec) return json({ ok: false, kind: 'bad_flow', flow, allowed: Object.keys(FLOWS) }, 400);
  if (flow === 'school' && !body.school_id) return json({ ok: false, kind: 'bad_input', message: 'school_id kerak.' }, 400);
  if (flow === 'marketplace' && !body.product_id) return json({ ok: false, kind: 'bad_input', message: 'product_id kerak.' }, 400);
  if (flow === 'course' && !body.course_id) return json({ ok: false, kind: 'bad_input', message: 'course_id kerak.' }, 400);

  // Foydalanuvchi huquqi bilan: RLS va auth.uid() saqlanadi.
  const user = createClient(SUPABASE_URL, ANON_KEY, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await user.rpc(spec.rpc, spec.args(body));
  if (error) {
    // Xato matni bazadan — uni toza uzatamiz, lekin JWT/qator tafsilotlari yo'q.
    return json({ ok: false, kind: 'rpc_failed', message: error.message.slice(0, 300), flow }, 400);
  }
  const intent = (data ?? {}) as Record<string, unknown>;
  const paymentId = typeof intent.payment_id === 'string' ? intent.payment_id : null;
  if (!paymentId) {
    // covered_by_school / boshqa biznes natijasi — holat o'zgarmadi.
    return json({ ok: false, ...intent, flow });
  }

  // To'lov qatorini xizmat kaliti bilan o'qiyemiz: summa va metadata bazadagi
  // haqiqiy qiymat (javob JSON'iga ishonchmaymiz).
  const admin = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } });
  const { data: row } = await admin.from('payments')
    .select('id,amount,currency,provider,status,is_test,metadata,created_at')
    .eq('id', paymentId)
    .maybeSingle();
  if (!row) return json({ ok: false, kind: 'payment_missing', payment_id: paymentId, flow }, 500);

  const chosen = pickAdapter(String(body.provider ?? env.PAYMENT_PROVIDER ?? row.provider ?? ''))
    ?? pickAdapter(body.provider ?? null);

  const base = {
    payment_id: paymentId,
    flow,
    amount_uzs: row.amount,
    currency: row.currency,
    provider: chosen?.name ?? null,
    payments_live: (env.PAYMENTS_LIVE ?? '').toLowerCase() === 'true',
    status: row.status,
    reused: intent.reused === true,
  };

  if (!chosen) {
    return json({
      ok: false, kind: 'unknown_provider', ...base,
      allowed: providerNames,
      message: 'Provayder nomi nomaʼlum yoki sozlanmagan. Pul yechilmadi.',
    }, 400);
  }
  if (!chosen.isConfigured(env)) {
    return json({
      ok: false, kind: 'no_provider', ...base,
      missing_env: chosen.missingEnv(env),
      message: `${chosen.name} kalitlari serverda yoʻq — toʻlov niyati yaratildi, pul yechilmadi va hech qanday kirish ochilmadi.`,
    });
  }

  let redirect: ProviderCheckout | null = null;
  const checkoutIntent: CheckoutIntent = {
    paymentId, amount: row.amount, currency: 'UZS',
    metadata: (row.metadata ?? {}) as Record<string, unknown>,
    createdAt: String(row.created_at),
  };
  try {
    redirect = chosen.createCheckout ? await chosen.createCheckout(checkoutIntent, env) : null;
  } catch (e) {
    return json({ ok: false, kind: 'provider_unreachable', ...base, message: String((e as Error)?.message ?? e).slice(0, 200) }, 502);
  }
  if (!redirect) {
    return json({ ok: false, kind: 'provider_unreachable', ...base, message: 'Provayder yoʻnaltirish manzilini qaytarmadi. Pul yechilmadi.' }, 502);
  }

  return json({
    ok: true, kind: 'redirect', ...base, redirect,
    note: 'Bu holat „toʻlov yuborildi“ emas. Toʻlov faqat provayder tasdigʻi (webhook) bilan „captured“ boʻladi.',
  });
});
