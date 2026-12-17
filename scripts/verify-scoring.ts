/**
 * Dvigatelni tekshirish: `npm run verify:scoring`
 *
 * Test frameworki yo'q, shuning uchun bu skript asosiy xatti-harakatlarni
 * tekshiradi va natijalarni chop etadi: deterministiklik, farqlash qobiliyati
 * (har xil profil har xil top-kasb berishi), chegaraviy holatlar.
 */
import {
  assessmentQuestions,
  CAREER_DOMAIN_AFFINITY,
  CAREER_NAMES,
  CORE_QUESTIONS,
  orderedQuestions,
  RIASEC_DOMAINS,
} from '../src/data/assessmentBank';
import type { DomainCode } from '../src/data/assessmentBank';
import { scoreAssessment, toResultPayload } from '../src/lib/assessmentScoring';
import type { AnswerMap } from '../src/lib/assessmentScoring';
import {
  branchIssues,
  branchOrderIssues,
  hiddenQuestionCount,
  isQuestionVisible,
  visibleQuestions,
} from '../src/lib/adaptiveBank';

const QUESTIONS = orderedQuestions();

/** Berilgan omilga maksimal ball yig'uvchi "namunaviy" javoblar to'plami. */
function buildProfile(target: DomainCode): AnswerMap {
  const answers: AnswerMap = {};
  for (const q of QUESTIONS) {
    if (q.type === 'slider') {
      if (q.scale?.effect && (q.scale.effect.domains?.[target] ?? 0) > 0) {
        answers[q.code] = q.scale.max;
      } else if (q.scale) {
        answers[q.code] = (q.scale.min + q.scale.max) / 2;
      }
      continue;
    }
    const limit = q.type === 'multi_select' ? (q.maxSelect ?? q.options.length) : 1;
    const ranked = [...q.options]
      .map(o => ({ key: o.key, weight: o.domains?.[target] ?? 0 }))
      .sort((a, b) => b.weight - a.weight)
      .slice(0, limit)
      .filter(o => o.weight > 0);
    if (ranked.length > 0) answers[q.code] = ranked.map(o => o.key);
  }
  return answers;
}

let failures = 0;
function check(label: string, condition: boolean, detail = ''): void {
  const mark = condition ? 'OK  ' : 'FAIL';
  if (!condition) failures += 1;
  console.log(`[${mark}] ${label}${detail ? ` — ${detail}` : ''}`);
}

const domains = Object.keys(RIASEC_DOMAINS) as DomainCode[];
const profiles = domains.map(code => ({ code, result: scoreAssessment(buildProfile(code)) }));

console.log('=== 1. Deterministiklik ===');
for (const code of domains) {
  const a = JSON.stringify(scoreAssessment(buildProfile(code)).careers);
  const b = JSON.stringify(scoreAssessment(buildProfile(code)).careers);
  check(`${code} profili ikki marta bir xil natija berdi`, a === b);
}
const empty = scoreAssessment({});
check(
  "Bo'sh javoblar holatida kasblar 0% va og'irlik yo'q",
  empty.careers.every(c => c.score === 0) && empty.answeredCount === 0,
  `top=${empty.careers[0]?.score}%`,
);

console.log('\n=== 2. Profillar farqlanadi ===');
const topByProfile = profiles.map(p => ({
  domain: p.code,
  domainLabel: RIASEC_DOMAINS[p.code].nameUz,
  topCareer: p.result.careers[0]?.name ?? '—',
  topScore: p.result.careers[0]?.score ?? 0,
  secondCareer: p.result.careers[1]?.name ?? '—',
  spread: (p.result.careers[0]?.score ?? 0) - (p.result.careers[p.result.careers.length - 1]?.score ?? 0),
  riasec: p.result.riasecCode.join(''),
  answered: `${p.result.answeredCount}/${p.result.totalQuestions}`,
}));
for (const row of topByProfile) {
  console.log(
    `${row.domain} (${row.domainLabel}): ${row.riasec} → ${row.topCareer} ${row.topScore}% · ` +
    `2-o'rin: ${row.secondCareer} · farq ${row.spread} ball · javoblar ${row.answered}`,
  );
}
const uniqueTops = new Set(topByProfile.map(r => r.topCareer));
check(
  'Har xil omil profillari kamida 4 xil top-kasb beradi',
  uniqueTops.size >= 4,
  `noyob top-kasblar: ${[...uniqueTops].join(', ')}`,
);
for (const row of topByProfile) {
  check(`${row.domain} profilida yetakchi omil ${row.domain}`, row.riasec.startsWith(row.domain), row.riasec);
}
check(
  'Profillar oralig\'ida kamida bitta kasb 60% dan yuqori',
  topByProfile.some(r => r.topScore >= 60),
  `maks ${Math.max(...topByProfile.map(r => r.topScore))}%`,
);

