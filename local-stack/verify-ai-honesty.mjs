// AI javoblarining halolligini tekshiradi: test yakunlanmagan holatda
// qoidali javob "test natijangiz bo'yicha" deb da'vo qilmasligi kerak.
import { readFileSync } from 'node:fs';

const BASE = 'http://127.0.0.1:54321';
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

await fetch(`${BASE}/auth/v1/admin/users/${created.user?.id ?? created.id}`, {
  method: 'DELETE',
  headers: { Authorization: `Bearer ${secret.serviceRoleKey}`, apikey: secret.serviceRoleKey },
});

console.log('\n' + (problems.length ? 'XATO: ' + problems.join('; ') : 'OK: javoblar halol, temp foydalanuvchi oʻchirildi'));
