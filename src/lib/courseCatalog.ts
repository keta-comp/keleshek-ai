/**
 * Kurs katalogi — ma'lumot manbasi va filtrlar.
 *
 * Kurslar faqat haqiqiy manbadan olinadi: `courses / course_modules /
 * lessons` jadvallari yoki o'qituvchi shu brauzerda yaratgan lokal kurslar.
 * Ikkala manba bo'sh bo'lsa katalog bo'sh qoladi — soxta kurs ro'yxati
 * yo'q. Reyting va o'quvchilar soni NULL bo'lishi mumkin va UI'da
 * «baholanmagan» deb chiqadi.
 */
import { tr } from '../i18n';
import { isSupabaseConfigured, supabase } from './supabase';
import { readLocalCourses, type DraftLesson, type DraftModule, type TeacherCourse } from '../stores/teacherCourseStore';
import { useAuthStore } from '../stores/authStore';

export interface CatalogCourse {
  id: string;
  title: string;
  description: string;
  category: string;
  price: number;
  isFree: boolean;
  hasCertificate: boolean;
  status: 'draft' | 'published' | 'archived';
  createdAt: string;
  teacherId: string | null;
  /** Platforma nashri bo'lsa `null` — kartada shaxs ismi chiqmaydi. */
  teacherName: string | null;
  /** `true` — kursni platforma nashr qilgan (`courses.is_platform`). */
  isPlatform: boolean;
  rating: number | null;
  reviewCount: number | null;
  enrollmentCount: number | null;
  /** Bazadagi haqiqiy darslar soni — RLS clientga faqat ochiq darslarni ko'rsatgani uchun alohida ustundan olinadi. */
  lessonCount: number | null;
  /** Darslar davomiyligi yig'indisi (sekund) — xuddi shu sababga ko'ra ustundan olinadi. */
  totalDurationSec: number | null;
  source: 'db' | 'local';
  modules: DraftModule[];
}

export interface CatalogResult {
  courses: CatalogCourse[];
  /** Kurslar ma'lumot bazasidan o'rindi mi? */
  fromDb: boolean;
  notice: string | null;
}

/**
 * MVP rejasi: hozircha barcha kurs bepul. Real to'lov redirecti yo'q, shuning
 * uchun narxning ko'rsatilishi foydalanuvchini aldaydi — narx filtri va narx
 * yozuvlari shu bayroq orqali o'chiriladi. To'lov yoliga qaytayotganda bu
 * `false` qilinadi, kurs hujjatidagi `price`/`is_free` o'zgarmay qoladi.
 */
export const ALL_COURSES_FREE = true;

export const COURSE_CATEGORIES = [
  'Dasturlash',
  'Matematika',
  'Fizika',
  'Biologiya',
  'Kimyo',
  'Ingliz tili',
  'Tarix',
  'Iqtisodiyot',
  'Tibbiyot',
  'Dizayn',
  'Biznes',
  'Boshqa',
];

/** Platforma nashri: kurs kartasidagi muallif satri shu nomni ko'rsatadi. */
export const PLATFORM_PUBLISHER = 'KELESHEK AI';

/** Ko'rsatiladigan muallif nomi — nashr kurslarida shaxs ismi chiqmaydi. */
export function courseAuthorName(course: Pick<CatalogCourse, 'isPlatform' | 'teacherName'>): string {
  return course.isPlatform ? PLATFORM_PUBLISHER : course.teacherName ?? '';
}

/** Muallif satri: nomi va yorliq kaliti (nashr — «Muallif», ustoz — «O'qituvchi»). */
export function courseAuthor(course: Pick<CatalogCourse, 'isPlatform' | 'teacherName'>): {
  name: string;
  label: string;
  labelKey: string;
} {
  return course.isPlatform
    ? { name: PLATFORM_PUBLISHER, label: 'Muallif', labelKey: 'Muallif: {name}' }
    : { name: course.teacherName ?? '', label: "O'qituvchi", labelKey: "O'qituvchi: {name}" };
}

function fromLocal(course: TeacherCourse): CatalogCourse {
  return {
    id: course.id,
    title: course.title,
    description: course.description,
    category: course.category,
    price: course.price,
    isFree: ALL_COURSES_FREE || course.isFree,
    hasCertificate: course.hasCertificate,
    status: course.status,
    createdAt: course.createdAt,
    teacherId: useAuthStore.getState().user?.id ?? null,
    teacherName: useAuthStore.getState().profile?.full_name ?? (course.synced ? null : tr('Siz (lokal)')),
    isPlatform: false,
    rating: null,
    reviewCount: null,
    enrollmentCount: null,
    lessonCount: course.modules.reduce((sum, m) => sum + m.lessons.length, 0),
    totalDurationSec: course.modules.reduce((sum, m) => sum + m.lessons.reduce((s, l) => s + l.durationSec, 0), 0),
    source: 'local',
    modules: course.modules,
  };
}

