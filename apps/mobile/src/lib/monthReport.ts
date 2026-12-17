import { toDateOnly } from '~/lib/date';
import { fetchAchievements, fetchMonthBadges, fetchMonthLessons, fetchMonthWindow } from './api';

/**
 * Oylik hisobot — webdagi `src/lib/monthReport.ts` mantig'ining mobil ko'chirmasi.
 * Web versiyasi `src/lib/supabase.ts`ni (`import.meta.env`) import qilgani uchun
 * Metro'da yuklanmaydi; shu sabab bu yerda qayta yozilgan — so'rovlar bir xil
 * jadval va bir xil chegaralar bilan.
 *
 * Hech bir son uydirilmaydi: `loaded=false` (so'rov javob bermadi) `0`dan
 * ajralib turadi va interfeysda boshqacha yoziladi.
 */

export interface MonthDay {
  day: string;
  minutes: number;
  tasks: number;
}

export interface MonthBadge {
  code: string;
  title: string;
  earnedAt: string | null;
}

export interface MonthReport {
  key: string;
  from: string;
  to: string;
  isCurrent: boolean;
  tasksDone: number;
  minutes: number;
  lessonsMarked: number;
  studyDays: number;
  prevTasksDone: number;
  prevMinutes: number;
  badges: MonthBadge[];
  bestDay: MonthDay | null;
  daily: MonthDay[];
  loaded: boolean;
  error: string | null;
}

export function monthKeyOf(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function shiftMonth(key: string, delta: number): string {
  const [y, m] = key.split('-').map(Number);
  if (!y || !m) return key;
  const d = new Date(y, m - 1 + delta, 1);
  return monthKeyOf(d);
}

export function monthBounds(key: string): { from: string; to: string; start: Date; endExclusive: Date } {
  const [y, m] = key.split('-').map(Number);
  const last = new Date(y, m, 0).getDate();
  return {
    from: `${key}-01`,
    to: `${key}-${String(last).padStart(2, '0')}`,
    start: new Date(y, m - 1, 1),
    endExclusive: new Date(y, m, 1),
  };
}

function num(v: unknown): number {
  const n = Number(v ?? 0);
  return Number.isFinite(n) ? n : 0;
}

export async function loadMonthReport(month?: string): Promise<MonthReport> {
  const currentKey = monthKeyOf(new Date());
  const requested = month && month <= currentKey ? month : currentKey;
  const prevKey = shiftMonth(requested, -1);
  const { from, to, start, endExclusive } = monthBounds(requested);
  const prev = monthBounds(prevKey);

  const base: MonthReport = {
    key: requested,
    from,
    to,
    isCurrent: requested === currentKey,
    tasksDone: 0,
    minutes: 0,
    lessonsMarked: 0,
    studyDays: 0,
    prevTasksDone: 0,
    prevMinutes: 0,
    badges: [],
    bestDay: null,
    daily: [],
    loaded: false,
    error: null,
  };

  const [stats, lessons, badgeRows, achievements] = await Promise.all([
    fetchMonthWindow(prev.from, to),
    fetchMonthLessons(start.toISOString(), endExclusive.toISOString()),
    fetchMonthBadges(start.toISOString(), endExclusive.toISOString()),
    fetchAchievements(),
  ]);

  const titles = new Map(achievements.meta.map(m => [m.code, m.title]));

  let tasksDone = 0;
  let minutes = 0;
  let studyDays = 0;
  let prevTasksDone = 0;
  let prevMinutes = 0;
  let bestDay: MonthDay | null = null;
  const daily: MonthDay[] = [];

  for (const row of stats) {
    const day = toDateOnly(row.day) ?? String(row.day ?? '');
    const tasks = num(row.tasks_done);
    const min = num(row.minutes_done);
    if (day.startsWith(requested)) {
      tasksDone += tasks;
      minutes += min;
      if (tasks > 0 || min > 0) {
        studyDays += 1;
        daily.push({ day, minutes: min, tasks });
      }
      if (min > 0 && (!bestDay || min > bestDay.minutes)) bestDay = { day, minutes: min, tasks };
    } else if (day.startsWith(prevKey)) {
      prevTasksDone += tasks;
      prevMinutes += min;
    }
  }
  daily.sort((a, b) => a.day.localeCompare(b.day));

  return {
    ...base,
    loaded: true,
    tasksDone,
    minutes,
    studyDays,
    prevTasksDone,
    prevMinutes,
    lessonsMarked: lessons.length,
    bestDay,
    daily,
    badges: badgeRows
      .map(r => ({
        code: String(r.code ?? ''),
        title: titles.get(String(r.code ?? '')) ?? String(r.code ?? ''),
        earnedAt: r.earned_at ? String(r.earned_at) : null,
      }))
      .sort((a, b) => String(b.earnedAt ?? '').localeCompare(String(a.earnedAt ?? ''))),
  };
}
