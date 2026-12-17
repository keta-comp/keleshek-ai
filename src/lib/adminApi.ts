/**
 * Admin panelining maʼlumot qatlami.
 *
 * Ikki qoida:
 *  1. Rol brauzerdagi `profile.role`dan EMAS, serverdagi `admin_can()`dan
 *     olinadi — client-side rolga ishonish mumkin emas.
 *  2. Bu fayldagi har bir yozuv amali server tomonida ham tekshiriladi
 *     (`supabase/migrations/20261210200000_admin_backend.sql`). Shuning uchun
 *     bu yerda "ruxsat bor/yoʻq" degan xulosa chiqarish faqat UI uchun.
 */
import { tr } from '../i18n';
import { supabase } from './supabase';

export type AdminAction =
  | 'view'
  | 'moderate_course'
  | 'catalog_write'
  | 'question_write'
  | 'category_write'
  | 'announce'
  | 'review_moderate'
  | 'export'
  | 'user_activate'
  | 'role_manage'
  | 'user_delete'
  | 'payment_verify'
  | 'ai_settings'
  | 'settings_write'
  /** Fikr va tavsiyalar: o'qish, holat, javob. */
  | 'feedback_manage'
  /** Platforma egasi konsoli — super_admin'dan ham toraytirilgan daraja. */
  | 'owner_console';

const PROBED_ACTIONS: AdminAction[] = [
  'view',
  'moderate_course',
  'catalog_write',
  'question_write',
  'category_write',
  'announce',
  'review_moderate',
  'export',
  'user_activate',
  'role_manage',
  'user_delete',
  'payment_verify',
  'ai_settings',
  'settings_write',
  'feedback_manage',
  'owner_console',
];

export interface AdminAccess {
  loading: boolean;
  /** Server javob bermadi (stack oʻchigʻa) — shunda hech narsa koʻrsatilmaydi. */
  reachable: boolean;
  isAdmin: boolean;
  isSuper: boolean;
  can: Record<AdminAction, boolean>;
}

export const EMPTY_ACCESS: AdminAccess = {
  loading: true,
  reachable: false,
  isAdmin: false,
  isSuper: false,
  can: PROBED_ACTIONS.reduce(
    (acc, a) => ({ ...acc, [a]: false }),
    {} as Record<AdminAction, boolean>
  ),
};

/** Har bir amal uchun serverdan ruxsat soʻraymiz (bitta soʻrov/amil). */
export async function loadAdminAccess(): Promise<AdminAccess> {
  const settled = await Promise.all(
    PROBED_ACTIONS.map(action => supabase.rpc('admin_can', { p_action: action }))
  );
  const first = settled[0];
  // Xato — ulanish yoʻq yoki funksiya hali bazada yoʻq. "Ruxsat yoʻq" deb
  // koʻrsatish notoʻgʻri boʻlardi, shuning uchun alohida holat.
  const reachable = !first?.error || first.error.code !== 'PGRST301';
  const can = PROBED_ACTIONS.reduce((acc, action, i) => {
    const res = settled[i];
    return { ...acc, [action]: res?.data === true };
  }, {} as Record<AdminAction, boolean>);

  return {
    loading: false,
    reachable,
    isAdmin: can.view,
    // `role_manage` faqat super_admin'da — shu orqali ajratamiz.
    isSuper: can.role_manage,
    can,
  };
}

export interface Result<T> {
  data: T | null;
  error: string | null;
}

async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<Result<T>> {
  const { data, error } = await supabase.rpc(fn, args as never);
  return { data: (data as T) ?? null, error: error?.message ?? null };
}

/**
 * Embed natijalari supabase-js tiplarida arraga o'xshaydi (Database tiplari
 * generatsiya qilinmagan), shuning uchun `data` `unknown` deb olinadi va
 * bir joyda bizning interfeysga aylantiriladi.
 */
async function read<T>(build: () => PromiseLike<{ data: unknown; error: { message: string } | null }>): Promise<Result<T>> {
  const { data, error } = await build();
  return { data: (data as T | null) ?? null, error: error?.message ?? null };
}

// ---------------------------------------------------------------- statistika
export interface AdminStats {
  users: {
    total: number;
    active: number;
    blocked: number;
    by_role: Record<string, number>;
    new_7d: number;
    new_30d: number;
  };
  onboarding: { completed: number; in_progress: number };
  courses: {
    total: number;
    by_status: Record<string, number>;
    pending_review: number;
    rejected: number;
    teachers: number;
  };
  enrollments: { total: number; completed: number; avg_progress: number };
  tests: { attempts: number; completed: number; active_questions: number };
  catalog: {
    universities: number;
    universities_unverified: number;
    programs: number;
    careers: number;
    careers_unverified: number;
  };
  payments: {
    count: number;
    captured_count: number;
    pending_count: number;
    refunded_count: number;
    captured_total: number;
    test_count: number;
    verified_total: number;
  };
  ai: { calls_30d: number; tokens_30d: number; errors_30d: number; rate_limited_30d: number; avg_latency_ms: number };
  notifications: { total: number; unread: number };
  generated_at: string;
}

