/**
 * Lokal stack'ni haqiqiy @supabase/supabase-js bilan tekshiradi.
 * Ishga tushirish: 1) node local-stack/cli.mjs start   2) node local-stack/selftest.mjs
 *
 * Har bir belgi — shu kompyuterda ishlayotgan PostgreSQL (PGlite) va RLS
 * policy'lari haqiqatan tekshirilganini anglatadi.
 */
import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const HERE = dirname(fileURLToPath(import.meta.url));
const secret = JSON.parse(readFileSync(join(HERE, 'dev-secret.json'), 'utf8'));
const BASE = process.env.KELESHEK_STACK_URL ?? 'http://127.0.0.1:54321';

const results = [];
const check = async (name, fn) => {
  try {
    const detail = await fn();
    results.push(['ok', name, detail ?? '']);
  } catch (err) {
    results.push(['FAIL', name, err?.message ?? String(err)]);
  }
};

const assert = (cond, msg) => {
  if (!cond) throw new Error(msg);
};

// supabase-js Node'da barcha instansiyalar bir xil memory store'ni bo'lishadi —
// shuning uchun har biriga alohida storageKey beriladi, aks holda signIn
// qilish `anon` mijozini ham autentifikatsiyalangan qiladi.
const client = role =>
  createClient(BASE, role === 'service' ? secret.serviceRoleKey : secret.anonKey, {
    auth: { persistSession: false, autoRefreshToken: false, storageKey: `keleshek-selftest-${role}` },
  });

const anon = client('anon');
const service = client('service');
const email = `selftest-${Date.now()}@example.uz`;
const password = 'Selftest-2026!';

let userClient = null;
let userId = null;
let createdCourseId = null;
let createdLessonId = null;
let secondUserId = null;
let shapeUserId = null;

await check('anon katalog: published kurslar soni', async () => {
  const { data, error } = await anon.from('universities').select('id').eq('is_active', true);
  assert(!error, error?.message);
  return `${data.length} universitet`;
});

await check('anon profiles ga kira olmaydi (RLS)', async () => {
  const { data, error } = await anon.from('profiles').select('*');
  assert(!error, error?.message);
  assert(data.length === 0, `anon ${data.length} profil ko'rdi — RLS ishlamadi`);
  return '0 qator';
});

await check('signUp (handle_new_user triggeri)', async () => {
  const { data, error } = await anon.auth.signUp({
    email,
    password,
    options: { data: { full_name: 'Self Test', role: 'admin', grade: '9' } },
  });
  assert(!error, error?.message);
  assert(data.user, 'user yoʻq');
  userId = data.user.id;
  return data.user.id;
});