console.log('\n=== 3. Qisman javob ===');
const fullProfile = buildProfile('I');
const partial = Object.fromEntries(Object.entries(fullProfile).slice(0, 6)) as AnswerMap;
const partialResult = scoreAssessment(partial);
check(
  'Kam javob berilganda ogohlantirish chiqadi',
  partialResult.notes.length > 0,
  partialResult.notes[0] ?? '',
);
check(
  'Kam javobda ham kasb ballari 0..100 oralig\'ida',
  partialResult.careers.every(c => c.score >= 0 && c.score <= 100),
);

console.log('\n=== 4. Izohlar haqiqiy javoblarga tayanadi ===');
const sci = profiles.find(p => p.code === 'I')!;
const best = sci.result.careers[0];
check(
  'Top-kasb izohi kamida bitta tasdiqli javobga havola qiladi',
  best.reasons.length > 0 && best.evidence.length > 0,
  `${CAREER_NAMES[best.slug]}: ${best.reasons[0] ?? ''}`,
);
check(
  'Saralash tartib kamayuvchi',
  sci.result.careers.every((c, i) => i === 0 || sci.result.careers[i - 1].score >= c.score),
);

console.log('\n=== 5. Payload shakli ===');
const payload = toResultPayload(sci.result);
// Kasblar soni statik katalog bilan bog'langan: katalog o'sganda tekshiruv
// ham shu sondi kutadi (11 deb qotirib qo'yish yangi kasblarda yiqilardi).
const CAREER_COUNT = Object.keys(CAREER_NAMES).length;
check(
  `Payloadda har bir kasb uchun ball bor (${CAREER_COUNT} ta)`,
  Object.keys(payload.careers ?? {}).length === CAREER_COUNT ||
    Object.keys(payload.career_scores ?? {}).length === CAREER_COUNT,
  Object.keys(payload.career_scores ?? {}).length + ' ta',
);
check('Payload top_domains 3 ta omil', payload.top_domains.length === 3, payload.top_domains.join(''));

