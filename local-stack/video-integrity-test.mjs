/**
 * KURS VIDEOSI — oʻtkazib yubormaslik, ketma-ketlik qulfi, checkpoint savollari
 * va sizdirish izi testi (`20261217110000_video_integrity.sql` +
 * `20261217120000_video_lock_map.sql`).
 *
 * Jonli bazaga TEGMAYDI: `local-stack/pgdata` NUSXASIDA ishlaydi (AGENTS.md).
 * Maqsad — «video himoyalangan» degan soʻz HALOL ekanini isbotlash: kredit
 * devaqt bilan cheklangan (sakrash hisobga kirmaydi), qulf signed URLʼni
 * bermaydi, checkpoint javobi mijozga chiqarilmaydi, trace kodi egasini topadi.
 *
 *   npm run db:video:test
 *   rm -rf local-stack/pgdata-video-test && npm run db:video:test
 */
process.env.KELESHEK_PGDATA ??= 'local-stack/pgdata-video-test';
const PORT = Number(process.env.KELESHEK_VIDEO_PORT ?? 54398);
const MIGRATIONS = [
  'supabase/migrations/20261217110000_video_integrity.sql',
  'supabase/migrations/20261217120000_video_lock_map.sql',
];
const DUR = 100;          // fixture videoning soniyasi
const WARP = 12;          // heartbeat orasidagi simulyatsiya qilingan devaqti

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
  results.push([cond ? 'ok' : 'FAIL', `${group} · ${name}`, show(detail ?? '').slice(0, 300)]);
  return cond;
};

const { startStack } = await import('./server.mjs');
const running = await startStack({ port: PORT, quiet: true });
for (const file of MIGRATIONS) await running.stack.exec(readFileSync(file, 'utf8'));

const BASE = `http://127.0.0.1:${PORT}`;
const ANON = running.secret.anonKey;
const { createClient } = await import('@supabase/supabase-js');
const service = createClient(BASE, running.secret.serviceRoleKey, {
  auth: { persistSession: false, autoRefreshToken: false, storageKey: 'keleshek-video-test-service' },
});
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
  const email = `video-${label}-${Date.now()}-${Math.floor(Math.random() * 1e4)}@example.uz`;
  const res = await fetch(`${BASE}/auth/v1/signup`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', apikey: ANON },
    body: JSON.stringify({ email, password: 'Test-12345-parol', data: { full_name: `Videotest ${label}` } }),
  });
  const created = await res.json();
  const token = created.session?.access_token ?? created.access_token;
  const id = created.session?.user?.id ?? created.user?.id ?? created.id;
  if (!token) throw new Error(`signup(${label}): ` + JSON.stringify(created).slice(0, 160));
  await sql(`UPDATE public.profiles SET role = $2 WHERE id = $1`, [id, role]);
  if (role === 'super_admin' || role === 'admin') {
    await sql(`INSERT INTO public.user_roles (user_id, role) VALUES ($1,$2) ON CONFLICT DO NOTHING`, [id, role]);
  }
  made.push(id);
  return { token, id };
}

/** `video-playback` Edge Function — lokal stack uni haqiqiy kod bilan bajaradi. */
const playback = async (token, extra = {}) => {
  const res = await fetch(`${BASE}/functions/v1/video-playback`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', apikey: ANON, authorization: `Bearer ${token}` },
    body: JSON.stringify(extra),
  });
  return { status: res.status, body: await res.json().catch(() => null) };
};

/** Devaqtni oldinga suradi: heartbeatʼlar orasidagi haqiqiy kutishni simulyatsiya qiladi. */
const advanceClock = async (userId, videoFileId, seconds) =>
  sql(`UPDATE public.video_watch_history SET last_watched_at = now() - ($3 || ' seconds')::interval
        WHERE user_id = $1 AND video_file_id = $2`, [userId, videoFileId, String(seconds)]);

const history = async (userId, videoFileId) =>
  (await service.from('video_watch_history')
    .select('effective_seconds, furthest_position, skip_events, completion_percentage, completed, last_position')
    .eq('user_id', userId).eq('video_file_id', videoFileId).maybeSingle()).data;

const made = [];
const madeCourses = [];

