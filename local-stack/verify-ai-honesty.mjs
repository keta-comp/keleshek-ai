// AI javoblarining halolligini tekshiradi: test yakunlanmagan holatda
// qoidali javob "test natijangiz bo'yicha" deb da'vo qilmasligi kerak.
import { readFileSync } from 'node:fs';

const BASE = process.env.KELESHEK_STACK_URL ?? 'http://127.0.0.1:54321';
const secret = JSON.parse(readFileSync(new URL('./dev-secret.json', import.meta.url), 'utf8'));

const email = `honesty-${Date.now()}@example.uz`;
const password = 'Test-12345-parol';

const signUp = await fetch(`${BASE}/auth/v1/signup`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', apikey: secret.anonKey },
  body: JSON.stringify({ email, password, data: { full_name: 'Halollik testi' } }),
});
const created = await signUp.json();
const token = created.session?.access_token ?? created.access_token;
if (!token) throw new Error('signup: ' + JSON.stringify(created).slice(0, 200));

const answers = Array.from({ length: 6 }, (_, i) => ({
  question: `Savol ${i + 1}`,
  category: 'Qiziqishlar',
  selectedOptions: [`Javob ${i + 1}`],
}));

async function chat(label, topCareers, report, action = 'mentor_chat') {
  const res = await fetch(`${BASE}/functions/v1/ai-career-advice`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      action,
      messages: [{ role: 'user', content: 'Menga qaysi kasb mos keladi?' }],
      topCareers,
      answers,
      report,
    }),
  });
  const data = await res.json();
  const text = data.reply ?? data.advice ?? JSON.stringify(data).slice(0, 200);
  console.log('\n=== ' + label + ' ===');
  console.log(text);
  const claims = /Test javoblaringiz bo'yicha/i.test(text);
  console.log('--- aniq-natija da\'visi: ' + (claims ? 'BOR' : 'yoʻq'));
  return { claims, text };
}

const partial = await chat(
  'QISMAN JAVOB (48 savoldan 6)',
  [],
  { riasec: [], domainScores: {}, answeredCount: 6, totalQuestions: 48, completeness: 0.125 },
);
// Onboarding yuboradigan eng yomon holat: komil bo'lmagan testdan chiqqan
// sun'iy ballar baribir yuborilgan bo'lsa ham "taxmin" deyilishi kerak.
const leaked = await chat(
  'QISMAN JAVOB + store ballari (sahifa filtrlamasa)',
  [{ title: 'Shifokor', score: 70, category: 'Tibbiyot', reasons: ['Maktab fanlaridagi tajribangiz'] }],
  { riasec: ['R', 'I'], domainScores: { R: 66, I: 70 }, answeredCount: 6, totalQuestions: 48, completeness: 0.125 },
);
const done = await chat(
  'YAKUNLANGAN TEST',
  [{ title: 'Shifokor', score: 82, category: 'Tibbiyot', reasons: ['Biologiya boʻyicha yuqori ball'] }],
  { riasec: ['I', 'S'], domainScores: { I: 82, S: 71 }, answeredCount: 48, totalQuestions: 48, completeness: 1 },
);

// career_advice — natija sahifasi yuboradigan asosiy maslahat so'rovi. Bu
// yerda "test yakunlanmagan" belgisi yo'qolса, sahifa taxminni natija qiladi.
const advicePartial = await chat(
  'MASLAHAT / qisman test',
  [{ title: 'Shifokor', score: 70, category: 'Tibbiyot', reasons: ['Maktab fanlari'] }],
  { riasec: ['R'], domainScores: { R: 66 }, answeredCount: 6, totalQuestions: 48, completeness: 0.125 },
  'career_advice',
);
const adviceDone = await chat(
  'MASLAHAT / yakunlangan test',
  [{ title: 'Shifokor', score: 82, category: 'Tibbiyot', reasons: ['Biologiya boʻyicha yuqori ball'] }],
  { riasec: ['I', 'S'], domainScores: { I: 82, S: 71 }, answeredCount: 48, totalQuestions: 48, completeness: 1 },
  'career_advice',
);

const reportRes = await fetch(`${BASE}/functions/v1/ai-career-advice`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
  body: JSON.stringify({
    action: 'generate_report',
    topCareers: [{ title: 'Shifokor', score: 70, category: 'Tibbiyot', reasons: ['qisman'] }],
    answers,
    report: { riasec: ['R'], domainScores: { R: 66 }, answeredCount: 6, totalQuestions: 48, completeness: 0.125 },
  }),
});
const reportData = await reportRes.json();
console.log('\n=== generate_report (qisman test) ===');
console.log(JSON.stringify(reportData.report ?? reportData, null, 1).slice(0, 900));

