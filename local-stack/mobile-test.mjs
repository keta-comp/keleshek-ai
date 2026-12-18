/**
 * MOBIL O'YINLASHTIRISH — `mobile_home()` va `arena_record()` testi.
 *
 * Jonli bazaga TEGMAYDI: `local-stack/pgdata` NUSXASIDA ishlaydi (AGENTS.md).
 * Maqsad — mobildagi har bir son HALOL ekanini isbotlash: XP faqat mavjud
 * jadvallardagi yozuvlardan yig'iladi, bo'sh o'quvchida «0» qoladi, mijoz
 * son yubora olmaydi va arena limiti ishlaydi.
 *
 *   npm run db:mobile:test
 *   rm -rf local-stack/pgdata-mobile-test && npm run db:mobile:test
 */
process.env.KELESHEK_PGDATA ??= 'local-stack/pgdata-mobile-test';
const PORT = Number(process.env.KELESHEK_MOBILE_PORT ?? 54396);
const MIGRATION = 'supabase/migrations/20261218100000_mobile_gamification.sql';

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
// Migratsiya idempotent — nusxa eski ledger'da bu fayl yo'q, shuning uchun qayta bajaramiz.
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

const made = [];

async function newUser(label) {
  const email = `mobile-${label}-${Date.now()}-${Math.floor(Math.random() * 1e4)}@example.uz`;
  const res = await fetch(`${BASE}/auth/v1/signup`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', apikey: ANON },
    body: JSON.stringify({ email, password: 'Test-12345-parol', data: { full_name: 'Mobil test' } }),
  });
  const created = await res.json();
  const token = created.session?.access_token ?? created.access_token;
  const id = created.session?.user?.id ?? created.user?.id ?? created.id;
  if (!token) throw new Error(`signup(${label}): ` + JSON.stringify(created).slice(0, 160));
  made.push(id);
  return { token, id };
}

/**
 * Bugungi reja vazifasi (bosqich orqali).
 * `current_date` shimda UTC bo'yicha — server esa kunni `study_timezone`
 * (Asia/Tashkent) bo'yicha sanaydi, 19:00–23:59 UTC da ikkalasi bir kun emas.
 */
async function addTask(userId, title, { done, dueOffset = 0 }) {
  const localDaySql = "(now() at time zone 'Asia/Tashkent')::date";
  const [roadmap] = await sql(
    `INSERT INTO public.roadmaps (id, user_id, title, status, source, starts_on, target_date)
     VALUES ($1,$2,'Mobil test rejasi','active','manual', ${localDaySql}, ${localDaySql} + 30)
     RETURNING id`, [crypto.randomUUID(), userId]);
  const [stage] = await sql(
    `INSERT INTO public.roadmap_stages (id, roadmap_id, title, order_index)
     VALUES ($1,$2,'Bosqich',0) RETURNING id`, [crypto.randomUUID(), roadmap.id]);
  await sql(
    `INSERT INTO public.roadmap_tasks (id, stage_id, user_id, title, due_date, is_completed, completed_at, order_index)
     VALUES ($1,$2,$3,$4, ${localDaySql} + ($5)::int, $6, CASE WHEN $6 THEN now() END, 0)`,
    [crypto.randomUUID(), stage.id, userId, title, dueOffset, done]);
}

async function addLesson(userId, { done }) {
  const [lesson] = await sql('select id from public.lessons limit 1');
  if (!lesson) throw new Error('lessons boʻsh — dars testi oʻtkazib yuborildi');
  await sql(
    `INSERT INTO public.lesson_progress (user_id, lesson_id, completed, completed_at)
     VALUES ($1,$2,$3, CASE WHEN $3 THEN now() END)
     ON CONFLICT (user_id, lesson_id) DO UPDATE SET completed = EXCLUDED.completed`,
    [userId, lesson.id, done]);
}

async function addChat(userId, count) {
  const [conv] = await sql(
    `INSERT INTO public.conversations (id, user_id, title, purpose)
     VALUES ($1,$2,'Mobil test','mentor') RETURNING id`, [crypto.randomUUID(), userId]);
  for (let i = 0; i < count; i++) {
    await sql(
      `INSERT INTO public.chat_messages (conversation_id, role, content) VALUES ($1,'user',$2)`,
      [conv.id, `Savol ${i + 1}`]);
  }
  return conv.id;
}