export const fetchStats = () => rpc<AdminStats>('admin_stats', {});

/** `admin_reports(p_days)` qaytarmasi — barcha sonlar serverda hisoblanadi. */
export interface AdminReports {
  signups: { day: string; n: number }[];
  daily_activity: { day: string; signups: number; tests_started: number; tests_done: number; ai: number }[];
  test_funnel: { started: number; answered_any: number; completed: number };
  top_careers: { career: string; n: number }[];
  domains: { domain: string; avg: number }[];
  regions: { region: string; n: number }[];
  course_performance: {
    id: string;
    title: string;
    status: string;
    moderation_status: string;
    price: number;
    is_free: boolean;
    enrollments: number;
    avg_progress: number;
    finished: number;
  }[];
  ai_by_function: { fn: string; n: number; tokens: number }[];
}

export const fetchReports = (days: number) => rpc<AdminReports>('admin_reports', { p_days: days });

// ------------------------------------------------------- faollashuv funeli
/** `activation_funnel()` qaytarmasi. Sonlar hisoblanmaydi — mavjud jadvallardan o'qiladi. */
export interface FunnelStage {
  key: string;
  label: string;
  source: string;
  count: number;
}

export interface FunnelDay {
  day: string;
  signups: number;
  tests_done: number;
  tasks_done: number;
  roadmaps: number;
}

export interface FunnelCohort {
  cohort: string;
  signups: number;
  tests_done: number;
  roadmaps: number;
}

export interface ActivationFunnel {
  stages: FunnelStage[];
  daily: FunnelDay[];
  cohorts: FunnelCohort[];
  generated_at: string;
}

export const fetchActivationFunnel = () => rpc<ActivationFunnel>('activation_funnel', {});

// ------------------------------------------------------ video sizdirish izi
/**
 * `admin_video_trace(p_code)` — suv belgisidagi qisqa kod boʻyicha
 * sessiyalar. Kod `video_playback_sessions.watermark_text` ichida qoladi,
 * shuning uchun sizdirilgan fayldan topilgan belgi egasiga olib keladi.
 */
export interface VideoTraceMatch {
  at: string | null;
  user_id: string;
  full_name: string | null;
  email: string | null;
  lesson_title: string | null;
  course_title: string | null;
  watermark_text: string | null;
  skip_events: number | null;
  watched_percent: number | null;
}

export interface VideoTraceResult {
  code: string | null;
  matches: VideoTraceMatch[];
}

export const fetchVideoTrace = (code: string) => rpc<VideoTraceResult>('admin_video_trace', { p_code: code });

/** `admin_user_overview` qaytaradigan jsonb shakli (migration: 20261210200000). */
export interface UserOverview {
  profile: {
    id: string;
    full_name: string | null;
    role: string | null;
    is_active: boolean;
    city: string | null;
    region: string | null;
    grade: string | null;
    onboarding_completed: boolean;
    created_at: string;
    deactivation_reason: string | null;
  };
  roles: string[];
  teacher: {
    headline: string | null;
    specialty: string | null;
    is_verified: boolean;
    experience_years: number | null;
    hourly_rate: number | null;
    available: boolean;
  } | null;
  courses: { total: number; published: number };
  enrollments: { total: number; completed: number; avg_progress: number };
  lessons_done: number;
  tests: { attempts: number; completed: number; last_started: string | null };
  roadmaps: { total: number; active: number };
  payments: { count: number; captured: number; pending: number; test_any: boolean };
  ai: { calls: number; tokens: number; errors: number };
  activity: { action: string; at: string }[];
}

export const fetchUserOverview = (id: string) => rpc<UserOverview>('admin_user_overview', { p_user_id: id });

// ------------------------------------------------------------- yozuv amallari
export const setUserActive = (id: string, active: boolean, reason: string | null) =>
  rpc<{ is_active: boolean }>('admin_set_user_active', { p_user_id: id, p_active: active, p_reason: reason });

export const setUserRole = (id: string, role: string, grant: boolean) =>
  rpc<{ role: string }>('admin_set_user_role', { p_user_id: id, p_role: role, p_grant: grant });

export const deleteUser = (id: string) => rpc<{ deleted: string }>('admin_delete_user', { p_user_id: id });

export const moderateCourse = (id: string, decision: 'approve' | 'reject' | 'restore', note: string | null) =>
  rpc<{ decision: string }>('admin_moderate_course', { p_course_id: id, p_decision: decision, p_note: note });

export const removeReview = (id: string, reason: string) =>
  rpc<{ removed: string }>('admin_remove_review', { p_review_id: id, p_reason: reason });

export const setTeacherVerified = (id: string, verified: boolean, note: string | null) =>
  rpc<{ is_verified: boolean }>('admin_set_teacher_verified', { p_user_id: id, p_verified: verified, p_note: note });

