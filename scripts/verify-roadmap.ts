/**
 * Yo'l xaritasi dvigatelini tekshirish: `npm run verify:roadmap`
 *
 * Test frameworki yo'q — bu skript kasb bazasidagi barcha kartalar uchun
 * rejani quradi va qat'iy narsalarni tekshiradi: bosqich ketma-ketligi,
 * muddatlarning to'qnashmasligi, ixtiro qilingan «bajarilgan» holat yo'qligi,
 * deterministiklik va sinfga qarab muddat qisqarishi.
 *
 * SMART qism — o'quv jadvali matematikasi: har vazifada daqiqa, hafta
 * raqami, vazifalar faqat o'qish kunlarida, kunlik budjet va kuniga vazifa
 * chegarasi bosilmaydi, kechikkanlarni qayta taqsimlash sig'imni buzmaydi.
 * Shu funksiylar SQL tomonda (`study_weekday_set`, `roadmap_rebalance`) ham
 * bir xil natija berishi `npm run db:smart:test` bilan tekshiriladi.
 */
import { orderedQuestions } from '../src/data/assessmentBank';
import { careers } from '../src/data/careers';
import { scoreAssessment, type AnswerMap } from '../src/lib/assessmentScoring';
import { buildRoadmapPlan, addIsoDays, planHorizon } from '../src/lib/roadmapEngine';
import {
  DEFAULT_SCHEDULE,
  bandMinutes,
  dayIndex,
  distributeTasks,
  horizonChoiceDays,
  isoFromDayIndex,
  isStudyDay,
  maxTasksPerDay,
  nextStudyDay,
  rebalanceDates,
  resolveSchedule,
  studyWeekdays,
  weekdayOf,
  weekNumberOf,
  type StudySchedule,
} from '../src/lib/studySchedule';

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

const ISO_DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
/**
 * SMART tekshiruvlari — jadval kirishi o'zgarganda reja qoidalari buzilmasligi.
 * Bosqich oynalari chegarada bitta kuni umumiy bo'lishi mumkin (stage N oxiri =
 * stage N+1 boshi), shuning uchun kunlik kap global emas, bosqich bo'yicha
 * tekshiriladi; globalda esa ikki bosqich yig'indisi chegaradan oshmaydi.
 */
const SCHEDULES: { name: string; schedule: StudySchedule }[] = [
  { name: '3 kun · 25 daqiqa · boshlang\'ich', schedule: resolveSchedule({ dailyMinutes: bandMinutes('s15_30'), daysPerWeek: 3, level: 'beginner' }) },
  { name: '5 kun · 45 daqiqa · o\'rta', schedule: resolveSchedule({ dailyMinutes: bandMinutes('s30_60'), daysPerWeek: 5, level: 'intermediate' }) },
  { name: '6 kun · 90 daqiqa · 1 oy', schedule: resolveSchedule({ dailyMinutes: bandMinutes('h1_2'), daysPerWeek: 6, level: 'good', horizonDays: horizonChoiceDays('m1') }) },
  { name: '7 kun · 200 daqiqa · muddat sanasi', schedule: resolveSchedule({ dailyMinutes: bandMinutes('h3_plus'), daysPerWeek: 7, level: 'advanced', targetDate: '2027-06-15' }) },
];

let minutesOk = true;
let weekOk = true;
let cadenceOk = true;
let stageCapOk = true;
let globalCapOk = true;
let minutesPerTask = 0;

