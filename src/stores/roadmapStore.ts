/**
 * Shaxsiy yo'l xaritasi holati.
 *
 * Reja test natijasidan roadmapEngine bilan quriladi. Server sozlangan bo'lsa
 * roadmaps / roadmap_stages / roadmap_tasks jadvallariga yoziladi, bo'lmasa
 * brauzerda saqlanadi va interfeys "faqat shu brauzerda" deb ochiq yozadi.
 * Progress hamisha vazifalardan qayta hisoblanadi — sahifaga soxta foiz chiqmaydi.
 *
 * SMART ROADMAP qismi: o'quvchi jadvali (`learning_preferences` + `roadmaps`
 * ustunlari) dvigatelga kirish bo'ladi, kechikkan vazifalar `roadmap_rebalance`
 * orqali qayta taqsimlanadi (lokal rejimda xuddi shu matematika JS da), kunlik
 * hisob va yutuqlar `study_stats()` / `sync_achievements()` dan olinadi.
 */
import { create } from 'zustand';
import { tr } from '../i18n';
import { buildRoadmapPlan, addIsoDays, rescheduleSummary, type RoadmapPlan } from '../lib/roadmapEngine';
import { toDateOnly } from '../lib/utils';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  DEFAULT_SCHEDULE,
  bandMinutes,
  dayIndex,
  horizonChoiceDays,
  isPreferredTime,
  isStudyDay,
  isStudyLevel,
  isTimeBand,
  rebalanceDates,
  resolveSchedule,
  studyWeekdays,
  weekdayOf,
  weekNumberOf,
  type HorizonChoice,
  type PreferredTime,
  type StudyLevel,
  type StudySchedule,
  type TimeBand,
} from '../lib/studySchedule';
import { normalizeStats, scheduleFromPlanInputs, type StudyStats } from '../lib/studyStats';
import { loadCourseCatalog } from '../lib/courseCatalog';
import { courseForSubject } from '../lib/roadmapMaterials';
import { requestAi } from '../lib/ai';
import {
  buildRoadmapInput,
  validateInsight,
  type MaterialTitle,
  type RoadmapInsight,
} from '../lib/roadmapInsight';
import type { Career } from '../types';
import { useAuthStore } from './authStore';
import { useTestStore } from './testStore';
import { bindUserStorage, claimLegacy, userKey } from '../lib/userStorage';

export type StageStatus = 'pending' | 'in_progress' | 'completed';

export interface RoadmapTask {
  id: string;
  stageId: string;
  title: string;
  description: string | null;
  taskType: string;
  dueDate: string | null;
  isCompleted: boolean;
  orderIndex: number;
  /** Kunlik budjetdan hisoblangan taxmin — o'lchangan vaqt emas. */
  minutes: number;
  /** Reja boshidan hafta raqami (1 dan). */
  week: number | null;
  /** «Boshlandi» belgisi — interfeysda o'tgan vaqt shu sanadan ko'rsatiladi. */
  startedAt: string | null;
  /** Haqiqiy material havolasi — faqat katalogda mavjud kurs (`courses`). */
  refTable: string | null;
  refId: string | null;
  /** Dvigatel qoldirgan fan nomi — kurs topish uchun (DB'da saqlanmaydi). */
  subject?: string | null;
}

export interface RoadmapStage {
  id: string;
  title: string;
  description: string | null;
  timeframe: string | null;
  status: StageStatus;
  orderIndex: number;
  tasks: RoadmapTask[];
}

export interface RoadmapModel {
  id: string;
  title: string;
  goalCareer: string | null;
  goalCareerSlug: string | null;
  summary: string | null;
  status: string;
  source: string;
  startsOn: string | null;
  targetDate: string | null;
  stages: RoadmapStage[];
  /** Dvigatel kirishi — saqlangan; til almashganda reja shundan qayta quriladi. */
  schedule?: StudySchedule | null;
  timeBand?: TimeBand | null;
  replanCount?: number;
}

/** Onboarding javoblari (`learning_preferences`) — interfeys uchun yassi shakl. */
export interface StudyPreferences {
  timeBand: TimeBand | null;
  dailyMinutes: number | null;
  daysPerWeek: number | null;
  preferredTime: PreferredTime | null;
  level: StudyLevel | null;
  goalCareerSlug: string | null;
  goalCareer: string | null;
  horizonChoice: HorizonChoice | null;
  targetDate: string | null;
  setupDone: boolean;
  answers: Record<string, unknown>;
}

export const EMPTY_PREFERENCES: StudyPreferences = {
  timeBand: null,
  dailyMinutes: null,
  daysPerWeek: null,
  preferredTime: null,
  level: null,
  goalCareerSlug: null,
  goalCareer: null,
  horizonChoice: null,
  targetDate: null,
  setupDone: false,
  answers: {},
};

export interface RebalanceResult {
  moved: number;
  today: string;
  /** Lokal rejimda ham bir xil xabar chiqishi uchun vazifa nomlari. */
  titles: string[];
}

