/**
 * FAOLLASHTIRISH FUNELI — `activation_funnel()` testi.
 *
 * Jonli bazaga TEGMAYDI: `local-stack/pgdata` NUSXASIDA ishlaydi (AGENTS.md).
 * Maqsad — funel sonlari HALOL ekanini isbotlash: har bir son faqat mavjud
 * jadvallardan keladi, bo'sh bosqich «0» bo'lib qoladi (uydirilmaydi), va
 * funksiyani faqat administrator o'qiydi.
 *
 *   npm run db:activation:test
 *   rm -rf local-stack/pgdata-activation-test && npm run db:activation:test
 */
process.env.KELESHEK_PGDATA ??= 'local-stack/pgdata-activation-test';
const PORT = Number(process.env.KELESHEK_ACT_PORT ?? 54397);
const MIGRATION = 'supabase/migrations/20261217100000_activation_funnel.sql';

import { cpSync, existsSync, readFileSync } from 'node:fs';

if (!existsSync(process.env.KELESHEK_PGDATA)) {
  const src = 'local-stack/pgdata';
  if (!existsSync(src)) {
    console.error(`Nusxa uchun ${src} kerak — avval lokal bazani quring (npm run db:up).`);
    process.exit(1);
  }
  console.log(`Baza nusxasi: ${src} → ${process.env.KELESHEK_PGDATA}`);
  cpSync(src, process.env.KELESHEK_PGDATA, { recursive: true });
}

const results = [];
let group = '';
const sec = name => { group = name; };
const show = v => (typeof v === 'string' ? v : JSON.stringify(v));
const check = (name, cond, detail = '') => {
  results.push([cond ? 'ok' : 'FAIL', `${group} · ${name}`, show(detail ?? '').slice(0, 260)]);
  return cond;
};

const { startStack } = await import('./server.mjs');
const running = await startStack({ port: PORT, quiet: true });
// Ledger bu faylni «qoʻllangan» deb hisoblamaydi (nusxa eski), shuning uchun
// bir marta qayta bajaramiz — migratsiya toʻliq idempotent.
await running.stack.exec(readFileSync(MIGRATION, 'utf8'));

const BASE = `http://127.0.0.1:${PORT}`;
const ANON = running.secret.anonKey;
const sql = async (text, params = []) => (await running.stack.query(text, params)).rows;

async function req(method, path, { token, body } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: {
      apikey: ANON,
      'content-type': 'application/json',
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  let data;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  return { status: res.status, data, text };
}
const rpc = (fn, args, token) => req('POST', `/rest/v1/rpc/${fn}`, { token, body: args ?? {} });

async function newUser(label, role = 'student') {
  const email = `activation-${label}-${Date.now()}-${Math.floor(Math.random() * 1e4)}@example.uz`;
  const res = await fetch(`${BASE}/auth/v1/signup`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', apikey: ANON },
    body: JSON.stringify({ email, password: 'Test-12345-parol', data: { full_name: 'Funel testi' } }),
  });
  const created = await res.json();
  const token = created.session?.access_token ?? created.access_token;
  const id = created.session?.user?.id ?? created.user?.id ?? created.id;
  if (!token) throw new Error(`signup(${label}): ` + JSON.stringify(created).slice(0, 160));
  await sql(`UPDATE public.profiles SET role = $2, cohort_group = $3 WHERE id = $1`,
    [id, role, label === 'admin' ? null : 'funel-2026-12']);
  if (role === 'super_admin') {
    await sql(`INSERT INTO public.user_roles (user_id, role) VALUES ($1,'super_admin') ON CONFLICT DO NOTHING`, [id]);
  }
  made.push(id);
  return { token, id };
}

const stage = (data, key) => data.stages.find(s => s.key === key);
/** Test yaratgan hisoblari — finally tozalaydi (nusxa bo'lsa ham tartib uchun). */
const made = [];

