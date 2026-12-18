/**
 * O'quv jadvali matematiikasi — dvigatel, interfeys va DB rebalanceri uchun
 * yagona manba.
 *
 * Barcha funksiya toza va deterministik: kirish bir xil bo'lsa chiqish ham bir
 * xil. Bu shart, chunki `relabelRoadmap` saqlangan rejani joriy tildan qayta
 * quradi — agar sana/daqiqa hisobi siljisa, matn mosligi buziladi.
 */
import { tr } from '../i18n';

/** Onboarding 1-savol: kunlik vaqt oynasi. */
export type TimeBand = 's15_30' | 's30_60' | 'h1_2' | 'h2_3' | 'h3_plus';
/** Onboarding 3-savol: qulay vaqt. */
export type PreferredTime = 'morning' | 'daytime' | 'evening' | 'varies';
/** Onboarding 4-savol: hozirgi bilim darajasi. */
export type StudyLevel = 'beginner' | 'intermediate' | 'good' | 'advanced';

export interface StudySchedule {
  dailyMinutes: number;
  daysPerWeek: number;
  preferredTime: PreferredTime;
  level: StudyLevel;
  /** Reja ufqi (kun). `targetDate` berilsa shundan hisoblanadi. */
  horizonDays?: number | null;
  /** Oxirgi muddat (ISO sana) — imtihon/kun tanlansa. */
  targetDate?: string | null;
}

export const TIME_BANDS: TimeBand[] = ['s15_30', 's30_60', 'h1_2', 'h2_3', 'h3_plus'];
export const PREFERRED_TIMES: PreferredTime[] = ['morning', 'daytime', 'evening', 'varies'];
export const STUDY_LEVELS: StudyLevel[] = ['beginner', 'intermediate', 'good', 'advanced'];
/** 2-savol: haftada necha kun. */
export const DAYS_PER_WEEK = [3, 4, 5, 6, 7] as const;
/** 6-savol: muddat variantlari (oy). `custom` — o'z sanasi. */
export type HorizonChoice = 'm1' | 'm3' | 'm6' | 'm12' | 'custom';
export const HORIZON_CHOICES: HorizonChoice[] = ['m1', 'm3', 'm6', 'm12', 'custom'];

/** Oyna uchun vakillik daqiqa — UI'da «15–30 daqiqa» matni band kodidan olinadi. */
const BAND_MINUTES: Record<TimeBand, number> = {
  s15_30: 25,
  s30_60: 45,
  h1_2: 90,
  h2_3: 150,
  h3_plus: 200,
};

export function bandMinutes(band: string | null | undefined): number {
  return BAND_MINUTES[band as TimeBand] ?? 45;
}

export function isTimeBand(value: unknown): value is TimeBand {
  return typeof value === 'string' && (TIME_BANDS as string[]).includes(value);
}
export function isPreferredTime(value: unknown): value is PreferredTime {
  return typeof value === 'string' && (PREFERRED_TIMES as string[]).includes(value);
}
export function isStudyLevel(value: unknown): value is StudyLevel {
  return typeof value === 'string' && (STUDY_LEVELS as string[]).includes(value);
}

/**
 * Daraja rejavaga ta'sir qiladi: boshlang'ichda har bir vazifaga ko'proq
 * vaqt, yuqori darajada kamroq. Bu — o'quv yukini moslash, ma'lumotni emas.
 */
export function levelPace(level: StudyLevel | null | undefined): number {
  if (level === 'beginner') return 1.2;
  if (level === 'good') return 0.9;
  if (level === 'advanced') return 0.8;
  return 1;
}

/** Qulay vaqt uchun kun oralig'i — faqat tavsiva slayt, majburiy vaqt emas. */
export function timeSlotLabel(time: PreferredTime | null | undefined): string {
  if (time === 'morning') return '07:00–09:00';
  if (time === 'daytime') return '12:00–15:00';
  if (time === 'evening') return '18:00–20:00';
  return '';
}

