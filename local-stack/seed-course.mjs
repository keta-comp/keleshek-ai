#!/usr/bin/env node
/**
 * Lokal baza uchun namuna kursi: courses → course_modules → lessons
 * (+ quiz_questions va ularning yopiq javob-kalitlari). Kurs haqiqiy ustoz
 * (Dilnoza Karimova) nomidan yoziladi, moderatsiya esa service_role orqali
 * tasdiqlanadi — shunda oʻquvchi katalog eshigidan oʻtib, darslarni koʻradi.
 *
 * Ishga tushirish: node local-stack/seed-course.mjs
 * Qayta ishlatiladi: bir xil sarlavhali kurs boʻlsa, eskisi oʻchirilib
 * yangisi yoziladi.
 */
import { readFileSync } from 'node:fs';

const secret = JSON.parse(readFileSync(new URL('./dev-secret.json', import.meta.url), 'utf8'));
const BASE = process.env.KELESHEK_STACK_URL ?? 'http://127.0.0.1:54321';
const TEACHER = { email: 'dilnoza2@example.test', password: 'keleshek-student-2026' };
const TITLE = 'Funksiyalar: 9-sinfdan abituriyentgacha';

const json = { 'Content-Type': 'application/json', apikey: secret.anonKey };
const SR = { 'Content-Type': 'application/json', apikey: secret.serviceRoleKey, Authorization: `Bearer ${secret.serviceRoleKey}` };

const rest = async (path, token, init = {}) => {
  const r = await fetch(`${BASE}/rest/v1/${path}`, {
    ...init,
    headers: { ...json, Authorization: `Bearer ${token}`, ...(init.headers ?? {}) },
  });
  const text = await r.text();
  const body = text ? JSON.parse(text) : null;
  if (r.status >= 400) throw new Error(`${init.method ?? 'GET'} ${path} → ${r.status} ${text.slice(0, 240)}`);
  return body;
};

