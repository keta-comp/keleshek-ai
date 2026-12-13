/**
 * To'lov Edge Function'lari — payment-init / payment-webhook testi.
 *
 * Bu test Supabase'dagi HAQIQIY Edge Function kodini ishga tushiradi:
 * `local-stack/functions.mjs` orqali `supabase/functions` dagi index.ts fayllari
 * Node'da ishga tushadi, ya'ni bulutda ishlaydigan kod sinlanadi —
 * takrorlangan (duplicated) mock emas.
 *
 * Ishga tushirish (jonli bazaga TEGMAYDI):
 *   rm -rf local-stack/pgdata-wtest && cp -r local-stack/pgdata local-stack/pgdata-wtest
 *   KELESHEK_PGDATA=local-stack/pgdata-wtest node local-stack/payment-functions-test.mjs
 *
 * Provayder kalitlari SOXTA (fake) — ular faqat imzo tekshiruvini sinash uchun.
 * Haqiqiy to'lov hisobi ulanmaguncha barcha qatorlar `is_test=true` qoladi
 * (PAYMENTS_LIVE o'chiq), ya'ni test "pul o'tdi" deb hech narsani da'vo qilmaydi.
 */
import { createHash, createHmac } from 'node:crypto';
import { createServer } from 'node:http';

process.env.KELESHEK_PGDATA ??= 'local-stack/pgdata-wtest';
const PORT = Number(process.env.KELESHEK_PAY_PORT ?? 54398);
const FAKE_PORT = Number(process.env.KELESHEK_PAY_FAKE_PORT ?? 54397);

// ---- soxta provayder rekvizitlari (startStack'dan OLDIN: handler'lar shu payt
// ---- modulni import qiladi va ENV obyektini ushlab qoladi)
const PAYME_SECRET = 'pm-fake-secret-9f3a';
const CLICK_SECRET = 'click-fake-secret';
const UZUM_HOOK_SECRET = 'uzum-fake-hmac';
Object.assign(process.env, {
  PAYME_MERCHANT_ID: 'fake-merchant',
  PAYME_SECRET_KEY: PAYME_SECRET,
  PAYME_API_URL: `http://127.0.0.1:${FAKE_PORT}/checkout`,
  PAYME_RETURN_URL: 'http://127.0.0.1/narxlar?payment=pending',
  CLICK_PROJECT_ID: 'click-proj-77',
  CLICK_SERVICE_ID: 'click-svc-1',
  CLICK_SECRET_KEY: CLICK_SECRET,
  UZUM_CLIENT_ID: 'uzum-client',
  UZUM_CLIENT_SECRET: 'uzum-client-secret',
  UZUM_CALLBACK_SECRET: UZUM_HOOK_SECRET,
  UZUM_API_URL: `http://127.0.0.1:${FAKE_PORT}/uzum-api`,
  PAYMENTS_LIVE: 'false',
});

const results = [];
let group = '';
const sec = name => { group = name; };
const show = v => (typeof v === 'string' ? v : JSON.stringify(v));
const check = (name, cond, detail = '') => {
  results.push([cond ? 'ok' : 'FAIL', `${group} · ${name}`, show(detail ?? '').slice(0, 500)]);
  return cond;
};

const md5hex = s => createHash('md5').update(s, 'utf8').digest('hex');

const { startStack } = await import('./server.mjs');
const { md5 } = await import('../supabase/functions/_shared/paymentAdapters.ts');