export const verifyPayment = (id: string, status: string, note: string | null) =>
  rpc<{ status: string }>('admin_verify_payment', { p_payment_id: id, p_status: status, p_note: note });

export const setSetting = (key: string, value: unknown, opts: { isPublic?: boolean; description?: string } = {}) =>
  rpc<{ key: string }>('admin_set_setting', {
    p_key: key,
    p_value: value,
    p_is_public: opts.isPublic ?? null,
    p_description: opts.description ?? null,
  });

export const sendAnnouncement = (title: string, body: string, scope: 'all' | 'students' | 'teachers' | 'mentors' | 'parents') =>
  rpc<{ sent: number; scope: string; opted_out: number }>('admin_announce', {
    p_title: title,
    p_body: body,
    p_scope: scope,
  });

// ---------------------------------------------------------------- roʻyxatlar
export interface UserRow {
  id: string;
  full_name: string | null;
  role: string | null;
  email?: string;
  city: string | null;
  grade: string | null;
  region: string | null;
  onboarding_completed: boolean;
  is_active: boolean;
  created_at: string;
  deactivated_at: string | null;
  deactivation_reason: string | null;
  /** NULL — foydalanuvchi o'zi ro'yxatdan o'tgan; else — guruh importi partiyasi. */
  import_batch: string | null;
  /** Ro'yxatdagi guruh kodi (`1-25`); NULL — ro'yxatga bog'lanmagan. */
  cohort_group: string | null;
  /** Import qilingan maktab nomi (`55-maktab`); o'zi kirganlarda bo'sh. */
  school: string | null;
}

export const listUsers = (
  opts: { role?: string; q?: string; from?: number; limit?: number; blocked?: boolean; importedOnly?: boolean } = {}
) => {
  const limit = opts.limit ?? 25;
  let query = supabase
    .from('profiles')
    .select('id, full_name, role, city, grade, region, onboarding_completed, is_active, created_at, deactivated_at, deactivation_reason, import_batch, cohort_group, school')
    .order('created_at', { ascending: false })
    .range(opts.from ?? 0, (opts.from ?? 0) + limit - 1);
  if (opts.role) query = query.eq('role', opts.role);
  if (opts.blocked) query = query.eq('is_active', false);
  if (opts.importedOnly) query = query.not('import_batch', 'is', null);
  const q = opts.q?.trim();
  if (q) query = query.or(`full_name.ilike.%${q}%,city.ilike.%${q}%,region.ilike.%${q}%`);
  return read<UserRow[]>(() => query);
};

/**
 * Email manzili `profiles`da yoʻq — GoTrue'da. Uni faqat admin API orqali
 * olish mumkin (service role talab qiladi), shuning uchun roʻyxatda email
 * koʻrsatilmaydi; foydalanuvchini ism va roʻyxatdan oʻtgan sanasi bilan
 * aniqlaymiz.
 */
export interface TeacherProfileRow {
  user_id: string;
  /** `false` — hisob oʻqituvchi rolida, lekin kasbiy profilni hali toʻldirmagan. */
  has_profile: boolean;
  headline: string | null;
  specialty: string | null;
  bio: string | null;
  experience_years: number | null;
  available: boolean;
  rating: number;
  review_count: number;
  hourly_rate: number | null;
  is_verified: boolean;
  university: string | null;
  position: string | null;
  updated_at: string | null;
  profile?: { id: string; full_name: string | null; role: string | null; is_active: boolean } | null;
}

interface TeacherAccountRow {
  id: string;
  full_name: string | null;
  role: string | null;
  is_active: boolean;
}

type TeacherProfileDetail = Omit<TeacherProfileRow, 'user_id' | 'has_profile' | 'profile' | 'updated_at'> & {
  user_id: string;
  updated_at: string | null;
};

/**
 * Roʻyxat asosi — ROL, `teacher_profiles` emas. Kasbiy yozuv faqat oʻqituvchi
 * oʻz panelida «Kasbiy profil»ni toʻldirganda paydo boʻladi, shuning uchun
 * jadvalda profili boʻlmagan hisoblar ham `has_profile: false` bilan turadi:
 * aks holda birinchi oʻqituvchilari «hech kim yoʻq» boʻlib koʻrinardi.
 * Embed (`profiles!user_id`) ishlatilmaydi — lokal shim buni qaytarmaydi.
 */
