/**
 * Bosqich vazifalarining kasbga xosligi hisoboti (bir martalik tekshiruv).
 * Ishga tushirish: npm run verify:roadmap bilan bir xil esbuild retsepti.
 */
import { orderedQuestions } from '../src/data/assessmentBank';
import { careers } from '../src/data/careers';
import { scoreAssessment, type AnswerMap } from '../src/lib/assessmentScoring';
import { buildRoadmapPlan } from '../src/lib/roadmapEngine';

const QUESTIONS = orderedQuestions();
function defaultAnswers(): AnswerMap {
  const answers: AnswerMap = {};
  for (const q of QUESTIONS) {
    if (q.type === 'slider' && q.scale) answers[q.code] = (q.scale.min + q.scale.max) / 2;
    else if (q.options[0]) answers[q.code] = q.type === 'multi_select' ? [q.options[0].key] : q.options[0].key;
  }
  return answers;
}

const START = new Date('2026-12-10T00:00:00Z');
const scoring = scoreAssessment(defaultAnswers());

let stepTasks = 0;
let withSubject = 0;
let withSkill = 0;
let longest = 0;
let overLimit = 0;
const titles = new Set<string>();
const descs = new Set<string>();

for (const career of careers) {
  const plan = buildRoadmapPlan({ career, scoring, grade: 10, startsOn: START });
  for (const stage of plan.stages.slice(2, 5)) {
    for (const task of stage.tasks) {
      stepTasks += 1;
      titles.add(task.title);
      descs.add(task.description ?? '');
      if (task.subject) withSubject += 1;
      if ((task.description ?? '').includes("ko'nikma:")) withSkill += 1;
      longest = Math.max(longest, task.title.length);
      if (task.title.length > 90) overLimit += 1;
    }
  }
}

console.log(
  JSON.stringify(
    {
      karta: careers.length,
      bosqichVazifalari: stepTasks,
      xilNomlar: titles.size,
      xilTavsiflar: descs.size,
      fangaBoglangan: withSubject,
      konikmagaBoglangan: withSkill,
      engUzunNom: longest,
      qirq: overLimit,
    },
    null,
    2,
  ),
);

const sample = careers.slice(0, 3).map(c => {
  const plan = buildRoadmapPlan({ career: c, scoring, grade: 10, startsOn: START });
  return {
    kasb: c.title,
    vazifalar: plan.stages.slice(2, 5).flatMap(s => s.tasks.map(t => `${t.task_type} | ${t.title} | ${t.subject ?? '-'}`)),
  };
});
console.log(JSON.stringify(sample, null, 1).slice(0, 2600));
