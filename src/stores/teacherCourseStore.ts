/**
 * O'qituvchining kurs katalogi (kurs → modul → dars).
 *
 * Backend sozlangan bo'lsa `courses / course_modules / lessons` jadvallariga
 * yoziladi; sozlanmagan bo'lsa kurslar shu brauzerdagi
 * `keleshek:teacher-courses:v1`da qoladi va `synced: false` bilan
 * ko'rsatiladi — hech qanday «serverga yuborildi» xabar berilmaydi.
 */
import { create } from 'zustand';
import { tr } from '../i18n';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { claimLegacy, bindUserStorage, userKey } from '../lib/userStorage';
import { useAuthStore } from './authStore';

const STORAGE_KEY = 'keleshek:teacher-courses:v1';

export type LessonContentType = 'video' | 'text' | 'quiz' | 'assignment';
export type CourseStatus = 'draft' | 'published' | 'archived';

export interface DraftLesson {
  id: string;
  moduleId: string;
  title: string;
  description: string;
  contentType: LessonContentType;
  textContent: string;
  videoUrl: string;
  durationSec: number;
  isPreview: boolean;
  /**
   * Ustoz «bu darsni oxirigacha koʻring» degan belgi: keyingi darsning
   * video-sessiyasi shu dars tugamaguncha ochilmaydi (`lesson_sequence_lock`).
   */
  requiresPrevious: boolean;
  orderIndex: number;
  /**
   * `videos` bucketiga yuklangan, lekin kurs hali serverda bo'lmagani uchun
   * hech qanday darsga biriktirilmagan fayl. Kurs eʼlon qilinganida shu
   * kalitdan `video_files` qatori yaratiladi — aks holda fayl bucketda
   * yetim holda qolardi.
   */
  video?: LessonVideoSource | null;
}

export interface DraftModule {
  id: string;
  title: string;
  description: string;
  orderIndex: number;
  lessons: DraftLesson[];
}

export interface TeacherCourse {
  id: string;
  title: string;
  description: string;
  category: string;
  price: number;
  isFree: boolean;
  hasCertificate: boolean;
  status: CourseStatus;
  /** Moderatsiya holati — serverdan keladi (`courses.moderation_status`). */
  moderation: string | null;
  createdAt: string;
  /** Serverda ham mavjudmi (uuid + DB yozuvi). */
  synced: boolean;
  modules: DraftModule[];
}