try {
  /* ------------------------------------------------ 0. fixture: kurs + 4 dars */
  sec('0. Kurs va darslar');
  const teacher = await newUser('teacher', 'teacher');
  const student = await newUser('student');
  const other = await newUser('boshqa-ocsuvchi');
  const admin = await newUser('admin', 'super_admin');

  const bytes = Buffer.from('KELESHEK-VIDEO-INTEGRITY-FIXTURE');
  const course = (await service.from('courses').insert({
    teacher_id: teacher.id, title: 'Integritet kursi', description: 'Test', category: 'Dasturlash',
    price: 0, is_free: true, status: 'published', moderation_status: 'approved',
  }).select('id').single()).data;
  madeCourses.push(course.id);
  const mod = (await service.from('course_modules').insert({ course_id: course.id, title: '1-modul', order_index: 1 })
    .select('id').single()).data;
  const lessonA = (await service.from('lessons').insert({
    module_id: mod.id, title: 'A: video (qulf oʻrnatilgan)', content_type: 'video',
    video_duration: DUR, order_index: 1, requires_previous: true,
  }).select('id, title').single()).data;
  const lessonB = (await service.from('lessons').insert({
    module_id: mod.id, title: 'B: keyingi video', content_type: 'video',
    video_duration: DUR, order_index: 2,
  }).select('id').single()).data;
  const lessonC = (await service.from('lessons').insert({
    module_id: mod.id, title: 'C: matn dars (videosi yoʻq)', content_type: 'text',
    text_content: 'Matn', order_index: 3, requires_previous: true,
  }).select('id').single()).data;
  const lessonD = (await service.from('lessons').insert({
    module_id: mod.id, title: 'D: matndan keyingi dars', content_type: 'video',
    video_duration: DUR, order_index: 4,
  }).select('id').single()).data;

  const fileFor = async (lessonId, key) => {
    await service.storage.from('videos').upload(key, bytes, { contentType: 'video/mp4' });
    return (await service.from('video_files').insert({
      lesson_id: lessonId, original_filename: `${key}.mp4`, storage_path: key,
      duration: DUR, processing_status: 'completed',
    }).select('id').single()).data;
  };
  const fileA = await fileFor(lessonA.id, `videotest/a-${Date.now()}.mp4`);
  const fileB = await fileFor(lessonB.id, `videotest/b-${Date.now()}.mp4`);
  await service.from('course_enrollments').insert({
    user_id: student.id, course_id: course.id, amount_paid: 0, payment_status: 'completed',
  });

  const cols = await sql(
    `SELECT table_name, column_name FROM information_schema.columns
      WHERE table_schema='public' AND (
        (table_name='video_watch_history' AND column_name IN ('effective_seconds','furthest_position','skip_events'))
        OR (table_name='quiz_questions' AND column_name='at_seconds')
        OR (table_name='lessons' AND column_name='requires_previous'))`,
  );
  check('yangi ustunlar yaratildi (5 tasi)', cols.length === 5, cols.map(c => `${c.table_name}.${c.column_name}`).join(', '));
  const [legacy] = await sql(
    `SELECT count(*)::int AS nul,
            (SELECT column_default::text FROM information_schema.columns
              WHERE table_schema='public' AND table_name='lessons' AND column_name='requires_previous') AS dflt
       FROM public.lessons WHERE requires_previous IS NULL`,
  );
  check('ustun NOT NULL DEFAULT false (mavjud darslar qulflanmagan)', legacy.nul === 0 && legacy.dflt === 'false',
    JSON.stringify(legacy));

  /* ------------------------------------- 1. oʻtkazib yuborish hisobga kirmaydi */
  sec('1. Sakrash kredit bermaydi');
  const denied = await playback(other.token, { action: 'init_session', lessonId: lessonA.id });
  check('yozilmagan oʻquvchi sessiya ola olmaydi', denied.status === 403, denied.status);

  const init = await playback(student.token, { action: 'init_session', lessonId: lessonA.id });
  check('sessiya ochildi', init.status === 200 && !!init.body?.signedUrl, `${init.status} ${JSON.stringify(init.body).slice(0, 120)}`);
  check('boshida yurish chegarasi 0', init.body?.allowedSeconds === 0, init.body?.allowedSeconds);
  check('maksimal tezlik serverdan keladi', init.body?.maxRate === 1.5, init.body?.maxRate);
  const traceCode = / \| ([A-Z0-9]{6}) \| /.exec(init.body?.watermarkText ?? '')?.[1] ?? null;
  check('suv belgisida 6 belgili iz kodi bor', !!traceCode, init.body?.watermarkText);
  const st = init.body.sessionToken;

  // Butun videoni oxirigacha sakrab oʻtish — kredit 0, «oʻtkazib yuborish» sanaladi.
  const jump = await playback(student.token, { action: 'heartbeat', sessionToken: st, currentTime: DUR });
  check('sakrash chegarani kengaytirmadi', jump.body?.allowedSeconds === 0, JSON.stringify(jump.body).slice(0, 160));
  check('sakrash hisobga olinmagan vaqt qoʻshmadi', jump.body?.effectiveSeconds === 0, jump.body?.effectiveSeconds);
  check('sakrash belgilandi', jump.body?.skipped === true && jump.body?.skipEvents === 1, `skipped=${jump.body?.skipped} n=${jump.body?.skipEvents}`);
  check('sakrash darsni tugatmadi', jump.body?.completed === false && jump.body?.lessonPercent === 0, jump.body?.lessonPercent);
  const jumpProgress = (await service.from('lesson_progress').select('progress, completed')
    .eq('user_id', student.id).eq('lesson_id', lessonA.id).maybeSingle()).data;
  check('lesson_progress aldamchi yozuvdan keyin ham 0%', !jumpProgress || (Number(jumpProgress.progress) === 0 && !jumpProgress.completed),
    JSON.stringify(jumpProgress));

  // Haqiqiy koʻrish: har heartbeat orasida ~12s devaqti oʻtadi → 12s kredit.
  await advanceClock(student.id, fileA.id, WARP);
  const b1 = await playback(student.token, { action: 'heartbeat', sessionToken: st, currentTime: 12 });
  check('devaqti kabi kredit berildi (12s)', b1.body?.allowedSeconds === 12, b1.body?.allowedSeconds);
  await advanceClock(student.id, fileA.id, WARP);
  const b2 = await playback(student.token, { action: 'heartbeat', sessionToken: st, currentTime: 24 });
  check('davom etib yurildi (24s)', b2.body?.allowedSeconds === 24, b2.body?.allowedSeconds);

  // Yana sakrash: 24 → 90, lekin faqat 12s oʻtgan → kredit ≤ 24 (MAX_CREDIT_RATE 2.0).
  await advanceClock(student.id, fileA.id, WARP);
  const b3 = await playback(student.token, { action: 'heartbeat', sessionToken: st, currentTime: 90 });
  check('sakrab oldinga yurish cheklangan', b3.body?.allowedSeconds === 48, b3.body?.allowedSeconds);
  check('chekovdan oshgan qism sanaldi', b3.body?.skipped === true, JSON.stringify(b3.body).slice(0, 120));

  // Orqaga qaytib koʻrish chegarani oshirmaydi, lekin «sakrash» ham emas.
  await advanceClock(student.id, fileA.id, WARP);
  const b4 = await playback(student.token, { action: 'heartbeat', sessionToken: st, currentTime: 10 });
  check('orqaga qaytish chegarani buzdi', b4.body?.allowedSeconds === 48, b4.body?.allowedSeconds);
  check('orqaga qaytish sakrash deb sanalmadi', b4.body?.skipped === false, b4.body?.skipped);

  /* --- qulf yopiq: A hali 95%ga yetmagan --- */
  sec('2b. Keyingi dars qulfi — A hali tugamagan');
  const lockB0 = await rpc('my_lesson_lock', { p_lesson_id: lessonB.id }, student.token);
  check('qulf yopiq va sababi koʻrsatiladi', lockB0.data?.locked === true && lockB0.data?.prev_lesson_id === lessonA.id,
    JSON.stringify(lockB0.data).slice(0, 200));
  const initB0 = await playback(student.token, { action: 'init_session', lessonId: lessonB.id });
  check('A tugamaganda B uchun signed URL berilmaydi', initB0.status === 403 && initB0.body?.error === 'sequence_locked',
    JSON.stringify(initB0.body).slice(0, 140));
  const teacherInit0 = await playback(teacher.token, { action: 'init_session', lessonId: lessonB.id });
  check('muallif uchun qulf yoʻq', teacherInit0.status === 200, `${teacherInit0.status} ${JSON.stringify(teacherInit0.body).slice(0, 120)}`);
  const lockA0 = await rpc('my_lesson_lock', { p_lesson_id: lessonA.id }, student.token);
  check('birinchi darsda qulf yoʻq', lockA0.data?.locked === false, JSON.stringify(lockA0.data));
  const lockD0 = await rpc('my_lesson_lock', { p_lesson_id: lessonD.id }, student.token);
  check('oldingi darsda video boʻlmasa qulf ishlamaydi', lockD0.data?.locked === false, JSON.stringify(lockD0.data));
  const spyLock = await rpc('lesson_sequence_lock', { p_lesson_id: lessonB.id, p_user_id: other.id }, student.token);
  check('begona foydalanuvchi holatini soʻrab boʻlmaydi', spyLock.status >= 400, `${spyLock.status} ${show(spyLock.data).slice(0, 120)}`);
  const clientHeartbeat = await rpc('record_watch_heartbeat', { p_session_id: fileA.id, p_position: 99, p_duration: DUR }, student.token);
  check('heartbeat funksiysasini mijoz chaqira olmaydi', clientHeartbeat.status >= 400,
    `${clientHeartbeat.status} ${show(clientHeartbeat.data).slice(0, 120)}`);

  sec('3. Tugatish faqat haqiqiy koʻrishdan');
  for (const pos of [72, 95, 100]) {
    await advanceClock(student.id, fileA.id, WARP);
    await playback(student.token, { action: 'heartbeat', sessionToken: st, currentTime: pos });
  }
  const hA = await history(student.id, fileA.id);
  check('chegara 100 soniyaga yetdi', hA?.furthest_position === DUR, JSON.stringify(hA));
  check('tarixda completed=true', hA?.completed === true, hA?.completed);
  const lastBeat = await playback(student.token, { action: 'heartbeat', sessionToken: st, currentTime: DUR });
  check('dars 100% deb qaytdi', lastBeat.body?.lessonPercent === 100 && lastBeat.body?.completed === true,
    JSON.stringify(lastBeat.body).slice(0, 140));
  const doneProgress = (await service.from('lesson_progress').select('progress, completed, completed_at')
    .eq('user_id', student.id).eq('lesson_id', lessonA.id).maybeSingle()).data;
  check('lesson_progress yakunlangan', doneProgress?.completed === true && Number(doneProgress.progress) === 100,
    JSON.stringify(doneProgress));

  /* ------------------------------------------------ parallel qurilmalar */
  sec('4. Bir necha qurilma kreditni koʻpaytirmaydi');
  const before = await history(student.id, fileA.id);
  const second = await playback(student.token, { action: 'init_session', lessonId: lessonB.id });
  const otherBeat = await playback(student.token, {
    action: 'heartbeat', sessionToken: second.body?.sessionToken, currentTime: DUR,
  });
  await advanceClock(student.id, fileA.id, 0);
  const after = await history(student.id, fileA.id);
  check('A videosining hisobi oʻzgarmadi', before?.effective_seconds === after?.effective_seconds,
    `${before?.effective_seconds} → ${after?.effective_seconds}`);
  check('B sessiyasi ham devaqti boʻlmaganda kredit bermaydi', otherBeat.body?.allowedSeconds === 0,
    JSON.stringify(otherBeat.body).slice(0, 140));

  /* ---------------------------------------------- 5. qulf A tugagach ochiladi */
  sec('5. Qulf — A tugagach ochildi');
  const lockB = await rpc('my_lesson_lock', { p_lesson_id: lessonB.id }, student.token);
  check('A tugagach B qulfi ochildi', lockB.status === 200 && lockB.data?.locked === false, JSON.stringify(lockB.data ?? lockB.text).slice(0, 160));
  const initB = await playback(student.token, { action: 'init_session', lessonId: lessonB.id });
  check('qulf oʻtgach signed URL berildi', initB.status === 200 && !!initB.body?.signedUrl, `${initB.status} ${JSON.stringify(initB.body).slice(0, 120)}`);

  // Qulfni «bajarilmagan»ga qaytarishning oʻzi ham mumkin emas: mijoz
  // lesson_progress.completed ustunini qoʻlda yaza olmaydi — bu
  // `20261211005000` triggeri (selftest tekshiradi).

  /* ------------------------------------------------------ 5. checkpoint savollari */
  sec('6. Video ichidagi savol');
  const ask = async (token, table, body) => {
    const r = await req('POST', `/rest/v1/${table}`, { token, body });
    return r;
  };
  const q1 = await ask(teacher.token, 'quiz_questions', {
    lesson_id: lessonA.id, question: 'Bu yerda nima deyildi?', options: ['Birinchi', 'Ikkinchi'],
    order_index: 1, at_seconds: 30,
  });
  check('ustoz checkpoint savoli qoʻsha oladi', q1.status === 201, `${q1.status} ${show(q1.data).slice(0, 140)}`);
  const qId = q1.data?.[0]?.id;
  const key = await ask(teacher.token, 'quiz_answer_keys', { quiz_question_id: qId, correct_answer: 'Birinchi' });
  check('javob alohida jadvalga yozildi', key.status === 201, `${key.status} ${show(key.data).slice(0, 120)}`);
  const q2 = await ask(teacher.token, 'quiz_questions', {
    lesson_id: lessonA.id, question: 'Dars oxiridagi savol', options: ['X', 'Y'], order_index: 2,
  });
  const q2Id = q2.data?.[0]?.id;
  await ask(teacher.token, 'quiz_answer_keys', { quiz_question_id: q2Id, correct_answer: 'X' });

  const cps = await rpc('my_lesson_checkpoints', { p_lesson_id: lessonA.id }, student.token);
  check('oʻquvchi faqat checkpoint savollarini oladi', cps.status === 200 && cps.data?.length === 1, JSON.stringify(cps.data).slice(0, 200));
  check('checkpoint soniyasi keldi', cps.data?.[0]?.at_seconds === 30, cps.data?.[0]?.at_seconds);
  const cpsJson = JSON.stringify(cps.data ?? {});
  // Variantlar oʻquvchiga KOʻRINADI (ular savolning qismi) — himoyalangan narsa:
  // toʻgʻri javob va izoh. Shu ikkalasi javobdan oldin qaytmasligi kerak.
  check('toʻgʻri javob va izoh mijozga chiqarilmaydi',
    cps.data?.length === 1 && !('correct_answer' in cps.data[0]) && !('explanation' in cps.data[0]), cpsJson.slice(0, 200));
  const cpsDenied = await rpc('my_lesson_checkpoints', { p_lesson_id: lessonA.id }, other.token);
  check('yozilmagan oʻquvchi savollarni oʻqiy olmaydi', cpsDenied.status >= 400, `${cpsDenied.status} ${show(cpsDenied.data).slice(0, 120)}`);

  const wrong = await rpc('grade_checkpoint', { p_question_id: qId, p_answer: 'Ikkinchi' }, student.token);
  check('notoʻgʻri javob rad etildi', wrong.status === 200 && wrong.data?.is_correct === false, JSON.stringify(wrong.data).slice(0, 160));
  check('notoʻgʻri javobdan keyin javob koʻrsatiladi', wrong.data?.correct_answer === 'Birinchi', wrong.data?.correct_answer);
  const right = await rpc('grade_checkpoint', { p_question_id: qId, p_answer: 'Birinchi' }, student.token);
  check('toʻgʻri javob qabul qilindi', right.data?.is_correct === true, JSON.stringify(right.data).slice(0, 160));
  check('toʻgʻri javobda javob matni qaytmaydi', right.data?.correct_answer === null, show(right.data?.correct_answer));
  const attempts = await sql(`SELECT is_correct FROM public.quiz_attempts WHERE user_id=$1 AND quiz_question_id=$2 ORDER BY created_at`,
    [student.id, qId]);
  check('urinishlar tarixi saqlandi', attempts.length === 2 && attempts[0].is_correct === false && attempts[1].is_correct === true,
    JSON.stringify(attempts));
  const answered = await rpc('my_lesson_checkpoints', { p_lesson_id: lessonA.id }, student.token);
  check('javob berilgan savol qayta soʻralmaydi', answered.data?.[0]?.answered_correct === true, JSON.stringify(answered.data).slice(0, 200));
  const isolate = await rpc('my_lesson_checkpoints', { p_lesson_id: lessonA.id }, teacher.token);
  check('boshqa hisob javob holatini koʻrmaydi', isolate.status >= 400 || isolate.data?.[0]?.answered_correct === false,
    JSON.stringify(isolate.data ?? isolate.status).slice(0, 160));
  const notCheckpoint = await rpc('grade_checkpoint', { p_question_id: q2Id, p_answer: 'X' }, student.token);
  check('checkpoint boʻlmagan savolni shu yoʻl bilan boʻlib boʻlmaydi', notCheckpoint.status >= 400,
    `${notCheckpoint.status} ${show(notCheckpoint.data).slice(0, 120)}`);

  /* ------------------------------------------------------------ 6. sizdirish izi */
  sec('7. Sizdirish izi');
  const trace = await rpc('admin_video_trace', { p_code: traceCode ?? '' }, admin.token);
  const match = trace.data?.matches?.[0];
  check('kod boʻyicha sessiya topildi', trace.status === 200 && (trace.data?.matches?.length ?? 0) >= 1, JSON.stringify(trace.data).slice(0, 200));
  check('topilgan yozuv oʻquvchi va darsni koʻrsatadi',
    match?.full_name === 'Videotest student' && match?.lesson_title === lessonA.title,
    JSON.stringify({ got: match?.lesson_title, want: lessonA.title, name: match?.full_name, skips: match?.skip_events }));
  const studentTrace = await rpc('admin_video_trace', { p_code: traceCode ?? '' }, student.token);
  check('oʻquvchi trace funksiysasini chaqira olmaydi', studentTrace.status >= 400,
    `${studentTrace.status} ${show(studentTrace.data).slice(0, 120)}`);
  const ghost = await rpc('admin_video_trace', { p_code: 'QQ7QQ7' }, admin.token);
  check('topilmasa boʻsh roʻyxat (uydirilmaydi)', Array.isArray(ghost.data?.matches) && ghost.data.matches.length === 0,
    JSON.stringify(ghost.data).slice(0, 140));

  /* ------------------------------------------------------- 7. holat saqlanadi */
  sec('8. Davomiylik');
  const reopen = await playback(student.token, { action: 'init_session', lessonId: lessonA.id });
  check('qayta ochilganda chegara tiklandi', reopen.body?.allowedSeconds === DUR, reopen.body?.allowedSeconds);
  const noJump = await playback(student.token, { action: 'heartbeat', sessionToken: reopen.body?.sessionToken, currentTime: 0 });
  check('yangi sessiya kreditni kamaytirmadi', noJump.body?.allowedSeconds === DUR, noJump.body?.allowedSeconds);

  /* ------------------------- 9. kurs boʻylab qulf xaritasi + savol muharriri */
  sec('9. Qulf xaritasi');
  const lessonE = (await service.from('lessons').insert({
    module_id: mod.id, title: 'E: yarim qolgan video', content_type: 'video',
    video_duration: DUR, order_index: 5, requires_previous: true,
  }).select('id, title').single()).data;
  const lessonF = (await service.from('lessons').insert({
    module_id: mod.id, title: 'F: E dan keyin', content_type: 'video',
    video_duration: DUR, order_index: 6,
  }).select('id, title').single()).data;
  await fileFor(lessonE.id, `videotest/e-${Date.now()}.mp4`);

  const map = await rpc('my_course_locks', { p_course_id: course.id }, student.token);
  const mapIds = (map.data ?? []).map(r => r.lesson_id);
  check('xarita faqat qulflangan darsni qaytaradi',
    map.status === 200 && mapIds.length === 1 && mapIds[0] === lessonF.id,
    `${map.status} ${JSON.stringify(mapIds)} / istalgan: ${lessonF.id}`);
  check('xarita sababli darsni ham beradi',
    map.data?.[0]?.prev_lesson_id === lessonE.id && map.data?.[0]?.prev_title === lessonE.title,
    JSON.stringify(map.data).slice(0, 200));
  const mapTeacher = await rpc('my_course_locks', { p_course_id: course.id }, teacher.token);
  check('muallif uchun qulf yoʻq', (mapTeacher.data ?? []).length === 0, JSON.stringify(mapTeacher.data).slice(0, 160));
  const mapAnon = await rpc('my_course_locks', { p_course_id: course.id });
  check('mehmon xaritani ola olmaydi', mapAnon.status >= 400, `${mapAnon.status} ${show(mapAnon.data).slice(0, 120)}`);
  const mapOutsider = await rpc('my_course_locks', { p_course_id: course.id }, other.token);
  check('yozilmagan hisob dars nomlarini ham olmaydi',
    mapOutsider.status === 200 && (mapOutsider.data ?? []).length === 0,
    `${mapOutsider.status} ${JSON.stringify(mapOutsider.data).slice(0, 160)}`);

  sec('10. Ustoz savol muharriri');
  const saved = await rpc('save_lesson_checkpoint', {
    p_lesson_id: lessonA.id, p_id: null, p_question: 'Muharrirdan qoʻshilgan',
    p_options: ['Bitta', 'Ikki', 'Uch'], p_correct: 'Ikki',
    p_explanation: 'Ikkinchi variant toʻgʻri.', p_at_seconds: 45,
  }, teacher.token);
  const cpId = saved.data?.id;
  check('savol + javob bitta soʻrovda yozildi', saved.status === 200 && !!cpId,
    `${saved.status} ${show(saved.data).slice(0, 160)}`);
  const badAnswer = await rpc('save_lesson_checkpoint', {
    p_lesson_id: lessonA.id, p_id: null, p_question: 'Yomon savol',
    p_options: ['A', 'B'], p_correct: 'C', p_explanation: null, p_at_seconds: 10,
  }, teacher.token);
  check('variantlar roʻyxatida boʻlmagan javob rad etildi', badAnswer.status >= 400,
    `${badAnswer.status} ${show(badAnswer.data).slice(0, 140)}`);
  const thinOptions = await rpc('save_lesson_checkpoint', {
    p_lesson_id: lessonA.id, p_id: null, p_question: 'Bir variantli',
    p_options: ['Faqat bitta'], p_correct: 'Faqat bitta', p_explanation: null, p_at_seconds: 10,
  }, teacher.token);
  check('2 ta variantdan kam boʻlsa rad etildi', thinOptions.status >= 400,
    `${thinOptions.status} ${show(thinOptions.data).slice(0, 140)}`);
  const foreignSave = await rpc('save_lesson_checkpoint', {
    p_lesson_id: lessonA.id, p_id: null, p_question: 'Begona ustoz',
    p_options: ['A', 'B'], p_correct: 'A', p_explanation: null, p_at_seconds: 12,
  }, other.token);
  check('begona hisob savol yza olmaydi', foreignSave.status >= 400,
    `${foreignSave.status} ${show(foreignSave.data).slice(0, 140)}`);
  const orphan = await sql(`SELECT count(*)::int AS n FROM public.quiz_questions WHERE question = 'Yomon savol'`);
  check('rad etilgan yozuv qator qoldirmadi', orphan[0]?.n === 0, JSON.stringify(orphan));

  const tList = await rpc('teacher_lesson_checkpoints', { p_lesson_id: lessonA.id }, teacher.token);
  const mine = (tList.data ?? []).find(r => r.id === cpId);
  check('ustoz roʻyxati javobni koʻrsatadi', tList.status === 200 && mine?.correct_answer === 'Ikki'
    && mine?.at_seconds === 45, JSON.stringify(mine).slice(0, 220));
  const studentList = await rpc('teacher_lesson_checkpoints', { p_lesson_id: lessonA.id }, student.token);
  check('oʻquvchi ustoz roʻyxatini oʻqiy olmaydi', studentList.status >= 400,
    `${studentList.status} ${show(studentList.data).slice(0, 140)}`);
  const seenByStudent = await rpc('my_lesson_checkpoints', { p_lesson_id: lessonA.id }, student.token);
  const leaked = JSON.stringify(seenByStudent.data ?? {}).includes('correct_answer');
  check('yangi savol oʻquvchiga javobsiz yetib keldi',
    (seenByStudent.data ?? []).some(r => r.at_seconds === 45) && !leaked,
    JSON.stringify(seenByStudent.data).slice(0, 220));

  const edited = await rpc('save_lesson_checkpoint', {
    p_lesson_id: lessonA.id, p_id: cpId, p_question: 'Muharrirdan tahrirlangan',
    p_options: ['Bitta', 'Ikki', 'Uch'], p_correct: 'Bitta', p_explanation: null, p_at_seconds: 50,
  }, teacher.token);
  const afterEdit = (await rpc('teacher_lesson_checkpoints', { p_lesson_id: lessonA.id }, teacher.token).then(r => r.data))
    ?.find(r => r.id === cpId);
  check('tahrir javobni almashtirdi', edited.status === 200 && afterEdit?.correct_answer === 'Bitta'
    && afterEdit?.at_seconds === 50, JSON.stringify(afterEdit).slice(0, 220));
  const wrongLesson = await rpc('save_lesson_checkpoint', {
    p_lesson_id: lessonB.id, p_id: cpId, p_question: 'Boshqa darsga',
    p_options: ['A', 'B'], p_correct: 'A', p_explanation: null, p_at_seconds: 5,
  }, teacher.token);
  check('savolni boshqa darsga oʻtkazib boʻlmaydi', wrongLesson.status >= 400,
    `${wrongLesson.status} ${show(wrongLesson.data).slice(0, 140)}`);

  const foreignDelete = await rpc('delete_lesson_checkpoint', { p_id: qId }, student.token);
  check('begona hisob savol oʻchira olmaydi', foreignDelete.status >= 400 || foreignDelete.data?.deleted === false,
    JSON.stringify(foreignDelete.data ?? foreignDelete.status).slice(0, 140));
  const stillThere = await sql('SELECT count(*)::int AS n FROM public.quiz_questions WHERE id = $1', [qId]);
  check('rad etilgan oʻchirish qatorni qoldirdi', stillThere[0]?.n === 1, JSON.stringify(stillThere));
  const removed = await rpc('delete_lesson_checkpoint', { p_id: cpId }, teacher.token);
  const keyGone = await sql('SELECT count(*)::int AS n FROM public.quiz_answer_keys WHERE quiz_question_id = $1', [cpId]);
  const qGone = await sql('SELECT count(*)::int AS n FROM public.quiz_questions WHERE id = $1', [cpId]);
  check('oʻchirish javob jadvalini ham olib tashladi',
    removed.status === 200 && removed.data?.deleted === true && keyGone[0]?.n === 0 && qGone[0]?.n === 0,
    JSON.stringify({ st: removed.status, data: removed.data, keys: keyGone[0]?.n, q: qGone[0]?.n }));
  const afterDelete = await rpc('my_course_locks', { p_course_id: course.id }, student.token);
  check('xarita qayta chaqirilganda ham izchil', (afterDelete.data ?? []).length === 1
    && afterDelete.data[0].lesson_id === lessonF.id, JSON.stringify(afterDelete.data).slice(0, 160));
} catch (error) {
  check('TEST TOʻXTADI', false, String(error?.stack ?? error?.message ?? error));
} finally {
  for (const id of made) {
    await sql('DELETE FROM public.quiz_attempts WHERE user_id = $1', [id]).catch(() => {});
    await sql('DELETE FROM public.video_watch_history WHERE user_id = $1', [id]).catch(() => {});
    await sql('DELETE FROM public.video_playback_sessions WHERE user_id = $1', [id]).catch(() => {});
    await sql('DELETE FROM public.video_signed_urls WHERE user_id = $1', [id]).catch(() => {});
    await sql('DELETE FROM public.video_analytics WHERE user_id = $1', [id]).catch(() => {});
    await sql('DELETE FROM public.lesson_progress WHERE user_id = $1', [id]).catch(() => {});
    await sql('DELETE FROM public.course_enrollments WHERE user_id = $1', [id]).catch(() => {});
    await sql('DELETE FROM public.user_roles WHERE user_id = $1', [id]).catch(() => {});
    await sql('DELETE FROM public.profiles WHERE id = $1', [id]).catch(() => {});
    await sql('DELETE FROM auth.users WHERE id = $1', [id]).catch(() => {});
  }
  for (const cid of madeCourses) {
    await sql(`DELETE FROM public.quiz_answer_keys WHERE quiz_question_id IN
                 (SELECT q.id FROM public.quiz_questions q JOIN public.lessons l ON l.id = q.lesson_id
                   JOIN public.course_modules m ON m.id = l.module_id WHERE m.course_id = $1)`, [cid]).catch(() => {});
    await sql(`DELETE FROM public.quiz_questions WHERE lesson_id IN
                 (SELECT l.id FROM public.lessons l JOIN public.course_modules m ON m.id = l.module_id WHERE m.course_id = $1)`, [cid]).catch(() => {});
    await sql(`DELETE FROM public.video_files WHERE lesson_id IN
                 (SELECT l.id FROM public.lessons l JOIN public.course_modules m ON m.id = l.module_id WHERE m.course_id = $1)`, [cid]).catch(() => {});
    await sql(`DELETE FROM public.lessons WHERE module_id IN (SELECT id FROM public.course_modules WHERE course_id = $1)`, [cid]).catch(() => {});
    await sql('DELETE FROM public.course_modules WHERE course_id = $1', [cid]).catch(() => {});
    await sql('DELETE FROM public.courses WHERE id = $1', [cid]).catch(() => {});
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
