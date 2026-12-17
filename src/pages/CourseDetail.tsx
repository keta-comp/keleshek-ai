/**
 * Kurs sahifasi: dastur, dars oynasi, test va o'quv progressi.
 *
 * Bepul kursda yozuv darhol ochiladi. Pullik kursda «Sotib olish» serverda
 * `pending` yozuv + toʻlov niyati yaratadi (`start_course_purchase`) — pul
 * yechilmaydi, darslar tasdiqlanmaguncha yopiq qoladi va sahifa «toʻlov
 * oʻtdi» demaydi. Progress `lesson_progress` holatidan qayta hisoblanadi —
 * saqlangan foizga ishonilmaydi.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  Clock,
  Copy,
  FileText,
  GraduationCap,
  Layers,
  Lock,
  Play,
  RotateCcw,
  ShieldAlert,
  Star,
  Unlock,
  X,
} from 'lucide-react';
import { ROUTES } from '../config/routes';
import { formatMoney, formatNumber } from '../i18n/format';
import { useT } from '../i18n/hooks';
import { activePaymentProvider, isPaymentProviderConfigured } from '../lib/checkout';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { allLessons, courseAuthor, courseStats, loadCourseById, type CatalogCourse } from '../lib/courseCatalog';
import { breadcrumbNode, brandTitle, NO_INDEX, SITE_NAME, SITE_ORIGIN, useSeo } from '../lib/seo';
import type { DraftLesson } from '../stores/teacherCourseStore';
import { useMentorStore } from '../stores/mentorStore';
import { progressPercent, useLearningStore } from '../stores/learningStore';
import { useAuthStore } from '../stores/authStore';
import SecureVideoPlayer from '../components/SecureVideoPlayer';
import { EmptyState, LoadingState } from '../components/shared/StateViews';
import { cn } from '../lib/utils';

function youTubeId(url: string) {
  const patterns = [/[?&]v=([^&#]+)/, /youtu\.be\/([^?&#]+)/, /youtube\.com\/embed\/([^?&#]+)/];
  for (const re of patterns) {
    const m = url.match(re);
    if (m) return m[1];
  }
  return null;
}

interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
}

/** `grade_quiz()` qaytaradigan baholash natijasi — javob matni bu yerda yoʻq. */
interface QuizVerdict {
  id: string;
  answered: boolean;
  is_correct: boolean;
  explanation: string | null;
}