// GoTrue avtotasdiq rejimida javob YASSI: `access_token` tananing o'zida turadi.
// @supabase/auth-js `hasSession()` shu uchta maydonni izlaydi — ular boshqa
// qatlamga ko'chsa, ro'yxatdan o'tgan odam amalda kirmagan qoladi.
await check('signUp javobi GoTrue shaklida va profil qatorini trigger yaratadi', async () => {
  const shapeEmail = `selftest-shape-${Date.now()}@example.uz`;
  const raw = await fetch(`${BASE}/auth/v1/signup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: secret.anonKey },
    body: JSON.stringify({ email: shapeEmail, password, data: { full_name: 'Selftest shakl' } }),
  }).then(r => r.json());
  shapeUserId = raw.user?.id;
  assert(raw.access_token && raw.refresh_token && shapeUserId, `yassiq maydonlar yoʻq: ${Object.keys(raw).join(',')}`);
  assert(!raw.session, 'javobda qoʻshimcha { session } qatlami bor — GoTrue shakli buzilgan');
  const { data: prof, error: pErr } = await service
    .from('profiles')
    .select('id, full_name')
    .eq('id', shapeUserId)
    .single();
  assert(!pErr && prof?.full_name === 'Selftest shakl', `handle_new_user profili yaratmadi: ${pErr?.message ?? JSON.stringify(prof)}`);
  return `profil ${prof.id.slice(0, 8)} / token ${String(raw.access_token).split('.').length} qismli`;
});

await check('signIn', async () => {
  const { data, error } = await anon.auth.signInWithPassword({ email, password });
  assert(!error, error?.message);
  assert(data.session?.access_token, 'session yoʻq');
  userClient = createClient(BASE, secret.anonKey, {
    auth: { persistSession: false, autoRefreshToken: false, storageKey: 'keleshek-selftest-teacher' },
  });
  userClient.auth.setSession({
    access_token: data.session.access_token,
    refresh_token: data.session.refresh_token,
  });
  return `${data.session.access_token.split('.').length} qismli token`;
});

await check('oʻz profili oʻqiladi, rol metadataʻdan oʻzgartirilmadi', async () => {
  const { data, error } = await userClient.from('profiles').select('*').eq('id', userId).single();
  assert(!error, error?.message);
  assert(data.full_name === 'Self Test', `full_name notoʻgʻri: ${data.full_name}`);
  assert(data.role === 'student', `admin self-signup oʻtadi! role=${data.role}`);
  return `role=${data.role}`;
});

await check('boshqa foydalanuvchi profili koʻrinmaydi', async () => {
  const { data: own, error } = await userClient.from('profiles').select('id');
  assert(!error, error?.message);
  assert(own.length === 1 && own[0].id === userId, `authenticated ${own.length} profil ko'rdi`);
  // service_role RLS'ni chetlab o'tadi (Supabase'dagidek) — bu kutilgan xulq.
  const { data: all } = await service.from('profiles').select('id');
  // Ommaviy ro'yxat faqat view orqali: telefon, tug'ilgan sana, maktab yo'q.
  const { data: pub, error: pErr } = await anon.from('public_profiles').select('*').limit(1);
  assert(!pErr, pErr?.message);
  const pii = (pub ?? []).flatMap(r => Object.keys(r)).filter(k => ['phone', 'date_of_birth', 'school', 'grade', 'region'].includes(k));
  assert(!pii.length, `public_profiles PII chiqardi: ${pii.join(', ')}`);
  return `authenticated 1 / service ${all.length} / view ustunlari xavfsiz`;
});

await check('BOSHQA foydalanuvchi profiliga yozib boʻlmaydi', async () => {
  const fake = '00000000-0000-4000-8000-000000000000';
  const { error } = await userClient.from('profiles').update({ full_name: 'Oʻgʻirlik' }).eq('id', fake);
  // RLS: 0 qator yangilanadi — xato emas, lekin yozuv ham oʻzgarmaydi.
  const { data } = await service.from('profiles').select('full_name').eq('id', fake);
  assert(!data.length || data[0].full_name !== 'Oʻgʻirlik', 'begona profil tahrirlandi!');
  return `update tasdiqlanmagan qatorga tegdi (error=${error?.message ?? 'yoʻq'})`;
});

await check('user_roles: oʻz rolini oʻzi bera olmaydi', async () => {
  const { error } = await userClient
    .from('user_roles')
    .insert({ user_id: userId, role: 'admin' });
  assert(error, 'xato qaytmadi — guard ishlamadi');
  return error.message.trim();
});

await check('kurs + modul + dars embed soʻrovi', async () => {
  const { data: teacher } = await service
    .from('profiles')
    .select('id')
    .eq('id', userId)
    .single();
  const { data: course, error } = await service
    .from('courses')
    .insert({
      teacher_id: teacher.id,
      title: 'Selftest kurs',
      description: 'Tekshiruv uchun',
      category: 'Dasturlash',
      price: 0,
      is_free: true,
      status: 'published',
    })
    .select('*')
    .single();
  assert(!error, error?.message);
  createdCourseId = course.id;
  const { data: module, error: mErr } = await service
    .from('course_modules')
    .insert({ course_id: course.id, title: '1-modul', order_index: 1 })
    .select('id')
    .single();
  assert(!mErr, mErr?.message);
  const { error: lErr, data: lesson } = await service
    .from('lessons')
    .insert({
      module_id: module.id,
      title: '1-dars',
      content_type: 'text',
      text_content: 'Salom',
      video_duration: 300,
      order_index: 1,
    })
    .select('id')
    .single();
  assert(!lErr, lErr?.message);
  createdLessonId = lesson.id;
  const { data: joined, error: jErr } = await userClient
    .from('courses')
    .select('id, title, course_modules(id, title, lessons(id, title, video_duration))')
    .eq('id', course.id)
    .single();
  assert(!jErr, jErr?.message);
  assert(joined.course_modules?.[0]?.lessons?.[0]?.title === '1-dars', 'embed ichi boʻsh');
  return `${joined.title} → ${joined.course_modules[0].lessons.length} dars`;
});

// Universitet katalogi bitta shu so'rov bilan yuklanadi: embed ishlamasasa,
// interfeysdagi barcha yo'nalish/fan ma'lumoti yo'q bo'lib qoladi.
await check('universitet katalogi embed soʻrovi (dasturlar va fanlar)', async () => {
  const { data: uni, error } = await userClient
    .from('universities')
    .select('id, name, university_programs(name, has_grant), university_subjects(subject, is_primary)')
    .eq('is_active', true)
    .order('name')
    .limit(500);
  assert(!error, error?.message);
  assert(Array.isArray(uni) && uni.length > 0, 'faol universitet topilmadi');
  const withPrograms = uni.filter(u => Array.isArray(u.university_programs) && u.university_programs.length > 0);
  assert(withPrograms.length > 0, 'embed ichida birorta dastur yoʻq — katalog boʻsh koʻrinadi');
  const withSubjects = uni.find(u => Array.isArray(u.university_subjects) && u.university_subjects.length > 0);
  assert(withSubjects, 'embed ichida birorta kirish fani yoʻq');
  const primary = (withSubjects.university_subjects ?? []).some(s => s.is_primary === true);
  assert(primary, 'asosiy fan belgisi (is_primary) kelmadi');
  return `${uni.length} OTM / ${withPrograms.length} tida dasturlar / ${withSubjects.university_subjects.length} fan`;
});

// Kasblar katalogi ham bitta soʻrov bilan yuklanadi (src/lib/careerSource.ts),
// kirish sahifasidan ham koʻrinadi va admin paneli shu jadvalni yozadi.
// Bu tekshiruv uchta narsani birga ushlaydi: embedlar anon uchun ochiq,
// oʻquvchi yozolmaydi, «yoqilmagan» (is_active=false) karta koʻrinmaydi.
await check('kasblar katalogi: anon embed oʻqiydi, oʻquvchi yozolmaydi', async () => {
  const CAREER_SELECT =
    'id, slug, name, salary_min, salary_max, verification_status, career_categories(name), career_skills(name, level), career_subjects(subject, importance), career_universities(universities(name))';
  const { data: rows, error } = await anon
    .from('careers')
    .select(CAREER_SELECT)
    .eq('is_active', true)
    .order('name')
    .limit(200);
  assert(!error, error?.message);
  assert(Array.isArray(rows) && rows.length > 0, 'anon faol kasblarni koʻrmaydi — katalog sahifasi boʻsh qoladi');
  const withSkills = rows.filter(c => (c.career_skills ?? []).length > 0);
  assert(withSkills.length > 0, 'career_skills embed ichida yoʻq — koʻnikmalar boʻlimi boʻsh qoladi');
  const level = withSkills[0].career_skills[0].level;
  assert(typeof level === 'number' && level >= 0 && level <= 100, `koʻnikma darajasi son boʻlib kelmadi: ${JSON.stringify(level)}`);
  assert(rows.some(c => (c.career_subjects ?? []).length > 0), 'career_subjects embed ichida yoʻq');
  const withUni = rows.find(c => (c.career_universities ?? []).length > 0);
  assert(withUni, 'career_universities bogʻlanishi yoʻq — «qayerda oʻqish mumkin» boʻlimi boʻsh');
  assert(withUni.career_universities[0]?.universities?.name, 'ichki universities(name) embedi kelmadi');
  assert(rows.some(c => c.career_categories?.name), 'kasb turkumi (career_categories) kelmadi');

  const slug = `selftest-draft-${Date.now()}`;
  try {
    const { data: draft, error: dErr } = await service
      .from('careers')
      .insert({ slug, name: 'Selftest qoralama kasbi', description: 'Tekshiruv uchun', is_active: false, salary_min: 1000000, salary_max: 2000000 })
      .select('id, salary_min')
      .single();
    assert(!dErr && draft, dErr?.message ?? 'qoralama kasb yaratilmadi');

    // is_active=false — nashr etilmagan karta. Siyosat: is_active OR is_admin().
    const anonDraft = await anon.from('careers').select('id').eq('slug', slug);
    assert(!anonDraft.error, anonDraft.error?.message);
    assert((anonDraft.data ?? []).length === 0, 'anon yopiq kasb kartasini oʻqidi');
    const studentDraft = await userClient.from('careers').select('id').eq('slug', slug);
    assert((studentDraft.data ?? []).length === 0, 'oddiy oʻquvchi yopiq kasb kartasini oʻqidi');

    const create = await userClient.from('careers').insert({ slug: `selftest-x-${Date.now()}`, name: 'Selftest', description: 'x' }).select('id');
    assert(create.error, 'oʻquvchi kasb yarata oldi — katalog yozuvi himoyalanmagan');
    // PATCH/DELETE RLS ostida xato qaytarmaydi: shunchaki koʻrinmaydigan
    // (0) qatorga tegadi. Shuning uchun natija qatorlari bilan tekshiriladi.
    const edit = await userClient.from('careers').update({ salary_min: 99999999 }).eq('id', draft.id).select('id');
    assert((edit.data ?? []).length === 0, `oʻquvchi maoshni oʻzgartira oldi (${edit.data.length} qator)`);
    const stillSame = await service.from('careers').select('salary_min').eq('id', draft.id).single();
    assert(stillSame.data.salary_min === 1000000, `rad etilgan PATCH yozib qoʻyildi: ${stillSame.data.salary_min}`);
    const remove = await userClient.from('careers').delete().eq('id', draft.id).select('id');
    assert((remove.data ?? []).length === 0, 'oʻquvchi kasb oʻchirdi');
    const survives = await service.from('careers').select('id').eq('id', draft.id).single();
    assert(survives.data?.id === draft.id, 'DELETE qoralama kartani oʻchirib yubordi');
    return `${rows.length} faol karta / ${withSkills.length} tida koʻnikma; qoralama koʻrinmadi; INSERT rad, PATCH/DELETE 0 qatorga tegdi`;
  } finally {
    await service.from('careers').delete().eq('slug', slug);
  }
});

// `Test.tsx` savollarni bazadan oʻqiydi (`src/lib/assessmentSource.ts`).
// Shu embed uzilsa yoki nashr etilmagan savol sizib chiqsa — test buziladi.
await check('test banki: anon savollarni oʻqiydi, oʻzgartira olmaydi', async () => {
  const { data: questions, error } = await anon
    .from('assessment_questions')
    .select('code, question_type, is_required, scale_config, assessment_options(value_key, label, domain_weights, is_active)')
    .eq('is_active', true)
    .order('order_index', { ascending: true })
    .limit(400);
  assert(!error, error?.message);
  assert(Array.isArray(questions) && questions.length > 0, 'anon savollarni koʻrmaydi — test boʻsh qoladi');
  const withOptions = questions.filter(q => (q.assessment_options ?? []).filter(o => o.is_active !== false).length > 0);
  assert(withOptions.length > 0, 'variantlar (assessment_options) embed ichida yoʻq');
  const weighted = withOptions.find(q => Object.keys(q.assessment_options[0].domain_weights ?? {}).length > 0);
  assert(weighted, 'birorta variantda RIASEC ogʻirligi yoʻq — ballar 0 chiqadi');
  const slider = questions.find(q => q.question_type === 'slider');
  assert(slider && Number.isFinite(Number(slider.scale_config?.max)), 'shkalali savol yoki scale_config kelmadi');

  const stamp = Date.now();
  try {
    const { data: draft, error: dErr } = await service
      .from('assessment_questions')
      .insert({ code: `SELFTEST-${stamp}`, category: 'interests', prompt: 'Selftest qoralama savoli', question_type: 'single_select', order_index: 999, is_active: false })
      .select('id')
      .single();
    assert(!dErr && draft, dErr?.message ?? 'qoralama savol yaratilmadi');
    const draftSeen = await anon.from('assessment_questions').select('id').eq('code', `SELFTEST-${stamp}`);
    assert((draftSeen.data ?? []).length === 0, 'anon nashr etilmagan savolni oʻqidi');

    const create = await userClient
      .from('assessment_questions')
      .insert({ code: `SELFTEST-X-${stamp}`, category: 'interests', prompt: 'Rad', question_type: 'single_select', order_index: 998 })
      .select('id');
    assert(create.error, 'oʻquvchi savol yarata oldi — bank himoyalanmagan');
    const edit = await userClient.from('assessment_questions').update({ prompt: 'Soʻxta savol' }).eq('id', draft.id).select('id');
    assert((edit.data ?? []).length === 0, 'oʻquvchi savol matnini oʻzgartirdi');
    const untouched = await service.from('assessment_questions').select('prompt').eq('id', draft.id).single();
    assert(untouched.data.prompt === 'Selftest qoralama savoli', 'rad etilgan PATCH yozib qoʻyildi');
    return `${questions.length} savol / ${withOptions.length} tida variant / ogʻirlik ${weighted.code}; qoralama koʻrinmadi; INSERT rad, PATCH 0 qatorga tegdi`;
  } finally {
    await service.from('assessment_questions').delete().eq('code', `SELFTEST-${stamp}`);
  }
});

await check('test javoblari serverda baholanadi, mijozga chiqmaydi', async () => {
  const { data: question, error: qErr } = await service
    .from('quiz_questions')
    .insert({
      lesson_id: createdLessonId,
      question: '2 + 2 necha?',
      options: ['3', '4', '5'],
      order_index: 1,
    })
    .select('id')
    .single();
  assert(!qErr, qErr?.message);

  const { error: kErr } = await service.from('quiz_answer_keys').insert({
    quiz_question_id: question.id,
    correct_answer: '4',
    explanation: '4 — chunkak qoʻshish natijasi.',
  });
  assert(!kErr, kErr?.message);

  // 1) Kurs egasi javobni koʻradi (u savol yozgan odam), oʻquvchi — yoʻq.
  const { data: teacherKeys, error: tkErr } = await userClient
    .from('quiz_answer_keys')
    .select('correct_answer')
    .eq('quiz_question_id', question.id);
  assert(!tkErr && (teacherKeys ?? []).length === 1, `kurs egasi javobni koʻrmadi: ${tkErr?.message ?? (teacherKeys ?? []).length}`);

  const studentEmail = `selftest-student-${Date.now()}@example.uz`;
  const s2 = await fetch(`${BASE}/auth/v1/signup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: secret.anonKey },
    body: JSON.stringify({ email: studentEmail, password, data: { full_name: 'Selftest oʻquvchisi' } }),
  }).then(r => r.json());
  secondUserId = s2.id ?? s2.user?.id;
  assert(s2.access_token, `ikkinchi foydalanuvchi ochilmadi: ${JSON.stringify(s2).slice(0, 120)}`);

  // RLS tekshiruvlari to'g'ridan-to'g'ri fetch bilan: supabase-js Node'da
  // sessiya store'i instansiyalar bo'ylab bo'lishiladi, shuning uchun
  // `client('anon')` oldingi signIn'dan keyin autentifikatsiyalangan
  // bo'lib qolishi mumkin.
  const readAs = async (token, table) => {
    const res = await fetch(`${BASE}/rest/v1/${table}?select=*`, {
      headers: { apikey: secret.anonKey, Authorization: `Bearer ${token}` },
    });
    return { status: res.status, body: await res.json().catch(() => null) };
  };
  const gradeAs = async (token, answers) => {
    const res = await fetch(`${BASE}/rest/v1/rpc/grade_quiz`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: secret.anonKey, Authorization: `Bearer ${token}` },
      body: JSON.stringify({ p_lesson_id: createdLessonId, p_answers: answers }),
    });
    return { status: res.status, data: await res.json().catch(() => null) };
  };
  const teacherToken = (await userClient.auth.getSession()).data.session?.access_token;
  const studentToken = s2.access_token;

  const asStudent = await readAs(studentToken, 'quiz_answer_keys');
  assert(asStudent.status === 200 || asStudent.status === 403, `oʻquvchi soʻrovi ${asStudent.status}`);
  assert(asStudent.status !== 200 || (asStudent.body ?? []).length === 0, 'quiz_answer_keys oʻquvchiga ochiq!');

  const asAnon = await readAs(secret.anonKey, 'quiz_answer_keys');
  assert(asAnon.status !== 200 || (asAnon.body ?? []).length === 0, 'quiz_answer_keys anon uchun ochiq!');

  const asTeacher = await readAs(teacherToken, 'quiz_answer_keys');
  assert((asTeacher.body ?? []).length >= 1, 'kurs egasi ham javobni koʻra olmaydi — siyosat notoʻgʻri');

  // 2) quiz_questionsda endi javob/izoh ustunlari yoʻq.
  const { error: colError } = await userClient
    .from('quiz_questions')
    .select('id, correct_answer')
    .eq('lesson_id', createdLessonId);
  assert(colError, 'correct_answer ustuni hali oʻqilmoqda');

  // 3) notoʻgʻri javob — oʻtmadi, lekin izoh beriladi, javob matni berilmaydi.
  const wrong = await gradeAs(studentToken, { [question.id]: '3' });
  assert(wrong.status === 200, `grade_quiz ${wrong.status}: ${JSON.stringify(wrong.data)?.slice(0, 160)}`);
  assert(wrong.data?.passed === false, `notoʻgʻri javob oʻtdi deb hisoblandi: ${JSON.stringify(wrong.data)}`);
  assert(wrong.data?.results?.[0]?.is_correct === false, 'is_correct xato');
  assert(wrong.data?.results?.[0]?.explanation, 'javobdan keyin izoh qaytmadi');
  assert(!('correct_answer' in (wrong.data?.results?.[0] ?? {})), 'grade_quiz toʻgʻri javobni qaytardi');

  // 4) toʻgʻri javob — oʻtdi.
  const right = await gradeAs(studentToken, { [question.id]: '4' });
  assert(right.data?.passed === true, `toʻgʻri javob oʻtmadi: ${JSON.stringify(right.data)}`);

  // 5) quiz_attempts faqat shu foydalanuvchi uchun yozildi.
  const { data: attempts } = await service
    .from('quiz_attempts')
    .select('user_id, is_correct')
    .eq('quiz_question_id', question.id);
  assert((attempts ?? []).length === 2, `urinishlar soni ${(attempts ?? []).length}`);
  assert((attempts ?? []).every(a => a.user_id === secondUserId), 'begona user_id yozilgan');

  return `${wrong.data.right}/${wrong.data.total} → ${right.data.right}/${right.data.total}, javob mijozga chiqmadi`;
});

await check('.rpc() — function chaqiruvi', async () => {
  const { data, error } = await userClient.rpc('has_role', {
    p_user_id: userId,
    p_role: 'student',
  });
  assert(!error, error?.message);
  assert(data === true, `has_role=${data}`);
  return `has_role(student)=${data}`;
});

await check('upsert + filter + order + limit', async () => {
  const { error } = await userClient
    .from('saved_courses')
    .upsert({ user_id: userId, course_id: '00000000-0000-4000-8000-000000000001' }, { onConflict: 'user_id,course_id' });
  // course_id yoʻq — FK xatosi kutiladi (bu ham toʻgʻri xulq).
  const { data, error: e2 } = await userClient
    .from('saved_courses')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(5);
  assert(!e2, e2?.message);
  return `FK xatosi: ${error?.message?.trim().slice(0, 40) ?? 'yok'} / tanlab olindi ${data.length}`;
});

await check('storage: avatar yuklash, oʻqish, oʻchirish', async () => {
  const bytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3, 4]);
  const path = `${userId}/test.png`;
  const { error: upErr } = await userClient.storage.from('avatars').upload(path, bytes, {
    contentType: 'image/png',
  });
  assert(!upErr, upErr?.message);
  const { data: list, error: lErr } = await userClient.storage.from('avatars').list(`${userId}`);
  assert(!lErr, lErr?.message);
  assert(list.some(f => f.name === 'test.png'), 'roʻyxatda fayl yoʻq');
  const { data: pub, error: pErr } = await userClient.storage.from('avatars').getPublicUrl(path);
  assert(!pErr && pub?.publicUrl, pErr?.message ?? 'publicUrl yoʻq');
  const fetched = await fetch(pub.publicUrl);
  assert(fetched.ok, `public URL ${fetched.status}`);
  const body = new Uint8Array(await fetched.arrayBuffer());
  assert(body.length === bytes.length, `oʻlcham farqi ${body.length} != ${bytes.length}`);
  const { error: dErr } = await userClient.storage.from('avatars').remove([path]);
  assert(!dErr, dErr?.message);
  const { data: after } = await userClient.storage.from('avatars').list(`${userId}`);
  assert(!after.some(f => f.name === 'test.png'), 'fayl oʻchirilmagan');
  return `${bytes.length} bayt yuklandi, oʻqildi va oʻchirildi`;
});

await check('auth.getUser va signOut', async () => {
  const { data, error } = await userClient.auth.getUser();
  assert(!error, error?.message);
  assert(data.user?.id === userId, 'getUser boshqa id qaytardi');
  const { error: outErr } = await userClient.auth.signOut();
  assert(!outErr, outErr?.message);
  return data.user.email;
});

await check('functions.invoke (edge funksiyasi lokal bajariladi)', async () => {
  const { error: inErr } = await userClient.auth.signInWithPassword({ email, password });
  assert(!inErr, inErr?.message);
  const { data, error } = await userClient.functions.invoke('ai-career-advice', {
    body: {
      action: 'mentor_chat',
      messages: [{ role: 'user', content: 'Qanday yoʻnalish tanlasam boʻladi?' }],
      topCareers: [{ title: 'Frontend dasturchi', score: 82, category: 'R/I' }],
    },
  });
  if (error) throw new Error(`${error.message} ${JSON.stringify(data ?? null).slice(0, 160)}`);
  assert(typeof data?.reply === 'string' && data.reply.length > 20, 'javob matni yoʻq');
  // AI kaliti sozlanmagan holatda funksiya oʻylab topilgan matn emas, qoidaviy
  // tahlil qaytaradi — bu javobning halol kelib chiqishini tekshiramiz.
  return `source=${data.source}, configured=${data.configured}`;
});

await check('GoTrue admin API: service_role kalitsiz yopiq', async () => {
  const res = await fetch(`${BASE}/auth/v1/admin/users/${userId}`, {
    method: 'DELETE',
    headers: { apikey: secret.anonKey, Authorization: `Bearer ${secret.anonKey}` },
  });
  assert(res.status === 401, `anon ${res.status} oldi — himoya yoʻq`);
  return '401';
});

// ------------------------------------------------- Faza 7: admin avtorizatsiyasi
// Bu tekshiruvlar UI'ga ishonmaydi: ruxsat serverda, ya'ni funksiyaning ichida
// bo'lishi kerak. Lokal stackda bootstrap ALL FUNCTIONS'ni qayta GRANT qiladi,
// shuning uchun REVOKE — himoya emas, require_admin() — himoya.
await check('admin amallari: oddiy oʻquvchi uchun yopiq', async () => {
  const { error: sErr } = await userClient.rpc('admin_stats');
  assert(sErr, 'oʻquvchi admin_stats chaqirdi');
  const { error: aErr } = await userClient.rpc('admin_announce', {
    p_title: 'Selftest eʼloni',
    p_body: 'Ruxsatsiz',
    p_scope: 'all',
  });
  assert(aErr, 'oʻquvchi hammaga xabar yubora oldi');
  const { error: nErr } = await userClient.rpc('notify_all_users', {
    p_kind: 'announcement',
    p_title: 'Escalation testi',
  });
  assert(nErr, 'notify_all_users hali ochiq — eskicha koʻtoplik');
  const { error: rErr } = await userClient.rpc('admin_set_user_role', {
    p_user_id: secondUserId,
    p_role: 'admin',
    p_grant: true,
  });
  assert(rErr, 'oʻquvchi oʻzgalarga rol bera oldi');
  // Oʻz hisobini blokdan chiqarish/otish ham taqiqlanган (trigger).
  const { error: selfBlock } = await userClient.from('profiles').update({ is_active: false }).eq('id', userId);
  const { data: stillActive } = await service.from('profiles').select('is_active').eq('id', userId).single();
  assert(stillActive.is_active === true, 'oʻquvchi oʻz is_active sini oʻzgartirdi');
  // platform_settings — RLS write admin.
  await userClient.from('platform_settings').upsert({ key: 'ai.daily_limit', value: { value: 1 } });
  const { data: limitRow } = await service.from('platform_settings').select('value').eq('key', 'ai.daily_limit').single();
  assert(limitRow.value.value !== 1, 'platform_settings ni oʻquvchi yozdi');
  return `${sErr.message.trim().slice(0, 34)} / self-block=${selfBlock ? 'bloklangan' : 'OʻTKAZIB YUBORDI'}`;
});

await check('service_role kaliti admin funksiyasini almashtirmaydi (JWT yoʻq)', async () => {
  const { error } = await service.rpc('admin_stats');
  assert(error, 'service_role admin_stats ni bajaradi — auth.uid() boʻlmasa ham ruxsat chiqdi');
  return error.message.trim().slice(0, 40);
});

await check('super_admin: statistika, rol berish, eʼlon, jurnal', async () => {
  // Guard triggeri auth.uid() boʻlmagan yozuvlarga yoʻl qoʻyadi — shu orqali
  // test hisobini super_admin qilamiz (real hayotda: cli.mjs admin).
  const { error: gErr } = await service.from('user_roles').insert({ user_id: userId, role: 'super_admin' });
  assert(!gErr, gErr?.message);

  const { data: stats, error } = await userClient.rpc('admin_stats');
  assert(!error, error?.message);
  assert(stats?.users?.total >= 2, `statistika notoʻgʻri: ${JSON.stringify(stats?.users ?? null)}`);
  assert(typeof stats.tests.active_questions === 'number' && stats.tests.active_questions >= 40,
    'savollar soni statistikada yoʻq');

  const { data: granted, error: grErr } = await userClient.rpc('admin_set_user_role', {
    p_user_id: secondUserId,
    p_role: 'teacher',
    p_grant: true,
  });
  assert(!grErr && granted?.role === 'teacher', `rol berish xato: ${grErr?.message ?? JSON.stringify(granted)}`);

  const { data: pub } = await anon.from('public_profiles').select('id').eq('id', secondUserId);
  assert((pub ?? []).length === 1, 'yangi ustoz ommaviy roʻyxatga chiqmadi');

  // Demo hisoblar bilan son oshib ketadi — shuning uchun absolut son emas,
  // «barcha faol ustozlar» ekanligi tekshiriladi.
  const { data: teacherRows } = await service
    .from('profiles')
    .select('id')
    .eq('role', 'teacher')
    .eq('is_active', true);
  const teacherCount = (teacherRows ?? []).length;
  // Tanlama filtri (20261211008000) bilan «sent» ustozlar sonidan kamayishi
  // mumkin — shuning uchun kutilgan son shu tanlamalardan hisoblanadi.
  const { data: prefRows } = await service.from('notification_preferences').select('user_id, prefs');
  const optedOutIds = new Set(
    (prefRows ?? []).filter(p => String(p.prefs?.offers).toLowerCase() === 'false').map(p => p.user_id),
  );
  const expected = (teacherRows ?? []).filter(t => !optedOutIds.has(t.id)).length;
  const { data: announced, error: anErr } = await userClient.rpc('admin_announce', {
    p_title: 'Selftest eʼloni',
    p_body: 'Faqlat ustozlarga',
    p_scope: 'teachers',
  });
  assert(!anErr, anErr?.message);
  assert(announced?.sent === expected, `eʼlon qamrovi ${JSON.stringify(announced)} ≠ tanlangan ustozlar ${expected}`);
  assert(announced?.opted_out === teacherCount - expected, `opted_out hisobi: ${JSON.stringify(announced)}`);

  const { error: selfErr } = await userClient.rpc('admin_set_user_role', {
    p_user_id: userId,
    p_role: 'admin',
    p_grant: true,
  });
  assert(selfErr, 'oʻz rolini oʻzgartirdi!');
  const { error: selfDel } = await userClient.rpc('admin_delete_user', { p_user_id: userId });
  assert(selfDel, 'oʻz hisobini oʻchirdi!');

  const { data: audit } = await service.from('activity_logs').select('action').eq('actor_id', userId);
  assert((audit ?? []).length >= 3, `admin jurnali boʻsh (${audit?.length})`);
  return `${stats.users.total} hisob / ${announced.sent} ta eʼlon / ${audit.length} yozuv jurnalda`;
});

// Tanlama filtri haqiqiy: `notification_preferences`ni `notify_users` oʻqiydi.
// Bu tekshiruv admin huquqi boʻlgan `userId`ni talab qiladi — shuning uchun
// `super_admin` boʻlimidan keyin turadi.
await check('bildirishnoma tanlamalari: offers=false eʼlonni toʻxtatadi, tranksizional tur oʻtadi', async () => {
  const existing = await service.from('notification_preferences').select('prefs').eq('user_id', secondUserId).limit(1);
  const restorePrefs = existing.data?.[0]?.prefs ?? null;

  const countAnno = async () => {
    const { data } = await service
      .from('notifications')
      .select('id')
      .eq('user_id', secondUserId)
      .eq('kind', 'announcement');
    return (data ?? []).length;
  };

  try {
    // 1) Tanlama qatori yoʻq — standart holatda eʼlon yetib boradi.
    await service.from('notification_preferences').delete().eq('user_id', secondUserId);
    const first = await countAnno();
    const { data: a1, error: e1 } = await userClient.rpc('admin_announce', {
      p_title: 'Selftest tanlama 1',
      p_body: 'Tanlama yoʻq holat',
      p_scope: 'teachers',
    });
    assert(!e1, e1?.message);
    const afterFirst = await countAnno();
    assert(afterFirst === first + 1, `tanlamasiz eʼlon bormadi: ${JSON.stringify(a1)} (${first} → ${afterFirst})`);

    // 2) Ochiq «false» — server uni chiqarib tashlaydi va buni adminga ham yozadi.
    await service
      .from('notification_preferences')
      .upsert({ user_id: secondUserId, prefs: { offers: false, new_mentors: true }, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
    const { data: a2, error: e2 } = await userClient.rpc('admin_announce', {
      p_title: 'Selftest tanlama 2',
      p_body: 'offers=false holat',
      p_scope: 'teachers',
    });
    assert(!e2, e2?.message);
    const afterOff = await countAnno();
    assert(afterOff === afterFirst, `oʻchirilgan tanlamaga ham eʼlon bordi (${afterFirst} → ${afterOff})`);
    assert(a2?.opted_out >= 1, `opted_out hisoblanmadi: ${JSON.stringify(a2)}`);

    // 3) Tranksizional tur filtrlanmaydi: toʻlov/kurs xabari baribir yetadi.
    const { data: transactional, error: e3 } = await userClient.rpc('notify_users', {
      p_user_ids: [secondUserId],
      p_kind: 'payment',
      p_title: 'Selftest transaksion',
      p_body: 'Tanlama bu yerga taʼsir qilmaydi',
    });
    assert(!e3 && transactional === 1, `transaksion bildirishnoma toʻxtadi: ${JSON.stringify(transactional)} ${e3?.message ?? ''}`);
    const { data: paidNote } = await service
      .from('notifications')
      .select('id')
      .eq('user_id', secondUserId)
      .eq('kind', 'payment')
      .eq('title', 'Selftest transaksion');
    assert((paidNote ?? []).length === 1, 'transaksion xabar yozilmadi');

    // 4) Tanlama qaytib yoqilsa — eʼlon yana yetadi.
    await service
      .from('notification_preferences')
      .update({ prefs: { offers: true } })
      .eq('user_id', secondUserId);
    const { error: e4 } = await userClient.rpc('admin_announce', {
      p_title: 'Selftest tanlama 3',
      p_body: 'offers=qayta yoqildi',
      p_scope: 'teachers',
    });
    assert(!e4, e4?.message);
    const afterOn = await countAnno();
    assert(afterOn === afterOff + 1, `yoqilgandan keyin bormadi (${afterOff} → ${afterOn})`);

    return `${afterFirst - first} ta tanlamasiz / 0 oʻchirilganda / ${afterOn - afterOff} ta qayta yoqilganda`;
  } finally {
    if (restorePrefs) {
      await service
        .from('notification_preferences')
        .upsert({ user_id: secondUserId, prefs: restorePrefs, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
    } else {
      await service.from('notification_preferences').delete().eq('user_id', secondUserId);
    }
    // Ikkinchi hisob faqat shu tekshiruvlarga tegishli — bildirishnomalari
    // test izi, shuning uchun tozalanadi.
    await service.from('notifications').delete().eq('user_id', secondUserId);
  }
});

await check('hisobni bloklash: ommaviy roʻyxatdan chiqadi, sabab xabar boʻladi', async () => {
  const { data: off, error } = await userClient.rpc('admin_set_user_active', {
    p_user_id: secondUserId,
    p_active: false,
    p_reason: 'Selftest tekshiruvi',
  });
  assert(!error, error?.message);
  assert(off?.is_active === false, JSON.stringify(off));

  const { data: during } = await anon.from('public_profiles').select('id').eq('id', secondUserId);
  assert((during ?? []).length === 0, 'bloklangan hisob ochiq roʻyxatda qoldi');

  const { data: note } = await service
    .from('notifications')
    .select('title, body')
    .eq('user_id', secondUserId)
    .eq('kind', 'system')
    .order('created_at', { ascending: false })
    .limit(1);
  assert((note ?? []).length === 1 && /to''?xtatildi/.test(note[0].title), `xabar yoʻq: ${JSON.stringify(note)}`);
  assert(note[0].body === 'Selftest tekshiruvi', `sabab yozilmadi: ${note[0].body}`);

  const { error: backErr } = await userClient.rpc('admin_set_user_active', {
    p_user_id: secondUserId,
    p_active: true,
    p_reason: null,
  });
  assert(!backErr, backErr?.message);
  const { data: after } = await anon.from('public_profiles').select('id').eq('id', secondUserId);
  assert((after ?? []).length === 1, 'qayta yoqilgandan keyin koʻrinmaydi');
  return `${note[0].title} → qayta yoqildi`;
});

await check('ishonch ustunlari: foydalanuvchi oʻzini tasdiqlay olmaydi', async () => {
  const email = `selftest-trust-${Date.now()}@example.uz`;
  const created = await fetch(`${BASE}/auth/v1/signup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: secret.anonKey },
    body: JSON.stringify({ email, password, data: { full_name: 'Selftest ishonch testi' } }),
  }).then(r => r.json());
  const token = created.access_token;
  const uid = created.id ?? created.user?.id;
  assert(token && uid, `hisob ochilmadi: ${JSON.stringify(created).slice(0, 120)}`);

  const post = (table, body, prefer) =>
    fetch(`${BASE}/rest/v1/${table}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: secret.anonKey,
        Authorization: `Bearer ${token}`,
        ...(prefer ? { Prefer: prefer } : {}),
      },
      body: JSON.stringify(body),
    }).then(async r => ({ status: r.status, text: await r.text() }));
  const patch = (table, filter, body) =>
    fetch(`${BASE}/rest/v1/${table}?${filter}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', apikey: secret.anonKey, Authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
    }).then(async r => ({ status: r.status, text: await r.text() }));

  const courseId = [];
  try {
    // 1) Toʻlov: «captured»ni mijoz yozolmaydi, «pending» — yoqilgan checkout yoʻli.
    const fakePay = await post('payments', {
      user_id: uid, amount: 100000, currency: 'UZS', provider: 'payme', status: 'captured', provider_payment_id: 'SELFTEST',
    });
    assert(fakePay.status === 403, `soxta «captured» toʻlov qabul qilindi (${fakePay.status})`);
    const pending = await post('payments', { user_id: uid, amount: 100000, currency: 'UZS', provider: 'payme', status: 'pending', is_test: true });
    assert(pending.status === 201, `checkout yoʻli yopilib qoldi: ${pending.status} ${pending.text.slice(0, 120)}`);

    // 2) Ustoz profilingi: «tasdiqlangan» belgisi faqat admin ishida.
    const verified = await post('teacher_profiles', { user_id: uid, headline: 'Selftest', is_verified: true });
    assert(verified.status === 403 && /administrator/.test(verified.text), `is_verified oʻzi yozdi: ${verified.status} ${verified.text.slice(0, 120)}`);
    const plain = await post('teacher_profiles', { user_id: uid, headline: 'Selftest', specialty: 'Matematika' });
    assert(plain.status === 201, `kasbiy profil saqlanmadi: ${plain.status} ${plain.text.slice(0, 120)}`);
    const flip = await patch('teacher_profiles', `user_id=eq.${uid}`, { is_verified: true });
    assert(flip.status === 403, `PATCH bilan is_verified oʻzgartirildi (${flip.status})`);

    // 3) Kurs reytingi — sharhlardan hisoblanadi, ustozdan emas.
    //    (userId bu yerga super_admin qilingan, shuning uchun alohida kurs.)
    const { data: ownCourse, error: cErr } = await service
      .from('courses')
      .insert({ teacher_id: uid, title: 'Selftest trigger kursi', description: 'Tekshiruv uchun', category: 'Test', price: 0, is_free: true, status: 'draft' })
      .select('id')
      .single();
    assert(!cErr && ownCourse, cErr?.message ?? 'kurs yaratilmadi');
    courseId.push(ownCourse.id);
    const rated = await patch('courses', `id=eq.${ownCourse.id}`, { rating: 5, review_count: 400 });
    assert(rated.status === 403 && /sharhlar/.test(rated.text), `kurs reytingi oʻzi qoʻyildi: ${rated.status} ${rated.text.slice(0, 120)}`);
    const renamed = await patch('courses', `id=eq.${ownCourse.id}`, { title: 'Selftest trigger kursi 2' });
    assert(renamed.status === 200, `oddiy tahrifiyalanmay qoldi: ${renamed.status} ${renamed.text.slice(0, 120)}`);

    // 4) Baholash natijasi: dalilsiz (javobsiz urinishga) yozib boʻlmaydi.
    const bare = await post('assessment_results', {
      user_id: uid, attempt_id: '00000000-0000-4000-8000-000000000000',
      domain_scores: { R: 99 }, top_domains: ['R'], top_careers: ['agronom'], career_scores: { agronom: 99 },
    });
    assert(bare.status === 403, `mavjud boʻlmagan urinishga natija yozildi (${bare.status})`);

    const attempt = await post('assessment_attempts', { user_id: uid, status: 'in_progress' });
    assert(attempt.status === 201, `urinish yaratilmadi: ${attempt.status}`);
    const attemptId = JSON.parse(attempt.text)[0].id;
    const noAnswers = await post('assessment_results', {
      user_id: uid, attempt_id: attemptId, domain_scores: { R: 99 }, top_domains: ['R'],
      top_careers: ['agronom'], career_scores: { agronom: 99 },
    });
    assert(noAnswers.status === 403 && /Javoblar/.test(noAnswers.text), `javobsiz natija oʻtdi: ${noAnswers.status}`);

    const { data: question } = await service.from('assessment_questions').select('id').eq('is_active', true).limit(1).maybeSingle();
    const { data: option } = await service.from('assessment_options').select('id').eq('question_id', question.id).limit(1).maybeSingle();
    const answer = await post('assessment_answers', { attempt_id: attemptId, question_id: question.id, selected_option_ids: [option.id] });
    assert(answer.status === 201, `javob saqlanmadi: ${answer.status} ${answer.text.slice(0, 120)}`);
    const result = await post('assessment_results', {
      user_id: uid, attempt_id: attemptId, domain_scores: { R: 40 }, top_domains: ['R'],
      top_careers: ['agronom'], career_scores: { agronom: 40 },
    }, 'return=minimal');
    assert(result.status === 201, `real natija rad etildi: ${result.status} ${result.text.slice(0, 120)}`);
    const stamped = await service.from('assessment_results').select('calculated_at').eq('attempt_id', attemptId).maybeSingle();
    assert(stamped.data?.calculated_at, 'calculated_at server tomonidan belgilanmadi');

    return `captured/rating/is_verified/dalsiz natija bloklandi, real oqim ishladi`;
  } finally {
    await service.from('assessment_attempts').delete().eq('user_id', uid);
    await service.from('payments').delete().eq('user_id', uid);
    await service.from('teacher_profiles').delete().eq('user_id', uid);
    await fetch(`${BASE}/auth/v1/admin/users/${uid}`, {
      method: 'DELETE',
      headers: { apikey: secret.serviceRoleKey, Authorization: `Bearer ${secret.serviceRoleKey}` },
    });
  }
});