/** Onboarding variantlari — yozuv kaliti (DB'da saqlanadi) + interfeys matni. */
export const TIME_BAND_LABEL: Record<TimeBand, string> = {
  s15_30: "15–30 daqiqa",
  s30_60: "30–60 daqiqa",
  h1_2: "1–2 soat",
  h2_3: "2–3 soat",
  h3_plus: "3+ soat",
};
export const PREFERRED_TIME_LABEL: Record<PreferredTime, string> = {
  morning: "Ertalab",
  daytime: "Kunduzi",
  evening: "Kechqurun",
  varies: "Vaqtim har xil",
};
export const STUDY_LEVEL_LABEL: Record<StudyLevel, string> = {
  beginner: "Boshlang'ich",
  intermediate: "O'rta",
  good: 'Yaxshi',
  advanced: 'Yuqori',
};
export const HORIZON_LABEL: Record<HorizonChoice, string> = {
  m1: '1 oy',
  m3: '3 oy',
  m6: '6 oy',
  m12: '12 oy',
  custom: "O'zim muddat belgilayman",
};

export function bandLabel(band: TimeBand): string {
  return tr(TIME_BAND_LABEL[band]);
}
export function preferredTimeLabel(time: PreferredTime): string {
  return tr(PREFERRED_TIME_LABEL[time]);
}
export function levelLabel(level: StudyLevel): string {
  return tr(STUDY_LEVEL_LABEL[level]);
}
export function horizonLabel(choice: HorizonChoice): string {
  return tr(HORIZON_LABEL[choice]);
}

export const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 86_400_000;

/** O'quvchi javob bermagan holat — avvalgi dvigatel xulqini saqlaydi. */
export const DEFAULT_SCHEDULE: StudySchedule = {
  dailyMinutes: 45,
  daysPerWeek: 5,
  preferredTime: 'varies',
  level: 'intermediate',
};

export const MIN_DAILY_MINUTES = 10;
export const MAX_DAILY_MINUTES = 240;

/**
 * `resolveSchedule` kirishi — DB yozuvidan kelgan maydonlar `null` bo'lishi
 * mumkin, shuning uchun har biri bo'sh qabul qilinadi va standardga qaytadi.
 */
export type ScheduleInput = { [K in keyof StudySchedule]?: StudySchedule[K] | null };

/** Kirishni chegaralaydi: brauzerdagi yozuv buzilgan bo'lsa ham reja quriladi. */
export function resolveSchedule(raw?: ScheduleInput | null): StudySchedule {
  const time = raw?.preferredTime;
  const level = raw?.level;
  return {
    dailyMinutes: clampInt(raw?.dailyMinutes ?? DEFAULT_SCHEDULE.dailyMinutes, MIN_DAILY_MINUTES, MAX_DAILY_MINUTES),
    daysPerWeek: clampInt(raw?.daysPerWeek ?? DEFAULT_SCHEDULE.daysPerWeek, 1, 7),
    preferredTime: isPreferredTime(time) ? time : DEFAULT_SCHEDULE.preferredTime,
    level: isStudyLevel(level) ? level : DEFAULT_SCHEDULE.level,
    horizonDays: Number.isFinite(raw?.horizonDays as number) ? clampInt(raw!.horizonDays!, 21, 1460) : null,
    targetDate: ISO_DAY.test(String(raw?.targetDate ?? '')) ? String(raw?.targetDate) : null,
  };
}

/** `m1 | m3 | m6 | m12 | custom` → kun soni (custom — o'z sanasi). */
export function horizonChoiceDays(choice: string | null | undefined): number | null {
  if (choice === 'm1') return 30;
  if (choice === 'm3') return 90;
  if (choice === 'm6') return 182;
  if (choice === 'm12') return 365;
  return null;
}

