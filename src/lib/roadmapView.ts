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
    // Dvigatel kirishi saqlangan jadvaldan: o'quvchi budjeti boshqacha bo'lsa,
    // standart budjet bilan qurilgan reja moslikni yuzlamaydi (muddatlar siljiydi).
    schedule: model.schedule ?? null,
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

/**
 * Sana holati — haqiqiy bugungi kun bilan solishtiriladi.
 *
 * Rejaga kelgusi kunlar uchun «bajarilmoqda» yoki «bajarildi» belgisi
 * qo'yilmaydi: sana kelmaguncha vazifa rejadagi holatda turadi. Shu funksiya
 * barcha kun/bosqich belgilarining yagona manbasi.
 */
export type DayPhase = 'late' | 'today' | 'planned';
export type StagePhase = 'done' | 'active' | 'past' | 'upcoming';

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 86_400_000;

/** `2026-12-14` → epoch kuni. Sana bo'sh yoki noto'g'ri bo'lsa `null`. */
export function dayNumber(iso: string | null | undefined): number | null {
  if (!iso || !ISO_DAY.test(iso)) return null;
  const t = Date.parse(`${iso}T00:00:00Z`);
  return Number.isNaN(t) ? null : Math.round(t / DAY_MS);
}

/** Mahalliy kalendar kuni (UTC kuniga aylantirilgan) — «bugun» shundan oladi. */
export function todayNumber(now: Date = new Date()): number {
  const iso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  return dayNumber(iso) ?? 0;
}

/** ISO oraliqdan chekkalar: `2026-12-10/2026-12-31` → `[42xxx, 42yyy]`. */
export function windowDays(timeframe: string | null | undefined): [number, number] | null {
  if (!timeframe) return null;
  const [from, to] = timeframe.split('/');
  const a = dayNumber(from);
  const b = dayNumber(to);
  return a === null || b === null ? null : [a, b];
}

export function dayPhase(dueIso: string | null | undefined, today: number): DayPhase | null {
  const d = dayNumber(dueIso);
  if (d === null) return null;
  if (d < today) return 'late';
  if (d === today) return 'today';
  return 'planned';
}

/**
 * Bosqichning vaqt holati: oyna bugun bilan kesishsa — faol, o'tib ketgan bo'lsa
 * `past`, kelgusi bo'lsa `upcoming`. Bajarilgan bosqich bundan ustun: u faqat
 * haqiqiy vazifa belgilaridan chiqadi.
 */
export function stagePhase(
  timeframe: string | null | undefined,
  opts: { completed: boolean; today: number },
): StagePhase {
  if (opts.completed) return 'done';
  const win = windowDays(timeframe);
  if (!win) return 'active';
  if (win[1] < opts.today) return 'past';
  if (win[0] > opts.today) return 'upcoming';
  return 'active';
}