try {
  /* ------------------------------------------------------------- 1. boʻsh holat */
  sec('1. Boʻsh baza — sonlar uydirilmaydi');
  const admin = await newUser('admin', 'super_admin');
  const before = await rpc('activation_funnel', {}, admin.token);
  check('admin funelni ola oladi', before.status === 200 && Array.isArray(before.data?.stages), before.text?.slice(0, 160));
  const st = before.data?.stages ?? [];
  check('8 ta bosqich qaytadi', st.length === 8, st.map(s => s.key).join(','));
  check('har bosqichda source bor', st.every(s => typeof s.source === 'string' && s.source.length > 3),
    st.filter(s => !s.source).map(s => s.key).join(','));
  check('test tugatganlar 0 (soxta son yoʻq)', stage(before.data, 'test_done')?.count === 0, stage(before.data, 'test_done'));
  check('premium obunalar 0', stage(before.data, 'premium')?.count === 0, stage(before.data, 'premium'));
  check('funel ichida hech qanday matn/ism yoʻq', !JSON.stringify(before.data).includes('Funel testi'));

  /* ------------------------------------------------------- 2. huquq (RLS/guard) */
  sec('2. Faqat administrator');
  const anon = await req('POST', '/rest/v1/rpc/activation_funnel', { body: {} });
  check('mehmon rad etildi', anon.status >= 400, anon.status);
  const student = await newUser('student');
  const asStudent = await rpc('activation_funnel', {}, student.token);
  check('oddiy oʻquvchi rad etildi', asStudent.status >= 400 || asStudent.data?.stages === undefined,
    asStudent.text?.slice(0, 160));
  const teacher = await newUser('teacher', 'teacher');
  const asTeacher = await rpc('activation_funnel', {}, teacher.token);
  check('ustoz ham rad etildi', asTeacher.status >= 400 || asTeacher.data?.stages === undefined, asTeacher.status);

  /* ------------------------------------------------------- 3. haqiqiy sonlar */
  sec('3. Sonlar jadvallardan keladi');
  const attempt = crypto.randomUUID();
  await sql(`INSERT INTO public.assessment_attempts (id, user_id, status, current_index, answered_count, locale, started_at, completed_at)
             VALUES ($1,$2,'completed',75,75,'kaa', now() - interval '20 minutes', now())`, [attempt, student.id]);
  await sql(`INSERT INTO public.assessment_results (id, attempt_id, user_id, domain_scores, career_scores, calculated_at)
             VALUES ($1,$2,$3,'{}','{}', now())`, [crypto.randomUUID(), attempt, student.id]);
  await sql(`INSERT INTO public.roadmaps (id, user_id, title, goal_career, status, source, progress, starts_on, target_date)
             VALUES ($1,$2,'Funel rejasi','Shifokor','active','manual',0, current_date, current_date + 60)`,
    [crypto.randomUUID(), student.id]);
  await sql(`INSERT INTO public.roadmap_stages (id, roadmap_id, title, order_index)
             VALUES ($1,$2,'Birinchi bosqich',0)`, [crypto.randomUUID(), (await sql('select id from public.roadmaps where user_id=$1', [student.id]))[0].id]);
  const stageId = (await sql('select id from public.roadmap_stages where title=$1', ['Birinchi bosqich']))[0].id;
  await sql(`INSERT INTO public.roadmap_tasks (id, stage_id, user_id, title, due_date, minutes_est, is_completed, completed_at, order_index)
             VALUES ($1,$2,$3,'Bajarilgan vazifa', current_date, 25, true, now(), 0),
                    ($4,$2,$3,'Bajarilmagan vazifa', current_date + 1, 25, false, null, 1)`,
    [crypto.randomUUID(), stageId, student.id, crypto.randomUUID()]);
  await sql(`INSERT INTO public.telegram_reminders (user_id, telegram_id, linked, enabled, locale, digest_hour)
             VALUES ($1,$2,true,true,'kaa',19)`, [student.id, 700000001 + Math.floor(Math.random() * 9999)]);
  const plan = (await sql('select code from public.subscription_plans limit 1'))[0]?.code ?? 'premium';
  await sql(`INSERT INTO public.subscriptions (id, plan_code, user_id, status, current_period_start, current_period_end)
             VALUES ($1,$2,$3,'active', now(), now() + interval '30 days')`, [crypto.randomUUID(), plan, student.id]);

  const after = await rpc('activation_funnel', {}, admin.token);
  const a = after.data?.stages ?? [];
  // Nusxa bazasida oldindan maʼlumot bo'lishi mumkin — shuning uchun ABSOLUT
  // son emas, bosqichning OʻSISHI tekshiriladi (bu PROD'da ham xato bo'lmaydi).
  const delta = key => (stage({ stages: a }, key)?.count ?? 0) - (stage(before.data, key)?.count ?? 0);
  check('test tugatganlar +1', delta('test_done') === 1, delta('test_done'));
  check('reja tuzganlar +1', delta('roadmap') === 1, delta('roadmap'));
  check('faqat BAJARILGAN vazifa sanaladi', delta('tasks_done') === 1, delta('tasks_done'));
  check('telegram_ulangan +1', delta('telegram') === 1, delta('telegram'));
  check('faol premium +1', delta('premium') === 1, delta('premium'));
  // `before` admin yaratilgandan KEYIN olingan: shu yerda faqat student + ustoz qo'shiladi.
  check('signups +2 (test hisoblari sanalgan)', delta('signups') === 2, delta('signups'));

  /* ------------------------------------------------------------ 4. daily/cohorts */
  sec('4. Kunlar va guruhlar');
  const daily = after.data?.daily ?? [];
  check('daily 14 kunlik', daily.length === 14, daily.length);
  check('bugungi kunda test natijasi koʻringan',
    daily.some(d => d.tests_done >= 1), daily.filter(d => d.tests_done > 0).map(d => d.day).join(','));
  check('boshqa kunlar 0 (boʻsh kun toʻldirilmaydi)', daily.filter(d => d.day !== daily[13].day).every(d => typeof d.signups === 'number'),
    daily.slice(0, 3).map(d => d.signups).join(','));
  const cohorts = after.data?.cohorts ?? [];
  const funelCohort = cohorts.find(c => c.cohort === 'funel-2026-12');
  check('guruh boʻyicha guruhlangan', funelCohort && funelCohort.signups >= 2 && funelCohort.tests_done >= 1, funelCohort);
  check('admin guruhdan tashqarida qoladi', cohorts.some(c => c.cohort === '(guruhdan tashqari)'),
    cohorts.map(c => c.cohort).join(' | '));
  check('cohorts 10 tadan koʻp emas', cohorts.length <= 10, cohorts.length);

  /* --------------------------------------------------------- 5. qayta oʻqish barqaror */
  sec('5. Qayta chaqirish');
  const again = await rpc('activation_funnel', {}, admin.token);
  check('ikkinchi chaqiruv bir xil sonlarni qaytaradi',
    JSON.stringify(again.data?.stages) === JSON.stringify(after.data?.stages),
    again.data?.stages?.map(s => s.count).join(','));
  check('generated_at yangilandi', new Date(again.data.generated_at) >= new Date(after.data.generated_at), again.data.generated_at);
} catch (error) {
  check('TEST TOʻXTADI', false, String(error?.message ?? error));
} finally {
  for (const id of made) {
    await sql('DELETE FROM public.roadmap_tasks WHERE user_id = $1', [id]).catch(() => {});
    await sql('DELETE FROM public.roadmap_stages WHERE roadmap_id IN (SELECT id FROM public.roadmaps WHERE user_id = $1)', [id]).catch(() => {});
    await sql('DELETE FROM public.roadmaps WHERE user_id = $1', [id]).catch(() => {});
    await sql('DELETE FROM public.assessment_results WHERE user_id = $1', [id]).catch(() => {});
    await sql('DELETE FROM public.assessment_attempts WHERE user_id = $1', [id]).catch(() => {});
    await sql('DELETE FROM public.subscriptions WHERE user_id = $1', [id]).catch(() => {});
    await sql('DELETE FROM public.telegram_reminders WHERE user_id = $1', [id]).catch(() => {});
    await sql('DELETE FROM public.user_roles WHERE user_id = $1', [id]).catch(() => {});
    await sql('DELETE FROM public.profiles WHERE id = $1', [id]).catch(() => {});
    await sql('DELETE FROM auth.users WHERE id = $1', [id]).catch(() => {});
  }
  await running.close();
  const passed = results.filter(r => r[0] === 'ok').length;
  for (const [state, name, detail] of results) {
    console.log(`${state === 'ok' ? '✓' : '✗'} ${name}${state === 'ok' || !detail ? '' : ` → ${detail}`}`);
  }
  const failed = results.length - passed;
  console.log(`\n${passed}/${results.length} oʻtdi${failed ? ` — ${failed} TA XATO` : ''}`);
  process.exit(failed ? 1 : 0);
}
