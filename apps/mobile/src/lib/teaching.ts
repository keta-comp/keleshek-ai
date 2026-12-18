/**
 * USTOZ ISH MAYDONI — mobil qatlam.
 *
 * Vebdagi `src/stores/teacherCourseStore.ts` brauzerga bog'langan (localStorage
 * lokal kurslar, `import.meta.env`), shuning uchun bu yerda so'rovlar qayta
 * yozildi — lekin jadval/ustun va RLS holatlari bir xil: bitta ma'lumot manbai,
 * ikkita mijoz.
 *
 * PROD RLS o'lchanagan holati (18.12, `pg_policies`):
 *   courses / course_modules / lessons — yozish faqat `teacher_id = auth.uid()`;
 *   course_enrollments — ustoz o'z kurslarining qatorlarini o'qiydi;
 *   lesson_progress — FAQAT o'z qatori (`auth.uid() = user_id`), ya'ni ustoz
 *   bitta o'quvchining har bir darsini KO'RA OLMAIDI. Shuning uchun ro'yxatda
 *   `course_enrollments.progress` (umumiy foiz) ko'rsatiladi — per-dars
 *   «progress bar» uydurilmaydi.
 *   `is_admin()` bo'lsa ham ko'radi — admin test hisoblari uchun ishlaydi.
 */
import { tr } from '@/i18n';
import { serverErrorMessage } from '@/lib/serverErrors';
import { withTimeout } from './timeout';
import { supabase } from './supabase';

export type CourseStatus = 'draft' | 'published' | 'archived';
export type LessonContentType = 'video' | 'text' | 'quiz' | 'assignment';

export interface TeachingCourse {
  id: string;
  title: string;
  description: string;
  category: string;
  status: CourseStatus;
  moderationStatus: string;
  moderationNote: string;
  isFree: boolean;
  price: number;
  hasCertificate: boolean;
  lessonCount: number | null;
  totalDurationSec: number | null;
  enrollmentCount: number | null;
  rating: number | null;
  reviewCount: number;
  createdAt: string | null;
  publishedAt: string | null;
}

export interface TeachingLesson {
  id: string;
  moduleId: string;
  title: string;
  description: string;
  contentType: LessonContentType;
  textContent: string;
  videoUrl: string;
  durationSec: number;
  isPreview: boolean;
  requiresPrevious: boolean;
  orderIndex: number;
}

export interface TeachingModule {
  id: string;
  title: string;
  description: string;
  orderIndex: number;
  lessons: TeachingLesson[];
}

export interface RosterRow {
  courseId: string;
  courseTitle: string;
  userId: string;
  name: string;
  joinedAt: string | null;
  /** 0–100; ustun bo'sh bo'lsa `null` — «0%» deb ko'rsatilmaydi. */
  progress: number | null;
  paymentStatus: string;
}

const CATEGORY_FALLBACK = 'Boshqa';