console.log('\n=== 6. Dalil, qamrov va ishonch hisobi ===');
check(
  'Tasdiqlovchi dalillar musbat, qarshi dalillar manfiy og\'irlikka ega',
  sci.result.careers.every(
    c => c.supporting.every(i => i.weight > 0) && c.against.every(i => i.weight < 0),
  ),
  `${sci.result.careers.filter(c => c.supporting.length).length}/${sci.result.careers.length} kasbda dalil bor`,
);
const bankCodes = new Map(QUESTIONS.map(q => [q.code, q]));
check(
  'Har bir dalil bankdagi haqiqiy savol va variantga tegishli',
  sci.result.careers.every(c =>
    [...c.supporting, ...c.against].every(i => {
      const q = bankCodes.get(i.code);
      if (!q) return false;
      if (q.type === 'slider') return q.options.length === 0;
      return q.options.some(o => o.label === i.label);
    }),
  ),
  `${sci.result.careers.reduce((n, c) => n + c.supporting.length + c.against.length, 0)} ta dalil`,
);
check(
  'Qamrov 0..1 oralig\'ida',
  sci.result.careers.every(c => c.coverage >= 0 && c.coverage <= 1),
  `top qamrov ${best.coverage}`,
);
check(
  'Ishonch darajasi ballga mos (≥70 yuqori, ≥45 o\'rtacha)',
  profiles.every(p => {
    const c = p.result.confidence;
    return (
      ['yuqori', "o'rtacha", 'past'].includes(c.level) && c.score >= 0 && c.score <= 100 &&
      Number.isInteger(c.score) &&
      (c.score >= 70 ? c.level === 'yuqori' : c.score >= 45 ? c.level === "o'rtacha" : c.level === 'past')
    );
  }),
  profiles.map(p => `${p.code}:${p.result.confidence.level}/${p.result.confidence.score}`).join(' '),
);
check(
  'Ishonch izohlari kamida 3 ta va ular sonlarga asoslanadi',
  sci.result.confidence.reasons.length >= 3 && sci.result.confidence.reasons.some(r => /\d/.test(r)),
  sci.result.confidence.reasons.join(' | ').slice(0, 120),
);
const nearTieProfile = profiles.map(p => p.result).find(r => r.careers.length > 1 && r.careers[0].score - r.careers[1].score < 5);
if (nearTieProfile) {
  check(
    'Farq 5 balldan kam bo\'lganda ishonch "yuqori" bo\'lmaydi',
    nearTieProfile.confidence.level !== 'yuqori',
    `gap=${nearTieProfile.careers[0].score - nearTieProfile.careers[1].score}, ${nearTieProfile.confidence.level} ${nearTieProfile.confidence.score}`,
  );
}
check(
  'Bo\'sh javobda ishonch past va sababi bor',
  empty.confidence.level === 'past' && empty.confidence.reasons.length > 0,
  `${empty.confidence.level} ${empty.confidence.score}`,
);

console.log('\n=== 7. Tekis javoblar — sun\'iy yuqori ishonch yo\'q ===');
/** Faqat albatta ko'rinadigan savollar: shoxlar javobga bog'liq, tekis
 *  holatda ularning bir qismi ochilmaydi — maxraj shu ro'yxat bo'ladi. */
const coreShown = visibleQuestions(QUESTIONS, {});
const flat: AnswerMap = {};
for (const q of coreShown) {
  if (q.type === 'slider') flat[q.code] = q.scale?.min ?? 0;
  else if (q.type === 'multi_select') flat[q.code] = [q.options[0].key];
  else flat[q.code] = q.options[0].key;
}
const flatResult = scoreAssessment(flat, coreShown);
/** Shoxlar ochilib ketgan holda ham tekis javob «yuqori» bo'lmasligi kerak. */
const flatAll: AnswerMap = {};
for (const q of QUESTIONS) {
  if (!isQuestionVisible(q, flatAll)) continue;
  if (q.type === 'slider') flatAll[q.code] = q.scale?.min ?? 0;
  else if (q.type === 'multi_select') flatAll[q.code] = [q.options[0].key];
  else flatAll[q.code] = q.options[0].key;
}
const flatShownAll = visibleQuestions(QUESTIONS, flatAll);
const flatRunResult = scoreAssessment(flatAll, flatShownAll);
check(
  'Shoxlar ochilganda ham tekis javob "yuqori" ishonch bermaydi',
  flatRunResult.confidence.level !== 'yuqori',
  `${flatRunResult.confidence.level} ${flatRunResult.confidence.score} · ${flatShownAll.length} ta savol`,
);
check(
  'Tekis javoblar "yuqori" ishonch bermaydi',
  flatResult.confidence.level !== 'yuqori',
  `${flatResult.confidence.level} ${flatResult.confidence.score} · top=${flatResult.careers[0].score}%`,
);
check(
  'Tekis javoblarda ham top-kasb 100% deb da\'vo qilinmaydi',
  flatResult.careers.every(c => c.score <= 99),
  `maks ${Math.max(...flatResult.careers.map(c => c.score))}%`,
);