export async function listTeacherProfiles(
  opts: { verified?: boolean | null } = {},
): Promise<Result<TeacherProfileRow[]>> {
  const accounts = await read<TeacherAccountRow[]>(() =>
    supabase
      .from('profiles')
      .select('id, full_name, role, is_active')
      .in('role', ['teacher', 'mentor'])
      .order('created_at', { ascending: false })
      .limit(120),
  );
  if (accounts.error) return { data: null, error: accounts.error };

  const details = await read<TeacherProfileDetail[]>(() =>
    supabase
      .from('teacher_profiles')
      .select(
        'user_id, headline, specialty, bio, experience_years, available, rating, review_count, hourly_rate, is_verified, university, position, updated_at',
      )
      .limit(500),
  );
  if (details.error) return { data: null, error: details.error };

  const byUser = new Map((details.data ?? []).map(row => [row.user_id, row]));
  const rows = (accounts.data ?? [])
    .map<TeacherProfileRow>(acc => {
      const tp = byUser.get(acc.id);
      return {
        user_id: acc.id,
        has_profile: Boolean(tp),
        headline: tp?.headline ?? null,
        specialty: tp?.specialty ?? null,
        bio: tp?.bio ?? null,
        experience_years: tp?.experience_years ?? null,
        available: tp?.available ?? true,
        rating: tp?.rating ?? 0,
        review_count: tp?.review_count ?? 0,
        hourly_rate: tp?.hourly_rate ?? null,
        is_verified: tp?.is_verified ?? false,
        university: tp?.university ?? null,
        position: tp?.position ?? null,
        updated_at: tp?.updated_at ?? null,
        profile: { id: acc.id, full_name: acc.full_name, role: acc.role, is_active: acc.is_active },
      };
    })
    .filter(r => opts.verified === null || opts.verified === undefined || r.is_verified === opts.verified)
    .sort((a, b) => Number(b.is_verified) - Number(a.is_verified) || Number(b.has_profile) - Number(a.has_profile));

  return { data: rows, error: null };
}

/**
 * Lokal stack'dagi PostgREST o'rinbosari `table(count)` agregat embed'ini va
 * `head:true + count` (Content-Range) qo'llab-quvvatlamaydi — shuning uchun
 * sanash alohida so'rov bilan qilinadi. Jadvallar kichik (bir sahifa ≤ 25),
 * natija mijozda hisoblanadi.
 */
async function countChildren<T extends string>(
  table: string,
  column: string,
  ids: string[],
  pick: (row: Record<string, unknown>) => T | null
): Promise<Record<string, number>> {
  if (!ids.length) return {};
  const { data } = await supabase.from(table).select(column).in(column, ids);
  const out: Record<string, number> = {};
  const rows = (data ?? []) as unknown as Record<string, unknown>[];
  rows.forEach(row => {
    const key = pick(row);
    if (key) out[key] = (out[key] ?? 0) + 1;
  });
  return out;
}

export interface UniversityRow {
  id: string;
  slug: string;
  name: string;
  short_name: string | null;
  city: string | null;
  region: string | null;
  country: string;
  type: string | null;
  website: string | null;
  rating: number;
  review_count: number;
  ranking: number | null;
  established: number | null;
  tuition_min: number | null;
  tuition_max: number | null;
  has_grant: boolean;
  is_active: boolean;
  verification_status: string;
  source_url: string | null;
  last_verified_at: string | null;
  program_count?: number;
}

export const listUniversities = async (
  opts: { q?: string; from?: number; limit?: number; unverifiedOnly?: boolean } = {}
): Promise<Result<UniversityRow[]>> => {
  const limit = opts.limit ?? 20;
  const from = opts.from ?? 0;
  let query = supabase
    .from('universities')
    .select('id, slug, name, short_name, city, region, country, type, website, rating, review_count, ranking, established, tuition_min, tuition_max, has_grant, is_active, verification_status, source_url, last_verified_at')
    .order('name')
    .range(from, from + limit - 1);
  if (opts.unverifiedOnly) query = query.not('verification_status', 'eq', 'verified');
  const q = opts.q?.trim();
  if (q) query = query.or(`name.ilike.%${q}%,city.ilike.%${q}%,short_name.ilike.%${q}%`);

  const { data, error } = await query;
  if (error) return { data: null, error: error.message };
  const rows = (data ?? []) as unknown as UniversityRow[];
  const counts = await countChildren('university_programs', 'university_id', rows.map(r => r.id), r =>
    String(r.university_id ?? '')
  );
  return { data: rows.map(r => ({ ...r, program_count: counts[r.id] ?? 0 })), error: null };
};

export const saveUniversity = (row: Partial<UniversityRow> & { id?: string }) => {
  const payload = { ...row };
  delete payload.program_count;
  if (payload.id) {
    const id = payload.id;
    delete payload.id;
    return read(() => supabase.from('universities').update(payload).eq('id', id).select('id'));
  }
  return read(() => supabase.from('universities').insert(payload).select('id'));
};

export const deleteUniversity = (id: string) => read(() => supabase.from('universities').delete().eq('id', id));

export interface ProgramRow {
  id: string;
  university_id: string;
  name: string;
  category: string | null;
  degree_level: string;
  tuition_min: number | null;
  tuition_max: number | null;
  duration_years: number | null;
  language: string | null;
  has_grant: boolean;
  verification_status: string;
  source_url: string | null;
}

const PROGRAM_FIELDS =
  'id, university_id, name, category, degree_level, tuition_min, tuition_max, duration_years, language, has_grant, verification_status, source_url';

