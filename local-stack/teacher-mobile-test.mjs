/**
 * USTOZ ISH MAYDONI — mobil qatlam RLS testi.
 *
 * `apps/mobile/src/lib/teaching.ts` qaysi ruxsatlar bilan yashashini HAQIQIY
 * tekshiradi: ustoz kurs/modul/dars yaratadi, chet eldagi oʻquvchi buni koʻrmaydi,
 * eʼlon qilingan kurs moderatsiyadan oʻtmasa katalogga chiqmaydi, ustoz oʻz
 * oʻquvchilarining UMUMIY bosqichini koʻradi, lekin har bir dars holatini
 * koʻra olmaydi (roʻyxatda shu aytiladi — uydurma «per-dars progress» yoʻq).
 *
 * Jonli bazaga TEGMAYDI: `local-stack/pgdata` NUSXASIDA ishlaydi (AGENTS.md).
 *
 *   npm run db:teachmob:test
 *   rm -rf local-stack/pgdata-teachmob-test && npm run db:teachmob:test
 */
process.env.KELESHEK_PGDATA ??= 'local-stack/pgdata-teachmob-test';
const PORT = Number(process.env.KELESHEK_TEACHMOB_PORT ?? 54396);

import { existsSync } from 'node:fs';
import { cpSync } from 'node:fs';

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

const BASE = `http://127.0.0.1:${PORT}`;
const ANON = running.secret.anonKey;
const { createClient } = await import('@supabase/supabase-js');

const sql = async (text, params = []) => (await running.stack.query(text, params)).rows;
const as = token =>
  createClient(BASE, ANON, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: token ? { authorization: `Bearer ${token}` } : {} },
  });

async function newUser(label, role = 'student') {
  const email = `teachmob-${label}-${Date.now()}-${Math.floor(Math.random() * 1e4)}@example.uz`;
  const res = await fetch(`${BASE}/auth/v1/signup`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', apikey: ANON },
    body: JSON.stringify({ email, password: 'Test-12345-parol', data: { full_name: `Ustoz testi ${label}` } }),
  });
  const created = await res.json();
  const token = created.session?.access_token ?? created.access_token;
  const id = created.session?.user?.id ?? created.user?.id ?? created.id;
  if (!token) throw new Error(`signup(${label}): ` + JSON.stringify(created).slice(0, 160));
  await sql(`UPDATE public.profiles SET role = $2, is_active = true WHERE id = $1`, [id, role]);
  await sql(`INSERT INTO public.user_roles (user_id, role) VALUES ($1,$2) ON CONFLICT DO NOTHING`, [id, role]);
  return { token, id, client: as(token) };
}

const COURSE_FIELDS =
  'id, title, description, category, status, moderation_status, moderation_note, price, is_free, has_certificate, lesson_count, total_duration_sec, enrollment_count, rating, review_count, created_at, published_at';