export function newId() {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `local-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
}

export function readLocalCourses(): TeacherCourse[] {
  try {
    const raw = localStorage.getItem(userKey(STORAGE_KEY));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as TeacherCourse[];
    if (!Array.isArray(parsed)) return [];
    // Eski brauzer yozuvlarida `moderation` maydoni yo‘q — bo‘sh deb o‘qiladi.
    return parsed.map(c => ({ ...c, moderation: c.moderation ?? null }));
  } catch {
    return [];
  }
}

function writeLocalCourses(items: TeacherCourse[]) {
  try {
    localStorage.setItem(userKey(STORAGE_KEY), JSON.stringify(items));
  } catch {
    /* yopiq localStorage */
  }
}

export function courseLessonIds(course: TeacherCourse) {
  return course.modules.flatMap(m => m.lessons.map(l => l.id));
}

/**
 * Serverdagi `video_files` yozuvidan fayl manbasini oladi. Faqat
 * `storage_path` yozilgan holatni qaytaramiz: bucketdagi fayl boshqa
 * (transkod) manzilda boʻlsa, uni bu model orqali qayta yozish xato boʻladi.
 */
function serverVideoSource(raw: unknown): LessonVideoSource | null {
  const files = Array.isArray(raw) ? (raw as Array<Record<string, unknown>>) : [];
  const path = files.find(f => typeof f.storage_path === 'string' && f.storage_path)?.storage_path as
    | string
    | undefined;
  if (!path) return null;
  return {
    path,
    filename: (files[0]?.original_filename as string) ?? path.split('/').pop() ?? 'video',
    sizeBytes: Number(files[0]?.original_size ?? 0),
    backend: files[0]?.storage_backend === 'oracle' ? 'oracle' : 'supabase',
    videoFileId: (files[0]?.id as string) ?? null,
  };
}

/** Serverdagi kurslarni katalog modeliga aylantiradi. */
function mapServerCourse(row: Record<string, unknown>): TeacherCourse {
  const modules = (row.course_modules as Array<Record<string, unknown>> | null) ?? [];
  return {
    id: row.id as string,
    title: (row.title as string) ?? tr('Nomsiz kurs'),
    description: (row.description as string) ?? '',
    category: (row.category as string) ?? 'Boshqa',
    price: Number(row.price ?? 0),
    isFree: Boolean(row.is_free),
    hasCertificate: Boolean(row.has_certificate),
    status: (row.status as CourseStatus) ?? 'draft',
    moderation: (row.moderation_status as string) ?? null,
    createdAt: (row.created_at as string) ?? new Date().toISOString(),
    synced: true,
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
              contentType: ((l.content_type as LessonContentType) ?? 'video'),
              textContent: (l.text_content as string) ?? '',
              videoUrl: (l.video_url as string) ?? '',
              durationSec: Number(l.video_duration ?? 0),
              isPreview: Boolean(l.is_preview),
              requiresPrevious: Boolean(l.requires_previous),
              orderIndex: Number(l.order_index ?? li),
              video: serverVideoSource(l.video_files),
            })),
        };
      }),
  };
}

async function loadServerCourses(userId: string): Promise<TeacherCourse[] | null> {
  const { data, error } = await supabase
    .from('courses')
    .select('*, course_modules(*, lessons(*, video_files(*)))')
    .eq('teacher_id', userId)
    .order('created_at', { ascending: false })
    .limit(100);
  if (error || !data) return null;
  return (data as Array<Record<string, unknown>>).map(mapServerCourse);
}

/** Kursni serverga yozadi: courses → course_modules → lessons. */
async function persistServerCourse(
  course: TeacherCourse,
  userId: string,
): Promise<{ failure: string | null; videosMissed: number }> {
  const { data: courseRow, error: courseError } = await supabase
    .from('courses')
    .insert({
      teacher_id: userId,
      title: course.title,
      description: course.description,
      category: course.category,
      price: course.price,
      is_free: course.isFree,
      has_certificate: course.hasCertificate,
      status: course.status,
    })
    .select('id')
    .single();
  if (courseError || !courseRow) return { failure: courseError?.message ?? tr('kurs yozilmadi'), videosMissed: 0 };

  const courseId = courseRow.id as string;
  let videosMissed = 0;
  for (const module of course.modules) {
    const { data: moduleRow, error: moduleError } = await supabase
      .from('course_modules')
      .insert({
        course_id: courseId,
        title: module.title,
        description: module.description,
        order_index: module.orderIndex,
      })
      .select('id')
      .single();
    if (moduleError || !moduleRow) {
      await supabase.from('courses').delete().eq('id', courseId);
      return { failure: moduleError?.message ?? tr('modul yozilmadi'), videosMissed };
    }
    // Darslarni bittalab yozamiz: `video_files` qatori uchun serverdagi
    // aniq `lesson_id` kerak, bir xil nomli darslar esa oʻrniga qarab
    // adashishi mumkin.
    for (const lesson of module.lessons) {
      const res = await insertServerLesson(moduleRow.id as string, lesson);
      if (!res.id) {
        await supabase.from('courses').delete().eq('id', courseId);
        return { failure: res.error ?? tr('dars yozilmadi'), videosMissed };
      }
      // Yuklab qo'yilgan faylni shu yerda darsga bog'laymiz — kurs eʼlon
      // qilinguniga qadar `video_files` qatori yaratib bo'lmaydi.
      if (lesson.video) {
        const videoError = await insertServerVideoFile(res.id, lesson.video, lesson.durationSec);
        if (videoError) videosMissed++;
      }
    }
  }
  return { failure: null, videosMissed };
}

const COURSE_COLUMNS: Record<keyof CoursePatch, string> = {
  title: 'title',
  description: 'description',
  category: 'category',
  price: 'price',
  isFree: 'is_free',
  hasCertificate: 'has_certificate',
  status: 'status',
};

type CoursePatch = Pick<
  TeacherCourse,
  'title' | 'description' | 'category' | 'price' | 'isFree' | 'hasCertificate' | 'status'
>;

function toCourseRow(patch: Partial<CoursePatch>) {
  const row: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(patch)) {
    if (value === undefined) continue;
    const column = COURSE_COLUMNS[key as keyof CoursePatch];
    if (column) row[column] = value;
  }
  return row;
}

/** Serverdagi kursga modul qo'shadi — yangi server id qaytadi. */
async function insertServerModule(courseId: string, module: DraftModule): Promise<{ id?: string; error?: string }> {
  const { data, error } = await supabase
    .from('course_modules')
    .insert({
      course_id: courseId,
      title: module.title,
      description: module.description,
      order_index: module.orderIndex,
    })
    .select('id')
    .single();
  if (error || !data) return { error: error?.message ?? tr('modul yozilmadi') };
  return { id: data.id as string };
}

/** Serverdagi modulga dars qo'shadi — `trg_notify_lesson` shu insert orqali ishga tushadi. */
async function insertServerLesson(moduleId: string, lesson: DraftLesson): Promise<{ id?: string; error?: string }> {
  const { data, error } = await supabase
    .from('lessons')
    .insert({
      module_id: moduleId,
      title: lesson.title,
      description: lesson.description,
      order_index: lesson.orderIndex,
      content_type: lesson.contentType,
      text_content: lesson.textContent || null,
      video_url: lesson.videoUrl || null,
      video_duration: lesson.durationSec,
      is_preview: lesson.isPreview,
      requires_previous: lesson.requiresPrevious,
    })
    .select('id')
    .single();
  if (error || !data) return { error: error?.message ?? tr('dars yozilmadi') };
  return { id: data.id as string };
}

/** `videos` bucketidagi yopiq fayl — oʻquvchi unga signed URL orqali kiradi. */
export interface LessonVideoSource {
  path: string;
  filename: string;
  sizeBytes: number;
  /**
   * Fayl qayerda yotishi (`video_files.storage_backend`): `video-playback`
   * shu ustun bo‘yicha Supabase signed URL yoki Oracle presigned havola beradi.
   */
  backend?: 'supabase' | 'oracle';
  /** funksiya dars allaqachon serverda bo‘lsa qatorni o‘zi yaratadi. */
  videoFileId?: string | null;
}

/**
 * Yuklangan faylni darsga bogʻlaydi. HLS yaratilmagan muhitda `storage_path`
 * asl fayl ko‘rsatiladi, shuning uchun `processing_status` «completed»:
 * fayl tayyor, faqat transkodlanmagan.
 */
async function insertServerVideoFile(lessonId: string, video: LessonVideoSource, durationSec: number) {
  if (video.videoFileId) {
    const { error } = await supabase
      .from('video_files')
      .update({ duration: durationSec > 0 ? durationSec : null })
      .eq('id', video.videoFileId);
    return error?.message ?? null;
  }
  const { error } = await supabase.from('video_files').insert({
    lesson_id: lessonId,
    original_filename: video.filename,
    original_size: video.sizeBytes,
    storage_path: video.path,
    storage_backend: video.backend ?? 'supabase',
    duration: durationSec > 0 ? durationSec : null,
    qualities: [],
    processing_status: 'completed',
  });
  return error?.message ?? null;
}

export interface TeacherCourseState {
  courses: TeacherCourse[];
  storage: 'local' | 'server';
  hydrated: boolean;
  notice: string | null;
  hydrate: (force?: boolean) => Promise<void>;
  createCourse: (input: { title: string; description: string; category: string; price: number; isFree: boolean; hasCertificate: boolean }) => TeacherCourse;
  updateCourse: (id: string, patch: Partial<CoursePatch>) => Promise<void>;
  removeCourse: (id: string) => Promise<void>;
  addModule: (courseId: string, title: string) => Promise<void>;
  removeModule: (courseId: string, moduleId: string) => Promise<void>;
  addLesson: (
    courseId: string,
    moduleId: string,
    lesson: Omit<DraftLesson, 'id' | 'moduleId' | 'orderIndex'> & { video?: LessonVideoSource | null },
  ) => Promise<void>;
  removeLesson: (courseId: string, lessonId: string) => Promise<void>;
  publish: (courseId: string) => Promise<void>;
  dismissNotice: () => void;
}

export const useTeacherCourses = create<TeacherCourseState>((set, get) => {
  const mutate = (courseId: string, fn: (c: TeacherCourse) => TeacherCourse) => {
    const courses = get().courses.map(c => (c.id === courseId ? fn(c) : c));
    set({ courses });
    writeLocalCourses(courses);
  };

  return {
    courses: readLocalCourses(),
    storage: 'local',
    hydrated: false,
    notice: null,

    hydrate: async force => {
      if (get().hydrated && !force) return;
      const userId = useAuthStore.getState().user?.id;
      if (userId && isSupabaseConfigured) {
        const server = await loadServerCourses(userId);
        if (server) {
          const localOnly = get().courses.filter(c => !c.synced);
          set({ courses: [...server, ...localOnly], storage: 'server', hydrated: true });
          writeLocalCourses([...server, ...localOnly]);
          return;
        }
        set({ notice: tr('Serverdagi kurslaringiz o‘qilmadi — brauzerdagi nusxa ko‘rsatilmoqda.') });
      }
      set({ hydrated: true });
    },

    createCourse: input => {
      const course: TeacherCourse = {
        id: newId(),
        ...input,
        status: 'draft',
        moderation: null,
        createdAt: new Date().toISOString(),
        synced: false,
        modules: [],
      };
      const courses = [course, ...get().courses];
      set({ courses });
      writeLocalCourses(courses);
      return course;
    },

    updateCourse: async (id, patch) => {
      const course = get().courses.find(c => c.id === id);
      if (!course) return;
      if (course.synced && isSupabaseConfigured) {
        const row = toCourseRow(patch);
        if (Object.keys(row).length > 0) {
          const { error } = await supabase.from('courses').update(row).eq('id', id);
          if (error) {
            set({ notice: tr('Serverga yozib bo‘lmadi: {detail}', { detail: error.message }) });
            return;
          }
        }
      }
      mutate(id, c => ({ ...c, ...patch }));
    },

    removeCourse: async id => {
      const target = get().courses.find(c => c.id === id);
      const courses = get().courses.filter(c => c.id !== id);
      set({ courses });
      writeLocalCourses(courses);
      if (target?.synced) await supabase.from('courses').delete().eq('id', id);
    },

    addModule: async (courseId, title) => {
      const course = get().courses.find(c => c.id === courseId);
      if (!course) return;
      const draft: DraftModule = { id: newId(), title, description: '', orderIndex: course.modules.length, lessons: [] };
      if (course.synced && isSupabaseConfigured) {
        const res = await insertServerModule(courseId, draft);
        if (!res.id) {
          set({ notice: tr('Modul serverga yozilmadi: {detail}', { detail: res.error ?? '—' }) });
          return;
        }
        draft.id = res.id;
      }
      mutate(courseId, c => ({ ...c, modules: [...c.modules, draft] }));
    },

    removeModule: async (courseId, moduleId) => {
      const course = get().courses.find(c => c.id === courseId);
      if (!course) return;
      if (course.synced && isSupabaseConfigured) {
        const { error } = await supabase.from('course_modules').delete().eq('id', moduleId);
        if (error) {
          set({ notice: tr('Modul o‘chirilmadi: {detail}', { detail: error.message }) });
          return;
        }
      }
      mutate(courseId, c => ({
        ...c,
        modules: c.modules
          .filter(m => m.id !== moduleId)
          .map((m, i) => ({ ...m, orderIndex: i })),
      }));
    },

    addLesson: async (courseId, moduleId, lesson) => {
      const course = get().courses.find(c => c.id === courseId);
      const module = course?.modules.find(m => m.id === moduleId);
      if (!course || !module) return;
      const { video, ...fields } = lesson;
      const draft: DraftLesson = { ...fields, id: newId(), moduleId, orderIndex: module.lessons.length };
      if (course.synced && isSupabaseConfigured) {
        const res = await insertServerLesson(moduleId, draft);
        if (!res.id) {
          set({ notice: tr('Dars serverga yozilmadi: {detail}', { detail: res.error ?? '—' }) });
          return;
        }
        draft.id = res.id;
        if (video) {
          const videoError = await insertServerVideoFile(draft.id, video, draft.durationSec);
          if (videoError) set({ notice: tr('Dars saqlandi, lekin video yozuvi yozilmadi: {detail}', { detail: videoError }) });
        }
      } else if (video) {
        draft.video = video;
        set({
          notice: tr('Video bucketga yuklandi — kurs serverga yuborilganda (eʼlon qilinganda) darsga biriktiriladi.'),
        });
      }
      mutate(courseId, c => ({
        ...c,
        modules: c.modules.map(m => (m.id === moduleId ? { ...m, lessons: [...m.lessons, draft] } : m)),
      }));
    },

    removeLesson: async (courseId, lessonId) => {
      const course = get().courses.find(c => c.id === courseId);
      if (!course) return;
      if (course.synced && isSupabaseConfigured) {
        const { error } = await supabase.from('lessons').delete().eq('id', lessonId);
        if (error) {
          set({ notice: tr('Dars o‘chirilmadi: {detail}', { detail: error.message }) });
          return;
        }
      }
      mutate(courseId, c => ({
        ...c,
        modules: c.modules.map(m => ({ ...m, lessons: m.lessons.filter(l => l.id !== lessonId) })),
      }));
    },

    publish: async courseId => {
      const course = get().courses.find(c => c.id === courseId);
      if (!course) return;
      if (course.modules.length === 0 || course.modules.every(m => m.lessons.length === 0)) {
        set({ notice: tr('Kursda hech qanday dars yo‘q — avval modul va dars qo‘shing.') });
        return;
      }
      const userId = useAuthStore.getState().user?.id;
      if (!userId || !isSupabaseConfigured) {
        mutate(courseId, c => ({ ...c, status: 'published' }));
        set({ notice: tr('Kurs shu brauzerda «eʼlon qilingan» deb belgilandi — backend ulanmagan.') });
        return;
      }
      if (course.synced) {
        const { error } = await supabase.from('courses').update({ status: 'published' }).eq('id', courseId);
        if (error) {
          set({ notice: tr('Serverga yozib bo‘lmadi: {detail}', { detail: error.message }) });
          return;
        }
        mutate(courseId, c => ({ ...c, status: 'published' }));
        return;
      }
      const result = await persistServerCourse({ ...course, status: 'published' }, userId);
      if (result.failure) {
        set({ notice: tr('Serverga yozib bo‘lmadi: {detail}', { detail: result.failure }) });
        return;
      }
      const courses = get().courses.filter(c => c.id !== courseId);
      set({ courses });
      writeLocalCourses(courses);
      await get().hydrate(true);
      set({
        notice:
          result.videosMissed > 0
            ? tr('Kurs yuborildi, lekin {n} ta video yozuvi biriktirilmadi — darsni tahrirlab qayta urinib ko‘ring.', { n: result.videosMissed })
            : null,
      });
      return;
    },

    dismissNotice: () => set({ notice: null }),
  };
});

bindUserStorage(() => {
  claimLegacy(STORAGE_KEY);
  useTeacherCourses.setState({
    courses: readLocalCourses(),
    storage: 'local',
    hydrated: false,
    notice: null,
  });
});
