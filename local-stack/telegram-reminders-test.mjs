/**
 * TELEGRAM ESLATMALARI — SQL qatlami + edge funksiya testi.
 *
 * Jonli bazaga TEGMAYDI: `local-stack/pgdata` NUSXASIDA ishlaydi (AGENTS.md
 * dagi «nusxa» yo'li). BOT TOKEN SOXTA va Telegram API'si 127.0.0.1'dagi
 * soxta serverga almashtirilgan (`TELEGRAM_API_BASE`) — haqiqiy Telegram'ga
 * BIROR XABAR BORMAYDI.
 *
 *   npm run db:reminders:test
 *   rm -rf local-stack/pgdata-tg2test && npm run db:reminders:test
 *
 * Tekshiriladi: bog'lash kodi oqimi (bir martalik, muddat, tortib olish),
 * RLS chegaralari, `telegram_due_digests` faqat HAQIQI sonlarni qaytarishi,
 * bir kunda bir marta, tillar, 429 qayta urinish, 403 o'chirish, bot buyruqlari.
 */
process.env.KELESHEK_PGDATA ??= 'local-stack/pgdata-tg2test';
const PORT = Number(process.env.KELESHEK_TGR_PORT ?? 54398);
const TG_PORT = Number(process.env.KELESHEK_TGFAKE_PORT ?? 54399);
const BOT_TOKEN = '907467:local-fake-reminder-token-abcdef';
const WEBHOOK_SECRET = 'local-webhook-secret-123';
const CRON_TOKEN = 'local-cron-token-456';

import { cpSync, existsSync } from 'node:fs';
import { createServer } from 'node:http';

if (!existsSync(process.env.KELESHEK_PGDATA)) {
  const src = 'local-stack/pgdata';
  if (!existsSync(src)) {
    console.error(`Nusxa uchun ${src} kerak — avval lokal bazani quring (npm run db:up).`);
    process.exit(1);
  }
  console.log(`Baza nusxasi: ${src} → ${process.env.KELESHEK_PGDATA}`);
  cpSync(src, process.env.KELESHEK_PGDATA, { recursive: true });
}

Object.assign(process.env, {
  TELEGRAM_BOT_TOKEN: BOT_TOKEN,
  TELEGRAM_BOT_USERNAME: 'keleshek_test_bot',
  TELEGRAM_WEBHOOK_SECRET: WEBHOOK_SECRET,
  KELESHEK_CRON_TOKEN: CRON_TOKEN,
  TELEGRAM_API_BASE: `http://127.0.0.1:${TG_PORT}`,
  SITE_ORIGIN: 'https://keleshek-ai.uz',
});

/* -------------------------------------------------- soxta Telegram API server */
const tgCalls = [];
/** chat_id → qolgan javoblar navbati (`shift` bilan o'qiladi). */
const tgScript = new Map();
const tgServer = createServer((req, res) => {
  let raw = '';
  req.on('data', chunk => (raw += chunk));
  req.on('end', () => {
    let body = {};
    try { body = JSON.parse(raw || '{}'); } catch { /* jimgina o'tkazamiz */ }
    const chatId = Number(body.chat_id ?? 0);
    tgCalls.push({ path: req.url, chatId, text: String(body.text ?? ''), markup: body.reply_markup ?? null });
    const queue = tgScript.get(chatId) ?? ['ok'];
    const mode = queue.length > 1 ? queue.shift() : queue[0];
    if (mode === '429') {
      res.writeHead(429, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error_code: 429, description: 'Too Many Requests', parameters: { retry_after: 1 } }));
      return;
    }
    if (mode === '403') {
      res.writeHead(403, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error_code: 403, description: 'Forbidden: bot was blocked by the user' }));
      return;
    }
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ ok: true, result: { message_id: tgCalls.length } }));
  });
});
await new Promise(resolve => tgServer.listen(TG_PORT, '127.0.0.1', resolve));

const results = [];
let group = '';
const sec = name => { group = name; };
const show = v => (typeof v === 'string' ? v : JSON.stringify(v));
const check = (name, cond, detail = '') => {
  results.push([cond ? 'ok' : 'FAIL', `${group} · ${name}`, show(detail ?? '').slice(0, 300)]);
  return cond;
};

const { startStack } = await import('./server.mjs');
const running = await startStack({ port: PORT, quiet: true });

/**
 * Migratsiya nusxada allaqachon «qoʻllangan» deb yozilgan — ledger versiyani
 * qayta oʻtkazmaydi (reference-migration-versioning). Test SHU PAYTDAGI fayl
 * tuzilishini tekshirishi uchun uni bir marta qayta bajarimiz: fayl toʻliq
 * idempotent (CREATE OR REPLACE / DROP ... IF EXISTS, ochiladigan narsa yoʻq).
 */
