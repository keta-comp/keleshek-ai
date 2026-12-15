/**
 * Yo'l xaritasi ↔ AI orasidagi chegara.
 *
 * Ikki tomon ham himoyalangan:
 *   1. `buildRoadmapInput` — modelga faqat qatordan o'qilgan haqiqiy
 *      vazifalar, daqiqalar va fanlar boradi. Kurs nomi `courses`
 *      katalogidagi yozuv bo'lsagina yoziladi, aks holda `null`.
 *   2. `validateInsight` — model qaytargan JSON'ni qabul qilishdan oldin
 *      tekshiradi: noma'lum vazifa ID'si, bo'sh matn, chegaradan oshgan
 *      ro'yxat tashlab yuboriladi. Hech narsa qolmasa — `null` (interfeys
 *      «AI javob bera olmadi» deydi, bo'sh «AI tavsiyasi» kartochkasi emas).
 */
import type { AiRoadmapInput, AiRoadmapTaskInput } from './ai';
import type { RoadmapModel, RoadmapTask } from '../stores/roadmapStore';
import type { StudyStats } from './studyStats';
import { resolveSchedule, type StudySchedule } from './studySchedule';

/** Modelga bir so'rovda boradigan vazifalar soni (token chegarasi). */
export const INSIGHT_TASK_LIMIT = 12;
const TEXT_LIMIT = 240;
const STEPS_LIMIT = 6;

/** Kurs nomi — `courses`dagi haqiqiy yozuv bo'lsa beriladi (ixtirosiz). */
export type MaterialTitle = (task: RoadmapTask) => string | null;

function taskState(task: RoadmapTask, today: string): AiRoadmapTaskInput['state'] {
  if (task.isCompleted) return 'done';
  if (!task.dueDate) return 'upcoming';
  if (task.dueDate < today) return 'overdue';
  if (task.dueDate === today) return 'today';
  return 'upcoming';
}

/**
 * Reja modelini qisqa kontekstga yig'adi. Tartib — ma'noli: avval bugun,
 * so'ng kechikkanlar, keyin kelgusi vazifalar; shundan keyin ro'yxat
 * chegarasiga qadar olinadi.
 */
export function buildRoadmapInput(
  model: RoadmapModel | null,
  stats: StudyStats | null,
  opts: { materialFor?: MaterialTitle; schedule?: StudySchedule | null } = {},
): AiRoadmapInput | null {
  if (!model) return null;
  const flat = model.stages.flatMap(stage => stage.tasks.map(task => ({ task, stage })));
  if (flat.length === 0) return null;

  const today = stats?.today || new Date().toISOString().slice(0, 10);
  const rank = { today: 0, overdue: 1, upcoming: 2, done: 3 } as const;
  const picked = flat
    .map(({ task, stage }) => ({ task, stage, state: taskState(task, today) }))
    .sort((a, b) => rank[a.state] - rank[b.state] || String(a.task.dueDate ?? '9999').localeCompare(String(b.task.dueDate ?? '9999')))
    .slice(0, INSIGHT_TASK_LIMIT);

  const schedule = opts.schedule ?? resolveSchedule(model.schedule ?? null);
  const done = flat.filter(f => f.task.isCompleted).length;

  return {
    goal: model.goalCareer ?? model.title,
    goalSlug: model.goalCareerSlug ?? null,
    schedule: {
      dailyMinutes: schedule.dailyMinutes,
      daysPerWeek: schedule.daysPerWeek,
      preferredTime: schedule.preferredTime,
      level: schedule.level,
    },
    progress: {
      total: flat.length,
      done,
      percent: stats?.progress ?? (flat.length ? Math.round((done / flat.length) * 100) : 0),
      late: stats?.lateCount ?? flat.filter(f => !f.task.isCompleted && !!f.task.dueDate && f.task.dueDate < today).length,
      streak: stats?.streak.current ?? 0,
    },
    startsOn: model.startsOn,
    today,
    tasks: picked.map(({ task, stage, state }) => ({
      ref: task.id,
      title: task.title,
      stage: stage.title,
      minutes: task.minutes,
      due: task.dueDate ?? '',
      state,
      subject: task.subject ?? null,
      material: task.isCompleted ? null : (opts.materialFor?.(task) ?? null),
    })),
  };
}

export interface InsightStep {
  ref: string;
  tip: string;
}

export interface RoadmapInsight {
  /** Bu hafta uchun 1–2 jumla — interfeysdagi «hafta maqsadi» qatori. */
  focus: string;
  /** Vazifa ID'si → qisqa maslahat (faqat yuborilgan ID'lar). */
  steps: InsightStep[];
  /** Ortda qolish sababi/echimi haqida tavsiya; bo'lmasa null. */
  replan: string | null;
  source: 'gemini' | 'openai' | 'rules';
}

function cleanText(value: unknown, limit = TEXT_LIMIT): string {
  if (typeof value !== 'string') return '';
  return value.replace(/\s+/g, ' ').trim().slice(0, limit);
}

/**
 * Model javobini haqiqiy reja ustida tekshiradi. `refs` — so'rovda
 * yuborilgan vazifa ID'lari; boshqa havola qilingan qator tashlab
 * yuboriladi, chunki interfeys uni bog'lay olmaydi.
 */
export function validateInsight(
  raw: Record<string, unknown> | null | undefined,
  refs: string[],
  source: 'gemini' | 'openai' | 'rules',
): RoadmapInsight | null {
  if (!raw || typeof raw !== 'object') return null;
  const known = new Set(refs);

  const focus = cleanText(raw.focus);
  const rawSteps = Array.isArray(raw.steps) ? raw.steps : [];
  const seen = new Set<string>();
  const steps: InsightStep[] = [];
  for (const item of rawSteps) {
    if (!item || typeof item !== 'object') continue;
    const row = item as Record<string, unknown>;
    const ref = typeof row.ref === 'string' ? row.ref : '';
    const tip = cleanText(row.tip, 180);
    if (!ref || !known.has(ref) || !tip || seen.has(ref)) continue;
    seen.add(ref);
    steps.push({ ref, tip });
    if (steps.length >= STEPS_LIMIT) break;
  }
  const replan = cleanText(raw.replan) || null;
  if (!focus && steps.length === 0 && !replan) return null;

  return { focus, steps, replan, source };
}