// Pullik kurs sotib olish — to'liq zanjir: mijoz niyat yaratadi, yozuv
// `pending` qoladi, darslar RLS orqali yopiq, keyin admin tasdiqlaydi.
// Alohida xaridor hisobi ochiladi: `userId` bu yerga super_admin bo'lgan,
// uning orqasidan «mijoz holatni o'zgartira olmaydi» tekshiruvi ma'nosiz
// qolardi (guard administratorga ruxsat beradi).
await check('pullik kurs xaridi: pending niyat, RLS, idempotentlik, admin tasdiqi', async () => {
  const buyerEmail = `selftest-buyer-${Date.now()}@example.uz`;
  const created = await fetch(`${BASE}/auth/v1/signup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: secret.anonKey },
    body: JSON.stringify({ email: buyerEmail, password, data: { full_name: 'Selftest xaridori' } }),
  }).then(r => r.json());
  const buyerId = created.id ?? created.user?.id;
  const buyerToken = created.access_token;
  assert(buyerId && buyerToken, `xaridor hisobi ochilmadi: ${JSON.stringify(created).slice(0, 120)}`);

  const buyerHeaders = { 'Content-Type': 'application/json', apikey: secret.anonKey, Authorization: `Bearer ${buyerToken}` };
  const rpc = body =>
    fetch(`${BASE}/rest/v1/rpc/start_course_purchase`, {
      method: 'POST',
      headers: body.token ? { ...buyerHeaders, Authorization: `Bearer ${body.token}` } : { 'Content-Type': 'application/json', apikey: secret.anonKey },
      body: JSON.stringify({ p_course_id: body.courseId }),
    }).then(async r => ({ status: r.status, text: await r.text() }));

  let courseId = null;
  let moduleId = null;
  let lessonId = null;
  try {
    const { data: course, error: cErr } = await service
      .from('courses')
      .insert({
        teacher_id: userId,
        title: 'Selftest pullik kurs',
        description: 'Tekshiruv uchun',
        category: 'Test',
        price: 150000,
        is_free: false,
        status: 'published',
      })
      .select('id')
      .single();
    assert(!cErr && course, cErr?.message ?? 'pullik kurs yaratilmadi');
    courseId = course.id;
    const { data: module, error: mErr } = await service
      .from('course_modules')
      .insert({ course_id: courseId, title: '1-modul', order_index: 1 })
      .select('id')
      .single();
    assert(!mErr && module, mErr?.message ?? 'modul yaratilmadi');
    moduleId = module.id;
    const { data: lesson, error: lErr } = await service
      .from('lessons')
      .insert({ module_id: moduleId, title: 'Yopiq dars', content_type: 'text', text_content: 'Toʻlovdan keyin ochiladi', order_index: 1 })
      .select('id')
      .single();
    assert(!lErr && lesson, lErr?.message ?? 'dars yaratilmadi');
    lessonId = lesson.id;

    const readLessons = () =>
      fetch(`${BASE}/rest/v1/lessons?id=eq.${lessonId}&select=id,title`, {
        headers: { apikey: secret.anonKey, Authorization: `Bearer ${buyerToken}` },
      }).then(async r => ({ status: r.status, rows: r.status === 200 ? JSON.parse(await r.text()) : null, text: await r.text().catch(() => '') }));

    // 1) Anon JWT bilan funksiya ishlamaydi (chegara — funksiya ichidagi rol tekshiruvi).
    const anonCall = await rpc({ courseId });
    assert(anonCall.status >= 400, `anon xarid qildi (${anonCall.status})`);
    const { data: noneEnrolled } = await service.from('course_enrollments').select('id').eq('user_id', buyerId);
    assert((noneEnrolled ?? []).length === 0, 'anon uchun yozuv qatori yaratildi');

    // 2) Bepul kurs bu yoʻl bilan sotilmaydi — oddiy yozuv ishlaydi.
    const freeCall = await rpc({ courseId: createdCourseId, token: buyerToken });
    assert(freeCall.status >= 400 && /bepul/i.test(freeCall.text), `bepul kurs oʻtib ketdi: ${freeCall.status} ${freeCall.text.slice(0, 120)}`);

    // 3) Toʻlov niyati: yozuv + `pending` qatori + xabar, pul yechilmagan deb.
    const intentCall = await rpc({ courseId, token: buyerToken });
    assert(intentCall.status === 200, `niyat rad etildi: ${intentCall.status} ${intentCall.text.slice(0, 200)}`);
    const intent = JSON.parse(intentCall.text);
    assert(
      intent.created === true && intent.status === 'pending' && intent.provider === 'manual' &&
        intent.is_test === true && Number(intent.amount) === 150000 && intent.currency === 'UZS',
      `niyat tanasi notoʻgʻri: ${JSON.stringify(intent)}`,
    );
    const { data: rows } = await service.from('course_enrollments').select('*').eq('id', intent.enrollment_id);
    assert(rows.length === 1 && rows[0].payment_status === 'pending' && Number(rows[0].amount_paid) === 150000,
      `yozuv holati: ${JSON.stringify(rows[0] ?? null)}`);
    const { data: payRows } = await service.from('payments').select('id, status, provider_payment_id').eq('enrollment_id', intent.enrollment_id);
    assert(payRows.length === 1 && payRows[0].status === 'pending', `toʻlov qatori: ${JSON.stringify(payRows)}`);
    const { data: notes } = await service.from('notifications').select('kind, title').eq('user_id', buyerId).eq('kind', 'payment');
    assert((notes ?? []).length === 1, `toʻlov xabari yaratilmadi (${notes?.length})`);

    // 4) Yozuv bor, lekin toʻlov tasdiqlanmagan — dars hali RLS bilan yopiq.
    const hidden = await readLessons();
    assert(hidden.status === 200 && hidden.rows.length === 0, `tasdiqlanmagan yozuvda dars ochildi: ${JSON.stringify(hidden.rows)}`);

    // 5) Mijoz holatning oʻzini ala olmadi.
    const flip = await fetch(`${BASE}/rest/v1/course_enrollments?id=eq.${intent.enrollment_id}`, {
      method: 'PATCH',
      headers: buyerHeaders,
      body: JSON.stringify({ payment_status: 'completed', amount_paid: 0 }),
    }).then(async r => ({ status: r.status, text: await r.text() }));
    const { data: afterFlip } = await service.from('course_enrollments').select('payment_status').eq('id', intent.enrollment_id).single();
    assert(afterFlip.payment_status === 'pending', `mijoz holatni «completed» qildi (${flip.status})`);

    // 6) Mijoz toʻlovsiz yozuvni bevosita ham yarata olmaydi.
    const bypass = await fetch(`${BASE}/rest/v1/course_enrollments`, {
      method: 'POST',
      headers: { ...buyerHeaders, Prefer: 'return=representation' },
      body: JSON.stringify({ user_id: buyerId, course_id: courseId, payment_status: 'completed', amount_paid: 0, progress: 0 }),
    }).then(async r => ({ status: r.status, text: await r.text() }));
    const { data: bypassRows } = await service.from('course_enrollments').select('id').eq('user_id', buyerId).eq('course_id', courseId);
    assert(bypass.status >= 400 && bypassRows.length === 1,
      `toʻlovsiz yozuv oʻtdi: ${bypass.status} (${bypassRows.length} qator)`);

    // 7) Ikkinchi bosish taky yozuv yaratmaydi.
    const repeat = await rpc({ courseId, token: buyerToken });
    assert(repeat.status === 200, `takrorlanish xato berdi: ${repeat.status} ${repeat.text.slice(0, 120)}`);
    const again = JSON.parse(repeat.text);
    assert(again.created === false && again.payment_id === intent.payment_id && again.enrollment_id === intent.enrollment_id,
      `takrorlanish yangi yozuv ochdi: ${JSON.stringify(again)}`);
    const { data: payAll } = await service.from('payments').select('id').eq('enrollment_id', intent.enrollment_id);
    assert(payAll.length === 1, `taky toʻlov qatorlari: ${payAll.length}`);

    // 8) Admin tasdiqi — yozuv ochiladi, test belgisi qolmaydi, dars koʻrinadi.
    const { error: vErr } = await userClient.rpc('admin_verify_payment', {
      p_payment_id: intent.payment_id,
      p_status: 'captured',
      p_note: 'Selftest tasdiqi',
    });
    assert(!vErr, vErr?.message ?? 'admin tasdiqlay olmadi');
    const { data: doneEnroll } = await service.from('course_enrollments').select('payment_status').eq('id', intent.enrollment_id).single();
    assert(doneEnroll.payment_status === 'completed', `tasdiqdan keyin holat: ${doneEnroll.payment_status}`);
    const { data: donePay } = await service.from('payments').select('status, is_test, verified_at').eq('id', intent.payment_id).single();
    assert(donePay.status === 'captured' && donePay.is_test === false && donePay.verified_at, `toʻlov qatori: ${JSON.stringify(donePay)}`);
    const shown = await readLessons();
    assert(shown.status === 200 && shown.rows.length === 1, `tasdiqdan keyin dars ochilmadi: ${shown.status} ${shown.text.slice(0, 120)}`);

    return `pending → captured, ${notes[0].title}, dars RLS bilan ${hidden.rows.length === 0 ? 'yopiq' : 'ochiq'} edi`;
  } finally {
    if (lessonId) await service.from('lessons').delete().eq('id', lessonId);
    if (moduleId) await service.from('course_modules').delete().eq('id', moduleId);
    if (courseId) await service.from('courses').delete().eq('id', courseId);
    await service.from('notifications').delete().eq('user_id', buyerId);
    await service.from('payments').delete().eq('user_id', buyerId);
    await service.from('course_enrollments').delete().eq('user_id', buyerId);
    await fetch(`${BASE}/auth/v1/admin/users/${buyerId}`, {
      method: 'DELETE',
      headers: { apikey: secret.serviceRoleKey, Authorization: `Bearer ${secret.serviceRoleKey}` },
    });
  }
});

await check('kurs bosqichi va video huquqi serverda hisoblanadi', async () => {
  const email3 = `selftest-watch-${Date.now()}@example.uz`;
  const s3 = await fetch(`${BASE}/auth/v1/signup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: secret.anonKey },
    body: JSON.stringify({ email: email3, password, data: { full_name: 'Selftest kuzatuvchisi' } }),
  }).then(r => r.json());
  const uid = s3.id ?? s3.user?.id;
  const token = s3.access_token;
  assert(token, `uchinchi hisob ochilmadi: ${JSON.stringify(s3).slice(0, 120)}`);

  // Tekshiruv oʻz kursiga ega: moderatsiyadan oʻtgan, bepul, bitta dars va
  // bitta yuklangan fayl. Shunda 403 faqat huquq eshigidan keladi.
  const bytes = Buffer.from('KELESHEK-SELFTEST-VIDEO');
  const objectKey = `selftest/${uid}.mp4`;
  const up = await service.storage.from('videos').upload(objectKey, bytes, { contentType: 'video/mp4' });
  assert(!up.error, `storage yuklanmadi: ${up.error?.message}`);
  const { data: course2 } = await service
    .from('courses')
    .insert({
      teacher_id: userId,
      title: 'Selftest video kurs',
      description: 'Tekshiruv uchun',
      category: 'Dasturlash',
      price: 0,
      is_free: true,
      status: 'published',
      moderation_status: 'approved',
    })
    .select('id')
    .single();
  const { data: module2 } = await service
    .from('course_modules')
    .insert({ course_id: course2.id, title: '1-modul', order_index: 1 })
    .select('id')
    .single();
  const { data: lesson2 } = await service
    .from('lessons')
    .insert({ module_id: module2.id, title: 'Video dars', content_type: 'video', video_duration: 120, order_index: 1 })
    .select('id')
    .single();
  const { data: file2 } = await service
    .from('video_files')
    .insert({
      lesson_id: lesson2.id,
      original_filename: 'selftest.mp4',
      // Aynan shu shakl — ustoz `videos` bucketiga yuklagan, transkod
      // qilinmagan fayl (`teacherCourseStore` → `addLesson` shunday yozadi).
      storage_path: objectKey,
      duration: 120,
      processing_status: 'completed',
    })
    .select('id')
    .single();
  const courseId2 = course2.id;
  const lessonId2 = lesson2.id;

  const as = async (table, body, method = 'POST') => {
    const res = await fetch(`${BASE}/rest/v1/${table}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        Prefer: 'return=representation',
        apikey: secret.anonKey,
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
    });
    return { status: res.status, body: await res.json().catch(() => null), text: await res.text().catch(() => '') };
  };
  const playback = async (extra = {}) => {
    const res = await fetch(`${BASE}/functions/v1/video-playback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: secret.anonKey, Authorization: `Bearer ${token}` },
      body: JSON.stringify({ lessonId: lessonId2, ...extra }),
    });
    return { status: res.status, body: await res.json().catch(() => null) };
  };
  const readEnrollment = async () =>
    (await service.from('course_enrollments').select('progress, completed, completed_at').eq('user_id', uid).eq('course_id', courseId2).maybeSingle()).data;

  // Server kreditni DEVAXT bilan cheklaydi (`record_watch_heartbeat`):
  // heartbeatʼlar orasida haqiqiy vaqt oʻtmagan boʻlsa, pozitsiya siljishi
  // hisobga kirmaydi. Shu test «vaqt oʻtdi» holatini simulyatsiya qiladi.
  const warpClock = async (seconds) => {
    const { error } = await service.from('video_watch_history')
      .update({ last_watched_at: new Date(Date.now() - seconds * 1000).toISOString() })
      .eq('user_id', uid).eq('video_file_id', file2.id);
    assert(!error, `devaqtni surib boʻlmadi: ${error?.message}`);
  };

  try {
    assert(file2, 'video_files qatori qoʻshilmadi');
    // 1) Yozilmagan oʻquvchi videoni ocholmaydi (RLS emas, Edge Function eshigi).
    const denied = await playback({ action: 'init_session' });
    assert(denied.status === 403, `yozilmagan holda sessiya ${denied.status} — eshik ishlamadi`);

    // 2) Bepul kursga yozilgach sessiya ochiladi.
    //    Kurs tasdiqlangan boʻlishi kerak: `courses_select_public` ruxsat
    //    berilmagan kursni INSERT siyosatidagi EXISTS ham koʻrmaydi.
    await service.from('courses').update({ moderation_status: 'approved' }).eq('id', courseId2);
    const enr = await as('course_enrollments', { user_id: uid, course_id: courseId2, amount_paid: 0, payment_status: 'completed' });
    assert(enr.status === 201, `yozuv qoʻshilmadi: ${enr.status} ${JSON.stringify(enr.body ?? enr.text).slice(0, 160)}`);

    const granted = await playback({ action: 'init_session' });
    assert(granted.status === 200 && granted.body?.signedUrl, `sessiya ochilmadi: ${granted.status} ${JSON.stringify(granted.body).slice(0, 160)}`);
    assert(granted.body.watermarkText, 'suv belgisi qaytmadi');
    const sessionToken = granted.body.sessionToken;

    // 2b) Signed URL haqiqatan bayt beradi: huquq manbai — imzo va muddat.
    const served = await fetch(granted.body.signedUrl);
    const payload = Buffer.from(await served.arrayBuffer());
    assert(served.status === 200 && payload.equals(bytes),
      `signed URL ${served.status}: ${payload.subarray(0, 60).toString()}`);
    const expired = await fetch(String(granted.body.signedUrl).replace(/expires=\d+/, 'expires=1000000000'));
    assert(expired.status === 403, `muddati oʻtgan imzo qabul qilindi (${expired.status})`);
    const tampered = await fetch(String(granted.body.signedUrl).replace(/token=([0-9a-f]+)/, (_, t) => `token=${t.slice(0, -1)}${t.endsWith('a') ? 'b' : 'a'}`));
    assert(tampered.status === 403, `buzilgan imzo qabul qilindi (${tampered.status})`);

    // 3) Mijoz hisoblagan foiz yozilmaydi — trigger `lesson_progress`dan qayta hisoblaydi.
    const spoof = await fetch(`${BASE}/rest/v1/course_enrollments?user_id=eq.${uid}&course_id=eq.${courseId2}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', apikey: secret.anonKey, Authorization: `Bearer ${token}` },
      body: JSON.stringify({ progress: 100, completed: true, completed_at: new Date().toISOString() }),
    });
    assert(spoof.status === 204 || spoof.status === 200, `PATCH ${spoof.status}`);
    const afterSpoof = await readEnrollment();
    assert(afterSpoof && Number(afterSpoof.progress) < 100 && afterSpoof.completed === false,
      `soxta bosqich qabul qilindi: ${JSON.stringify(afterSpoof)}`);
    assert(typeof afterSpoof.progress === 'number',
      `numeric ustun son boʻlib qaytmadi (PostgREST shunday qiladi): ${JSON.stringify(afterSpoof)}`);

    // 4) Heartbeat — sessiya va koʻrish tarixi darsga bogʻlanadi
    //    (`video_watch_history.lesson_id NOT NULL`). Birinchi «nol» heartbeat
    //    qatorni ochadi, soʻngdagi 45s ga sakrash HISOBGa KIRMAYDI: orada
    //    haqiqiy vaqt oʻtmadi. 45 soniya oʻtgach esa 45s / 120s = 38%
    //    boʻladi — foiz brauzerda emas, serverda hisoblanadi.
    await playback({ action: 'heartbeat', sessionToken, currentTime: 0 });
    const jumped = await playback({ action: 'heartbeat', sessionToken, currentTime: 45 });
    assert(jumped.body?.allowedSeconds === 0, `sakrash hisobga olindi: ${JSON.stringify(jumped.body).slice(0, 160)}`);
    await warpClock(45);
    const beat = await playback({ action: 'heartbeat', sessionToken, currentTime: 45 });
    assert(beat.status === 200, `heartbeat ${beat.status}: ${JSON.stringify(beat.body).slice(0, 160)}`);
    const { data: history } = await service
      .from('video_watch_history')
      .select('lesson_id, watch_time, last_position, completed')
      .eq('user_id', uid)
      .maybeSingle();
    assert(history?.lesson_id === lessonId2, `tarixda lesson_id yoʻq: ${JSON.stringify(history)} ≠ ${lessonId2}`);
    assert(history.last_position === 45, `nuqta yozilmadi: ${JSON.stringify(history)}`);
    // Sessiya endi xom token bilan emas — SHA-256 lohai bilan topiladi
    // (`video-playback` xom tokeni hech qayerda saqlamaydi).
    const tokenHash = Array.from(
      new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(sessionToken))),
      b => b.toString(16).padStart(2, '0')
    ).join('');
    const { data: session } = await service
      .from('video_playback_sessions')
      .select('lesson_id, playback_position, is_active')
      .eq('session_token', tokenHash)
      .maybeSingle();
    assert(session?.lesson_id === lessonId2, `sessiya darsga bogʻlanmadi: ${JSON.stringify(session)}`);
    assert(sessionToken !== tokenHash && !JSON.stringify(session).includes(sessionToken),
      'xom token jurnalga tushdi');

    // 5) Yarim koʻrilgan dars «bajarildi» boʻlmaydi.
    const readProgress = async () =>
      (await service.from('lesson_progress')
        .select('progress, completed, completed_at, playback_position')
        .eq('user_id', uid).eq('lesson_id', lessonId2).maybeSingle()).data;
    const partial = await readProgress();
    assert(partial && partial.completed === false, `38% dars yakunlangan deb belgilandi: ${JSON.stringify(partial)}`);
    assert(Number(partial.progress) === 38, `server foizi notoʻgʻri: ${JSON.stringify(partial)}`);
    const mid = await readEnrollment();
    assert(Number(mid.progress) === 0, `yarim dars kursni tugatdi deb koʻrsatdi: ${JSON.stringify(mid)}`);

    // 6) Koʻrish tarixi va yakunlash faqat serverdan: mijoz ne `video_watch_history`
    //    yza oladi, ne `apply_watch_completion`ni chaqira oladi.
    const forge = await as('video_watch_history', {
      user_id: uid, video_file_id: file2.id, lesson_id: lessonId2,
      watch_time: 999, completion_percentage: 100, completed: true,
    });
    assert(forge.status === 403, `mijoz koʻrish tarixini yozdi: ${forge.status}`);
    const forgeRpc = await fetch(`${BASE}/rest/v1/rpc/apply_watch_completion`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: secret.anonKey, Authorization: `Bearer ${token}` },
      body: JSON.stringify({ p_user_id: uid, p_lesson_id: lessonId2, p_position: 999, p_total: 120 }),
    });
    assert(forgeRpc.status >= 400, `mijoz yakunlash funksiyesini chaqirdi: ${forgeRpc.status}`);
    const untouched = await readProgress();
    assert(Number(untouched.progress) === 38 && untouched.completed === false,
      `rad etilgan chaqiruv yozuvni oʻzgartirdi: ${JSON.stringify(untouched)}`);

    // 6b) Qoʻlda «bajarildi» tugmasi ham video darsga ishlamaydi:
    //     `lesson_progress_completion_guard` (`20261211005000`) rad etadi —
    //     aks holda video koʻrilmasdan 100% va sertifikat olinardi.
    const manualTick = await as('lesson_progress', {
      user_id: uid, lesson_id: lessonId2, progress: 100, completed: true,
    });
    assert(manualTick.status === 403,
      `mijoz video darsni qoʻlda yakunlab yubordi: ${JSON.stringify(manualTick).slice(0, 160)}`);
    const afterTick = await readProgress();
    assert(afterTick.completed === false && Number(afterTick.progress) === 38,
      `rad etilgan qoʻlda belgi yozuvga tegdi: ${JSON.stringify(afterTick)}`);

    // 7) Video haqiqatan oxirigacha koʻrilgach dars serverda yakunlanadi va
    //    kurs bosqichi shundan 100% boʻladi (`enrollments_guard_progress`).
    //    45s → 118s oraligʻi ham devaqti bilan «oʻtkaziladi»: aks holda
    //    server buni oʻtkazib yuborish deb sanaydi.
    await warpClock(60);
    const done = await playback({ action: 'heartbeat', sessionToken, currentTime: 118 });
    assert(done.body?.completed === true, `yakun yozib olinmadi: ${JSON.stringify(done.body).slice(0, 160)}`);
    const full = await readProgress();
    assert(full.completed === true && Number(full.progress) === 100 && full.completed_at,
      `98% koʻrilgan dars yakunlanmadi: ${JSON.stringify(full)}`);
    const finished = await readEnrollment();
    assert(Number(finished.progress) === 100 && finished.completed === true && finished.completed_at,
      `kurs bosqichi video haqiqatidan chiqmadi: ${JSON.stringify(finished)}`);

    // 8) `recalc_enrollment_progress` — oʻquvchi oʻz yozuvini qayta hisoblay oladi.
    const recalc = await fetch(`${BASE}/rest/v1/rpc/recalc_enrollment_progress`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: secret.anonKey, Authorization: `Bearer ${token}` },
      body: JSON.stringify({ p_course_id: courseId2 }),
    }).then(r => r.json());
    assert(Number(recalc) === 100, `qayta hisob ${JSON.stringify(recalc)}`);

    // 8b) Video boʻlmagan darsni oʻquvchi oʻzi belgilaydi — guard faqat
    //     koʻriladigan fayli bor darslarga chek qoʻyadi.
    const { data: lesson3 } = await service
      .from('lessons')
      .insert({ module_id: module2.id, title: 'Matn dars', content_type: 'text', order_index: 2 })
      .select('id')
      .single();
    const textTick = await as('lesson_progress', {
      user_id: uid, lesson_id: lesson3.id, progress: 100, completed: true,
    });
    assert(textTick.status < 400,
      `matn darsni qoʻlda belgilash rad etildi: ${JSON.stringify(textTick).slice(0, 160)}`);

    // 8c) «Yozuvidan chiqish» serverda ham ishlaydi. DELETE siyosati boʻlmaganda
    //     RLS 0 qator bilan «muvaffaqiyat» qaytaradi — tugma faqat brauzerdan
    //     oʻchiradi va sahifani yangilashda yozuv qaytadi (`20261211006000`).
    const del = await fetch(`${BASE}/rest/v1/course_enrollments?user_id=eq.${uid}&course_id=eq.${courseId2}`, {
      method: 'DELETE',
      headers: { Prefer: 'return=representation', apikey: secret.anonKey, Authorization: `Bearer ${token}` },
    });
    assert(del.status < 400, `oʻz yozuvini oʻchirish rad etildi: ${del.status}`);
    assert((await readEnrollment()) === null, 'oʻchirilgan yozuv qayta oʻqildi');

    //    Begona yozuvga kuch yetmaydi: siyosat `user_id = auth.uid()`.
    await service.from('course_enrollments').insert({
      user_id: userId, course_id: courseId2, amount_paid: 0, payment_status: 'completed',
    });
    const foreign = await fetch(`${BASE}/rest/v1/course_enrollments?user_id=eq.${userId}&course_id=eq.${courseId2}`, {
      method: 'DELETE',
      headers: { Prefer: 'return=representation', apikey: secret.anonKey, Authorization: `Bearer ${token}` },
    });
    const otherRow = (await service.from('course_enrollments')
      .select('user_id').eq('user_id', userId).eq('course_id', courseId2).maybeSingle()).data;
    assert(otherRow, `begona yozuv oʻchirildi (status ${foreign.status})`);

    const ended = await playback({ action: 'end_session', sessionToken });
    assert(ended.status === 200, `end_session ${ended.status}`);
    const { data: closed } = await service
      .from('video_playback_sessions')
      .select('is_active')
      .eq('session_token', tokenHash)
      .maybeSingle();
    assert(closed?.is_active === false, `sessiya yopilmadi: ${JSON.stringify(closed)}`);

    return `403→sessiya, signed URL ${payload.length} bayt berdi (muddat/imzo tekshirildi), soxta 100% rad etildi (${afterSpoof.progress}%), 38% → yakunlanmadi, tarix+RPC yozib bo‘lmadi, 98% → ${finished.progress}%`;
  } finally {
    await service.storage.from('videos').remove([objectKey]);
    await service.from('lesson_progress').delete().eq('user_id', uid);
    await service.from('course_enrollments').delete().eq('user_id', uid);
    await service.from('course_enrollments').delete().eq('user_id', userId).eq('course_id', courseId2);
    await service.from('video_watch_history').delete().eq('user_id', uid);
    await service.from('video_playback_sessions').delete().eq('user_id', uid);
    await service.from('video_signed_urls').delete().eq('user_id', uid);
    if (courseId2) await service.from('courses').delete().eq('id', courseId2);
    await fetch(`${BASE}/auth/v1/admin/users/${uid}`, {
      method: 'DELETE',
      headers: { apikey: secret.serviceRoleKey, Authorization: `Bearer ${secret.serviceRoleKey}` },
    });
  }
});

// Kurs «sertifikat beriladi» deb va'da qiladi (`courses.has_certificate`).
// Bu tekshiruv va'daning haqiqatdan serverda bajarilishini va raqamning
// mijoz qoʻlidan chiqmasligini qamrab oladi.
await check('sertifikat: haqiqiy yakun serverda chiqaradi, mijoz uni yozolmaydi', async () => {
  const stamp = Date.now();
  const s4 = await fetch(`${BASE}/auth/v1/signup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: secret.anonKey },
    body: JSON.stringify({
      email: `selftest-cert-${stamp}@example.uz`,
      password,
      data: { full_name: 'Selftest bitiruvchisi' },
    }),
  }).then(r => r.json());
  const uid = s4.id ?? s4.user?.id;
  const token = s4.access_token;
  assert(token, `sertifikat hisobi ochilmadi: ${JSON.stringify(s4).slice(0, 120)}`);
  const userHeaders = {
    'Content-Type': 'application/json',
    Prefer: 'return=representation',
    apikey: secret.anonKey,
    Authorization: `Bearer ${token}`,
  };
  const as = async (table, body, method = 'POST') => {
    const res = await fetch(`${BASE}/rest/v1/${table}`, {
      method,
      headers: userHeaders,
      body: JSON.stringify(body),
    });
    return { status: res.status, body: await res.json().catch(() => null) };
  };
  const rpc = async (fn, args, withToken = true) => {
    const res = await fetch(`${BASE}/rest/v1/rpc/${fn}`, {
      method: 'POST',
      headers: withToken
        ? { 'Content-Type': 'application/json', apikey: secret.anonKey, Authorization: `Bearer ${token}` }
        : { 'Content-Type': 'application/json', apikey: secret.anonKey },
      body: JSON.stringify(args),
    });
    return { status: res.status, body: await res.json().catch(() => null) };
  };
  let courseId4 = null;
  const certRows = async () => {
    const { data, error } = await service
      .from('certificates')
      .select('id, user_id, course_id, certificate_number, certificate_url, issued_at')
      .eq('course_id', courseId4);
    assert(!error, error?.message);
    return (data ?? []).filter(r => r.user_id === uid);
  };

  try {
    const { data: certCourse } = await service
      .from('courses')
      .insert({
        teacher_id: userId,
        title: 'Selftest sertifikat kursi',
        description: 'Tekshiruv uchun',
        category: 'Dasturlash',
        price: 0,
        is_free: true,
        status: 'published',
        moderation_status: 'approved',
        has_certificate: true,
      })
      .select('id')
      .single();
    courseId4 = certCourse.id;
    const { data: certModule } = await service
      .from('course_modules')
      .insert({ course_id: courseId4, title: '1-modul', order_index: 1 })
      .select('id')
      .single();
    const lessonIds = [];
    for (const [idx, title] of ['Kirish', 'Amaliyot'].entries()) {
      const { data: l } = await service
        .from('lessons')
        .insert({ module_id: certModule.id, title, content_type: 'text', order_index: idx + 1 })
        .select('id')
        .single();
      lessonIds.push(l.id);
    }
    assert(lessonIds.length === 2, 'kursga ikki dars yaratilmadi');

    // 1) Yozuv bor, hech narsa bajarilmagan — sertifikat chiqmaydi.
    const enr = await as('course_enrollments', {
      user_id: uid, course_id: courseId4, amount_paid: 0, payment_status: 'completed',
    });
    assert(enr.status === 201, `yozuv qoʻshilmadi: ${enr.status} ${JSON.stringify(enr.body).slice(0, 160)}`);
    assert((await certRows()).length === 0, 'kurs tugamagan turib sertifikat chiqdi');

    // 2) Yarim kurs: foiz ham, sertifikat ham faqat dars holatidan chiqadi.
    await as('lesson_progress', { user_id: uid, lesson_id: lessonIds[0], progress: 100, completed: true });
    const half = await rpc('recalc_enrollment_progress', { p_course_id: courseId4 });
    assert(Number(half.body) === 50, `yarim kurs bosqichi: ${JSON.stringify(half.body)}`);
    assert((await certRows()).length === 0, '50% kursga sertifikat berildi');

    // 3) 100% → trigger raqamni oʻzi yasaydi.
    await as('lesson_progress', { user_id: uid, lesson_id: lessonIds[1], progress: 100, completed: true });
    const full = await rpc('recalc_enrollment_progress', { p_course_id: courseId4 });
    assert(Number(full.body) === 100, `yakun bosqichi: ${JSON.stringify(full.body)}`);
    const rows = await certRows();
    assert(rows.length === 1, `sertifikatlar soni: ${rows.length}`);
    const cert = rows[0];
    assert(/^KELESHEK-\d{4}-[0-9A-F]{10}$/.test(cert.certificate_number),
      `raqam shakli kutilmagandek: ${cert.certificate_number}`);
    assert(cert.certificate_url === `/sertifikat/${cert.certificate_number}`,
      `sertifikat URLi raqamga mos emas: ${cert.certificate_url}`);
    assert(cert.issued_at, 'berilgan sana yozilmadi');

    // 3b) Bildirishnoma ham shu zanjirning haqiqiy natijasi.
    const { data: notes } = await service
      .from('notifications')
      .select('id, kind, title, action_url')
      .eq('user_id', uid)
      .eq('title', 'Sertifikatingiz tayyor');
    assert((notes ?? []).length === 1, `sertifikat bildirishnomasi soni: ${(notes ?? []).length}`);
    assert((notes ?? [])[0]?.action_url === '/sertifikatlar',
      `bildirishnoma manzili: ${JSON.stringify(notes?.[0])}`);

    // 4) Idempotentlik: qayta hisoblagach ikkinchi nusxa chiqmaydi.
    await rpc('recalc_enrollment_progress', { p_course_id: courseId4 });
    const again = await certRows();
    assert(again.length === 1 && again[0].certificate_number === cert.certificate_number,
      `qayta hisob sertifikatni koʻpaytirdi: ${JSON.stringify(again.map(r => r.certificate_number))}`);

    // 5) Mijoz sertifikat yaza, oʻzgartira yoki oʻchira olmaydi.
    const forge = await as('certificates', {
      user_id: uid, course_id: courseId4,
      certificate_number: 'KELESHEK-2026-SAFTA00000', certificate_url: '/soxta',
    });
    assert(forge.status >= 400, `mijoz sertifikat yozdi: ${forge.status}`);
    const tamper = await fetch(`${BASE}/rest/v1/certificates?id=eq.${cert.id}`, {
      method: 'PATCH', headers: userHeaders,
      body: JSON.stringify({ certificate_number: 'KELESHEK-2026-0000000000' }),
    });
    const afterPatch = await certRows();
    assert(afterPatch.length === 1 && afterPatch[0].certificate_number === cert.certificate_number,
      `raqam oʻzgartirildi (PATCH ${tamper.status}): ${JSON.stringify(afterPatch.map(r => r.certificate_number))}`);
    const del = await fetch(`${BASE}/rest/v1/certificates?id=eq.${cert.id}`, {
      method: 'DELETE', headers: userHeaders,
    });
    assert((await certRows()).length === 1,
      `mijoz sertifikatni oʻchirdi (DELETE ${del.status})`);

    // 6) Boshqa foydalanuvchi (super_admin ham) va anon qatorni koʻrmaydi.
    const { data: adminSeen, error: adminErr } = await userClient.from('certificates').select('id, user_id');
    assert(!adminErr, adminErr?.message);
    assert((adminSeen ?? []).every(r => r.user_id !== uid),
      `begona sertifikat oʻqildi: ${(adminSeen ?? []).length} qator`);
    const { data: anonSeen, error: anonErr } = await anon.from('certificates').select('id');
    assert(!anonErr, anonErr?.message);
    assert((anonSeen ?? []).length === 0, `anon ${anonSeen.length} sertifikat koʻrdi`);

    // 7) `certificate_verify` — ommaviy tasdiq, faqat ochiq ustunlar.
    const ok = await rpc('certificate_verify', { p_certificate_number: cert.certificate_number }, false);
    assert(ok.body?.valid === true, `tasdiq rad etdi: ${JSON.stringify(ok.body).slice(0, 160)}`);
    assert(ok.body.holder_name === 'Selftest bitiruvchisi'
      && ok.body.course_title === 'Selftest sertifikat kursi',
      `tasdiq maʼlumoti notoʻgʻri: ${JSON.stringify(ok.body)}`);
    const leaked = Object.keys(ok.body).filter(k => ['id', 'user_id', 'email', 'phone'].includes(k));
    assert(leaked.length === 0, `tasdiq yashirin ustun qaytardi: ${leaked.join(', ')}`);
    const bogus = await rpc('certificate_verify', { p_certificate_number: 'KELESHEK-2026-AAAAAAAAAA' }, false);
    assert(bogus.body?.valid === false, `soxta raqam tasdiqlandi: ${JSON.stringify(bogus.body)}`);

    return `50% da yoʻq → 100% da ${cert.certificate_number}; INSERT/PATCH/DELETE rad etildi; tasdiq ${Object.keys(ok.body).length} ustun`;
  } finally {
    if (courseId4) await service.from('certificates').delete().eq('course_id', courseId4);
    await service.from('notifications').delete().eq('user_id', uid);
    await service.from('lesson_progress').delete().eq('user_id', uid);
    await service.from('course_enrollments').delete().eq('user_id', uid);
    if (courseId4) await service.from('courses').delete().eq('id', courseId4);
    await fetch(`${BASE}/auth/v1/admin/users/${uid}`, {
      method: 'DELETE',
      headers: { apikey: secret.serviceRoleKey, Authorization: `Bearer ${secret.serviceRoleKey}` },
    });
  }
});