const login = async () => {
  const r = await fetch(`${BASE}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: json,
    body: JSON.stringify(TEACHER),
  });
  const j = await r.json();
  if (!j.access_token) throw new Error(`ustoz kirishdi: ${JSON.stringify(j).slice(0, 200)}`);
  return j;
};

/** Kurs matni — faktlarga asoslangan, sun'iy «natija» da'vosi yo'q. */
const COURSE = {
  description:
    'Chiziqli va kvadratik funksiyalar: aniqlanish sohasi, qiymatlar to‘plami, grafik o‘zgarishlari va amaliy masalalar. Har bo‘limda qisqa test — javoblar serverda baholanadi.',
  category: 'Matematika',
  modules: [
    {
      title: 'Funksiya tushunchasi',
      description: 'Ta’rif, belgilashlar va aniqlanish sohasini topish.',
      lessons: [
        {
          title: 'Funksiya nima?',
          contentType: 'text',
          isPreview: true,
          text: [
            'Funksiya — har bir x qiymatiga bitta y qiymatini mos qo‘yadigan qoida. Aniqlanish sohasi — x uchun ruxsat etilgan barcha qiymatlar, qiymatlar to‘plami — hosil bo‘lgan y qiymatlari.',
            'Masalan: f(x) = 2x − 3 funksiyasi butun sonlar uchun aniqlangan, f(4) = 5. f(x) = 1/(x − 2) da esa x = 2 taqiqlanadi, chunki maxraj nolga aylanadi.',
            'Amaliy qism: formulani defterda yozib, uch qiymat hisoblang — x = −1, 0, 3. Keyingi darsda shu nuqtalarni grafikka qo‘yamiz.',
          ].join('\n\n'),
        },
        {
          title: 'Aniqlanish sohasini topish',
          contentType: 'quiz',
          text: 'Uch savol: kasr, ildiz va oddiy ifoda uchun aniqlanish sohasi.',
          questions: [
            {
              question: 'f(x) = √(x − 5) funksiyaning aniqlanish sohasi qaysi?',
              options: ['x ≤ 5', 'x ≥ 5', 'x ≠ 5', 'barcha haqiqiy sonlar'],
              correct: 'x ≥ 5',
            },
            {
              question: 'f(x) = 3/(x + 2) da x uchun qaysi qiymat taqiqlanadi?',
              options: ['x = 2', 'x = 0', 'x = −2', 'x = 3'],
              correct: 'x = −2',
            },
            {
              question: 'f(x) = 2x + 1 funksiyaning aniqlanish sohasi qaysi?',
              options: ['faqat natural sonlar', 'x > 0', 'x ≠ 1', 'barcha haqiqiy sonlar'],
              correct: 'barcha haqiqiy sonlar',
            },
          ],
        },
      ],
    },
    {
      title: 'Grafik o‘zgarishlari',
      description: 'Siljish, cho‘zilish va burchak koeffitsienti ta’siri.',
      lessons: [
        {
          title: 'Burchak koeffitsienti grafikni qanday o‘zgartiradi',
          contentType: 'text',
          isPreview: false,
          text: [
            'y = kx + b da k — grafikning qiyaligi. k > 0 bo‘lsa funksiya o‘sadi, k < 0 bo‘lsa kamayadi; |k| katta bo‘lsa chiziq tikroq bo‘ladi.',
            'b esa grafikni vertikal siljitadi: u chiziqli y o‘qini kesib o‘tgan nuqta. Masalan, y = 2x va y = 2x + 3 parallel, farqi — yuqoriga 3 birlik siljish.',
            'Amaliy qism: ikkala chiziqni bir koordinata tekisligida chizing va ular orasidagi masofani solishtiring.',
          ].join('\n\n'),
        },
        {
          title: 'Kvadratik funksiya: test',
          contentType: 'quiz',
          text: 'Parabola uchun cho‘qqi, yo‘nalish va o‘qlar bilan kesishish.',
          questions: [
            {
              question: 'y = (x − 3)² + 2 parabolasining eng kichik qiymati qaysi?',
              options: ['3', '0', '−2', '2'],
              correct: '2',
            },
            {
              question: 'y = −x² + 4 parabola qanday yo‘nalgan?',
              options: ['yuqoriga (shoxlari yuqoriga)', 'pastga (shoxlari pastga)', 'gorizontal', 'to‘g‘ri chiziq'],
              correct: 'pastga (shoxlari pastga)',
            },
            {
              question: 'y = x² − 9 grafigi x o‘qini qaysi nuqtalarda kesib o‘tadi?',
              options: ['x = 0 va x = 9', 'faqat x = 3', 'x = −3 va x = 3', 'kesib o‘tmaydi'],
              correct: 'x = −3 va x = 3',
            },
          ],
        },
      ],
    },
  ],
};

const main = async () => {
  const { access_token: T, user } = await login();

  const existing = await rest(`courses?select=id,title&teacher_id=eq.${user.id}&title=eq.${encodeURIComponent(TITLE)}`, T);
  if (existing.length) {
    await rest(`courses?id=eq.${existing[0].id}`, T, { method: 'DELETE', headers: { Authorization: `Bearer ${secret.serviceRoleKey}` } });
    console.log('eski namuna kurs oʻchirildi:', existing[0].id);
  }

  const [course] = await rest('courses', T, {
    method: 'POST',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify({
      teacher_id: user.id,
      title: TITLE,
      description: COURSE.description,
      category: COURSE.category,
      price: 0,
      is_free: true,
      has_certificate: true,
      status: 'published',
    }),
  });
  console.log('kurs:', course.id, '| moderatsiya:', course.moderation_status);

  // Moderatsiya eshigi — administrator qarori service_role orqali.
  const approved = await rest(`courses?id=eq.${course.id}`, null, {
    method: 'PATCH',
    headers: { ...SR, Authorization: `Bearer ${secret.serviceRoleKey}` },
    body: JSON.stringify({ moderation_status: 'approved', moderated_at: new Date().toISOString() }),
  });
  console.log('tasdiqlandi:', Array.isArray(approved) ? approved[0]?.moderation_status : approved);

  let lessonCount = 0;
  for (const [mi, mod] of COURSE.modules.entries()) {
    const [module] = await rest('course_modules', T, {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify({ course_id: course.id, title: mod.title, description: mod.description, order_index: mi }),
    });
    for (const [li, lesson] of mod.lessons.entries()) {
      const [row] = await rest('lessons', T, {
        method: 'POST',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify({
          module_id: module.id,
          title: lesson.title,
          description: lesson.text.slice(0, 180),
          content_type: lesson.contentType,
          text_content: lesson.text,
          order_index: li,
          is_preview: Boolean(lesson.isPreview),
          video_duration: 0,
        }),
      });
      lessonCount += 1;
      if (!lesson.questions) continue;
      for (const [qi, q] of lesson.questions.entries()) {
        const [question] = await rest('quiz_questions', T, {
          method: 'POST',
          headers: { Prefer: 'return=representation' },
          body: JSON.stringify({ lesson_id: row.id, question: q.question, options: q.options, order_index: qi }),
        });
        await rest('quiz_answer_keys', T, {
          method: 'POST',
          headers: { Prefer: 'return=representation' },
          body: JSON.stringify({ quiz_question_id: question.id, correct_answer: q.correct }),
        });
      }
      console.log(`test: ${lesson.title} → ${lesson.questions.length} savol`);
    }
    console.log(`modul: ${mod.title} → ${mod.lessons.length} dars`);
  }

  console.log(`\nTAYYOR  kurs=${course.id}  modullar=${COURSE.modules.length}  darslar=${lessonCount}`);
};

await main();
