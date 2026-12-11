/**
 * O'quvchining kurs yozuvlari, dars bosqichlari va saqlangan kurslari.
 *
 * Ikkita holat: backend sozlangan bo'lsa `course_enrollments` /
 * `lesson_progress` / `saved_courses` jadvallariga yoziladi, sozlanmagan
 * bo'lsa brauzerdagi `keleshek:learning:v1` saqlanadi va `storage` maydoni
 * buni ochiq ko'rsatadi. Pullik kursda `start_course_purchase` server tomonida
 * `pending` yozuv + toʻlov niyati yaratadi: holatni mijoz oʻzgartira olmaydi,
 * shuning uchun «toʻlov muvaffaqiyatli» degan xabar bu yerda yoʻq — faqat
 * «tasdiqlanishi kutilmoqda».
 */
import { create } from 'zustand';
import { formatMoney, tr } from '../i18n';
import { startCoursePurchase } from '../lib/checkout';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { useAuthStore } from './authStore';
import { claimLegacy, bindUserStorage, userKey } from '../lib/userStorage';

const STORAGE_KEY = 'keleshek:learning:v1';

export interface Enrollment {
  courseId: string;
  title: string;
  enrolledAt: string;
  /** 'free' — bepul kurs; 'completed' — serverda to'lov tasdiqlangan. */
  paymentStatus: 'free' | 'completed' | 'pending';
  synced: boolean;
}

export interface LessonState {
  lessonId: string;
  courseId: string;
  completed: boolean;
  updatedAt: string;
  /** Video oxirgi ko‘rilgan nuqta (sekund) — `lesson_progress.playback_position`. */
  lastPosition?: number;
}

export interface EnrollableCourse {
  id: string;
  title: string;
  isFree: boolean;
  price: number;
}

interface LocalShape {
  enrollments: Enrollment[];
  lessons: LessonState[];
  saved: string[];
}

function readLocal(): LocalShape {
  const empty: LocalShape = { enrollments: [], lessons: [], saved: [] };
  try {
    const raw = localStorage.getItem(userKey(STORAGE_KEY));
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as Partial<LocalShape>;
    return {
      enrollments: Array.isArray(parsed.enrollments) ? parsed.enrollments : [],
      lessons: Array.isArray(parsed.lessons) ? parsed.lessons : [],
      saved: Array.isArray(parsed.saved) ? parsed.saved : [],
    };
  } catch {
    return empty;
  }
}

function writeLocal(shape: LocalShape) {
  try {
    localStorage.setItem(userKey(STORAGE_KEY), JSON.stringify(shape));
  } catch {
    /* yopiq localStorage */
  }
}

/** Kursdagi darslarning bajarilgan foizi — doim dars holatidan qayta hisoblanadi. */
export function progressPercent(lessons: LessonState[], courseId: string, lessonIds: string[]) {
  if (lessonIds.length === 0) return 0;
  const done = lessons.filter(l => l.courseId === courseId && l.completed && lessonIds.includes(l.lessonId)).length;
  return Math.round((done / lessonIds.length) * 100);
}

export function completedLessonIds(lessons: LessonState[], courseId: string) {
  return lessons.filter(l => l.courseId === courseId && l.completed).map(l => l.lessonId);
}

/**
 * Video yurish nuqtasi uchun yozuv tanasi. `lesson_progress`ning haqiqiy
 * ustunlari — `completed` bu yerda yo‘q: yarim ko‘rilgan dars «bajarildi»
 * bo‘lib qolmasligi kerak, uni faqat o‘quvchi (yoki test) belgilaydi.
 */
export function watchPayload(userId: string, lessonId: string, seconds: number) {
  return {
    user_id: userId,
    lesson_id: lessonId,
    playback_position: Math.max(0, Math.round(seconds)),
    updated_at: new Date().toISOString(),
  };
}

/**
 * `lesson_progress`da kurs ustuni yo'q. Serverdagi «bajarilgan» belgisini kursga
 * bog'lash uchun zanjir qo'lda yig'iladi: `lessons.module_id` →
 * `course_modules.course_id`. Aks holda hydrate'dan keyin barcha darslar
 * kursga tegsiz qoladi va sahifa 0% ko'rsatadi.
 */