await check('video-upload: JWT, egalik, dars huquqi va chunklar yigʻilishi serverda tekshiriladi', async () => {
  const stamp = Date.now();
  const svc = {
    apikey: secret.serviceRoleKey,
    Authorization: `Bearer ${secret.serviceRoleKey}`,
    'Content-Type': 'application/json',
    Prefer: 'return=representation',
  };
  const signUp = async name => {
    const r = await fetch(`${BASE}/auth/v1/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: secret.anonKey },
      body: JSON.stringify({ email: `selftest-vid-${name}-${stamp}@example.uz`, password: 'Selftest-2026!', data: { full_name: 'Selftest ustoz' } }),
    });
    const j = await r.json();
    return { id: j.id ?? j.user?.id, token: j.access_token };
  };
  const rowsOf = async (path, init) => {
    const res = await fetch(`${BASE}${path}`, init);
    const text = await res.text();
    if (res.status >= 400) throw new Error(`${path}: ${res.status} ${text.slice(0, 200)}`);
    return JSON.parse(text);
  };

  const owner = await signUp('owner');
  const intruder = await signUp('intruder');
  let courseId = null;
  let uploadIds = [];
  try {
    const [course] = await rowsOf('/rest/v1/courses', {
      method: 'POST', headers: svc,
      body: JSON.stringify({
        title: `Selftest video kurs ${stamp}`, description: 'selftest', category: 'boshqa',
        price: 0, is_free: true, status: 'published', moderation_status: 'approved', teacher_id: owner.id,
      }),
    });
    courseId = course.id;
    const [mod] = await rowsOf('/rest/v1/course_modules', {
      method: 'POST', headers: svc, body: JSON.stringify({ course_id: courseId, title: 'Selftest modul', order_index: 0 }),
    });
    const [lesson] = await rowsOf('/rest/v1/lessons', {
      method: 'POST', headers: svc,
      body: JSON.stringify({ module_id: mod.id, title: 'Selftest dars', content_type: 'video', order_index: 0, is_preview: false }),
    });

    const newUpload = async userId => {
      const [row] = await rowsOf('/rest/v1/video_uploads', {
        method: 'POST', headers: svc,
        body: JSON.stringify({
          user_id: userId, lesson_id: lesson.id, filename: 'selftest.mp4', original_name: 'selftest.mp4',
          file_size: 3072, mime_type: 'video/mp4', chunk_size: 10 * 1024 * 1024, total_chunks: 2, status: 'uploading',
        }),
      });
      uploadIds.push(row.id);
      return row.id;
    };
    const sendChunk = async ({ token, uploadId, index, total = 2, bytes }) => {
      const fd = new FormData();
      fd.append('chunk', new Blob([bytes]), `${index}.chunk`);
      fd.append('chunkIndex', String(index));
      fd.append('totalChunks', String(total));
      fd.append('uploadId', uploadId);
      fd.append('fileName', 'selftest.mp4');
      const res = await fetch(`${BASE}/functions/v1/video-upload`, {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}`, apikey: secret.anonKey } : { apikey: secret.anonKey },
        body: fd,
      });
      return { status: res.status, body: await res.json().catch(() => ({})) };
    };

    const uploadId = await newUpload(owner.id);
    const chunkA = new Uint8Array(1024).fill(65);
    const chunkB = new Uint8Array(2048).fill(66);

    const anonReply = await sendChunk({ uploadId, index: 0, bytes: chunkA });
    assert(anonReply.status === 401, `tokeniz so‘rov ${anonReply.status} bo‘ldi`);

    const stolen = await sendChunk({ token: intruder.token, uploadId, index: 0, bytes: chunkA });
    assert(stolen.status === 403, `begona uploadga yozish ${stolen.status} bo‘ldi`);

    const foreignUpload = await newUpload(intruder.id);
    const notTeacher = await sendChunk({ token: intruder.token, uploadId: foreignUpload, index: 0, bytes: chunkA });
    assert(notTeacher.status === 403, `begona darsga video ${notTeacher.status} bilan o‘tdi`);

    const badIndex = await sendChunk({ token: owner.token, uploadId, index: 7, bytes: chunkA });
    assert(badIndex.status === 400, `chegaradan chiqqan index ${badIndex.status} bo‘ldi`);

    const first = await sendChunk({ token: owner.token, uploadId, index: 0, bytes: chunkA });
    const repeated = await sendChunk({ token: owner.token, uploadId, index: 0, bytes: chunkA });
    assert(first.status === 200 && repeated.status === 200, `chunk qabul qilinmadi: ${JSON.stringify([first, repeated])}`);
    assert(repeated.body.uploadedChunks === 1, `takroriy chunk hisoblandi: ${JSON.stringify(repeated.body)}`);

    const last = await sendChunk({ token: owner.token, uploadId, index: 1, bytes: chunkB });
    assert(last.status === 200 && last.body.videoFileId, `upload yakunlanmadi: ${JSON.stringify(last)}`);

    const fileRes = await fetch(`${BASE}/storage/v1/object/videos/videos/${uploadId}/selftest.mp4`, {
      headers: { apikey: secret.serviceRoleKey, Authorization: `Bearer ${secret.serviceRoleKey}` },
    });
    assert(fileRes.status === 200, `yig‘ilgan fayl o‘qilmadi: ${fileRes.status}`);
    const buf = new Uint8Array(await fileRes.arrayBuffer());
    assert(buf.length === 3072 && buf.every((v, i) => v === (i < chunkA.length ? 65 : 66)), `fayl mazmuni buzilgan (${buf.length} bayt)`);

    const [fileRow] = await rowsOf(`/rest/v1/video_files?id=eq.${last.body.videoFileId}&select=*`, { headers: svc });
    assert(fileRow, 'video_files yozuvi yoʻq');
    assert(
      fileRow.processing_status === 'completed' && (fileRow.qualities ?? []).length === 0 && !fileRow.hls_playlist_path,
      `transkod yo‘q muhitda soxta metadata: ${JSON.stringify({ q: fileRow.qualities, hls: fileRow.hls_playlist_path, s: fileRow.processing_status })}`
    );

    const [uploadRow] = await rowsOf(`/rest/v1/video_uploads?id=eq.${uploadId}&select=status,upload_progress,uploaded_chunks`, { headers: svc });
    assert(uploadRow.status === 'completed' && Number(uploadRow.upload_progress) === 100, `upload holati: ${JSON.stringify(uploadRow)}`);

    const leftover = await fetch(`${BASE}/storage/v1/object/videos/chunks/${uploadId}/000000.chunk`, {
      headers: { apikey: secret.serviceRoleKey, Authorization: `Bearer ${secret.serviceRoleKey}` },
    });
    assert(leftover.status >= 400, `chunk fayli tozalanmadi (${leftover.status})`);

    // `videofiles_select` endi dars huquqi bilan bir xil chegara: kurs
    // eʼlon qilingan bo‘lsa ham yozilmagan o‘quvchi fayl qatorini ko‘rmaydi.
    const readFiles = async token =>
      fetch(`${BASE}/rest/v1/video_files?select=id,storage_path&lesson_id=eq.${lesson.id}`, {
        headers: { apikey: secret.anonKey, Authorization: `Bearer ${token}` },
      }).then(r => r.json());
    const outsiderRows = await readFiles(intruder.token);
    assert(Array.isArray(outsiderRows) && outsiderRows.length === 0, `begona o‘quvchi video_files o‘qidi: ${JSON.stringify(outsiderRows)}`);
    const ownerRows = await readFiles(owner.token);
    assert(ownerRows.length === 1 && ownerRows[0].storage_path?.includes(uploadId), `ustoz o‘z faylini ko‘rmadi: ${JSON.stringify(ownerRows)}`);

    return `401/403/403/400 bloklandi, ${buf.length} bayt tiklandi, qualities=${JSON.stringify(fileRow.qualities)}`;
  } finally {
    await fetch(`${BASE}/storage/v1/object/videos`, {
      method: 'DELETE', headers: svc,
      body: JSON.stringify({ prefixes: uploadIds.flatMap(id => [`videos/${id}/selftest.mp4`, `chunks/${id}/000000.chunk`, `chunks/${id}/000001.chunk`]) }),
    });
    await fetch(`${BASE}/rest/v1/video_files?upload_id=in.(${uploadIds.join(',')})`, { method: 'DELETE', headers: svc });
    await fetch(`${BASE}/rest/v1/video_uploads?id=in.(${uploadIds.join(',')})`, { method: 'DELETE', headers: svc });
    if (courseId) await fetch(`${BASE}/rest/v1/courses?id=eq.${courseId}`, { method: 'DELETE', headers: svc });
    for (const u of [owner, intruder]) {
      await fetch(`${BASE}/auth/v1/admin/users/${u.id}`, {
        method: 'DELETE',
        headers: { apikey: secret.serviceRoleKey, Authorization: `Bearer ${secret.serviceRoleKey}` },
      });
    }
  }
});

