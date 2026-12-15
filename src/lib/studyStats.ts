/**
 * `study_stats()` / `study_streak()` javoblari — interfeys uchun shakl.
 *
 * Funksiya JSON'ni tekshirmasdan ishlatsak, bir buzilgan yozuv butun
 * dashboard'ni yoqib yuboradi. Shu yerda har maydon turiga keltiriladi: son
 * bo'lmasa 0, massiv bo'lmasa bo'sh ro'yxat. Hech qanday qiymat uydirmaymiz —
 * ma'lumot bo'lmasa 0 va `known: false` (interfeys «hisob yo'q» deb yozadi).
 */
import type { StudySchedule } from './studySchedule';

export interface StreakInfo {
  current: number;
  best: number;
  activeDays: number;
}

export interface BadgeInfo {
  code: string;
  title: string;
  note: string;
  icon: string;
  earnedAt: string | null;
}

export interface DayCell {
  day: string;
  done: number;
  rest: boolean;
}

export interface StudyStats {
  /** Server vaqt mintaqasidagi «bugun» — interfeys sanasi shundan olinadi. */
  today: string;
  streak: StreakInfo;
  tasksDone: number;
  tasksTotal: number;
  lateCount: number;
  todayTasks: number;
  todayDone: number;
  todayMinutesPlanned: number;
  todayMinutesDone: number;
  week: { done: number; planned: number; minutes: number; activeDays: number };
  prevWeekDone: number;
  month: { done: number; weeks: number };
  progress: number;
  replanCount: number;
  badges: BadgeInfo[];
  days: DayCell[];
}

export const EMPTY_STATS: StudyStats = {
  today: '',
  streak: { current: 0, best: 0, activeDays: 0 },
  tasksDone: 0,
  tasksTotal: 0,
  lateCount: 0,
  todayTasks: 0,
  todayDone: 0,
  todayMinutesPlanned: 0,
  todayMinutesDone: 0,
  week: { done: 0, planned: 0, minutes: 0, activeDays: 0 },
  prevWeekDone: 0,
  month: { done: 0, weeks: 0 },
  progress: 0,
  replanCount: 0,
  badges: [],
  days: [],
};

const num = (v: unknown, max = 1_000_000): number => {
  const n = typeof v === 'number' ? v : typeof v === 'string' ? Number(v) : NaN;
  return Number.isFinite(n) ? Math.max(0, Math.min(max, Math.round(n))) : 0;
};
const day = (v: unknown): string => (typeof v === 'string' ? v.slice(0, 10) : '');
const text = (v: unknown, fallback = ''): string => (typeof v === 'string' ? v : fallback);

/** Server javobini himoyalab normallashtiradi; forma mos kelmasa `null`. */
export function normalizeStats(raw: unknown): StudyStats | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;
  const streak = (r.streak ?? {}) as Record<string, unknown>;
  const week = (r.week ?? {}) as Record<string, unknown>;
  const month = (r.month ?? {}) as Record<string, unknown>;
  const badges = Array.isArray(r.badges) ? r.badges : [];
  const days = Array.isArray(r.days) ? r.days : [];
  return {
    today: day(r.today),
    streak: { current: num(streak.current, 3650), best: num(streak.best, 3650), activeDays: num(streak.activeDays, 100000) },
    tasksDone: num(r.tasksDone),
    tasksTotal: num(r.tasksTotal),
    lateCount: num(r.lateCount),
    todayTasks: num(r.todayTasks, 500),
    todayDone: num(r.todayDone, 500),
    todayMinutesPlanned: num(r.todayMinutesPlanned, 10000),
    todayMinutesDone: num(r.todayMinutesDone, 10000),
    week: { done: num(week.done), planned: num(week.planned), minutes: num(week.minutes, 10080), activeDays: num(week.activeDays, 7) },
    prevWeekDone: num(r.prevWeekDone),
    month: { done: num(month.done), weeks: num(month.weeks, 60) },
    progress: num(r.progress, 100),
    replanCount: num(r.replanCount, 5000),
    badges: badges.map((b): BadgeInfo => {
      const o = (b ?? {}) as Record<string, unknown>;
      return { code: text(o.code), title: text(o.title), note: text(o.note), icon: text(o.icon, 'award'), earnedAt: typeof o.earnedAt === 'string' ? o.earnedAt : null };
    }).filter(b => b.code),
    days: days.map((d): DayCell => {
      const o = (d ?? {}) as Record<string, unknown>;
      return { day: day(o.day), done: num(o.done, 500), rest: o.rest === true };
    }).filter(d => d.day),
  };
}

/** Kundalik qolgan vaqt: rejalashtirilgan – bajarilgan (manfiy emas). */
export function minutesLeftToday(stats: StudyStats | null): number {
  if (!stats) return 0;
  return Math.max(0, stats.todayMinutesPlanned - stats.todayMinutesDone);
}

/** Kunlik progress foizi — vazifalar soni bo'yicha (0 bo'lsa 0, bo'linma yo'q). */
export function dayProgress(stats: StudyStats | null): number {
  if (!stats || stats.todayTasks === 0) return 0;
  return Math.min(100, Math.round((100 * stats.todayDone) / stats.todayTasks));
}

/** Haftalik taqqoslash — o'tgan hafta bilan farq (salbiy ham, ijobiy ham haqiqiy). */
export function weekDelta(stats: StudyStats | null): number {
  if (!stats) return 0;
  return stats.week.done - stats.prevWeekDone;
}

/** `plan_inputs` ustunidan dvigatel kirishi — saqlangan reja til almashganda qayta quriladi. */
export function scheduleFromPlanInputs(raw: unknown, fallback: StudySchedule): StudySchedule {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return fallback;
  const r = raw as Record<string, unknown>;
  return {
    ...fallback,
    dailyMinutes: typeof r.dailyMinutes === 'number' ? r.dailyMinutes : fallback.dailyMinutes,
    daysPerWeek: typeof r.daysPerWeek === 'number' ? r.daysPerWeek : fallback.daysPerWeek,
    preferredTime: (r.preferredTime as StudySchedule['preferredTime']) ?? fallback.preferredTime,
    level: (r.level as StudySchedule['level']) ?? fallback.level,
    horizonDays: typeof r.horizonDays === 'number' ? r.horizonDays : fallback.horizonDays ?? null,
    targetDate: typeof r.targetDate === 'string' ? r.targetDate.slice(0, 10) : fallback.targetDate ?? null,
  };
}