function str(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function num(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

function optNum(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function toCourse(row: Record<string, unknown>): TeachingCourse {
  const reviewCount = optNum(row.review_count) ?? 0;
  const rawRating = optNum(row.rating);
  const status = str(row.status);
  return {
    id: row.id as string,
    title: str(row.title) || tr('Nomsiz kurs'),
    description: str(row.description),
    category: str(row.category) || CATEGORY_FALLBACK,
    status: (['draft', 'published', 'archived'].includes(status) ? status : 'draft') as CourseStatus,
    moderationStatus: str(row.moderation_status) || 'unreviewed',
    moderationNote: str(row.moderation_note),
    isFree: row.is_free === true,
    price: num(row.price),
    hasCertificate: row.has_certificate === true,
    lessonCount: optNum(row.lesson_count),
    totalDurationSec: optNum(row.total_duration_sec),
    enrollmentCount: optNum(row.enrollment_count),
    // `review_count = 0` — bu «0 yulduz» emas, «baholanmagan».
    rating: reviewCount > 0 && rawRating !== null && rawRating > 0 ? rawRating : null,
    reviewCount,
    createdAt: str(row.created_at) || null,
    publishedAt: str(row.published_at) || null,
  };
}

/**
 * Xato matnlari LITERAL bo'lib qoladi: `i18n-audit` faqat tarjima chaqiruvi
 * ichidagi to'g'ridan-to'g'ri satrlarni ko'radi — o'zgaruvchi orqali bersak,
 * katalogda tarjimasi bo'lmagan qator ru/kaa interfeysiga o'zbekcha chiqadi.
 */
function serverError(err: { message?: string } | null, fallback: string): string {
  return serverErrorMessage(err?.message, fallback);
}

/** Offline/timeout — `withTimeout` `null` qaytaradi, so'rov fon ketmoqda. */
function offlineError(): string {
  return tr('Amal bajarilmadi — ulanish sekin. Qayta urinib ko‘ring.');
}

export async function fetchMyCourses(uid: string | null): Promise<{ courses: TeachingCourse[]; error: string | null }> {
  if (!uid) return { courses: [], error: tr('Hisobingiz topilmadi — qaytadan kiring.') };
  const res = await withTimeout(
    supabase
      .from('courses')
      .select(
        'id, title, description, category, status, moderation_status, moderation_note, price, is_free, has_certificate, lesson_count, total_duration_sec, enrollment_count, rating, review_count, created_at, published_at'
      )
      .eq('teacher_id', uid)
      .order('created_at', { ascending: false })
      .limit(100),
    null,
    20000
  );
  if (!res) return { courses: [], error: offlineError() };
  if (res.error) {
    return { courses: [], error: serverError(res.error as { message?: string }, tr('Kurslaringizni o‘qib bo‘lmadi.')) };
  }
  return {
    courses: ((res.data as Array<Record<string, unknown>> | null) ?? []).map(toCourse),
    error: null,
  };
}

/** Kursning modul/dars daraxti — e'lon qilinmagan bo'lsa ham egasiga ko'rinadi. */
export async function fetchCourseBundle(
  courseId: string
): Promise<{ modules: TeachingModule[]; error: string | null }> {
  const res = await withTimeout(
    supabase
      .from('course_modules')
      .select(
        'id, title, description, order_index, lessons(id, module_id, title, description, content_type, text_content, video_url, video_duration, is_preview, requires_previous, order_index)'
      )
      .eq('course_id', courseId)
      .order('order_index', { ascending: true })
      .limit(60),
    null,
    20000
  );
  if (!res) return { modules: [], error: offlineError() };
  if (res.error) {
    return { modules: [], error: serverError(res.error as { message?: string }, tr('Modullarni o‘qib bo‘lmadi.')) };
  }
  const rows = (res.data as Array<Record<string, unknown>>) ?? [];
  return {
    modules: rows.map((m, mi) => ({
      id: m.id as string,
      title: str(m.title) || tr('Modul {n}', { n: mi + 1 }),
      description: str(m.description),
      orderIndex: num(m.order_index),
      lessons: ((m.lessons as Array<Record<string, unknown>>) ?? []).map((l, li) => ({
        id: l.id as string,
        moduleId: (l.module_id as string) ?? (m.id as string),
        title: str(l.title) || tr('Dars {n}', { n: li + 1 }),
        description: str(l.description),
        contentType: (str(l.content_type) || 'text') as LessonContentType,
        textContent: str(l.text_content),
        videoUrl: str(l.video_url),
        durationSec: num(l.video_duration),
        isPreview: l.is_preview === true,
        requiresPrevious: l.requires_previous === true,
        orderIndex: num(l.order_index),
      })),
    })),
    error: null,
  };
}

export interface NewCourseInput {
  title: string;
  description: string;
  category: string;
}

/** Kurs `draft` holatda yaratiladi: katalogda ko'rinmaydi, moderatsiyaga tushmaydi. */
export async function createCourse(
  uid: string | null,
  input: NewCourseInput
): Promise<{ id: string | null; error: string | null }> {
  if (!uid) return { id: null, error: tr('Hisobingiz topilmadi — qaytadan kiring.') };
  const res = await withTimeout(
    supabase
      .from('courses')
      .insert({
        teacher_id: uid,
        title: input.title.trim(),
        description: input.description.trim() || null,
        category: input.category.trim() || CATEGORY_FALLBACK,
        status: 'draft',
        is_free: true,
        price: 0,
      })
      .select('id')
      .single(),
    null,
    20000
  );
  if (!res) return { id: null, error: offlineError() };
  if (res.error || !res.data) {
    return {
      id: null,
      error: serverError((res.error ?? null) as { message?: string }, tr('Kurs yozilmadi.')),
    };
  }
  return { id: res.data.id as string, error: null };
}

export async function addModule(courseId: string, title: string): Promise<{ id: string | null; error: string | null }> {
  const res = await withTimeout(
    supabase
      .from('course_modules')
      .insert({ course_id: courseId, title: title.trim(), order_index: 0 })
      .select('id')
      .single(),
    null,
    20000
  );
  if (!res) return { id: null, error: offlineError() };
  if (res.error || !res.data) {
    return { id: null, error: serverError((res.error ?? null) as { message?: string }, tr('Modul yozilmadi.')) };
  }
  return { id: res.data.id as string, error: null };
}

export interface NewLessonInput {
  title: string;
  description: string;
  contentType: LessonContentType;
  textContent: string;
  videoUrl: string;
  durationSec: number;
  isPreview: boolean;
  orderIndex: number;
}

/** Dars yozilganda `trg_notify_lesson` ishga tushadi — o'quvchilarga xabar ketadi. */
export async function addLesson(input: NewLessonInput, moduleId: string): Promise<{ id: string | null; error: string | null }> {
  const res = await withTimeout(
    supabase
      .from('lessons')
      .insert({
        module_id: moduleId,
        title: input.title.trim(),
        description: input.description.trim() || null,
        content_type: input.contentType,
        text_content: input.textContent.trim() || null,
        video_url: input.videoUrl.trim() || null,
        video_duration: Math.max(0, Math.round(input.durationSec)),
        is_preview: input.isPreview,
        requires_previous: input.orderIndex > 0,
        order_index: input.orderIndex,
      })
      .select('id')
      .single(),
    null,
    20000
  );
  if (!res) return { id: null, error: offlineError() };
  if (res.error || !res.data) {
    return { id: null, error: serverError((res.error ?? null) as { message?: string }, tr('Dars yozilmadi.')) };
  }
  return { id: res.data.id as string, error: null };
}

export async function removeLesson(lessonId: string): Promise<string | null> {
  const res = await withTimeout(supabase.from('lessons').delete().eq('id', lessonId), null, 20000);
  if (!res) return offlineError();
  return res.error ? serverError(res.error as { message?: string }, tr('Dars o‘chirilmadi.')) : null;
}

/**
 * E'lon qilish — `status=published`. Katalog `moderation_status='approved'`
 * bilan birga ko'rsatadi, shuning uchun moderatsiya tugamagunicha kurs
 * o'quvchilarga ko'rinmaydi: bu haqda ochiq aytiladi.
 */
export async function publishCourse(courseId: string): Promise<string | null> {
  const res = await withTimeout(
    supabase.from('courses').update({ status: 'published' }).eq('id', courseId),
    null,
    20000
  );
  if (!res) return offlineError();
  return res.error ? serverError(res.error as { message?: string }, tr('Kurs e‘lon qilinmadi.')) : null;
}

export async function unpublishCourse(courseId: string): Promise<string | null> {
  const res = await withTimeout(
    supabase.from('courses').update({ status: 'draft' }).eq('id', courseId),
    null,
    20000
  );
  if (!res) return offlineError();
  return res.error ? serverError(res.error as { message?: string }, tr('Kurs holatini o‘zgartirib bo‘lmadi.')) : null;
}

/** O'z kurslariga yozilganlar ro'yxati — `public_profiles` embed qilinmaydi. */
export async function fetchRoster(courses: TeachingCourse[]): Promise<{ rows: RosterRow[]; error: string | null }> {
  const ids = courses.map(c => c.id);
  if (!ids.length) return { rows: [], error: null };
  const titles = new Map(courses.map(c => [c.id, c.title]));

  const res = await withTimeout(
    supabase
      .from('course_enrollments')
      .select('course_id, user_id, created_at, progress, payment_status')
      .in('course_id', ids)
      .order('created_at', { ascending: false })
      .limit(400),
    null,
    20000
  );
  if (!res) return { rows: [], error: offlineError() };
  if (res.error) {
    return { rows: [], error: serverError(res.error as { message?: string }, tr('O‘quvchilar ro‘yxatini o‘qib bo‘lmadi.')) };
  }

  const rows = (res.data as Array<Record<string, unknown>>) ?? [];
  const userIds = [...new Set(rows.map(r => str(r.user_id)).filter(Boolean))];
  let names = new Map<string, string>();
  if (userIds.length) {
    const prof = await withTimeout(
      supabase.from('public_profiles').select('id, full_name').in('id', userIds),
      null,
      15000
    );
    if (prof && !prof.error) {
      names = new Map(
        (prof.data as Array<Record<string, unknown>>)
          .filter(r => str(r.full_name).trim())
          .map(r => [r.id as string, str(r.full_name).trim()])
      );
    }
  }

  return {
    rows: rows.map(r => ({
      courseId: str(r.course_id),
      courseTitle: titles.get(str(r.course_id)) ?? tr('Nomsiz kurs'),
      userId: str(r.user_id),
      // Ism o'qilmasa «Nomsiz» deb uydirilmaydi — ID'ning boshi ko'rsatiladi.
      name: names.get(str(r.user_id)) || tr('Ismi kiritilmagan'),
      joinedAt: str(r.created_at) || null,
      progress: optNum(r.progress),
      paymentStatus: str(r.payment_status) || 'pending',
    })),
    error: null,
  };
}

export const CONTENT_TYPES: LessonContentType[] = ['video', 'text', 'quiz', 'assignment'];

/**
 * Yorliqlar veb-admin bilan bir xil so'zlardan olinadi: bu kalitlar katalogda
 * allaqachon uch tilda ham bor. `i18n-audit` massiv o'zgaruvchisini ko'rmaydi,
 * shuning uchun yangi so'z ixtiro qilmaslik kerak — aks holda ru/kaa interfeysida
 * o'zbekcha qoladi va darvoza buni bildirmaydi.
 */
export const CONTENT_LABEL: Record<LessonContentType, string> = {
  video: 'Video dars',
  text: 'Matn',
  quiz: 'Test',
  assignment: 'Vazifa',
};

export const STATUS_LABEL: Record<CourseStatus, string> = {
  draft: 'Qoralama',
  published: 'Eʼlon qilingan',
  archived: 'Arxivlangan',
};

/** `courses.moderation_status` CHECK'ida uchta qiymat bor (`20261210200000`). */
export const MODERATION_LABEL: Record<string, string> = {
  unreviewed: 'Tekshirilmagan',
  approved: 'Tasdiqlangan',
  rejected: 'Rad etilgan',
};