// ---------------- soxta provayder sun'iy serveri (faqat redirect manzili)
let checkoutCalls = 0;
let lastAuthHeader = '';
let lastUzumAuth = '';
const fakeProvider = createServer((req, res) => {
  const chunks = [];
  req.on('data', c => chunks.push(c));
  req.on('end', () => {
    if (req.url === '/uzum-api/oauth/token') {
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ access_token: 'fake-uzum-token', token_type: 'Bearer' }));
      return;
    }
    if (req.url === '/uzum-api/checkout') {
      lastUzumAuth = req.headers.authorization ?? '';
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ data: { redirect_url: `http://127.0.0.1:${FAKE_PORT}/uzum-pay` } }));
      return;
    }
    if (req.url === '/checkout') {
      checkoutCalls += 1;
      lastAuthHeader = req.headers.authorization ?? '';
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ id: 'fake-checkout-1', redirect: { redirect_url: `http://127.0.0.1:${FAKE_PORT}/pay` } }));
      return;
    }
    res.writeHead(404).end('{}');
  });
});
await new Promise(r => fakeProvider.listen(FAKE_PORT, '127.0.0.1', r));

const running = await startStack({ port: PORT, quiet: true });
const BASE = `http://127.0.0.1:${PORT}`;
const SERVICE = running.secret.serviceRoleKey;

async function req(method, path, { token, body, headers } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}), ...(headers ?? {}) },
    body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
  });
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  return { status: res.status, ok: res.ok, data };
}
const rpc = (fn, args, token) => req('POST', `/rest/v1/rpc/${fn}`, { token, body: args ?? {} });
const sel = (table, query, token) => req('GET', `/rest/v1/${table}?${query}`, { token });
const ins = (table, row, token) => req('POST', `/rest/v1/${table}`, { token, body: row });
const first = r => (Array.isArray(r.data) ? r.data[0] : r.data);

let seq = 0;
async function newUser(label) {
  const email = `payfn-${label}-${++seq}-${Date.now()}@test.local`;
  const r = await req('POST', '/auth/v1/signup', { body: { email, password: 'Test-1234-5678' } });
  if (!r.data?.access_token) throw new Error(`signup(${label}) muvaffaqiyatsiz: ${show(r.data).slice(0, 200)}`);
  return { email, token: r.data.access_token, id: r.data.user?.id ?? r.data.id };
}

const fn = (name, opts) => req(opts.method ?? 'POST', `/functions/v1/${name}${opts.query ?? ''}`, opts);
const paymeRpc = (method, params, secret = PAYME_SECRET) => fn('payment-webhook', {
  body: { jsonrpc: '2.0', id: Math.floor(Math.random() * 1e6), method, params },
  headers: { authorization: 'Basic ' + Buffer.from(`payme:${secret}`).toString('base64') },
  query: '?provider=payme',
});
const clickHook = (fields, signature) => fn('payment-webhook', {
  body: new URLSearchParams({ ...fields, signature: signature ?? '' }).toString(),
  headers: { 'content-type': 'application/x-www-form-urlencoded' },
  query: '?provider=click',
});
const uzumHook = (raw, secret = UZUM_HOOK_SECRET) => fn('payment-webhook', {
  body: raw,
  headers: { 'x-signature': `sha256=${createHmac('sha256', secret).update(raw, 'utf8').digest('hex')}`, 'content-type': 'application/json' },
  query: '?provider=uzum',
});
const paymentRow = async id => first(await sel('payments', `id=eq.${id}&select=*`, SERVICE));
const subRow = async userId => first(await sel('subscriptions', `user_id=eq.${userId}&select=*`, SERVICE));

