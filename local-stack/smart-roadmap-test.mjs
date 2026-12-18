/**
 * SMART ROADMAP — SQL qatlam testi (rebalance, streak, statistika, yutuqlar, RLS).
 *
 * Jonli bazaga TEGMAYDI. Test katalogi bo'lmasa `local-stack/pgdata` NUSXASidan
 * yaratiladi: `OTM dasturlari` migratsiyalari (20261215220000) universitet
 * id'lariga tayanadi va ular migratsiya emas, alohida import orqali keladi —
 * shu sabab baza noldan qurilmaydi (AGENTS.md dagi «nusxa» yo'li).
 *
 *   npm run db:smart:test                              # pgdata-rtest yo'q bo'lsa nusxa oladi
 *   rm -rf local-stack/pgdata-rtest && npm run db:smart:test   # yangi nusxadan qayta ishlang
 *
 * `npm run db:smart:test` avval `src/lib/studySchedule.ts` ni
 * .cache/study-schedule.mjs ga yig'adi — JS/SQL o'qish kunlari bir xilligi
 * nusxaga emas, haqiqiy modulga qarab tekshiriladi.
 */
process.env.KELESHEK_PGDATA ??= 'local-stack/pgdata-rtest';
const PORT = Number(process.env.KELESHEK_SMART_PORT ?? 54397);

import { cpSync, existsSync } from 'node:fs';
if (!existsSync(process.env.KELESHEK_PGDATA)) {
  const src = 'local-stack/pgdata';
  if (!existsSync(src)) {
    console.error(`Nusxa olish uchun ${src} kerak — avval lokal bazani quring (npm run db:up).`);
    process.exit(1);
  }
  console.log(`Baza nusxasi yaratilmoqda: ${src} → ${process.env.KELESHEK_PGDATA}`);
  cpSync(src, process.env.KELESHEK_PGDATA, { recursive: true });
}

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
const BASE = `http://127.0.0.1:${PORT}`;
const ANON = running.secret.anonKey;
const SERVICE = running.secret.serviceRoleKey;

let schedule = null;
try {
  schedule = await import('../.cache/study-schedule.mjs');
} catch {
  schedule = null;
}