async function lessonCourseIndex(courseIds: string[]): Promise<Map<string, string>> {
  if (courseIds.length === 0) return new Map();
  const mods = await supabase
    .from('course_modules')
    .select('id, course_id')
    .in('course_id', courseIds)
    .limit(2000);
  if (mods.error || !mods.data) return new Map();
  const moduleToCourse = new Map(mods.data.map(m => [m.id as string, m.course_id as string]));
  const moduleIds = [...moduleToCourse.keys()];
  if (moduleIds.length === 0) return new Map();
  const les = await supabase.from('lessons').select('id, module_id').in('module_id', moduleIds).limit(5000);
  if (les.error || !les.data) return new Map();
  const index = new Map<string, string>();
  les.data.forEach(l => {
    const courseId = moduleToCourse.get(l.module_id as string);
    if (courseId) index.set(l.id as string, courseId);
  });
  return index;
}

export interface LearningState extends LocalShape {
  storage: 'local' | 'server';
  hydrated: boolean;
  notice: string | null;
  hydrate: (force?: boolean) => Promise<void>;
  enroll: (course: EnrollableCourse) => Promise<{ ok: boolean; reason?: string }>;
  drop: (courseId: string) => Promise<void>;
  toggleLesson: (courseId: string, lessonId: string) => Promise<void>;
  watch: (courseId: string, lessonId: string, seconds: number) => Promise<void>;
  toggleSave: (courseId: string) => Promise<void>;
  dismissNotice: () => void;
}

const initial = readLocal();