/** Dars testi — savollar `quiz_questions` jadvalidan, baholash esa serverdan. */
function LessonQuiz({ lesson, onPassed }: { lesson: DraftLesson; onPassed: () => void }) {
  const t = useT();
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [state, setState] = useState<'idle' | 'loading' | 'empty' | 'ready' | 'error'>('loading');
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [verdicts, setVerdicts] = useState<Record<string, QuizVerdict> | null>(null);
  const [score, setScore] = useState<{ right: number; total: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const checked = verdicts !== null;

  useEffect(() => {
    let alive = true;
    if (!isSupabaseConfigured) {
      setState('empty');
      return;
    }
    void (async () => {
      // `correct_answer` va `explanation` endi alohida, o'quvchi uchun yopiq
      // jadvalda (quiz_answer_keys) — shuning uchun bu yerda so'ralmaydi.
      const { data, error } = await supabase
        .from('quiz_questions')
        .select('id, question, options, order_index')
        .eq('lesson_id', lesson.id)
        .order('order_index', { ascending: true });
      if (!alive) return;
      if (error) {
        setState('error');
        return;
      }
      const rows = (data ?? []).map(r => ({
        id: r.id as string,
        question: (r.question as string) ?? '',
        options: Array.isArray(r.options) ? (r.options as string[]) : [],
      }));
      setQuestions(rows);
      setState(rows.length ? 'ready' : 'empty');
    })();
    return () => {
      alive = false;
    };
  }, [lesson.id]);

  const submit = async () => {
    const userId = useAuthStore.getState().user?.id;
    if (!userId) {
      setNotice(t('Testni baholash uchun tizimga kiring.'));
      return;
    }
    setBusy(true);
    setNotice(null);
    const { data, error } = await supabase.rpc('grade_quiz', {
      p_lesson_id: lesson.id,
      p_answers: answers,
    });
    setBusy(false);
    if (error || !data) {
      setNotice(t('Javoblarni tekshirib bo‘lmadi — qayta urinib ko‘ring.'));
      return;
    }
    const res = data as unknown as {
      total: number;
      right: number;
      passed: boolean;
      results: QuizVerdict[];
    };
    setVerdicts(Object.fromEntries(res.results.map(r => [r.id, r])));
    setScore({ right: res.right, total: res.total });
    if (res.passed) {
      onPassed();
    } else if (res.total === 0) {
      // `grade_quiz()` `passed=true` deganida ham bu tarmoqqa tushadi:
      // baholaydigan savol yo‘q — «barcha javoblar to‘g‘ri» deb bo‘lmaydi.
      setNotice(t('Bu darsda baholanadigan savol yo‘q.'));
    } else {
      setNotice(
        res.right === 0
          ? t('Birorta javob to‘g‘ri emas — izohlarni o‘qib, qayta urinib ko‘ring.')
          : t('{right}/{total} to‘g‘ri. Dars tugagan hisoblanishi uchun barcha javoblar to‘g‘ri bo‘lishi kerak.', { right: res.right, total: res.total }),
      );
    }
  };

  if (state === 'loading') return <p className="p-5 text-sm text-gray-300">{t('Test yuklanmoqda...')}</p>;
  if (state === 'empty') {
    return (
      <p className="p-5 text-sm leading-relaxed text-gray-300">
        {t("Bu dars uchun test savollari yo’q.")}
      </p>
    );
  }
  if (state === 'error') {
    return <p className="p-5 text-sm text-red-300">{t("Test savollarini o‘qib bo‘lmadi.")}</p>;
  }

  return (
    <div className="space-y-4 p-5">
      {questions.map((q, qi) => {
        const explanation = verdicts?.[q.id]?.explanation ?? null;
        return (
        <div key={q.id} className="rounded-xl border border-white/15 p-4">
          <p className="text-sm font-semibold text-white">
            {qi + 1}. {t(q.question)}
          </p>
          <div className="mt-3 space-y-2">
            {q.options.map(opt => (
              <label key={opt} className="flex cursor-pointer items-center gap-3 text-sm text-gray-200">
                <input
                  type="radio"
                  name={q.id}
                  value={opt}
                  checked={answers[q.id] === opt}
                  onChange={() => setAnswers(prev => ({ ...prev, [q.id]: opt }))}
                  className="h-4 w-4 accent-violet-400"
                />
                {t(opt)}
                {checked && answers[q.id] === opt && verdicts?.[q.id]?.is_correct && (
                  <Check size={14} className="text-emerald-300" />
                )}
                {checked && answers[q.id] === opt && verdicts?.[q.id] && !verdicts[q.id].is_correct && (
                  <X size={14} className="text-red-300" />
                )}
              </label>
            ))}
          </div>
          {checked && !verdicts?.[q.id]?.answered && (
            <p className="mt-3 text-xs text-amber-300">{t('Bu savolga javob berilmagan.')}</p>
          )}
          {checked && explanation && (
            <p className="mt-3 text-xs text-gray-300">{t(explanation)}</p>
          )}
        </div>
        );
      })}

      <div className="flex flex-wrap items-center gap-3">
        {!checked ? (
          <button
            type="button"
            onClick={() => void submit()}
            disabled={busy}
            className="btn-k rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-violet-700 disabled:opacity-60"
          >
            {busy ? t('Tekshirilmoqda...') : t('Javoblarni tekshirish')}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              setVerdicts(null);
              setScore(null);
              setAnswers({});
              setNotice(null);
            }}
            className="btn-k inline-flex items-center gap-1.5 rounded-xl border border-white/25 px-4 py-2.5 text-sm font-semibold text-white hover:bg-gray-800"
          >
            <RotateCcw size={14} /> {t('Qayta urinish')}
          </button>
        )}
        {score && (
          <p className="text-sm font-semibold text-white">
            {t('{right} / {total} to‘g‘ri', { right: score.right, total: score.total })}
          </p>
        )}
      </div>
      {notice && <p className="text-xs text-gray-300">{notice}</p>}
    </div>
  );
}

/** `video_files` — `video-upload` orqali Storage’ga qo‘yilgan haqiqiy fayl. */
interface VideoFileRow {
  id: string;
  duration: number | null;
  processing_status: string;
  processing_error: string | null;
}

/**
 * Darsga biriktirilgan yuklangan faylni oladi. `video-playback` Edge Function’i
 * signed URL’ni shu yozuvdan yasaydi — yozuv bo‘lmasa ko‘rsatadigan narsa yo‘q,
 * shuning uchun bo‘sh qaytadi va oddiy manbaga (`videoUrl`) o‘tadi.
 */
function useLessonVideoFile(lessonId: string, contentType: string) {
  const [file, setFile] = useState<VideoFileRow | null>(null);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    let alive = true;
    setFile(null);
    if (contentType !== 'video' || !isSupabaseConfigured) {
      setChecking(false);
      return;
    }
    setChecking(true);
    void (async () => {
      const { data, error } = await supabase
        .from('video_files')
        .select('id, duration, processing_status, processing_error')
        .eq('lesson_id', lessonId)
        .order('created_at', { ascending: false })
        .limit(3);
      if (!alive) return;
      setChecking(false);
      setFile(error ? null : ((data ?? []) as unknown as VideoFileRow[]).find(f => f.processing_status === 'completed') ?? null);
    })();
    return () => {
      alive = false;
    };
  }, [lessonId, contentType]);

  return { file, checking };
}