function fromDb(row: Record<string, unknown>): CatalogCourse {
  const modules = (row.course_modules as Array<Record<string, unknown>> | null) ?? [];
  // `rating` ustuni sharh bo'lmaganda `0` saqlaydi, bu «0 yulduz» emas. Reyting
  // faqat sharhlardan qayta hisoblanadi (guard trigger), shuning uchun 0 sharh =
  // baholanmagan.
  const reviewCount = row.review_count === null || row.review_count === undefined ? null : Number(row.review_count);
  const rawRating = row.rating === null || row.rating === undefined ? null : Number(row.rating);
  return {
    id: row.id as string,
    title: (row.title as string) ?? tr('Nomsiz kurs'),
    description: (row.description as string) ?? '',
    category: (row.category as string) ?? 'Boshqa',
    price: Number(row.price ?? 0),
    isFree: ALL_COURSES_FREE || Boolean(row.is_free),
    hasCertificate: Boolean(row.has_certificate),
    status: (row.status as CatalogCourse['status']) ?? 'published',
    createdAt: (row.created_at as string) ?? new Date().toISOString(),
    teacherId: (row.teacher_id as string) ?? null,
    teacherName: null,
    isPlatform: row.is_platform === true,
    rating: reviewCount ? rawRating : null,
    reviewCount,
    enrollmentCount:
      row.enrollment_count === null || row.enrollment_count === undefined ? null : Number(row.enrollment_count),
    lessonCount: row.lesson_count === null || row.lesson_count === undefined ? null : Number(row.lesson_count),
    totalDurationSec: row.total_duration_sec === null || row.total_duration_sec === undefined ? null : Number(row.total_duration_sec),
    source: 'db',
    modules: [...modules]
      .sort((a, b) => Number(a.order_index ?? 0) - Number(b.order_index ?? 0))
      .map((m, mi) => {
        const lessons = (m.lessons as Array<Record<string, unknown>> | null) ?? [];
        return {
          id: m.id as string,
          title: (m.title as string) ?? tr('Modul {n}', { n: mi + 1 }),
          description: (m.description as string) ?? '',
          orderIndex: Number(m.order_index ?? mi),
          lessons: [...lessons]
            .sort((a, b) => Number(a.order_index ?? 0) - Number(b.order_index ?? 0))
            .map((l, li) => ({
              id: l.id as string,
              moduleId: m.id as string,
              title: (l.title as string) ?? tr('Dars {n}', { n: li + 1 }),
              description: (l.description as string) ?? '',
              contentType: (l.content_type as DraftLesson['contentType']) ?? 'video',
              textContent: (l.text_content as string) ?? '',
              videoUrl: (l.video_url as string) ?? '',
              durationSec: Number(l.video_duration ?? 0),
              isPreview: Boolean(l.is_preview),
              requiresPrevious: Boolean(l.requires_previous),
              orderIndex: Number(l.order_index ?? li),
            })),
        };
      }),
  };
}

/** `public_profiles` view'i embed qilinmaydi — ismlar alohida so'rov bilan olinadi. */
async function teacherNames(ids: (string | null)[]): Promise<Map<string, string>> {
  const unique = [...new Set(ids.filter((id): id is string => Boolean(id)))];
  if (unique.length === 0) return new Map();
  const { data, error } = await supabase
    .from('public_profiles')
    .select('id, full_name')
    .in('id', unique);
  if (error || !data) return new Map();
  return new Map((data as Array<Record<string, unknown>>).map(r => [r.id as string, (r.full_name as string) ?? '']));
}

export async function loadCourseCatalog(): Promise<CatalogResult> {
  const localPublished = readLocalCourses().filter(c => c.status === 'published').map(fromLocal);

  if (!isSupabaseConfigured) {
    return {
      courses: localPublished,
      fromDb: false,
      notice: localPublished.length
        ? tr('Backend ulanmagan — ko‘rsatilgan kurslar shu brauzerda yaratilgan.')
        : tr('Backend ulanmagan va shu brauzerda yaratilgan kurs yo‘q — katalog bo‘sh.'),
    };
  }

  const { data, error } = await supabase
    .from('courses')
    .select('id, title, description, category, price, is_free, has_certificate, status, created_at, teacher_id, enrollment_count, rating, review_count, lesson_count, total_duration_sec, is_platform, course_modules(*, lessons(*))')
    .eq('status', 'published')
    .order('created_at', { ascending: false })
    .limit(200);

  if (error || !data) {
    return {
      courses: localPublished,
      fromDb: false,
      notice: tr("Katalogni ma'lumot bazasidan o'qib bo'lmadi ({detail}).", {
        detail: error?.message ?? tr("bog'lanish yo'q"),
      }),
    };
  }

  const dbCourses = (data as Array<Record<string, unknown>>).map(fromDb);
  const names = await teacherNames(dbCourses.filter(c => !c.isPlatform).map(c => c.teacherId));
  const withNames = dbCourses.map(c => ({
    ...c,
    teacherName: !c.isPlatform && c.teacherId ? names.get(c.teacherId) || null : null,
  }));
  const merged = [...withNames, ...localPublished.filter(l => !withNames.some(d => d.id === l.id))];
  return { courses: merged, fromDb: true, notice: null };
}