/** `2026-12-15` → UTC epoch kuni (soat mintaqasiga bog'liq emas). */
export function dayIndex(iso: string | null | undefined): number | null {
  if (!iso || !ISO_DAY.test(iso)) return null;
  const t = Date.parse(`${iso}T00:00:00Z`);
  return Number.isNaN(t) ? null : Math.round(t / DAY_MS);
}

export function isoFromDayIndex(index: number): string {
  return new Date(index * DAY_MS).toISOString().slice(0, 10);
}

/**
 * «Bugun» kuni — qurilmaning calendar kuni (`YYYY-MM-DD`).
 * `toISOString()` UTC kunini beradi: Toshkentda 00:00–05:00 oralig'ida u
 * kechagi kun, «bugun» belgisi va rebalance bir kun siljiydi. Server ham kunni
 * shu zonada sanaydi (`study_timezone`: mijoz qurilma zonasini yuboradi,
 * sozlanmasa Asia/Tashkent).
 */
export function todayInStudyZone(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** 0 = dushanba…6 = yakshanba (o'zbek maktab haftasi dushanbadan boshlanadi). */
export function weekdayOf(iso: string | null | undefined): number | null {
  const idx = dayIndex(iso);
  return idx === null ? null : weekdayAtIndex(idx);
}

/**
 * Epoch kuni 0 = 1970-01-01 = payshanba, ya'ni 0=dushanba hisobida 3.
 * Kun indeksidan haftaning haqiqiy kunini olishda shu siljish kerak — aks
 * holda «o'qish kunlari» 3 kun oldinga suriladi (SQL tomoni `isodow`
 * orqali to'g'ri hisoblaydi, JS ham shu natijaga kelishi shart).
 */
export const EPOCH_WEEKDAY = 3;

/**
 * `index` — kun indeksi; `anchor` — 0-indexning haftaning kuni. Reja
 * nisbiy kunlari uchun anchor = weekdayOf(boshlanish), absolyut epoch
 * kunlari uchun EPOCH_WEEKDAY.
 */
export function weekdayAtIndex(index: number, anchor = EPOCH_WEEKDAY): number {
  return (((index + anchor) % 7) + 7) % 7;
}

/**
 * Haftaning o'qish kunlari (0–6). Tanlangan kun soni haftaga bir tekis
 * tarqaladi, shuning uchun 3 kunlik rejada ham ketma-ket 3 kun bo'lmaydi.
 * `anchor` — reja boshlangan kun; dushanba emas, o'quvchining boshlangan kuni.
 */
export function studyWeekdays(daysPerWeek: number, anchor = 0): number[] {
  const n = Math.max(1, Math.min(7, Math.round(daysPerWeek || 5)));
  if (n >= 7) return [0, 1, 2, 3, 4, 5, 6];
  const set = new Set<number>();
  for (let i = 0; i < n; i += 1) {
    set.add((Math.round((i * 7) / n) + anchor) % 7);
  }
  // To'qnashuv bo'lsa (masalan n=6) qo'shni bo'sh kunni olamiz.
  let cursor = 0;
  while (set.size < n && cursor < 7) {
    if (!set.has(cursor)) set.add(cursor);
    cursor += 1;
  }
  return [...set].sort((a, b) => a - b);
}

export function isStudyDay(iso: string | null | undefined, weekdays: number[]): boolean {
  const wd = weekdayOf(iso);
  return wd !== null && weekdays.includes(wd);
}

/**
 * `from`-dan (kun indeksi) boshlab keyingi o'qish kuni. Indeks qaysi freymda
 * ekanligi `anchor` orqali beriladi: absolyut epoch kunlari uchun
 * EPOCH_WEEKDAY, reja boshidan nisbiy kunlar uchun weekdayOf(boshlanish).
 */
export function nextStudyDay(from: number, weekdays: number[], anchor = EPOCH_WEEKDAY): number {
  for (let i = 0; i < 14; i += 1) {
    if (weekdays.includes(weekdayAtIndex(from + i, anchor))) return from + i;
  }
  return from;
}

/** `from`-dan orqaga — eng yaqin (o'zini yoki oldingi) o'qish kuni. */
export function prevStudyDay(from: number, weekdays: number[], anchor = EPOCH_WEEKDAY): number {
  for (let i = 0; i < 14; i += 1) {
    if (weekdays.includes(weekdayAtIndex(from - i, anchor))) return from - i;
  }
  return from;
}

/** Kunlik budjet bo'yicha bir kunra eng ko'p vazifa — to'planib qolmasligi uchun. */
export function maxTasksPerDay(dailyMinutes: number, minutesPerTask: number): number {
  const per = Math.max(10, minutesPerTask);
  return Math.max(1, Math.min(4, Math.floor(Math.max(15, dailyMinutes) / per)));
}

/** Haftalik rejaning bo'limi (hafta raqami) — 1 dan boshlanadi. */
export function weekNumberOf(startIso: string, dueIso: string | null): number | null {
  const start = dayIndex(startIso);
  const due = dayIndex(dueIso);
  if (start === null || due === null || due < start) return null;
  return Math.floor((due - start) / 7) + 1;
}

/**
 * Bosqich ichidagi vazifalarni o'qish kunlariga joylashtiradi.
 *
 * Qaytadi: har vazifa uchun `{ dayOffset, minutes }` — `dayOffset` bosqich
 * boshidan kun soni. Siyosat:
 *   - vazifa faqat o'qish kuniga tushadi;
 *   - bir kunda `maxTasksPerDay` dan ko'p vazifa bo'lmaydi;
 *   - kunlik daqiqa budjeti bosilmaydi;
 *   - sig'im yetmasa bosqich oxiridan chiqqin kunlarga suriladi (reja
 *     zichligi buzilmasligi uchun), ya'ni bo'sh bo'lmagan kunlar dolzarb.
 *
 * `anchorWeekday` — 0-kun (reja boshlanishi) haftaning qaysi kuni ekanligi.
 * Kunlar bosqich boshidan nisbiy, `weekdays` esa haqiqiy hafta kunlari
 * (0=dushanba) bo'lgani uchun siljishni shu yerdan olamiz.
 */
export function distributeTasks(opts: {
  schedule: StudySchedule;
  stageFromDay: number;
  stageToDay: number;
  taskCount: number;
  weekdays: number[];
  anchorWeekday?: number;
}): { dayOffset: number; minutes: number }[] {
  const { schedule, stageFromDay, stageToDay, taskCount, weekdays } = opts;
  const anchor = opts.anchorWeekday ?? EPOCH_WEEKDAY;
  if (taskCount <= 0) return [];

  const span = Math.max(1, stageToDay - stageFromDay);
  const studyDaysInSpan = Math.max(1, Math.round((span * Math.min(7, schedule.daysPerWeek)) / 7));
  const totalMinutes = Math.max(30, schedule.dailyMinutes * studyDaysInSpan);
  const base = Math.round((totalMinutes / taskCount) * levelPace(schedule.level));
  /**
   * Bir vazifa kunlik budjetdan oshmaydi: «kuniga 15–30 daqiqa» degan
   * o'quvchiga 90 daqiqalik vazifa qo'yish reja emas, buzilgan va'dadir.
   */
  const minutesPerTask = clampInt(base, 10, Math.min(90, Math.max(10, schedule.dailyMinutes)));
  const daily = Math.max(minutesPerTask, Math.max(15, schedule.dailyMinutes));
  const perDay = maxTasksPerDay(schedule.dailyMinutes, minutesPerTask);
  /** Bosqich ichidagi so'nggi o'qish kuni — sig'im yetmasa shu yerga to'planadi. */
  let lastDay = stageFromDay;
  for (let i = 0; i <= span; i += 1) if (weekdays.includes(weekdayAtIndex(stageFromDay + i, anchor))) lastDay = stageFromDay + i;

  const out: { dayOffset: number; minutes: number }[] = [];
  let day = nextStudyDay(stageFromDay, weekdays, anchor);
  let usedToday = 0;
  let countToday = 0;

  for (let i = 0; i < taskCount; i += 1) {
    const overflow = countToday >= perDay || usedToday + minutesPerTask > daily;
    if (overflow && day < lastDay) {
      day = nextStudyDay(day + 1, weekdays, anchor);
      usedToday = 0;
      countToday = 0;
    }
    out.push({ dayOffset: clampInt(day - stageFromDay, 0, span), minutes: minutesPerTask });
    usedToday += minutesPerTask;
    countToday += 1;
  }
  return out;
}

export function clampInt(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(Number.isFinite(value) ? value : min)));
}

