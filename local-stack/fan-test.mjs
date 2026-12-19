/**
 * Fan ↔ kurs ko'prigi testi (`20261219180000_career_course_bridge.sql`).
 *
 * Uch narsa sinanadi:
 *   1. `fan_key()` CASE ro'yxati — PROD so'z boyligi qat'iy. Sinom qatori
 *      o'zgarsa (masalan «Biznes» endi «iqtisodiyot» bo'lmasa) kasb→kurs
 *      zanjiri jim-jit uziladi: talaba «kurs yo'q» deb o'ylaydi.
 *   2. Apostrof tartibi: `ʻ ʼ ‘ ’ ` ´` belgilari bo'shliqqa aylanmasligi shart
 *      («o'zbek» → «uzbek», «o zbek» EMBAS).
 *   3. Trigger + RLS + grant qulfi — ENG XAVFLI qism. `sync_course_fans()`
 *      `courses` yozuvini ALOHIDA rol (authenticated) bajarilganda ham buzmasligi
 *      kerak: ustoz kurs kategoriyasini tahrirlasa va trigger rad etilsa,
 *      butun PATCH 403 bilan qaytadi (mahsulot xatosi, test xatosi emas).
 *
 * Lokal shim `SET ROLE` orqali rolma-rol RLS'ni taqlid qiladi, shuning uchun
 * bu yerda o'lchanadigan 403 PROD'da ham 403.
 *
 * Jonli bazaga TEGMAYDI — alohida katalogda yangi baza:
 *   npm run db:fans:test
 */
process.env.KELESHEK_PGDATA ??= 'local-stack/pgdata-fantest';
const PORT = Number(process.env.KELESHEK_FAN_PORT ?? 54397);

const results = [];
let group = '';
const sec = name => { group = name; };
const show = v => (typeof v === 'string' ? v : JSON.stringify(v));
const check = (name, cond, detail = '') => {
  results.push([cond ? 'ok' : 'FAIL', `${group} · ${name}`, show(detail ?? '').slice(0, 300)]);
  return cond;
};

import fs from 'node:fs';

// Alohida katalogda yangi baza: migratsiyalar shu yerda qayta yuguradi.
const DATA_DIR = process.env.KELESHEK_PGDATA;
fs.rmSync(DATA_DIR, { recursive: true, force: true });

const { startStack } = await import('./server.mjs');
const running = await startStack({ port: PORT, dataDir: DATA_DIR, quiet: true });
const BASE = `http://127.0.0.1:${PORT}`;
const ANON = running.secret.anonKey;
const SERVICE = running.secret.serviceRoleKey;

