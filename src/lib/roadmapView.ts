/**
 * Saqlangan yo'l xaritasini ko'ruvchi tilida qayta yasash.
 *
 * Reja matni `roadmapEngine` orqali yaratilgan tilda DB'ga yoziladi, ya'ni
 * eski yozuv til o'zgarganda o'sha tilda qoladi. Dvigatel qat'iy
 * deterministik (kasb + test natijasi + sinf + boshlanish sanasi), shuning
 * uchun matnni joriy tildan qayta quramiz va saqlangan holatga tartib
 * bo'yicha qo'yamiz. Moslik faqat tuzilma va muddatlar bir xil bo'lsa
 * qabul qilinadi — aks holda serverdagi matn o'zgarishsiz ko'rsatiladi,
 * chunki noto'g'ri matnni haqiqiy deb ko'rsatish xato ma'lumotdan yomonroq.
 */
import { formatDate } from '../i18n';
import type { Career } from '../types';
import { buildRoadmapPlan, addIsoDays, type RoadmapPlan } from './roadmapEngine';
import type { ScoringResult } from './assessmentScoring';
import type { RoadmapModel } from '../stores/roadmapStore';

function planMatchesModel(plan: RoadmapPlan, model: RoadmapModel): boolean {
  if (plan.stages.length !== model.stages.length) return false;
  return plan.stages.every((stage, i) => {
    const stored = model.stages[i];
    if (stage.tasks.length !== stored.tasks.length) return false;
    return stored.tasks.every(task => {
      const fresh = stage.tasks.find(t => t.order_index === task.orderIndex && t.task_type === task.taskType);
      if (!fresh) return false;
      if (fresh.dueInDays == null) return task.dueDate === null;
      return task.dueDate === addIsoDays(model.startsOn!, fresh.dueInDays);
    });
  });
}

/** Model holatini (id, bajarilgan, tartib) saqlab qolib matnni yangisiga almashtiradi. */
function applyPlan(model: RoadmapModel, plan: RoadmapPlan): RoadmapModel {
  return {
    ...model,
    title: plan.title,
    summary: plan.summary,
    stages: model.stages.map((stage, i) => {
      const fresh = plan.stages[i];
      return {
        ...stage,
        title: fresh.title,
        description: fresh.description,
        timeframe: fresh.timeframe,
        tasks: stage.tasks.map(task => {
          const freshTask = fresh.tasks.find(t => t.order_index === task.orderIndex);
          return freshTask ? { ...task, title: freshTask.title, description: freshTask.description } : task;
        }),
      };
    }),
  };
}

export function relabelRoadmap(
  model: RoadmapModel | null,
  input: { career: Career | null; scoring: ScoringResult | null; grade: number | null },
): RoadmapModel | null {
  if (!model || !input.career || !input.scoring || !model.startsOn) return model;
  if (model.source !== 'assessment' || model.goalCareerSlug !== input.career.slug) return model;
  const plan = buildRoadmapPlan({
    career: input.career,
    scoring: input.scoring,
    grade: input.grade,
    startsOn: new Date(`${model.startsOn}T00:00:00`),
  });
  return planMatchesModel(plan, model) ? applyPlan(model, plan) : model;
}

/**
 * Bosqich oynasi. Yangi yozuvlar ISO oraliq (`2026-12-10/2027-01-10`),
 * eski yozuvlar esa yaratilgan tildagi matn — ularni o'zgartirmaymiz.
 */
export function stageWindow(timeframe: string | null | undefined): string {
  if (!timeframe) return '';
  const [start, end] = timeframe.split('/');
  if (!start || !end || !/^\d{4}-\d{2}-\d{2}$/.test(start) || !/^\d{4}-\d{2}-\d{2}$/.test(end)) {
    return timeframe;
  }
  return `${formatDate(start)} — ${formatDate(end)}`;
}