console.log('\n=== 8. Raqobatchi bilan farq (contrast) ===');
const contrast = sci.result.contrast;
check(
  'Ikkita natija bo\'lsa contrast mavjud',
  Boolean(contrast) && contrast!.gap === best.score - sci.result.careers[1].score,
  contrast ? `${best.name} ↔ ${contrast.name}: ${contrast.gap}` : 'yo\'q',
);
check(
  'Contrast ro\'yxatlari kesishmaydi (faqat bittasini kuchaytirgan javoblar)',
  !contrast || contrast.onlyForTop.every(x => !contrast.onlyForRival.includes(x)),
  contrast ? `${contrast.onlyForTop.length}/${contrast.onlyForRival.length} ta` : '',
);
const bankTexts = new Set(QUESTIONS.map(q => q.text));
check(
  'Contrast yozmasi savol matni bilan boshlanadi («Ha» kabi yalangiz javob qolmaydi)',
  !contrast || (contrast.onlyForTop.length === 0 || bankTexts.has(contrast.onlyForTop[0].split(' → ')[0])),
  contrast?.onlyForTop[0] ?? '',
);

console.log('\n=== 9. Payloaddagi yangi maydonlar ===');
check(
  'Payload decision_confidence va career_contrast ni saqlaydi',
  Boolean(payload.decision_confidence?.level) && ('career_contrast' in payload) &&
    payload.answered_count === sci.result.answeredCount && payload.total_questions === sci.result.totalQuestions,
  JSON.stringify(payload.decision_confidence?.level) + ' · ' + payload.completeness,
);
check(
  'Har bir izoh dalil va qamrov bilan yuboriladi',
  payload.match_explanations.every(
    e => Array.isArray(e.supporting) && Array.isArray(e.against) && Array.isArray(e.counter_reasons) &&
      typeof e.coverage === 'number',
  ),
  `${payload.match_explanations.length} ta yozuv`,
);

console.log('\n=== 10. Adaptiv shoxlanish ===');
/** Haqiqiy test yugurishi: savol faqat ochilganda javoblanadi. */
function simulateRun(target: DomainCode): AnswerMap {
  const answers: AnswerMap = {};
  for (const q of QUESTIONS) {
    if (!isQuestionVisible(q, answers)) continue;
    if (q.type === 'slider') {
      if (q.scale?.effect && (q.scale.effect.domains?.[target] ?? 0) > 0) answers[q.code] = q.scale.max;
      else if (q.scale) answers[q.code] = (q.scale.min + q.scale.max) / 2;
      continue;
    }
    const limit = q.type === 'multi_select' ? (q.maxSelect ?? q.options.length) : 1;
    const ranked = [...q.options]
      .map(o => ({ key: o.key, weight: o.domains?.[target] ?? 0 }))
      .sort((a, b) => b.weight - a.weight)
      .slice(0, limit)
      .filter(o => o.weight > 0);
    if (ranked.length > 0) answers[q.code] = ranked.map(o => o.key);
  }
  return answers;
}

const structureIssues = branchIssues(QUESTIONS);
check(
  'Shox shartlari sinchi (trigger va variant kalitlari bankda mavjud)',
  structureIssues.length === 0,
  structureIssues.slice(0, 3).join(' | ') || `${QUESTIONS.filter(q => q.followUp?.length).length} ta shox`,
);
const orderIssues = branchOrderIssues(QUESTIONS);
check('Har bir shox o‘z trigger savolidan keyin turadi', orderIssues.length === 0, orderIssues.slice(0, 3).join(' | '));
check(
  'Javobsiz holatda faqat asosiy savollar ko‘rinadi',
  visibleQuestions(QUESTIONS, {}).length === CORE_QUESTIONS,
  `${visibleQuestions(QUESTIONS, {}).length}/${QUESTIONS.length}`,
);
check(
  'Yashirin shoxlar soni hisoblangan savollarga teng',
  hiddenQuestionCount(QUESTIONS, {}) === QUESTIONS.length - CORE_QUESTIONS,
);
check(
  '«Dastur yozish» javobi texnologiya shoxini ochadi, rassomlik shoxini emas',
  isQuestionVisible(bankCodes.get('INT-13')!, { 'INT-07': ['coding'] }) &&
    !isQuestionVisible(bankCodes.get('INT-14')!, { 'INT-07': ['coding'] }),
);
check(
  '«Chizish» javobi dizayn shoxini ochadi, dasturlash shoxini emas',
  isQuestionVisible(bankCodes.get('INT-14')!, { 'INT-07': ['drawing'] }) &&
    !isQuestionVisible(bankCodes.get('INT-13')!, { 'INT-07': ['drawing'] }),
);
check(
  'Bir shox bitta savolga emas, bir nechta yo‘nalishga bog‘lanadi (OR)',
  isQuestionVisible(bankCodes.get('INT-15')!, { 'INT-07': ['helping'] }) &&
    isQuestionVisible(bankCodes.get('INT-15')!, { 'INT-08': ['psychology'] }) &&
    !isQuestionVisible(bankCodes.get('INT-15')!, { 'INT-07': ['sport'] }),
);
check(
  'Slider sharti ishlaydi: til darajasi 4 → maqsad shoxi, 2 → yo‘q',
  isQuestionVisible(bankCodes.get('GOA-07')!, { 'SKI-08': 4 }) &&
    !isQuestionVisible(bankCodes.get('GOA-07')!, { 'SKI-08': 2 }),
);