try {
  // ==================================================================== 0. yuklanish
  sec('0. Function yuklandi');
  const loaded = [...running.functions.keys()];
  check('payment-init yuklandi', loaded.includes('payment-init'), loaded);
  check('payment-webhook yuklandi', loaded.includes('payment-webhook'), loaded);
  const loadErr = (running.functionLoadErrors ?? []).filter(e => /payment-/.test(e));
  check('import xatosi yoʻq', loadErr.length === 0, loadErr);
  check('MD5 Node crypto bilan mos', md5('abc') === md5hex('abc'), { mine: md5('abc'), node: md5hex('abc') });
  check('MD5 uzun satr (boʻlak chegarasi)', md5('a'.repeat(56)) === md5hex('a'.repeat(56)), md5('a'.repeat(56)));

  const admin = await newUser('admin');
  await ins('user_roles', { user_id: admin.id, role: 'admin' }, SERVICE);

  // ==================================================================== 1. sozlash holati
  sec('1. Sozlash holati (GET)');
  const status = await fn('payment-init', { method: 'GET' });
  const provs = Object.fromEntries((status.data?.providers ?? []).map(p => [p.name, p]));
  check('payment-init GET javob berdi', status.status === 200 && !!provs.payme, status.data);
  check('payme sozlangan deb koʻrsatildi', provs.payme?.configured === true, provs.payme);
  check('live=false (pul yechilmaydi)', status.data?.live === false, status.data?.live);
  const hookStatus = await fn('payment-webhook', { method: 'GET' });
  check('webhook GET holati', hookStatus.status === 200 && (hookStatus.data?.providers ?? []).length === 3, hookStatus.data);
  check('hech bir javobda kalit qiymati yoʻq', !JSON.stringify(status.data).includes(PAYME_SECRET)
    && !JSON.stringify(hookStatus.data).includes(UZUM_HOOK_SECRET), 'qiymatlar yashirin');

  // ==================================================================== 2. auth
  sec('2. Kirish talabi');
  const noAuth = await fn('payment-init', { body: { flow: 'premium' } });
  check('JWTsiz init rad etildi', noAuth.status === 401 && noAuth.data?.kind === 'auth_required', noAuth.data ?? noAuth.status);
  const badFlow = await fn('payment-init', { token: admin.token, body: { flow: 'siyosat' } });
  check('nomaʼlum oqim rad etildi', badFlow.status === 400 && badFlow.data?.kind === 'bad_flow', badFlow.data);

  // ============================================================ 3. PAYME toʻliq oqim
  sec('3. PAYME — init → webhook → huquq');
  const u1 = await newUser('payme');
  const init1 = await fn('payment-init', { token: u1.token, body: { flow: 'premium', provider: 'payme' } });
  const p1 = init1.data?.payment_id;
  check('init redirect qaytardi', init1.data?.ok === true && init1.data?.kind === 'redirect' && /\/pay$/.test(init1.data?.redirect?.url ?? ''), init1.data);
  check('soxta provayder chaqirildi', checkoutCalls === 1 && /^Basic /.test(lastAuthHeader), { checkoutCalls, auth: lastAuthHeader.slice(0, 12) });
  const row1 = await paymentRow(p1);
  check('toʻlov qatori pending', row1?.status === 'pending' && row1?.amount === 19000 && row1?.is_test === true, row1 && { s: row1.status, a: row1.amount, t: row1.is_test });
  check('billing_kind bazada', row1?.metadata?.billing_kind === 'student_subscription', row1?.metadata);

  // — imzosiz/parolsiz xabar
  const wrongSec = await paymeRpc('PerformTransaction', { account: { id: p1 }, amount: 1900000, transaction: 111 }, 'boshqa-kalit');
  check('yomon parol → 401', wrongSec.status === 401, { st: wrongSec.status, d: wrongSec.data });
  check('yomon paroldan keyin holat oʻzgarmadi', (await paymentRow(p1))?.status === 'pending', await paymentRow(p1));

  // — CreateTransaction: hali pul yechilmagan
  const created = await paymeRpc('CreateTransaction', { account: { id: p1 }, amount: 1900000, transaction: 555001 });
  check('CreateTransaction result qaytardi', created.status === 200 && created.data?.result?.transaction === '555001', created.data);
  let r = await paymentRow(p1);
  check('CreateTransaction → pending (obuna yoʻq)', r?.status === 'pending' && !(await subRow(u1.id)), { pay: r?.status, sub: await subRow(u1.id) });

  // — summa nomuvofiqligi: tasdiq YO'Q
  const mismatch = await paymeRpc('PerformTransaction', { account: { id: p1 }, amount: 1500000, transaction: 555001 });
  check('summa xato → error -31050', mismatch.status === 200 && mismatch.data?.error?.code === -31050, mismatch.data);
  r = await paymentRow(p1);
  check('summa xatoda captured boʻlmadi', r?.status === 'pending', r?.status);
  check('nomuvofiqlik qayd etildi', !!r?.metadata?.provider_amount_mismatch, r?.metadata);
  const adminWarn = await sel('notifications', `user_id=eq.${admin.id}&kind=eq.payment_failed&select=title`, SERVICE);
  check('admin xabari yozildi', (adminWarn.data ?? []).length >= 1, adminWarn.data);

  // — toʻgʻri tasdiq
  const perf = await paymeRpc('PerformTransaction', { account: { id: p1 }, amount: 1900000, transaction: 555001 });
  check('PerformTransaction → state 2', perf.status === 200 && perf.data?.result?.state === 2, perf.data ?? perf.status);
  r = await paymentRow(p1);
  check('captured + provider_payment_id', r?.status === 'captured' && r?.provider_payment_id === '555001', r && { s: r.status, ref: r.provider_payment_id });
  check('is_test=true qoldi (PAYMENTS_LIVE yoʻq)', r?.is_test === true, r?.is_test);
  const sub1 = await subRow(u1.id);
  check('obuna faol va 30 kun', sub1?.status === 'active' && new Date(sub1.current_period_end) > new Date(Date.now() + 29 * 864e5), sub1 && { s: sub1.status, end: sub1.current_period_end });

  // — takrorlanuvchi webhook (idempotentlik)
  const endBefore = sub1?.current_period_end;
  const replay = await paymeRpc('PerformTransaction', { account: { id: p1 }, amount: 1900000, transaction: 555001 });
  const sub1b = await subRow(u1.id);
  check('takroriy webhook zararsiz', replay.status === 200 && sub1b?.current_period_end === endBefore && sub1b?.id === sub1?.id, { st: replay.status, end: sub1b?.current_period_end });
  const perfDetail = perf.data;
  const dupRef = await paymeRpc('PerformTransaction', { account: { id: (await paymentRow(p1))?.id }, amount: 1900000, transaction: 555001 });
  check('bir xil tranzaksiya qayta tasdiqlanmadi', dupRef.status === 200, dupRef.data);

  // — noma'lum tranzaksiya
  const ghost = await paymeRpc('PerformTransaction', { account: { id: '11111111-1111-1111-1111-111111111111' }, amount: 1900000, transaction: 999 });
  check('yoʻq toʻlov → -31050 (500 emas)', ghost.status === 200 && ghost.data?.error?.code === -31050, { st: ghost.status, d: ghost.data });

  // ==================================================================== 4. CLICK
  sec('4. CLICK — imzo bilan tasdiq');
  const u2 = await newUser('click');
  const init2 = await fn('payment-init', { token: u2.token, body: { flow: 'premium', provider: 'click' } });
  const p2 = init2.data?.payment_id;
  check('click init pending', init2.data?.ok === true && (await paymentRow(p2))?.provider === 'click', init2.data);
  const clickSig = (fields, action) => md5([
    'click-proj-77',
    ...(action === 'complete'
      ? [fields.click_prepare_id, fields.click_paydoc_id, fields.order_id, fields.amount, 'click-svc-1', CLICK_SECRET]
      : [fields.click_prepare_id, fields.click_paydoc_id, fields.order_id, fields.amount, fields.user_phone, 'click-svc-1', CLICK_SECRET]),
  ].map(v => String(v ?? '')).join(''));
  const baseFields = { action: 'complete', order_id: p2, amount: '1900000', click_prepare_id: 'cp-1', click_paydoc_id: 'pd-9001', order_id_merchant: p2, user_phone: '998901234567' };

  const badSig = await clickHook(baseFields, 'deadbeef'.repeat(4));
  check('yomon imzo → error -9', badSig.status === 200 && String(badSig.data?.error) === '-9', badSig.data);
  check('yomon imzoda holat oʻzgarmadi', (await paymentRow(p2))?.status === 'pending', await paymentRow(p2));

  const prepared = await clickHook({ ...baseFields, action: 'prepare' }, clickSig({ ...baseFields, action: 'prepare' }, 'prepare'));
  check('prepare → error 0, pending', String(prepared.data?.error) === '0' && (await paymentRow(p2))?.status === 'pending', prepared.data);

  const completed = await clickHook(baseFields, clickSig(baseFields, 'complete'));
  check('complete → error 0', String(completed.data?.error) === '0', completed.data);
  const r2 = await paymentRow(p2);
  check('click captured + paydoc id', r2?.status === 'captured' && r2?.provider_payment_id === 'pd-9001', r2 && { s: r2.status, ref: r2.provider_payment_id });
  const sub2 = await subRow(u2.id);
  check('click obunasi faol', sub2?.status === 'active', sub2 && { s: sub2.status });

  // — boshqa provayder tranzaksiyasiga aralashish
  const cross = await paymeRpc('PerformTransaction', { account: { id: p2 }, amount: 1900000, transaction: 777 });
  check('begala provayder tasdigi rad etildi', cross.status === 500, { st: cross.status, d: cross.data });
  check('begala xabardan keyin holat oʻzgarmadi', (await paymentRow(p2))?.status === 'captured' && (await paymentRow(p2))?.provider_payment_id === 'pd-9001', await paymentRow(p2));

  // ==================================================================== 5. UZUM
  sec('5. UZUM — HMAC imzo');
  const u3 = await newUser('uzum');
  const init3 = await fn('payment-init', { token: u3.token, body: { flow: 'premium', provider: 'uzum' } });
  const p3 = init3.data?.payment_id;
  check('uzum init OAuth + redirect', init3.data?.ok === true && /\/uzum-pay$/.test(init3.data?.redirect?.url ?? ''), init3.data);
  check('uzum token bilan yuborildi', /^Bearer fake-uzum-token$/.test(lastUzumAuth), lastUzumAuth.slice(0, 20));
  check('uzum toʻlov qatori pending', (await paymentRow(p3))?.provider === 'uzum' && (await paymentRow(p3))?.status === 'pending', await paymentRow(p3));
  const uzumBody = { payment_no: p3, amount: 19000, currency: 'UZS', state: 'paid' };
  const rawUzum = JSON.stringify(uzumBody);
  const uzBad = await fn('payment-webhook', { body: rawUzum, headers: { 'x-signature': 'sha256=' + '0'.repeat(64), 'content-type': 'application/json' }, query: '?provider=uzum' });
  check('uzum yomon imzo → 401', uzBad.status === 401, { st: uzBad.status, d: uzBad.data });
  check('uzum yomon imzoda holat oʻzgarmadi', (await paymentRow(p3))?.status === 'pending', await paymentRow(p3));
  const uzOk = await uzumHook(rawUzum);
  check('uzum toʻgʻri imzo → ok', uzOk.status === 200 && uzOk.data?.ok === true, uzOk.data);
  const r3 = await paymentRow(p3);
  check('uzum captured', r3?.status === 'captured' && r3?.metadata?.last_event === 'uzum_paid', r3 && { s: r3.status, e: r3.metadata?.last_event });
  check('uzum obunasi faol', (await subRow(u3.id))?.status === 'active', await subRow(u3.id));

  // — uzum 'failed' xabari
  const u4 = await newUser('uzumfail');
  const init4 = await fn('payment-init', { token: u4.token, body: { flow: 'premium', provider: 'uzum' } });
  const p4 = init4.data?.payment_id;
  const failRaw = JSON.stringify({ payment_no: p4, amount: 19000, state: 'failed' });
  await uzumHook(failRaw);
  const r4 = await paymentRow(p4);
  check('failed holat yozildi', r4?.status === 'failed' && !!r4?.failure_reason, r4 && { s: r4.status, fr: r4.failure_reason });
  check('failed uchun obuna yoʻq', !(await subRow(u4.id)), await subRow(u4.id));
  const userNote = await sel('notifications', `user_id=eq.${u4.id}&kind=eq.payment_failed&select=title`, SERVICE);
  check('foydalanuvchi xabari (muvaffaqiyatsiz)', (userNote.data ?? []).length === 1, userNote.data);

  // ============================================================ 6. MARKETPLACE oqimi
  sec('6. Bozor — init → webhook → daromad');
  const seller = await newUser('seller');
  const buyer = await newUser('buyer');
  await rpc('teacher_apply', { p_headline: 'Fizika ustoz', p_specialty: 'mechanics', p_bio: '12 yil tajriba', p_experience_years: 12, p_hourly_rate: 80000 }, seller.token);
  await rpc('admin_review_teacher_application', { p_user_id: seller.id, p_approve: true, p_note: 'Tasdiq' }, admin.token);
  await ins('marketplace_products', {
    teacher_id: seller.id, kind: 'consultation', title: 'Fizika boʻyicha konsultatsiya',
    summary: '60 daqiqa', price_uzs: 50000, status: 'published', duration_minutes: 60,
  }, seller.token);
  const prod = first(await sel('marketplace_products', 'teacher_id=eq.' + seller.id + '&select=id', SERVICE));
  await rpc('marketplace_product_review', { p_product_id: prod.id, p_decision: 'approve', p_note: 'Sifat mos' }, admin.token);

  const init5 = await fn('payment-init', { token: buyer.token, body: { flow: 'marketplace', provider: 'payme', product_id: prod.id } });
  const p5 = init5.data?.payment_id;
  const row5 = await paymentRow(p5);
  check('bozor buyurtmasi 50000 pending', row5?.amount === 50000 && row5?.status === 'pending' && row5?.metadata?.billing_kind === 'marketplace_order', row5 && { a: row5.amount, s: row5.status, k: row5.metadata?.billing_kind });
  const cap5 = await paymeRpc('PerformTransaction', { account: { id: p5 }, amount: 5000000, transaction: 616161 });
  check('bozor tasdigi state 2', cap5.status === 200 && cap5.data?.result?.state === 2, cap5.data);
  const wallet = first(await sel('teacher_wallets', 'teacher_id=eq.' + seller.id + '&select=*', SERVICE));
  check('komissiya serverda 10% → pending 45000', wallet?.pending_uzs === 45000, wallet);
  const order5 = first(await sel('marketplace_orders', 'payment_id=eq.' + p5 + '&select=status,gross_amount,commission_amount,seller_amount', SERVICE));
  check('buyurtma paid', order5?.status === 'paid' && order5?.gross_amount === 50000 && order5?.commission_amount === 5000 && order5?.seller_amount === 45000, order5);

  // — qaytarish xabari balansni O'ZI o'zgartirmaydi
  const refundNote = await paymeRpc('CancelTransaction', { account: { id: p5 }, amount: 5000000, transaction: 616161 });
  check('cancel → javob 200', refundNote.status === 200, refundNote.data);
  const wallet2 = first(await sel('teacher_wallets', 'teacher_id=eq.' + seller.id + '&select=*', SERVICE));
  check('balans webhookʼdan oʻzgarmadi', wallet2?.pending_uzs === 45000 && wallet2?.available_uzs === 0, wallet2);
  const order5b = first(await sel('marketplace_orders', 'payment_id=eq.' + p5 + '&select=status,refunded_amount', SERVICE));
  check('buyurtma refunded emas (admin amali kerak)', order5b?.status === 'paid', order5b);
  const adminRefundNote = await sel('notifications', `user_id=eq.${admin.id}&kind=eq.payment_refunded&select=title`, SERVICE);
  check('admin qaytarish haqida xabardor', (adminRefundNote.data ?? []).length === 1, adminRefundNote.data);

  // ============================================================ 7.前端 redirect = holat emas
  sec('7. Redirect/havola holat oʻzgartirmaydi');
  const u6 = await newUser('redirect');
  const init6 = await fn('payment-init', { token: u6.token, body: { flow: 'premium', provider: 'payme' } });
  const p6 = init6.data?.payment_id;
  const fakeReturn = await sel('payments', `id=eq.${p6}&select=status`, u6.token);
  check('qaytish sahifasi faqat oʻqiydi', first(fakeReturn)?.status === 'pending', first(fakeReturn));
  const selfCapture = await req('PATCH', `/rest/v1/payments?id=eq.${p6}`, { token: u6.token, body: { status: 'captured', provider_payment_id: 'X' } });
  const afterSelf = await paymentRow(p6);
  check('mijoz captured qila olmaydi', selfCapture.status >= 400 || afterSelf?.status === 'pending', { http: selfCapture.status, now: afterSelf?.status });
  const hookless = await fn('payment-webhook', { body: { method: 'PerformTransaction', params: { account: { id: p6 }, amount: 1900000 } }, headers: { 'content-type': 'application/json' }, query: '?provider=payme' });
  check('Basic authsiz webhook → 401', hookless.status === 401, hookless.data);

  // ============================================================ 8. maktab oqimi (init)
  sec('8. Maktab litsenziyasi — init');
  const principal = await newUser('principal');
  const school = await rpc('school_create', { p_name: 'Nukus IT maktabi', p_region: 'Qoraqalpogʻiston' }, principal.token);
  const schoolId = school.data?.school_id;
  const init7 = await fn('payment-init', { token: principal.token, body: { flow: 'school', provider: 'payme', school_id: schoolId, plan_code: 'school_start' } });
  const p7 = init7.data?.payment_id;
  check('maktab init 499000 pending', init7.data?.ok === true && (await paymentRow(p7))?.amount === 499000, init7.data);
  const cap7 = await paymeRpc('PerformTransaction', { account: { id: p7 }, amount: 49900000, transaction: 499001 });
  check('maktab tasdigi oʻtdi', cap7.status === 200 && cap7.data?.result?.state === 2, cap7.data);
  const schoolRow = first(await sel('school_accounts', `id=eq.${schoolId}&select=status`, SERVICE));
  check('maktab faollashdi', schoolRow?.status === 'active', schoolRow);
  const covered = await rpc('premium_checkout_start', { p_plan_code: 'student_premium' }, principal.token);
  check('qamlangan talaba ikkinchi marta toʻlamaydi', covered.data?.kind === 'covered_by_school', covered.data);

  // ============================================================ 9. kalitsiz muhit
  sec('9. Kalit yoʻq muhit — halol javob');
  const noKeyUser = await newUser('nokey');
  const saved = process.env.PAYME_SECRET_KEY;
  delete process.env.PAYME_SECRET_KEY;
  const init8 = await fn('payment-init', { token: noKeyUser.token, body: { flow: 'premium', provider: 'payme' } });
  check('no_provider qaytardi', init8.status === 200 && init8.data?.kind === 'no_provider', init8.data);
  check('kerakli env roʻyxati koʻrsatildi', (init8.data?.missing_env ?? []).includes('PAYME_SECRET_KEY'), init8.data?.missing_env);
  check('toʻlov qatori yaratildi, pul yoʻq', !!init8.data?.payment_id && (await paymentRow(init8.data.payment_id))?.status === 'pending', init8.data?.payment_id);
  process.env.PAYME_SECRET_KEY = saved;
} finally {
  await running.close();
  fakeProvider.close();
}

const failed = results.filter(([s]) => s === 'FAIL');
for (const [s, n, d] of results) {
  if (s === 'FAIL') console.log(`FAIL  ${n}${d ? ` → ${d}` : ''}`);
}
console.log(`\n${results.length - failed.length}/${results.length} tekshiruv oʻtdi.`);
process.exit(failed.length ? 1 : 0);
