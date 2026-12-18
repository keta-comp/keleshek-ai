/**
 * AI javobining TILI — jonli tekshiruv.
 *
 * Nega: `generate_report` bir necha hafta lang=kaa so'rovlarida o'zbekcha
 * javob qaytardi (promptdagi JSON sxema o'zbekcha edi — model formatni til
 * deb o'rgangan). Buni statik darvozalar ilg'ay olmaydi: tek yo'l — PROD
 * funksiyasini chaqirib, chiqqan matnning tilini o'lchash.
 *
 * Ishlatish:
 *   node scripts/verify-ai-language.mjs          # 3 til, ~6 chaqiruv
 * Ishonchlilik: provayder 503 bersa javob qoidali tahlilga tushadi — bunday
 * holda sinov «o'tkazib yuborildi» deb sanaladi (xato emas), chunki sabab
 * bizning promptda emas.
 */
import { readFileSync } from 'node:fs';

const BASE = process.env.KELESHEK_PROD_URL ?? 'https://phchdfuqshwkwkazqsgc.supabase.co';
const envFile = '.env.production';

function envValue(name) {
  if (process.env[name]) return process.env[name];
  try {
    const line = readFileSync(envFile, 'utf8')
      .split(/\r?\n/)
      .find(l => l.startsWith(`${name}=`));
    return line ? line.slice(name.length + 1).trim() : '';
  } catch {
    return '';
  }
}

const KEY = envValue('VITE_SUPABASE_ANON_KEY');
if (!KEY) {
  console.error(`${envFile} da VITE_SUPABASE_ANON_KEY topilmadi.`);
  process.exit(1);
}

/**
 * Har bir til uchun belgilar: `need` — shu tilga xos (kamida shuncha),
 * `ban` — o'zbek imlosiga xos belgilar (umuman chiqmasligi kerak). O'zbekcha
 * `oʻ/gʻ` yozuvidagi tutriq belgilari qaraqalpoq alifbosida yo'q — shuning
 * uchun barcha tillar uchun bir xil taqiq.
 */
const UZ_MARKS = /[\u02BB\u2018\u2019]/gu;
const LANGS = {
  kaa: { need: /[\u00E1\u0135\u01F5\u0144\u00F3\u00FA]/giu, ban: UZ_MARKS, min: 8 },
  ru: { need: /[\u0430-\u044F\u0451]/giu, ban: UZ_MARKS, min: 20 },
  en: { need: /\b(the|your|you|and)\b/gi, ban: UZ_MARKS, min: 4 },
};

const REPORT = {
  action: 'generate_report',
  topCareers: [
    { title: 'Dasturiy injiniring', score: 78, category: 'T', reasons: ["Yangi narsani o'rganishni yoqtirasiz"] },
    { title: "O'qituvchi", score: 61, category: 'S' },
  ],
  answers: [{ category: 'I', question: "Yangi narsani o'rganishdan zavqlanasiz", selectedOptions: ['Roziman'] }],
  report: {
    completeness: 0.9,
    answeredCount: 68,
    totalQuestions: 76,
    riasec: ['I', 'S', 'R'],
    domainScores: { I: 80, S: 70, R: 60, A: 45, E: 35, C: 40 },
    confidence: { level: "o'rtacha", score: 62 },
  },
};

async function ask(lang) {
  const res = await fetch(`${BASE}/functions/v1/ai-career-advice`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${KEY}`, apikey: KEY },
    body: JSON.stringify({ ...REPORT, lang }),
  });
  const body = await res.json().catch(() => ({}));
  return { status: res.status, source: body.source ?? 'noma\'lum', report: body.report ?? {} };
}

let failed = 0;
let skipped = 0;
for (const [lang, rule] of Object.entries(LANGS)) {
  let out;
  try {
    out = await ask(lang);
  } catch (err) {
    console.log(`${lang}: CHAQIRUV XATOSI — ${err.message}`);
    failed++;
    continue;
  }
  const text = [out.report.personality_summary, out.report.learning_style,
    ...(out.report.career_recommendations ?? []).map(c => c.explanation)].filter(Boolean).join(' ');
  const hits = (text.match(rule.need) || []).length;
  const banned = (text.match(rule.ban) || []).length;
  if (out.source !== 'gemini') {
    console.log(`${lang}: O'TKAZIB YUBORILD (${out.source}, provayder holati ${out.status}) — til baholanmadi`);
    skipped++;
    continue;
  }
  const ok = hits >= rule.min && banned === 0;
  if (!ok) failed++;
  console.log(
    `${lang}: ${ok ? 'OK' : 'XATO'} — noutsiy belgilar ${hits} (chegara ${rule.min}), ` +
      `asl til belgilari ${banned}\n    ${text.replace(/\s+/g, ' ').slice(0, 150)}`,
  );
}

console.log(
  `\nTil tekshiruvi: ${Object.keys(LANGS).length - failed - skipped} o'tdi, ${failed} xato, ${skipped} tashlab ketildi.`,
);
process.exitCode = failed ? 1 : 0;