/** Kurs boʻylab qulf xaritasi — `my_course_locks()`. */
interface LessonLock {
  prevId: string | null;
  prevTitle: string | null;
}

/**
 * Yozilgan oʻquvchi uchun butun kursning qulflangan darslari bitta soʻrovda
 * olinadi (`my_course_locks`, 20261217120000). Roʻyxatda kelmagan dars ochiq.
 * Muallif/admin uchun qulf umuman yoʻq — ular soʻrov yubormaydi.
 */
function useCourseLocks(courseId: string | undefined, enabled: boolean) {
  const [locks, setLocks] = useState<Map<string, LessonLock>>(new Map());
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let alive = true;
    if (!enabled || !courseId || !isSupabaseConfigured) {
      setLocks(new Map());
      return;
    }
    void (async () => {
      const { data, error } = await supabase.rpc('my_course_locks', { p_course_id: courseId });
      if (!alive || error) return;
      const rows = Array.isArray(data) ? (data as unknown as { lesson_id: string; prev_lesson_id?: string | null; prev_title?: string | null }[]) : [];
      setLocks(new Map(rows.map(r => [r.lesson_id, { prevId: r.prev_lesson_id ?? null, prevTitle: r.prev_title ?? null }])));
    })();
    return () => {
      alive = false;
    };
  }, [courseId, enabled, tick]);

  // Dars yakungach qulf ochiladi — xaritani qayta oʻqish kerak.
  return { locks, reloadLocks: () => setTick(v => v + 1) };
}

