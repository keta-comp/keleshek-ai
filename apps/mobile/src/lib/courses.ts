/**
 * Mobil kurs qatlami.
 *
 * Vebdagi `src/lib/courseCatalog.ts` brauzerga bog'langan (`localStorage`dagi
 * lokal kurslar, zustand auth store) — shuning uchun bu yerda so'rovlar qayta
 * yozildi, lekin jadval/ustun va RLS holatlari bir xil: bitta ma'lumot manbai,
 * ikkita mijoz.
 *
 * Halollik qoidalari (vebdagi bilan bir xil):
 * — reyting `review_count = 0` bo'lsa `null`: bazada 0 saqlanadi, lekin bu
 *   «0 yulduz» emas, «baholanmagan» degani.
 * — darslar soni va davomiylik `courses.lesson_count` / `total_duration_sec`
 *   ustunlaridan olinadi: RLS o'qilmagan foydalanuvchiga faqat ochiq
 *   (`is_preview`) darslarni ko'rsatgani uchun mijoz hisobi kam ko'rsatardi.
 * — katalog bo'sh bo'lsa bo'sh holat chiqadi — soxta kurs yo'q.
 */
import { tr } from '@/i18n';
import { serverErrorMessage } from '@/lib/serverErrors';
import { withTimeout } from './timeout';
import { supabase } from './supabase';

/** Kurs kartasi uchun minimum maydonlar — ro'yxat shu shakl qaytaradi. */
export interface CourseLesson {
  id: string;
  moduleId: string;
  title: string;
  description: string;
  contentType: 'video' | 'text' | 'quiz' | 'file';
  textContent: string;
  hasText: boolean;
  videoUrl: string;
  durationSec: number;
  isPreview: boolean;
  requiresPrevious: boolean;
}

export interface CourseModule {
  id: string;
  title: string;
  description: string;
  lessons: CourseLesson[];
}

export interface Course {
  id: string;
  title: string;
  description: string;
  category: string;
  isFree: boolean;
  hasCertificate: boolean;
  teacherId: string | null;
  teacherName: string | null;
  isPlatform: boolean;
  rating: number | null;
  reviewCount: number | null;
  enrollmentCount: number | null;
  lessonCount: number | null;
  totalDurationSec: number | null;
  modules: CourseModule[];
}

export interface CatalogResult {
  courses: Course[];
  /** Xato matni — katalog bo'sh bo'lsa ham sababi yashirilmaydi. */
  error: string | null;
}

const COURSE_FIELDS =
  'id, title, description, category, price, is_free, has_certificate, created_at, teacher_id, enrollment_count, rating, review_count, lesson_count, total_duration_sec, is_platform, course_modules(id, title, description, order_index, lessons(id, module_id, title, description, order_index, content_type, text_content, video_url, video_duration, is_preview, requires_previous))';

