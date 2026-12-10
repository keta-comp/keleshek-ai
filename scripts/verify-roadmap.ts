/**
 * Yo'l xaritasi dvigatelini tekshirish: `npm run verify:roadmap`
 *
 * Test frameworki yo'q — bu skript kasb bazasidagi barcha kartalar uchun
 * rejani quradi va qat'iy narsalarni tekshiradi: bosqich ketma-ketligi,
 * muddatlarning to'qnashmasligi, ixtiro qilingan «bajarilgan» holat yo'qligi,
 * deterministiklik va sinfga qarab muddat qisqarishi.
 */
import { orderedQuestions } from '../src/data/assessmentBank';
import { careers } from '../src/data/careers';
import { scoreAssessment, type AnswerMap } from '../src/lib/assessmentScoring';
import { buildRoadmapPlan } from '../src/lib/roadmapEngine';

const QUESTIONS = orderedQuestions();

/** Har savolga birinchi variant — barqaror, ixtirosiz kirish ma'lumoti. */
function defaultAnswers(): AnswerMap {
  const answers: AnswerMap = {};
  for (const q of QUESTIONS) {
    if (q.type === 'slider' && q.scale) answers[q.code] = (q.scale.min + q.scale.max) / 2;
    else if (q.options[0]) answers[q.code] = q.type === 'multi_select' ? [q.options[0].key] : q.options[0].key;
  }
  return answers;
}

let failures = 0;
function check(label: string, condition: boolean, detail = ''): void {
  if (!condition) failures += 1;
  console.log(`${condition ? 'OK  ' : 'FAIL'}  ${label}${detail ? ` — ${detail}` : ''}`);
}

const START = new Date('2026-12-10T00:00:00Z');
const answers = defaultAnswers();
const scoring = scoreAssessment(answers);
const TASK_TYPES = new Set(['general', 'course', 'exam', 'university', 'skill', 'project']);

/** `2026-12-10/2026-12-31` — ISO oraliq, tilga bog'liq emas. */
const TIMEFRAME_RE = /^\d{4}-\d{2}-\d{2}\/\d{4}-\d{2}-\d{2}$/;
function parseTimeframe(value: string): [Date, Date] {
  const [from, to] = value.split('/');
  return [new Date(`${from}T00:00:00Z`), new Date(`${to}T00:00:00Z`)];
}

check('Dvigatel natija qaytardi', scoring.careers.length > 0, `${scoring.careers.length} kasb baholandi`);

let allStructured = true;
let allContiguous = true;
let allTypesValid = true;
let allDatesInside = true;
let minSpan = Infinity;
let maxSpan = 0;

for (const career of careers) {
  const plan = buildRoadmapPlan({ career, scoring, grade: 10, startsOn: START });
  const stageCount = plan.stages.length;
  if (stageCount < 4) allStructured = false;
  if (plan.stages.some((s, i) => s.order_index !== i)) allStructured = false;
  if (plan.stages.some(s => s.tasks.length === 0)) allStructured = false;
  if (plan.stages.some(s => !TIMEFRAME_RE.test(s.timeframe))) allContiguous = false;

  let cursor = 0;
  for (const stage of plan.stages) {
    const [from, to] = parseTimeframe(stage.timeframe);
    const fromDay = Math.round((from.getTime() - START.getTime()) / 86_400_000);
    const toDay = Math.round((to.getTime() - START.getTime()) / 86_400_000);
    if (fromDay !== cursor || toDay <= fromDay) allContiguous = false;
    cursor = toDay;
    for (const task of stage.tasks) {
      if (!TASK_TYPES.has(task.task_type)) allTypesValid = false;
      if (task.dueInDays == null || task.dueInDays < fromDay || task.dueInDays > toDay) allDatesInside = false;
    }
    const span = toDay - fromDay;
    minSpan = Math.min(minSpan, span);
    maxSpan = Math.max(maxSpan, span);
  }

  const target = new Date(plan.targetDate).getTime();
  if (target <= START.getTime()) allContiguous = false;
}

check('Barcha kasb kartalari uchun kamida 4 bosqichli reja tuzildi', allStructured, `${careers.length} karta tekshirildi`);
check('Bosqich oynalari uzluksiz va ketma-ket', allContiguous, `eng qisqa ${minSpan} kun, eng uzun ${maxSpan} kun`);
check('Vazifa turlari schema CHECK ro\'yxatida', allTypesValid);
check('Har vazifa muddati o\'z bosqichi ichida', allDatesInside);

const sample = buildRoadmapPlan({ career: careers[0], scoring, grade: 10, startsOn: START });
const again = buildRoadmapPlan({ career: careers[0], scoring, grade: 10, startsOn: START });
check(
  'Deterministik: bir xil kirish — bir xil reja',
  JSON.stringify(sample) === JSON.stringify(again),
  `${sample.stages.length} bosqich / ${sample.stages.reduce((n, s) => n + s.tasks.length, 0)} vazifa`,
);

const grade11 = buildRoadmapPlan({ career: careers[0], scoring, grade: 11, startsOn: START });
const grade9 = buildRoadmapPlan({ career: careers[0], scoring, grade: 9, startsOn: START });
check(
  '11-sinf rejasi 9-sinfnikidan qisqa',
  new Date(grade11.targetDate) < new Date(grade9.targetDate),
  `${grade11.targetDate} < ${grade9.targetDate}`,
);

const fabricated = sample.stages
  .flatMap(s => s.tasks)
  .some(t => 'is_completed' in t || 'done' in t || 'completed_at' in t);
check('Reja vazifalarida oldindan «bajarilgan» belgi yo‘q', !fabricated);
check(
  'Zaif omillar izohda ko\'rinadi',
  sample.summary.includes(scoring.riasecCode.join('–')) && sample.stages[1].tasks.length > 0,
  sample.summary.slice(0, 60),
);

console.log('\nNamunaviy reja (birinchi kasb):');
for (const stage of sample.stages) {
  console.log(`  ${stage.order_index + 1}. ${stage.title} · ${stage.timeframe}`);
  for (const task of stage.tasks) {
    console.log(`     - [${task.task_type}] ${task.title} (dag+${task.dueInDays})`);
  }
}

if (failures > 0) {
  console.error(`\n${failures} ta tekshiruv yiqildi.`);
  process.exitCode = 1;
} else {
  console.log('\nBarcha roadmap tekshiruvlari o\'tdi.');
}