interface Persisted {
  roadmap: RoadmapModel;
  savedAt: string;
  userId: string | null;
}

const STORAGE_KEY = 'keleshek:roadmap:v1';
const PREFS_KEY = 'keleshek:study-prefs:v1';
const uid = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `r${Date.now()}${Math.floor(Math.random() * 1e6)}`;

function stageStatusFrom(tasks: RoadmapTask[]): StageStatus {
  if (tasks.length === 0) return 'pending';
  const done = tasks.filter(t => t.isCompleted).length;
  if (done === tasks.length) return 'completed';
  return done > 0 ? 'in_progress' : 'pending';
}

/** Vazifalardan kelib chiqadigan haqiqiy foiz (0 bo'lsa ham yashirmaymiz). */
export function progressOf(stages: RoadmapStage[]): number {
  const tasks = stages.flatMap(s => s.tasks);
  if (tasks.length === 0) return 0;
  return Math.round((100 * tasks.filter(t => t.isCompleted).length) / tasks.length);
}

function withDerived(stages: RoadmapStage[]): RoadmapStage[] {
  return stages
    .slice()
    .sort((a, b) => a.orderIndex - b.orderIndex)
    .map(stage => ({
      ...stage,
      status: stageStatusFrom(stage.tasks),
      tasks: stage.tasks.slice().sort((a, b) => a.orderIndex - b.orderIndex),
    }));
}

function planToModel(plan: RoadmapPlan): RoadmapModel {
  const stages: RoadmapStage[] = plan.stages.map(stage => {
    const stageId = uid();
    return {
      id: stageId,
      title: stage.title,
      description: stage.description,
      timeframe: stage.timeframe,
      status: 'pending' as StageStatus,
      orderIndex: stage.order_index,
      tasks: stage.tasks.map(task => ({
        id: uid(),
        stageId,
        title: task.title,
        description: task.description,
        taskType: task.task_type,
        dueDate: task.dueInDays == null ? null : addIsoDays(plan.startsOn, task.dueInDays),
        isCompleted: false,
        orderIndex: task.order_index,
        minutes: task.minutes || 45,
        week: task.week ?? (task.dueInDays == null ? null : Math.floor(task.dueInDays / 7) + 1),
        startedAt: null,
        refTable: null,
        refId: null,
        subject: task.subject ?? null,
      })),
    };
  });
  return {
    id: uid(),
    title: plan.title,
    goalCareer: plan.goalCareer,
    goalCareerSlug: plan.goalCareerSlug,
    summary: plan.summary,
    status: 'active',
    source: 'assessment',
    startsOn: plan.startsOn,
    targetDate: plan.targetDate,
    stages,
    schedule: plan.schedule,
    timeBand: plan.schedule ? scheduleBand(plan.schedule) : null,
    replanCount: 0,
  };
}

/**
 * Jadvaldan `time_band` ni tiklaydi — saqlangan band bo'lmasa eng yaqin
 * oyna olinadi (interfeysda aynan o'quvchi tanlagan oynani ko'rsatish uchun).
 */
function scheduleBand(schedule: StudySchedule): TimeBand {
  return (['s15_30', 's30_60', 'h1_2', 'h2_3', 'h3_plus'] as TimeBand[])
    .map(b => ({ b, diff: Math.abs(bandMinutes(b) - schedule.dailyMinutes) }))
    .sort((a, b) => a.diff - b.diff)[0].b;
}

function readLocal(): RoadmapModel | null {
  try {
    const raw = localStorage.getItem(userKey(STORAGE_KEY));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Persisted;
    const model = parsed?.roadmap;
    if (!model || !Array.isArray(model.stages) || model.stages.length === 0) return null;
    return { ...model, stages: withDerived(model.stages) };
  } catch {
    return null;
  }
}

function writeLocal(model: RoadmapModel | null) {
  try {
    if (!model) localStorage.removeItem(userKey(STORAGE_KEY));
    else localStorage.setItem(userKey(STORAGE_KEY), JSON.stringify({ roadmap: model, savedAt: new Date().toISOString(), userId: useAuthStore.getState().user?.id ?? null } satisfies Persisted));
  } catch {
    /* yopiq localStorage — reja faqat xotirada qoladi */
  }
}

function readLocalPrefs(): StudyPreferences | null {
  try {
    const raw = localStorage.getItem(userKey(PREFS_KEY));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { prefs?: StudyPreferences };
    return parsed?.prefs ?? null;
  } catch {
    return null;
  }
}

function writeLocalPrefs(prefs: StudyPreferences | null) {
  try {
    if (!prefs) localStorage.removeItem(userKey(PREFS_KEY));
    else localStorage.setItem(userKey(PREFS_KEY), JSON.stringify({ prefs, savedAt: new Date().toISOString() }));
  } catch {
    /* yopiq localStorage */
  }
}

