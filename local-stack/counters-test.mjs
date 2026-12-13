/**
 * `landing_counters()` — landing «jonli» sanog'i testi.
 *
 * Ikki narsani sinaydi:
 *   1. Halollik: anon `profiles` qatorlarini ko'rmaydi (RLS), shuning uchun
 *      klient `count` qilsa 0 chiqardi — son NOTO'G'RI. Agregat funksiya esa
 *      haqiqiy sonni beradi va faqat yig'indilarni tashqariga chiqaradi.
 *   2. Xavfsizlik: javobda hech qanday shaxsiy maydon (id, email, full_name,
 *      phone, user_id) bo'lmasligi kerak.
 *
 * Jonli bazaga TEGMAYDI — alohida katalogda yangi baza yaratiladi:
 *   rm -rf local-stack/pgdata-ctest && KELESHEK_PGDATA=local-stack/pgdata-ctest node local-stack/counters-test.mjs
 */
process.env.KELESHEK_PGDATA ??= 'local-stack/pgdata-ctest';
const PORT = Number(process.env.KELESHEK_COUNTERS_PORT ?? 54399);

const results = [];
let group = '';
const sec = name => { group = name; };
const show = v => (typeof v === 'string' ? v : JSON.stringify(v));
const check = (name, cond, detail = '') => {
  results.push([cond ? 'ok' : 'FAIL', `${group} · ${name}`, show(detail ?? '').slice(0, 400)]);
  return cond;
};

const { startStack } = await import('./server.mjs');
const running = await startStack({ port: PORT, quiet: true });
const BASE = `http://127.0.0.1:${PORT}`;
const ANON = running.secret.anonKey;
const SERVICE = running.secret.serviceRoleKey;

async function req(method, path, { token, body } = {}) {
  const headers = { 'Content-Type': 'application/json', apikey: ANON };
  if (token) headers.Authorization = `Bearer ${token}`;
  const r = await fetch(BASE + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const text = await r.text();
  let data;
  try { data = JSON.parse(text); } catch { data = text; }
  return { status: r.status, data };
}
const rpc = (fn, args, token) => req('POST', `/rest/v1/rpc/${fn}`, { token, body: args ?? {} });
const sel = (table, query, token) => req('GET', `/rest/v1/${table}?${query}`, { token });

const ALLOWED_KEYS = new Set([
  'registered_total', 'registered_today', 'registered_week', 'students', 'teachers',
  'tests_completed', 'roadmaps_created', 'courses_published',
  'recent_signup_times', 'last_signup_at', 'generated_at',
]);

try {
  // ============================ 1. Avval bir hisob: RLS uni anon'dan yashiradi
  sec('1. RLS — anon qatorlarni koʻrmaydi (klient count notoʻgʻri boʻlardi)');
  const email = `counters-${Date.now()}@test.local`;
  const up = await req('POST', '/auth/v1/signup', { token: ANON, body: { email, password: 'Test-1234-5678' } });
  check('yangi hisob yaratildi', !!up.data?.access_token, up.status);
  const anonRows = await sel('profiles', 'select=id,full_name&limit=10', ANON);
  check('anon profiles qatorlarini koʻrmaydi', Array.isArray(anonRows.data) && anonRows.data.length === 0, anonRows.data);
  const svcRows = await sel('profiles', 'select=id,full_name&limit=10', SERVICE);
  check('service rol qatorni koʻradi (RLS boʻsh emas)', (svcRows.data ?? []).length === 1, (svcRows.data ?? []).length);

  // ================================================== 2. Agregat funksiya (anon)
  sec('2. landing_counters — anon uchun ochiq agregat');
  const c0 = await rpc('landing_counters', {}, ANON);
  const d0 = c0.data ?? {};
  check('anon chaqirish 200', c0.status === 200, c0.status);
  check('sonlar kelindi', typeof d0.registered_total === 'number', d0);
  check(
    'faqat ruxsat etilgan maydonlar chiqdi (PII yoʻq)',
    Object.keys(d0).every(k => ALLOWED_KEYS.has(k)),
    Object.keys(d0),
  );
  check(
    'hech qanday shaxsiy kalit nomga oʻxshamaydi',
    !Object.keys(d0).some(k => /email|phone|full_name|user_id|^\d+$/.test(k)),
    Object.keys(d0),
  );
  check('roʻyxatdagi haqiqiy son — 0 emas', d0.registered_total === 1, d0.registered_total);

  // ============================================ 3. Yangi foydalanuvchi — son oʻsadi
  sec('3. Ikkinchi roʻyxatdan oʻtish sanogʻini oʻzgartiradi');
  const up2 = await req('POST', '/auth/v1/signup', { token: ANON, body: { email: `counters2-${Date.now()}@test.local`, password: 'Test-1234-5678' } });
  check('ikkinchi hisob yaratildi', !!up2.data?.access_token, up2.status);
  const c1 = await rpc('landing_counters', {}, ANON);
  const d1 = c1.data ?? {};
  check('registered_total 2 ga oʻsdi', d1.registered_total === 2, d1.registered_total);
  check('registered_today ham 2', d1.registered_today === 2, d1.registered_today);
  check('registered_week 2', d1.registered_week === 2, d1.registered_week);
  check(
    'soʻnggi roʻyxat vaqti JavaScript parse qila oladi',
    Number.isFinite(Date.parse(String(d1.last_signup_at ?? ''))),
    d1.last_signup_at,
  );
  check(
    'oxirgi yozuv 2 daqiqadan yangi',
    Date.now() - Date.parse(String(d1.last_signup_at ?? 0)) < 120_000,
    d1.last_signup_at,
  );
  check('recent_signup_times ≤ 5 ta', Array.isArray(d1.recent_signup_times) && d1.recent_signup_times.length <= 5, d1.recent_signup_times);
  check('barcha vaqtlar parse boʻladi', (d1.recent_signup_times ?? []).every(s => Number.isFinite(Date.parse(s))), d1.recent_signup_times);
  check('generated_at parse boʻladi', Number.isFinite(Date.parse(String(d1.generated_at ?? ''))), d1.generated_at);

  // ================================== 4. Service rol bilan sanov — bir xil sonmi
  sec('4. Bazadagi haqiqiy qatorlar bilan moslik');
  const all = await sel('profiles', 'select=id,is_active,role&limit=200', SERVICE);
  const rows = Array.isArray(all.data) ? all.data : [];
  const active = rows.filter(r => r.is_active !== false);
  check('anon agregat = service rol sanovi', d1.registered_total === active.length, { agg: d1.registered_total, db: active.length });
  check(
    'oʻquvchi/ustoz boʻlinishi yigʻindidan oshmaydi',
    (d1.students ?? 0) + (d1.teachers ?? 0) <= d1.registered_total,
    { students: d1.students, teachers: d1.teachers },
  );

  // ==================================== 5. Funksiya PII qaytarmasligi (mustahkam)
  sec('5. Javob matnida shaxsiy maʼlumot yoʻq');
  const raw = JSON.stringify(d1);
  check('email manzili javobga kirmadi', !raw.includes('@test.local'), raw.slice(0, 200));
  check('uuid javobda yoʻq', !/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i.test(raw), raw.slice(0, 200));
} finally {
  await running.close();
}

const failed = results.filter(([s]) => s === 'FAIL');
for (const [s, n, d] of results) {
  if (s === 'FAIL') console.log(`FAIL  ${n}${d ? ` → ${d}` : ''}`);
}
console.log(`\n${results.length - failed.length}/${results.length} tekshiruv oʻtdi.`);
process.exit(failed.length ? 1 : 0);
