/**
 * Oylik hisobot — o'quvchining o'z yozuvlaridan yig'ilgan xulosa.
 *
 * hech qanday raqam uydirmaydi: jadval bo'sh bo'lsa «0» chiqadi va panel
 * buni «yozuv yo'q» deb ochiq aytadi. `loaded=false` (so'rov javob bermadi)
 * holati `0` bilan almashtirilmaydi — ikkalasi interfeysda turlicha yoziladi.
 * Ma'lumotlar mijoz tomonida sanaladi, chunki `study_stats()` faqat oxirgi 21
 * kunni qaytaradi va to'liq oyga yetmaydi.
 */
import { todayIso } from '../stores/roadmapStore';
import { isSupabaseConfigured, supabase } from './supabase';
import { tr } from '../i18n';

export interface MonthBestDay {
  day: string;
  minutes: number;
  tasks: number;
}

/** Oyning faol kuni — `study_day_stats` qatoridan, ustun chizish uchun. */
export interface MonthDay {
  day: string;
  minutes: number;
  tasks: number;
}

/** Yutuq — `user_achievements` + `achievements` qo'shib o'qiladi (embed shim'da ishlamaydi). */
export interface MonthBadge {
  code: string;
  title: string;
  earnedAt: string | null;
}

export interface MonthReport {
  key: string;
  /** Oyning birinchi va oxirgi kuni (`YYYY-MM-DD`). */
  from: string;
  to: string;
  isCurrent: boolean;
  tasksDone: number;
  minutes: number;
  lessonsMarked: number;
  studyDays: number;
  /** Taqqoslash uchun — oldingi oyning xuddi shu ko'rsatkichlari. */
  prevTasksDone: number;
  prevMinutes: number;
  badges: MonthBadge[];
  bestDay: MonthBestDay | null;
  /** Oy ichidagi faol kunlar (sanasi bo'yicha tartiblangan). */
  daily: MonthDay[];
  /** `false` — so'rov bajarilmadi; raqamlar hisoblanmagan. */
  loaded: boolean;
  error: string | null;
}

/** Sanadan oy kaliti (`YYYY-MM`) — barcha so'rovlar shu kalit bo'yicha yig'iladi. */
export function fromIso(iso: string): string {
  return iso.slice(0, 7);
}

