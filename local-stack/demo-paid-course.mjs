/**
 * Lokal demo bazasiga pullik kurs qoʻshadi — xarid oqimini brauzerda sinash
 * uchun (niyat → `pending` → admin tasdiqi → darslar ochiladi).
 *
 * Ishga tushirish: node local-stack/demo-paid-course.mjs
 * Bazada allaqachon shu nomli kurs boʻlsa biror narsa qilmaydi.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const HERE = dirname(fileURLToPath(import.meta.url));
const secret = JSON.parse(readFileSync(join(HERE, 'dev-secret.json'), 'utf8'));
const BASE = process.env.KELESHEK_STACK_URL ?? 'http://127.0.0.1:54321';
const HEADERS = {
  'Content-Type': 'application/json',
  apikey: secret.serviceRoleKey,
  Authorization: `Bearer ${secret.serviceRoleKey}`,
};

const TITLE = 'Oʻsimlik fiziologiyasi: amaliy tayyorgarlik';

const existing = await fetch(`${BASE}/rest/v1/courses?select=id,price&title=eq.${encodeURIComponent(TITLE)}`, {
  headers: HEADERS,
}).then(r => r.json());
if (existing.length) {
  console.log(`Kurs allaqachon bor: ${existing[0].id} — ${existing[0].price} soʻm`);
  process.exit(0);
}

const teachers = await fetch(`${BASE}/rest/v1/profiles?select=id,full_name&role=eq.teacher&limit=1`, {
  headers: HEADERS,
}).then(r => r.json());
if (!teachers.length) throw new Error('Demo ustoz topilmadi — avval ustoz hisobini yarating.');

const course = await post('courses?select=id,title', {
  teacher_id: teachers[0].id,
  title: TITLE,
  description:
    'Fiziologik jarayonlarni tajribada tekshirish: transpiratsiyani oʻlchash, floema orqali ' +
    'tashilish va sugʻorish rejasini tuzish. Barcha darslar tugasa sertifikat beriladi.',
  category: 'Biologiya',
  price: 250000,
  is_free: false,
  has_certificate: true,
  status: 'published',
  moderation_status: 'approved',
  published_at: new Date().toISOString(),
});

const module = await post('course_modules?select=id,title', {
  course_id: course.id,
  title: 'Suv va organik moddalar almashinuvi',
  order_index: 0,
});

const lessons = [
  {
    title: 'Transpiratsiya: barg orqali suv yoʻqotish',
    description: 'Stomata ishlashi, unga taʼsir etuvchi omillar va transpiratsiyani oʻlchash usuli.',
    is_preview: true,
    video_duration: 480,
    text_content:
      'Transpiratsiya — oʻsimlikning barg orqali suvni bugʻ holatida tashqariga chiqarishi. ' +
      'Ildiz soʻrgan suvning katta qismi aynan shu jarayon bilan ketadi, fotosintezga esa undan ' +
      'juda kichik boʻlagi sarflanadi.\n\n' +
      'Ikki yoʻl:\n' +
      '1. Stomatalar (barqdagi ogʻizchalar) orqali — barg yuzasining kichik qismini egallasa-da, ' +
      'suv yoʻqotishning asosiy qismi shu yerdan boʻladi. Qoʻriqchi hujayralar kaliy ionlarini ' +
      'yigʻib suvga toʻyinsa ogʻizcha ochiladi, suvsizlansa yopiladi.\n' +
      '2. Kutikula (barqning mumli qoplamasi) orqali — yopilmaydi, lekin hajmi kichik.\n\n' +
      'Taʼsir etuvchi omillar: yorugʻlik (stomatalarni ochadi), harorat, havo namligi, shamol va ' +
      'tuproqdagi suv zaxirasi. Shamol barg yuzasidagi nam qatlamni tarqatib yuboradi, shuning ' +
      'uchun transpiratsiya kuchayadi. Havo quruq, tuproq nam boʻlsa oqim eng yuqori boʻladi.\n\n' +
      'Oʻlchash: potometr bilan novdaning suv sarfini tarozi orqali kuzatish yoki uzilgan bargning ' +
      'maʼlum vaqtdagi massa yoʻqotishini solishtirish. Oʻsimlik 1 kg quruq modda hosil qilish uchun ' +
      '200–800 kg suv sarflaydi — bu transpiratsiya koeffitsienti deb ataladi va turlar boʻyicha farq qiladi.\n\n' +
      'Amaliy xulosa: sugʻorishni kun paytida emas, ertalab yoki kechqurun qilgan maʼqul — ' +
      'yuqori haroratda soʻrilgan suvning katta qismi bugʻlanib ketadi.',
  },
  {
    title: 'Floema: organik moddalarning tashilishi',
    description: 'Münchning bosim-oshishi nazariyasi, manba va ombor, poʻstloqni qirish tajribasi.',
    is_preview: false,
    video_duration: 660,
    text_content:
      'Fotosintezda hosil boʻlgan sakaroza bargdan ildiz, meva va urugʻga floema orqali tashiladi. ' +
      'Floema tirik, gʻovakli naylardan iborat; ularning yadrosi yoʻq, hayotini qoʻshni ' +
      'qoʻllab-quvvatlovchi hujayralar taʼminlaydi.\n\n' +
      'Münchning bosim-oshishi (mass-flow) nazariyasi (1930):\n' +
      '1. Manba — shakar ishlab chiqariladigan yoki zaxiradan chiqadigan joy (barg, ildizmeva).\n' +
      '2. Sakaroza faol transport bilan floemaga yuklanadi, shira konsentratsiyasi oshadi.\n' +
      '3. Osmos orqali suv kiradi va bosim koʻtariladi.\n' +
      '4. Ombor (ildiz, meva, urugʻ) shakarni isteʼmol qiladi yoki zaxiraga aylantiradi — bosim pasayadi.\n' +
      '5. Bosim farqi shirani manbadan omborga suradi; tezlik minutiga bir necha oʻn santimetr.\n\n' +
      'Dalil: poʻstloqning tor halqa boʻlib qirib tashlangan joyida bir necha kundan keyin shakar ' +
      'toʻplanadi va kesimning yuqori chekkasi shishadi — organik modda poʻstloqdagi floema orqali ' +
      'pasga ketishini buni koʻrsatadi. Suv esa yogʻoch qismidagi ksilema orqali koʻtariladi, ' +
      'shuning uchun halqa qilingan daraxt bir necha hafta davomida suv bilan taʼminlanib turadi.\n\n' +
      'Zaxira organlarida shakar kraxmalga aylantiriladi. Kraxmal osmos jihatidan faol emas: ' +
      'u holda suv kirishi toʻxtaydi va konsentratsiya farqi saqlanib qoladi — shu sababli ' +
      'kartoshka va ildizmevalar shakarni kraxmal koʻrinishida yigʻadi.',
  },
];

for (const [index, lesson] of lessons.entries()) {
  await post('lessons', { module_id: module.id, order_index: index, content_type: 'text', ...lesson }, 'minimal');
}

async function post(path, body, prefer = 'return=representation') {
  const res = await fetch(`${BASE}/rest/v1/${path}`, {
    method: 'POST',
    headers: { ...HEADERS, Prefer: prefer },
    body: JSON.stringify(body),
  });
  const text = await res.text();
  if (res.status >= 400) throw new Error(`${path} → ${res.status}: ${text.slice(0, 200)}`);
  const rows = prefer === 'minimal' ? [] : JSON.parse(text);
  return Array.isArray(rows) ? rows[0] : rows;
}

console.log(`${course.id} · ${course.title} · ${250000} soʻm · ustoz: ${teachers[0].full_name}`);
console.log(`Modul «${module.title}» — 1 ochiq (preview) + 1 yopiq dars`);