const runs = domains.map(code => {
  const answers = simulateRun(code);
  const shown = visibleQuestions(QUESTIONS, answers);
  return { code, answers, shown, result: scoreAssessment(answers, shown) };
});
check(
  'Simulyatsiyada ochilgan savollar asosiy bankdan kam emas, butun bankdan ko‘p emas',
  runs.every(r => r.shown.length >= CORE_QUESTIONS && r.shown.length <= QUESTIONS.length),
  runs.map(r => `${r.code}:${r.shown.length}`).join(' '),
);
check(
  'Kamida bitta yo‘nalish shox savollarni ochadi',
  runs.some(r => r.shown.length > CORE_QUESTIONS),
  `maks ${Math.max(...runs.map(r => r.shown.length))} ta`,
);
check(
  'Hisoblangan savollar soni ko‘ringan ro‘yxatga teng (yashirinlar maxrajga kirmaydi)',
  runs.every(r => r.result.totalQuestions === r.shown.length && r.result.answeredCount <= r.shown.length),
);
check(
  'Shoxlangan holatda qamrov 0..1 va ballar 0..99',
  runs.every(r => r.result.careers.every(c => c.coverage >= 0 && c.coverage <= 1 && c.score >= 0 && c.score <= 99)),
);
const hiddenOne = QUESTIONS.find(
  q => q.followUp?.length && !isQuestionVisible(q, runs[0].answers) && q.options.length > 0,
);
if (hiddenOne) {
  const scoped = JSON.stringify(scoreAssessment(runs[0].answers, runs[0].shown).careers);
  const leaked = { ...runs[0].answers, [hiddenOne.code]: [hiddenOne.options[0].key] };
  const scopedAgain = JSON.stringify(scoreAssessment(leaked, visibleQuestions(QUESTIONS, leaked)).careers);
  check(
    'Ko‘rsatilmagan shoxga javob hisobga kirmaydi',
    scoped === scopedAgain,
    `${hiddenOne.code}`,
  );
} else {
  check('Ko‘rsatilmagan shox topildi (simulyatsiya qamrovi)', false, 'barcha shoxlar ochilib ketgan');
}

console.log('\n=== 11. Kasb aniqligi (qamrov, shakllar, tartib) ===');
type Slug = keyof typeof CAREER_NAMES;
const careerSlugs = Object.keys(CAREER_NAMES) as Slug[];
const shapes = careerSlugs.map(slug =>
  [slug, domains.map(code => CAREER_DOMAIN_AFFINITY[slug]?.[code] ?? 0).join(':')] as const,
);
const shapeSeen = new Map<string, string>();
const dupShapes: string[] = [];
for (const [slug, key] of shapes) {
  if (shapeSeen.has(key)) dupShapes.push(`${shapeSeen.get(key)} = ${slug}`);
  else shapeSeen.set(key, slug);
}
check(
  'Har bir kasbning RIASEC vektori noyob (tenglik alphabetic nomga tushmaydi)',
  dupShapes.length === 0,
  dupShapes.join('; '),
);
const baseQuestions = assessmentQuestions.filter(q => !q.followUp?.length);
const coreCareerMax = (slug: Slug): number =>
  baseQuestions.reduce((sum, q) => {
    if (q.type === 'slider') return sum + Math.max(0, q.scale?.effect?.careers?.[slug] ?? 0);
    const limit = q.type === 'multi_select' ? (q.maxSelect ?? q.options.length) : 1;
    return (
      sum +
      q.options
        .map(o => o.careers?.[slug] ?? 0)
        .sort((a, b) => b - a)
        .slice(0, limit)
        .reduce((a, b) => a + Math.max(0, b), 0)
    );
  }, 0);