async function fetchPreferences(userId: string): Promise<StudyPreferences | null> {
  const { data } = await supabase
    .from('learning_preferences')
    .select('time_band, daily_minutes, days_per_week, preferred_time, current_level, goal_career_slug, goal_career, horizon_choice, target_date, setup_done, answers')
    .eq('user_id', userId)
    .maybeSingle();
  if (!data) return null;
  return {
    timeBand: isTimeBand(data.time_band) ? data.time_band : null,
    dailyMinutes: typeof data.daily_minutes === 'number' ? data.daily_minutes : null,
    daysPerWeek: typeof data.days_per_week === 'number' ? data.days_per_week : null,
    preferredTime: isPreferredTime(data.preferred_time) ? data.preferred_time : null,
    level: isStudyLevel(data.current_level) ? data.current_level : null,
    goalCareerSlug: (data.goal_career_slug as string | null) ?? null,
    goalCareer: (data.goal_career as string | null) ?? null,
    horizonChoice: (['m1', 'm3', 'm6', 'm12', 'custom'] as string[]).includes(String(data.horizon_choice))
      ? (data.horizon_choice as HorizonChoice)
      : null,
    targetDate: toDateOnly(data.target_date as string | null),
    setupDone: Boolean(data.setup_done),
    answers: (data.answers && typeof data.answers === 'object' ? data.answers : {}) as Record<string, unknown>,
  };
}

/** Preferenslarni yozadi — server bo'lmasa brauzerga, xatoda `false`. */
async function persistPreferences(prefs: StudyPreferences, userId: string | null): Promise<boolean> {
  writeLocalPrefs(prefs);
  if (!userId || !isSupabaseConfigured) return false;
  const schedule = scheduleOf(prefs);
  const { error } = await supabase.from('learning_preferences').upsert(
    {
      user_id: userId,
      time_band: prefs.timeBand,
      daily_minutes: schedule.dailyMinutes,
      days_per_week: schedule.daysPerWeek,
      preferred_time: schedule.preferredTime,
      current_level: schedule.level,
      goal_career_slug: prefs.goalCareerSlug,
      goal_career: prefs.goalCareer,
      horizon_choice: prefs.horizonChoice,
      target_date: schedule.targetDate,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || null,
      setup_done: prefs.setupDone,
      answers: prefs.answers,
    },
    { onConflict: 'user_id' },
  );
  return !error;
}

/**
 * Interfeys/dvigatel jadvali. `horizonChoice` — o'quvchi tanlagan muddat;
 * `custom` bo'lsa `targetDate` sana bo'yicha ufq hisoblanadi.
 */
export function scheduleOf(prefs: StudyPreferences | null | undefined): StudySchedule {
  return resolveSchedule({
    dailyMinutes: prefs?.dailyMinutes ?? (prefs?.timeBand ? bandMinutes(prefs.timeBand) : DEFAULT_SCHEDULE.dailyMinutes),
    daysPerWeek: prefs?.daysPerWeek ?? DEFAULT_SCHEDULE.daysPerWeek,
    preferredTime: prefs?.preferredTime ?? DEFAULT_SCHEDULE.preferredTime,
    level: prefs?.level ?? DEFAULT_SCHEDULE.level,
    horizonDays: horizonChoiceDays(prefs?.horizonChoice),
    targetDate: prefs?.horizonChoice === 'custom' ? prefs?.targetDate ?? null : null,
  });
}

/** Reja + preferensdan dvigatel kirishi: saqlangan jadval asos, javoblar to'ldiradi. */
function mergeSchedule(model: RoadmapModel | null, prefs: StudyPreferences | null): StudySchedule {
  const fromPrefs = scheduleOf(prefs);
  if (!model?.schedule) return fromPrefs;
  return scheduleFromPlanInputs(
    {
      ...model.schedule,
      targetDate: model.schedule.targetDate ?? (prefs?.horizonChoice === 'custom' ? prefs?.targetDate : null),
    },
    fromPrefs,
  );
}