try {
  /* ------------------------------------------------ 1. Kurs yaratish */
  sec('1. Ustoz kurs yaratadi');
  const teacher = await newUser('ustoz', 'teacher');
  const student = await newUser('oquvchi');
  const rival = await newUser('boshqa-ustoz', 'teacher');

  const ins = await teacher.client
    .from('courses')
    .insert({
      teacher_id: teacher.id,
      title: 'Algebra — 9-sinf',
      description: 'Tenglama va funksiya asoslari.',
      category: 'Matematika',
      status: 'draft',
      is_free: true,
      price: 0,
    })
    .select('id, status, moderation_status')
    .single();

  if (!check('Ustoz o‘z kursini yozadi', !ins.error && Boolean(ins.data?.id), ins.error?.message ?? ins.data)) {
    throw new Error('kurs yozilmadi — qolgan testlar maʼnosiz');
  }
  const courseId = ins.data.id;

  const mine = await teacher.client.from('courses').select(COURSE_FIELDS).eq('teacher_id', teacher.id);
  check('Ustoz ro‘yxatida o‘z kursi bor', !mine.error && (mine.data ?? []).some(c => c.id === courseId), (mine.data ?? []).length);

  const byStudent = await student.client.from('courses').select('id').eq('id', courseId);
  check('Qoralama kurs o‘quvchiga ko‘rinmaydi', !byStudent.error && (byStudent.data ?? []).length === 0, byStudent.data);

  const byAnon = await as(null).from('courses').select('id').eq('id', courseId);
  check('Qoralama kurs mehmonga ko‘rinmaydi', !byAnon.error && (byAnon.data ?? []).length === 0, byAnon.data);

  const byRival = await rival.client.from('courses').select('id').eq('id', courseId);
  check('Boshqa ustoz bu kursni o‘qiy olmaydi', !byRival.error && (byRival.data ?? []).length === 0, byRival.data);

  /* ------------------------------------------------ 2. Modul va dars */
  sec('2. Modul va dars yozish');
  const mod = await teacher.client
    .from('course_modules')
    .insert({ course_id: courseId, title: '1-modul — Tenglama', order_index: 0 })
    .select('id')
    .single();
  if (!check('Modul yoziladi', !mod.error && Boolean(mod.data?.id), mod.error?.message ?? mod.data)) {
    throw new Error('modul yozilmadi');
  }
  const moduleId = mod.data.id;

  const les = await teacher.client
    .from('lessons')
    .insert({
      module_id: moduleId,
      title: 'Chiziqli tenglama',
      description: 'Bir nomaʼlumli tenglama.',
      content_type: 'text',
      text_content: 'Bu darsda chiziqli tenglama yechiladi.',
      video_duration: 600,
      is_preview: true,
      order_index: 0,
    })
    .select('id, requires_previous')
    .single();
  check('Dars yoziladi', !les.error && Boolean(les.data?.id), les.error?.message ?? les.data);

  const rivalLesson = await rival.client
    .from('lessons')
    .insert({ module_id: moduleId, title: 'Begona dars', content_type: 'text' })
    .select('id');
  const rivalRows = await sql('select id from public.lessons where module_id = $1 and title = $2', [moduleId, 'Begona dars']);
  check(
    'Begona ustoz chet kursga dars qo‘sha olmaydi',
    Boolean(rivalLesson.error) || rivalRows.length === 0,
    { error: rivalLesson.error?.message ?? null, rows: rivalRows.length }
  );

  const bundle = await teacher.client
    .from('course_modules')
    .select('id, title, order_index, lessons(id, module_id, title, content_type, order_index)')
    .eq('course_id', courseId)
    .order('order_index', { ascending: true });
  const lessonsSeen = (bundle.data ?? []).flatMap(m => m.lessons ?? []);
  check('Ustoz kurs daraxtini to‘liq o‘qiydi', !bundle.error && lessonsSeen.length === 1, lessonsSeen.length);

  /* ------------------------------------------------ 3. E'lon + moderatsiya */
  sec('3. Eʼlon qilish va moderatsiya');
  const pub = await teacher.client.from('courses').update({ status: 'published' }).eq('id', courseId).select('status').single();
  check('Ustoz kursini eʼlon qila oladi', !pub.error && pub.data?.status === 'published', pub.error?.message ?? pub.data);

  const moderation = (await sql('select moderation_status from public.courses where id = $1', [courseId]))[0]?.moderation_status;
  const anonPublished = await as(null).from('courses').select('id').eq('id', courseId).eq('status', 'published');
  check(
    'Moderatsiya tasdiqlanmasa katalog bo‘sh qoladi',
    moderation !== 'approved' ? (anonPublished.data ?? []).length === 0 : (anonPublished.data ?? []).length === 1,
    { moderation_status: moderation, anon_rows: (anonPublished.data ?? []).length }
  );

  await sql("UPDATE public.courses SET moderation_status = 'approved' WHERE id = $1", [courseId]);
  const anonAfter = await as(null).from('courses').select('id, title').eq('id', courseId).eq('status', 'published');
  check('Tasdiqlangan kurs mehmonga ko‘rinadi', (anonAfter.data ?? []).length === 1, anonAfter.data);

  /* ------------------------------------------------ 4. Ro'yxat va maxfiylik */
  sec('4. Oʻquvchilar roʻyxati va maxfiylik');
  const enr = await student.client
    .from('course_enrollments')
    .insert({ user_id: student.id, course_id: courseId, amount_paid: 0, payment_status: 'completed' })
    .select('course_id')
    .single();
  if (!check('O‘quvchi kursga yoziladi', !enr.error, enr.error?.message ?? enr.data)) {
    throw new Error('yozilish yozilmadi');
  }

  const roster = await teacher.client
    .from('course_enrollments')
    .select('course_id, user_id, created_at, progress, payment_status')
    .in('course_id', [courseId]);
  check(
    'Ustoz o‘z kursiga yozilganlarni ko‘radi',
    !roster.error && (roster.data ?? []).some(r => r.user_id === student.id),
    roster.error?.message ?? (roster.data ?? []).length
  );

  const lessonId = lessonsSeen[0]?.id;
  const prog = await student.client
    .from('lesson_progress')
    .upsert(
      { user_id: student.id, lesson_id: lessonId, completed: true, progress: 100 },
      { onConflict: 'user_id,lesson_id' }
    )
    .select('lesson_id');
  check('O‘quvchi dars holatini o‘zi yozadi', !prog.error, prog.error?.message ?? prog.data);

  const teacherProgress = await teacher.client
    .from('lesson_progress')
    .select('lesson_id, completed')
    .eq('user_id', student.id);
  check(
    'Ustoz darsma-dars holatni KO‘RA OLMAIDI (ro‘yxat shu chekkada)',
    !teacherProgress.error && (teacherProgress.data ?? []).length === 0,
    { rows: (teacherProgress.data ?? []).length, error: teacherProgress.error?.message ?? null }
  );

  const otherCourse = await rival.client
    .from('courses')
    .insert({ teacher_id: rival.id, title: 'Fizika asoslari', category: 'Fizika', status: 'published', is_free: true, price: 0 })
    .select('id')
    .single();
  if (otherCourse.data?.id) {
    await sql("UPDATE public.courses SET moderation_status = 'approved' WHERE id = $1", [otherCourse.data.id]);
    const rivalEnroll = await sql(
      `insert into public.course_enrollments (user_id, course_id, progress, payment_status)
       values ($1,$2,30,'completed') on conflict do nothing returning id`,
      [student.id, otherCourse.data.id]
    );
    const peek = await teacher.client
      .from('course_enrollments')
      .select('user_id')
      .eq('course_id', otherCourse.data.id);
    check(
      'Begona ustozning ro‘yxati ko‘rinmaydi',
      rivalEnroll.length > 0 && (peek.data ?? []).length === 0,
      { rival_rows: rivalEnroll.length, peeked: (peek.data ?? []).length }
    );
  }

  /* ------------------------------------------------ 5. O'chirish huquqi */
  sec('5. Egasi o‘chira oladi');
  if (lessonId) {
    const del = await teacher.client.from('lessons').delete().eq('id', lessonId);
    const left = await sql('select id from public.lessons where id = $1', [lessonId]);
    check('Ustoz darsni o‘chiradi', !del.error && left.length === 0, del.error?.message ?? left.length);
  }
  const studentDelete = await student.client.from('courses').delete().eq('id', courseId);
  const stillThere = await sql('select id from public.courses where id = $1', [courseId]);
  check('O‘quvchi begona kursni o‘chira olmaydi', Boolean(studentDelete.error) || stillThere.length === 1, {
    error: studentDelete.error?.message ?? null,
    rows: stillThere.length,
  });
} finally {
  await running.close();
}

const failed = results.filter(r => r[0] === 'FAIL').length;
for (const [status, name, detail] of results) {
  console.log(`${status === 'ok' ? 'ok  ' : 'FAIL'}  ${name}${detail ? `  → ${detail}` : ''}`);
}
console.log(`\n${results.length - failed}/${results.length} oʻtdi${failed ? ` — ${failed} TA XATO` : ''}`);
process.exit(failed ? 1 : 0);