const blind = careerSlugs.filter(slug => coreCareerMax(slug) === 0);
check(
  'Har bir kasb shoxlanmagan asosiy savollarda ham bevosita dalil yig‘a oladi',
  blind.length === 0,
  blind.join(', '),
);
for (const { code, result } of profiles) {
  const bestMeasured = result.careers
    .filter(c => c.directScore !== null)
    .reduce((m, c) => Math.max(m, c.score), 0);
  const speculative = result.careers.filter(c => c.directScore === null);
  check(
    `${code}: dalilsiz kasb o‘lchangan yetakchini ortda qoldirmaydi`,
    bestMeasured < 40 || speculative.every(c => c.score <= bestMeasured),
    `o‘lchangan=${bestMeasured}, dalilsiz=${speculative.reduce((m, c) => Math.max(m, c.score), 0)}`,
  );
}
const leadSpec = profiles.filter(p => p.result.careers[0]?.directScore === null);
check(
  'Namunaviy profillarning yetakchi kasbi bevosita dalilga tayanadi',
  leadSpec.length === 0,
  leadSpec.map(p => p.code).join(', '),
);
/** Kasbga yo'naltirilgan «eng ixlosli» javoblar: har bir savolda shu kasbga
 *  eng katta og'irlik beradigan variant tanlanadi. Real o'quvchi bundan
 *  kuchliroq signal bera olmaydi — demak #1 shu kasb bo'lishi shart. */
function devotedAnswers(target: Slug): AnswerMap {
  const answers: AnswerMap = {};
  for (let pass = 0; pass < 2; pass++) {
    for (const q of visibleQuestions(QUESTIONS, answers)) {
      if (q.type === 'slider') {
        const eff = q.scale?.effect;
        const range = q.scale!;
        answers[q.code] =
          eff && (eff.careers?.[target] ?? 0) > 0 ? range.max : Math.round((range.min + range.max) / 2);
        continue;
      }
      const limit = q.type === 'multi_select' ? (q.maxSelect ?? q.options.length) : 1;
      const picked = [...q.options]
        .map(o => ({ key: o.key, w: o.careers?.[target] ?? 0 }))
        .sort((a, b) => b.w - a.w)
        .slice(0, limit)
        .filter(o => o.w > 0);
      if (picked.length) answers[q.code] = picked.map(o => o.key);
    }
  }
  return answers;
}
const misranked = careerSlugs.filter(slug => {
  const answers = devotedAnswers(slug);
  const ranked = scoreAssessment(answers, visibleQuestions(QUESTIONS, answers)).careers;
  return ranked[0]?.slug !== slug;
});
check(
  'Kasbga qaratilgan javobda o‘sha kasb birinchi chiqadi (birodar kasblar bilan almashtirmaydi)',
  misranked.length === 0,
  misranked.length ? `chala: ${misranked.join(', ')}` : `${careerSlugs.length}/${careerSlugs.length} kasb`,
);
const payloadWide = toResultPayload(sci.result);check(
  'Saqlangan izohlar soni ko‘rsatiladigan ro‘yxatni qamrab oladi',
  payloadWide.match_explanations.length >= 10,
  `${payloadWide.match_explanations.length} yozuv`,
);

console.log(failures === 0 ? '\nBarcha tekshiruvlar o\'tdi.' : `\n${failures} ta tekshiruv muvaffaqiyatsiz.`);
process.exit(failures === 0 ? 0 : 1);
