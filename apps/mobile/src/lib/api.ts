import { toDateOnly } from '~/lib/date';
import type { AnswerValue } from '@/lib/assessmentScoring';
import type { QuestionDef } from '@/data/assessmentBank';
import {
  isPreferredTime,
  isStudyLevel,
  isTimeBand,
  resolveSchedule,
  weekNumberOf,
} from '@/lib/studySchedule';
import { scheduleFromPlanInputs } from '@/lib/studyStats';
import type { RoadmapModel, RoadmapStage, RoadmapTask, StageStatus } from '@/stores/roadmapStore';
import { supabase } from './supabase';

/**
 * Mobil ilovaning ma'lumot qatlami. Web storelari (`src/stores/*`) brauzerga
 * bog'langan (`window`, `document`, `import.meta.env`) — ular shu yerda
 * takrorlanadi, lekin so'rovlar webdagi bilan bir xil jadval/ustun va RLS
 * holatlari bilan yozilgan: bitta ma'lumot manbai, ikkita mijoz.
 */

/** JSON ustunlariga ishonchli kirish: `null` — ma'lumot yo'q, `0` — haqiqiy nol. */
function text(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value : null;
}

function count(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

export interface StudyStats {
  today?: string;
  streak?: { current?: number; best?: number; activeDays?: number } | number;
  tasksDone?: number;
  tasksTotal?: number;
  lateCount?: number;
  todayTasks?: number;
  todayDone?: number;
  todayMinutesPlanned?: number;
  todayMinutesDone?: number;
  days?: Array<{ day: string; tasks_done?: number; minutes_done?: number }>;
}

export interface ServerRoadmap {
  head: Record<string, unknown> & { id: string; title: string; goal_career: string | null; status: string };
  stages: Array<{ id: string; title: string; description: string | null; timeframe: string | null; order_index: number }>;
  tasks: Array<{
    id: string;
    stage_id: string | null;
    title: string;
    description: string | null;
    task_type: string | null;
    due_date: string | null;
    is_completed: boolean;
    order_index: number;
    minutes_est: number | null;
    week_no: number | null;
    started_at: string | null;
    ref_table: string | null;
    ref_id: string | null;
  }>;
}

export interface BankQuestion {
  code: string;
  category: string;
  prompt: string;
  help_text: string | null;
  question_type: string;
  min_select: number | null;
  max_select: number | null;
  scale_config: Record<string, unknown> | null;
  order_index: number;
  is_required: boolean;
  show_if: unknown;
  assessment_options: Array<{
    value_key: string;
    label: string;
    icon: string | null;
    domain_weights: Record<string, number> | null;
    career_weights: Record<string, number> | null;
    order_index: number;
    is_active: boolean;
  }>;
}

export interface CareerRow {
  id: string;
  slug: string | null;
  name: string;
  description: string | null;
  long_description: string | null;
  icon: string | null;
  salary_min: number | null;
  salary_max: number | null;
  demand: string | null;
  study_years: number | null;
  education_level: string | null;
  work_type: string | null;
  opportunities: string | null;
  tags: string[] | null;
  career_categories: { name: string } | null;
  career_skills: { name: string; level: string | null }[];
  career_subjects: { subject: string; importance: string | null; fan_key: string | null }[];
  career_universities: { universities: { name: string } | null }[];
}

/** `career_categories` to-one embed — PostgREST uni massiv EMBAS, obyekt qaytaradi. */
export function careerCategory(row: Pick<CareerRow, 'career_categories'>): string {
  return (row.career_categories?.name ?? '').trim();
}

export interface UniversityRow {
  id: string;
  slug: string | null;
  name: string;
  short_name: string | null;
  city: string | null;
  region: string | null;
  type: string | null;
  logo: string | null;
  image: string | null;
  image_credit: string | null;
  image_license: string | null;
  description: string | null;
  rating: number | null;
  review_count: number | null;
  tuition_min: number | null;
  tuition_max: number | null;
  has_grant: boolean | null;
  languages: string[] | null;
  university_programs: { name: string; has_grant: boolean | null }[];
  university_subjects: { subject: string; is_primary: boolean | null }[];
}

const BANK_SELECT =
  'code, category, prompt, help_text, question_type, min_select, max_select, scale_config, order_index, is_required, show_if, assessment_options(value_key, label, icon, domain_weights, career_weights, order_index, is_active)';

const CAREER_SELECT =
  'id, slug, name, description, long_description, icon, salary_min, salary_max, demand, study_years, education_level, work_type, opportunities, tags, career_categories(name), career_skills(name, level), career_subjects(subject, importance, fan_key), career_universities(universities(name))';

const UNIVERSITY_SELECT =
  'id, slug, name, short_name, city, region, type, logo, image, image_credit, image_license, description, rating, review_count, tuition_min, tuition_max, has_grant, languages, university_programs(name, has_grant), university_subjects(subject, is_primary)';

export async function fetchStudyStats(): Promise<StudyStats> {
  const { data } = await supabase.rpc('study_stats');
  return (data as StudyStats) ?? {};
}

export async function fetchDashboardTasks() {
  const { data } = await supabase
    .from('dashboard_tasks')
    .select('id, title, subject, done, due_date, created_at')
    .order('created_at', { ascending: false })
    .limit(60);
  return data ?? [];
}

export async function toggleDashboardTask(id: string, done: boolean) {
  const { error } = await supabase.from('dashboard_tasks').update({ done }).eq('id', id);
  return !error;
}

export async function fetchNotifications() {
  const { data } = await supabase
    .from('notifications')
    .select('id, kind, title, body, action_url, icon, is_read, created_at, template_key, params')
    .order('created_at', { ascending: false })
    .limit(40);
  return data ?? [];
}

export async function markNotificationRead(id: string) {
  await supabase
    .from('notifications')
    .update({ is_read: true, read_at: new Date().toISOString() })
    .eq('id', id)
    .eq('is_read', false);
}

export async function markAllNotificationsRead() {
  await supabase
    .from('notifications')
    .update({ is_read: true, read_at: new Date().toISOString() })
    .eq('is_read', false);
}

export async function fetchRoadmap(userId: string): Promise<ServerRoadmap | null> {
  const { data: head } = await supabase
    .from('roadmaps')
    .select(
      'id, title, goal_career, goal_career_slug, summary, status, source, starts_on, target_date, time_band, daily_minutes, days_per_week, preferred_time, current_level, horizon_days, plan_inputs, replan_count',
    )
    .eq('user_id', userId)
    .in('status', ['active', 'draft'])
    .order('updated_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!head) return null;

  const { data: stages } = await supabase
    .from('roadmap_stages')
    .select('id, title, description, timeframe, order_index')
    .eq('roadmap_id', head.id)
    .order('order_index');

  const stageIds = (stages ?? []).map(s => s.id);
  if (!stageIds.length) return { head, stages: stages ?? [], tasks: [] };

  const { data: tasks } = await supabase
    .from('roadmap_tasks')
    .select(
      'id, stage_id, title, description, task_type, due_date, is_completed, order_index, minutes_est, week_no, started_at, ref_table, ref_id',
    )
    .in('stage_id', stageIds)
    .order('order_index');

  return { head, stages: stages ?? [], tasks: tasks ?? [] };
}

export async function toggleRoadmapTask(taskId: string, isCompleted: boolean) {
  const stamp = new Date().toISOString();
  const { error } = await supabase
    .from('roadmap_tasks')
    .update({ is_completed: isCompleted, completed_at: isCompleted ? stamp : null })
    .eq('id', taskId);
  if (!error) {
    await supabase.from('roadmap_task_logs').insert({
      task_id: taskId,
      action: isCompleted ? 'completed' : 'reopened',
      minutes: 0,
    });
  }
  return !error;
}

export async function logMaterialOpen(taskId: string, roadmapId: string) {
  await supabase.from('roadmap_task_logs').insert({
    task_id: taskId,
    roadmap_id: roadmapId,
    action: 'material_opened',
    minutes: 0,
  });
}

export async function fetchPreferences(userId: string) {
  const { data } = await supabase
    .from('learning_preferences')
    .select(
      'time_band, daily_minutes, days_per_week, preferred_time, current_level, goal_career_slug, goal_career, horizon_choice, target_date, setup_done, answers',
    )
    .eq('user_id', userId)
    .maybeSingle();
  return data ?? null;
}

export async function fetchAssessmentBank(): Promise<BankQuestion[]> {
  const { data, error } = await supabase
    .from('assessment_questions')
    .select(BANK_SELECT)
    .eq('is_active', true)
    .order('order_index', { ascending: true })
    .limit(400);
  if (error) return [];
  return (data as BankQuestion[]) ?? [];
}

/**
 * Javoblarni DB ID'lariga aylantiruvchi katalog (`assessment_answers`
 * `question_id`/`selected_option_ids` uuid kutadi, interfeys esa code
 * ishlatadi). Web testStore'dagi `loadCatalog` bilan bir xil so'rovlar.
 */
export async function buildAnswerCatalog(): Promise<Map<string, { id: string; options: Map<string, string> }>> {
  const [questions, options] = await Promise.all([
    supabase.from('assessment_questions').select('id, code').eq('is_active', true),
    supabase.from('assessment_options').select('id, value_key, question_id').eq('is_active', true),
  ]);
  const byCode = new Map<string, { id: string; options: Map<string, string> }>();
  for (const row of (questions.data ?? []) as { id: string; code: string }[]) {
    byCode.set(row.code, { id: row.id, options: new Map() });
  }
  const byId = new Map<string, { options: Map<string, string> }>();
  for (const entry of byCode.values()) byId.set(entry.id, entry);
  for (const row of (options.data ?? []) as { id: string; value_key: string; question_id: string }[]) {
    byId.get(row.question_id)?.options.set(row.value_key, row.id);
  }
  return byCode;
}

/** Interfeysdagi javob qiymati → jadval ustunlari (testStore bilan bir xil). */
export function optionValue(
  questions: QuestionDef[],
  code: string,
  answer: AnswerValue,
): { ids: string[]; slider: number | null } {
  const question = questions.find(q => q.code === code);
  if (!question) return { ids: [], slider: null };
  if (question.type === 'slider') {
    return { ids: [], slider: typeof answer === 'number' ? answer : Number(answer) };
  }
  return { ids: Array.isArray(answer) ? answer : [String(answer)], slider: null };
}

export async function ensureAttempt(userId: string, engineVersion: string): Promise<string | null> {
  const { data: existing } = await supabase
    .from('assessment_attempts')
    .select('id')
    .eq('user_id', userId)
    .eq('status', 'in_progress')
    .order('started_at', { ascending: false })
    .maybeSingle();
  if (existing) return existing.id;
  const { data: created } = await supabase
    .from('assessment_attempts')
    .insert({ user_id: userId, status: 'in_progress', engine_version: engineVersion })
    .select('id')
    .single();
  return created?.id ?? null;
}

export async function saveAnswers(
  attemptId: string,
  rows: Array<{ attempt_id: string; question_id: string; selected_option_ids: string[]; slider_value: number | null }>,
  index: number,
) {
  if (rows.length) {
    await supabase.from('assessment_answers').upsert(rows, { onConflict: 'attempt_id,question_id' });
  }
  await supabase
    .from('assessment_attempts')
    .update({ current_index: index, updated_at: new Date().toISOString() })
    .eq('id', attemptId);
}

export async function finishAttempt(attemptId: string, userId: string, payload: Record<string, unknown>) {
  const { error } = await supabase
    .from('assessment_results')
    .upsert({ ...payload, attempt_id: attemptId, user_id: userId }, { onConflict: 'attempt_id' });
  if (error) return error.message;
  await supabase
    .from('assessment_attempts')
    .update({ status: 'completed', completed_at: new Date().toISOString() })
    .eq('id', attemptId);
  return null;
}

export async function fetchLatestResult(userId: string) {
  const { data } = await supabase
    .from('assessment_results')
    .select('*')
    .eq('user_id', userId)
    .order('calculated_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  return data ?? null;
}

export async function fetchCareers(): Promise<CareerRow[]> {
  const { data, error } = await supabase
    .from('careers')
    .select(CAREER_SELECT)
    .eq('is_active', true)
    .order('name')
    .limit(200);
  if (error) return [];
  return (data as unknown as CareerRow[]) ?? [];
}

export async function fetchUniversities(): Promise<UniversityRow[]> {
  const { data, error } = await supabase
    .from('universities')
    .select(UNIVERSITY_SELECT)
    .eq('is_active', true)
    .order('name')
    .limit(500);
  if (error) return [];
  return (data as UniversityRow[]) ?? [];
}

export interface UniversityDetail extends UniversityRow {
  country: string | null;
  website: string | null;
  established: number | null;
  source_url: string | null;
  languages_present: boolean;
  programs_detail: Array<{
    name: string;
    degree_level: string | null;
    duration_years: number | null;
    has_grant: boolean | null;
    tuition_min: number | null;
    tuition_max: number | null;
  }>;
}

/** Bitta OTM sahifasi: ro'yxat so'rovi + dasturlar soni cheklanmagan holdda. */
export async function fetchUniversityById(id: string): Promise<UniversityDetail | null> {
  const { data, error } = await supabase
    .from('universities')
    .select(
      'id, slug, name, short_name, city, region, type, logo, image, image_credit, image_license, description, rating, review_count, tuition_min, tuition_max, has_grant, languages, country, website, established, source_url, university_programs(name, has_grant, degree_level, tuition_min, tuition_max, duration_years), university_subjects(subject, is_primary)',
    )
    .eq('id', id)
    .maybeSingle();
  if (error || !data) return null;
  const row = data as unknown as Record<string, unknown>;
  const programs = Array.isArray(row.university_programs) ? row.university_programs : [];
  return {
    ...(row as unknown as UniversityRow),
    country: text(row.country),
    website: text(row.website),
    established: count(row.established),
    source_url: text(row.source_url),
    languages_present: Array.isArray(row.languages) && row.languages.length > 0,
    programs_detail: programs.map(item => {
      const p = (item ?? {}) as Record<string, unknown>;
      return {
        name: text(p.name) ?? '',
        degree_level: text(p.degree_level),
        duration_years: count(p.duration_years),
        has_grant: typeof p.has_grant === 'boolean' ? p.has_grant : null,
        tuition_min: count(p.tuition_min),
        tuition_max: count(p.tuition_max),
      };
    }),
  };
}

export async function fetchSavedUniversities() {
  const { data } = await supabase.from('saved_universities').select('university_id');
  return new Set<string>((data ?? []).map(r => r.university_id));
}

export async function toggleSavedUniversity(id: string, saved: boolean) {
  const { error } = saved
    ? await supabase.from('saved_universities').delete().eq('university_id', id)
    : await supabase.from('saved_universities').insert({ university_id: id });
  return !error;
}

export async function fetchAchievements() {
  const [{ data: earned }, { data: meta }] = await Promise.all([
    supabase.from('user_achievements').select('code, earned_at').order('earned_at', { ascending: false }),
    supabase.from('achievements').select('code, title, note, icon, sort_order').order('sort_order'),
  ]);
  return { earned: earned ?? [], meta: meta ?? [] };
}

export async function syncAchievements(): Promise<string[]> {
  const { data } = await supabase.rpc('sync_achievements');
  if (Array.isArray(data)) return data as string[];
  return [];
}

export interface MonthRow {
  day: string;
  tasks_done: number | null;
  minutes_done: number | null;
}

export async function fetchMonthWindow(from: string, to: string) {
  const { data } = await supabase
    .from('study_day_stats')
    .select('day, tasks_done, minutes_done')
    .gte('day', from)
    .lte('day', to);
  return (data as MonthRow[]) ?? [];
}

export async function fetchMonthLessons(startIso: string, endIso: string) {
  const { data } = await supabase
    .from('lesson_progress')
    .select('id, updated_at')
    .eq('completed', true)
    .gte('updated_at', startIso)
    .lt('updated_at', endIso);
  return data ?? [];
}

export async function fetchMonthBadges(startIso: string, endIso: string) {
  const { data } = await supabase
    .from('user_achievements')
    .select('code, earned_at')
    .gte('earned_at', startIso)
    .lt('earned_at', endIso);
  return data ?? [];
}

/* ------------------------------------------------------------- yo'l xaritasi */

function stageStatusFrom(tasks: RoadmapTask[]): StageStatus {
  if (tasks.length === 0) return 'pending';
  const done = tasks.filter(t => t.isCompleted).length;
  if (done === tasks.length) return 'completed';
  return done > 0 ? 'in_progress' : 'pending';
}

/**
 * `roadmapStore.fetchServerRoadmap` bilan bir xil aylantirish — model shu
 * yerda quriladi, chunki store brauzerga bog'langan. Darajalar holati
 * vazifalardan kelib chiqadi (DB'da saqlanmaydi).
 */
export async function fetchRoadmapModel(userId: string): Promise<RoadmapModel | null> {
  const roadmap = await fetchRoadmap(userId);
  if (!roadmap) return null;
  const head = roadmap.head;
  const startsOn = toDateOnly(head.starts_on as string | null);

  const tasks: RoadmapTask[] = roadmap.tasks.map(t => {
    const due = toDateOnly(t.due_date);
    return {
      id: t.id,
      stageId: String(t.stage_id ?? ''),
      title: t.title,
      description: t.description,
      taskType: t.task_type ?? 'general',
      dueDate: due,
      isCompleted: Boolean(t.is_completed),
      orderIndex: t.order_index ?? 0,
      minutes: typeof t.minutes_est === 'number' && t.minutes_est > 0 ? t.minutes_est : 45,
      week: typeof t.week_no === 'number' ? t.week_no : weekNumberOf(startsOn ?? '', due),
      startedAt: t.started_at,
      refTable: t.ref_table,
      refId: t.ref_id,
    };
  });

  const stages: RoadmapStage[] = roadmap.stages
    .map(s => ({
      id: s.id,
      title: s.title,
      description: s.description,
      timeframe: s.timeframe,
      status: 'pending' as StageStatus,
      orderIndex: s.order_index ?? 0,
      tasks: tasks.filter(t => t.stageId === s.id).sort((a, b) => a.orderIndex - b.orderIndex),
    }))
    .sort((a, b) => a.orderIndex - b.orderIndex)
    .map(s => ({ ...s, status: stageStatusFrom(s.tasks) }));

  const schedule = resolveSchedule({
    dailyMinutes: (head.daily_minutes as number | null) ?? null,
    daysPerWeek: (head.days_per_week as number | null) ?? null,
    preferredTime: isPreferredTime(head.preferred_time) ? head.preferred_time : undefined,
    level: isStudyLevel(head.current_level) ? head.current_level : undefined,
    horizonDays: (head.horizon_days as number | null) ?? null,
  });

  return {
    id: head.id,
    title: head.title,
    goalCareer: head.goal_career,
    goalCareerSlug: (head.goal_career_slug as string | null) ?? null,
    summary: (head.summary as string | null) ?? null,
    status: head.status,
    source: (head.source as string) ?? 'manual',
    startsOn,
    targetDate: toDateOnly(head.target_date as string | null),
    stages,
    schedule: head.plan_inputs ? scheduleFromPlanInputs(head.plan_inputs, schedule) : schedule,
    timeBand: isTimeBand(head.time_band) ? head.time_band : null,
    replanCount: Number(head.replan_count ?? 0) || 0,
  };
}

/** Vazifalardan kelib chiqadigan haqiqiy foiz. */
export function progressOf(stages: RoadmapStage[]): number {
  const flat = stages.flatMap(s => s.tasks);
  if (!flat.length) return 0;
  return Math.round((100 * flat.filter(t => t.isCompleted).length) / flat.length);
}

/* --------------------------------------------------------------------- chat */

export interface ChatRow {
  role: 'user' | 'assistant';
  content: string;
  created_at: string;
}

export async function fetchMentorConversation(
  userId: string,
): Promise<{ id: string; title: string; messages: ChatRow[] } | null> {
  const { data } = await supabase
    .from('conversations')
    .select('id, title')
    .eq('user_id', userId)
    .eq('purpose', 'mentor')
    .eq('status', 'active')
    .order('last_message_at', { ascending: false, nullsFirst: false })
    .order('started_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!data) return null;

  const { data: rows } = await supabase
    .from('chat_messages')
    .select('role, content, created_at')
    .eq('conversation_id', data.id)
    .order('created_at', { ascending: true })
    .limit(60);

  return {
    id: data.id as string,
    title: (data.title as string) ?? '',
    messages: ((rows ?? []) as ChatRow[]).filter(r => r.role === 'user' || r.role === 'assistant'),
  };
}

export async function createMentorConversation(userId: string, title: string, career: string | null) {
  const { data } = await supabase
    .from('conversations')
    .insert({
      user_id: userId,
      title: title.slice(0, 60),
      purpose: 'mentor',
      context: { topCareer: career },
    })
    .select('id')
    .single();
  return (data?.id as string) ?? null;
}

export async function persistChatMessage(conversationId: string, role: 'user' | 'assistant', content: string) {
  const { error } = await supabase.from('chat_messages').insert({
    conversation_id: conversationId,
    role,
    content,
    created_at: new Date().toISOString(),
  });
  return !error;
}

export async function touchConversation(conversationId: string) {
  await supabase
    .from('conversations')
    .update({ last_message_at: new Date().toISOString() })
    .eq('id', conversationId);
}