/**
 * Bajarilmagan va o'tib ketgan vazifalarni keyingi o'qish kunlariga
 * qayta taqsimlaydi. `capacity` — har bir kelgusi o'qish kunida qolgan
 * daqiqa; shu chegara tufayli bir kunda yig'ilib qolmaydi.
 */
export function rebalanceDates(opts: {
  todayIso: string;
  weekdays: number[];
  schedule: StudySchedule;
  tasks: { id: string; dueDate: string | null; minutes: number }[];
}): { id: string; from: string | null; to: string }[] {
  const { todayIso, weekdays, schedule, tasks } = opts;
  const today = dayIndex(todayIso);
  if (today === null) return [];

  const minutesOf = (t: { minutes: number }) => clampInt(t.minutes || 45, 10, 90);
  const late = tasks
    .filter(t => {
      const due = dayIndex(t.dueDate);
      return due !== null && due < today;
    })
    .sort((a, b) => (dayIndex(a.dueDate) ?? 0) - (dayIndex(b.dueDate) ?? 0));
  if (late.length === 0) return [];

  /** Kelgusi kunlardagi band joy: muddati kelgan bajarilmagan vazifalar. */
  const load = new Map<number, { minutes: number; tasks: number }>();
  for (const t of tasks) {
    const due = dayIndex(t.dueDate);
    if (due === null || due < today) continue;
    const slot = load.get(due) ?? { minutes: 0, tasks: 0 };
    slot.minutes += minutesOf(t);
    slot.tasks += 1;
    load.set(due, slot);
  }

  const daily = Math.max(15, schedule.dailyMinutes);
  const moved: { id: string; from: string | null; to: string }[] = [];
  let cursor = nextStudyDay(today, weekdays);

  for (const task of late) {
    const minutes = minutesOf(task);
    let guard = 0;
    while (guard < 400) {
      const slot = load.get(cursor) ?? { minutes: 0, tasks: 0 };
      if (slot.minutes + minutes <= daily && slot.tasks < maxTasksPerDay(daily, minutes)) {
        load.set(cursor, { minutes: slot.minutes + minutes, tasks: slot.tasks + 1 });
        moved.push({ id: task.id, from: task.dueDate, to: isoFromDayIndex(cursor) });
        break;
      }
      cursor = nextStudyDay(cursor + 1, weekdays);
      guard += 1;
    }
  }
  return moved;
}

/**
 * Kunlik jadval bo'yicha «bugun nima qoldi» hisobi. Dashboard va
 * «qolgan vaqt» ko'rsatkichi shu yerdan oladi — qatorlar sanadan keladi.
 */
export function tasksOnDay<T extends { dueDate: string | null; isCompleted: boolean; minutes: number }>(
  tasks: T[],
  dayIso: string,
): { list: T[]; minutesLeft: number; doneCount: number } {
  const list = tasks.filter(t => t.dueDate === dayIso);
  return {
    list,
    minutesLeft: list.filter(t => !t.isCompleted).reduce((n, t) => n + clampInt(t.minutes || 45, 10, 90), 0),
    doneCount: list.filter(t => t.isCompleted).length,
  };
}