const MIGRATION = 'supabase/migrations/20261216100000_telegram_reminders.sql';
const { readFileSync } = await import('node:fs');
await running.stack.exec(readFileSync(MIGRATION, 'utf8'));

const BASE = `http://127.0.0.1:${PORT}`;
const ANON = running.secret.anonKey;
const SERVICE = running.secret.serviceRoleKey;
const sql = async (text, params = []) => (await running.stack.query(text, params)).rows;

async function req(method, path, { token, body, headers } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: {
      apikey: ANON,
      'content-type': 'application/json',
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...(headers ?? {}),
    },
    body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
  });
  const text = await res.text();
  let data;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  return { status: res.status, data, text };
}
const rpc = (fn, args, token) => req('POST', `/rest/v1/rpc/${fn}`, { token, body: args ?? {} });
const sel = (table, query, token) => req('GET', `/rest/v1/${table}?${query}`, { token });
const bot = (path, opts = {}) => req(opts.method ?? 'POST', `/functions/v1/telegram-bot${path}`, opts);
const webhook = (update, secret = WEBHOOK_SECRET) =>
  bot('', { body: update, headers: { 'x-telegram-bot-api-secret-token': secret } });
const msg = (id, text, language = 'uz', username = null) =>
  webhook({ message: { text, from: { id, language_code: language, ...(username ? { username } : {}) } } });

/**
 * Akkaunt yaratish — ilovaning o'z yo'li bilan (POST /auth/v1/signup):
 * SQL bilan auth.users'ga yozish lokal shimda parol ber olmaydi.
 */
async function newUser(label) {
  const email = `reminders-${label}-${Date.now()}-${Math.floor(Math.random() * 1e4)}@example.uz`;
  const res = await fetch(`${BASE}/auth/v1/signup`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', apikey: ANON },
    body: JSON.stringify({ email, password: 'Test-12345-parol', data: { full_name: 'Eslatma testi' } }),
  });
  const created = await res.json();
  const token = created.session?.access_token ?? created.access_token;
  if (!token) throw new Error(`signup(${label}): ` + JSON.stringify(created).slice(0, 160));
  return { token, id: created.session?.user?.id ?? created.user?.id ?? created.id };
}

