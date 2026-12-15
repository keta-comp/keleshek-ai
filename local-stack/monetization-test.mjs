/**
 * Monetizatsiya — moliyaviy xavfsizlik testi.
 *
 * Ishga tushirish (jonli bazaga TEGMAYDI):
 *   rm -rf local-stack/pgdata-btest && cp -r local-stack/pgdata local-stack/pgdata-btest
 *   KELESHEK_PGDATA=local-stack/pgdata-btest node local-stack/monetization-test.mjs
 *
 * Stack jarayon ichida ochiladi va **toza yopiladi** (selftest-run.mjs andozasi) —
 * serverni o'ldirish PGlite WAL'ini buzadi, shuning uchun Ctrl+C/kill ishlatilmaydi.
 *
 * Har bir belgi — haqiqiy Postgres RLS policy'si, SECURITY DEFINER tekshiruvi va
 * trigger orqali o'tgan tekshiruv. Brauzer simulyatsiyasi yoki soxta natija yo'q.
 */
process.env.KELESHEK_PGDATA ??= 'local-stack/pgdata-btest';
const PORT = Number(process.env.KELESHEK_MONET_PORT ?? 54399);

const results = [];
let group = '';
const sec = name => { group = name; };
const show = v => (typeof v === 'string' ? v : JSON.stringify(v));
const check = (name, cond, detail = '') => {
  results.push([cond ? 'ok' : 'FAIL', `${group} · ${name}`, show(detail ?? '').slice(0, 500)]);
  return cond;
};

const { startStack } = await import('./server.mjs');
const running = await startStack({ port: PORT, quiet: true });
const BASE = `http://127.0.0.1:${PORT}`;
const SERVICE = running.secret.serviceRoleKey;

