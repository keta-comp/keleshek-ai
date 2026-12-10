/**
 * Shaxsiy yo'l xaritasi holati.
 *
 * Reja test natijasidan roadmapEngine bilan quriladi. Server sozlangan bo'lsa
 * roadmaps / roadmap_stages / roadmap_tasks jadvallariga yoziladi, bo'lmasa
 * brauzerda saqlanadi va interfeys "faqat shu brauzerda" deb ochiq yozadi.
 * Progress hamisha vazifalardan qayta hisoblanadi — sahifaga soxta foiz chiqmaydi.
 */
import { create } from 'zustand';
import { tr } from '../i18n';
import { buildRoadmapPlan, addIsoDays, type RoadmapPlan } from '../lib/roadmapEngine';
import { toDateOnly } from '../lib/utils';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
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
}

interface Persisted {
  roadmap: RoadmapModel;
  savedAt: string;
  userId: string | null;
}

const STORAGE_KEY = 'keleshek:roadmap:v1';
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
  };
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

async function fetchServerRoadmap(userId: string): Promise<RoadmapModel | null> {
  const { data: head } = await supabase
    .from('roadmaps')
    .select('id, title, goal_career, goal_career_slug, summary, status, source, starts_on, target_date')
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
        .select('id, stage_id, title, description, task_type, due_date, is_completed, order_index')
        .in('stage_id', stageIds)
        .order('order_index')
    : { data: [] };

  const tasks = (taskRows ?? []).map(t => ({
    id: t.id as string,
    stageId: t.stage_id as string,
    title: t.title as string,
    description: (t.description as string | null) ?? null,
    taskType: (t.task_type as string) ?? 'general',
    dueDate: toDateOnly(t.due_date as string | null),
    isCompleted: Boolean(t.is_completed),
    orderIndex: (t.order_index as number) ?? 0,
  }));

  const stages = (stageRows ?? []).map(s => ({
    id: s.id as string,
    title: s.title as string,
    description: (s.description as string | null) ?? null,
    timeframe: (s.timeframe as string | null) ?? null,
    status: 'pending' as StageStatus,
    orderIndex: (s.order_index as number) ?? 0,
    tasks: tasks.filter(t => t.stageId === s.id),
  }));

  return {
    id: head.id as string,
    title: head.title as string,
    goalCareer: (head.goal_career as string | null) ?? null,
    goalCareerSlug: (head.goal_career_slug as string | null) ?? null,
    summary: (head.summary as string | null) ?? null,
    status: (head.status as string) ?? 'active',
    source: (head.source as string) ?? 'manual',
    startsOn: toDateOnly(head.starts_on as string | null),
    targetDate: toDateOnly(head.target_date as string | null),
    stages: withDerived(stages),
  };
}

/** Modelni DB'ga bosqichma-bosqich yozadi. Xatoda qismiy yozuv qolmasligi uchun ketma-ket. */
async function persistServerRoadmap(model: RoadmapModel, userId: string): Promise<RoadmapModel | null> {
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

export interface RoadmapState {
  roadmap: RoadmapModel | null;
  loading: boolean;
  generating: boolean;
  hydrated: boolean;
  storage: 'local' | 'server';
  notice: string | null;
  load: (force?: boolean) => Promise<void>;
  generate: (career?: Career) => Promise<void>;
  toggleTask: (taskId: string) => Promise<void>;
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

  load: async force => {
    if (get().hydrated && !force) return;
    const local = readLocal();
    if (local) set({ roadmap: local, storage: 'local', hydrated: true });

    const userId = useAuthStore.getState().user?.id;
    if (!userId || !isSupabaseConfigured) {
      set({ hydrated: true });
      return;
    }
    set({ loading: true });
    try {
      const remote = await fetchServerRoadmap(userId);
      if (remote) set({ roadmap: remote, storage: 'server', hydrated: true });
      else if (local) {
        // Brauzerdagi reja serverda yo'q — yozib o'tamiz, aks holda yo'qoladi.
        const saved = await persistServerRoadmap(local, userId);
        if (saved) set({ roadmap: saved, storage: 'server', hydrated: true });
      }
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
    const plan = buildRoadmapPlan({
      career: target,
      scoring,
      grade: Number.isFinite(grade) ? grade : null,
      startsOn: new Date(),
    });
    const model = planToModel(plan);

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

    const userId = useAuthStore.getState().user?.id;
    if (!userId || !isSupabaseConfigured || get().storage !== 'server') return;
    const task = nextStages.flatMap(s => s.tasks).find(t => t.id === taskId);
    if (!task) return;
    const { error } = await supabase
      .from('roadmap_tasks')
      .update({ is_completed: task.isCompleted, completed_at: task.isCompleted ? new Date().toISOString() : null })
      .eq('id', taskId);
    if (error) {
      set({ notice: tr('Vazifa serverda yangilanmadi — o‘zgarish faqat shu brauzerda.') });
      return;
    }
    const fresh = await fetchServerRoadmap(userId);
    if (fresh) set({ roadmap: fresh });
  },

  remove: async () => {
    const userId = useAuthStore.getState().user?.id;
    set({ roadmap: null, notice: null });
    writeLocal(null);
    if (userId && isSupabaseConfigured && get().storage === 'server') {
      await removeServerRoadmap(userId);
    }
  },

  dismissNotice: () => set({ notice: null }),
}));

/** Hisob almashganda reja shu foydalanuvchining bo'limidan qayta o'qiladi. */
bindUserStorage(() => {
  claimLegacy(STORAGE_KEY);
  useRoadmapStore.setState({ roadmap: null, hydrated: false, storage: 'local', notice: null });
});

async function removeServerRoadmap(userId: string) {
  await supabase.from('roadmaps').delete().eq('user_id', userId);
}