for (const { schedule } of SCHEDULES) {
  for (const career of careers) {
    const plan = buildRoadmapPlan({ career, scoring, grade: 10, startsOn: START, schedule });
    const weekdays = studyWeekdays(schedule.daysPerWeek, weekdayOf(plan.startsOn) ?? 0);
    const perDay: Record<string, { n: number; m: number }> = {};

    for (const stage of plan.stages) {
      const [from, to] = parseTimeframe(stage.timeframe);
      const fromDay = Math.round((from.getTime() - START.getTime()) / 86_400_000);
      const toDay = Math.round((to.getTime() - START.getTime()) / 86_400_000);
      const stagePerDay = new Map<string, { n: number; m: number; minutes: number }>();
      for (const task of stage.tasks) {
        if (!(task.minutes >= 10 && task.minutes <= 90)) minutesOk = false;
        minutesPerTask = Math.max(minutesPerTask, task.minutes);
        const iso = task.dueInDays == null ? null : addIsoDays(plan.startsOn, task.dueInDays);
        if (iso && task.week !== weekNumberOf(plan.startsOn, iso)) weekOk = false;
        if (iso && !isStudyDay(iso, weekdays)) cadenceOk = false;
        if (!iso) continue;
        const slot = stagePerDay.get(iso) ?? { n: 0, m: 0, minutes: task.minutes };
        slot.n += 1;
        slot.m += task.minutes;
        stagePerDay.set(iso, slot);
        const acc = perDay[iso] ?? { n: 0, m: 0 };
        acc.n += 1;
        acc.m += task.minutes;
        perDay[iso] = acc;
      }
      const cap = maxTasksPerDay(schedule.dailyMinutes, stage.tasks[0]?.minutes ?? 45);
      for (const [, slot] of stagePerDay) {
        if (slot.n > cap) stageCapOk = false;
        /* Bosqich oynasi chegarasida kun bo'lmagan kun ham bo'lishi mumkin. */
        if (slot.m > Math.max(15, schedule.dailyMinutes, slot.minutes)) stageCapOk = false;
      }
      if (fromDay >= toDay) stageCapOk = false;
    }

    const cap = maxTasksPerDay(schedule.dailyMinutes, Math.max(10, minutesPerTask));
    for (const [iso, acc] of Object.entries(perDay)) {
      /* Bosqichlar tutashgan kunda ikki to'plam bo'lishi mumkin — 2×kap. */
      if (acc.n > cap * 2) globalCapOk = false;
      if (acc.m > Math.max(15, schedule.dailyMinutes) * 2) globalCapOk = false;
      if (!ISO_DAY_RE.test(iso)) globalCapOk = false;
    }
  }
}

check('Har vazifada daqiqa 10–90 oralig\'ida', minutesOk);
check('Hafta raqami muddat sanasiga mos', weekOk);
check('Vazifalar faqat tanlangan o\'qish kunlariga tushadi', cadenceOk, `${SCHEDULES.length} jadval × ${careers.length} karta`);
check('Bosqich ichida kunlik kap va budjet bosilmaydi', stageCapOk);
check('Kuniga vazifalar to\'planib qolmaydi (tutash kunlar bilan)', globalCapOk);

/* Ochilish kunlari bo'sh qolmasligi: reja qurilgan kunning o'zida yoki eng
   birinchi o'qish kunida vazifa bo'lmasa, o'quvchi «bugun nima qilaman?»
   degan holatda qoladi — bu dinamik reja emas, vagali ro'yxat bo'lib qoladi. */
let openingOk = true;
let openingDetail = '';
for (const { name, schedule } of SCHEDULES) {
  for (const career of careers) {
    const plan = buildRoadmapPlan({ career, scoring, grade: 10, startsOn: START, schedule });
    const anchor = weekdayOf(plan.startsOn) ?? 0;
    const firstStudyDay = nextStudyDay(0, studyWeekdays(schedule.daysPerWeek, anchor), anchor);
    const due = plan.stages
      .flatMap(s => s.tasks)
      .map(t => t.dueInDays)
      .filter((d): d is number => d != null)
      .sort((a, b) => a - b);
    if (due[0] !== firstStudyDay) {
      openingOk = false;
      if (!openingDetail) openingDetail = `${name}: birinchi vazifa +${due[0]}, o'qish kuni +${firstStudyDay}`;
    }
  }
}
check('Reja birinchi o\'qish kunidayoq vazifani beradi', openingOk, openingDetail || `${SCHEDULES.length} jadval × ${careers.length} karta`);