function LessonPlayer({ lesson, onClose, onToggle, onMarkDone, onProgress, onRefresh, completed }: {
  lesson: DraftLesson;
  onClose: () => void;
  onToggle: () => void;
  onMarkDone: () => void;
  onProgress: (seconds: number) => void;
  onRefresh: () => void;
  completed: boolean;
}) {
  const t = useT();
  const embed = lesson.videoUrl ? youTubeId(lesson.videoUrl) : null;
  const direct = lesson.videoUrl && !embed && /\.(mp4|webm|ogg)(\?|$)/i.test(lesson.videoUrl);
  const { file: videoFile, checking } = useLessonVideoFile(lesson.id, lesson.contentType);

  return (
    <div className="overflow-hidden rounded-2xl bg-gray-900">
      <div className="flex items-center justify-between gap-3 border-b border-gray-800 px-5 py-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-white">{t(lesson.title)}</p>
          <p className="mt-0.5 text-xs text-gray-300">
            {lesson.contentType === 'video' ? t('Video dars') : lesson.contentType === 'text' ? t('Matn dars') : lesson.contentType === 'quiz' ? t('Test darsi') : t('Topshiriq')}
            {lesson.durationSec > 0 && <> · {t('{count} daqiqa', { count: Math.round(lesson.durationSec / 60) })}</>}
          </p>
        </div>
        <button type="button" onClick={onClose} aria-label={t('Yopish')} className="rounded-lg p-1.5 text-gray-600 hover:bg-gray-800 hover:text-white">
          <X size={16} />
        </button>
      </div>

      {checking ? (
        <div className="flex aspect-video items-center justify-center px-6 text-center text-xs text-gray-300">
          {t('Video yuklanmoqda...')}
        </div>
      ) : videoFile ? (
        <SecureVideoPlayer
          videoId={videoFile.id}
          lessonId={lesson.id}
          onProgress={onProgress}
          onComplete={onRefresh}
        />
      ) : embed ? (
        <div className="aspect-video">
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${embed}?rel=0`}
            className="h-full w-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            title={t(lesson.title)}
          />
        </div>
      ) : direct ? (
        <video src={lesson.videoUrl} className="aspect-video w-full" controls playsInline />
      ) : lesson.contentType === 'quiz' ? (
        <LessonQuiz lesson={lesson} onPassed={onMarkDone} />
      ) : lesson.textContent ? (
        <div className="max-h-[520px] overflow-y-auto whitespace-pre-wrap p-6 text-sm leading-relaxed text-gray-200">
          {lesson.textContent}
        </div>
      ) : lesson.videoUrl ? (
        <div className="p-6 text-sm leading-relaxed text-gray-300">{t('Bu videoni ko‘rsatib bo‘lmadi.')}</div>
      ) : (
        <div className="flex flex-col items-center justify-center gap-3 p-10 text-center">
          <FileText className="text-gray-600" size={26} />
          <p className="text-sm text-gray-400">{t('Bu darsda hali fayl yoki matn yo‘q')}</p>
        </div>
      )}

      {lesson.description && <p className="border-t border-gray-800 px-5 py-3 text-sm text-gray-400">{t(lesson.description)}</p>}

      <div className="border-t border-gray-800 px-5 py-4">
        {videoFile ? (
          <p className="text-xs leading-relaxed text-gray-300">
            {t('Video 95% ko‘rilganda dars bajarilgan hisoblanadi.')}{' '}
            {completed ? t('Hozir bajarilgan deb belgilangan.') : t('Qo‘lda belgilab bo‘lmaydi.')}
          </p>
        ) : (
          <button
            type="button"
            onClick={onToggle}
            className={cn(
              'btn-k inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors',
              completed ? 'bg-emerald-500/25 text-emerald-100 hover:bg-emerald-500/35' : 'bg-violet-600 text-white hover:bg-violet-700',
            )}
          >
            {completed ? <CheckCircle2 size={16} /> : <Circle size={16} />}
            {completed ? t('Bajarilgan deb belgilangan') : t('Bajarildi deb belgilash')}
          </button>
        )}
      </div>
    </div>
  );
}

export default function CourseDetail() {
  const t = useT();
  const { id } = useParams<{ id: string }>();
  const [course, setCourse] = useState<CatalogCourse | null>(null);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(true);
  const [activeLesson, setActiveLesson] = useState<DraftLesson | null>(null);
  // Dars ochiq bo'lganda pufakcha shu darsning matniga bog'lanadi: o'quvchi
  // tushunmagan joyini ochiq sahifani tark etmasdan so'raydi.
  const setLessonContext = useMentorStore(s => s.setLesson);
  useEffect(() => {
    if (!activeLesson) return;
    setLessonContext({ id: activeLesson.id, title: activeLesson.title });
    return () => setLessonContext(null);
  }, [activeLesson, setLessonContext]);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const playerRef = useRef<HTMLDivElement | null>(null);

  const user = useAuthStore(s => s.user);
  const enrollments = useLearningStore(s => s.enrollments);
  const lessons = useLearningStore(s => s.lessons);
  const savedIds = useLearningStore(s => s.saved);
  const hydrate = useLearningStore(s => s.hydrate);
  const enroll = useLearningStore(s => s.enroll);
  const drop = useLearningStore(s => s.drop);
  const toggleLesson = useLearningStore(s => s.toggleLesson);
  const watchLesson = useLearningStore(s => s.watch);
  const toggleSave = useLearningStore(s => s.toggleSave);

  useEffect(() => {
    if (!id) return;
    let alive = true;
    setLoading(true);
    void (async () => {
      await hydrate();
      const result = await loadCourseById(id);
      if (!alive) return;
      setCourse(result.course);
      setLoading(false);
    })();
    return () => {
      alive = false;
    };
  }, [id, hydrate]);

  const lessonIds = useMemo(() => (course ? allLessons(course).map(l => l.id) : []), [course]);
  // `lessons_select` siyosati yozuvgacha darlarni yashiradi, shuning uchun yozuv
  //dan keyin (va yozuvdan chiqqanda) kursni noldan o'qib turamiz.
  const refreshCourse = useCallback(async () => {
    if (!id) return;
    const result = await loadCourseById(id);
    setCourse(result.course);
  }, [id]);
  const stats = useMemo(() => (course ? courseStats(course) : { modules: 0, lessons: 0, minutes: 0, previews: 0 }), [course]);

  // Sahifa tavsifi va JSON-LD faqat bazadagi haqiqiy maydonlardan yig'iladi:
  // darslar soni, narx, sertifikat. Kurs topilmasa — `noindex`.
  useSeo(
    course
      ? {
          title: brandTitle(`${course.title}${t(' — kurs: darslar va narxi')}`),
          description: [
            course.description,
            stats.lessons ? t('{n} dars', { n: stats.lessons }) : null,
            course.isFree ? t('Bepul') : formatMoney(course.price),
            course.hasCertificate ? t('Sertifikat beradi') : null,
          ]
            .filter(Boolean)
            .join(' · '),
          path: `${ROUTES.courses}/${course.id}`,
          jsonLd: [
            {
              '@type': 'Course',
              '@id': `${SITE_ORIGIN}${ROUTES.courses}/${course.id}#course`,
              name: course.title,
              description: course.description,
              ...(course.teacherName || course.isPlatform
                ? {
                    provider: {
                      '@type': 'Organization',
                      name: course.isPlatform ? SITE_NAME : (course.teacherName as string),
                    },
                  }
                : {}),
              offers: {
                '@type': 'Offer',
                category: course.isFree ? 'Free' : 'Paid',
                price: course.isFree ? 0 : course.price,
                priceCurrency: 'UZS',
                url: `${SITE_ORIGIN}${ROUTES.courses}/${course.id}`,
              },
            },
            breadcrumbNode([
              { name: t('Bosh sahifa'), path: '/' },
              { name: t('Kurslar'), path: ROUTES.courses },
              { name: course.title, path: `${ROUTES.courses}/${course.id}` },
            ]),
          ],
        }
      : {
          title: brandTitle('Kurs topilmadi'),
          description: t("Bu kurs ochiq emas yoki o'chirilgan."),
          path: `${ROUTES.courses}/${id}`,
          robots: NO_INDEX,
        }
  );
  const enrollment = useMemo(() => enrollments.find(e => e.courseId === id), [enrollments, id]);
  const isOwner = Boolean(course && user && course.teacherId === user.id);
  const enrolled = Boolean(enrollment);
  // Yozuv bor, lekin toʻlov hali tasdiqlanmagan: `can_view_module` faqat
  // `completed` holatida darsni ochadi, shuning uchun huquqni shu belgidan
  // hisoblaymiz — aks holda «yozilgansiz» deb yopiq roʻyxat koʻrsatilardi.
  const pendingPayment = enrollment?.paymentStatus === 'pending';
  const hasAccess = (enrolled && !pendingPayment) || isOwner;
  const progress = hasAccess ? progressPercent(lessons, course?.id ?? '', lessonIds) : 0;
  const doneSet = useMemo(
    () => new Set(lessons.filter(l => l.courseId === course?.id && l.completed).map(l => l.lessonId)),
    [lessons, course],
  );
  // «Boshlash / davom etish» har doim tartibli birinchi bajarilmagan darsni ochadi.
  const orderedLessons = useMemo(() => (course?.modules ?? []).flatMap(m => m.lessons), [course]);
  const { locks, reloadLocks } = useCourseLocks(course?.id, enrolled && !isOwner);
  const nextLesson = useMemo(
    () =>
      orderedLessons.find(l => !doneSet.has(l.id) && !locks.has(l.id)) ??
      orderedLessons.find(l => !doneSet.has(l.id)) ??
      orderedLessons[0] ??
      null,
    [orderedLessons, doneSet, locks],
  );
  // `lessons_select` siyosati yozilmagan o'quvchiga faqat `is_preview` darslarni
  // qaytaradi (`can_view_module`), shuning uchun bepul kurs ham yozilishni kutadi.
  const canView = (lesson: DraftLesson) => lesson.isPreview || hasAccess;

  /**
   * Yo'l xaritasidan «keyingi dars» havolasi: `?lesson=<id>` ochiq bo'lsa
   * shu dars darhol ochiladi. Dars ko'rinmaydigan yoki oldingi dars bilan
   * qulflangan bo'lsa jim o'tamiz — o'quvchini aldamaydigan xabar chizmaymiz.
   */
  const lessonParam = useSearchParams()[0].get('lesson');
  useEffect(() => {
    if (!course || !lessonParam || activeLesson) return;
    const target = orderedLessons.find(l => l.id === lessonParam);
    if (!target || !canView(target) || locks.has(target.id)) return;
    setActiveLesson(target);
    window.setTimeout(() => playerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [course, lessonParam, orderedLessons, hasAccess, locks]);
  // Ro'yxat bo'sh bo'lsa bu «darslar yo'q» degani emas: bizga ko'rinmayotgan
  // bo'lishi ham mumkin. Faqat to'liq ko'rish huquqi bo'lganda shunday deyiladi.
  const seesAllLessons = hasAccess;

  if (loading) return <LoadingState label={t('Kurs yuklanmoqda...')} />;

  if (!course) {
    return (
      <EmptyState
        icon={BookOpen}
        title={t('Kurs topilmadi')}
        description={t('Bunday kurs topilmadi — havolani tekshiring.')}
        action={{ label: t('Katalogga qaytish'), to: ROUTES.courses }}
      />
    );
  }

  const author = courseAuthor(course);
  // Darsni ochadi va pleerni ko‘rinadigan joyga og‘diradi.
  const openLesson = (lesson: DraftLesson) => {
    setActiveLesson(lesson);
    window.setTimeout(() => playerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
  };

  /** Qulf ostidagi darsdan «oldingisini» ochish — roʻyxatdagi «Oching» tugmasi. */
  const openPrevLesson = (prevId: string) => {
    const prev = orderedLessons.find(l => l.id === prevId);
    if (prev) openLesson(prev);
  };

  const handleEnroll = async () => {
    setBusy(true);
    const result = await enroll({ id: course.id, title: course.title, isFree: course.isFree, price: course.price });
    if (result.ok) {
      await refreshCourse();
      setNotice(null);
      // Yozilgach kurs darhol boshlanadi: birinchi dars ochilib, pleerga scroll.
      const first = course.modules.flatMap(m => m.lessons)[0];
      if (first) openLesson(first);
    } else {
      setNotice(
        result.reason === 'auth_required'
          ? t('Bu amal uchun tizimga kirish kerak.')
          : t('Amal bajarilmadi — qayta urinib ko‘ring.'),
      );
    }
    setBusy(false);
  };

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 px-4 pt-24 sm:px-6">
      <Link to={ROUTES.courses} className="inline-flex items-center gap-1.5 text-sm font-medium text-keleshek-purple-dark hover:underline">
        <ArrowLeft size={14} /> {t('Kurslar')}
      </Link>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="clay clay-flat rounded-4xl bg-white p-6 lg:col-span-2 lg:mt-10">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-full bg-keleshek-purple-glow px-3 py-1 font-semibold text-keleshek-purple-dark">{t(course.category)}</span>
              {course.hasCertificate && (
                <span className="inline-flex items-center gap-1 rounded-full border border-keleshek-border px-3 py-1 text-keleshek-muted">
                  <GraduationCap size={13} /> {t('sertifikat beriladi')}
                </span>
              )}
            </div>
            <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-keleshek-ink">{t(course.title)}</h1>
            <p className="mt-2 text-sm leading-relaxed text-keleshek-muted">
              {t(course.description || 'O‘qituvchi kurs tavsifini kiritmagan.')}
            </p>

            <div className="mt-5 flex flex-wrap gap-2 text-xs text-keleshek-muted">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-keleshek-surface px-3 py-1.5">
                <Layers size={13} /> {t('{count} modul', { count: stats.modules })}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-keleshek-surface px-3 py-1.5">
                <BookOpen size={13} />
                {stats.lessons === 0 && !seesAllLessons
                  ? t('darslar yozilgandan keyin')
                  : t(seesAllLessons ? '{count} dars' : '{count} ochiq dars', { count: stats.lessons })}
              </span>
              {stats.minutes > 0 && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-keleshek-surface px-3 py-1.5">
                  <Play size={13} /> {t('{count} daqiqa', { count: stats.minutes })}
                </span>
              )}
              <span className="inline-flex items-center gap-1.5 rounded-full bg-keleshek-surface px-3 py-1.5">
                <Star size={13} />
                {course.rating === null ? t('baholanmagan') : `${course.rating.toFixed(1)} (${course.reviewCount ?? 0})`}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-keleshek-surface px-3 py-1.5">
                {course.enrollmentCount === null
                  ? t("o'quvchilar soni ko‘rsatilmagan")
                  : t("{count} o'quvchi", { count: course.enrollmentCount })}
              </span>
            </div>

            <p className="mt-4 text-sm text-keleshek-ink">
              {t(author.label)}: <span className="font-semibold">{author.name || t('ko‘rsatilmagan')}</span>
            </p>

            <button
              type="button"
              onClick={() => {
                void navigator.clipboard.writeText(window.location.href);
                setCopied(true);
              }}
              className="btn-k mt-5 inline-flex items-center gap-1.5 rounded-xl border border-keleshek-border px-4 py-2 text-xs font-semibold text-keleshek-ink hover:bg-keleshek-purple-glow"
            >
              {copied ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
              {copied ? t('Havola nusxalandi') : t('Sahifa havolasini nusxalash')}
            </button>
          </div>
        </div>

        <div className="clay clay-flat rounded-4xl bg-white p-6 lg:mt-10">
          <p className="font-display text-2xl font-extrabold text-keleshek-purple-dark">
            {course.isFree ? t('Bepul') : formatMoney(course.price)}
          </p>
          <p className="mt-1 text-xs text-keleshek-muted">
            {course.isFree
              ? t('To‘lovsiz yozilish mumkin')
              : isPaymentProviderConfigured
                ? t('To‘lov provayderi: {provider}', { provider: activePaymentProvider ?? '—' })
                : t('To‘lov administrator tasdig‘i bilan ochiladi')}
          </p>

          {pendingPayment ? (
            <div className="mt-5 space-y-3">
              <div className="flex items-start gap-2 rounded-2xl bg-amber-50 px-3 py-2.5 text-sm font-semibold text-amber-800">
                <Clock size={16} className="mt-0.5 shrink-0" />
                {t('To‘lov tasdiqlanishi kutilmoqda')}
              </div>
              <p className="text-xs leading-relaxed text-keleshek-muted">
                {t("{amount} so‘mlik to‘lov so‘rovi yuborildi — pul hali yechilmadi. Tasdiqlangach darslar ochiladi.", { amount: formatNumber(course.price) })}
              </p>
              <button
                type="button"
                onClick={() => void drop(course.id).then(refreshCourse)}
                className="btn-k w-full rounded-xl border border-keleshek-border py-2.5 text-sm font-semibold text-keleshek-ink hover:bg-keleshek-surface"
              >
                {t('To‘lov so‘rovi bekor qilinsin')}
              </button>
            </div>
          ) : enrolled ? (
            <div className="mt-5 space-y-3">
              <div className="flex items-center gap-2 rounded-2xl bg-emerald-50 px-3 py-2.5 text-sm font-semibold text-emerald-700">
                <CheckCircle2 size={16} /> {t('Kursga yozilgansiz')}
              </div>
              {nextLesson && (
                <button
                  type="button"
                  onClick={() => openLesson(nextLesson)}
                  className="btn-primary btn-k w-full rounded-xl py-3 text-sm font-semibold text-white"
                >
                  {progress === 0 ? t('Kursni boshlash') : progress === 100 ? t('Kursni qayta ko‘rish') : t('Davom etish')}
                </button>
              )}
              <div>
                <div className="h-2 overflow-hidden rounded-full bg-emerald-100">
                  <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${progress}%` }} />
                </div>
                <p className="mt-1.5 text-xs text-keleshek-muted">
                  {t('{percent}% · {done}/{total} dars bajarilgan', { percent: progress, done: doneSet.size, total: lessonIds.length })}
                </p>
              </div>
              {progress === 100 && course.hasCertificate && (
                <Link
                  to={ROUTES.certificates}
                  className="flex items-center gap-2 rounded-2xl bg-keleshek-purple-glow px-3 py-2.5 text-sm font-semibold text-keleshek-purple-dark transition-colors hover:bg-keleshek-purple/10"
                >
                  <GraduationCap size={16} className="shrink-0" />
                  {t('Kurs yakunlandi! Sertifikatni koʻrish')}
                </Link>
              )}
              <button
                type="button"
                onClick={() => void drop(course.id).then(refreshCourse)}
                className="btn-k w-full rounded-xl border border-keleshek-border py-2.5 text-sm font-semibold text-keleshek-ink hover:bg-keleshek-surface"
              >
                {t('Yozuvidan chiqish')}
              </button>
            </div>
          ) : !user && !course.isFree ? (
            <>
              <Link
                to={`${ROUTES.auth}?redirect=${encodeURIComponent(`${ROUTES.courses}/${course.id}`)}`}
                className="btn-primary btn-k mt-5 flex w-full items-center justify-center rounded-xl py-3 text-sm font-semibold text-white"
              >
                {t('Sotib olish uchun tizimga kiring')}
              </Link>
              <p className="mt-3 text-xs leading-relaxed text-keleshek-muted">
                {t('Toʻlov hisobingizga bogʻlanadi, shuning uchun avval kiring. Pul administrator tasdiqlaguncha yechilmaydi.')}
              </p>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={handleEnroll}
                disabled={busy}
                className="btn-primary btn-k mt-5 w-full rounded-xl py-3 text-sm font-semibold text-white disabled:opacity-60"
              >
                {busy ? t('Tekshirilmoqda...') : course.isFree ? t('Kursga yozilish') : t('Sotib olish')}
              </button>
              {!user && (
                <p className="mt-3 text-xs leading-relaxed text-keleshek-muted">
                  {t('Yozuv saqlanishi uchun')}{' '}
                  <Link to={ROUTES.auth} className="font-semibold text-keleshek-purple-dark hover:underline">
                    {t('tizimga kiring')}
                  </Link>
                  {t('.')}
                </p>
              )}
            </>
          )}

          <button
            type="button"
            onClick={() => void toggleSave(course.id)}
            className="btn-k mt-3 w-full rounded-xl border border-keleshek-border py-2.5 text-sm font-semibold text-keleshek-ink hover:bg-keleshek-purple-glow"
          >
            {savedIds.includes(course.id) ? t('Saqlanganlardan olib tashlash') : t('Keyinroq ko‘rish uchun saqlash')}
          </button>

          {notice && (
            <p className="mt-4 flex items-start gap-2 rounded-2xl bg-amber-50 p-3 text-xs leading-relaxed text-amber-800">
              <ShieldAlert size={14} className="mt-0.5 shrink-0" />
              {notice}
            </p>
          )}
          {!enrolled && stats.previews > 0 && (
            <p className="mt-4 text-xs leading-relaxed text-keleshek-muted">
              {t("{count} ta dars ochiq — yozilmasdan ham ko'rish mumkin.", { count: stats.previews })}
            </p>
          )}
        </div>
      </div>

      {activeLesson && (
        <div ref={playerRef} className="mx-auto w-full max-w-3xl">
          <h2 className="mb-3 font-display text-lg font-bold text-keleshek-ink">{t('Tanlangan dars')}</h2>
          <LessonPlayer
            lesson={activeLesson}
            onClose={() => setActiveLesson(null)}
            completed={doneSet.has(activeLesson.id)}
            onToggle={() => void toggleLesson(course.id, activeLesson.id)}
            onMarkDone={() => {
              if (!doneSet.has(activeLesson.id)) void toggleLesson(course.id, activeLesson.id);
            }}
            onProgress={seconds => void watchLesson(course.id, activeLesson.id, seconds)}
            onRefresh={() => {
              void hydrate(true);
              reloadLocks();
            }}
          />
        </div>
      )}

      <div className="clay clay-flat rounded-4xl bg-white p-6">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-display text-lg font-bold text-keleshek-ink">{t('Kurs dasturi')}</h2>
          <button
            type="button"
            onClick={() => setOpen(v => !v)}
            className="inline-flex items-center gap-1 text-sm font-medium text-keleshek-purple-dark hover:underline"
          >
            {open ? t('Barchasini yopish') : t('Barchasini ochish')}
            {open ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
          </button>
        </div>

        {stats.modules === 0 ? (
          <p className="mt-5 rounded-3xl bg-keleshek-surface p-5 text-sm text-keleshek-muted">
            {t('Bu kursda hali modul va darslar yo‘q.')}
          </p>
        ) : (
          <div className="mt-5 space-y-3">
            {course.modules.map((module, mi) => (
              <div key={module.id} className="overflow-hidden rounded-3xl border border-keleshek-border">
                <div className="flex items-center gap-4 bg-keleshek-surface px-4 py-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-keleshek-purple-glow text-xs font-bold text-keleshek-purple-dark">
                    {mi + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-keleshek-ink">{t(module.title)}</p>
                    {module.description && <p className="truncate text-xs text-keleshek-muted">{t(module.description)}</p>}
                  </div>
                  <span className="text-xs text-keleshek-muted">
                    {module.lessons.length === 0 && !seesAllLessons
                      ? t('darslar yashirin')
                      : t(seesAllLessons ? '{count} dars' : '{count} ochiq dars', { count: module.lessons.length })}
                  </span>
                </div>
                {open && (
                  <ul className="divide-y divide-keleshek-border">
                    {module.lessons.length === 0 && (
                      <li className="px-4 py-3 text-xs text-keleshek-muted">
                        {seesAllLessons
                          ? t('Modulda darslar yo‘q.')
                          : pendingPayment
                            ? t('Yozuv yaratildi — darslar to‘lov tasdiqlanmaguncha ko‘rinmaydi.')
                            : t('Bu modulning darslari kursga yozilgunicha ko‘rinmaydi — yozilsangiz ro‘yxat to‘ladi.')}
                      </li>
                    )}
                    {module.lessons.map(lesson => {
                      const viewable = canView(lesson);
                      const done = doneSet.has(lesson.id);
                      const lock = locks.get(lesson.id);
                      return (
                        <li key={lesson.id} className="flex items-center gap-3 px-4 py-3">
                          <button
                            type="button"
                            disabled={!viewable}
                            onClick={() => setActiveLesson(activeLesson?.id === lesson.id ? null : lesson)}
                            className={cn(
                              'flex min-w-0 flex-1 items-center gap-3 text-left',
                              viewable ? 'cursor-pointer' : 'cursor-not-allowed opacity-50',
                            )}
                          >
                            <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-xl',
                              done ? 'bg-emerald-100 text-emerald-700' : lock ? 'bg-amber-100 text-amber-700' : 'bg-keleshek-surface text-keleshek-purple-dark')}>
                              {done ? <CheckCircle2 size={15} /> : viewable && !lock ? <Play size={14} /> : <Lock size={14} />}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className={cn('block truncate text-sm font-medium', done ? 'text-keleshek-muted line-through' : 'text-keleshek-ink')}>
                                {t(lesson.title)}
                              </span>
                              <span className="block text-xs text-keleshek-muted">
                                {lesson.contentType === 'video' ? t('video') : lesson.contentType === 'text' ? t('matn') : lesson.contentType === 'quiz' ? t('test') : t('topshiriq')}
                                {lesson.durationSec > 0 && <> · {t('{count} daqiqa', { count: Math.round(lesson.durationSec / 60) })}</>}
                                {lesson.isPreview && <> · {t('ochiq dars')}</>}
                              </span>
                              {lock && (
                                <span className="block text-xs font-medium text-amber-700">
                                  {lock.prevTitle
                                    ? t('Avval “{prev}” darsini oxirigacha ko‘ring', { prev: t(lock.prevTitle) })
                                    : t('Avval oldingi darsni oxirigacha ko‘ring')}
                                </span>
                              )}
                            </span>
                          </button>
                          {lock && lock.prevId && (
                            <button
                              type="button"
                              onClick={() => openPrevLesson(lock.prevId!)}
                              className="shrink-0 rounded-lg border border-amber-300 px-2.5 py-1 text-xs font-semibold text-amber-800 hover:bg-amber-50"
                            >
                              {t('Oching')}
                            </button>
                          )}
                          {!lock && lesson.isPreview && !viewable && <Unlock size={14} className="text-emerald-600" />}
                          {viewable && enrolled && !lock && (
                            <button
                              type="button"
                              onClick={() => void toggleLesson(course.id, lesson.id)}
                              className="rounded-lg border border-keleshek-border px-2.5 py-1 text-xs font-semibold text-keleshek-muted hover:bg-keleshek-surface"
                            >
                              {done ? t('Bekor') : t('Bajarildi')}
                            </button>
                          )}
                          {!viewable && <span className="text-xs text-keleshek-muted">{t('yozilish kerak')}</span>}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="rounded-4xl border border-keleshek-border bg-white p-5 text-sm text-keleshek-muted">
        {t('Bajarilgan darslar {clause}.', {
          clause: enrolled
            ? (progress === 100 ? t('kursni tugatganingizni ko‘rsatadi') : t('kursning {percent}% qismi', { percent: progress }))
            : t('hisoblanishi uchun kursga yoziling'),
        })}
        {' '}
        <Link to={ROUTES.myLearning} className="font-semibold text-keleshek-purple-dark hover:underline">
          {t('Mening kurslarim')}
        </Link>
      </div>
    </div>
  );
}
