/**
 * Dvigatelni tekshirish: `npm run verify:scoring`
 *
 * Test frameworki yo'q, shuning uchun bu skript asosiy xatti-harakatlarni
 * tekshiradi va natijalarni chop etadi: deterministiklik, farqlash qobiliyati
 * (har xil profil har xil top-kasb berishi), chegaraviy holatlar.
 */
import { orderedQuestions, RIASEC_DOMAINS, CAREER_NAMES } from '../src/data/assessmentBank';
import type { DomainCode } from '../src/data/assessmentBank';
import { scoreAssessment, toResultPayload } from '../src/lib/assessmentScoring';
import type { AnswerMap } from '../src/lib/assessmentScoring';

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
check(
  'Payloadda 11 ta kasb bali bor',
  Object.keys(payload.careers ?? {}).length === 11 || Object.keys(payload.career_scores ?? {}).length === 11,
  Object.keys(payload.career_scores ?? {}).length + ' ta',
);
check('Payload top_domains 3 ta omil', payload.top_domains.length === 3, payload.top_domains.join(''));

console.log(failures === 0 ? '\nBarcha tekshiruvlar o\'tdi.' : `\n${failures} ta tekshiruv muvaffaqiyatsiz.`);
process.exit(failures === 0 ? 0 : 1);