/* --------------------------------- mahalliy vaqt: Asia/Tashkent (+5, DST yo'q) */
function localDate(offsetDays = 0) {
  const d = new Date(Date.now() + 5 * 3600_000);
  d.setUTCDate(d.getUTCDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}
function utcFromLocal(dayIso, hour, minute = 0) {
  const ts = Date.parse(`${dayIso}T${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:00Z`) - 5 * 3600_000;
  return new Date(ts).toISOString().replace(/\.\d{3}Z$/, 'Z');
}
const TODAY = localDate();
/** PGlite `date`ni JS Date qilib qaytaradi — solishtirish uchun ISO kun. */
const isoDay = v => (v instanceof Date ? v.toISOString().slice(0, 10) : String(v).slice(0, 10));

/** Faol reja + vazifalar (service_role yozadi — premium darvozasi testga aralashmasin). */
async function seedPlan(userId, tasks, { goal = 'Shifokor', target = localDate(77) } = {}) {
  const rm = crypto.randomUUID();
  const st = crypto.randomUUID();
  await sql('DELETE FROM public.roadmaps WHERE user_id = $1', [userId]);
  await sql(
    `INSERT INTO public.roadmaps (id, user_id, title, goal_career, status, source, progress, starts_on, target_date)
     VALUES ($1,$2,'Tibbiyot yo''li',$3,'active','assessment',0,$4,$5)`,
    [rm, userId, goal, localDate(-21), target],
  );
  await sql(`INSERT INTO public.roadmap_stages (id, roadmap_id, title, order_index) VALUES ($1,$2,'Asoslar',0)`, [st, rm]);
  let order = 0;
  for (const task of tasks) {
    await sql(
      `INSERT INTO public.roadmap_tasks (id, stage_id, user_id, title, due_date, minutes_est, is_completed, completed_at, order_index)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      [crypto.randomUUID(), st, userId, task.title, task.due ?? null, task.minutes ?? 25, task.done ?? false,
        task.doneAt ?? null, order++],
    );
  }
  // `progress` trigger orqali vazifalardan hisoblanadi — shu sonni kutamiz.
  const row = await sql('SELECT progress FROM public.roadmaps WHERE id = $1', [rm]);
  return { roadmapId: rm, stageId: st, progress: row[0]?.progress };
}
async function link(userId, tgId, language = 'uz', username = null) {
  const token = USERS[userId].token;
  const code = (await rpc('telegram_link_start', {}, token)).data?.code;
  await msg(tgId, `/start ${code}`, language, username);
  return code;
}

const USERS = {};
let tgSeq = 7_000_000;
const nextTg = () => ++tgSeq;

try {
  // ============================================================ 0. tayyorgarlik
  sec('0. Baza va funksiya');
  check('telegram-bot yuklandi', [...running.functions.keys()].includes('telegram-bot'), [...running.functions.keys()].join(','));
  check('yuklashda xato yoʻq', (running.functionLoadErrors ?? []).filter(e => /telegram-bot/.test(e)).length === 0,
    (running.functionLoadErrors ?? []).join(' | '));
  const cols = await sql(
    `SELECT column_name FROM information_schema.columns
      WHERE table_schema='public' AND table_name='telegram_reminders' ORDER BY ordinal_position`,
  );
  check('telegram_reminders ustunlari', cols.length >= 13, cols.map(c => c.column_name).join(','));
  const health = await bot('', { method: 'GET' });
  check('GET / sozlamani aytadi', health.data?.bot_configured === true && health.data?.cron_token_configured === true, health.data);
  check('javobda token yoʻq', !JSON.stringify(health.data).includes('907467:local-fake'), health.text);

  for (const name of ['A', 'B', 'C', 'D', 'E', 'F', 'G']) USERS[name] = await newUser(name);

  // ================================================== 1. bog'lash kodi oqimi
  sec('1. Bogʻlash kodi');
  const start = await rpc('telegram_link_start', {}, USERS.A.token);
  const codeA = start.data?.code;
  check('telegram_link_start kod qaytardi', typeof codeA === 'string' && codeA.length === 10, start.data);
  const state0 = await rpc('telegram_reminder_state', {}, USERS.A.token);
  check('holat: bogʻlanmagan, kod kutilmoqda', state0.data?.linked === false && state0.data?.pending_code === codeA, state0.data);
  check('holatda faol reja yoʻq deyiladi', state0.data?.has_roadmap === false, state0.data);

  const tgA = nextTg();
  const badSecret = await webhook(
    { message: { text: `/start ${codeA}`, from: { id: tgA, language_code: 'uz' } } }, 'yovvoyi-belgi');
  check('notoʻgʻri webhook belgisi rad etildi', badSecret.status === 403, badSecret.status);
  check('rad etilganda bogʻlanish boʻlmadi',
    (await rpc('telegram_reminder_state', {}, USERS.A.token)).data?.linked === false);

  const before = tgCalls.length;
  await msg(nextTg(), '/start NOTMYCODE');
  check('nomaʼlum kodga javob qaytdi', tgCalls.length > before, tgCalls.slice(before).map(c => c.chatId));
  check('nomaʼlum kod hisob bogʻlamadi',
    (await sql('SELECT 1 FROM public.telegram_reminders WHERE telegram_id = $1', [tgCalls[before].chatId])).length === 0);

  await msg(tgA, `/start ${codeA}`, 'uz', 'test_a');
  const state1 = await rpc('telegram_reminder_state', {}, USERS.A.token);
  check('toʻgʻri kod bilan bogʻlandi', state1.data?.linked === true && state1.data?.enabled === true, state1.data);
  check('Telegram username olindi', state1.data?.username === 'test_a', state1.data);
  check('bogʻlanishdan keyin kod oʻchdi', state1.data?.pending_code === null, state1.data);
  const bound = await sql('SELECT locale, digest_hour FROM public.telegram_reminders WHERE user_id = $1', [USERS.A.id]);
  check('default til uz, soat 20', bound[0]?.locale === 'uz' && bound[0]?.digest_hour === 20, bound[0]);
  const restart = await rpc('telegram_link_start', {}, USERS.A.token);
  check('bogʻlangan holda kod qaytarilmaydi', restart.data?.linked === true && restart.data?.code === null, restart.data);

  // Muddati oʻtgan kod.
  const codeC = (await rpc('telegram_link_start', {}, USERS.C.token)).data?.code;
  await sql("UPDATE public.telegram_reminders SET code_created_at = now() - interval '31 minutes' WHERE user_id = $1", [USERS.C.id]);
  await msg(nextTg(), `/start ${codeC}`);
  check('muddati oʻtgan kod rad etildi',
    (await rpc('telegram_reminder_state', {}, USERS.C.token)).data?.linked === false);

  // Tortib olish: bitta Telegram hisobi bitta akkauntga.
  const codeD = await link('D', tgA, 'uz');
  check('yangi akkaunt oldi', codeD && (await rpc('telegram_reminder_state', {}, USERS.D.token)).data?.linked === true);
  const afterTake = await rpc('telegram_reminder_state', {}, USERS.A.token);
  check('eski akkaunt bogʻlamani yoʻqotdi', afterTake.data?.linked === false && afterTake.data?.enabled === false, afterTake.data);
  check('eski qator oʻchirilmadi (sozlamasi qoldi)',
    (await sql('SELECT linked FROM public.telegram_reminders WHERE user_id = $1', [USERS.A.id]))[0]?.linked === false);

  // ================================================== 2. RLS va huquq chegarasi
  sec('2. RLS');
  const anonRead = await sel('telegram_reminders', 'select=*', null);
  check('anon jadvalni oʻqiy olmaydi', anonRead.status >= 400 || (Array.isArray(anonRead.data) && anonRead.data.length === 0), anonRead.status);
  const ownRow = await sel('telegram_reminders', `user_id=eq.${USERS.D.id}&select=enabled`, USERS.D.token);
  check('oʻz qatorini oʻqiydi', Array.isArray(ownRow.data) && ownRow.data.length === 1, ownRow.data);
  const otherRow = await sel('telegram_reminders', `user_id=eq.${USERS.D.id}&select=enabled`, USERS.A.token);
  check('begona qator koʻrinmaydi', Array.isArray(otherRow.data) && otherRow.data.length === 0, otherRow.data);
  await req('PATCH', `/rest/v1/telegram_reminders?user_id=eq.${USERS.D.id}`, { token: USERS.A.token, body: { enabled: false } });
  check('begona qatorni oʻchirib boʻlmaydi',
    (await sql('SELECT enabled FROM public.telegram_reminders WHERE user_id = $1', [USERS.D.id]))[0]?.enabled === true);
  const linkedForge = await req('PATCH', `/rest/v1/telegram_reminders?user_id=eq.${USERS.D.id}`, { token: USERS.D.token, body: { linked: true } });
  const dRow = await sql('SELECT telegram_id FROM public.telegram_reminders WHERE user_id = $1', [USERS.D.id]);
  check('linked ustuni orqali bogʻlab boʻlmaydi',
    linkedForge.status >= 400 || dRow[0].telegram_id === tgA, { status: linkedForge.status, telegram_id: dRow[0].telegram_id });
  const logRead = await sel('telegram_message_log', 'select=*', USERS.D.token);
  check('yuborish jurnali mijozga yopiq', logRead.status >= 400 || (Array.isArray(logRead.data) && logRead.data.length === 0), logRead.status);
  check('telegram_prefs_by_id — faqat service_role',
    (await rpc('telegram_prefs_by_id', { p_telegram_id: tgA }, USERS.D.token)).status >= 400);
  check('telegram_complete_link — mijoz chaqira olmaydi',
    (await rpc('telegram_complete_link', { p_code: 'X', p_telegram_id: 1 }, USERS.D.token)).status >= 400);
  check('telegram_due_digests — mijoz chaqira olmaydi',
    (await rpc('telegram_due_digests', { p_now: new Date().toISOString() }, USERS.D.token)).status >= 400);
  check('holat funksiyasiga anon yoʻq', (await rpc('telegram_reminder_state', {}, null)).status >= 400);
  check('telegram_disable — mijoz oʻz chatini ham oʻchira olmaydi',
    (await rpc('telegram_disable', { p_telegram_id: tgA, p_reason: 'xohish' }, USERS.D.token)).status >= 400);
  check('telegram_record_send — faqat service_role',
    (await rpc('telegram_record_send', { p_user_id: USERS.D.id, p_telegram_id: tgA, p_kind: 'digest', p_ok: true }, USERS.D.token)).status >= 400);
  // Eng muhimi: JWT bilan begona Telegram id'sini berib sozlamani buzib boʻlmaydi
  // (shu paytda tgA — D hisobiga bogʻlangan, hujumchi esa A).
  const botPathForge = await rpc('telegram_update_prefs', { p_telegram_id: tgA, p_enabled: false }, USERS.A.token);
  check('p_telegram_id orqali begona sozlamani oʻzgartirib boʻlmaydi', botPathForge.status >= 400 &&
    (await sql('SELECT enabled FROM public.telegram_reminders WHERE telegram_id = $1', [tgA]))[0]?.enabled === true,
    { status: botPathForge.status, data: botPathForge.data });

  // ================================= 3. telegram_due_digests — haqiqiy sonlar
  sec('3. Due digestlar');
  await seedPlan(USERS.A.id, [
    { title: 'Biologiya: hujayra tuzilishi', due: TODAY, minutes: 30 },
    { title: 'Anatomiya: suyaklar', due: localDate(-2), minutes: 20 },
    { title: 'Amaliy test: 20 savol', due: localDate(3), minutes: 25 },
    { title: 'Tugatilgan vazifa', due: TODAY, minutes: 15, done: true },
  ]);
  const dRowA = await sql('SELECT digest_hour, linked FROM public.telegram_reminders WHERE user_id = $1', [USERS.D.id]);
  check('Dʼda soat 20 va bogʻlangan (RLS tekshiruvi uchun)', dRowA[0]?.digest_hour === 20 && dRowA[0]?.linked === true, dRowA[0]);
  const logIns = await req('POST', '/rest/v1/telegram_message_log', { token: USERS.D.token, body: { user_id: USERS.D.id, kind: 'digest', ok: true } });
  check('jurnalga mijoz yozolmaydi', logIns.status >= 400, logIns.data);
  // A bogʻlamasini tiklaymiz (yuqoridagi «tortib olish» uni uzdi).
  const codeA2 = await link('A', tgA, 'uz');
  check('A qayta bogʻlandi', Boolean(codeA2) &&
    (await rpc('telegram_reminder_state', {}, USERS.A.token)).data?.linked === true);
  // Endi A yuborishga tayyor: soat 0 (test haqiqiy soatda ishlaydi) va journal toza.
  await sql('UPDATE public.telegram_reminders SET last_digest_at = NULL WHERE user_id = $1', [USERS.A.id]);

  const dueEarly = await rpc('telegram_due_digests', { p_now: utcFromLocal(TODAY, 19, 40) }, SERVICE);
  check('soat yetmaganida xabar yoʻq', dueEarly.data?.length === 0, dueEarly.data);

  const dueNow = await rpc('telegram_due_digests', { p_now: utcFromLocal(TODAY, 20, 10) }, SERVICE);
  const row = dueNow.data?.[0];
  check('soat yetganda 1 nomzod chiqdi', dueNow.data?.length === 1, dueNow.data?.length);
  check('bugungi soni 1 (bajarilgani sanalmaydi)', row?.task_count === 1, row);
  check('kechikkan 1 ta', row?.overdue === 1, row);
  check('daqiqalar faqat bugungisi (30)', row?.minutes === 30, row);
  check('sarlavhalar haqiqiy', (row?.tasks ?? []).some(x => x.title === 'Biologiya: hujayra tuzilishi'), row?.tasks);
  check('kechikkani birinchi keladi', row?.tasks?.[0]?.overdue === true, row?.tasks);
  check('maqsad bazadan', row?.goal === 'Shifokor', row?.goal);
  check('haftalar 11', row?.weeks_left === 11, row?.weeks_left);
  check('progress vazifalardan keladi (1/4 = 25%)', row?.progress === 25, row?.progress);
  check('yangi kishi «comeback» emas', row?.kind === 'digest', row?.kind);
  check('kelajakdagi vazifa sanalmaydi', (row?.tasks ?? []).every(x => x.title !== 'Amaliy test: 20 savol'), row?.tasks);

  await rpc('telegram_record_send', { p_user_id: USERS.A.id, p_telegram_id: tgA, p_kind: 'digest', p_ok: true }, SERVICE);
  check('jurnalga muvaffaqiyat yozildi',
    (await sql('SELECT ok FROM public.telegram_message_log WHERE user_id = $1', [USERS.A.id])).some(l => l.ok === true));
  const dup2 = await rpc('telegram_due_digests', { p_now: utcFromLocal(TODAY, 22, 0) }, SERVICE);
  check('bir kunda ikkinchi marta chiqmaydi', dup2.data?.length === 0, dup2.data);

  // Rejasi yoʻq / ochiq vazifasi yoʻq kishiga xabar yoʻq.
  await link('E', nextTg());
  check('rejasi yoʻqqa xabar yoʻq',
    (await rpc('telegram_due_digests', { p_now: utcFromLocal(TODAY, 20, 30) }, SERVICE)).data?.every(d => d.user_id !== USERS.E.id));
  await seedPlan(USERS.E.id, [{ title: 'Kelajakka', due: localDate(9), minutes: 30 }]);
  check('faqat kelajakdagi vazifa bilan xabar yoʻq',
    (await rpc('telegram_due_digests', { p_now: utcFromLocal(TODAY, 20, 31) }, SERVICE)).data?.every(d => d.user_id !== USERS.E.id));

  // «comeback»: oxirgi HAQIQIY faollik 5 kun oldin — study_day_stats'ni qo'lda
  // yozmaymiz, vazifani belgilash trigger o'zi qayta hisoblaydi.
  const stageE = await sql(
    `SELECT s.id, r.id AS rm FROM public.roadmap_stages s JOIN public.roadmaps r ON r.id = s.roadmap_id
      WHERE r.user_id = $1`, [USERS.E.id]);
  await sql(
    `INSERT INTO public.roadmap_tasks (id, stage_id, user_id, title, due_date, minutes_est, is_completed, completed_at, order_index)
     VALUES ($1,$2,$3,'Algebra: tenglamalar',$4,30,true,$5,1)`,
    [crypto.randomUUID(), stageE[0].id, USERS.E.id, localDate(-5), utcFromLocal(localDate(-5), 12, 0)],
  );
  const statE = await sql('SELECT day, tasks_done FROM public.study_day_stats WHERE user_id=$1', [USERS.E.id]);
  check('vazifa belgilanishi kun faolligini oʻzi yozdi',
    statE.some(s => isoDay(s.day) === localDate(-5) && s.tasks_done === 1), statE);
  await sql(
    `INSERT INTO public.roadmap_tasks (id, stage_id, user_id, title, due_date, minutes_est, is_completed, order_index)
     VALUES ($1,$2,$3,'Kimyo: moddalar',$4,25,false,2)`,
    [crypto.randomUUID(), stageE[0].id, USERS.E.id, localDate(-1)],
  );
  const backRow = (await rpc('telegram_due_digests', { p_now: utcFromLocal(TODAY, 20, 40) }, SERVICE))
    .data?.find(d => d.user_id === USERS.E.id);
  check('5 kundan keyin «comeback» turi', backRow?.kind === 'comeback' && backRow?.idle_days === 5, backRow);

  await rpc('telegram_update_prefs', { p_locale: 'kaa' }, USERS.E.token);
  const kaaRow = (await rpc('telegram_due_digests', { p_now: utcFromLocal(localDate(1), 20, 0) }, SERVICE))
    .data?.find(d => d.user_id === USERS.E.id);
  check('til sozlamasi payloadʼga oʻtadi', kaaRow?.locale === 'kaa', kaaRow);

  // Soatni oldinga sursa shu kuni ham darhol chiqadi (limitdan keyin).
  await rpc('telegram_update_prefs', { p_hour: 8 }, USERS.E.token);
  const earlyHour = (await rpc('telegram_due_digests', { p_now: utcFromLocal(localDate(1), 9, 0) }, SERVICE))
    .data?.find(d => d.user_id === USERS.E.id);
  check('soat 8 ga oʻzgarsa 9:00 da chiqadi', Boolean(earlyHour), earlyHour?.kind);

  // ==================================== 4. Edge funksiya — soxta Telegram bilan
  sec('4. Yuborish (soxta Telegram)');
  check('cron belgisiz /digest — 403', (await bot('/digest')).status === 403);
  check('notoʻgʻri cron belgisi — 403', (await bot('/digest', { headers: { 'x-keleshek-cron': 'yovvoyi' } })).status === 403);

  // Edge funksiya HAQIQIY soatni ishlatadi (cron shu tarzda ishlaydi), shuning
  // uchun soatni 0 ga qo'yamiz — test qachon yurganidan qat'i noma'l xabar chiqadi.
  await sql(
    'UPDATE public.telegram_reminders SET last_digest_at = NULL, digest_hour = 0 WHERE user_id = ANY($1)',
    [[USERS.A.id, USERS.E.id]],
  );
  tgCalls.length = 0;
  const digest = await bot('/digest', { headers: { 'x-keleshek-cron': CRON_TOKEN } });
  check('/digest ishga tushdi', digest.data?.ok === true, digest.data);
  check('ikkita xabar ketdi', digest.data?.sent === 2, digest.data);
  const forA = tgCalls.find(c => c.chatId === tgA);
  check('Aʼga xabar bordi', Boolean(forA), tgCalls.map(c => c.chatId));
  check('matn oʻzbekcha', /Bugungi reja/.test(forA?.text ?? ''), forA?.text);
  check('matnda haqiqiy vazifa bor', /Biologiya: hujayra/.test(forA?.text ?? ''), forA?.text);
  check('matnda daqiqa bor', /30/.test(forA?.text ?? ''), forA?.text);
  check('tugma saytga olib boradi', forA?.markup?.inline_keyboard?.[0]?.[0]?.url === 'https://keleshek-ai.uz/rejaim', forA?.markup);
  check('seriya 0 boʻlsa «🔥» daʼvosi yoʻq', !/🔥/.test(forA?.text ?? ''), forA?.text);
  const eChat = await sql('SELECT telegram_id FROM public.telegram_reminders WHERE user_id=$1', [USERS.E.id]);
  const forE = tgCalls.find(c => c.chatId === eChat[0].telegram_id);
  check('kaa tilida yuborildi', /Búgingi reje/.test(forE?.text ?? ''), forE?.text);
  check('comeback matni qoʻshildi', /kúnnen berli/.test(forE?.text ?? ''), forE?.text);
  check('kechikkan qatori bor', /Keşikken/.test(forE?.text ?? ''), forE?.text);
  check('soxta statistika yoʻq', !/oʻrtacha|ортча|10 000/.test(tgCalls.map(c => c.text).join(' ')));
  check('Telegramga 2 soʻrov (boshqa hech kimga)', tgCalls.length === 2, tgCalls.map(c => c.chatId));

  check('last_digest_at yangilandi',
    Boolean((await rpc('telegram_reminder_state', {}, USERS.A.token)).data?.last_digest_at));
  const again = await bot('/digest', { headers: { 'x-keleshek-cron': CRON_TOKEN } });
  check('ikkinchi ish — 0 xabar', again.data?.sent === 0 && again.data?.candidates === 0, again.data);

  // 429 → bitta qayta urinish
  const tgF = nextTg();
  await link('F', tgF, 'ru');
  await seedPlan(USERS.F.id, [{ title: 'Fizika: kuchlanish', due: TODAY, minutes: 40 }], { goal: 'Muhandis' });
  await sql('UPDATE public.telegram_reminders SET digest_hour = 0 WHERE user_id = $1', [USERS.F.id]);
  tgScript.set(tgF, ['429', 'ok']);
  tgCalls.length = 0;
  await bot('/digest', { headers: { 'x-keleshek-cron': CRON_TOKEN } });
  const fCalls = tgCalls.filter(c => c.chatId === tgF);
  check('429 dan keyin qayta urindi', fCalls.length === 2, fCalls.length);
  check('rus tilida yuborildi', /План на сегодня/.test(fCalls[0]?.text ?? ''), fCalls[0]?.text);
  check('muvaffaqiyatli urinish jurnalda',
    (await sql('SELECT ok FROM public.telegram_message_log WHERE telegram_id=$1 ORDER BY id DESC LIMIT 1', [tgF]))[0]?.ok === true);

  // 403 (bot bloklangan) → eslatma oʻchadi
  await sql('UPDATE public.telegram_reminders SET last_digest_at = NULL WHERE user_id=$1', [USERS.F.id]);
  tgScript.set(tgF, ['403']);
  tgCalls.length = 0;
  await bot('/digest', { headers: { 'x-keleshek-cron': CRON_TOKEN } });
  check('bloklanganda eslatma oʻchdi',
    (await sql('SELECT enabled FROM public.telegram_reminders WHERE user_id=$1', [USERS.F.id]))[0]?.enabled === false);
  const fErr = await sql('SELECT kind, ok, error FROM public.telegram_message_log WHERE telegram_id=$1 ORDER BY id DESC LIMIT 1', [tgF]);
  check('blok journalga yozildi', fErr[0]?.ok === false && /403|blocked/i.test(fErr[0]?.error ?? ''), fErr[0]);
  await sql('UPDATE public.telegram_reminders SET last_digest_at = NULL WHERE user_id=$1', [USERS.F.id]);
  const afterBlock = await bot('/digest', { headers: { 'x-keleshek-cron': CRON_TOKEN } });
  tgCalls.length = 0;
  await bot('/digest', { headers: { 'x-keleshek-cron': CRON_TOKEN } });
  check('bloklangan kishiga qayta yuborilmaydi', !tgCalls.some(c => c.chatId === tgF), { summary: afterBlock.data, calls: tgCalls.length });

  // ==================================================== 5. bot buyruqlari
  sec('5. Bot buyruqlari');
  const tgG = nextTg();
  await link('G', tgG, 'kaa');
  const gRow = await sql('SELECT linked, locale FROM public.telegram_reminders WHERE user_id=$1', [USERS.G.id]);
  check('bogʻlanishda Telegram tili olindi', gRow[0]?.linked === true && gRow[0]?.locale === 'kaa', gRow);
  const gWelcome = tgCalls.find(c => c.chatId === tgG) ?? null;
  tgCalls.length = 0;
  await msg(tgG, '/kun 19', 'kaa');
  check('/kun soatni oʻzgartirdi',
    (await sql('SELECT digest_hour FROM public.telegram_reminders WHERE user_id=$1', [USERS.G.id]))[0]?.digest_hour === 19);
  await msg(tgG, '/kun 25');
  check('yaroqsiz soat qabul qilinmadi',
    (await sql('SELECT digest_hour FROM public.telegram_reminders WHERE user_id=$1', [USERS.G.id]))[0]?.digest_hour === 19);
  await msg(tgG, '/til ru');
  check('/til ishladi',
    (await sql('SELECT locale FROM public.telegram_reminders WHERE user_id=$1', [USERS.G.id]))[0]?.locale === 'ru');
  await msg(tgG, '/til xx');
  check('nomaʼlum til rad etildi',
    (await sql('SELECT locale FROM public.telegram_reminders WHERE user_id=$1', [USERS.G.id]))[0]?.locale === 'ru');
  await msg(tgG, '/stop');
  check('/stop oʻchirdi',
    (await sql('SELECT enabled FROM public.telegram_reminders WHERE user_id=$1', [USERS.G.id]))[0]?.enabled === false);
  tgCalls.length = 0;
  await msg(tgG, '/start');
  check('/start bogʻlanganni qayta yoqadi',
    (await sql('SELECT enabled FROM public.telegram_reminders WHERE user_id=$1', [USERS.G.id]))[0]?.enabled === true);
  check('qayta yoqqanda javob bor', tgCalls.some(c => c.chatId === tgG), tgCalls.map(c => c.chatId));
  await msg(tgG, '/help');
  check('/help javobi sozlangan tilda', /Помощь|напоминан/i.test(tgCalls.at(-1)?.text ?? ''), tgCalls.at(-1)?.text);
  const stranger = nextTg();
  tgCalls.length = 0;
  await msg(stranger, '/kun 19');
  check('bogʻlanmagan kishi sozlay olmaydi',
    (await sql('SELECT 1 FROM public.telegram_reminders WHERE telegram_id = $1', [stranger])).length === 0 &&
    /sayt|Bildirishnoma|Уведомления|Notifications/i.test(tgCalls.at(-1)?.text ?? ''), tgCalls.at(-1)?.text);
  void gWelcome;

  // ==================================================== 6. xavfsizlik/limitlar
  sec('6. Qoʻshimcha chegara');
  await rpc('telegram_record_send', { p_user_id: USERS.G.id, p_telegram_id: tgG, p_kind: 'boshqa', p_ok: true }, SERVICE);
  const weird = await sql('SELECT kind FROM public.telegram_message_log WHERE telegram_id=$1 ORDER BY id DESC LIMIT 1', [tgG]);
  check('nomaʼlum tur «error» boʻlib yoziladi (CHECK buzilmaydi)', weird[0]?.kind === 'error', weird[0]);
  const negHour = await rpc('telegram_update_prefs', { p_hour: 3 }, USERS.G.token);
  check('soat 06–23 tashqarisida rad etildi', negHour.status >= 400, negHour.text?.slice?.(0, 120));
  const prefsService = await sql("SELECT (public.telegram_prefs_by_id($1) ->> 'digest_hour') AS v", [tgG]);
  check('service_role holatni oʻqiydi', prefsService[0]?.v === '19', prefsService);
  // `void` funksiya — xato koʻtarmasa qator qaytadi. JWT'siz kontekst
  // (migratsiya, dashboard SQL, lokal skript) serverning o'zi hisoblanadi.
  const noJwt = await sql('SELECT public.telegram_assert_service() AS yuruldi');
  check('JWT boʻlmagan kontekst (migratsiya/dashboard) oʻtadi', noJwt.length === 1, noJwt);
} catch (error) {
  results.push(['FAIL', 'TOʻXTADI', String(error?.stack ?? error).slice(0, 700)]);
} finally {
  const ids = Object.values(USERS).map(u => u.id);
  if (ids.length) {
    for (const stmt of [
      'DELETE FROM public.telegram_message_log WHERE user_id = ANY($1)',
      'DELETE FROM public.telegram_reminders WHERE user_id = ANY($1)',
      'DELETE FROM public.roadmap_tasks WHERE user_id = ANY($1)',
      'DELETE FROM public.study_day_stats WHERE user_id = ANY($1)',
      'DELETE FROM public.roadmap_stages WHERE roadmap_id IN (SELECT id FROM public.roadmaps WHERE user_id = ANY($1))',
      'DELETE FROM public.roadmaps WHERE user_id = ANY($1)',
      'DELETE FROM public.profiles WHERE id = ANY($1)',
      'DELETE FROM auth.users WHERE id = ANY($1)',
    ]) {
      await running.stack.query(stmt, [ids]).catch(() => undefined);
    }
  }
  await running.close().catch(() => undefined);
  tgServer.close();
}

const failed = results.filter(r => r[0] === 'FAIL');
let last = '';
console.log('');
for (const [status, name, detail] of results) {
  const g = name.split(' · ')[0];
  if (g !== last) { console.log(`\n── ${g}`); last = g; }
  console.log(`  ${status === 'ok' ? '✓' : '✗'} ${name.split(' · ').slice(1).join(' · ')}${status === 'FAIL' && detail ? `  → ${detail}` : ''}`);
}
console.log(`\n${results.length - failed.length}/${results.length} oʻtdi`);
if (failed.length) {
  console.log('\nXATO:');
  for (const [, name, detail] of failed) console.log(`  ! ${name} — ${detail}`);
  process.exit(1);
}
process.exit(0);