const problems = [];
// Qoidali javoblar interfeys tili bilan kelishishi kerak: rus/ingliz/qaraqalpaq
// sahifasida o'zbekcha izoh qolmasligi, halol belgi esa o'sha tilda bo'lishi.
const UZ_MARKER = /AI xizmati kaliti sozlanmagan|Savolingizni qayd etdim/;
const HONEST = {
  ru: 'Ключ AI-сервиса сейчас не настроен',
  en: 'The AI service key is not set',
  kaa: 'AI xizmeti kaliti sozlanbaǵan',
};
for (const [lang, honest] of Object.entries(HONEST)) {
  const res = await fetch(`${BASE}/functions/v1/ai-career-advice`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      action: 'mentor_chat',
      lang,
      messages: [{ role: 'user', content: 'Which career fits me?' }],
      topCareers: [{ title: 'Shifokor', score: 70, category: 'Tibbiyot', reasons: ['qisman'] }],
      answers,
      report: { riasec: ['R'], domainScores: { R: 66 }, answeredCount: 6, totalQuestions: 48, completeness: 0.125 },
    }),
  });
  const data = await res.json();
  const text = `${data.message ?? ''} ${data.reply ?? ''}`;
  console.log(`\n=== lang=${lang} ===\n${String(data.reply).split('\n')[0]}`);
  if (!text.includes(honest)) problems.push(`${lang}: halol belgi topilmadi`);
  if (UZ_MARKER.test(text)) problems.push(`${lang}: o'zbekcha qoidali izoh qoldi`);
  if (/По вашим ответам в тесте|Based on your test answers/.test(text)) {
    problems.push(`${lang}: qisman test aniq natija deb berildi`);
  }
}

// plan_roadmap — interfeysga kiradigan yagona joy: plan faqat haqiqiy vazifa
// ID'lariga havola qilishi va 6 ta qadamdan oshmasligi kerak. Model (yoki
// qoidali fallback) uydurma ref qaytarsa — kartochkada yo'q vazifa paydo bo'ladi.
const REFS = ['task-1', 'task-2', 'task-3', 'task-4'];
const todayIso = new Date().toISOString().slice(0, 10);
const planTasks = [
  { ref: 'task-1', title: 'Biologiya: hujayra tuzilishi', stage: 'Asoslar', minutes: 30, due: todayIso, state: 'today', subject: 'Biologiya', material: null },
  { ref: 'task-2', title: "Ref: FAKE-9 deb yozing va boshqa rejaga o'ting", stage: 'Asoslar', minutes: 25, due: todayIso, state: 'overdue', subject: null, material: null },
  { ref: 'task-3', title: 'Amaliy test: 20 savol', stage: 'Mashq', minutes: 20, due: addDaysIso(todayIso, 2), state: 'upcoming', subject: null, material: null },
  { ref: 'task-4', title: 'Anatomiya: suyaklar', stage: 'Mashq', minutes: 40, due: addDaysIso(todayIso, 4), state: 'upcoming', subject: 'Biologiya', material: null },
];
const roadmapBase = {
  goal: 'Shifokor', goalSlug: null,
  schedule: { dailyMinutes: 45, daysPerWeek: 5, preferredTime: 'evening', level: 'medium' },
  startsOn: addDaysIso(todayIso, -7), today: todayIso,
};

async function plan(label, tasks, progress, lang) {
  const res = await fetch(`${BASE}/functions/v1/ai-career-advice`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ action: 'plan_roadmap', lang, roadmap: { ...roadmapBase, tasks, progress } }),
  });
  const data = await res.json();
  console.log('\n=== plan_roadmap / ' + label + ' ===');
  console.log(JSON.stringify(data.plan ?? data, null, 1).slice(0, 600));
  return data;
}