await check('AI hisoboti manbai (generated_by): default, ruxsat etilgan qiymat, CHECK', async () => {
  const stamp = Date.now();
  const s5 = await fetch(`${BASE}/auth/v1/signup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: secret.anonKey },
    body: JSON.stringify({
      email: `selftest-report-${stamp}@example.uz`,
      password,
      data: { full_name: 'Selftest hisoboti' },
    }),
  }).then(r => r.json());
  const token = s5.access_token;
  assert(token, `hisobot hisobi ochilmadi: ${JSON.stringify(s5).slice(0, 120)}`);
  const hdr = {
    'Content-Type': 'application/json',
    Prefer: 'return=representation',
    apikey: secret.anonKey,
    Authorization: `Bearer ${token}`,
  };
  const write = async body => {
    const res = await fetch(`${BASE}/rest/v1/ai_career_reports?user_id=eq.${s5.id ?? s5.user?.id}`, {
      method: 'PATCH',
      headers: hdr,
      body: JSON.stringify(body),
    });
    return { status: res.status, body: await res.json().catch(() => null) };
  };

  const created = await fetch(`${BASE}/rest/v1/ai_career_reports`, {
    method: 'POST',
    headers: hdr,
    body: JSON.stringify({ personality_type: 'Tekshiruv shaxsi' }),
  });
  const createdRows = await created.json().catch(() => null);
  assert(created.status < 300, `yozuv ochilmadi: ${created.status} ${JSON.stringify(createdRows).slice(0, 160)}`);
  assert(createdRows?.[0]?.generated_by === 'rules', `default manbel „rules“ emas: ${createdRows?.[0]?.generated_by}`);

  const ok = await write({ generated_by: 'gemini' });
  assert(ok.status < 300 && ok.body?.[0]?.generated_by === 'gemini', `gemini qabul qilinmadi: ${ok.status}`);
  const bad = await write({ generated_by: 'AI' });
  assert(bad.status >= 400, `nomalʼum manbel qabul boʻldi (${bad.status}) — CHECK ishlamayapti`);
  const back = await fetch(`${BASE}/rest/v1/ai_career_reports?select=generated_by&user_id=eq.${s5.id ?? s5.user?.id}`, {
    headers: { apikey: secret.anonKey, Authorization: `Bearer ${token}` },
  }).then(r => r.json());
  assert(back?.[0]?.generated_by === 'gemini', `rad etilgan yozuv qiymatni buzdi: ${JSON.stringify(back)}`);

  return `default=rules, gemini=200, „AI“=${bad.status}`;
});

// ---------------------------------------------------------------- Owner konsoli
// `owner_console` — super_admin'dan ham toraytirgan daraja. Bu yerda hem
// funktsiyaning ozini RLS'dan tashqarida ishlashi, hem ro'yxat (allowlist)
// tekshiruvi tekshiriladi.
await check('owner_console: super_admin kiradi, admin/anon kirmaydi', async () => {
  const { data: own, error } = await userClient.rpc('admin_can', { p_action: 'owner_console' });
  assert(!error && own === true, `super_admin uchun rad etildi: ${error?.message ?? own}`);

  // Anon so'rov to'g'ridan-to'g'ri fetch bilan: `client('anon')` oldingi
  // signUp'dan keyin sessiyali bo'lib qoladi (Node'da store bo'lishiladi).
  const callAs = async (token, fn, body) => {
    const res = await fetch(`${BASE}/rest/v1/rpc/${fn}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: secret.anonKey, Authorization: `Bearer ${token}` },
      body: JSON.stringify(body ?? {}),
    });
    return { status: res.status, data: await res.json().catch(() => null) };
  };
  const anonCan = await callAs(secret.anonKey, 'admin_can', { p_action: 'owner_console' });
  assert(anonCan.status === 200 && anonCan.data === false, `anon owner_console=${JSON.stringify(anonCan)}`);

  // Oddiy admin (super_admin emas) ham kirolmaydi — konsol egaga tegishli.
  const plain = await fetch(`${BASE}/auth/v1/signup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: secret.anonKey },
    body: JSON.stringify({
      email: `selftest-owner-admin-${Date.now()}@example.uz`,
      password,
      data: { full_name: 'Selftest admini' },
    }),
  }).then(r => r.json());
  assert(plain.access_token, `admin hisob ochilmadi: ${JSON.stringify(plain).slice(0, 120)}`);
  const { error: grantErr } = await service
    .from('user_roles')
    .insert({ user_id: plain.id ?? plain.user?.id, role: 'admin' });
  assert(!grantErr, grantErr?.message);

  const asAdmin = await callAs(plain.access_token, 'admin_can', { p_action: 'owner_console' });
  assert(asAdmin.data === false, `oddiy admin owner_console=${JSON.stringify(asAdmin.data)}`);
  const adminTables = await callAs(plain.access_token, 'owner_tables', {});
  assert(adminTables.status >= 400, `oddiy admin owner_tables ${adminTables.status} oldi`);

  const anonTables = await callAs(secret.anonKey, 'owner_tables', {});
  assert(anonTables.status >= 400, `anon owner_tables ${anonTables.status} — require_admin ishlamadi`);
  return 'super_admin=true, anon/oddiy admin=false, owner_tables rad etildi';
});

await check('owner_tables: public jadvallari va asosiy kalitlari', async () => {
  const { data, error } = await userClient.rpc('owner_tables');
  assert(!error, error?.message);
  assert(Array.isArray(data) && data.length > 40, `jadval soni ${data?.length}`);
  const cert = data.find(t => t.table === 'certificates');
  assert(cert?.pk === 'id', `certificates pk: ${JSON.stringify(cert)}`);
  const settings = data.find(t => t.table === 'platform_settings');
  assert(settings?.pk === 'key', `platform_settings pk: ${JSON.stringify(settings)}`);
  return `${data.length} jadval / certificates=${cert.rows} qator`;
});

await check('owner_browse: qatorlar, ustunlar va matn filtri', async () => {
  const { data, error } = await userClient.rpc('owner_browse', {
    p_table: 'platform_settings', p_q: null, p_order: 'key', p_desc: false, p_limit: 50, p_offset: 0,
  });
  assert(!error, error?.message);
  assert(data.columns.includes('value') && data.columns.includes('key'), `ustunlar: ${data.columns}`);
  assert(data.rows.length >= 4, `platform_settings qatorlari: ${data.rows.length}`);
  assert(data.total === data.rows.length, `total=${data.total} rows=${data.rows.length}`);

  const key = data.rows[0].key;
  const found = await userClient.rpc('owner_browse', {
    p_table: 'platform_settings', p_q: key, p_order: 'key', p_desc: false, p_limit: 10, p_offset: 0,
  });
  assert(!found.error, found.error?.message);
  assert(found.data.rows.some(r => r.key === key), `filter „${key}“ topmadi (${found.data.rows.length} qator)`);

  const bad = await userClient.rpc('owner_browse', { p_table: 'pg_authid' });
  assert(bad.error, 'notegid jadval oʻqildi — tekshiruv yoʻq');
  return `${data.rows.length} qator, filtr ${found.data.rows.length} qator, „pg_authid“=${bad.error.message.slice(0, 28)}`;
});

await check('owner_insert → owner_set_field → owner_delete (RLS dan tashqarida)', async () => {
  const testKey = 'selftest_owner_key';
  await service.from('platform_settings').delete().eq('key', testKey);

  const { data: inserted, error: insErr } = await userClient.rpc('owner_insert_row', {
    p_table: 'platform_settings',
    p_values: { key: testKey, value: { n: 1 }, description: 'boshlangʻich', is_public: false },
  });
  assert(!insErr, insErr?.message);
  assert(inserted?.key === testKey, `qaytmadi: ${JSON.stringify(inserted)}`);
  assert(inserted?.updated_at, 'default updated_at tushdi — ustun roʻyxati notoʻgʻri');

  const { data: edited, error: setErr } = await userClient.rpc('owner_set_field', {
    p_table: 'platform_settings', p_id: testKey, p_field: 'description', p_value: 'tahrirlangan',
  });
  assert(!setErr, setErr?.message);
  assert(edited?.description === 'tahrirlangan', `tahrir qaytmadi: ${JSON.stringify(edited)}`);
  assert(edited?.value?.n === 1, 'boshqa ustun buzildi');

  const pkGuard = await userClient.rpc('owner_set_field', {
    p_table: 'platform_settings', p_id: testKey, p_field: 'key', p_value: 'boshqa',
  });
  assert(pkGuard.error, 'asosiy kalit tahrirlandi!');

  const typeGuard = await userClient.rpc('owner_set_field', {
    p_table: 'platform_settings', p_id: testKey, p_field: 'is_public', p_value: 'yolgʻon',
  });
  assert(typeGuard.error, `notoʻgʻri tur qabul boʻldi: ${JSON.stringify(typeGuard.data)}`);

  const { error: delErr } = await userClient.rpc('owner_delete_row', { p_table: 'platform_settings', p_id: testKey });
  assert(!delErr, delErr?.message);
  const left = await service.from('platform_settings').select('key').eq('key', testKey);
  assert((left.data ?? []).length === 0, 'qator oʻchmadi');

  const { data: log } = await service
    .from('activity_logs')
    .select('action, entity_type')
    .eq('entity_type', 'platform_settings')
    .order('created_at', { ascending: false });
  const actions = (log ?? []).map(l => l.action);
  assert(actions.includes('owner_write') && actions.includes('owner_insert') && actions.includes('owner_delete'),
    `jurnalda yozuvlar yoʻq: ${actions.join(',')}`);
  return 'yozildi/tahrirlandi/oʻchirildi + 3 xil jurnal yozuvi';
});

await check('owner_delete_row: hisob va rol jadvallari himoyalangan', async () => {
  const { error } = await userClient.rpc('owner_delete_row', { p_table: 'profiles', p_id: userId });
  assert(error, 'profiles qatori oʻchirildi!');
  const roles = await userClient.rpc('owner_delete_row', { p_table: 'user_roles', p_id: '00000000-0000-0000-0000-000000000000' });
  assert(roles.error, 'user_roles qatori oʻchirildi!');
  return error.message.slice(0, 48);
});

await check('owner roʻyxati: oʻzini chiqarib boʻlmaydi, boʻsh massiv = hamma super_admin', async () => {
  const { error: selfOut } = await userClient.rpc('owner_set_accounts', {
    p_accounts: ['00000000-0000-0000-0000-000000000001'],
  });
  assert(selfOut, 'oʻzini roʻyxatdan chiqardi — konsol yopilardi');

  const { error: badUuid } = await userClient.rpc('owner_set_accounts', { p_accounts: ['salom'] });
  assert(badUuid, 'UUID boʻlmagan yozuv qabul boʻldi');

  const { data: mine, error } = await userClient.rpc('owner_set_accounts', { p_accounts: [userId] });
  assert(!error && Array.isArray(mine) && mine.length === 1, error?.message);
  const can = await userClient.rpc('admin_can', { p_action: 'owner_console' });
  assert(can.data === true, 'oʻzi roʻyxatda boʻla turib kira olmadi');

  // Ro'yxatda bo'lmagan super_admin — service_role orqali yozib sinab ko'ramiz
  // (RPC o'zini chiqarishga yo'l qo'ymaydi, shuning uchun to'g'ridan-to'g'ri).
  await service.from('platform_settings')
    .upsert({ key: 'owner_console_accounts', value: ['00000000-0000-0000-0000-000000000002'] });
  const locked = await userClient.rpc('admin_can', { p_action: 'owner_console' });
  assert(locked.data === false, 'roʻyxatdagi boʻlmagan super_admin kira oldi');
  const blocked = await userClient.rpc('owner_tables');
  assert(blocked.error, 'roʻyxatdan tashqaridagi super_admin owner_tables chaqirdi');

  await service.from('platform_settings').delete().eq('key', 'owner_console_accounts');
  const open = await userClient.rpc('admin_can', { p_action: 'owner_console' });
  assert(open.data === true, 'boʻsh roʻyxatda kira olmadi');
  const got = await userClient.rpc('owner_get_accounts');
  assert(Array.isArray(got.data) && got.data.length === 0, JSON.stringify(got.data));
  return 'oʻzini chiqarish=rad, boshqa roʻyxat=kira olmaydi, boʻsh=hamma super_admin';
});

const failed = results.filter(r => r[0] === 'FAIL');
// Tekshiruv qoldiqlarini bazada qoldirmaymiz: kurs va foydalanuvchi o'chiriladi
// (courses → course_modules → lessons kaskad orqali ketadi).
try {
  if (createdCourseId) await service.from('courses').delete().eq('id', createdCourseId);
  if (secondUserId) {
    await fetch(`${BASE}/auth/v1/admin/users/${secondUserId}`, {
      method: 'DELETE',
      headers: { apikey: secret.serviceRoleKey, Authorization: `Bearer ${secret.serviceRoleKey}` },
    });
  }
  await fetch(`${BASE}/auth/v1/admin/users/${userId}`, {
    method: 'DELETE',
    headers: { apikey: secret.serviceRoleKey, Authorization: `Bearer ${secret.serviceRoleKey}` },
  });
  if (shapeUserId) {
    await fetch(`${BASE}/auth/v1/admin/users/${shapeUserId}`, {
      method: 'DELETE',
      headers: { apikey: secret.serviceRoleKey, Authorization: `Bearer ${secret.serviceRoleKey}` },
    });
  }
} catch {
  /* tozalash ixtiyoriy — natijaga ta'sir qilmaydi */
}
// Har bir qoʻshimcha hisob (trust/buyer/watch/cert/shape) shu belgi bilan
// ochiladi — ularni ham qoldirmaymiz, aks holda lokal baza shishib boradi.
try {
  const adminHeaders = { apikey: secret.serviceRoleKey, Authorization: `Bearer ${secret.serviceRoleKey}` };
  const { users = [] } = await fetch(`${BASE}/auth/v1/admin/users?per_page=200`, { headers: adminHeaders }).then(r => r.json());
  for (const u of users.filter(x => String(x.email).startsWith('selftest-'))) {
    await fetch(`${BASE}/auth/v1/admin/users/${u.id}`, { method: 'DELETE', headers: adminHeaders });
  }
} catch {
  /* tozalash ixtiyoriy — natijaga ta'sir qilmaydi */
}
console.log('');
for (const [status, name, detail] of results) {
  console.log(`${status === 'ok' ? ' ✓' : ' ✗'} ${name}${detail ? ` — ${detail}` : ''}`);
}
console.log(`\n${results.length - failed.length}/${results.length} test oʻtdi`);
process.exit(failed.length ? 1 : 0);