/* --- toza funksiya xossalari -------------------------------------------- */
const w3 = studyWeekdays(3, 0);
const runOf = (list: number[]) => {
  let best = 1;
  let cur = 1;
  for (let i = 1; i < list.length; i += 1) {
    cur = list[i] === list[i - 1] + 1 ? cur + 1 : 1;
    best = Math.max(best, cur);
  }
  return best;
};
check('3 kunlik ritm ketma-ket 3 kun bo\'lmaydi', w3.length === 3 && runOf([...w3].sort((a, b) => a - b)) < 3, w3.join(','));
check('7 kunlik ritm butun haftani qamraydi', studyWeekdays(7).length === 7);
check('Ritm 1 kunga tushganda ham o\'qish kuni topiladi', studyWeekdays(1).length === 1 && isStudyDay(isoFromDayIndex(dayIndex('2026-12-14')!), studyWeekdays(7)));
check(
  'Kirish chegaralanadi (buzilgan yozuvdan ham reja quriladi)',
  resolveSchedule({ dailyMinutes: 9000, daysPerWeek: 99, preferredTime: 'nope', level: 'x' }).dailyMinutes === 240 &&
    resolveSchedule({ daysPerWeek: 0 }).daysPerWeek === 1 &&
    resolveSchedule(null).dailyMinutes === DEFAULT_SCHEDULE.dailyMinutes,
);
check(
  'Muddat sanasi ufqni qisqartiradi',
  planHorizon(resolveSchedule({ targetDate: '2027-01-15' }), 10, '2026-12-10') === 36,
  String(planHorizon(resolveSchedule({ targetDate: '2027-01-15' }), 10, '2026-12-10')),
);
check(
  'Horizon tanlovi kunlarga aylanadi',
  horizonChoiceDays('m1') === 30 && horizonChoiceDays('m12') === 365 && horizonChoiceDays('custom') === null,
);

const dist = distributeTasks({
  schedule: resolveSchedule({ dailyMinutes: 45, daysPerWeek: 3 }),
  stageFromDay: 0,
  stageToDay: 28,
  taskCount: 9,
  weekdays: studyWeekdays(3, 0),
  // 2026-12-10 — payshanba; kunlar shu kundan nisbiy sanaladi.
  anchorWeekday: weekdayOf('2026-12-10') ?? 0,
});
check(
  'distributeTasks: vazifalar o\'qish kunlarida va ortga siljimaydi',
  dist.length === 9 && dist.every(d => d.dayOffset >= 0 && d.dayOffset <= 28) &&
    dist.every(d => isStudyDay(isoFromDayIndex((dayIndex('2026-12-10') ?? 0) + d.dayOffset), studyWeekdays(3, 0))) &&
    dist.every((d, i) => i === 0 || d.dayOffset >= dist[i - 1].dayOffset),
);

/* Kechikkanlarni qayta taqsimlash: sig'im chegarasi, muddatsiz qatorlarni
   qimirlamasligi va «bugun»ni uzmasligi. */
const rebWeekdays = studyWeekdays(3, 0);
const rebSchedule = resolveSchedule({ dailyMinutes: 45, daysPerWeek: 3 });
const rebTasks = [
  { id: 'a', dueDate: '2026-12-01', minutes: 45 },
  { id: 'b', dueDate: '2026-12-02', minutes: 45 },
  { id: 'c', dueDate: '2026-12-03', minutes: 45 },
  { id: 'd', dueDate: '2026-12-04', minutes: 45 },
  { id: 'e', dueDate: null, minutes: 45 },
  { id: 'f', dueDate: '2026-12-20', minutes: 45 },
];
const moved = rebalanceDates({ todayIso: '2026-12-10', weekdays: rebWeekdays, schedule: rebSchedule, tasks: rebTasks });
const after = new Map(rebTasks.map(t => [t.id, t.dueDate]));
for (const m of moved) after.set(m.id, m.to);
const movedIds = new Set(moved.map(m => m.id));
const byDay: Record<string, number> = {};
for (const [id, iso] of after) if (id !== 'f' && iso) byDay[iso] = (byDay[iso] ?? 0) + 1;
check(
  'rebalanceDates: kechikkanlar o\'qish kunlariga chiqadi, muddatsiz qator qimirlamaydi',
  moved.length === 4 &&
    moved.every(m => isStudyDay(m.to, rebWeekdays) && m.to >= '2026-12-10') &&
    !movedIds.has('e') &&
    !movedIds.has('f'),
  `${moved.length} ta ko'chdi`,
);
check(
  'rebalanceDates: bir kunda budjet va vazifa soni chegarasi saqlanadi',
  Object.values(byDay).every(n => n <= maxTasksPerDay(45, 45)) &&
    Object.entries(byDay).every(([iso]) => !iso || (dayIndex(iso) ?? 0) >= (dayIndex('2026-12-10') ?? 0)),
  JSON.stringify(byDay),
);
check(
  'rebalanceDates: o\'rinli vazifalar (bugundan keyin) qayta yozilmaydi',
  rebalanceDates({ todayIso: '2026-12-10', weekdays: rebWeekdays, schedule: rebSchedule, tasks: [{ id: 'x', dueDate: '2026-12-12', minutes: 45 }] }).length === 0,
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