/** `key` oyini `delta` oygiga siljitadi (`2026-01`, `-1` → `2025-12`). */
export function shiftMonth(key: string, delta: number): string {
  const [y, m] = key.split('-').map(Number);
  if (!y || !m) return key;
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

/**
 * Oy chegaralari: `[from, to)` — `from`/`to` kun sanalari, `endExclusive` esa
 * timestamptz filtri uchun o'quvchining mahalliy oy boshi (UTC emas).
 */
export function monthBounds(key: string): {
  from: string;
  to: string;
  start: Date;
  endExclusive: Date;
} {
  const [y, m] = key.split('-').map(Number);
  const last = new Date(y, m, 0).getDate();
  return {
    from: `${key}-01`,
    to: `${key}-${String(last).padStart(2, '0')}`,
    start: new Date(y, m - 1, 1),
    endExclusive: new Date(y, m, 1),
  };
}

/** Kelajak oyiga o'tib ketgan sana bugungi oyga qaytariladi — kelajakni hisoblamaymiz. */
export function clampMonthKey(key: string): string {
  const now = fromIso(todayIso(null));
  return key > now ? now : key;
}

function num(v: unknown): number {
  const n = Number(v ?? 0);
  return Number.isFinite(n) ? n : 0;
}

export async function loadMonthReport(opts: {
  userId: string;
  /** Kelasi oyga o'tib ketgan sana (masalan, vazifa muddati) oxirgi oyga to'g'irlanadi. */
  month?: string;
}): Promise<MonthReport> {
  const currentKey = fromIso(todayIso(null));
  const monthKeyArg = clampMonthKey(opts.month ?? currentKey);
  const prevKey = shiftMonth(monthKeyArg, -1);
  const { from, to, start, endExclusive } = monthBounds(monthKeyArg);
  const prev = monthBounds(prevKey);
  const base: MonthReport = {
    key: monthKeyArg,
    from,
    to,
    isCurrent: monthKeyArg === currentKey,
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
  if (!opts.userId || !isSupabaseConfigured) {
    return { ...base, error: tr("Ma'lumot bazasi ulanmagan.") };
  }

  // Oylik hisob va taqqoslash bitta so'rovda olinadi: deraza oldingi oydan
  // ochiladi, sanalar bo'yicha ikkiga ajratiladi.
  const [statsRes, lessonsRes, badgeRes] = await Promise.all([
    supabase
      .from('study_day_stats')
      .select('day, tasks_done, minutes_done')
      .eq('user_id', opts.userId)
      .gte('day', prev.from)
      .lte('day', to),
    supabase
      .from('lesson_progress')
      .select('id, updated_at')
      .eq('user_id', opts.userId)
      .eq('completed', true)
      .gte('updated_at', start.toISOString())
      .lt('updated_at', endExclusive.toISOString()),
    supabase
      .from('user_achievements')
      .select('code, earned_at')
      .eq('user_id', opts.userId)
      .gte('earned_at', start.toISOString())
      .lt('earned_at', endExclusive.toISOString()),
  ]);

  if (statsRes.error) {
    return { ...base, error: statsRes.error.message };
  }

  const rows = (statsRes.data ?? []) as Array<Record<string, unknown>>;
  let tasksDone = 0;
  let minutes = 0;
  let studyDays = 0;
  let prevTasksDone = 0;
  let prevMinutes = 0;
  let bestDay: MonthBestDay | null = null;
  const daily: MonthDay[] = [];
  for (const r of rows) {
    const day = String(r.day ?? '');
    const tasks = num(r.tasks_done);
    const min = num(r.minutes_done);
    if (day.startsWith(monthKeyArg)) {
      tasksDone += tasks;
      minutes += min;
      if (tasks > 0 || min > 0) {
        studyDays += 1;
        daily.push({ day, minutes: min, tasks });
      }
      if (min > 0 && (!bestDay || min > bestDay.minutes)) {
        bestDay = { day, minutes: min, tasks };
      }
    } else if (day.startsWith(prevKey)) {
      prevTasksDone += tasks;
      prevMinutes += min;
    }
  }
  daily.sort((a, b) => a.day.localeCompare(b.day));

  // Oy tanlash to'liq so'rov chegaralarida: `updated_at`/`earned_at` ustunlari
  // timestamptz, ularni UTC kesmasida qiyalash mahalliy oy boshidagi yozuvlarni
  // bir kun oldinga yoki keyinga suradi.
  const lessonsMarked = ((lessonsRes.data ?? []) as Array<Record<string, unknown>>).length;

  const badgeRows = badgeRes.error ? [] : (badgeRes.data ?? []);
  const badges = await badgeTitles(badgeRows);

  return {
    ...base,
    loaded: true,
    tasksDone,
    minutes,
    lessonsMarked,
    studyDays,
    prevTasksDone,
    prevMinutes,
    badges,
    bestDay,
    daily,
  };
}

/** `user_achievements.code` → `achievements.title`; katalog bo'sh bo'lsa kod qoladi. */
async function badgeTitles(rows: Array<Record<string, unknown>>): Promise<MonthBadge[]> {
  const codes = [...new Set(rows.map(r => String(r.code ?? '')).filter(Boolean))];
  if (codes.length === 0) return [];
  const { data } = await supabase.from('achievements').select('code, title').in('code', codes);
  const titles = new Map(
    ((data ?? []) as Array<Record<string, unknown>>).map(r => [String(r.code), String(r.title ?? '')]),
  );
  return rows
    .map(r => ({
      code: String(r.code ?? ''),
      title: titles.get(String(r.code)) ?? String(r.code ?? ''),
      earnedAt: r.earned_at ? String(r.earned_at) : null,
    }))
    .sort((a, b) => String(b.earnedAt ?? '').localeCompare(String(a.earnedAt ?? '')));
}