/** Bitta kursni DB yoki lokal kurslardan o'qiydi. */
export async function loadCourseById(id: string): Promise<{ course: CatalogCourse | null; fromDb: boolean }> {
  if (isSupabaseConfigured) {
    const { data, error } = await supabase
      .from('courses')
      .select('id, title, description, category, price, is_free, has_certificate, status, created_at, teacher_id, enrollment_count, rating, review_count, lesson_count, total_duration_sec, is_platform, course_modules(*, lessons(*))')
      .eq('id', id)
      .maybeSingle();
    if (!error && data) {
      const course = fromDb(data as Record<string, unknown>);
      if (course.isPlatform) return { course, fromDb: true };
      const names = await teacherNames([course.teacherId]);
      return { course: { ...course, teacherName: (course.teacherId && names.get(course.teacherId)) || null }, fromDb: true };
    }
  }
  const local = readLocalCourses().find(c => c.id === id);
  if (local) return { course: fromLocal(local), fromDb: false };
  return { course: null, fromDb: false };
}

export function allLessons(course: CatalogCourse) {
  return course.modules.flatMap(m => m.lessons);
}

export function courseStats(course: CatalogCourse) {
  const lessons = allLessons(course);
  return {
    modules: course.modules.length,
    // RLS yozilmagan foydalanuvchiga faqat ochiq darslarni ko'rsatadi, shu
    // sababli client hisobiga tayanib bo'lmaydi — ustundagi raqam ustun turadi.
    lessons: course.lessonCount ?? lessons.length,
    minutes: Math.round((course.totalDurationSec ?? lessons.reduce((sum, l) => sum + l.durationSec, 0)) / 60),
    previews: lessons.filter(l => l.isPreview).length,
  };
}

export interface CourseFilters {
  q: string;
  category: string;
  price: 'all' | 'free' | 'paid';
  sort: 'newest' | 'rating' | 'lessons';
}

const norm = (s: string) => s.toLowerCase().replace(/[‘’ʼ]/g, "'").trim();

export function filterCourses(courses: CatalogCourse[], f: CourseFilters) {
  const q = norm(f.q);
  const list = courses.filter(c => {
    if (q && !(norm(c.title).includes(q) || norm(c.description).includes(q) || norm(c.category).includes(q))) {
      return false;
    }
    if (f.category !== 'Barchasi' && c.category !== f.category) return false;
    if (f.price === 'free' && !c.isFree) return false;
    if (f.price === 'paid' && c.isFree) return false;
    return true;
  });

  switch (f.sort) {
    case 'rating':
      return [...list].sort((a, b) => (b.rating ?? -1) - (a.rating ?? -1));
    case 'lessons':
      return [...list].sort((a, b) => courseStats(b).lessons - courseStats(a).lessons);
    default:
      return [...list].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  }
}

/** Kategoriyalar soni — faqat katalogdan hisoblanadi, statik raqam yo'q. */
export function categoryCounts(courses: CatalogCourse[]) {
  const map = new Map<string, number>();
  courses.forEach(c => map.set(c.category, (map.get(c.category) ?? 0) + 1));
  return map;
}

export function catalogTotals(courses: CatalogCourse[]) {
  return {
    total: courses.length,
    free: courses.filter(c => c.isFree).length,
    lessons: courses.reduce((sum, c) => sum + courseStats(c).lessons, 0),
    teachers: new Set(courses.map(c => c.teacherId).filter(Boolean)).size,
    rated: courses.filter(c => c.rating !== null).length,
  };
}

/** Kasb yo'nalishi bo'yicha kurs tavsiyasi — kategoriya/so'z mosligi. */
export function recommendCourses(courses: CatalogCourse[], field: string | null | undefined) {
  if (!field) return [];
  const key = norm(field);
  return courses
    .map(c => {
      const hay = `${norm(c.title)} ${norm(c.category)} ${norm(c.description)}`;
      const score = key && hay.includes(key) ? 60 : 0;
      return { course: c, score };
    })
    .filter(x => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map(x => x.course);
}