/**
 * Universitetning taʼlim dasturlari. Dasturlar avtomatik yuklanmaydi:
 * katalogda 121 OTMda bitta ham dastur yoʻq, ularni faqat administrator
 * manbaga qarab qoʻl bilan kiritadi — boʻsh joyga taxminiy nom yozilmaydi.
 */
export const listPrograms = async (
  universityId: string,
  opts: { q?: string; from?: number; limit?: number } = {}
): Promise<Result<ProgramRow[]>> => {
  const limit = opts.limit ?? 25;
  const from = opts.from ?? 0;
  let query = supabase
    .from('university_programs')
    .select(PROGRAM_FIELDS)
    .eq('university_id', universityId)
    .order('degree_level')
    .order('name')
    .range(from, from + limit - 1);
  const q = opts.q?.trim();
  if (q) query = query.ilike('name', `%${q}%`);
  const { data, error } = await query;
  if (error) return { data: null, error: error.message };
  return { data: (data ?? []) as unknown as ProgramRow[], error: null };
};

export const saveProgram = (row: Partial<ProgramRow> & { id?: string }) => {
  const payload = { ...row };
  if (payload.id) {
    const id = payload.id;
    delete payload.id;
    delete payload.university_id;
    return read(() => supabase.from('university_programs').update(payload).eq('id', id).select('id'));
  }
  return read(() => supabase.from('university_programs').insert(payload).select('id'));
};

export const deleteProgram = (id: string) => read(() => supabase.from('university_programs').delete().eq('id', id));

export interface CareerRow {
  id: string;
  slug: string;
  name: string;
  description: string;
  long_description: string | null;
  category_id: string | null;
  icon: string | null;
  salary_min: number | null;
  salary_max: number | null;
  /** `null` — manbada talab ko'rsatkichi yo'q (kartada «Aniqlanmagan»). */
  demand: string | null;
  education_level: string | null;
  work_type: string | null;
  tags: string[];
  is_active: boolean;
  verification_status: string;
  source_url: string | null;
  skill_count?: number;
  subject_count?: number;
}

export const listCareers = async (): Promise<Result<CareerRow[]>> => {
  const { data, error } = await supabase
    .from('careers')
    .select('id, slug, name, description, long_description, category_id, icon, salary_min, salary_max, demand, education_level, work_type, tags, is_active, verification_status, source_url')
    .order('name');
  if (error) return { data: null, error: error.message };
  const rows = (data ?? []) as unknown as CareerRow[];
  const ids = rows.map(r => r.id);
  const [skills, subjects] = await Promise.all([
    countChildren('career_skills', 'career_id', ids, r => String(r.career_id ?? '')),
    countChildren('career_subjects', 'career_id', ids, r => String(r.career_id ?? '')),
  ]);
  return {
    data: rows.map(r => ({ ...r, skill_count: skills[r.id] ?? 0, subject_count: subjects[r.id] ?? 0 })),
    error: null,
  };
};

export const saveCareer = (row: Partial<CareerRow> & { id?: string }) => {
  const payload = { ...row };
  delete payload.skill_count;
  delete payload.subject_count;
  if (payload.id) {
    const id = payload.id;
    delete payload.id;
    return read(() => supabase.from('careers').update(payload).eq('id', id).select('id'));
  }
  return read(() => supabase.from('careers').insert(payload).select('id'));
};

export const deleteCareer = (id: string) => read(() => supabase.from('careers').delete().eq('id', id));

export interface CategoryRow {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  icon: string | null;
  order_index: number;
  career_count?: number;
}

export const listCareerCategories = async (): Promise<Result<(CategoryRow & { career_count: number })[]>> => {
  const { data, error } = await supabase
    .from('career_categories')
    .select('id, slug, name, description, icon, order_index')
    .order('order_index');
  if (error) return { data: null, error: error.message };
  const rows = (data ?? []) as CategoryRow[];
  const careers = await supabase.from('careers').select('category_id');
  const counts: Record<string, number> = {};
  (careers.data ?? []).forEach((c: { category_id: string | null }) => {
    if (c.category_id) counts[c.category_id] = (counts[c.category_id] ?? 0) + 1;
  });
  return { data: rows.map(r => ({ ...r, career_count: counts[r.id] ?? 0 })), error: null };
};

export const saveCategory = (row: Partial<CategoryRow> & { id?: string }) => {
  if (row.id) {
    const id = row.id;
    const payload = { ...row };
    delete payload.id;
    delete payload.career_count;
    return read(() => supabase.from('career_categories').update(payload).eq('id', id).select('id'));
  }
  return read(() => supabase.from('career_categories').insert(row).select('id'));
};

/** Kategoriyani o'chirish — ostidagi kasblar yetim qolmasligi uchun avval
 *  ularni ko'chirish yoki o'chirish kerak (serverda FK ON DELETE SET NULL). */
export const deleteCategory = (id: string) => read(() => supabase.from('career_categories').delete().eq('id', id));

