/**
 * Kasb test natijasidan yo'l xaritasini quradi va bazaga yozadi.
 *
 * Dvigatel (`buildRoadmapPlan`) web bilan bir xil fayldan keladi — natijalar
 * ikki tomonda ham bir xil bo'lishi uchun. Dvigatel `career.roadmap`
 * matnini talab qiladi, u bazada saqlanmaydi (tahririyat matni), shuning uchun
 * karta statik katalogdan olinadi — xuddi `careerSource.ts` dagidek.
 */
import { careers as staticCareers } from '@/data/careers';
import { addIsoDays, buildRoadmapPlan, type RoadmapPlan } from '@/lib/roadmapEngine';
import {
  TIME_BANDS,
  bandMinutes,
  resolveSchedule,
  type StudySchedule,
  type TimeBand,
} from '@/lib/studySchedule';
import type { Career } from '@/types';
import { fetchPreferences } from './api';
import { loadStoredScoring } from './resultRestore';
import { supabase } from './supabase';

export type PlanError = 'no-result' | 'no-career' | 'write-failed';

function nearestBand(schedule: StudySchedule): TimeBand {
  return [...TIME_BANDS].sort(
    (a, b) => Math.abs(bandMinutes(a) - schedule.dailyMinutes) - Math.abs(bandMinutes(b) - schedule.dailyMinutes),
  )[0];
}

/** Test slugi bo'yicha kasb kartasi — yo'l xaritasi matni shu kartada. */
function careerBySlug(slug: string | null): Career | null {
  if (!slug) return null;
  const hit = staticCareers.find(c => c.slug === slug);
  if (hit) return hit as unknown as Career;
  const loose = slug.toLowerCase().replace(/['’`]/g, '');
  return (
    (staticCareers.find(c => String(c.slug).toLowerCase().replace(/['’`]/g, '') === loose) as unknown as Career) ?? null
  );
}

/** O'quvchida reja bormi — mavjud rejani buzmaslik uchun tekshiriladi. */
export async function hasOwnRoadmap(userId: string): Promise<boolean> {
  const { count, error } = await supabase
    .from('roadmaps')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId);
  return error ? false : (count ?? 0) > 0;
}

async function writePlan(plan: RoadmapPlan, userId: string): Promise<boolean> {
  const schedule = plan.schedule;
  const { data: roadmap, error: headError } = await supabase
    .from('roadmaps')
    .insert({
      user_id: userId,
      title: plan.title,
      goal_career: plan.goalCareer,
      goal_career_slug: plan.goalCareerSlug,
      summary: plan.summary,
      status: 'active',
      source: 'assessment',
      progress: 0,
      starts_on: plan.startsOn,
      target_date: plan.targetDate,
      generated_at: new Date().toISOString(),
      time_band: nearestBand(schedule),
      daily_minutes: schedule.dailyMinutes,
      days_per_week: schedule.daysPerWeek,
      preferred_time: schedule.preferredTime,
      current_level: schedule.level,
      horizon_days: schedule.horizonDays ?? null,
      plan_inputs: schedule,
    })
    .select('id')
    .single();
  if (headError || !roadmap) return false;

  const roadmapId = roadmap.id as string;
  const { data: stages, error: stageError } = await supabase
    .from('roadmap_stages')
    .insert(
      plan.stages.map(s => ({
        roadmap_id: roadmapId,
        title: s.title,
        description: s.description,
        timeframe: s.timeframe,
        order_index: s.order_index,
        status: 'pending',
      })),
    )
    .select('id, order_index');
  if (stageError || !stages?.length) {
    await supabase.from('roadmaps').delete().eq('id', roadmapId);
    return false;
  }

  const stageByOrder = new Map(stages.map(s => [s.order_index as number, s.id as string]));
  const taskRows = plan.stages.flatMap(s => {
    const stageId = stageByOrder.get(s.order_index);
    if (!stageId) return [];
    return s.tasks.map((task, i) => ({
      stage_id: stageId,
      user_id: userId,
      title: task.title,
      description: task.description,
      task_type: task.task_type,
      due_date: task.dueInDays == null ? null : addIsoDays(plan.startsOn, task.dueInDays),
      is_completed: false,
      order_index: i,
      minutes_est: task.minutes || 45,
      week_no: task.week,
      ref_table: null,
      ref_id: null,
    }));
  });
  const { error: taskError } = await supabase.from('roadmap_tasks').insert(taskRows);
  if (taskError) {
    await supabase.from('roadmaps').delete().eq('id', roadmapId);
    return false;
  }
  return true;
}

/**
 * O'quvchining oxirgi test natijasidan reja quradi.
 * `grade` — profildagi sinf; dvigatel ufqini shunga qarab qisqartiradi.
 * Mavjud reja o'chirilmaydi: `replace: true` aniq aytilmasa, reja bor bo'lsa
 * hech narsa yozilmaydi va `{ ok: true, existed: true }` qaytadi.
 */
export async function createRoadmapFromResult(
  userId: string,
  grade?: number | null,
  opts?: { replace?: boolean },
): Promise<{ ok: boolean; existed?: boolean; error?: PlanError }> {
  if (!opts?.replace && (await hasOwnRoadmap(userId))) return { ok: true, existed: true };
  const stored = await loadStoredScoring(userId);
  if (!stored) return { ok: false, error: 'no-result' };
  const career = careerBySlug(stored.scoring.careers[0]?.slug ?? null);
  if (!career) return { ok: false, error: 'no-career' };

  const prefs = await fetchPreferences(userId);
  const schedule = resolveSchedule({
    dailyMinutes: prefs?.daily_minutes ?? null,
    daysPerWeek: prefs?.days_per_week ?? null,
    preferredTime: (prefs?.preferred_time as StudySchedule['preferredTime']) ?? null,
    level: (prefs?.current_level as StudySchedule['level']) ?? null,
  });

  const plan = buildRoadmapPlan({
    career,
    scoring: stored.scoring,
    grade: Number.isFinite(grade as number) ? (grade as number) : null,
    startsOn: new Date(),
    schedule,
  });

  return (await writePlan(plan, userId)) ? { ok: true } : { ok: false, error: 'write-failed' };
}