async function req(method, path, { token, body } = {}) {
  const headers = { 'Content-Type': 'application/json', apikey: ANON };
  if (token) headers.Authorization = `Bearer ${token}`;
  const r = await fetch(BASE + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const text = await r.text();
  let data;
  try { data = JSON.parse(text); } catch { data = text; }
  return { status: r.status, data, text };
}
const rpc = (fn, args, token) => req('POST', `/rest/v1/rpc/${fn}`, { token, body: args ?? {} });
const sel = (table, query, token) => req('GET', `/rest/v1/${table}?${query}`, { token });
const patch = (table, query, body, token) => req('PATCH', `/rest/v1/${table}?${query}`, { token, body });
const del = (table, query, token) => req('DELETE', `/rest/v1/${table}?${query}`, { token });
/** Shim yozish javobini massiv qaytaradi — bitta qatorni shu yerda olamiz. */
const ins = async (table, body, token) => {
  const r = await req('POST', `/rest/v1/${table}`, { token, body });
  return { ...r, row: Array.isArray(r.data) ? r.data[0] : r.data };
};
/** `date` ustunlari shimda ISO vaqtga aylanadi — kun qatorini solishtiramiz. */
const dayStr = v => String(v ?? '').slice(0, 10);
/** PATCH/POST javobi massiv yoki obyekt bo'lishi mumkin — bitta qator. */
const one = r => (Array.isArray(r.data) ? r.data[0] : r.data);

/** Qurilmaning calendar kuni — server ham «bugun»ni shu zonada sanaydi. */
const localDay = d => {
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};
/** UTC yarim tuni emas, tushida sanaladi: manfiy zonada ham kun siljimasligi uchun. */
const addDays = (baseIso, n) => {
  const d = new Date(`${baseIso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
/** UTC 10:00 = Toshkent 15:00 — sanalar siljimaydi. */
const noon = day => `${day}T10:00:00Z`;

try {
  // ============================================================ 1. fixturelar
  sec('1. Test maʼlumotlari (service rol)');
  const stamp = Date.now();
  const up = await req('POST', '/auth/v1/signup', {
    token: ANON, body: { email: `smart-${stamp}@test.local`, password: 'Test-1234-5678' },
  });
  const token = up.data?.access_token;
  check('hisob yaratildi', Boolean(token), up.status);
  const me = await sel('profiles', 'select=id&limit=1', token);
  const userId = (me.data?.[0] ?? {}).id;
  check('profil oʻqildi', Boolean(userId), me.data);

  const other = await req('POST', '/auth/v1/signup', {
    token: ANON, body: { email: `smart-other-${stamp}@test.local`, password: 'Test-1234-5678' },
  });
  const otherToken = other.data?.access_token;
  const otherId = (await sel('profiles', 'select=id&limit=1', otherToken)).data?.[0]?.id;
  check('ikkinchi hisob yaratildi', Boolean(otherToken && otherId), other.status);

  const today = localDay(new Date());
  const startsOn = addDays(today, -30);

  const planRow = await ins('roadmaps', {
    user_id: userId, title: 'Smart test rejasi', goal_career: 'Test kasbi', goal_career_slug: 'test-kasbi',
    summary: 'summary', status: 'active', source: 'assessment', starts_on: startsOn, target_date: addDays(today, 300),
    time_band: 's30_60', daily_minutes: 45, days_per_week: 3, preferred_time: 'varies', current_level: 'intermediate',
    plan_inputs: { dailyMinutes: 45, daysPerWeek: 3, preferredTime: 'varies', level: 'intermediate' },
  }, SERVICE);
  const roadmapId = planRow.row?.id;
  check('reja qatori yozildi (yangi ustunlar bilan)', Boolean(roadmapId), planRow.text?.slice(0, 200));

  const stageRow = await ins('roadmap_stages', {
    roadmap_id: roadmapId, title: 'Bosqich 1', description: 'desc',
    timeframe: `${startsOn}/${addDays(today, 60)}`, order_index: 0,
  }, SERVICE);
  const stageId = stageRow.row?.id;
  check('bosqich yozildi', Boolean(stageId), stageRow.text?.slice(0, 200));

  // [due offseti (kun), daqiqa, bajarilganmi]
  const taskSeed = [[-20, 45, false], [-19, 45, false], [-14, 45, false], [-6, 45, false],
    [-1, 45, false], [0, 45, true], [2, 45, false], [5, 45, false]];
  const taskIds = [];
  for (const [i, [off, minutes, done]] of taskSeed.entries()) {
    const due = addDays(today, off);
    const r = await ins('roadmap_tasks', {
      stage_id: stageId, user_id: userId, title: `Vazifa ${i + 1}`, task_type: 'general',
      due_date: due, is_completed: done, completed_at: done ? noon(due) : null,
      minutes_est: minutes, week_no: Math.floor((30 + off) / 7) + 1, order_index: i,
    }, SERVICE);
    if (r.row?.id) taskIds.push(r.row.id);
  }
  check('8 ta vazifa yozildi (1 tasi bajarilgan)', taskIds.length === 8, taskIds.length);

  const todayStat = await sel('study_day_stats', `user_id=eq.${userId}&day=eq.${today}&select=tasks_done,minutes_done,minutes_planned`, SERVICE);
  check('kunlik hisob trigger orqali toʻldi', todayStat.data?.[0]?.tasks_done === 1 && todayStat.data?.[0]?.minutes_done === 45, todayStat.data);
  // `minutes_planned` — daqiqa, vazifalar soni EMAS (bir xil 45, agar son
  // yozilganda 1 boʻlardi — panel «qolgan vaqt»ni shundan oladi).
  check('minutes_planned daqiqada (sonda emas)', todayStat.data?.[0]?.minutes_planned === 45, todayStat.data?.[0]);

  const planRead = await sel('roadmaps', `id=eq.${roadmapId}&select=time_band,daily_minutes,days_per_week,current_level,plan_inputs,replan_count`, SERVICE);
  check('reja yangi ustunlari oʻqildi', planRead.data?.[0]?.days_per_week === 3 && planRead.data?.[0]?.replan_count === 0, planRead.data);
  const badTask = await ins('roadmap_tasks', { stage_id: stageId, user_id: userId, title: 'x', minutes_est: 900 }, SERVICE);
  check('minut chegarasi CHECK bilan qoralangan', badTask.status >= 400, badTask.status);
  const badBand = await ins('roadmaps', { user_id: userId, title: 'y', time_band: 'nope' }, SERVICE);
  check('time_band CHECK ishlaydi', badBand.status >= 400, badBand.status);
  // Sana sinovlari chetda yordamchi reja qoldirmasin (cadence uni ham olardi).
  await del('roadmaps', `user_id=eq.${userId}&title=eq.y`, SERVICE);

  // ================================================= 2. JS ↔ SQL o'qish kunlari
  sec('2. Oʻqish kunlari JS va SQL da bir xil');
  const anchor = (((new Date(`${startsOn}T00:00:00Z`).getUTCDay()) + 6) % 7);
  check('studySchedule.ts bundle topildi', Boolean(schedule?.studyWeekdays), '.cache/study-schedule.mjs yoʻq — `npm run db:smart:test` orqali yugurtiring');
  for (const n of [1, 2, 3, 4, 5, 6, 7]) {
    const s = await rpc('study_weekday_set', { p_days: n, p_anchor: anchor }, token);
    check(`${n} kun — 0..6 oraligʻida ${Math.min(n, 7)} element`, Array.isArray(s.data) && s.data.length === Math.min(n, 7) && s.data.every(x => x >= 0 && x <= 6), s.data);
    if (schedule?.studyWeekdays) {
      const jsSet = schedule.studyWeekdays(n, anchor);
      check(`${n} kun — JS seti bilan bir xil`, JSON.stringify(jsSet) === JSON.stringify(s.data), { js: jsSet, sql: s.data });
    }
  }
  const wd = await rpc('study_weekday_of', { p_day: today }, token);
  check('study_weekday_of 0..6 qaytardi', Number.isInteger(wd.data) && wd.data >= 0 && wd.data <= 6, wd.data);
  /**
   * Kun freymi — eng nozik joy. SQL `isodow` bilan haqiqiy haftа kunini
   * qaytaradi, JS esa kun indeksidan hisoblaydi; siljish boʻlsa butun
   * oʻqish ritmi 3 kun oldinga suriladi (2026-12-15 da tuzatilgan xato).
   */
  if (schedule?.weekdayOf) {
    let frameSame = true;
    for (let i = -4; i <= 10; i += 1) {
      const d = addDays(today, i);
      const sql = await rpc('study_weekday_of', { p_day: d }, token);
      const js = schedule.weekdayOf(d);
      if (js !== sql.data) {
        frameSame = false;
        console.log(`   freym farqi ${d}: js=${js} sql=${sql.data}`);
      }
    }
    check('hafta kuni hisobi JS va SQL da bir xil (15 sana)', frameSame);
    const setJs = schedule.studyWeekdays(3, schedule.weekdayOf(startsOn) ?? 0);
    for (const d of [today, addDays(today, 1), addDays(today, 2), addDays(today, 5)]) {
      const sql = await rpc('study_weekday_of', { p_day: d }, token);
      check(
        `${d} — JS isStudyDay SQL seti bilan mos`,
        schedule.isStudyDay(d, setJs) === setJs.includes(sql.data),
        { js: schedule.isStudyDay(d, setJs), wd: sql.data },
      );
    }
  }
  const dayOf = await rpc('study_day_of', { p_moment: `${today}T21:00:00Z`, p_user: userId }, token);
  check('study_day_of vaqt mintaqasini hisobga oladi (21Z → ertaga)', dayStr(dayOf.data) === addDays(today, 1), dayOf.data);

  // ============================================ 3. kechikkanlarni qayta taqsimlash
  sec('3. roadmap_rebalance — kechikkanlar keyingi oʻqish kunlariga oʻtadi');
  const before = await sel('roadmap_tasks', `user_id=eq.${userId}&is_completed=is.false&due_date=lt.${today}&select=id,due_date`, SERVICE);
  check('rebalance oldidan 5 ta kechikkan vazifa bor', (before.data ?? []).length === 5, (before.data ?? []).length);

  const rb = await rpc('roadmap_rebalance', { p_roadmap_id: roadmapId, p_today: today }, token);
  check('rebalance 200', rb.status === 200, rb.text?.slice(0, 220));
  check('5 ta vazifa koʻchdi', rb.data?.moved === 5, rb.data);

  const after = await sel('roadmap_tasks', `user_id=eq.${userId}&is_completed=is.false&select=id,due_date,minutes_est&order=due_date.asc`, SERVICE);
  const openRows = after.data ?? [];
  const openDates = openRows.map(r => dayStr(r.due_date));
  check('oʻtmishda ochiq vazifa qolmadi', openDates.filter(d => d < today).length === 0, openDates);
  check('sanalar bugundan ortga siljimadi', openDates.every(d => d >= today), openDates);
  const perDay = new Map();
  const minutesPerDay = new Map();
  openRows.forEach(r => {
    perDay.set(r.due_date, (perDay.get(r.due_date) ?? 0) + 1);
    minutesPerDay.set(r.due_date, (minutesPerDay.get(r.due_date) ?? 0) + Number(r.minutes_est ?? 0));
  });
  const busiest = Math.max(...perDay.values());
  check('bir kunda 4 tadan koʻp vazifa yigʻilmadi', busiest <= 4, { perDay: [...perDay.entries()] });
  check('kunlik budjet 45 daqiqadan oshmaydi', Math.max(...minutesPerDay.values()) <= 45, [...minutesPerDay.entries()]);
  const logs = await sel('roadmap_task_logs', `user_id=eq.${userId}&action=eq.rescheduled&select=task_id,from_date,to_date,minutes,roadmap_id`, SERVICE);
  const studyWd = (await rpc('study_weekday_set', { p_days: 3, p_anchor: anchor }, token)).data ?? [];
  // Faqat KOʻCHGAN sanalar tekshiriladi: dvigatel qoʻygan kelgusi vazifalar
  // boshqa kunlarda boʻlishi mumkin — ular rebalance ishi emas.
  const movedDates = (logs.data ?? []).map(l => dayStr(l.to_date));
  const offCadence = movedDates.filter(d => {
    const w = ((new Date(`${d}T00:00:00Z`).getUTCDay() + 6) % 7);
    return !studyWd.includes(w);
  });
  check('koʻchgan sanalar oʻqish kunlariga tushdi', movedDates.length === 5 && offCadence.length === 0, { offCadence, movedDates, studyWd });

  check('har bir koʻchish jurnalga yozildi', (logs.data ?? []).length === 5, (logs.data ?? []).length);
  check('jurnalda from < to va daqiqa saqlangan', (logs.data ?? []).every(l => l.from_date < l.to_date && l.minutes === 45 && l.roadmap_id === roadmapId), logs.data?.slice(0, 2));

  const replans = await sel('roadmap_replans', `roadmap_id=eq.${roadmapId}&select=reason,moved_count,detail`, SERVICE);
  check('qayta taqsimlash tarixi yozildi', replans.data?.[0]?.reason === 'overdue' && replans.data?.[0]?.moved_count === 5, replans.data);
  check('detail massivida vazifa/sanalar bor', Array.isArray(replans.data?.[0]?.detail) && replans.data[0].detail.length === 5 && Boolean(replans.data[0].detail[0].task_id), replans.data?.[0]?.detail);
  const planAfter = await sel('roadmaps', `id=eq.${roadmapId}&select=replan_count,last_replan_at`, SERVICE);
  check('replan_count 1 ga oʻsdi va sana qoʻyildi', planAfter.data?.[0]?.replan_count === 1 && Boolean(planAfter.data?.[0]?.last_replan_at), planAfter.data);

  const rb2 = await rpc('roadmap_rebalance', { p_roadmap_id: roadmapId, p_today: today }, token);
  check('takroriy rebalance hech narsa koʻchirmaydi', rb2.data?.moved === 0, rb2.data);
  const replanCount2 = await sel('roadmap_replans', `roadmap_id=eq.${roadmapId}&select=id`, SERVICE);
  check('harakatsiz chaqiruv tarixga yozilmaydi', (replanCount2.data ?? []).length === 1, (replanCount2.data ?? []).length);

  const rbOther = await rpc('roadmap_rebalance', { p_roadmap_id: roadmapId, p_today: today }, otherToken);
  check('begona reja rebalance qilinmaydi', rbOther.status >= 400, { status: rbOther.status, data: rbOther.data });
  const rbMissing = await rpc('roadmap_rebalance', { p_roadmap_id: '00000000-0000-0000-0000-000000000000', p_today: today }, token);
  check('mavjud boʻlmagan reja xato beradi', rbMissing.status >= 400, rbMissing.status);

  // ======================================================== 4. streak / ritm
  sec('4. Streak — dam olish kunlari uzmaydi');
  const cad = await rpc('study_cadence', { p_user: userId }, token);
  check('cadence reja ustunlaridan keldi', cad.data?.daysPerWeek === 3 && cad.data?.dailyMinutes === 45 && cad.data?.startsOn === startsOn, cad.data);
  // Streak sanalari bugungi kundan mustaqil boʻlishi uchun ritm 7 kunga
  // oʻtkaziladi: har bir kun oʻqish kuni, ketma-ketlik aniq sanaladi.
  await patch('roadmaps', `id=eq.${roadmapId}`, { days_per_week: 7 }, SERVICE);
  const streak0 = await rpc('study_streak', { p_user: userId }, token);
  check('bugun bajarilgan → current 1', streak0.data?.current === 1, streak0.data);
  check('activeDays = 1', streak0.data?.activeDays === 1, streak0.data);

  for (const off of [-1, -2, -4]) {
    const day = addDays(today, off);
    await ins('roadmap_tasks', {
      stage_id: stageId, user_id: userId, title: `Oʻtmish ${off}`, task_type: 'skill',
      due_date: day, is_completed: true, completed_at: noon(day), minutes_est: 30, order_index: 90 + off,
    }, SERVICE);
  }
  // faol kunlar: bugun, -1, -2, -4 (-3 boʻsh) → ritm -3 da toʻxtaydi.
  const streak1 = await rpc('study_streak', { p_user: userId }, token);
  check('3 ketma-ket kun, boʻsh kun ritmni uzadi → current 3', streak1.data?.current === 3, streak1.data);
  check('best ≥ current', (streak1.data?.best ?? 0) >= streak1.data?.current, streak1.data);
  check('activeDays 4 ga oʻsdi', streak1.data?.activeDays === 4, streak1.data);

  const gap = addDays(today, -3);
  const rest = await rpc('set_rest_day', { p_day: gap, p_on: true }, token);
  check('dam olish kuni qab qilindi', rest.status === 200 || rest.status === 204, { status: rest.status, data: rest.data });
  const restRow = await sel('study_day_stats', `user_id=eq.${userId}&day=eq.${gap}&select=rest_day,tasks_done`, SERVICE);
  check('dam kuni boʻsh qator sifatida turadi', restRow.data?.[0]?.rest_day === true && restRow.data?.[0]?.tasks_done === 0, restRow.data);
  const streak2 = await rpc('study_streak', { p_user: userId }, token);
  check('dam olish kuni ritmni uzmaydi (current 4)', streak2.data?.current === 4, streak2.data);

  // Bajarilgan belgisini olsak — kun hisobi qayta hisoblanadi, streak yonmaydi.
  const doneToday = await sel('roadmap_tasks', `user_id=eq.${userId}&is_completed=is.true&due_date=eq.${today}&select=id`, SERVICE);
  const todayTaskId = doneToday.data?.[0]?.id;
  if (todayTaskId) await patch('roadmap_tasks', `id=eq.${todayTaskId}`, { is_completed: false, completed_at: null }, SERVICE);
  const statsNow = await rpc('study_stats', { p_user: userId }, token);
  check('belgi olingach kun hisobi 0 ga qaytdi', statsNow.data?.todayDone === 0, statsNow.data?.todayDone);
  check('bugun bajarmagan streakni nolga tushirmaydi', (statsNow.data?.streak?.current ?? 0) >= 3, statsNow.data?.streak);
  if (todayTaskId) await patch('roadmap_tasks', `id=eq.${todayTaskId}`, { is_completed: true, completed_at: noon(today) }, SERVICE);

  // =============================================== 5. statistika (dashboard)
  sec('5. study_stats — kundalik dashboard maydonlari');
  const stats = await rpc('study_stats', { p_user: userId }, token);
  check('200', stats.status === 200, stats.status);
  const need = ['today', 'streak', 'tasksDone', 'tasksTotal', 'lateCount', 'todayTasks', 'todayDone',
    'todayMinutesPlanned', 'todayMinutesDone', 'week', 'prevWeekDone', 'month', 'progress', 'replanCount', 'badges', 'days'];
  check('barcha maydonlar qaytdi', need.every(k => k in (stats.data ?? {})), need.filter(k => !(k in (stats.data ?? {}))));
  check('lateCount rebalancedan keyin 0', stats.data?.lateCount === 0, stats.data?.lateCount);
  check('tasksTotal = 11', stats.data?.tasksTotal === 11, stats.data);
  const dueToday = await sel('roadmap_tasks', `user_id=eq.${userId}&due_date=eq.${today}&select=minutes_est`, SERVICE);
  const plannedToday = (dueToday.data ?? []).reduce((n, r) => n + Number(r.minutes_est || 0), 0);
  check('todayMinutesPlanned = bugungi vazifalar daqiqasi', stats.data?.todayMinutesPlanned === plannedToday, {
    stat: stats.data?.todayMinutesPlanned, rows: plannedToday,
  });
  check('tasksDone = 4', stats.data?.tasksDone === 4, stats.data);
  check('progress vazifalardan hisoblandi (4/11 → 36%)', stats.data?.progress === 36, stats.data?.progress);
  check('week obyekti toʻliq', ['done', 'planned', 'minutes', 'activeDays'].every(k => k in (stats.data?.week ?? {})), stats.data?.week);
  check('month obyekti toʻliq', ['done', 'weeks'].every(k => k in (stats.data?.month ?? {})), stats.data?.month);
  check('days ≤ 21 kun va sanalar toʻgʻri', Array.isArray(stats.data?.days) && stats.data.days.length <= 21 && stats.data.days.every(d => Boolean(d.day) && Number.isInteger(d.done)), (stats.data?.days ?? []).length);
  check('replanCount = 1', stats.data?.replanCount === 1, stats.data?.replanCount);
  check('javobda PII yoʻq', !JSON.stringify(stats.data ?? {}).includes('@test.local'), JSON.stringify(stats.data ?? {}).slice(0, 120));
  const statsOther = await rpc('study_stats', { p_user: userId }, otherToken);
  check('begona statistikani oʻqib boʻlmaydi', statsOther.status >= 400 || Object.keys(statsOther.data ?? {}).length === 0, { status: statsOther.status, data: statsOther.data });
  const statsAnon = await rpc('study_stats', {}, ANON);
  check('mehmon study_stats dan maʼlumot olmaydi', statsAnon.status >= 400 || Object.keys(statsAnon.data ?? {}).length === 0, { status: statsAnon.status, data: statsAnon.data });

  // ======================================================= 6. yutuqlar
  sec('6. sync_achievements — faqat haqiqiy shartlar');
  const ach0 = await rpc('sync_achievements', { p_user: userId }, token);
  check('first_task oʻtildi', (ach0.data ?? []).includes('first_task'), ach0.data);
  check('three_days oʻtildi (3 turli kun)', (ach0.data ?? []).includes('three_days'), ach0.data);
  check('yarim/bosqich/4 hafta sharti yoʻq — oʻlmaydi', !['half_way', 'stage_clear', 'four_weeks'].some(c => (ach0.data ?? []).includes(c)), ach0.data);
  const ach1 = await rpc('sync_achievements', { p_user: userId }, token);
  check('takror chaqiruv boʻsh massiv qaytaradi', Array.isArray(ach1.data) && ach1.data.length === 0, ach1.data);

  const openRows2 = await sel('roadmap_tasks', `user_id=eq.${userId}&is_completed=is.false&select=id`, SERVICE);
  // Bajarilgan sanalar oʻtmishga tarqaladi — 4 turli hafta shartini sinash uchun.
  for (const [i, row] of (openRows2.data ?? []).entries()) {
    const day = addDays(today, -(i * 4 + 2));
    await patch('roadmap_tasks', `id=eq.${row.id}`, { is_completed: true, completed_at: noon(day) }, SERVICE);
  }
  const ach2 = await rpc('sync_achievements', { p_user: userId }, token);
  const earned = [...(ach2.data ?? []), ...((await sel('user_achievements', `user_id=eq.${userId}&select=code`, SERVICE)).data ?? []).map(r => r.code)];
  check('hammasi bajarilgach stage_clear', earned.includes('stage_clear'), { fresh: ach2.data, earned });
  check('half_way oʻtildi', earned.includes('half_way'), earned);
  check('four_weeks oʻtildi (4 turli hafta)', earned.includes('four_weeks'), earned);
  check('yutuq sanasi saqlangan', (await sel('user_achievements', `user_id=eq.${userId}&select=earned_at`, SERVICE)).data?.[0]?.earned_at, 'earned_at');
  const achOther = await rpc('sync_achievements', { p_user: userId }, otherToken);
  check('begona yutuq sinamaydi', achOther.status >= 400 || Array.isArray(achOther.data) && achOther.data.length === 0, { status: achOther.status, data: achOther.data });

  const achList = await sel('achievements', 'select=code,title,note,icon&order=sort_order.asc', token);
  check('yutuq katalogi oʻqiladi (5 ta)', (achList.data ?? []).length === 5, (achList.data ?? []).length);
  check('katalog matnlari toʻliq', (achList.data ?? []).every(a => a.title && a.note && a.icon), achList.data?.[0]);
  const achAnon = await sel('achievements', 'select=code&limit=5', ANON);
  check('anon katalogni oʻqimaydi (RLS)', (achAnon.data ?? []).length === 0, achAnon.data);

  // ================================================= 7. boshqa hisobdan yashirish
  sec('7. RLS — faqat oʻz maʼlumoti');
  for (const table of ['roadmap_task_logs', 'roadmap_replans', 'study_day_stats', 'user_achievements']) {
    const own = await sel(table, 'select=*&limit=50', token);
    const foreign = await sel(table, 'select=*&limit=50', otherToken);
    check(`${table}: oʻz qatorlari koʻrinadi`, Array.isArray(own.data) && own.data.length > 0, { status: own.status, n: (own.data ?? []).length });
    check(`${table}: begona qatorlar koʻrinmaydi`, (foreign.data ?? []).length === 0, { status: foreign.status, n: (foreign.data ?? []).length });
    const anon = await sel(table, 'select=*&limit=5', ANON);
    check(`${table}: mehmonga yopiq`, (anon.data ?? []).length === 0, anon.data);
  }
  const foreignPref = await ins('learning_preferences', { user_id: userId, daily_minutes: 15 }, otherToken);
  check('begona user_id bilan preferens yozib boʻlmaydi', foreignPref.status >= 400, foreignPref.status);
  const foreignLog = await ins('roadmap_task_logs', { user_id: otherId, action: 'started' }, token);
  const logRows = await sel('roadmap_task_logs', `user_id=eq.${otherId}&select=id`, SERVICE);
  check('begona user_id bilan jurnal yozib boʻlmaydi', foreignLog.status >= 400 || (logRows.data ?? []).length === 0, { status: foreignLog.status, rows: (logRows.data ?? []).length });

  // ============================================ 8. preferenslar + qayta hisob
  sec('8. learning_preferences — javoblar saqlanadi');
  const pref = await req('POST', '/rest/v1/learning_preferences?on_conflict=user_id', {
    token,
    body: {
      user_id: userId, time_band: 'h1_2', daily_minutes: 90, days_per_week: 5, preferred_time: 'evening',
      current_level: 'good', goal_career_slug: 'test-kasbi', goal_career: 'Test kasbi', horizon_choice: 'm6',
      timezone: 'Asia/Tashkent', setup_done: true, answers: { q1: 'h1_2', q2: 5 },
    },
  });
  check('preferens yozildi', pref.status === 200 || pref.status === 201, { status: pref.status, data: pref.data });
  const prefRead = await sel('learning_preferences', `user_id=eq.${userId}&select=time_band,daily_minutes,setup_done,answers,updated_at`, token);
  check('preferens oʻqildi (answers jsonb)', prefRead.data?.[0]?.time_band === 'h1_2' && prefRead.data?.[0]?.setup_done === true && prefRead.data?.[0]?.answers?.q1 === 'h1_2', prefRead.data);
  check('updated_at trigger bilan yangilandi', Boolean(prefRead.data?.[0]?.updated_at), prefRead.data?.[0]?.updated_at);
  const cad2 = await rpc('study_cadence', { p_user: userId }, token);
  check('cadence endi preferensdan keldi (5 kun / 90 daqiqa)', cad2.data?.daysPerWeek === 5 && cad2.data?.dailyMinutes === 90, cad2.data);
  const badPref = await req('POST', '/rest/v1/learning_preferences?on_conflict=user_id', { token, body: { user_id: userId, daily_minutes: 900 } });
  check('budjet chegarasi CHECK bilan qoralangan', badPref.status >= 400, badPref.status);
  const badLevel = await req('POST', '/rest/v1/learning_preferences?on_conflict=user_id', { token, body: { user_id: userId, current_level: 'expert' } });
  check('level qiymati CHECK bilan qoralangan', badLevel.status >= 400, badLevel.status);
  const prefForeign = await sel('learning_preferences', 'select=*&limit=10', otherToken);
  const prefAnon = await sel('learning_preferences', 'select=*&limit=10', ANON);
  check('preferens begona/mehmonga koʻrinmaydi', (prefForeign.data ?? []).length === 0 && (prefAnon.data ?? []).length === 0, { other: (prefForeign.data ?? []).length, anon: (prefAnon.data ?? []).length });

  // ================================================= 9. vazifa jurnali + start
  sec('9. Vazifa holat oʻzgarishlari');
  const startRes = await ins('roadmap_task_logs', { user_id: userId, roadmap_id: roadmapId, task_id: taskIds[6], action: 'started', minutes: null }, token);
  check('«boshlash» jurnali yozildi', startRes.status === 201, { status: startRes.status, data: startRes.data });
  const startedAt = await patch('roadmap_tasks', `id=eq.${taskIds[6]}`, { started_at: new Date().toISOString() }, token);
  check('started_at ustuni yoziladi', Boolean(one(startedAt)?.started_at), startedAt.text?.slice(0, 160));
  const courseRow = await sel('courses', 'status=eq.published&select=id,title&limit=1', SERVICE);
  const anyCourseId = one(courseRow)?.id;
  const material = await patch('roadmap_tasks', `id=eq.${taskIds[6]}`, { ref_table: 'courses', ref_id: anyCourseId }, token);
  check('material havolasi (ref_table=courses) qab qilindi', material.status < 400 && Boolean(anyCourseId), { status: material.status, anyCourseId });
  const badRef = await patch('roadmap_tasks', `id=eq.${taskIds[6]}`, { ref_table: 'videos' }, token);
  check('begona ref_table rad etildi', badRef.status >= 400, badRef.status);
  const ownLogs = await sel('roadmap_task_logs', 'select=user_id&limit=50', token);
  check('jurnalda faqat oʻz qatorlari', (ownLogs.data ?? []).length > 0 && ownLogs.data.every(l => l.user_id === userId), (ownLogs.data ?? []).length);

  // ============================================= 10. tozalash (idempotentlik)
  sec('10. Belgi olingach kun hisobi tozalanadi');
  const restStill0 = await sel('study_day_stats', `user_id=eq.${userId}&day=eq.${gap}&select=rest_day`, SERVICE);
  check('dam kuni yozuvi mavjud', restStill0.data?.[0]?.rest_day === true, restStill0.data);
  const completed = await sel('roadmap_tasks', `user_id=eq.${userId}&is_completed=is.true&select=id`, SERVICE);
  for (const row of completed.data ?? []) await del('roadmap_tasks', `id=eq.${row.id}`, SERVICE);
  const emptyDay = await sel('study_day_stats', `user_id=eq.${userId}&day=eq.${addDays(today, -14)}`, SERVICE);
  check('vazifa oʻchirilgach boʻsh kun qatori qolmaydi', (emptyDay.data ?? []).length === 0, emptyDay.data);
  const restStill = await sel('study_day_stats', `user_id=eq.${userId}&day=eq.${gap}&select=rest_day,tasks_done`, SERVICE);
  check('oʻquvchi belgilagan dam kuni saqlanadi', restStill.data?.[0]?.rest_day === true, restStill.data);
  const prog = await sel('roadmaps', `id=eq.${roadmapId}&select=progress`, SERVICE);
  check('progress triggeri vazifa oʻchgach ham qayta hisoblaydi', Number.isInteger(prog.data?.[0]?.progress), prog.data);
  const replanOff = await del('roadmap_replans', `roadmap_id=eq.${roadmapId}`, token);
  check('reja egasi tarixni tozalay oladi', replanOff.status < 400, replanOff.status);
} catch (err) {
  check('test yugurishida istisno yoʻq', false, String(err?.message ?? err));
} finally {
  await running.close();
}

const failed = results.filter(([s]) => s === 'FAIL');
for (const [s, n, d] of results) {
  if (s === 'FAIL') console.log(`FAIL  ${n}${d ? ` → ${d}` : ''}`);
}
console.log(`\n${results.length - failed.length}/${results.length} tekshiruv oʻtdi.`);
process.exit(failed.length ? 1 : 0);