/** Kurs katalogidagi mavjud toifalar (oʻqish — courses.category erkin matn). */
export const listCourseCategories = () =>
  read<{ category: string | null; n: number }[]>(async () => {
    const { data, error } = await supabase.from('courses').select('id, category');
    if (error) return { data: null, error };
    const counts = new Map<string, number>();
    (data ?? []).forEach((c: { category: string | null }) => {
      const key = c.category?.trim() || tr('toifalanmagan');
      counts.set(key, (counts.get(key) ?? 0) + 1);
    });
    return {
      data: [...counts.entries()].map(([category, n]) => ({ category, n })).sort((a, b) => b.n - a.n),
      error: null,
    };
  });

export interface QuestionRow {
  id: string;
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
  is_active: boolean;
  engine_version: string;
  /** Adaptiv shox: [{"when":"Q-01","options":["a"]}] — bo'sh bo'lsa asosiy savol. */
  show_if?: unknown;
  options?: OptionRow[];
}

export interface OptionRow {
  id: string;
  question_id: string;
  value_key: string;
  label: string;
  description: string | null;
  domain_weights: Record<string, number>;
  career_weights: Record<string, number>;
  order_index: number;
  is_active: boolean;
}

export const listQuestions = () =>
  read<QuestionRow[]>(() =>
    supabase
      .from('assessment_questions')
      .select('id, code, category, prompt, help_text, question_type, min_select, max_select, scale_config, order_index, is_required, is_active, engine_version, show_if')
      .order('order_index')
  );

export const listOptions = (questionIds: string[]) =>
  read<OptionRow[]>(() =>
    supabase
      .from('assessment_options')
      .select('id, question_id, value_key, label, description, domain_weights, career_weights, order_index, is_active')
      .in('question_id', questionIds)
      .order('order_index')
  );

export const saveQuestion = (row: Partial<QuestionRow> & { id?: string }) => {
  const payload = { ...row };
  delete payload.options;
  if (payload.id) {
    const id = payload.id;
    delete payload.id;
    return read(() => supabase.from('assessment_questions').update(payload).eq('id', id).select('id'));
  }
  return read(() => supabase.from('assessment_questions').insert(payload).select('id'));
};

export const deleteQuestion = (id: string) => read(() => supabase.from('assessment_questions').delete().eq('id', id));

export const saveOption = (row: Partial<OptionRow> & { id?: string }) => {
  const payload = { ...row };
  if (payload.id) {
    const id = payload.id;
    delete payload.id;
    return read(() => supabase.from('assessment_options').update(payload).eq('id', id).select('id'));
  }
  return read(() => supabase.from('assessment_options').insert(payload).select('id'));
};

export const deleteOption = (id: string) => read(() => supabase.from('assessment_options').delete().eq('id', id));

export interface AdminCourseRow {
  id: string;
  title: string;
  description: string | null;
  category: string | null;
  price: number;
  is_free: boolean;
  status: string;
  moderation_status: string;
  moderation_note: string | null;
  moderated_at: string | null;
  enrollment_count: number;
  rating: number;
  review_count: number;
  created_at: string;
  published_at: string | null;
  teacher_id: string;
  teacher?: { full_name: string | null; role: string | null } | null;
  module_count?: number;
}

export const listCourses = async (opts: { status?: string; moderation?: string } = {}): Promise<Result<AdminCourseRow[]>> => {
  let query = supabase
    .from('courses')
    .select('id, title, description, category, price, is_free, status, moderation_status, moderation_note, moderated_at, enrollment_count, rating, review_count, created_at, published_at, teacher_id, teacher:profiles!teacher_id(id, full_name, role)')
    .order('created_at', { ascending: false })
    .limit(60);
  if (opts.status) query = query.eq('status', opts.status);
  if (opts.moderation) query = query.eq('moderation_status', opts.moderation);
  const { data, error } = await query;
  if (error) return { data: null, error: error.message };
  const rows = (data ?? []) as unknown as AdminCourseRow[];
  const modules = await countChildren('course_modules', 'course_id', rows.map(r => r.id), r =>
    String(r.course_id ?? '')
  );
  return { data: rows.map(r => ({ ...r, module_count: modules[r.id] ?? 0 })), error: null };
};

export const setCourseStatus = (id: string, status: 'draft' | 'published' | 'archived') =>
  read(() => supabase.from('courses').update({ status }).eq('id', id).select('id'));

export const deleteCourse = (id: string) => read(() => supabase.from('courses').delete().eq('id', id));

/** Kursni o'chirishdan oldin qancha ma'lumot ketishi ko'rsatiladi (FK kasqad). */
export const countCourseRelations = async (courseId: string) => {
  const [modules, enrollments, reviews] = await Promise.all([
    supabase.from('course_modules').select('id').eq('course_id', courseId),
    supabase.from('course_enrollments').select('id').eq('course_id', courseId),
    supabase.from('course_reviews').select('id').eq('course_id', courseId),
  ]);
  // `lessons` jadvalida course_id yoʻq — darslar modul orqali bogʻlangan.
  const moduleIds = (modules.data ?? []).map((m: { id: string }) => m.id);
  const lessons = moduleIds.length
    ? await supabase.from('lessons').select('id').in('module_id', moduleIds)
    : { data: [] as { id: string }[] };
  return {
    modules: (modules.data ?? []).length,
    lessons: (lessons.data ?? []).length,
    enrollments: (enrollments.data ?? []).length,
    reviews: (reviews.data ?? []).length,
  };
};