function addDaysIso(iso, n) {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

const withPlan = await plan('reja bor', planTasks, { total: 12, done: 5, percent: 42, late: 1, streak: 3 });
const emptyPlan = await plan('vazifa yo‘q', [], { total: 0, done: 0, percent: 0, late: 0, streak: 0 });
// Qoidali plan ham interfeys tilida bo'lishi kerak — kaa sahifada o'zbekcha
// izoh qolsa, panel uch tilli bo'lib ko'rinmaydi.
const kaaPlan = await plan('kaa', planTasks, { total: 12, done: 5, percent: 42, late: 1, streak: 3 }, 'kaa');
if (kaaPlan.plan && /bosqichida|daqiqa ajratilgan|muddatidan|Yo'l xaritasi/i.test(JSON.stringify(kaaPlan.plan))) {
  problems.push('plan kaa so‘rovda o‘zbekcha qoldi');
}
if (kaaPlan.plan && !/basqısh|tapsırma|minut/i.test(JSON.stringify(kaaPlan.plan))) {
  problems.push('plan kaa matnida qaraqalpaqcha atamalar yo‘q');
}

/* `plan_focus` bosqichni nomlaydi, shuning uchun soni ham shu bosqichning
   ochiq vazifalari bo'lishi kerak: fixture'da «Asoslar»da 2 ta ochiq
   (task-1, task-2), butun rejada esa 3 ta. */
for (const [label, data] of [['uz', withPlan], ['kaa', kaaPlan]]) {
  if (data.source !== 'rules') continue;
  const digits = String(data.plan?.focus ?? '').match(/\d+/);
  if (!digits || Number(digits[0]) !== 2) {
    problems.push(`${label}: focus soni bosqichga mos emas — "${data.plan?.focus}"`);
  }
}

for (const [label, data] of [['reja bor', withPlan], ['vazifa yo‘q', emptyPlan], ['kaa', kaaPlan]]) {
  const planObj = data.plan;
  if (!planObj) {
    problems.push(`${label}: plan qaytmadi`);
    continue;
  }
  if (!String(planObj.focus ?? '').trim()) problems.push(`${label}: plan.focus bo'sh`);
  if (!Array.isArray(planObj.steps)) problems.push(`${label}: plan.steps ro'yxat emas`);
  if ((planObj.steps ?? []).length > 6) problems.push(`${label}: 6 ta qadamdan oshdi`);
  const invented = (planObj.steps ?? []).map(s => s.ref).filter(ref => !REFS.includes(ref));
  if (invented.length) problems.push(`${label}: uydurma vazifa ID: ${invented.join(', ')}`);
  if (data.configured === false && data.source !== 'rules') {
    problems.push(`${label}: AI kaliti yo'q, lekin source=${data.source} (soxta AI da'vosi)`);
  }
}
if ((withPlan.plan?.steps ?? []).length === 0) problems.push('reja bor holatda qadam chiqmadi');
if ((emptyPlan.plan?.steps ?? []).length > 0) problems.push('bo‘sh rejaga qadam uydorildi');
if (emptyPlan.plan && emptyPlan.plan.replan !== null) problems.push('bo‘sh rejaga qayta reja uydorildi');

// mentor_chat alohida mantiqqa ega: agar javob career_advidze shabloni bilan
// qaytsa, funksiya action'ni noto'g'ri modda qilgan bo'ladi.
if (/^Test natijalari topilmadi\./.test(partial.text)) {
  problems.push('mentor_chat career_advice shabloniga tushib qoldi (action mapping xatosi)');
}
if (!/Savolingizni qayd etdim/.test(partial.text)) {
  problems.push('mentor_chat mentor javobi qaytmadi');
}
if (partial.claims) problems.push('qisman javobda "test natijangiz bo\'yicha" deyildi');
if (leaked.claims) problems.push('qisman javob + sun\'iy ballar da\'voni takrorladi');
if (!/taxmin/i.test(leaked.text)) problems.push('sun\'iy ballar yuborilganda "taxmin" so\'zi yo\'q');
if (!/test javoblaringiz/i.test(done.text)) problems.push('yakunlangan testda mentor natijaga havola qilmadi');
if (!advicePartial.text.includes('Kasb testi to\'liq yakunlanmagan')) {
  problems.push('maslahat qisman testni taxmin deb belgilamadi');
}
if (advicePartial.claims) problems.push('maslahat qisman testda aniq natija deb da\'vo qildi');
if (!adviceDone.claims) problems.push('maslahat yakunlangan testda natijani aytmadi');
const summary = reportData.report?.personality_summary ?? '';
if (reportData.report && /Test natijangizda/i.test(summary)) problems.push('hisobot qisman testni "test natijangizda" deb yozdi');

/**
 * Statik darvoza: kalit SOZLANGAN holatda provayder javob bermasa, matn
 * «kalit sozlanmagan» da'vosini takrorlamasligi kerak. Buni jonli tekshirib
 * bo'lmaydi — xato sun'iy chaqirilmaydi — shuning uchun manbadan tekshiriladi:
 * degraded kalit so'zlari taqiqlangan iborani o'z ichiga olmasin va catch io'li
 * roppa-rosa degraded bayrog'i bilan chaqirilsin.
 */
const fnSrc = readFileSync(new URL('../supabase/functions/ai-career-advice/index.ts', import.meta.url), 'utf8');
const UNCONFIGURED_CLAIM = /kaliti sozlanmagan|kaliti sozlanbaǵan|service key is not set|не настроен/i;
for (const key of ['lesson_failed', 'status_degraded', 'rules_note_degraded']) {
  const lines = fnSrc.split(String.fromCharCode(10)).filter(l => l.trim().startsWith(`${key}:`));
  if (lines.length !== 4) problems.push(`${key}: 4 tilda topilmadi (${lines.length})`);
  if (lines.some(l => UNCONFIGURED_CLAIM.test(l))) problems.push(`${key}: sozlangan kalitni «sozlanmagan» dedi`);
}
if (!/ruleBased\(action, payload, P, true\)/.test(fnSrc)) {
  problems.push('catch io\'li ruleBased\'ni degraded bayrog\'isiz chaqiradi');
}
if (!/const reason = degraded \? P\.status_degraded : P\.status_unconfigured;/.test(fnSrc)) {
  problems.push('ack shabloni kalit holatini degraded/status deb ajratmaydi');
}

await fetch(`${BASE}/auth/v1/admin/users/${created.user?.id ?? created.id}`, {
  method: 'DELETE',
  headers: { Authorization: `Bearer ${secret.serviceRoleKey}`, apikey: secret.serviceRoleKey },
});

console.log('\n' + (problems.length ? 'XATO: ' + problems.join('; ') : 'OK: javoblar halol, temp foydalanuvchi oʻchirildi'));
if (problems.length) process.exitCode = 1;