export const useLearningStore = create<LearningState>((set, get) => {
  const persist = () =>
    writeLocal({ enrollments: get().enrollments, lessons: get().lessons, saved: get().saved });

  /** Serverdagi joriy foydalanuvchi uchun yozuvlarni yuklab oladi. */
  const loadServer = async (userId: string) => {
    const enr = await supabase
      .from('course_enrollments')
      .select('course_id, payment_status, created_at, courses(title)')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(200);
    const prog = await supabase
      .from('lesson_progress')
      .select('lesson_id, completed, updated_at')
      .eq('user_id', userId)
      .limit(2000);
    const sav = await supabase.from('saved_courses').select('course_id').eq('user_id', userId).limit(200);
    if (enr.error || prog.error || sav.error) return null;

    const enrollments: Enrollment[] = (enr.data ?? []).map(row => ({
      courseId: row.course_id as string,
      title: ((row.courses as { title?: string } | null)?.title ?? tr('Kurs nomi olinmadi')),
      enrolledAt: (row.created_at as string) ?? new Date().toISOString(),
      paymentStatus: (row.payment_status as Enrollment['paymentStatus']) ?? 'free',
      synced: true,
    }));
    const lessons: LessonState[] = (prog.data ?? []).map(row => ({
      lessonId: row.lesson_id as string,
      courseId: '',
      completed: Boolean(row.completed),
      updatedAt: (row.updated_at as string) ?? new Date().toISOString(),
    }));
    const saved = (sav.data ?? []).map(row => row.course_id as string);
    const index = await lessonCourseIndex(enrollments.map(e => e.courseId));
    return {
      enrollments,
      lessons: lessons.map(l => ({ ...l, courseId: index.get(l.lessonId) ?? l.courseId })),
      saved,
    };
  };

  return {
    enrollments: initial.enrollments,
    lessons: initial.lessons,
    saved: initial.saved,
    storage: 'local',
    hydrated: false,
    notice: null,

    hydrate: async force => {
      if (get().hydrated && !force) return;
      const userId = useAuthStore.getState().user?.id;
      if (userId && isSupabaseConfigured) {
        const server = await loadServer(userId);
        if (server) {
          // Serverdagi holat asos; brauzerda qolgan, serverda hali yo'q darslar
          // qo'shiladi (lessonId bo'yicha takrorlanmaydi).
          const localLessons = get().lessons.filter(l => !server.lessons.some(s => s.lessonId === l.lessonId));
          const merged = { ...server, lessons: [...server.lessons, ...localLessons] };
          set({ ...merged, storage: 'server', hydrated: true });
          persist();
          return;
        }
        set({ notice: tr('Serverdagi o‘qish maʼlumotlari o‘qilmadi — brauzerdagi nusxa ko‘rsatilmoqda.') });
      }
      set({ hydrated: true });
    },

    enroll: async course => {
      if (get().enrollments.some(e => e.courseId === course.id)) return { ok: true };

      if (!course.isFree) {
        // Yozuvni server yaratadi: mijoz `pending` yozuvidan toʻlov holatini
        // oʻzgartira olmaydi (`guard_enrollment_payment`), kurs esa faqat
        // `completed` boʻlganda ochiladi (`can_view_module`).
        const purchase = await startCoursePurchase(course.id);
        if (!purchase.ok) {
          set({ notice: purchase.detail });
          return { ok: false, reason: purchase.kind };
        }
        const paidEnrollment: Enrollment = {
          courseId: course.id,
          title: course.title,
          enrolledAt: new Date().toISOString(),
          paymentStatus: purchase.state === 'captured' ? 'completed' : 'pending',
          synced: true,
        };
        set({
          storage: 'server',
          enrollments: [paidEnrollment, ...get().enrollments.filter(e => e.courseId !== course.id)],
          notice:
            purchase.state === 'captured'
              ? null
              : tr(
                "Toʻlov soʻrovi yuborildi: {amount}. Pul hali yechilmadi — administrator tasdiqlagach darslar ochiladi.",
                { amount: formatMoney(purchase.amount) },
              ),
        });
        persist();
        return { ok: true };
      }

      const enrollment: Enrollment = {
        courseId: course.id,
        title: course.title,
        enrolledAt: new Date().toISOString(),
        paymentStatus: 'free',
        synced: false,
      };
      set({ enrollments: [enrollment, ...get().enrollments] });
      persist();

      const userId = useAuthStore.getState().user?.id;
      if (!userId || !isSupabaseConfigured) {
        set({ notice: tr('Yozuv faqat shu brauzerda saqlandi (backend ulanmagan yoki kirmadingiz).') });
        return { ok: true };
      }
      const { error } = await supabase
        .from('course_enrollments')
        .insert({ user_id: userId, course_id: course.id, amount_paid: 0, payment_status: 'completed' });
      if (error) {
        set({ notice: tr("Serverga yozib bo'lmadi — yozuv shu brauzerda qoldi.") });
        return { ok: true };
      }
      set({
        storage: 'server',
        enrollments: get().enrollments.map(e => (e.courseId === course.id ? { ...e, synced: true } : e)),
        notice: null,
      });
      persist();
      return { ok: true };
    },

    drop: async courseId => {
      const target = get().enrollments.find(e => e.courseId === courseId);
      const lessons = get().lessons.filter(l => l.courseId !== courseId);
      const remaining = get().enrollments.filter(e => e.courseId !== courseId);
      set({ enrollments: remaining, lessons, saved: get().saved.filter(id => id !== courseId) });
      persist();
      const userId = useAuthStore.getState().user?.id;
      if (!target?.synced || !userId || !isSupabaseConfigured) return;
      const { data } = await supabase
        .from('lesson_progress')
        .select('lesson_id')
        .eq('user_id', userId)
        .in('lesson_id', lessons.map(l => l.lessonId));
      if (data?.length) {
        await supabase
          .from('lesson_progress')
          .delete()
          .eq('user_id', userId)
          .in('lesson_id', data.map(r => r.lesson_id as string));
      }
      const { error } = await supabase.from('course_enrollments').delete().eq('user_id', userId).eq('course_id', courseId);
      // RLS DELETE'ni 0 qator bilan ham «muvaffaqiyatli» qaytaradi, shuning uchun
      // yozuv roppa-rosa o'chganini qayta o'qib tekshiramiz.
      const { data: still } = await supabase
        .from('course_enrollments')
        .select('course_id')
        .eq('user_id', userId)
        .eq('course_id', courseId)
        .limit(1);
      if (error || still?.length) {
        set({ enrollments: [target, ...remaining], notice: tr("Server yozuvni o'chira olmadi — yozuv joyida qoldi.") });
        persist();
      }
    },

    toggleLesson: async (courseId, lessonId) => {
      const existing = get().lessons.find(l => l.lessonId === lessonId && l.courseId === courseId);
      const nextDone = !existing?.completed;
      const stamp = new Date().toISOString();
      const lessons = existing
        ? get().lessons.map(l =>
            l.lessonId === lessonId && l.courseId === courseId ? { ...l, completed: nextDone, updatedAt: stamp } : l,
          )
        : [...get().lessons, { lessonId, courseId, completed: nextDone, updatedAt: stamp }];
      set({ lessons });
      persist();

      const userId = useAuthStore.getState().user?.id;
      if (!userId || !isSupabaseConfigured) return;

      const { error } = await supabase
        .from('lesson_progress')
        .upsert(
          { user_id: userId, lesson_id: lessonId, completed: nextDone, progress: nextDone ? 100 : 0 },
          { onConflict: 'user_id,lesson_id' },
        );
      if (error) {
        // Server rad etsa — optimistik belgini orqaga qaytaramiz: aks holda
        // UI «bajarilgan» koʻrinadi, lekin bazada yozuv yoʻq boʻladi.
        set({
          lessons: existing
            ? get().lessons.map(l =>
                l.lessonId === lessonId && l.courseId === courseId
                  ? { ...l, completed: Boolean(existing.completed), updatedAt: existing.updatedAt }
                  : l,
              )
            : get().lessons.filter(l => !(l.lessonId === lessonId && l.courseId === courseId)),
          notice:
            error.code === '42501'
              ? error.message
              : tr("Dars holatini serverga yozib bo'lmadi — brauzerda saqlandi."),
        });
        persist();
        return;
      }
      // Bosqich serverda `lesson_progress`dan qayta hisoblanadi
      // (`enrollments_guard_progress` triggeri) — mijoz hisoblagan foiz
      // yozilmaydi, aks holda har qanday JWT egasi 100% deb yza olardi.
      const { error: recalcError } = await supabase.rpc('recalc_enrollment_progress', {
        p_course_id: courseId,
      });
      if (recalcError) {
        set({ notice: tr("Kurs bosqichini yangilab bo'lmadi — dars holati serverda saqlangan.") });
      } else {
        set({
          enrollments: get().enrollments.map(e =>
            e.courseId === courseId ? { ...e, synced: true } : e,
          ),
        });
      }
      set({ storage: 'server' });
    },

    watch: async (courseId, lessonId, seconds) => {
      const position = Math.max(0, Math.round(seconds));
      const lessons = get().lessons;
      const existing = lessons.find(l => l.lessonId === lessonId && l.courseId === courseId);
      const next = existing
        ? lessons.map(l => (l === existing ? { ...l, lastPosition: position } : l))
        : [...lessons, { lessonId, courseId, completed: false, updatedAt: new Date().toISOString(), lastPosition: position }];
      if (existing?.lastPosition === position) return;
      set({ lessons: next });
      persist();

      const userId = useAuthStore.getState().user?.id;
      if (!userId || !isSupabaseConfigured) return;
      const { error } = await supabase
        .from('lesson_progress')
        .upsert(watchPayload(userId, lessonId, position), { onConflict: 'user_id,lesson_id' });
      if (error) set({ notice: tr('Ko‘rish nuqtasi serverga yozilmadi — brauzerda saqlandi.') });
    },

    toggleSave: async courseId => {
      const has = get().saved.includes(courseId);
      const saved = has ? get().saved.filter(id => id !== courseId) : [courseId, ...get().saved];
      set({ saved });
      persist();
      const userId = useAuthStore.getState().user?.id;
      if (!userId || !isSupabaseConfigured) return;
      if (has) {
        await supabase.from('saved_courses').delete().eq('user_id', userId).eq('course_id', courseId);
        return;
      }
      const { error } = await supabase.from('saved_courses').insert({ user_id: userId, course_id: courseId });
      if (error) set({ notice: tr("Saqlangan ro'yxatni serverga yozib bo‘lmadi — brauzerda saqlandi.") });
    },

    dismissNotice: () => set({ notice: null }),
  };
});

/** Hisob almashganda brauzerdagi bo'lim shu foydalanuvchiningkiga almashtiriladi. */
bindUserStorage(() => {
  claimLegacy(STORAGE_KEY);
  const next = readLocal();
  useLearningStore.setState({
    enrollments: next.enrollments,
    lessons: next.lessons,
    saved: next.saved,
    storage: 'local',
    hydrated: false,
    notice: null,
  });
  // Sahifa sessiya tiklanishidan oldin ochilgan boʻlsa, birinchi hydrate() kirish
  // holatisiz ishga tushadi va «faqat brauzer»da qoladi. Hisob almashganda server
  // maʼlumotlarini shu yerda qayta yuklaymiz.
  if (isSupabaseConfigured && useAuthStore.getState().user?.id) {
    void useLearningStore.getState().hydrate(true);
  }
});