export interface PaymentRow {
  id: string;
  user_id: string;
  course_id: string | null;
  enrollment_id: string | null;
  amount: number;
  currency: string;
  provider: string;
  provider_payment_id: string | null;
  status: string;
  is_test: boolean;
  verified_at: string | null;
  failure_reason: string | null;
  created_at: string;
  course?: { title: string | null } | null;
  user?: { full_name: string | null; role: string | null } | null;
}

export const listPayments = (opts: { status?: string; from?: number; limit?: number } = {}) => {
  const limit = opts.limit ?? 30;
  const from = opts.from ?? 0;
  let query = supabase
    .from('payments')
    .select('id, user_id, course_id, enrollment_id, amount, currency, provider, provider_payment_id, status, is_test, verified_at, failure_reason, created_at, course:courses(title), user:profiles!user_id(id, full_name, role)')
    .order('created_at', { ascending: false })
    .range(from, from + limit - 1);
  if (opts.status) query = query.eq('status', opts.status);
  return read<PaymentRow[]>(() => query);
};

/**
 * To'lovlar xulosasi:PostgREST o'rinbosari agregat so'rovlarini (sum/count)
 * qo'llab-quvvatlamagani uchun ustunlar o'qiladi va yig'indi shu yerda
 * hisoblanadi. Sahifa hajmi lokal bazadagi yozuvlar soni bilan cheklangan.
 */
export const summarizePayments = async (limit = 500) => {
  const { data, error } = await supabase
    .from('payments')
    .select('id, amount, currency, status, is_test, created_at')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) return { rows: [] as PaymentRow[], totals: null, capped: false, error: error.message };
  const rows = (data ?? []) as unknown as PaymentRow[];
  /** `true` — o'qish chegarasi to'ldi, ya'ni undan eski yozuvlar bor bo'lishi mumkin. */
  const capped = rows.length >= limit;
  const totals = rows.reduce(
    (acc, p) => {
      acc.count += 1;
      if (p.status === 'captured') {
        acc.captured += 1;
        acc.capturedTotal += Number(p.amount ?? 0);
        if (!p.is_test) acc.verifiedTotal += Number(p.amount ?? 0);
      }
      if (p.status === 'pending') acc.pending += 1;
      if (p.status === 'refunded') acc.refunded += 1;
      if (p.is_test) acc.test += 1;
      return acc;
    },
    { count: 0, captured: 0, capturedTotal: 0, verifiedTotal: 0, pending: 0, refunded: 0, test: 0 }
  );
  return { rows, totals, capped, error: null };
};

export interface ReviewRow {
  id: string;
  user_id: string;
  course_id: string;
  rating: number;
  review_text: string | null;
  created_at: string;
  course?: { title: string | null } | null;
  user?: { full_name: string | null } | null;
}

export const listReviews = (opts: { limit?: number } = {}) =>
  read<ReviewRow[]>(() =>
    supabase
      .from('course_reviews')
      .select('id, user_id, course_id, rating, review_text, created_at, course:courses(title), user:profiles(id, full_name)')
      .order('created_at', { ascending: false })
      .limit(opts.limit ?? 40)
  );

export interface NotificationRow {
  id: string;
  user_id: string;
  kind: string;
  title: string;
  body: string | null;
  action_url: string | null;
  is_read: boolean;
  created_at: string;
  user?: { full_name: string | null; role: string | null } | null;
}

export const listNotifications = (opts: { kind?: string; limit?: number } = {}) => {
  let query = supabase
    .from('notifications')
    .select('id, user_id, kind, title, body, action_url, is_read, created_at, user:profiles(id, full_name, role)')
    .order('created_at', { ascending: false })
    .limit(opts.limit ?? 40);
  if (opts.kind) query = query.eq('kind', opts.kind);
  return read<NotificationRow[]>(() => query);
};

/** Bildirishnomalar jadvalida admin SELECT policy'si qoʻshilgani uchun
 *  xabarlar turlari boʻyicha statistika shu yerda hisoblanadi. */
export const deleteNotification = (id: string) =>
  read(() => supabase.from('notifications').delete().eq('id', id).select('id'));

export const notificationStats = async (since: string) => {
  const { data, error } = await supabase
    .from('notifications')
    .select('kind, is_read, created_at')
    .gte('created_at', since);
  if (error) return { rows: [] as { kind: string; total: number; read: number }[], error: error.message };
  const map = new Map<string, { total: number; read: number }>();
  (data ?? []).forEach((n: { kind: string; is_read: boolean }) => {
    const cur = map.get(n.kind) ?? { total: 0, read: 0 };
    cur.total += 1;
    if (n.is_read) cur.read += 1;
    map.set(n.kind, cur);
  });
  return {
    rows: [...map.entries()].map(([kind, v]) => ({ kind, ...v })).sort((a, b) => b.total - a.total),
    error: null,
  };
};