function str(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function num(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

function optNum(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function toCourse(row: Record<string, unknown>): Course {
  const reviewCount = row.review_count === null || row.review_count === undefined ? null : num(row.review_count);
  const rawRating = row.rating === null || row.rating === undefined ? null : num(row.rating);
  const modules = (row.course_modules as Array<Record<string, unknown>> | null) ?? [];
  return {
    id: row.id as string,
    title: str(row.title) || tr('Nomsiz kurs'),
    description: str(row.description),
    category: str(row.category) || 'Boshqa',
    isFree: row.is_free === true,
    hasCertificate: row.has_certificate === true,
    teacherId: (row.teacher_id as string | null) ?? null,
    teacherName: null,
    isPlatform: row.is_platform === true,
    rating: reviewCount ? rawRating : null,
    reviewCount,
    enrollmentCount: optNum(row.enrollment_count),
    lessonCount: optNum(row.lesson_count),
    totalDurationSec: optNum(row.total_duration_sec),
    modules: [...modules]
      .sort((a, b) => num(a.order_index) - num(b.order_index))
      .map((m, mi) => {
        const lessons = (m.lessons as Array<Record<string, unknown>> | null) ?? [];
        return {
          id: m.id as string,
          title: str(m.title) || tr('Modul {n}', { n: mi + 1 }),
          description: str(m.description),
          lessons: [...lessons]
            .sort((a, b) => num(a.order_index) - num(b.order_index))
            .map((l, li) => ({
              id: l.id as string,
              moduleId: (l.module_id as string) ?? (m.id as string),
              title: str(l.title) || tr('Dars {n}', { n: li + 1 }),
              description: str(l.description),
              contentType: ((str(l.content_type) || 'text') as CourseLesson['contentType']),
              textContent: str(l.text_content),
              hasText: str(l.text_content).trim().length > 0,
              videoUrl: str(l.video_url),
              durationSec: num(l.video_duration),
              isPreview: l.is_preview === true,
              requiresPrevious: l.requires_previous === true,
            })),
        };
      }),
  };
}

/** `public_profiles` embed qilinmaydi — muallif ismlari alohida so'rov bilan. */
async function teacherNames(ids: (string | null)[]): Promise<Map<string, string>> {
  const unique = [...new Set(ids.filter((id): id is string => Boolean(id)))];
  if (!unique.length) return new Map();
  const res = await withTimeout(
    supabase.from('public_profiles').select('id, full_name').in('id', unique),
    null,
    12000,
  );
  if (!res || res.error || !res.data) return new Map();
  return new Map(
    (res.data as Array<Record<string, unknown>>)
      .filter(r => str(r.full_name).trim())
      .map(r => [r.id as string, str(r.full_name)]),
  );
}

async function withTeacherNames(courses: Course[]): Promise<Course[]> {
  const names = await teacherNames(courses.filter(c => !c.isPlatform).map(c => c.teacherId));
  return courses.map(c => ({
    ...c,
    teacherName: !c.isPlatform && c.teacherId ? names.get(c.teacherId) ?? null : null,
  }));
}

/** Katalog: faqat `courses` jadvali, faqat e'lon qilinganlar. */
export async function fetchCourses(): Promise<CatalogResult> {
  const res = await withTimeout(
    supabase
      .from('courses')
      .select(COURSE_FIELDS)
      .eq('status', 'published')
      .order('created_at', { ascending: false })
      .limit(200),
    null,
    15000,
  );
  if (!res) return { courses: [], error: tr('Ulanish sekin — katalogni o‘qib bo‘lmadi.') };
  if (res.error) return { courses: [], error: serverErrorMessage(res.error.message, tr('Kurs katalogini o‘qib bo‘lmadi.')) };
  const rows = (res.data as Array<Record<string, unknown>> | null) ?? [];
  return { courses: await withTeacherNames(rows.map(toCourse)), error: null };
}

export async function fetchCourseById(id: string): Promise<{ course: Course | null; error: string | null }> {
  const res = await withTimeout(
    supabase.from('courses').select(COURSE_FIELDS).eq('id', id).maybeSingle(),
    null,
    15000,
  );
  if (!res) return { course: null, error: tr('Ulanish sekin — kursni o‘qib bo‘lmadi.') };
  if (res.error) return { course: null, error: serverErrorMessage(res.error.message, tr('Kursni o‘qib bo‘lmadi.')) };
  if (!res.data) return { course: null, error: null };
  const [one] = await withTeacherNames([toCourse(res.data as Record<string, unknown>)]);
  return { course: one, error: null };
}

// ——— O'qish holati ———

export interface Learning {
  /** course_id → serverdagi bosqich (foiz) va bitganlik belgisi. */
  enrolled: Map<string, { progress: number; completed: boolean }>;
  /** Bajarilgan dars id'lari. */
  done: Set<string>;
  /** Saqlangan kurs id'lari. */
  saved: Set<string>;
  error: string | null;
}

export async function fetchLearning(userId: string): Promise<Learning> {
  const [enr, prog, sav] = await Promise.all([
    withTimeout(
      supabase.from('course_enrollments').select('course_id, progress, completed').eq('user_id', userId).limit(200),
      null,
      12000,
    ),
    withTimeout(
      supabase.from('lesson_progress').select('lesson_id, completed').eq('user_id', userId).eq('completed', true).limit(2000),
      null,
      12000,
    ),
    withTimeout(supabase.from('saved_courses').select('course_id').eq('user_id', userId).limit(200), null, 12000),
  ]);
  if (!enr || enr.error) return { enrolled: new Map(), done: new Set(), saved: new Set(), error: serverErrorMessage(enr?.error?.message, tr('Ulanish yo‘q.')) };
  const enrolled = new Map<string, { progress: number; completed: boolean }>();
  (enr.data as Array<Record<string, unknown>>).forEach(r =>
    enrolled.set(r.course_id as string, { progress: num(r.progress), completed: r.completed === true }),
  );
  const done = new Set<string>(
    prog && !prog.error
      ? ((prog.data as Array<Record<string, unknown>>).map(r => r.lesson_id as string))
      : [],
  );
  const saved = new Set<string>(
    sav && !sav.error ? ((sav.data as Array<Record<string, unknown>>).map(r => r.course_id as string)) : [],
  );
  return { enrolled, done, saved, error: prog?.error ? serverErrorMessage(prog.error.message, tr('O‘qish holatini yangilab bo‘lmadi.')) : null };
}

/**
 * Kursga yozilish. `payment_status`ni mijoz o'zgartira olmaydi
 * (`guard_enrollment_payment`), lekin bepul kursda `completed` to'g'ri:
 * aks holda `can_view_module` darslarni ochmaydi.
 *
 * RLS INSERT'ni rad qilsa xato qaytmasligi mumkin — shuning uchun yozuv
 * qayta o'qiladi; «yozildi» deb faqat bazada turganida aytiladi.
 */
export async function enroll(courseId: string, userId: string): Promise<string | null> {
  const res = await withTimeout(
    supabase
      .from('course_enrollments')
      .insert({ user_id: userId, course_id: courseId, amount_paid: 0, payment_status: 'completed' }),
    null,
    12000,
  );
  if (!res) return tr('Ulanish sekin — yozilmadi.');
  if (res.error && res.error.code !== '23505') return serverErrorMessage(res.error.message, tr('Kursga yozib bo‘lmadi — qayta urinib ko‘ring.'));
  const back = await withTimeout(
    supabase.from('course_enrollments').select('course_id').eq('user_id', userId).eq('course_id', courseId).limit(1),
    null,
    12000,
  );
  if (!back || back.error) return serverErrorMessage(back?.error?.message, tr('Ulanish sekin — tekshirib bo‘lmadi.'));
  if (!(back.data as Array<Record<string, unknown>> | null)?.length) {
    return tr('Server yozuvni saqlamadi — qayta urinib ko‘ring.');
  }
  return null;
}

/**
 * Darsni bajarilgan/bajarilmagan deb belgilaydi va kurs bosqichini serverga
 * qayta hisoblatadi. Bosqichni mijoz yozmaydi: aks holda har qanday JWT egasi
 * 100% deb yza olardi.
 */
export async function setLessonDone(
  lessonId: string,
  courseId: string,
  userId: string,
  completed: boolean,
): Promise<string | null> {
  const up = await withTimeout(
    supabase
      .from('lesson_progress')
      .upsert(
        {
          user_id: userId,
          lesson_id: lessonId,
          completed,
          progress: completed ? 100 : 0,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id,lesson_id' },
      ),
    null,
    12000,
  );
  if (!up) return tr('Ulanish sekin — saqlanmadi.');
  if (up.error) return serverErrorMessage(up.error.message, tr('Dars holatini saqlab bo‘lmadi.'));
  const back = await withTimeout(
    supabase
      .from('lesson_progress')
      .select('completed')
      .eq('user_id', userId)
      .eq('lesson_id', lessonId)
      .maybeSingle(),
    null,
    12000,
  );
  if (!back || back.error) return serverErrorMessage(back?.error?.message, tr('Ulanish sekin — tekshirib bo‘lmadi.'));
  if ((back.data as Record<string, unknown> | null)?.completed !== completed) {
    return tr('Server dars holatini saqlamadi.');
  }
  await withTimeout(supabase.rpc('recalc_enrollment_progress', { p_course_id: courseId }), null, 12000);
  return null;
}

/** Kursni keyin ko'rish ro'yxatiga qo'shadi/oladi. */
export async function toggleSave(courseId: string, userId: string, save: boolean): Promise<string | null> {
  const res = await withTimeout(
    save
      ? supabase.from('saved_courses').insert({ user_id: userId, course_id: courseId })
      : supabase.from('saved_courses').delete().eq('user_id', userId).eq('course_id', courseId),
    null,
    12000,
  );
  if (!res) return tr('Ulanish sekin — saqlanmadi.');
  return res.error ? serverErrorMessage(res.error.message, tr('Kursni ro‘yxatga saqlab bo‘lmadi.')) : null;
}

/**
 * Fan kaliti bo'yicha kurslar (`course_fans`, 20261219180000).
 *
 * Nega embed emas, ikki so'rov: lokal shim yangi jadvalning ichki
 * bog'lanishlarini hali bilmaydi, `courses` so'rovi esa allaqachon sinovdan
 * o'tgan yo'l. Kalitlarni mijoz o'zi hisoblamaydi — ular bazadagi GENERATED
 * ustunlardan keladi (JS'da ikkinchi normalizator yozilmaydi).
 *
 * Kurs e'lon qilinmagan yoki RLS ko'rsatmasa ro'yxatga tushmaydi; bo'sh
 * holat «kurs yo'q» degani — UI shu sabab bo'limni butunlay yashiradi.
 */
export interface FanCourse {
  course: Course;
  /** Kursga mos kelgan kalitlar (nechta fan bo'lsa shuncha) — sabab ko'rsatish uchun. */
  matched: string[];
}

const CARD_FIELDS =
  'id, title, description, category, price, is_free, has_certificate, created_at, teacher_id, enrollment_count, rating, review_count, lesson_count, total_duration_sec, is_platform';

export async function fetchCoursesForFans(keys: string[], limit = 3): Promise<FanCourse[]> {
  const uniq = [...new Set(keys.map(k => k.trim()).filter(Boolean))];
  if (!uniq.length) return [];
  const links = await withTimeout(
    supabase.from('course_fans').select('course_id, fan_key').in('fan_key', uniq).limit(500),
    null,
    12000,
  );
  if (!links || links.error) return [];
  const byCourse = new Map<string, string[]>();
  (links.data as Array<Record<string, unknown>>).forEach(r => {
    const id = r.course_id as string;
    const key = String(r.fan_key ?? '');
    if (!id || !key) return;
    byCourse.set(id, [...(byCourse.get(id) ?? []), key]);
  });
  if (!byCourse.size) return [];
  // Ko'proq fanga mos kurs tepaga; bir xilda — `course_fans` qaytargan tartib.
  const ranked = [...byCourse.entries()].sort((a, b) => b[1].length - a[1].length).slice(0, 40);
  const rows = await withTimeout(
    supabase
      .from('courses')
      .select(CARD_FIELDS)
      .in('id', ranked.map(([id]) => id))
      .eq('status', 'published'),
    null,
    15000,
  );
  if (!rows || rows.error) return [];
  const courses = await withTeacherNames(
    (rows.data as Array<Record<string, unknown>> | null ?? []).map(toCourse),
  );
  const seen = new Set(courses.map(c => c.id));
  return ranked
    .filter(([id]) => seen.has(id))
    .slice(0, limit)
    .map(([id, matched]) => ({ course: courses.find(c => c.id === id)!, matched }));
}

/**
 * Darsning kursini topadi — havola kurs nomidan bo'sh kelganda ishlatiladi.
 * Zanjir: `lessons.module_id` → `course_modules.course_id`.
 */export async function fetchLessonCourseId(lessonId: string): Promise<string | null> {
  const res = await withTimeout(
    supabase.from('lessons').select('module_id, course_modules(course_id)').eq('id', lessonId).maybeSingle(),
    null,
    12000,
  );
  if (!res || res.error) return null;
  const row = res.data as Record<string, unknown> | null;
  const mod = row?.course_modules as { course_id?: string } | null;
  return mod?.course_id ?? null;
}

/**
 * Ketma-ketlik qulfi (`my_course_locks`) — vebdagi bilan bir xil manba.
 * Funksiya `anon`ga urinilmagan: mijozda `authenticated` JWT bo'lsa so'raladi.
 */
export interface LessonLock {
  prevId: string | null;
  prevTitle: string | null;
}

export async function fetchCourseLocks(courseId: string, userId: string | null): Promise<Map<string, LessonLock>> {
  if (!userId) return new Map();
  const res = await withTimeout(supabase.rpc('my_course_locks', { p_course_id: courseId }), null, 12000);
  if (!res || res.error) return new Map();
  const rows = Array.isArray(res.data) ? (res.data as Array<Record<string, unknown>>) : [];
  return new Map(
    rows.map(r => [
      r.lesson_id as string,
      { prevId: (r.prev_lesson_id as string | null) ?? null, prevTitle: (r.prev_title as string | null) ?? null },
    ]),
  );
}

/**
 * Bosh sahifa uchun «davom etish» kartasi: oxirgi yozilgan, hali tugamagan
 * kurs va undagi keyingi dars. Ma'lumot bo'lmasa `null` — bo'sh holat
 * o'ylab topilmaydi.
 */
export async function fetchContinueLearning(
  userId: string,
): Promise<{ course: Course; percent: number; nextTitle: string | null } | null> {
  const res = await withTimeout(
    supabase
      .from('course_enrollments')
      .select('course_id, progress, completed')
      .eq('user_id', userId)
      .eq('completed', false)
      .order('created_at', { ascending: false })
      .limit(5),
    null,
    12000,
  );
  if (!res || res.error) return null;
  const rows = (res.data as Array<Record<string, unknown>> | null) ?? [];
  if (!rows.length) return null;
  const prog = await withTimeout(
    supabase.from('lesson_progress').select('lesson_id').eq('user_id', userId).eq('completed', true).limit(2000),
    null,
    12000,
  );
  const done = new Set<string>(
    prog && !prog.error ? ((prog.data as Array<Record<string, unknown>>).map(r => r.lesson_id as string)) : [],
  );
  for (const row of rows) {
    const id = row.course_id as string;
    const { course } = await fetchCourseById(id);
    if (!course) continue;
    const up = nextLesson(course, done);
    return {
      course,
      percent: Math.max(num(row.progress), coursePercent(course, done)),
      nextTitle: up ? up.title : null,
    };
  }
  return null;
}

// ——— Hisob-kitoblar ———

export function allLessons(course: Course): CourseLesson[] {
  return course.modules.flatMap(m => m.lessons);
}

/** Ko'rinadigan darslar soni: ustun bo'lmasa mijoz hisobiga tayanamiz. */
export function lessonTotal(course: Course): number {
  return course.lessonCount ?? allLessons(course).length;
}

export function durationMinutes(course: Course): number {
  const sec = course.totalDurationSec ?? allLessons(course).reduce((s, l) => s + l.durationSec, 0);
  return Math.round(sec / 60);
}

/** Bajarilgan darslar foizi — ro'yxatdagi har bir darsga kiradi. */
export function coursePercent(course: Course, done: Set<string>): number {
  const lessons = allLessons(course);
  if (!lessons.length) return 0;
  return Math.round((lessons.filter(l => done.has(l.id)).length / lessons.length) * 100);
}

/** Davom etish uchun birinchi bajarilmagan dars. */
export function nextLesson(course: Course, done: Set<string>): CourseLesson | null {
  return allLessons(course).find(l => !done.has(l.id)) ?? null;
}

export function muallif(course: Pick<Course, 'isPlatform' | 'teacherName'>): string {
  return course.isPlatform ? 'KELESHEK AI' : course.teacherName ?? '';
}

export type SortKey = 'newest' | 'lessons' | 'progress';

export interface Filters {
  q: string;
  category: string;
  sort: SortKey;
  onlySaved: boolean;
}

const norm = (s: string) => s.toLowerCase().replace(/[‘’ʼ]/g, "'").trim();

export function filterCourses(
  courses: Course[],
  f: Filters,
  ctx: { done: Set<string>; saved: Set<string>; enrolled: Set<string> },
): Course[] {
  const q = norm(f.q);
  const list = courses.filter(c => {
    if (f.onlySaved && !ctx.saved.has(c.id)) return false;
    if (f.category !== 'Barchasi' && c.category !== f.category) return false;
    if (!q) return true;
    return norm(c.title).includes(q) || norm(c.description).includes(q) || norm(c.category).includes(q);
  });
  if (f.sort === 'lessons') return [...list].sort((a, b) => lessonTotal(b) - lessonTotal(a));
  if (f.sort === 'progress') {
    return [...list].sort(
      (a, b) =>
        (ctx.enrolled.has(b.id) ? 1 : 0) - (ctx.enrolled.has(a.id) ? 1 : 0) ||
        coursePercent(b, ctx.done) - coursePercent(a, ctx.done),
    );
  }
  return list;
}

/** Katalogdagi kategoriyalar — faqat haqiqiy kurslardan, soni bilan. */
export function categoryCounts(courses: Course[]): Map<string, number> {
  const map = new Map<string, number>();
  courses.forEach(c => map.set(c.category, (map.get(c.category) ?? 0) + 1));
  return map;
}