const xpOf = home => home.xp.total;

/** Qurilmaning calendar kuni — `toISOString()` UTC kesmasiga tayanmaydi. */
const localDay = d => {
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

try {
  /* ------------------------------------------------------------ 1. boʻsh holat */
  sec('1. Boʻsh oʻquvchi — son uydirilmaydi');
  const student = await newUser('student');
  const empty = await rpc('mobile_home', {}, student.token);
  check('mobile_home 200', empty.status === 200, empty.text?.slice(0, 160));
  const h0 = empty.data ?? {};
  check('XP 0', xpOf(h0) === 0, h0.xp);
  check('daraja 1', h0.level?.current === 1, h0.level);
  check('keyingi darajaga 0%', h0.level?.progress === 0, h0.level?.progress);
  check('streak 0', h0.streak?.current === 0, h0.streak);
  check('bugungi vazifa 0/0', h0.today?.tasks === 0 && h0.today?.percent === 0, h0.today);
  check('challenge 3 ta vazifa', Array.isArray(h0.challenge) && h0.challenge.length === 3,
    (h0.challenge ?? []).map(c => c.kind).join(','));
  check('hech biri bajarilgan emas', (h0.challenge ?? []).every(c => c.done === false),
    (h0.challenge ?? []).map(c => c.done).join(','));
  check('hasRoadmap false', h0.hasRoadmap === false, h0.hasRoadmap);
  // Server kunni `study_timezone` bo'yicha sanaydi (Asia/Tashkent), UTC emas.
  check('todayIso bugun', h0.todayIso === localDay(new Date()), h0.todayIso);

  /* ------------------------------------------------------------------ 2. guard */
  sec('2. Mehmon rad etiladi');
  const anon = await req('POST', '/rest/v1/rpc/mobile_home', { body: {} });
  check('anon 42501/4xx', anon.status >= 400, `${anon.status} ${anon.text?.slice(0, 90)}`);
  const anonArena = await req('POST', '/rest/v1/rpc/arena_record', {
    body: { p_game: 'cities', p_questions: 5, p_correct: 5 },
  });
  check('anon arena_record rad etildi', anonArena.status >= 400, anonArena.status);

  /* ------------------------------------------------------- 3. XP haqiqiy yozuvdan */
  sec('3. XP jadvallardan keladi');
  await addTask(student.id, 'Bajarilgan vazifa', { done: true });
  await addTask(student.id, 'Bajarilmagan vazifa', { done: false });
  const afterTask = await rpc('mobile_home', {}, student.token);
  check('vazifa = +20 XP', xpOf(afterTask.data) === 20, afterTask.data?.xp);
  check('bugungi 1/2 vazifa', afterTask.data.today?.done === 1 && afterTask.data.today?.tasks === 2,
    afterTask.data.today);
  check('bugungi percent 50', afterTask.data.today?.percent === 50, afterTask.data.today?.percent);
  check('left = 1', afterTask.data.today?.left === 1, afterTask.data.today?.left);
  check('hasRoadmap true', afterTask.data.hasRoadmap === true, afterTask.data.hasRoadmap);
  check('bugungi XP 20', afterTask.data.xp.today === 20, afterTask.data.xp);

  await sql(`INSERT INTO public.dashboard_tasks (id, user_id, title, done) VALUES ($1,$2,'Dashboard vazifasi', true)`,
    [crypto.randomUUID(), student.id]);
  const afterDash = await rpc('mobile_home', {}, student.token);
  check('dashboard vazifasi = +10 XP', xpOf(afterDash.data) === 30, afterDash.data?.xp);

  await addLesson(student.id, { done: true });
  const afterLesson = await rpc('mobile_home', {}, student.token);
  check('tugallangan dars = +15 XP', xpOf(afterLesson.data) === 45, afterLesson.data?.xp);
  check('lesson vazifasi bajarilgan', afterLesson.data.challenge.find(c => c.kind === 'lesson')?.done === true,
    afterLesson.data.challenge);

  await sql(`INSERT INTO public.assessment_attempts (id, user_id, status, current_index, answered_count, locale)
             VALUES ($1,$2,'completed',76,76,'kaa')`, [crypto.randomUUID(), student.id]);
  const attemptId = (await sql('select id from public.assessment_attempts where user_id=$1', [student.id]))[0].id;
  await sql(`INSERT INTO public.assessment_results (id, attempt_id, user_id, domain_scores, career_scores)
             VALUES ($1,$2,$3,'{}','{}')`, [crypto.randomUUID(), attemptId, student.id]);
  const afterTest = await rpc('mobile_home', {}, student.token);
  check('test natijasi = +60 XP', xpOf(afterTest.data) === 105, afterTest.data?.xp);
  check('hasResult true', afterTest.data.hasResult === true, afterTest.data.hasResult);
  check('105 XP → 2-daraja', afterTest.data.level?.current === 2, afterTest.data.level);
  check('2-daraja poly 100', afterTest.data.level?.floor === 100, afterTest.data.level?.floor);
  check('keyingi poly 300', afterTest.data.level?.next === 300, afterTest.data.level?.next);

  /* ------------------------------------------------------- 4. mentor XP limiti */
  sec('4. Mentor savollari — kunlik shaqpa');
  await addChat(student.id, 20);
  const afterChat = await rpc('mobile_home', {}, student.token);
  check('20 savol = 30 XP (80 emas)', xpOf(afterChat.data) === 135, afterChat.data?.xp);
  check('mentor vazifasi bajarilgan', afterChat.data.challenge.find(c => c.kind === 'mentor')?.done === true);

  /* --------------------------------------------------------------- 5. arena */
  sec('5. arena_record');
  const ok = await rpc('arena_record', { p_game: 'universities', p_questions: 8, p_correct: 6 }, student.token);
  check('raund qabul qilindi', ok.status === 200 && ok.data?.accepted === true, ok.text?.slice(0, 160));
  check('XP = toʻgʻri javob × 5', ok.data?.xp === 30, ok.data?.xp);
  const afterArena = await rpc('mobile_home', {}, student.token);
  check('arena XP homeʼga kirdi', xpOf(afterArena.data) === 165, afterArena.data?.xp);
  check('arena vazifasi bajarilgan', afterArena.data.challenge.find(c => c.kind === 'arena')?.done === true);

  const badCorrect = await rpc('arena_record', { p_game: 'universities', p_questions: 5, p_correct: 9 }, student.token);
  check('correct > questions rad etildi', badCorrect.status >= 400, `${badCorrect.status} ${badCorrect.text?.slice(0, 90)}`);
  const badGame = await rpc('arena_record', { p_game: 'xotira', p_questions: 5, p_correct: 2 }, student.token);
  check('nomaʼlum oʻyin rad etildi', badGame.status >= 400, badGame.status);
  const badSize = await rpc('arena_record', { p_game: 'careers', p_questions: 90, p_correct: 2 }, student.token);
  check('savollar > 20 rad etildi', badSize.status >= 400, badSize.status);
  const zero = await rpc('arena_record', { p_game: 'careers', p_questions: 6, p_correct: 0 }, student.token);
  check('0 toʻgʻri javob qabul qilinadi', zero.status === 200 && zero.data?.accepted === true, zero.text?.slice(0, 120));
  check('0 javob = 0 XP', zero.data?.xp === 0, zero.data?.xp);

  /* --------------------------------------------------------- 6. kunlik limit 8 */
  sec('6. Kunlik raund limiti');
  let rounds = await sql('select count(*)::int as n from public.arena_sessions where user_id=$1', [student.id]);
  let guard = 0;
  while (rounds[0].n < 8 && guard++ < 12) {
    const r = await rpc('arena_record', { p_game: 'lessons', p_questions: 4, p_correct: 4 }, student.token);
    if (r.status !== 200 || !r.data?.accepted) break;
    rounds = await sql('select count(*)::int as n from public.arena_sessions where user_id=$1', [student.id]);
  }
  check('8 raundgacha yozildi', rounds[0].n === 8, rounds[0].n);
  const over = await rpc('arena_record', { p_game: 'lessons', p_questions: 4, p_correct: 4 }, student.token);
  check('9-raund rad etildi', over.status === 200 && over.data?.accepted === false && over.data?.reason === 'daily_limit',
    over.text?.slice(0, 140));
  const afterLimit = await rpc('mobile_home', {}, student.token);
  const arenaSum = await sql('select coalesce(sum(xp),0)::int as x from public.arena_sessions where user_id=$1', [student.id]);
  check('home XP = boshqa yozuvlar (135) + jadvaldagi arena XP', afterLimit.data.xp.total === 135 + arenaSum[0].x,
    { home: afterLimit.data.xp.total, arena: arenaSum[0].x });
  check('haftalik XP bugungi XP bilan mos', afterLimit.data.xp.week === afterLimit.data.xp.today,
    afterLimit.data.xp);

  /* ---------------------------------------------------- 7. RLS: begona yozuvlar */
  sec('7. Arena RLS');
  const other = await newUser('other');
  const seeMine = await req('GET', '/rest/v1/arena_sessions?select=*', { token: student.token });
  check('oʻz qatorlarini koʻradi', seeMine.status === 200 && seeMine.data.length === 8, seeMine.data?.length);
  const seeOther = await req('GET', '/rest/v1/arena_sessions?select=*', { token: other.token });
  check('begona qatorlar koʻrinmaydi', seeOther.status === 200 && seeOther.data.length === 0, seeOther.data?.length);
  await req('PATCH', '/rest/v1/arena_sessions?user_id=eq.' + student.id,
    { token: student.token, body: { xp: 60 } });
  const sumAfterPatch = await sql('select coalesce(sum(xp),0)::int as x from public.arena_sessions where user_id=$1', [student.id]);
  check('PATCH XPni oʻzgartira olmadi', sumAfterPatch[0].x === arenaSum[0].x, { before: arenaSum[0].x, after: sumAfterPatch[0].x });
  await req('DELETE', '/rest/v1/arena_sessions?user_id=eq.' + student.id, { token: student.token });
  const countAfterDelete = await sql('select count(*)::int as n from public.arena_sessions where user_id=$1', [student.id]);
  check('DELETE qatorlarni oʻchira olmadi', countAfterDelete[0].n === 8, countAfterDelete[0].n);
  const otherHome = await rpc('mobile_home', {}, other.token);
  check('ikkinchi oʻquvchi ham 0 XP', otherHome.data?.xp?.total === 0, otherHome.data?.xp);

  /* ------------------------------------------------------ 8. barqaror qayta oʻqish */
  sec('8. Qayta chaqirish');
  const a1 = await rpc('mobile_home', {}, student.token);
  const a2 = await rpc('mobile_home', {}, student.token);
  check('ikki chaqiruv bir xil', JSON.stringify(a1.data) === JSON.stringify(a2.data), a1.data?.xp);
  check('haftalik maqsad jadvaldan keladi', a1.data.weekly.goal > 0 && a1.data.weekly.goal % 100 === 0, a1.data.weekly);
  check('unread son', typeof a1.data.unread === 'number', a1.data.unread);
  check('matn/ism qaytmaydi', !JSON.stringify(a1.data).includes('Mobil test'));
} catch (error) {
  check('TEST TOʻXTADI', false, String(error?.message ?? error));
} finally {
  for (const id of made) {
    await sql('DELETE FROM public.arena_sessions WHERE user_id = $1', [id]).catch(() => {});
    await sql('DELETE FROM public.chat_messages WHERE conversation_id IN (SELECT id FROM public.conversations WHERE user_id=$1)', [id]).catch(() => {});
    await sql('DELETE FROM public.conversations WHERE user_id = $1', [id]).catch(() => {});
    await sql('DELETE FROM public.lesson_progress WHERE user_id = $1', [id]).catch(() => {});
    await sql('DELETE FROM public.dashboard_tasks WHERE user_id = $1', [id]).catch(() => {});
    await sql('DELETE FROM public.roadmap_tasks WHERE user_id = $1', [id]).catch(() => {});
    await sql('DELETE FROM public.roadmap_stages WHERE roadmap_id IN (SELECT id FROM public.roadmaps WHERE user_id=$1)', [id]).catch(() => {});
    await sql('DELETE FROM public.roadmaps WHERE user_id = $1', [id]).catch(() => {});
    await sql('DELETE FROM public.assessment_results WHERE user_id = $1', [id]).catch(() => {});
    await sql('DELETE FROM public.assessment_attempts WHERE user_id = $1', [id]).catch(() => {});
    await sql('DELETE FROM public.learning_preferences WHERE user_id = $1', [id]).catch(() => {});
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