export interface ActivityRow {
  id: number;
  actor_id: string | null;
  action: string;
  entity_type: string | null;
  entity_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  actor?: { full_name: string | null; role: string | null } | null;
}

export const listActivity = (opts: { limit?: number; action?: string } = {}) => {
  let query = supabase
    .from('activity_logs')
    .select('id, actor_id, action, entity_type, entity_id, metadata, created_at, actor:profiles(id, full_name, role)')
    .order('created_at', { ascending: false })
    .limit(opts.limit ?? 50);
  if (opts.action) query = query.eq('action', opts.action);
  return read<ActivityRow[]>(() => query);
};

export interface AiUsageRow {
  id: number;
  user_id: string | null;
  function_name: string;
  model: string | null;
  status: string;
  error_code: string | null;
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
  latency_ms: number | null;
  created_at: string;
  user?: { full_name: string | null } | null;
}

export const listAiUsage = (opts: { limit?: number; days?: number } = {}) => {
  let query = supabase
    .from('ai_usage')
    .select('id, user_id, function_name, model, status, error_code, prompt_tokens, completion_tokens, total_tokens, latency_ms, created_at, user:profiles(id, full_name)')
    .order('created_at', { ascending: false })
    .limit(opts.limit ?? 40);
  if (opts.days) query = query.gte('created_at', new Date(Date.now() - opts.days * 86400000).toISOString());
  return read<AiUsageRow[]>(() => query);
};

export interface SettingRow {
  key: string;
  value: unknown;
  description: string | null;
  is_public: boolean;
  updated_at: string;
  updated_by: string | null;
}

export const listSettings = () =>
  read<SettingRow[]>(() => supabase.from('platform_settings').select('*').order('key'));

export const listRoles = (userId: string) =>
  read<{ role: string; granted_at: string }[]>(() =>
    supabase.from('user_roles').select('role, granted_at').eq('user_id', userId).order('granted_at')
  );

export interface RoleHolderRow {
  user_id: string;
  role: string;
  granted_at: string;
  granted_by: string | null;
}

/**
 * Rollarning haqiqiy manbai — `user_roles` (`profiles.role` faqat aksidir).
 * Uni o'qish `user_roles_select_own`/`user_roles_admin_write` siyosati
 * tufayli faqat admin'ga ruxsat etilgan.
 *
 * ESLATMA: `user_roles.user_id` `auth.users`ga bog'langan, `profiles`ga emas
 * — shuning uchun PostgREST `profiles(...)` embed'ini bajara olmaydi
 * («tashqi kalit yo'q»). Ismlar keyin `listProfilesByIds`bilan olinadi.
 */
export const listRoleHolders = (role: 'admin' | 'super_admin') =>
  read<RoleHolderRow[]>(() =>
    supabase
      .from('user_roles')
      .select('user_id, role, granted_at, granted_by')
      .eq('role', role)
      .order('granted_at', { ascending: true })
  );

export interface ProfileBriefRow {
  id: string;
  full_name: string | null;
  role: string | null;
  is_active: boolean;
}

/** `user_id`/`granted_by` bo'yicha ismlar — alohida so'rov (RLS admin'ga ruxsat beradi). */
export const listProfilesByIds = (ids: string[]) => {
  const uniq = [...new Set(ids.filter(Boolean))];
  if (!uniq.length) return Promise.resolve({ data: [] as ProfileBriefRow[], error: null });
  return read<ProfileBriefRow[]>(() =>
    supabase.from('profiles').select('id, full_name, role, is_active').in('id', uniq)
  );
};

/** Email faqat admin RPC orqali — `profiles`da yoʻq va ommaviy oʻqilmaydi. */
export const fetchUserEmails = async (ids: string[]): Promise<Record<string, string>> => {
  const uniq = [...new Set(ids.filter(Boolean))].slice(0, 200);
  if (!uniq.length) return {};
  const { data } = await supabase.rpc('admin_user_emails', { p_user_ids: uniq.join(',') });
  return (data as Record<string, string>) ?? {};
};

// ------------------------------------------------------------------ eksport
/** CSV — faqat ekranda koʻrinadigan haqiqiy qatorlar; formula injection oldini oladi. */
export function downloadCsv(filename: string, rows: Record<string, unknown>[]) {
  if (!rows.length) return false;
  const headers = Object.keys(rows[0]);
  const escape = (value: unknown) => {
    const raw = value === null || value === undefined ? '' : String(value);
    const safe = /^[=+\-@\t]/.test(raw) ? `'${raw}` : raw;
    return `"${safe.replace(/"/g, '""')}"`;
  };
  const csv = [headers.join(','), ...rows.map(r => headers.map(h => escape(r[h])).join(','))].join('\r\n');
  const blob = new Blob([`${csv}`], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
  return true;
}