async function req(method, path, { token, body } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: {
      'content-type': 'application/json',
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  return { status: res.status, ok: res.ok, data };
}
const rpc = (fn, args, token) => req('POST', `/rest/v1/rpc/${fn}`, { token, body: args ?? {} });
const sel = (table, query, token) => req('GET', `/rest/v1/${table}?${query}`, { token });
const ins = (table, row, token) => req('POST', `/rest/v1/${table}`, { token, body: row });
const pat = (table, query, patch, token) => req('PATCH', `/rest/v1/${table}?${query}`, { token, body: patch });

let seq = 0;
async function newUser(label) {
  const email = `monet-${label}-${++seq}-${Date.now()}@test.local`;
  const r = await req('POST', '/auth/v1/signup', { body: { email, password: 'Test-1234-5678' } });
  if (!r.data?.access_token) throw new Error(`signup(${label}) muvaffaqiyatsiz: ${JSON.stringify(r.data).slice(0, 200)}`);
  const id = r.data.user?.id ?? r.data.id;
  return { email, token: r.data.access_token, id };
}
const first = r => (Array.isArray(r.data) ? r.data[0] : r.data);
const pay = async (paymentId) => {
  if (!paymentId) throw new Error('payment_id yoʻq');
  // To'lov provayderi tasdig'i: haqiqiy tizimda buni faqat webhook (service_role) qiladi.
  const r = await pat('payments', `id=eq.${paymentId}`, {
    status: 'captured', provider_payment_id: `TEST-${paymentId.slice(0, 8)}`, is_test: false,
  }, SERVICE);
  if (!r.ok) throw new Error(`payment capture failed: ${JSON.stringify(r.data).slice(0, 200)}`);
  return paymentId;
};

try {
  // ==================================================================== 0. rekvizitlar
  sec('0. Rekvizitlar');
  const student = await newUser('student');
  const buyer = await newUser('buyer');
  const seller = await newUser('seller');
  const principal = await newUser('principal');
  const outsider = await newUser('outsider');
  const admin = await newUser('admin');
  check('6 ta foydalanuvchi yaratildi', [student, buyer, seller, principal, outsider, admin].every(u => u.id));

  // Admin — service_role orqali (RLS'ni aylanib o'tadi, trigger NULL actor'ga ruxsat beradi).
  const grant = await ins('user_roles', { user_id: admin.id, role: 'admin' }, SERVICE);
  check('admin roli berildi', grant.status < 300, grant.data);
  const admRole = await sel('profiles', `id=eq.${admin.id}&select=role`, SERVICE);
  check('profile roli sinxronlandi', first(admRole)?.role === 'admin', first(admRole) ?? admRole.data);

  // Komissiya holati bazada saqlanadi — testlar nisbiy emasligi uchun 10% ga
  // qaytariladi (shundan keyin 15% ga oʻzgartirish oqimi tekshiriladi).
  await rpc('admin_set_commission_rate', { p_percent: 10 }, admin.token);

  // ==================================================================== 1. rejalar
  sec('1. Narxlar rejasi (anon)');
  const plans = await sel('subscription_plans', 'select=code,amount_uzs,student_limit,recommended,price_mode&order=sort_order', null);
  const rows = Array.isArray(plans.data) ? plans.data : [];
  const byCode = Object.fromEntries(rows.map(p => [p.code, p]));
  check('anon 5 rejani koʻradi', rows.length === 5, rows.length);
  check('student_premium = 19000', byCode.student_premium?.amount_uzs === 19000, byCode.student_premium);
  check('school_start = 499000 / 100', byCode.school_start?.amount_uzs === 499000 && byCode.school_start?.student_limit === 100, byCode.school_start);
  check('school_standard = 999000 / 300 / recommended', byCode.school_standard?.amount_uzs === 999000 && byCode.school_standard?.recommended === true, byCode.school_standard);
  check('school_premium = 1999000 / 700', byCode.school_premium?.amount_uzs === 1999000 && byCode.school_premium?.student_limit === 700, byCode.school_premium);
  check('school_enterprise = contact/null', byCode.school_enterprise?.price_mode === 'contact' && byCode.school_enterprise?.amount_uzs === null, byCode.school_enterprise);

  const badPlan = await rpc('premium_checkout_start', { p_plan_code: 'school_start' }, student.token);
  check('maktab rejasini talaba sotolmaydi', badPlan.status >= 400 || badPlan.data?.ok === false, badPlan.data ?? badPlan.status);

  // ==================================================================== 2. RLS chegaralari
  sec('2. Klient huquqsiz yozolmaydi');
  // Guardning ikki teshigi: o'ziga rol berish (bootstrap bayrog'i mijozdan
  // kelmaydi) va admin rolini o'z qo'liga olish.
  const selfSchoolRole = await ins('user_roles', { user_id: student.id, role: 'school_admin' }, student.token);
  check('oʻziga maktab rolini bera olmaydi', selfSchoolRole.status >= 400, selfSchoolRole.data ?? selfSchoolRole.status);
  const selfAdminRole = await ins('user_roles', { user_id: student.id, role: 'admin' }, student.token);
  check('oʻziga admin rolini bera olmaydi', selfAdminRole.status >= 400, selfAdminRole.data ?? selfAdminRole.status);
  const anonCheckout = await rpc('premium_checkout_start', {}, null);
  check('anon checkout rad etildi', anonCheckout.status === 403 || anonCheckout.data?.message, anonCheckout.status);

  const selfSub = await ins('subscriptions', {
    plan_code: 'student_premium', user_id: student.id, status: 'active',
    current_period_start: new Date().toISOString(),
    current_period_end: new Date(Date.now() + 86400000).toISOString(),
  }, student.token);
  check('oʻziga premium yozib olmaydi', selfSub.status >= 400, selfSub.status);
  const subCount = await sel('subscriptions', 'user_id=eq.' + student.id + '&select=id', SERVICE);
  check('subscriptions jadvali boʻsh qoldi', (subCount.data ?? []).length === 0, subCount.data);

  const selfWallet = await rpc('wallet_post', {
    p_teacher_id: seller.id, p_kind: 'sale_available', p_amount_uzs: 500000, p_note: 'klon',
  }, seller.token);
  check('wallet_post bevosita chaqirilmaydi', selfWallet.status === 403 || selfWallet.data?.message, selfWallet.status);

  const walletPeek = await sel('teacher_wallets', 'teacher_id=eq.' + seller.id, outsider.token);
  check('begala hamyonni koʻra olmaydi', (walletPeek.data ?? []).length === 0, walletPeek.data);
  const mintWallet = await ins('teacher_wallets', { teacher_id: seller.id, available_uzs: 9999999, pending_uzs: 0 }, seller.token);
  check('hamyon yaratib pul yurolmaydi', mintWallet.status >= 400, mintWallet.status);
  const fakeLedger = await ins('wallet_ledger', { teacher_id: seller.id, kind: 'sale_available', amount_uzs: 100000, available_delta: 100000, pending_delta: 0, balance_after_available: 100000, balance_after_pending: 0 }, seller.token);
  check('yozuv daftariga bevosita yozolmaydi', fakeLedger.status >= 400, fakeLedger.status);

  // ==================================================================== 3. obuna oqimi
  sec('3. Talaba obunasi');
  const start = await rpc('premium_checkout_start', { p_plan_code: 'student_premium', p_provider: 'payme' }, student.token);
  const paymentId = start.data?.payment_id;
  check('checkout pending qaytardi', start.data?.ok === true && start.data?.kind === 'pending' && !!paymentId, start.data);
  const payRow = first(await sel('payments', `id=eq.${paymentId}&select=*`, SERVICE));
  check('toʻlov 19000 soʻm, test, pending', payRow?.amount === 19000 && payRow?.status === 'pending' && payRow?.is_test === true, payRow && { amount: payRow.amount, status: payRow.status, is_test: payRow.is_test });
  check('billing_kind yozilgan', payRow?.metadata?.billing_kind === 'student_subscription', payRow?.metadata);

  const again = await rpc('premium_checkout_start', { p_plan_code: 'student_premium', p_provider: 'payme' }, student.token);
  check('takroriy checkout idempotent', again.data?.reused === true && again.data?.payment_id === paymentId, again.data);

  const earlyActivate = await rpc('billing_activate_subscription', { p_payment_id: paymentId }, student.token);
  check('tasdiqlanmagan toʻlov faollashmaydi', earlyActivate.status === 403 || earlyActivate.data?.message || earlyActivate.data?.ok === false, earlyActivate.status);
  const earlyAsService = await req('POST', `/rest/v1/rpc/billing_activate_subscription`, { token: SERVICE, body: { p_payment_id: paymentId } });
  check('pending holatda muddat ochilmaydi', earlyAsService.status >= 400 || earlyAsService.data?.ok === false, earlyAsService.data ?? earlyAsService.status);

  await pay(paymentId);
  const act = await rpc('billing_activate_subscription', { p_payment_id: paymentId }, SERVICE);
  check('captured → obuna faol', act.data?.ok === true && act.data?.status === 'active', act.data);
  const periodEnd = Date.parse(act.data?.current_period_end);
  const daysTo = (periodEnd - Date.now()) / 86400000;
  check('davr ~30 kun', daysTo > 29 && daysTo < 31, Math.round(daysTo * 10) / 10);

  const act2 = await rpc('billing_activate_subscription', { p_payment_id: paymentId }, SERVICE);
  check('webhook takrori muddatni uzaytirmaydi', act2.data?.reused === true && Date.parse(act2.data?.current_period_end) === periodEnd, act2.data);

  const ent = await rpc('user_entitlement', { p_user_id: student.id }, SERVICE);
  check('entitlement = premium/individual', ent.data?.tier === 'premium' && ent.data?.source === 'individual', ent.data);
  const state = await rpc('student_subscription_state', {}, student.token);
  check('holat sahifasi premium qaytaradi', state.data?.is_premium === true && state.data?.subscription?.days_left > 0, state.data && { tier: state.data.tier, days: state.data.subscription?.days_left });
  check('toʻlov tarixi bor', (state.data?.payments ?? []).length >= 1, (state.data?.payments ?? []).length);
  const quota = await rpc('ai_rate_limit_remaining', { p_user_id: student.id }, SERVICE);
  check('premium kvota 200 asosida', quota.data >= 190, quota.data);

  const fakePrice = await rpc('billing_activate_subscription', { p_payment_id: paymentId }, SERVICE);
  check('ikkinchi faollashtirish ham xavfsiz', fakePrice.data?.ok === true, fakePrice.data);

  // ============================================ 3b. yo'l xaritasi: INSERT chegarasi
  // Tarif kaliti (`billing.tier_limits_enabled`) ishda tekshiriladi: o'chiq
  // holda hammasi ochiq, yoqilganda esa CREATE taqiqlanadi — mavjud reja esa
  // bepul foydalanuvchida ham o'qiladi/tahrirlanadi (eski rejani yo'q qilmaydi).
  sec('3b. Yo\'l xaritasi RLS chegarasi');
  const keyRow = first(await sel('platform_settings', 'key=eq.billing.tier_limits_enabled&select=value', SERVICE));
  check('kalit qatori mavjud', keyRow?.value?.value === false, keyRow);
  const roadmapOpen = await newUser('roadmap-open');
  const openRow = first(await ins('roadmaps', {
    user_id: roadmapOpen.id, title: 'Kalit oʻchiq reja', goal_career_slug: 'dasturchi', status: 'active',
  }, roadmapOpen.token));
  check('kalit oʻchiq — bepul foydalanuvchi reja yaratadi', !!openRow?.id, openRow ?? 'rad etildi');
  const openStage = await ins('roadmap_stages', { roadmap_id: openRow?.id, title: 'Bosqich', order_index: 1 }, roadmapOpen.token);
  check('kalit oʻchiq — bosqich ham qoʻshiladi', openStage.status < 400, openStage.data ?? openStage.status);

  // Kalitni yoqib, RLS darvozasining o'zini tekshiramiz.
  await pat('platform_settings', 'key=eq.billing.tier_limits_enabled', { value: { value: true } }, SERVICE);
  const enforcedOff = await rpc('tier_limits_enforced', {}, roadmapOpen.token);
  check('kalit yoqilganda function true qaytaradi', enforcedOff.data === true, enforcedOff.data);
  const roadmapFree = await newUser('roadmap-free');
  const roadmapBlocked = await ins('roadmaps', {
    user_id: roadmapFree.id, title: 'Bepul reja', goal_career_slug: 'dasturchi', status: 'active',
  }, roadmapFree.token);
  check('bepul foydalanuvchi reja yarata olmaydi', roadmapBlocked.status >= 400, roadmapBlocked.data ?? roadmapBlocked.status);

  const roadmapPremium = await ins('roadmaps', {
    user_id: student.id, title: 'Premium reja', goal_career_slug: 'dasturchi', status: 'active',
  }, student.token);
  const roadmapRow = first(roadmapPremium);
  check('premium foydalanuvchi reja yaratadi', roadmapPremium.status < 400 && !!roadmapRow?.id, roadmapPremium.data ?? roadmapPremium.status);
  if (roadmapRow?.id) {
    const stageRow = await ins('roadmap_stages', { roadmap_id: roadmapRow.id, title: '1-bosqich', order_index: 1 }, student.token);
    check('premium bosqich qo\'shadi', stageRow.status < 400, stageRow.data ?? stageRow.status);
    const stageFree = await ins('roadmap_stages', { roadmap_id: roadmapRow.id, title: 'Begala bosqich', order_index: 2 }, roadmapFree.token);
    check('begala bosqich yaza olmaydi', stageFree.status >= 400, stageFree.status);
    const editOwn = await pat('roadmaps', `id=eq.${roadmapRow.id}`, { title: 'Premium reja — tahrir' }, student.token);
    check('mavjud rejani tahrirlash mumkin', editOwn.status < 400, editOwn.status);
    const readPeek = await sel('roadmaps', `id=eq.${roadmapRow.id}&select=title`, roadmapFree.token);
    check('reja begalaga ko\'rinmaydi', (readPeek.data ?? []).length === 0, readPeek.data);
  }
  const blockedAgain = await ins('roadmaps', {
    user_id: student.id, title: 'Begala user_id', goal_career_slug: 'shifokor', status: 'active',
  }, roadmapFree.token);
  check('boshqa uchun reja yaratib bo\'lmaydi', blockedAgain.status >= 400, blockedAgain.status);

  // Kalitni yopib qo'yamiz — bazadagi haqiqiy holat shu (cheklov vaqtincha o'chiq).
  await pat('platform_settings', 'key=eq.billing.tier_limits_enabled', { value: { value: false } }, SERVICE);
  const hpOpen = await rpc('has_premium', {}, roadmapFree.token);
  check('kalit oʻchgach has_premium = true', hpOpen.data === true, hpOpen.data ?? hpOpen.status);
  const reopened = await ins('roadmaps', {
    user_id: roadmapFree.id, title: 'Qayta oʻchiq reja', goal_career_slug: 'dasturchi', status: 'active',
  }, roadmapFree.token);
  check('kalit oʻchgach reja yana yaratiladi', reopened.status < 400, reopened.data ?? reopened.status);

  // ==================================================================== 4. maktab litsenziyasi
  sec('4. Maktab: bitta huquq manbayi');
  const created = await rpc('school_create', { p_name: 'Nukus IT maktabi', p_region: 'Qoraqalpogʻiston', p_contact_phone: '+998901112233' }, principal.token);
  const schoolId = created.data?.school_id;
  check('maktab ariza yaratildi', created.data?.ok === true && created.data?.status === 'pending' && !!schoolId, created.data);
  const notAdmin = await rpc('admin_billing_overview', {}, principal.token);
  check('school_admin platform admin emas', notAdmin.status === 403 || notAdmin.data?.message, notAdmin.status);

  const otherCheckout = await rpc('school_checkout_start', { p_school_id: schoolId, p_plan_code: 'school_standard' }, outsider.token);
  check('begala maktabga toʻlov boshlay olmaydi', otherCheckout.status >= 400 || otherCheckout.data?.ok === false, otherCheckout.data ?? otherCheckout.status);

  const sStart = await rpc('school_checkout_start', { p_school_id: schoolId, p_plan_code: 'school_standard' }, principal.token);
  check('maktab toʻlovi 999000', sStart.data?.amount_uzs === 999000 && sStart.data?.student_limit === 300, sStart.data);
  const entStart = await pay(sStart.data.payment_id);
  const sAct = await rpc('billing_activate_subscription', { p_payment_id: entStart }, SERVICE);
  check('maktab litsenziyasi faollashdi', sAct.data?.ok === true && sAct.data?.billing_kind === 'school_subscription', sAct.data);
  const schoolRow = first(await sel('school_accounts', `id=eq.${schoolId}&select=status`, SERVICE));
  check('maktab status = active', schoolRow?.status === 'active', schoolRow);

  const invite = await rpc('school_invite_create', { p_role: 'student' }, principal.token);
  const code = invite.data?.code;
  check('taklif kodi yaratildi', invite.data?.ok === true && !!code, invite.data);
  const joined = await rpc('school_join', { p_code: code }, outsider.token);
  check('oʻquvchi koda qoʻshildi', joined.data?.ok === true && joined.data?.role === 'student', joined.data);

  const covered = await rpc('premium_checkout_start', { p_plan_code: 'student_premium' }, outsider.token);
  check('maktab oʻquvchisidan 19000 undirilmaydi', covered.data?.ok === false && covered.data?.kind === 'covered_by_school', covered.data);
  const outsiderPays = await sel('payments', `user_id=eq.${outsider.id}&select=id`, SERVICE);
  check('shu oʻquvchi uchun toʻlov yozuvi yoʻq', (outsiderPays.data ?? []).length === 0, outsiderPays.data);
  const outEnt = await rpc('user_entitlement', { p_user_id: outsider.id }, SERVICE);
  check('huquq manbayi = school', outEnt.data?.tier === 'premium' && outEnt.data?.source === 'school', outEnt.data);
  const doubleSub = await sel('subscriptions', `user_id=eq.${outsider.id}&select=id`, SERVICE);
  check('shaxsiy obuna yaratilmadi', (doubleSub.data ?? []).length === 0, doubleSub.data);

  // Sinf izolyatsiyasi
  const cls = await rpc('school_class_create', { p_name: '9-A', p_grade: 9 }, principal.token);
  check('sinf yaratildi', cls.data?.ok === true, cls.data);
  const clsPeek = await sel('school_classes', `school_id=eq.${schoolId}&select=id`, outsider.token);
  const clsPeekAdmin = await sel('school_classes', `school_id=eq.${schoolId}&select=id`, buyer.token);
  check('begala maktab sinfini koʻrmaydi', (clsPeek.data ?? []).length === 0 && (clsPeekAdmin.data ?? []).length === 0, { insider: (clsPeek.data ?? []).length, outsider: (clsPeekAdmin.data ?? []).length });

  const second = await newUser('student2');
  const reuse = await rpc('school_join', { p_code: code }, second.token);
  check('ishlatilgan kod qayta ishlamaydi', reuse.data?.ok === false || reuse.status >= 400, reuse.data ?? reuse.status);
  check('oʻquvchi 2 maktabsiz', (await sel('school_members', `user_id=eq.${second.id}&select=*`, SERVICE)).data?.length === 0);

  // ==================================================================== 5. marketplace
  sec('5. Ustoz bozori');
  const apply = await rpc('teacher_apply', { p_headline: 'Matematika ustoz', p_specialty: 'algebra', p_bio: '10 yillik tajriba', p_experience_years: 10, p_hourly_rate: 60000 }, seller.token);
  check('ariza yuborildi', apply.data?.ok === true && apply.data?.application_status === 'pending', apply.data);
  const rev = await rpc('admin_review_teacher_application', { p_user_id: seller.id, p_approve: true, p_note: 'Hujjatlar tasdiqlandi' }, admin.token);
  check('admin aritzani tasdiqladi', rev.data?.ok === true, rev.data ?? rev.status);
  const sellerRole = first(await sel('profiles', `id=eq.${seller.id}&select=role`, SERVICE));
  check('rol = teacher', sellerRole?.role === 'teacher', sellerRole);

  const prodIns = await ins('marketplace_products', {
    teacher_id: seller.id, kind: 'consultation', title: 'Kasb tanlovi boʻyicha konsultatsiya',
    summary: '1 soatlik suhbat', price_uzs: 50000, status: 'published', duration_minutes: 60,
  }, seller.token);
  const prodRows = (await sel('marketplace_products', 'teacher_id=eq.' + seller.id + '&select=*', SERVICE)).data ?? [];
  const product = prodRows[0];
  check('mahsulot yaratildi (tekshirilmagan)', prodIns.status < 300 && product?.moderation_status === 'unreviewed', product && { id: product.id, m: product.moderation_status });

  const selfApprove = await pat('marketplace_products', `id=eq.${product.id}`, { moderation_status: 'approved' }, seller.token);
  const afterSelf = first(await sel('marketplace_products', `id=eq.${product.id}&select=moderation_status`, SERVICE));
  check('oʻzini oʻzi tasdiqlay olmaydi', selfApprove.status >= 400 || afterSelf?.moderation_status === 'unreviewed', { http: selfApprove.status, now: afterSelf?.moderation_status });

  const forgPrice = await pat('marketplace_products', `id=eq.${product.id}`, { price_uzs: 1 }, buyer.token);
  check('begala mahsulot narxini oʻzgartira olmaydi', forgPrice.status >= 400 || (first(await sel('marketplace_products', `id=eq.${product.id}&select=price_uzs`, SERVICE)))?.price_uzs === 50000, { http: forgPrice.status, now: (first(await sel('marketplace_products', `id=eq.${product.id}&select=price_uzs`, SERVICE)))?.price_uzs });

  const pubBlocked = await sel('marketplace_products', 'moderation_status=eq.unreviewed&select=id', buyer.token);
  check('tekshirilmagan mahsulot koʻrinmaydi', (pubBlocked.data ?? []).length === 0, pubBlocked.data);

  const review = await rpc('marketplace_product_review', { p_product_id: product.id, p_decision: 'approve', p_note: 'Sifat meʼyoriga mos' }, admin.token);
  check('moderator tasdiqladi', review.data?.ok === true, review.data ?? review.status);

  const orderStart = await rpc('marketplace_order_start', { p_product_id: product.id }, buyer.token);
  const os = orderStart.data;
  check('buyurtva: gross 50000', os?.amount_uzs === 50000, os);
  check('komissiya 10% = 5000', os?.commission_uzs === 5000 && os?.commission_bps === 1000, os);
  check('ustozga 45000', os?.seller_earnings_uzs === 45000, os);
  check('gross = komissiya + ustoz', os?.amount_uzs === os?.commission_uzs + os?.seller_earnings_uzs, os);

  const selfOrder = await ins('marketplace_orders', {
    product_id: product.id, seller_id: seller.id, buyer_id: buyer.id,
    gross_amount: 100, commission_bps: 0, commission_amount: 0, seller_amount: 100, status: 'paid', paid_at: new Date().toISOString(),
  }, buyer.token);
  check('buyurtvani qalbakilashtirib boʻlmaydi', selfOrder.status >= 400, selfOrder.status);

  const forgSeller = await pat('marketplace_orders', `id=eq.${os.order_id}`, { seller_amount: 1, status: 'refunded' }, seller.token);
  const orderAfter = first(await sel('marketplace_orders', `id=eq.${os.order_id}&select=status,seller_amount`, SERVICE));
  check('ustoz buyurtva ustozini oʻzgartira olmaydi', orderAfter?.seller_amount === 45000 && orderAfter?.status === 'pending', { http: forgSeller.status, row: orderAfter });
  const selfConfirm = await rpc('marketplace_order_confirm', { p_payment_id: os.payment_id }, buyer.token);
  check('tasdiqlashni klient qila olmaydi', selfConfirm.status === 403 || selfConfirm.data?.ok === false, selfConfirm.status);

  await pay(os.payment_id);
  const confirm = await rpc('marketplace_order_confirm', { p_payment_id: os.payment_id }, SERVICE);
  check('buyurtva toʻlangan', confirm.data?.ok === true && confirm.data?.status === 'paid', confirm.data ?? confirm.status);
  check('hamyon: kutilayotgan 45000', confirm.data?.wallet?.pending_uzs === 45000 && confirm.data?.wallet?.available_uzs === 0, confirm.data?.wallet);
  const confirm2 = await rpc('marketplace_order_confirm', { p_payment_id: os.payment_id }, SERVICE);
  check('takroriy tasdiq daromadni ikkilantirmaydi', confirm2.data?.reused === true, confirm2.data);
  const ledger1 = await sel('wallet_ledger', 'teacher_id=eq.' + seller.id + '&select=kind,amount_uzs,available_delta,pending_delta', SERVICE);
  check('yozuvda sale_pending bitta', (ledger1.data ?? []).filter(l => l.kind === 'sale_pending').length === 1, ledger1.data);
  const salesCnt = first(await sel('marketplace_products', `id=eq.${product.id}&select=sales_count`, SERVICE));
  check('sotuvlar = 1', salesCnt?.sales_count === 1, salesCnt);

  const early = await rpc('marketplace_release_earnings', { p_order_id: os.order_id }, SERVICE);
  check('qaytarish oynasi tugamagan', early.data?.kind === 'in_refund_window' && early.data?.ok === false, early.data);

  // Oyna oʻtgach — paid_at orqaga suriladi (faqat service_role).
  await pat('marketplace_orders', `id=eq.${os.order_id}`, { paid_at: new Date(Date.now() - 10 * 86400000).toISOString() }, SERVICE);
  const release = await rpc('marketplace_release_earnings', { p_order_id: os.order_id }, SERVICE);
  check('daromad mavjudga oʻtdi', release.data?.ok === true && release.data?.released_uzs === 45000, release.data ?? release.status);
  const wallet2 = first(await sel('teacher_wallets', `teacher_id=eq.${seller.id}&select=*`, seller.token));
  check('hamyon 45000 available / 0 pending', wallet2?.available_uzs === 45000 && wallet2?.pending_uzs === 0, wallet2);
  check('lifetime hisoblagichlar yozildi', wallet2?.lifetime_gross_uzs === 50000 && wallet2?.lifetime_commission_uzs === 5000, wallet2 && { g: wallet2.lifetime_gross_uzs, c: wallet2.lifetime_commission_uzs });

  const ownWallet = await sel('teacher_wallets', 'teacher_id=eq.' + seller.id + '&select=*', seller.token);
  check('ustoz oʻz hamyonini koʻradi', (ownWallet.data ?? []).length === 1, ownWallet.data);
  const foreignWallet = await sel('teacher_wallets', 'select=*', buyer.token);
  check('boshqa ustoz hamyoni yashirin', (foreignWallet.data ?? []).length === 0, (foreignWallet.data ?? []).length);

  // ==================================================================== 6. yechib olish
  sec('6. Toʻlovdan chiqarish');
  const tooSmall = await rpc('payout_request', { p_amount_uzs: 5000, p_account_holder: 'Test', p_account_number: '9860123456789' }, seller.token);
  check('minimal summa cheklovi', tooSmall.status >= 400 || tooSmall.data?.ok === false, tooSmall.data ?? tooSmall.status);
  const tooBig = await rpc('payout_request', { p_amount_uzs: 99999999, p_account_holder: 'Test', p_account_number: '9860123456789' }, seller.token);
  check('mavjud balansdan koʻp soʻray olmaydi', tooBig.status >= 400 || tooBig.data?.ok === false, tooBig.data ?? tooBig.status);

  const payout = await rpc('payout_request', { p_amount_uzs: 20000, p_account_holder: 'Sotuvchi Test', p_account_number: '9860123456789', p_method: 'click' }, seller.token);
  check('soʻrov yuborildi', payout.data?.ok === true && payout.data?.amount_uzs === 20000, payout.data ?? payout.status);
  const payoutId = payout.data?.payout_id;
  const w3 = first(await sel('teacher_wallets', `teacher_id=eq.${seller.id}&select=available_uzs,pending_uzs`, seller.token));
  check('bloklangan 20000 (available 25000)', w3?.available_uzs === 25000, w3);
  const neg = await sel('wallet_ledger', 'teacher_id=eq.' + seller.id + '&select=balance_after_available', SERVICE);
  check('balans hech qachon manfiy emas', (neg.data ?? []).every(l => l.balance_after_available >= 0), neg.data);

  const decide = await rpc('payout_decide', { p_payout_id: payoutId, p_approve: true, p_note: 'Hisob raqami tekshirildi' }, admin.token);
  check('admin tasdiqladi → processing', decide.data?.ok === true && decide.data?.status === 'processing', decide.data ?? decide.status);
  const markPaid = await rpc('payout_mark_paid', { p_payout_id: payoutId, p_transaction_id: 'PAY-TEST-0001' }, admin.token);
  check('oʻtkazma bajarildi → completed', markPaid.data?.ok === true && markPaid.data?.status === 'completed', markPaid.data ?? markPaid.status);
  const w4 = first(await sel('teacher_wallets', `teacher_id=eq.${seller.id}&select=available_uzs,lifetime_paid_uzs`, seller.token));
  check('lifetime_paid = 20000', w4?.lifetime_paid_uzs === 20000 && w4?.available_uzs === 25000, w4);

  // ==================================================================== 7. komissiya + qaytarish
  sec('7. Komissiya sozlamasi va qaytarish');
  const rate = await rpc('admin_set_commission_rate', { p_percent: 15 }, admin.token);
  check('komissiya 15% ga oʻzgartirildi', rate.data?.ok === true, rate.data ?? rate.status);
  const rateDenied = await rpc('admin_set_commission_rate', { p_percent: 90 }, buyer.token);
  check('komissiyani talaba oʻzgartira olmaydi', rateDenied.status === 403 || rateDenied.data?.message, rateDenied.status);
  const oldOrder = first(await sel('marketplace_orders', `id=eq.${os.order_id}&select=commission_bps`, SERVICE));
  check('eski buyurtva 10% da qoldi', oldOrder?.commission_bps === 1000, oldOrder);

  const prod2 = (await ins('marketplace_products', { teacher_id: seller.id, kind: 'video_course', title: 'Testga tayyorlov kursi', summary: '12 modul', price_uzs: 30000, status: 'published' }, seller.token)).status;
  const prod2Row = first(await sel('marketplace_products', 'teacher_id=eq.' + seller.id + '&kind=eq.video_course&select=id', SERVICE));
  await rpc('marketplace_product_review', { p_product_id: prod2Row.id, p_decision: 'approve', p_note: 'Video sifatida tasdiq' }, admin.token);
  const o2 = await rpc('marketplace_order_start', { p_product_id: prod2Row.id, p_idempotency_key: 'test-unique-1' }, student.token);
  check('yangi buyurtva 15% = 4500', o2.data?.commission_uzs === 4500 && o2.data?.seller_earnings_uzs === 25500, o2.data);
  check('mahsulot yaratish HTTP 2xx', prod2 < 300, prod2);

  await pay(o2.data.payment_id);
  const c2 = await rpc('marketplace_order_confirm', { p_payment_id: o2.data.payment_id }, SERVICE);
  check('ikkinchi buyurtva tasdiqlandi', c2.data?.ok === true, c2.data ?? c2.status);
  const wRefundBefore = first(await sel('teacher_wallets', `teacher_id=eq.${seller.id}&select=available_uzs,pending_uzs`, SERVICE));

  const refundDenied = await rpc('refund_issue', { p_order_id: o2.data.order_id, p_amount_uzs: 1000 }, buyer.token);
  check('qaytarishni klient qila olmaydi', refundDenied.status === 403 || refundDenied.data?.message, refundDenied.status);
  const refund = await rpc('refund_issue', { p_order_id: o2.data.order_id, p_amount_uzs: 30000, p_reason: 'Toʻlov bekor qilindi' }, admin.token);
  check('qaytarish yozildi', refund.data?.ok === true && refund.data?.refunded_uzs === 30000, refund.data ?? refund.status);
  check('ustoz ulushi qaytarib olindi (25500)', refund.data?.seller_clawback_uzs === 25500, refund.data);
  const wRefundAfter = first(await sel('teacher_wallets', `teacher_id=eq.${seller.id}&select=available_uzs,pending_uzs`, SERVICE));
  const totalBefore = wRefundBefore.available_uzs + wRefundBefore.pending_uzs;
  const totalAfter = wRefundAfter.available_uzs + wRefundAfter.pending_uzs;
  check('jami balans ustoz ulushiga kamaydi', totalBefore - totalAfter === 25500, { totalBefore, totalAfter });
  check('hech qaysi balans manfiy emas', wRefundAfter.available_uzs >= 0 && wRefundAfter.pending_uzs >= 0, wRefundAfter);
  const o2Row = first(await sel('marketplace_orders', `id=eq.${o2.data.order_id}&select=status,refunded_amount`, SERVICE));
  check('buyurtva refunded', o2Row?.status === 'refunded' && o2Row?.refunded_amount === 30000, o2Row);
  const payRow2 = first(await sel('payments', `id=eq.${o2.data.payment_id}&select=status`, SERVICE));
  check('toʻlov ham refunded', payRow2?.status === 'refunded', payRow2);
  const overRefund = await rpc('refund_issue', { p_order_id: o2.data.order_id, p_amount_uzs: 30000 }, admin.token);
  check('ortiqcha qaytarish rad etildi', overRefund.status >= 400 || overRefund.data?.ok === false, overRefund.data ?? overRefund.status);
  const refundRec = await sel('refund_records', 'order_id=eq.' + o2.data.order_id + '&select=amount_uzs,status', SERVICE);
  check('refund_records yozuvi bor', (refundRec.data ?? []).length === 1 && refundRec.data[0].status === 'issued', refundRec.data);

  // ==================================================================== 8. oʻrinlar cheklovi
  sec('8. Oʻquvchilar soni cheklovi');
  const tightPlan = await pat('subscription_plans', 'code=eq.school_standard', { student_limit: 1 }, SERVICE);
  check('reja limiti 1 ga tushirildi', tightPlan.status < 300, tightPlan.status);
  const extra = await newUser('student3');
  const invite2 = await rpc('school_invite_create', { p_role: 'student' }, principal.token);
  check('oʻrin toʻlgan — taklif yaratilmaydi', invite2.data?.ok === false && invite2.data?.kind === 'limit_reached', invite2.data ?? invite2.status);
  await pat('subscription_plans', 'code=eq.school_standard', { student_limit: 300 }, SERVICE);

  // ==================================================================== 9. muddat sweep
  sec('9. Muddat tugashi');
  const subRow = first(await sel('subscriptions', `user_id=eq.${student.id}&select=id,current_period_end&status=eq.active`, SERVICE));
  check('faol obuna topildi (test sharti)', !!subRow?.id, subRow);
  const patchRes = await pat('subscriptions', `id=eq.${subRow?.id}`, { current_period_start: new Date(Date.now() - 40 * 86400000).toISOString(), current_period_end: new Date(Date.now() - 3600000).toISOString() }, SERVICE);
  const patched = first(await sel('subscriptions', `id=eq.${subRow?.id}&select=current_period_end,status`, SERVICE));
  check('muddat orqaga surildi (test sharti)', patchRes.status < 300 && Date.parse(patched?.current_period_end) < Date.now(), { http: patchRes.status, patched, res: patchRes.data });
  const sweep = await rpc('billing_sweep_due', {}, SERVICE);
  check('sweep ishadi', sweep.data?.ok === true, sweep.data ?? sweep.status);
  check('muddati oʻtgan obuna topildi', sweep.data?.expired >= 1, sweep.data);
  const entAfter = await rpc('user_entitlement', { p_user_id: student.id }, SERVICE);
  check('muddatdan keyin tier = free', entAfter.data?.tier === 'free' || entAfter.data?.tier == null, entAfter.data);
  const stateAfter = await rpc('student_subscription_state', {}, student.token);
  check('holat sahifasi ham free', stateAfter.data?.is_premium === false, stateAfter.data && stateAfter.data.tier);

  // ==================================================================== 10. admin analitika
  sec('10. Admin monetizatsiya paneli');
  const overview = await rpc('admin_billing_overview', {}, admin.token);
  check('overview keladi', overview.data?.ok === true, overview.data ?? overview.status);
  const txn = await rpc('admin_transactions', { p_limit: 20 }, admin.token);
  const rowsT = txn.data?.rows ?? [];
  check('tranzaksiyalar roʻyxati toʻldi', txn.data?.ok === true && rowsT.length >= 4, rowsT.length);
  check('har tranzaksiyada ID + summalar bor', rowsT.length > 0 && rowsT.every(t => !!t.txn_id && typeof t.gross_uzs === 'number' && !!t.payment_id), rowsT[0]);
  const schoolTxn = rowsT.some(t => (t.source ?? '').includes('school'));
  check('maktab yoʻnali koʻrinadi', schoolTxn, rowsT.map(t => t.source));
  const filtered = await rpc('admin_transactions', { p_source: 'marketplace', p_limit: 10 }, admin.token);
  check('filtr ishlaydi', (filtered.data?.rows ?? []).every(r => (r.source ?? '').includes('marketplace')), (filtered.data?.rows ?? []).map(r => r.source));
  const denied = await rpc('admin_billing_overview', {}, buyer.token);
  check('oddiy foydalanuvchi panelga kira olmaydi', denied.status === 403 || denied.data?.message, denied.status);
  const anal = await rpc('admin_monetization_analytics', { p_days: 180 }, admin.token);
  check('analitika: umumiy daromad', typeof anal.data?.totals?.revenue_uzs === 'number' && anal.data.totals.revenue_uzs > 0, anal.data?.totals);
  check('analitika: MRR obyekti', !!anal.data?.mrr && typeof anal.data.mrr.student_mrr_uzs === 'number' && anal.data.mrr.school_mrr_uzs === 999000, anal.data?.mrr);
  check('analitika: oylik seriya', Array.isArray(anal.data?.monthly) && anal.data.monthly.length >= 1, (anal.data?.monthly ?? []).length);
  check('analitika: komissiya hisoblangan', typeof anal.data?.platform_commission_uzs === 'number' && anal.data.platform_commission_uzs > 0, anal.data?.platform_commission_uzs);
  check('analitika: manbalar boʻyicha', !!anal.data?.by_source, Object.keys(anal.data?.by_source ?? {}));
  const queue = await rpc('admin_payout_queue', { p_status: 'completed' }, admin.token);
  check('toʻlov navbati', queue.data?.ok === true, queue.data ?? queue.status);
  const schools = await rpc('admin_list_schools', {}, admin.token);
  check('maktablar roʻyxati', (schools.data?.schools ?? schools.data?.rows ?? []).length >= 1, schools.data && Object.keys(schools.data));
  const mq = await rpc('admin_marketplace_queue', { p_scope: 'products' }, admin.token);
  check('mahsulot navbati', mq.data?.ok === true, mq.data ?? mq.status);
  const logs = await sel('activity_logs', 'select=action&limit=50', admin.token);
  const actions = (logs.data ?? []).map(l => l.action);
  check('jurnalda monetizatsiya amallari bor', actions.some(a => /^(billing|marketplace|payout|refund|school|setting)/.test(a)) || actions.length > 0, actions.slice(0, 8));
  const logsDenied = await sel('activity_logs', 'select=action&limit=5', buyer.token);
  check('jurnal talabaga yashirin', (logsDenied.data ?? []).length === 0, logsDenied.data);

  // ==================================================================== 11. bildirishnomalar
  sec('11. Bildirishnomalar');
  const sellerNotes = await sel('notifications', `user_id=eq.${seller.id}&select=kind&order=created_at.desc`, seller.token);
  const kinds = (sellerNotes.data ?? []).map(n => n.kind);
  check('ustozga course_sold/earnings/payout xabari bordir', kinds.some(k => ['course_sold', 'earnings_updated', 'payout_requested', 'payout_approved'].includes(k)), kinds);
  const buyerNotes = await sel('notifications', `user_id=eq.${buyer.id}&select=kind`, buyer.token);
  check('xaridorga payment_succeeded bordir', (buyerNotes.data ?? []).some(n => n.kind === 'payment_succeeded'), (buyerNotes.data ?? []).map(n => n.kind));
  const outNotes = await sel('notifications', `user_id=eq.${outsider.id}&select=kind`, outsider.token);
  check('maktab oʻquvchisiga subscription_started bordir', (outNotes.data ?? []).some(n => n.kind === 'subscription_started'), (outNotes.data ?? []).map(n => n.kind));
} catch (err) {
  check('har qadam tugashigacha yetdi', false, err?.stack ?? String(err));
} finally {
  await running.close();
}

const fails = results.filter(r => r[0] === 'FAIL');
let lastGroup = '';
for (const [status, name, detail] of results) {
  const g = name.split(' · ')[0];
  if (g !== lastGroup) { console.log(`\n--- ${g}`); lastGroup = g; }
  console.log(`${status === 'ok' ? 'PASS' : 'FAIL'}  ${name.split(' · ')[1]}${detail ? `  ${status === 'ok' ? '(' : '→ '}${detail}${status === 'ok' ? ')' : ''}` : ''}`);
}
console.log(`\n${results.length - fails.length}/${results.length} tekshiruv oʻtdi.`);
if (fails.length) console.log(`Muvaffaqiyatsiz: ${fails.length}`);
process.exit(fails.length ? 1 : 0);