async function req(method, table, { token, body, query } = {}) {
  const t = token ?? ANON;
  const res = await fetch(`${BASE}/rest/v1/${table}${query ? `?${query}` : ''}`, {
    method,
    headers: {
      apikey: t,
      authorization: `Bearer ${t}`,
      'content-type': 'application/json',
      prefer: 'return=representation',
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  let data = null;
  try {
    data = JSON.parse(text);
  } catch {
    /* bo'sh javob */
  }
  return { status: res.status, data, text };
}
const sql = (q, params) => running.stack.query(q, params);
const rows = async (q, params) => (await sql(q, params)).rows;

try {
  // ============================================ 1. kanonik kalitlar (so'z boyligi)
  sec('fan_key kalitlari');
  const cases = [
    ['Dasturlash', 'informatika'],
    ['Informatika', 'informatika'],
    ["O'zbek tili va adabiyoti", 'ana-tili'],
    ['Oʻzbek tili va adabiyoti', 'ana-tili'],
    ['Ona tili va adabiyoti', 'ana-tili'],
    ['Ona tili', 'ana-tili'],
    ['Adabiyot', 'ana-tili'],
    ['Qoraqalpoq tili va adabiyoti', 'ana-tili'],
    ["Tasviriy san'at", 'tasviriy-sanat'],
    ['Kasbiy (ijodiy imtihon)', 'kasbiy-imtihon'],
    ['Huquqshunoslik fanlari', 'huquq'],
    ['Biznes', 'iqtisodiyot'],
    ['Iqtisodiyot', 'iqtisodiyot'],
    ['Ingliz tili', 'ingliz-tili'],
    ['Chet tili', 'chet-tili'],
    ['Matematika', 'matematika'],
    ['Boshqa', ''],
    ['  Matematika  ', 'matematika'],
  ];
  for (const [raw, key] of cases) {
    const r = await rows('SELECT public.fan_key($1) AS k', [raw]);
    check(`fan_key(${JSON.stringify(raw)})`, r[0].k === key, { old: r[0].k, expected: key });
  }
  // PROD'da «boshqa» kaliti bo'lmasligi shart: aksi holda har qanday kurs
  // har qanday kasbga chiqib qoladi.
  const leaked = await rows("SELECT count(*)::int AS n FROM public.course_fans WHERE fan_key = ''");
  check('bo\'sh kalit yozilmaydi', leaked[0].n === 0, leaked[0]);

  sec('apostrof tartibi');
  const apos = (await rows("SELECT public.fan_key('oʻzbek') AS a, public.fan_key('sanʼat') AS b, public.fan_key('qor`aqalpoq') AS c"))[0];
  check("apostrof bo'shliqqa aylanmaydi",
    apos.a === 'ozbek' && apos.b === 'sanat' && apos.c === 'qoraqalpoq', apos);
  // Zamonaviy imlo (U+02BB/U+02BC) CASE shobiga tushishi shart — aks holda
  // «Oʻzbek tili va adabiyoti» kursi kalat kalit bilan `ana-tili` kasblariga
  // hech qachon chiqmaydi.
  const modern = (await rows(
    "SELECT public.fan_key('Oʻzbek tili va adabiyoti') AS a, public.fan_key('Tasviriy sanʼat') AS b"))[0];
  check("zamonaviy imlo CASE ga tushadi", modern.a === 'ana-tili' && modern.b === 'tasviriy-sanat', modern);

  // ==================================================== 2. ustoz + kurs fixture
  sec('course_fans trigger');
  const email = `fan-${Date.now()}@test.local`;
  const signup = await fetch(`${BASE}/auth/v1/signup`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', apikey: ANON },
    body: JSON.stringify({ email, password: 'Test-1234-5678' }),
  }).then(async r => ({ status: r.status, data: await r.json().catch(() => null) }));
  check('ustoz hisobi yaratildi', !!signup.data?.access_token, signup.status);
  const teacherToken = signup.data?.access_token ?? ANON;
  const teacherId = (await rows('SELECT id FROM public.profiles ORDER BY created_at DESC LIMIT 1'))[0]?.id;
  check('profil qatori paydo bo\'ldi', !!teacherId, teacherId);

  const mkCourse = async (title, category) => {
    const r = await rows(
      `INSERT INTO public.courses (title, description, category, status, teacher_id, price, is_free)
       VALUES ($1, 'fan testi', $2, 'draft', $3, 0, true) RETURNING id`,
      [title, category, teacherId],
    );
    return r[0].id;
  };
  const csDev = await mkCourse('Fan testi — dasturlash', 'Dasturlash');
  const csOther = await mkCourse('Fan testi — boshqa', 'Boshqa');
  const linked = await rows('SELECT fan_key FROM public.course_fans WHERE course_id = $1', [csDev]);
  check('kategoriya avto-kalitga bog\'landi', linked.map(r => r.fan_key).join() === 'informatika', linked);
  const free = await rows('SELECT count(*)::int AS n FROM public.course_fans WHERE course_id = $1', [csOther]);
  check('«Boshqa» bog\'lanmadi', free[0].n === 0, free[0]);

  const after = await rows(
    "UPDATE public.courses SET category = 'Biznes' WHERE id = $1 RETURNING id", [csDev]);
  const keys = await rows('SELECT fan_key FROM public.course_fans WHERE course_id = $1 ORDER BY fan_key', [csDev]);
  check("kategoriya o'zgarsa eski kalit qoladi (tarix saqlanadi)",
    after.length === 1 && keys.map(r => r.fan_key).join() === 'informatika,iqtisodiyot',
    keys.map(r => r.fan_key));

  // —— Xavfli yo'l: ustoz (authenticated, admin EMBAS) o'z kursini REST orqali
  //    tahrirlaydi. Trigger uning nomidan ishga tushadi.
  sec('ustoz PATCH — trigger roli');
  const patch = await req('PATCH', 'courses', {
    token: teacherToken,
    query: `id=eq.${csDev}`,
    body: { category: 'Informatika' },
  });
  const keysAfterPatch = await rows('SELECT fan_key FROM public.course_fans WHERE course_id = $1 ORDER BY fan_key', [csDev]);
  check('ustoz kategoriyani o\'zgartira oldi', patch.status < 400, { status: patch.status, body: patch.text.slice(0, 160) });
  check('yangi kalit qo\'shildi', keysAfterPatch.map(r => r.fan_key).includes('informatika'), keysAfterPatch.map(r => r.fan_key));

  // ============================================ 3. kasb → kurs zanjiri (GENERATED)
  sec('kasb → kurs zanjiri');
  const career = (await rows(
    `INSERT INTO public.careers (slug, name, description)
     VALUES ('fan-testi-kasbi', 'Fan testi kasbi', 'test') RETURNING id`))[0];
  await sql(
    `INSERT INTO public.career_subjects (career_id, subject, importance)
     VALUES ($1, 'Dasturlash', 'asosiy'), ($1, 'Ona tili', 'o''rta')`, [career.id]);
  const csKeys = await rows('SELECT fan_key FROM public.career_subjects WHERE career_id = $1 ORDER BY fan_key', [career.id]);
  check('career_subjects.fan_key hisoblandi', csKeys.map(r => r.fan_key).join() === 'ana-tili,informatika', csKeys);
  const hit = await rows(
    `SELECT cf.course_id FROM public.career_subjects cs
       JOIN public.course_fans cf ON cf.fan_key = cs.fan_key
      WHERE cs.career_id = $1 AND cf.course_id <> $2`, [career.id, csOther]);
  check('kasb kursga yetib boradi', hit.length === 1 && hit[0].course_id === csDev, hit);
  const gen = await rows(
    `SELECT column_name, is_generated FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'study_directions'
        AND column_name IN ('fan1_key','fan2_key')`);
  check('study_directions kalit ustunlari GENERATED',
    gen.length === 2 && gen.every(r => r.is_generated === 'ALWAYS'), gen);

  // ================================================== 4. RLS + grant (mehmon)
  sec('RLS va grant');
  const anonRead = await req('GET', 'course_fans', { query: 'select=course_id,fan_key&limit=50' });
  check('mehmon course_fans o\'qiydi', anonRead.status === 200 && (anonRead.data ?? []).length > 0,
    { status: anonRead.status, n: Array.isArray(anonRead.data) ? anonRead.data.length : anonRead.text });
  const anonWrite = await req('POST', 'course_fans', {
    body: { course_id: csDev, fan_key: 'matematika', source: 'manual' },
  });
  check('mehmon yozolmaydi', anonWrite.status >= 400, { status: anonWrite.status, body: anonWrite.text.slice(0, 160) });
  const teacherWrite = await req('POST', 'course_fans', {
    token: teacherToken,
    body: { course_id: csDev, fan_key: 'matematika', source: 'manual' },
  });
  check('ustoz (admin emas) ham yozolmaydi', teacherWrite.status >= 400,
    { status: teacherWrite.status, body: teacherWrite.text.slice(0, 160) });
  const rpc = await req('POST', 'rpc/fan_key', { body: { raw: 'Biznes' } });
  check('mehmon fan_key() chaqira olmaydi', rpc.status >= 400, { status: rpc.status, body: rpc.text.slice(0, 160) });
  const privs = (await rows(
    `SELECT has_function_privilege('anon','public.fan_key(text)','EXECUTE') AS a,
            has_function_privilege('authenticated','public.fan_key(text)','EXECUTE') AS f,
            has_function_privilege('authenticated','public.sync_course_fans()','EXECUTE') AS t`))[0];
  check('fan_key mehmonga yopiq', privs.a === false, privs);
  check('trigger funksiyasi authenticated uchun OCHIQ (aks holda PATCH 403)',
    privs.t === true, privs);
} finally {
  await running.close().catch(() => {});
  const fails = results.filter(r => r[0] === 'FAIL');
  results.forEach(r => console.log(`${r[0].padEnd(4)} ${r[1]}${r[0] === 'FAIL' && r[2] ? '  → ' + r[2] : ''}`));
  console.log(`\n${results.length - fails.length}/${results.length} oʻtdi`);
  process.exitCode = fails.length ? 1 : 0;
}