async function fetchServerRoadmap(userId: string): Promise<RoadmapModel | null> {
  const { data: head } = await supabase
    .from('roadmaps')
    .select('id, title, goal_career, goal_career_slug, summary, status, source, starts_on, target_date, time_band, daily_minutes, days_per_week, preferred_time, current_level, horizon_days, plan_inputs, replan_count')
    .eq('user_id', userId)
    .in('status', ['active', 'draft'])
    .order('updated_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!head) return null;

  const { data: stageRows } = await supabase
    .from('roadmap_stages')
    .select('id, title, description, timeframe, order_index')
    .eq('roadmap_id', head.id)
    .order('order_index');

  const stageIds = (stageRows ?? []).map(s => s.id as string);
  const { data: taskRows } = stageIds.length
    ? await supabase
        .from('roadmap_tasks')
        .select('id, stage_id, title, description, task_type, due_date, is_completed, order_index, minutes_est, week_no, started_at, ref_table, ref_id')
        .in('stage_id', stageIds)
        .order('order_index')
    : { data: [] };

  const startsOn = toDateOnly(head.starts_on as string | null);
  const tasks = (taskRows ?? []).map(t => {
    const due = toDateOnly(t.due_date as string | null);
    return {
      id: t.id as string,
      stageId: t.stage_id as string,
      title: t.title as string,
      description: (t.description as string | null) ?? null,
      taskType: (t.task_type as string) ?? 'general',
      dueDate: due,
      isCompleted: Boolean(t.is_completed),
      orderIndex: (t.order_index as number) ?? 0,
      minutes: typeof t.minutes_est === 'number' && t.minutes_est > 0 ? t.minutes_est : 45,
      week: typeof t.week_no === 'number' ? t.week_no : weekNumberOf(startsOn ?? '', due),
      startedAt: (t.started_at as string | null) ?? null,
      refTable: (t.ref_table as string | null) ?? null,
      refId: (t.ref_id as string | null) ?? null,
    };
  });

  const stages = (stageRows ?? []).map(s => ({
    id: s.id as string,
    title: s.title as string,
    description: (s.description as string | null) ?? null,
    timeframe: (s.timeframe as string | null) ?? null,
    status: 'pending' as StageStatus,
    orderIndex: (s.order_index as number) ?? 0,
    tasks: tasks.filter(t => t.stageId === s.id),
  }));

  const schedule = resolveSchedule({
    dailyMinutes: (head.daily_minutes as number | null) ?? null,
    daysPerWeek: (head.days_per_week as number | null) ?? null,
    preferredTime: isPreferredTime(head.preferred_time) ? head.preferred_time : undefined,
    level: isStudyLevel(head.current_level) ? head.current_level : undefined,
    horizonDays: (head.horizon_days as number | null) ?? null,
  });

  return {
    id: head.id as string,
    title: head.title as string,
    goalCareer: (head.goal_career as string | null) ?? null,
    goalCareerSlug: (head.goal_career_slug as string | null) ?? null,
    summary: (head.summary as string | null) ?? null,
    status: (head.status as string) ?? 'active',
    source: (head.source as string) ?? 'manual',
    startsOn,
    targetDate: toDateOnly(head.target_date as string | null),
    stages: withDerived(stages),
    schedule: head.plan_inputs ? scheduleFromPlanInputs(head.plan_inputs, schedule) : schedule,
    timeBand: isTimeBand(head.time_band) ? head.time_band : null,
    replanCount: Number(head.replan_count ?? 0) || 0,
  };
}

/** Modelni DB'ga bosqichma-bosqich yozadi. Xatoda qismiy yozuv qolmasligi uchun ketma-ket. */
async function persistServerRoadmap(model: RoadmapModel, userId: string): Promise<RoadmapModel | null> {
  const schedule = model.schedule ?? DEFAULT_SCHEDULE;
  const { data: roadmap, error: roadmapError } = await supabase
    .from('roadmaps')
    .insert({
      user_id: userId,
      title: model.title,
      goal_career: model.goalCareer,
      goal_career_slug: model.goalCareerSlug,
      summary: model.summary,
      status: 'active',
      source: model.source,
      progress: 0,
      starts_on: model.startsOn,
      target_date: model.targetDate,
      generated_at: new Date().toISOString(),
      time_band: model.timeBand ?? scheduleBand(schedule),
      daily_minutes: schedule.dailyMinutes,
      days_per_week: schedule.daysPerWeek,
      preferred_time: schedule.preferredTime,
      current_level: schedule.level,
      horizon_days: schedule.horizonDays ?? null,
      plan_inputs: schedule,
    })
    .select('id')
    .single();
  if (roadmapError || !roadmap) return null;

  const roadmapId = roadmap.id as string;
  const { data: stages, error: stageError } = await supabase
    .from('roadmap_stages')
    .insert(
      model.stages.map(s => ({
        roadmap_id: roadmapId,
        title: s.title,
        description: s.description,
        timeframe: s.timeframe,
        order_index: s.orderIndex,
        status: 'pending',
      })),
    )
    .select('id, order_index');
  if (stageError || !stages?.length) {
    await supabase.from('roadmaps').delete().eq('id', roadmapId);
    return null;
  }

  const idByOrder = new Map(stages.map(s => [s.order_index as number, s.id as string]));
  const taskRows = model.stages.flatMap(s =>
    s.tasks.map(t => {
      const stageId = idByOrder.get(s.orderIndex);
      return stageId
        ? {
            stage_id: stageId,
            user_id: userId,
            title: t.title,
            description: t.description,
            task_type: t.taskType,
            due_date: t.dueDate,
            is_completed: false,
            order_index: t.orderIndex,
            minutes_est: t.minutes || 45,
            week_no: t.week,
            ref_table: t.refTable,
            ref_id: t.refId,
          }
        : null;
    }).filter(Boolean),
  );
  const { error: taskError } = await supabase.from('roadmap_tasks').insert(taskRows);
  if (taskError) {
    await supabase.from('roadmaps').delete().eq('id', roadmapId);
    return null;
  }

  return fetchServerRoadmap(userId);
}

/**
 * Material havolalarini haqiqiy katalogdan topadi. Kurs topilmasa maydon bo'sh
 * qoladi — interfeysda havola chizilmaydi (uydirma resurs yo'q).
 */
async function attachMaterials(model: RoadmapModel): Promise<RoadmapModel> {
  let courses;
  try {
    courses = (await loadCourseCatalog()).courses;
  } catch {
    return model;
  }
  if (!courses.length) return model;
  const used = new Set<string>();
  return {
    ...model,
    stages: model.stages.map(stage => ({
      ...stage,
      tasks: stage.tasks.map(task => {
        const subject = (task as RoadmapTask & { subject?: string | null }).subject;
        const match = courseForSubject(subject, courses, used);
        if (!match) return task;
        used.add(match.id);
        return { ...task, refTable: 'courses', refId: match.id };
      }),
    })),
  };
}

/**
 * AIga yuboriladigan material nomi — faqat `courses` katalogidagi haqiqiy
 * yozuv. Katalog o'qilmasa hech qanday nom yuborilmaydi (model ixtiro qilmasin).
 */
async function materialTitles(): Promise<MaterialTitle> {
  try {
    const courses = (await loadCourseCatalog()).courses;
    const byId = new Map(courses.map(c => [c.id, c.title] as const));
    return task => (task.refTable === 'courses' && task.refId ? byId.get(task.refId) ?? null : null);
  } catch {
    return () => null;
  }
}

/** Vazifa jurnali — hodisa yozib bo'lmasa ham interfeys ishlashi uchun `void`. */
async function logTaskEvent(row: Record<string, unknown>) {  if (!isSupabaseConfigured) return;
  const userId = useAuthStore.getState().user?.id;
  if (!userId) return;
  await supabase.from('roadmap_task_logs').insert({ user_id: userId, ...row }).select('id').maybeSingle();
}

export interface RoadmapState {
  roadmap: RoadmapModel | null;
  loading: boolean;
  generating: boolean;
  hydrated: boolean;
  storage: 'local' | 'server';
  notice: string | null;
  preferences: StudyPreferences | null;
  prefsLoaded: boolean;
  savingPrefs: boolean;
  stats: StudyStats | null;
  statsLoading: boolean;
  rebalancing: boolean;
  /** Oxirgi qayta taqsimlash natijasi — interfeys «qayta joyladik» xabarini shu yerdan oladi. */
  lastRebalance: RebalanceResult | null;
  newBadges: string[];
  /** AI haftalik tahlili — validatsiyadan o'tmagan bo'lsa `null` (soxta kartochka yo'q). */
  insight: RoadmapInsight | null;
  insightLoading: boolean;
  insightError: string | null;
  load: (force?: boolean) => Promise<void>;
  generate: (career?: Career) => Promise<void>;
  toggleTask: (taskId: string) => Promise<void>;
  startTask: (taskId: string) => Promise<void>;
  logMaterialOpen: (task: RoadmapTask) => void;
  savePreferences: (prefs: StudyPreferences) => Promise<boolean>;
  refreshStats: () => Promise<void>;
  rebalance: () => Promise<RebalanceResult | null>;
  setRestDay: (dayIso: string, on: boolean) => Promise<void>;
  loadInsight: () => Promise<void>;
  remove: () => Promise<void>;
  dismissNotice: () => void;
}

export const useRoadmapStore = create<RoadmapState>((set, get) => ({
  roadmap: null,
  loading: false,
  generating: false,
  hydrated: false,
  storage: 'local',
  notice: null,
  preferences: null,
  prefsLoaded: false,
  savingPrefs: false,
  stats: null,
  statsLoading: false,
  rebalancing: false,
  lastRebalance: null,
  newBadges: [],
  insight: null,
  insightLoading: false,
  insightError: null,

  load: async force => {
    if (get().hydrated && !force) return;
    const local = readLocal();
    if (local) set({ roadmap: local, storage: 'local', hydrated: true });
    const localPrefs = readLocalPrefs();
    if (localPrefs) set({ preferences: localPrefs, prefsLoaded: true });

    const userId = useAuthStore.getState().user?.id;
    if (!userId || !isSupabaseConfigured) {
      // Hisobsiz rejimda javoblar brauzerdan olinadi — master-klass shunda ham ochiladi.
      set({ hydrated: true, prefsLoaded: true });
      return;
    }
    set({ loading: true });
    try {
      const [remote, prefs] = await Promise.all([fetchServerRoadmap(userId), fetchPreferences(userId)]);
      if (prefs) set({ preferences: prefs });
      set({ prefsLoaded: true });
      if (remote) set({ roadmap: remote, storage: 'server', hydrated: true });
      else if (local) {
        // Brauzerdagi reja serverda yo'q — yozib o'tamiz, aks holda yo'qoladi.
        const saved = await persistServerRoadmap(local, userId);
        if (saved) set({ roadmap: saved, storage: 'server', hydrated: true });
      }
      await get().refreshStats();
      // Ochilganda kechikkanlar bo'lsa — dvigatel ularni darhol joylashtiradi.
      if (get().roadmap && get().stats && get().stats!.lateCount > 0) await get().rebalance();
    } catch {
      set({ notice: tr('Serverdagi reja o‘qib bo‘lmadi — brauzerdagi nusxa ko‘rsatilmoqda.') });
    } finally {
      set({ loading: false, hydrated: true });
    }
  },

  generate: async career => {
    const userId = useAuthStore.getState().user?.id;
    const test = useTestStore.getState();
    const results = test.results ?? test.computeResults() ?? null;
    const scoring = test.scoring;
    if (!results?.length || !scoring) {
      set({ notice: tr('Reja uchun avval kasb testini yakunlang — dvigatel natijasi yo‘q.') });
      return;
    }
    const top = career ? results.find(r => r.career.slug === career.slug) : null;
    const target = top?.career ?? results[0].career;

    const gradeRaw = useAuthStore.getState().profile?.grade;
    const grade = gradeRaw ? Number.parseInt(String(gradeRaw).match(/\d+/)?.[0] ?? '', 10) : null;

    set({ generating: true, notice: null });
    const prefs = get().preferences;
    const schedule = prefs?.setupDone ? scheduleOf(prefs) : DEFAULT_SCHEDULE;
    const plan = buildRoadmapPlan({
      career: target,
      scoring,
      grade: Number.isFinite(grade) ? grade : null,
      startsOn: new Date(),
      schedule,
    });
    const model = await attachMaterials(planToModel(plan));

    if (!userId || !isSupabaseConfigured) {
      const local = { ...model, stages: withDerived(model.stages) };
      writeLocal(local);
      set({ roadmap: local, storage: 'local', generating: false, notice: null });
      return;
    }

    try {
      if (get().roadmap) await removeServerRoadmap(userId);
      const saved = await persistServerRoadmap(model, userId);
      if (saved) {
        set({ roadmap: saved, storage: 'server', generating: false });
        await get().refreshStats();
      } else {
        const local = { ...model, stages: withDerived(model.stages) };
        writeLocal(local);
        set({
          roadmap: local,
          storage: 'local',
          generating: false,
          notice: tr('Reja serverga yozib bo‘lmadi — faqat shu brauzerda saqlandi.'),
        });
      }
    } catch {
      set({ generating: false, notice: tr('Reja yaratishda xatolik — internet/backend holatini tekshiring.') });
    }
  },

  toggleTask: async taskId => {
    const current = get().roadmap;
    if (!current) return;
    const nextStages = withDerived(
      current.stages.map(s => ({
        ...s,
        tasks: s.tasks.map(t => (t.id === taskId ? { ...t, isCompleted: !t.isCompleted } : t)),
      })),
    );
    const next: RoadmapModel = { ...current, stages: nextStages };
    set({ roadmap: next });
    writeLocal(next);
    const toggled = nextStages.flatMap(s => s.tasks).find(t => t.id === taskId);

    const userId = useAuthStore.getState().user?.id;
    if (!userId || !isSupabaseConfigured || get().storage !== 'server') {
      await get().refreshStats();
      return;
    }
    if (!toggled) return;
    const { error } = await supabase
      .from('roadmap_tasks')
      .update({ is_completed: toggled.isCompleted, completed_at: toggled.isCompleted ? new Date().toISOString() : null })
      .eq('id', taskId);
    if (error) {
      set({ notice: tr('Vazifa serverda yangilanmadi — o‘zgarish faqat shu brauzerda.') });
      return;
    }
    void logTaskEvent({
      roadmap_id: current.id,
      task_id: taskId,
      action: toggled.isCompleted ? 'completed' : 'reopened',
      minutes: toggled.minutes || null,
    });
    const fresh = await fetchServerRoadmap(userId);
    if (fresh) set({ roadmap: fresh });
    await get().refreshStats();
  },

  /** «Boshlash» — haqiqiy vaqt belgisi; o'lchangan daqiqa uydirmaymiz. */
  startTask: async taskId => {
    const current = get().roadmap;
    if (!current) return;
    const stamp = new Date().toISOString();
    const nextStages = withDerived(
      current.stages.map(s => ({
        ...s,
        tasks: s.tasks.map(t => (t.id === taskId && !t.startedAt ? { ...t, startedAt: stamp } : t)),
      })),
    );
    const next: RoadmapModel = { ...current, stages: nextStages };
    set({ roadmap: next });
    writeLocal(next);
    const task = nextStages.flatMap(s => s.tasks).find(t => t.id === taskId);
    if (task && !task.isCompleted) {
      void logTaskEvent({ roadmap_id: current.id, task_id: taskId, action: 'started', minutes: task.minutes || null });
    }
    if (get().storage !== 'server' || !isSupabaseConfigured) return;
    const { error } = await supabase.from('roadmap_tasks').update({ started_at: stamp }).eq('id', taskId).is('started_at', null);
    if (error) set({ notice: tr('Vazifa serverda boshlanmadi — sana faqat shu brauzerda qoldi.') });
  },

  /**
   * «Materialni ochish» bosilganda jurnalga `material_opened` yoziladi —
   * shunda qaysi vazifa haqiqatan kursga olib kirgani ko'rinadi. Yozuv
   * muvaffaqiyatsiz bo'lsa interfeys baribir o'tadi (jurnal — yordamchi).
   */
  logMaterialOpen: task => {
    const current = get().roadmap;
    if (!current || !task.refId) return;
    void logTaskEvent({
      roadmap_id: current.id,
      task_id: task.id,
      action: 'material_opened',
      minutes: task.minutes || null,
    });
  },

  savePreferences: async prefs => {
    set({ savingPrefs: true });
    const userId = useAuthStore.getState().user?.id;
    let saved = false;
    try {
      saved = await persistPreferences(prefs, userId ?? null);
    } catch {
      saved = false;
    }
    set({ preferences: prefs, prefsLoaded: true, savingPrefs: false });
    if (!saved && userId && isSupabaseConfigured) {
      set({ notice: tr('Jadval serverga yozib bo‘lmadi — sozlamalar faqat shu brauzerda saqlandi.') });
    }

    /* Keste ózgarganda reja qatoridagi jadval ustunlari ham yangilanishi
       kerak: `plan_inputs` saqlangan bo'lsa `mergeSchedule` uni ustun qo'yadi,
       shuning uchun yangilanmasa mentor va xulosa eski budjetni bilib qoladi. */
    const current = get().roadmap;
    if (current) {
      const schedule = scheduleOf(prefs);
      const next: RoadmapModel = {
        ...current,
        schedule,
        timeBand: prefs.timeBand ?? scheduleBand(schedule),
        summary: rescheduleSummary(current.summary, schedule),
      };
      writeLocal(next);
      set({ roadmap: next });
      if (userId && isSupabaseConfigured && get().storage === 'server') {
        await supabase
          .from('roadmaps')
          .update({
            time_band: next.timeBand,
            daily_minutes: schedule.dailyMinutes,
            days_per_week: schedule.daysPerWeek,
            preferred_time: schedule.preferredTime,
            current_level: schedule.level,
            horizon_days: schedule.horizonDays ?? null,
            plan_inputs: schedule,
            summary: next.summary,
          })
          .eq('id', current.id);
      }
    }
    return saved;
  },

  refreshStats: async () => {
    const userId = useAuthStore.getState().user?.id;
    if (!userId || !isSupabaseConfigured || get().storage !== 'server') {
      set({ stats: null });
      return;
    }
    set({ statsLoading: true });
    try {
      const { data, error } = await supabase.rpc('study_stats');
      set({ stats: error ? null : normalizeStats(data), statsLoading: false });
      const { data: earned } = await supabase.rpc('sync_achievements');
      if (Array.isArray(earned) && earned.length) set({ newBadges: earned.map(String) });
    } catch {
      set({ stats: null, statsLoading: false });
    }
  },

  /**
   * Kechikkan vazifalarni qayta joylaydi. Serverda `roadmap_rebalance()`,
   * lokal rejimda xuddi shu qoidalar JS da (`rebalanceDates`) ishlatiladi —
   * ikkala yo'l bir xil sanalarga kelishi test bilan tekshirilgan.
   */
  rebalance: async () => {
    const current = get().roadmap;
    if (!current) return null;
    const userId = useAuthStore.getState().user?.id;
    const schedule = mergeSchedule(current, get().preferences);
    set({ rebalancing: true });
    try {
      if (userId && isSupabaseConfigured && get().storage === 'server') {
        const { data, error } = await supabase.rpc('roadmap_rebalance', { p_roadmap_id: current.id });
        if (error || !data) {
          set({ rebalancing: false, notice: tr('Vazifalarni qayta taqsimlab bo‘lmadi — internet/backend holatini tekshiring.') });
          return null;
        }
        const fresh = await fetchServerRoadmap(userId);
        if (fresh) set({ roadmap: fresh });
        await get().refreshStats();
        const moved = Number((data as { moved?: number }).moved ?? 0);
        const result: RebalanceResult = { moved, today: String((data as { today?: string }).today ?? '').slice(0, 10), titles: [] };
        set({ rebalancing: false, lastRebalance: moved ? result : null });
        return result;
      }

      const tasks = current.stages.flatMap(s => s.tasks);
      const todayIso = toDateOnly(new Date().toISOString()) ?? new Date().toISOString().slice(0, 10);
      const weekdays = studyWeekdays(schedule.daysPerWeek, weekdayOf(current.startsOn ?? todayIso) ?? 0);
      const moved = rebalanceDates({
        todayIso,
        weekdays,
        schedule,
        tasks: tasks.map(t => ({ id: t.id, dueDate: t.dueDate, minutes: t.minutes })),
      });
      if (!moved.length) {
        set({ rebalancing: false, lastRebalance: null });
        return { moved: 0, today: todayIso, titles: [] };
      }
      const byId = new Map(moved.map(m => [m.id, m.to]));
      const titles = tasks.filter(t => byId.has(t.id)).map(t => t.title);
      const next: RoadmapModel = {
        ...current,
        stages: withDerived(
          current.stages.map(s => ({
            ...s,
            tasks: s.tasks.map(t => {
              const to = byId.get(t.id);
              if (!to) return t;
              return { ...t, dueDate: to, week: weekNumberOf(current.startsOn ?? to, to) ?? t.week };
            }),
          })),
        ),
      };
      writeLocal(next);
      set({ roadmap: next, rebalancing: false, lastRebalance: { moved: moved.length, today: todayIso, titles } });
      return { moved: moved.length, today: todayIso, titles };
    } finally {
      set({ rebalancing: false });
    }
  },

  setRestDay: async (dayIso, on) => {
    const prev = get().stats;
    writeLocal(get().roadmap);
    if (!isSupabaseConfigured || get().storage !== 'server') {
      if (prev) {
        const days = new Map(prev.days.map(d => [d.day, d]));
        days.set(dayIso, { day: dayIso, done: days.get(dayIso)?.done ?? 0, rest: on });
        set({ stats: { ...prev, days: [...days.values()].sort((a, b) => a.day.localeCompare(b.day)) } });
      }
      return;
    }
    const { error } = await supabase.rpc('set_rest_day', { p_day: dayIso, p_on: on });
    if (error) {
      set({ notice: tr('Dam olish kunini belgilab bo‘lmadi — backend holatini tekshiring.') });
      return;
    }
    await get().refreshStats();
  },

  loadInsight: async () => {
    const model = get().roadmap;
    if (!model || get().insightLoading) return;
    set({ insightLoading: true, insightError: null });
    try {
      const input = buildRoadmapInput(model, get().stats, {
        materialFor: await materialTitles(),
        schedule: mergeSchedule(model, get().preferences),
      });
      if (!input) {
        set({ insight: null, insightLoading: false, insightError: tr('Tahlil uchun reja vazifalari topilmadi.') });
        return;
      }
      const res = await requestAi({ action: 'plan_roadmap', roadmap: input });
      const insight = validateInsight(
        res.plan,
        input.tasks.map(t => t.ref),
        res.source ?? 'rules',
      );
      set({
        insight,
        insightLoading: false,
        insightError: insight ? null : res.message ?? tr('AI bu hafta uchun maslahat bera olmadi.'),
      });
    } catch {
      set({ insight: null, insightLoading: false, insightError: tr('AI bu hafta uchun maslahat bera olmadi.') });
    }
  },

  remove: async () => {
    const userId = useAuthStore.getState().user?.id;
    set({ roadmap: null, notice: null, stats: null, lastRebalance: null, newBadges: [] });
    writeLocal(null);
    if (userId && isSupabaseConfigured && get().storage === 'server') {
      await removeServerRoadmap(userId);
    }
  },

  dismissNotice: () => set({ notice: null, lastRebalance: null }),
}));

/** Hisob almashganda reja shu foydalanuvchining bo'limidan qayta o'qiladi. */
bindUserStorage(() => {
  claimLegacy(STORAGE_KEY);
  useRoadmapStore.setState({
    roadmap: null,
    hydrated: false,
    storage: 'local',
    notice: null,
    preferences: null,
    prefsLoaded: false,
    stats: null,
    lastRebalance: null,
    newBadges: [],
  insight: null,
  insightLoading: false,
  insightError: null,
  });
});

async function removeServerRoadmap(userId: string) {
  await supabase.from('roadmaps').delete().eq('user_id', userId);
}

/** Dashboard uchun «bugun» — server sanasi bo'lsa shu, bo'lmasa brauzer sanasi. */
export function todayIso(stats: StudyStats | null): string {
  const fromServer = stats?.today ?? '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(fromServer)) return fromServer;
  return new Date().toISOString().slice(0, 10);
}

/** Rejadagi kun ko'rsatkichi — jadvalga kirmagan kunlar ham «o'qish kuni emas» deb beriladi. */
export function isPlannedStudyDay(model: RoadmapModel | null, prefs: StudyPreferences | null, iso: string): boolean {
  const schedule = mergeSchedule(model, prefs);
  const anchor = weekdayOf(model?.startsOn ?? iso) ?? 0;
  return isStudyDay(iso, studyWeekdays(schedule.daysPerWeek, anchor)) && (dayIndex(iso) ?? 0) >= (dayIndex(model?.startsOn ?? iso) ?? 0);
}

export { mergeSchedule };
