/**
 * O'qituvchi paneli — kurs, modul va darslarni boshqarish.
 *
 * Backend sozlangan bo'lsa kurslar `courses / course_modules / lessons`
 * jadvallariga yoziladi; sozlanmagan bo'lsa kurslar shu brauzerda
 * (`keleshek:teacher-courses:v1`) saqlanadi va har joyda «lokal» deb
 * belgilanadi. O'quvchilar va daromad yozuvlari faqat ma'lumot bazasida —
 * ulanmagan holatda 0 emas, «maʼlumot yo‘q» deb ko'rsatiladi.
 */
import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence, MotionConfig } from 'framer-motion';
import {
  ArrowLeft,
  Award,
  BadgeCheck,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CircleDollarSign,
  Clock,
  Copy,
  Eye,
  Film,
  GraduationCap,
  Layers,
  LayoutGrid,
  ListChecks,
  MessageSquareText,
  PenLine,
  Plus,
  Rocket,
  ShieldAlert,
  Sparkles,
  Trash2,
  TrendingUp,
  Upload,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { ROUTES } from '../config/routes';
import { uploadLessonVideo, VideoUploadError, type VideoUploadProgress } from '../lib/videoUpload';
import { userKey } from '../lib/userStorage';
import { formatDate, formatMoney, formatNumber } from '../i18n/format';
import { useT } from '../i18n/hooks';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { COURSE_CATEGORIES, type CourseFilters } from '../lib/courseCatalog';
import { useTeacherCourses, type CourseStatus, type DraftLesson, type LessonVideoSource, type LessonContentType, type TeacherCourse } from '../stores/teacherCourseStore';
import { useAuthStore } from '../stores/authStore';
import { EmptyState, LoadingState } from '../components/shared/StateViews';
import FeedbackPanel from '../components/FeedbackPanel';
import TeacherProfilePanel from '../components/TeacherProfilePanel';
import LessonCheckpoints from '../components/teacher/LessonCheckpoints';
import TeacherGuidePanel from '../components/teacher/TeacherGuidePanel';
import { cn } from '../lib/utils';

type Tab = 'dashboard' | 'yoriqnoma' | 'courses' | 'students' | 'earnings' | 'profil' | 'fikr';

const TABS: { key: Tab; label: string; icon: typeof LayoutGrid }[] = [
  { key: 'dashboard', label: 'Umumiy', icon: LayoutGrid },
  { key: 'yoriqnoma', label: 'Yo‘riqnoma', icon: GraduationCap },
  { key: 'courses', label: 'Kurslar', icon: BookOpen },
  { key: 'students', label: "O'quvchilar", icon: Users },
  { key: 'earnings', label: 'Daromad', icon: Wallet },
  { key: 'profil', label: 'Kasbiy profil', icon: BadgeCheck },
  { key: 'fikr', label: 'Fikr va tavsiyalar', icon: MessageSquareText },
];

/* Bitta joydan boshqariladigan forma uslublari — maydonlar turmarche
   xilma-xil bo'lib qolmasligi uchun. */
const FIELD_CLS =
  'mt-1.5 w-full rounded-2xl border border-keleshek-border bg-keleshek-surface px-4 py-3 text-sm text-keleshek-ink outline-none transition-colors placeholder:text-keleshek-muted/80 focus:border-keleshek-purple focus:bg-white focus:ring-4 focus:ring-keleshek-purple/12';
const FIELD_LABEL_CLS = 'text-[12.5px] font-bold uppercase tracking-[0.08em] text-keleshek-muted';
/* Qator ichidagi kichik maydonlar (`mt` va `w-full` yo'q): narx, to'lov
   summasi va modul sarlavhasi shu turdagi. */
const FIELD_CLS_INLINE =
  'rounded-2xl border border-keleshek-border bg-keleshek-surface px-3 py-2 text-sm text-keleshek-ink outline-none transition-colors placeholder:text-keleshek-muted/80 focus:border-keleshek-purple focus:bg-white focus:ring-4 focus:ring-keleshek-purple/12';
const FIELD_CLS_ROW = cn(FIELD_CLS_INLINE, 'flex-1 px-4 py-2.5');

/** Kategoriya bo'yicha yumshoq rang — kurs kartasining qopqoq chizig'i. */
const CATEGORY_TONE: Record<string, string> = {
  'Dasturlash': 'bg-violet-500',
  'Matematika': 'bg-sky-500',
  'Til': 'bg-emerald-500',
  'Tabiiy fanlar': 'bg-lime-600',
  'Ijodkorlik': 'bg-fuchsia-500',
  'Tayyorgarlik': 'bg-amber-500',
};
const DEFAULT_TONE = 'bg-keleshek-purple-dark';

/**
 * `teacher_payouts.status` uchun holat belgisi. Faqat jadvalda yozilgan
 * holatlar chiziladi — «pending» pul oʻtkazildi degani emas, shuning uchun
 * u sariq (navbatda), yashil emas.
 */
const PAYOUT_TONE: Record<string, string> = {
  pending: 'bg-amber-50 text-amber-800 ring-amber-200',
  paid: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  completed: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  rejected: 'bg-red-50 text-red-700 ring-red-200',
  failed: 'bg-red-50 text-red-700 ring-red-200',
};
const PAYOUT_DOT: Record<string, string> = {
  pending: 'bg-amber-500',
  paid: 'bg-emerald-500',
  completed: 'bg-emerald-500',
  rejected: 'bg-red-500',
  failed: 'bg-red-500',
};

/**
 * Status matni bazadagi xom qiymat (`pending`) emas — interfeysda
 * foydalanuvchi tilida ko'rsatiladi. Kalit `t()` ichida, shuning uchun har bir
 * qiymat uchta katalogda ham bo'lishi shart (`npm run i18n:audit`).
 */
const PAYOUT_LABEL: Record<string, string> = {
  pending: 'kutilmoqda',
  paid: 'to‘langan',
  completed: 'yakunlangan',
  rejected: 'rad etilgan',
  failed: 'xato',
};

/** Yangi ustozga yo'riqnomani bir marta eslatib turadi — yashirilsa qaytmaydi. */
const GUIDE_SEEN_KEY = 'keleshek:teacher-guide-seen:v1';

function guideAlreadySeen(): boolean {
  try {
    return localStorage.getItem(userKey(GUIDE_SEEN_KEY)) === '1';
  } catch {
    /* localStorage o'chirib qo'yilgan brauzerda eslatmani umuman ko'rsatmaymiz. */
    return true;
  }
}

const CONTENT_TYPES: { value: LessonContentType; label: string }[] = [  { value: 'video', label: 'Video dars' },
  { value: 'text', label: 'Matn dars' },
  { value: 'quiz', label: 'Test' },
  { value: 'assignment', label: 'Topshiriq' },
];

const STATUS_LABEL: Record<CourseStatus, string> = {
  draft: 'qoralama',
  published: 'eʼlon qilingan',
  archived: 'arxivlangan',
};

/**
 * Kurs kartasidagi holat yozuvi. Eʼlon qilingan kurs moderatsiyadan oʻtmagan
 * boʻlsa katalogda koʻrinmaydi (`courses_select_public` — 20261210220000),
 * shuning uchun «eʼlon qilingan» degan yozuvning oʻzining oʻzi adaldan
 * chiqaradi: navbatda yoki rad etilgan ochiq aytiladi.
 */
function courseBadge(course: TeacherCourse): { label: string; tone: string } {
  if (course.status !== 'published') {
    return {
      label: STATUS_LABEL[course.status],
      tone:
        course.status === 'draft' ? 'bg-amber-100 text-amber-700' : 'bg-keleshek-surface text-keleshek-muted',
    };
  }
  if (course.synced && course.moderation === 'rejected') {
    return { label: 'rad etilgan', tone: 'bg-red-100 text-red-700' };
  }
  if (course.synced && course.moderation !== 'approved') {
    return { label: 'moderatsiya navbatida', tone: 'bg-violet-100 text-violet-700' };
  }
  return { label: 'eʼlon qilingan', tone: 'bg-emerald-100 text-emerald-700' };
}

function draftStats(course: TeacherCourse) {
  const lessons = course.modules.reduce((sum, m) => sum + m.lessons.length, 0);
  const minutes = Math.round(course.modules.reduce((s, m) => s + m.lessons.reduce((x, l) => x + l.durationSec, 0), 0) / 60);
  return { modules: course.modules.length, lessons, minutes };
}

interface ServerEnrollment {
  course_id: string;
  created_at: string;
  progress: number | null;
  payment_status: string;
  amount_paid: number | null;
}

interface PayoutRow {
  id: string;
  amount: number;
  status: string;
  created_at: string;
  payment_method: string | null;
}

export default function TeacherDashboard() {
  const t = useT();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const tabFromUrl = (searchParams.get('tab') as Tab) || 'dashboard';
  const [activeTab, setActiveTab] = useState<Tab>(tabFromUrl);

  const user = useAuthStore(s => s.user);
  const profile = useAuthStore(s => s.profile);
  const courses = useTeacherCourses(s => s.courses);
  const hydrated = useTeacherCourses(s => s.hydrated);
  const notice = useTeacherCourses(s => s.notice);
  const hydrate = useTeacherCourses(s => s.hydrate);
  const createCourse = useTeacherCourses(s => s.createCourse);
  const updateCourse = useTeacherCourses(s => s.updateCourse);
  const removeCourse = useTeacherCourses(s => s.removeCourse);
  const addModule = useTeacherCourses(s => s.addModule);
  const removeModule = useTeacherCourses(s => s.removeModule);
  const addLesson = useTeacherCourses(s => s.addLesson);
  const removeLesson = useTeacherCourses(s => s.removeLesson);
  const publish = useTeacherCourses(s => s.publish);
  const dismissNotice = useTeacherCourses(s => s.dismissNotice);

  const [enrollments, setEnrollments] = useState<ServerEnrollment[] | null>(null);
  const [payouts, setPayouts] = useState<PayoutRow[] | null>(null);
  const [managingId, setManagingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  /* «Nusxa olindi» belgisi o'z vaqtida o'chadi; yangi nusxa bosilsa taymer
     qaytadan yuritiladi (eski taymer yangisini ertasiga o'chirmaydi). */
  useEffect(() => {
    if (!copiedId) return;
    const timer = setTimeout(() => setCopiedId(null), 2000);
    return () => clearTimeout(timer);
  }, [copiedId]);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [sort, setSort] = useState<CourseFilters['sort']>('newest');
  const [guideIntro, setGuideIntro] = useState(false);

  /* Eslatma bir marta ko'rsatiladi: hisob almashganda qayta ochiladi,
     yashirilganda esa shu hisob uchun o'chib qoladi. */
  useEffect(() => {
    if (hydrated) setGuideIntro(!guideAlreadySeen());
  }, [hydrated]);

  const dismissGuideIntro = () => {
    setGuideIntro(false);
    try {
      localStorage.setItem(userKey(GUIDE_SEEN_KEY), '1');
    } catch {
      /* saqlab bo'lmasa — keyingi kirishda eslatma yana chiqadi */
    }
  };

  useEffect(() => setActiveTab(tabFromUrl), [tabFromUrl]);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (!hydrated || !user || !isSupabaseConfigured) return;
    let alive = true;
    void (async () => {
      const ids = courses.map(c => c.id);
      if (ids.length === 0) {
        if (alive) {
          setEnrollments([]);
          setPayouts([]);
        }
        return;
      }
      const enr = await supabase
        .from('course_enrollments')
        .select('course_id, created_at, progress, payment_status, amount_paid')
        .in('course_id', ids)
        .order('created_at', { ascending: false })
        .limit(500);
      if (alive && !enr.error) setEnrollments((enr.data as ServerEnrollment[]) ?? []);

      const pay = await supabase
        .from('teacher_payouts')
        .select('id, amount, status, created_at, payment_method')
        .eq('teacher_id', user.id)
        .order('created_at', { ascending: false })
        .limit(100);
      if (alive && !pay.error) setPayouts((pay.data as PayoutRow[]) ?? []);
    })();
    return () => {
      alive = false;
    };
  }, [hydrated, user, courses]);

  const sorted = useMemo(() => {
    const list = [...courses];
    if (sort === 'rating') return list;
    if (sort === 'lessons') return list.sort((a, b) => draftStats(b).lessons - draftStats(a).lessons);
    return list.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  }, [courses, sort]);

  const totals = useMemo(() => {
    const lessons = courses.reduce((sum, c) => sum + c.modules.reduce((s, m) => s + m.lessons.length, 0), 0);
    return {
      courses: courses.length,
      published: courses.filter(c => c.status === 'published').length,
      lessons,
      students: enrollments ? enrollments.length : null,
      revenue: enrollments
        ? enrollments.reduce((sum, e) => sum + Number(e.amount_paid ?? 0), 0)
        : null,
    };
  }, [courses, enrollments]);

  const managing = useMemo(() => courses.find(c => c.id === managingId) ?? null, [courses, managingId]);

  const firstDraft = useMemo(
    () => courses.find(c => c.status === 'draft') ?? null,
    [courses]
  );

  /* Yozuvlar sahifasi uchun xulosa — hammasi `course_enrollments` qatorlaridan
     sanaladi, hech qanday summa yoki foiz qo'lda qo'yilmaydi. */
  const studentStats = useMemo(() => {
    const rows = enrollments ?? [];
    return {
      total: rows.length,
      active: rows.filter(e => e.progress !== null && Number(e.progress) > 0).length,
      done: rows.filter(e => e.progress !== null && Number(e.progress) >= 100).length,
      paid: rows.filter(e => e.payment_status === 'completed').length,
    };
  }, [enrollments]);

  const payoutStats = useMemo(() => {
    const rows = payouts ?? [];
    const sum = (pred: (p: PayoutRow) => boolean) =>
      rows.filter(pred).reduce((s, p) => s + Number(p.amount), 0);
    return {
      count: rows.length,
      pending: rows.filter(p => p.status === 'pending').length,
      pendingAmount: sum(p => p.status === 'pending'),
      paidAmount: sum(p => p.status === 'paid' || p.status === 'completed'),
    };
  }, [payouts]);

  const goTab = (next: Tab) => {
    setActiveTab(next);
    setManagingId(null);
    navigate(`${ROUTES.teacherDashboard}?tab=${next}`, { replace: true });
  };

  const goNewCourse = () => {
    setActiveTab('courses');
    setManagingId('__new__');
    navigate(`${ROUTES.teacherDashboard}?tab=courses`, { replace: true });
  };

  const goFirstDraft = () => {
    if (!firstDraft) return;
    setActiveTab('courses');
    setManagingId(firstDraft.id);
    navigate(`${ROUTES.teacherDashboard}?tab=courses`, { replace: true });
  };

  /* Nazorat bandlari — faqat mavjud kurs ma'lumotidan yuritiladi.
     Kurs bo'lmasa bandlar bajarilmagan deb qoladi (soxta «100%» yo'q). */
  const ready: { label: string; hint: string; done: boolean; goto?: () => void }[] = [
    {
      label: 'Birinchi kurs yaratildi',
      hint: "Kurs bo‘lmasa o‘quvchi ko‘radigan hech narsa yo‘q.",
      done: courses.length > 0,
      goto: goNewCourse,
    },
    {
      label: 'Dastur to‘liq',
      hint: 'Har kursda kamida bitta modul va bitta dars bo‘lishi kerak.',
      done: courses.length > 0 && courses.every(c => draftStats(c).modules > 0 && draftStats(c).lessons > 0),
      goto: goFirstDraft,
    },
    {
      label: 'Tavsif yozilgan',
      hint: "O‘quvchi kurs sahifasida avval tavsifni o‘qiydi — bo‘sh qoldirmang.",
      done: courses.length > 0 && courses.every(c => c.description.trim().length > 0),
      goto: goFirstDraft,
    },
    {
      label: 'Narx yoki bepullik belgilangan',
      hint: "Pullik kurs uchun to‘lov vaqtincha mavjud emas.",
      done: courses.length > 0 && courses.every(c => c.isFree || c.price > 0),
      goto: goFirstDraft,
    },
    {
      label: 'Katalogda ochiq kurs bor',
      hint: "Eʼlon qilingan kurs admin tasdig‘idan o‘tmasa katalogda ko‘rinmaydi.",
      done: courses.some(c => c.status === 'published' && (!c.synced || c.moderation === 'approved')),
      goto: () => goTab('courses'),
    },
  ];

  const copyLink = (id: string) => {
    void navigator.clipboard.writeText(`${window.location.origin}${ROUTES.courses}/${id}`);
    setCopiedId(id);
  };

  if (!hydrated) return <LoadingState label={t('Kurslaringiz yuklanmoqda...')} />;

  const teacherName = profile?.full_name?.trim() || t('Muallif');
  const initials = teacherName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(w => w[0]?.toUpperCase() ?? '')
    .join('');
  const totalMinutes = Math.round(
    courses.reduce((s, c) => s + draftStats(c).minutes, 0)
  );
  const publishedShare = totals.courses ? Math.round((totals.published / totals.courses) * 100) : 0;

  /* Tab yonidagi sonlar faqat haqiqiy yozuvdan: bazadan o'qilmagan son
     ko'rsatkich umuman chizilmaydi (0 aldamchi ko'rinadi). */
  const tabCount: Partial<Record<Tab, number>> = {
    courses: courses.length || undefined,
    students: enrollments && enrollments.length ? enrollments.length : undefined,
    earnings: payouts && payouts.length ? payouts.length : undefined,
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        {/* -------------------------------------------------------- header */}
        <motion.header
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.2, 0.8, 0.25, 1] }}
          className="relative overflow-hidden rounded-5xl bg-keleshek-purple-dark px-5 py-6 text-white sm:px-8 sm:py-7"
        >
          <div className="relative flex flex-wrap items-start justify-between gap-x-6 gap-y-5">
            <div className="min-w-0">
              <p className="flex items-center gap-2 text-[12.5px] font-bold uppercase tracking-[0.16em] text-white">
                <Sparkles size={13} /> {t("O'qituvchi paneli")}
              </p>
              <div className="mt-3.5 flex items-center gap-3.5">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center bg-white rounded-3xl font-display text-[17px] font-extrabold text-keleshek-purple-dark sm:h-14 sm:w-14 sm:text-lg">
                  {initials || <GraduationCap size={20} />}
                </span>
                <div className="min-w-0">
                  <h1 className="truncate font-display text-[22px] font-extrabold leading-tight tracking-tight sm:text-[30px]">
                    {teacherName}
                  </h1>
                  <p className="mt-1 text-[13px] leading-snug text-white">
                    {t('{count} kurs', { count: totals.courses })} ·{' '}
                    {t('{count} dars', { count: totals.lessons })} · {totalMinutes}{' '}
                    {t("daqiqa material")}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Link
                to={ROUTES.courses}
                className="btn-k inline-flex items-center gap-1.5 border border-keleshek-purple-light px-4 py-2 text-[13px] font-semibold text-white hover:bg-keleshek-purple-deep"
              >
                <Eye size={14} /> {t("Kurslarimni ko'rish")}
              </Link>
              <button
                type="button"
                onClick={goNewCourse}
                className="btn-k inline-flex items-center gap-1.5 bg-white px-4 py-2 text-[13px] font-bold text-keleshek-purple-deep hover:bg-keleshek-purple-glow"
              >
                <Plus size={15} /> {t('Yangi kurs')}
              </button>
            </div>
          </div>

          {/* Tayyorlik chizig'i — qancha kurs o'quvchiga ochiq, qanchasi
              hali qoralama. Faqat `courses` holatlaridan hisoblanadi. */}
          <div className="relative mt-6">
            <div className="flex items-center justify-between text-[12.5px] font-semibold text-white">
              <span>
                {t('{count} tasi eʼlon qilingan', { count: totals.published })}
                {totals.courses > totals.published &&
                  ` · ${t('{count} qoralama', { count: totals.courses - totals.published })}`}
              </span>
              <span className="tabular-nums">{publishedShare}%</span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-keleshek-purple-deep">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${publishedShare}%` }}
                transition={{ duration: 0.7, ease: [0.2, 0.8, 0.25, 1] }}
                className="h-full rounded-full bg-emerald-300"
              />
            </div>
          </div>
        </motion.header>

        {/* --------------------------------------------------------- tabs */}
        <nav className="sticky top-[65px] z-20 -mx-4 px-4 sm:mx-0 sm:px-0">
          <div className="clay scrollbar-hide flex gap-1 overflow-x-auto rounded-full p-1.5">
            {TABS.map(tab => {
              const active = activeTab === tab.key;
              const count = tabCount[tab.key];
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => goTab(tab.key)}
                  aria-current={active ? 'true' : undefined}
                  className={cn(
                    'relative inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2.5 text-[13.5px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-keleshek-purple focus-visible:ring-offset-2',
                    active ? 'text-white' : 'text-keleshek-muted hover:text-keleshek-ink'
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="teacher-tab"
                      /* Pill `overflow-x-auto` ichida: `layoutScroll` aytmasa
                         lenta siljigan payt o'lchov noto'g'ri bo'ladi. */
                      layoutScroll
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-full bg-keleshek-purple-dark"
                    />
                  )}
                  <tab.icon size={15} className="relative" />
                  <span className="relative">{t(tab.label)}</span>
                  {count !== undefined && (
                    <span
                      className={cn(
                        'relative rounded-full px-1.5 py-0.5 text-[12.5px] font-bold tabular-nums',
                        active ? 'bg-keleshek-purple-deep text-white' : 'bg-keleshek-surface text-keleshek-muted'
                      )}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </nav>

      {notice && (
        <div className="clay clay-flat flex items-start gap-3 rounded-3xl bg-amber-50 p-4 text-sm leading-relaxed text-amber-800">
          <ShieldAlert size={16} className="mt-0.5 shrink-0" />
          <p className="flex-1">{notice}</p>
          <button type="button" onClick={dismissNotice} className="text-xs font-semibold underline">
            {t('Yashirish')}
          </button>
        </div>
      )}

      {activeTab === 'dashboard' && (
        <div className="space-y-5">
          {guideIntro && (
            <div className="clay clay-flat rounded-4xl bg-white p-5 sm:p-6">
              <div className="flex items-start gap-3">
                <span className="clay-icon mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl">
                  <GraduationCap size={17} className="text-keleshek-purple-dark" />
                </span>
                <div className="flex-1">
                  <h3 className="font-display text-base font-bold tracking-tight text-keleshek-ink">
                    {t('Kurs yozishni neredan boshlashni bilib oling')}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-keleshek-muted">
                    {t('Yo‘riqnoma uch narsani ko‘rsatadi: kompyuter yoki telefon uchun bepul dasturlar, yozish qoidalari va kursni bosqichma-bosqich ochish tartibi.')}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        dismissGuideIntro();
                        goTab('yoriqnoma');
                      }}
                      className="btn-k btn-primary inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-[13.5px] font-bold"
                    >
                      <BookOpen size={14} />
                      {t('Yo‘riqnomani ochish')}
                    </button>
                    <button
                      type="button"
                      onClick={dismissGuideIntro}
                      className="btn-k btn-ghost rounded-full px-4 py-2.5 text-[13.5px] font-bold"
                    >
                      {t('Keyinroq')}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              {
                value: String(totals.courses),
                label: t('Kurslarim'),
                unit: t('{count} tasi eʼlon qilingan', { count: totals.published }),
                icon: BookOpen,
                tone: 'bg-keleshek-purple',
                chip: 'bg-violet-50 text-violet-600',
              },
              {
                value: String(totals.lessons),
                label: t('Darslar'),
                unit: t('{count} modul', { count: courses.reduce((s, c) => s + c.modules.length, 0) }),
                icon: Layers,
                tone: 'bg-sky-500',
                chip: 'bg-sky-50 text-sky-600',
              },
              {
                value: totals.students === null ? '—' : String(totals.students),
                label: t("O'quvchilar"),
                unit: totals.students === null ? t('hozircha maʼlumot yoʻq') : t('yozilgan oʻquvchilar'),
                icon: Users,
                tone: 'bg-emerald-500',
                chip: 'bg-emerald-50 text-emerald-600',
                missing: totals.students === null,
              },
              {
                // Valyuta so'zi `unit` ichida — soni alohida formatlaymiz,
                // aks holda «0 so'mso'm» chiqadi.
                value: totals.revenue === null ? '—' : formatNumber(totals.revenue),
                label: t('Daromad'),
                unit: totals.revenue === null ? t('hozircha maʼlumot yoʻq') : t("so'm"),
                icon: CircleDollarSign,
                tone: 'bg-amber-500',
                chip: 'bg-amber-50 text-amber-600',
                missing: totals.revenue === null,
              },
            ].map((card, i) => (
              <motion.div
                key={card.label}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: i * 0.06, ease: [0.2, 0.8, 0.25, 1] }}
                className="clay clay-flat relative overflow-hidden rounded-4xl bg-white p-5"
              >
                <span
                  aria-hidden="true"
                  className={cn('absolute inset-x-0 top-0 h-1', card.tone)}
                />
                <span className={cn('clay-icon flex h-11 w-11 items-center justify-center rounded-2xl', card.chip)}>
                  <card.icon size={19} />
                </span>
                <p
                  className={cn(
                    'mt-4 font-display text-[34px] font-extrabold leading-none tabular-nums tracking-tight',
                    card.missing ? 'text-keleshek-muted' : 'text-keleshek-ink'
                  )}
                >
                  {card.value}
                </p>
                <p className="mt-2 text-[13.5px] font-bold text-keleshek-ink">{card.label}</p>
                <p className="mt-0.5 text-xs leading-snug text-keleshek-muted">{card.unit}</p>
              </motion.div>
            ))}
          </div>

          <div className="grid gap-4 lg:grid-cols-5">
            {/* Tayyorlik nazorati — bandlar foydalanuvchining o'z kurslari
                holatidan hisoblanadi; bajarılmagan band tegishli bo'limga
                olib kiradi (bezak tugma yo'q). */}
            <div className="clay clay-flat rounded-4xl bg-white p-5 sm:p-6 lg:col-span-3">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="k-eyebrow flex items-center gap-1.5">
                    <ListChecks size={14} /> {t('Tayyorlik nazorati')}
                  </p>
                  <h2 className="mt-1.5 font-display text-lg font-extrabold text-keleshek-ink">
                    {t('Kursni o‘quvchiga ochish uchun')}
                  </h2>
                </div>
                <span className="shrink-0 rounded-2xl bg-keleshek-purple-glow px-3 py-1.5 font-display text-sm font-extrabold tabular-nums text-keleshek-purple-dark">
                  {ready.filter(r => r.done).length}/{ready.length}
                </span>
              </div>

              <ul className="mt-4 space-y-2.5">
                {ready.map(item => (
                  <li key={item.label} className="flex items-start gap-3">
                    <span
                      className={cn(
                        'mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full',
                        item.done ? 'bg-emerald-50 text-emerald-600' : 'bg-keleshek-surface text-keleshek-muted'
                      )}
                    >
                      {item.done ? <CheckCircle2 size={14} /> : <Clock size={13} />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-keleshek-ink">{t(item.label)}</span>
                      <span className="mt-0.5 block text-xs leading-snug text-keleshek-muted">{t(item.hint)}</span>
                    </span>
                    {!item.done && item.goto && (
                      <button
                        type="button"
                        onClick={item.goto}
                        className="inline-flex shrink-0 items-center gap-1 rounded-full border border-keleshek-border bg-white px-3 py-1.5 text-xs font-bold text-keleshek-purple-dark hover:bg-keleshek-purple-glow"
                      >
                        {t('O‘tish')} <ChevronRight size={12} />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </div>

            <div className="clay clay-flat clay-tint rounded-4xl p-5 sm:p-6 lg:col-span-2">
              <p className="k-eyebrow flex items-center gap-1.5">
                <Rocket size={14} /> {t('Tez amallar')}
              </p>
              <div className="mt-4 space-y-2.5">
                {[
                  { icon: Plus, label: t('Yangi kurs'), onClick: goNewCourse, disabled: false },
                  { icon: PenLine, label: t('Birinchi qoralamani tahrirlash'), onClick: goFirstDraft, disabled: !firstDraft },
                  { icon: Wallet, label: t("To'lov so'rovi yuborish"), onClick: () => goTab('earnings'), disabled: false },
                  { icon: BadgeCheck, label: t('Kasbiy profilni to‘ldirish'), onClick: () => goTab('profil'), disabled: false },
                ].map(action => (
                  <button
                    key={action.label}
                    type="button"
                    onClick={action.onClick}
                    disabled={action.disabled}
                    className="flex w-full items-center gap-3 rounded-3xl border border-keleshek-border bg-white px-4 py-3 text-left text-sm font-semibold text-keleshek-ink transition-all hover:-translate-y-0.5 hover:border-keleshek-purple disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0"
                  >
                    <action.icon size={16} className="shrink-0 text-keleshek-purple-dark" />
                    <span className="min-w-0 flex-1">{action.label}</span>
                    <ChevronRight size={15} className="shrink-0 text-keleshek-muted" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'yoriqnoma' && <TeacherGuidePanel onCreateCourse={goNewCourse} />}

      {activeTab === 'courses' && !managing && (
        <CoursesTab
          courses={sorted}
          sort={sort}
          onSort={setSort}
          onCreate={() => setManagingId('__new__')}
          onManage={id => setManagingId(id)}
          onPublish={id => void publish(id)}
          onCopy={copyLink}
          copiedId={copiedId}
          confirmId={confirmId}
          setConfirmId={setConfirmId}
          onRemove={id => void removeCourse(id)}
        />
      )}

      {activeTab === 'courses' && managingId === '__new__' && (
        <NewCourseForm
          onCancel={() => setManagingId(null)}
          onCreate={input => {
            const course = createCourse(input);
            setManagingId(course.id);
          }}
        />
      )}

      {activeTab === 'courses' && managing && (
        <ManageCourse
          course={managing}
          onBack={() => setManagingId(null)}
          onUpdate={patch => updateCourse(managing.id, patch)}
          onAddModule={title => addModule(managing.id, title)}
          onRemoveModule={id => removeModule(managing.id, id)}
          onAddLesson={(moduleId, lesson) => addLesson(managing.id, moduleId, lesson)}
          onRemoveLesson={id => removeLesson(managing.id, id)}
          onPublish={() => void publish(managing.id)}
        />
      )}

      {activeTab === 'students' && (
        <div className="clay clay-flat rounded-5xl bg-white p-5 sm:p-7">
          <div className="flex flex-wrap items-end gap-x-4 gap-y-2">
            <div className="mr-auto">
              <p className="k-eyebrow">{t("O'quvchilar")}</p>
              <h2 className="mt-1.5 font-display text-xl font-extrabold text-keleshek-ink sm:text-2xl">
                {t('Kursga yozilganlar')}
              </h2>
            </div>
          </div>

          {enrollments && enrollments.length > 0 && (
            <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
              {[
                { k: 'total', v: studentStats.total, l: t("Jami yozuv"), i: Users },
                {
                  k: 'active',
                  v: studentStats.active,
                  l: t('Boshlab ketgan'),
                  i: TrendingUp,
                },
                { k: 'done', v: studentStats.done, l: t('Yakunlagan'), i: BadgeCheck },
                { k: 'paid', v: studentStats.paid, l: t("To'langan"), i: CircleDollarSign },
              ].map(cell => {
                const Icon = cell.i;
                return (
                  <div
                    key={cell.k}
                    className="clay clay-flat clay-inset flex items-center gap-2.5 rounded-3xl px-3.5 py-3 sm:px-4"
                  >
                    <Icon size={15} className="shrink-0 text-keleshek-purple-dark" />
                    <div className="min-w-0">
                      <p className="font-display text-[19px] font-extrabold leading-none tabular-nums text-keleshek-ink">
                        {cell.v}
                      </p>
                      <p className="mt-1 truncate text-[12.5px] text-keleshek-muted">{cell.l}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {!enrollments || enrollments.length === 0 ? (
            <p className="mt-5 rounded-3xl bg-keleshek-surface p-5 text-sm text-keleshek-muted">
              {t("Hozircha birorta o'quvchi yozilmagan.")}
            </p>
          ) : (
            <ul className="mt-5 space-y-2.5">
              {enrollments.map((e, i) => {
                const pct = e.progress === null ? null : Math.round(Number(e.progress));
                const paid = e.payment_status === 'completed';
                return (
                  <li
                    key={`${e.course_id}-${e.created_at}-${i}`}
                    className="motion-safe:animate-rise rounded-3xl border border-keleshek-border bg-keleshek-surface p-4 transition-colors hover:border-keleshek-purple hover:bg-white"
                    style={{ animationDelay: `${Math.min(i, 8) * 45}ms` }}
                  >
                    <div className="flex flex-wrap items-start gap-x-4 gap-y-3">
                      <div className="min-w-[190px] flex-1">
                        <p className="text-[14.5px] font-bold leading-snug text-keleshek-ink">
                          {courses.find(c => c.id === e.course_id)?.title ?? t('Kurs o‘chirilgan')}
                        </p>
                        <p className="mt-1 flex items-center gap-1.5 text-xs text-keleshek-muted">
                          <Clock size={12} /> {formatDate(e.created_at)}
                        </p>
                      </div>
                      <div className="w-full min-w-[150px] sm:w-auto sm:flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-[12.5px] font-bold uppercase tracking-[0.08em] text-keleshek-muted">
                            {t('Bosqich')}
                          </span>
                          <span className="font-display text-[13px] font-extrabold tabular-nums text-keleshek-ink">
                            {pct === null ? t('hisoblanmagan') : `${pct}%`}
                          </span>
                        </div>
                        <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white ring-1 ring-inset ring-keleshek-border">
                          {pct !== null && (
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${Math.max(0, Math.min(100, pct))}%` }}
                              transition={{ duration: 0.7, ease: [0.2, 0.8, 0.25, 1] }}
                              className={`h-full rounded-full ${
                                pct >= 100
                                  ? 'bg-emerald-500'
                                  : 'bg-keleshek-purple-dark'
                              }`}
                            />
                          )}
                        </div>
                      </div>
                      <div className="ml-auto shrink-0">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ${
                            paid
                              ? 'bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-200'
                              : 'bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200'
                          }`}
                        >
                          {paid ? <Check size={12} /> : <Clock size={12} />}
                          {paid
                            ? e.amount_paid === null
                              ? t('summa kiritilmagan')
                              : formatMoney(Number(e.amount_paid))
                            : e.payment_status}
                        </span>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}

      {activeTab === 'earnings' && (
        <div className="clay clay-flat rounded-5xl bg-white p-5 sm:p-7">
          <div className="flex flex-wrap items-end gap-x-4 gap-y-2">
            <div className="mr-auto">
              <p className="k-eyebrow">{t('Daromad')}</p>
              <h2 className="mt-1.5 font-display text-xl font-extrabold text-keleshek-ink sm:text-2xl">
                {t("Daromad va to'lov so'rovlari")}
              </h2>
            </div>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            {[
              {
                k: 'earned',
                label: t('Jami daromad'),
                icon: CircleDollarSign,
                tone: 'bg-violet-50 text-violet-600',
                value: !isSupabaseConfigured || totals.revenue === null ? null : totals.revenue,
              },
              {
                k: 'pending',
                label: t("Navbatdagi so'rovlar"),
                icon: Clock,
                tone: 'bg-amber-50 text-amber-600',
                value: !isSupabaseConfigured || payouts === null ? null : payoutStats.pendingAmount,
              },
              {
                k: 'paid',
                label: t("O'tkazilgan deb belgilangan"),
                icon: BadgeCheck,
                tone: 'bg-emerald-50 text-emerald-600',
                value: !isSupabaseConfigured || payouts === null ? null : payoutStats.paidAmount,
              },
            ].map(card => {
              const Icon = card.icon;
              const missing = card.value === null;
              return (
                <div key={card.k} className="clay clay-flat rounded-4xl p-4 sm:p-5">
                  <span
                    className={`flex h-9 w-9 items-center justify-center rounded-2xl ${card.tone}`}
                    aria-hidden="true"
                  >
                    <Icon size={16} strokeWidth={2.1} />
                  </span>
                  <p
                    className={`mt-3.5 font-display text-[19px] font-extrabold leading-tight tabular-nums tracking-tight sm:text-[22px] ${
                      missing ? 'text-keleshek-muted' : 'text-keleshek-ink'
                    }`}
                  >
                    {missing ? '—' : formatMoney(card.value as number)}
                  </p>
                  <p className="mt-1 text-[12.5px] font-semibold leading-snug text-keleshek-ink">
                    {card.label}
                  </p>
                </div>
              );
            })}
          </div>

          {!isSupabaseConfigured ? (
            <p className="mt-5 rounded-3xl bg-keleshek-surface p-5 text-sm text-keleshek-muted">
              {t("To'lov vaqtincha mavjud emas.")}
            </p>
          ) : (
            <div className="mt-5 rounded-4xl border border-keleshek-border bg-keleshek-surface p-4 sm:p-5">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <h3 className="font-display text-[15px] font-extrabold text-keleshek-ink">
                  {t("To'lov so'rovlari")}
                </h3>
                {payouts !== null && (
                  <p className="text-xs text-keleshek-muted">
                    {t('{count} yozuv', { count: payoutStats.count })}
                    {payoutStats.pending > 0
                      ? ` · ${t('{count} tasdiqlanmagan', { count: payoutStats.pending })}`
                      : ''}
                  </p>
                )}
              </div>
              {!payouts || payouts.length === 0 ? (
                <p className="mt-3 rounded-3xl bg-white p-4 text-sm text-keleshek-muted">
                  {t("So'rov yozuvlari yo'q.")}
                </p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {payouts.map(p => (
                    <li
                      key={p.id}
                      className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-3xl border border-keleshek-border bg-white p-3.5 text-sm"
                    >
                      <span className="font-display font-extrabold tabular-nums text-keleshek-ink">
                        {formatMoney(p.amount)}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12.5px] font-bold ring-1 ring-inset ${PAYOUT_TONE[p.status] ?? 'bg-white text-keleshek-muted ring-keleshek-border'}`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${PAYOUT_DOT[p.status] ?? 'bg-keleshek-muted'}`}
                          aria-hidden="true"
                        />
                        {t(PAYOUT_LABEL[p.status] ?? p.status)}
                      </span>
                      <span className="text-xs text-keleshek-muted">{formatDate(p.created_at)}</span>
                      <span className="ml-auto font-mono text-[12.5px] text-keleshek-muted">
                        {p.payment_method ?? t('usul ko‘rsatilmagan')}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              <PayoutRequest
                available={totals.revenue}
                teacherId={user?.id ?? null}
                onDone={async () => {
                  const pay = await supabase
                    .from('teacher_payouts')
                    .select('id, amount, status, created_at, payment_method')
                    .eq('teacher_id', user?.id ?? '')
                    .order('created_at', { ascending: false })
                    .limit(100);
                  if (!pay.error) setPayouts((pay.data as PayoutRow[]) ?? []);
                }}
              />
            </div>
          )}
        </div>
      )}

      {activeTab === 'profil' && <TeacherProfilePanel />}

      {activeTab === 'fikr' && <FeedbackPanel />}
      </div>
    </MotionConfig>
  );
}

function CoursesTab({
  courses, sort, onSort, onCreate, onManage, onPublish, onCopy, copiedId, confirmId, setConfirmId, onRemove,
}: {
  courses: TeacherCourse[];
  sort: CourseFilters['sort'];
  onSort: (s: CourseFilters['sort']) => void;
  onCreate: () => void;
  onManage: (id: string) => void;
  onPublish: (id: string) => void;
  onCopy: (id: string) => void;
  copiedId: string | null;
  confirmId: string | null;
  setConfirmId: (id: string | null) => void;
  onRemove: (id: string) => void;
}) {
  const t = useT();
  return (
    <div className="space-y-4">
      <div className="clay clay-flat flex flex-wrap items-center gap-3 rounded-4xl bg-white p-4 sm:p-5">
        <div className="mr-auto min-w-0">
          <p className="k-eyebrow">{t('Kurslarim')}</p>
          <p className="mt-1 text-sm text-keleshek-muted">
            {t('{count} kurs', { count: courses.length })} ·{' '}
            {t('{count} tasi eʼlon qilingan', {
              count: courses.filter(c => c.status === 'published').length,
            })}
          </p>
        </div>
        <label className="flex items-center gap-2 text-xs font-semibold text-keleshek-muted">
          {t('Tartib')}
          <select
            value={sort}
            onChange={e => onSort(e.target.value as CourseFilters['sort'])}
            className="rounded-2xl border border-keleshek-border bg-keleshek-surface px-3.5 py-2 text-xs font-semibold text-keleshek-ink outline-none focus:border-keleshek-purple focus:bg-white"
          >
            <option value="newest">{t('Avval yangi')}</option>
            <option value="lessons">{t('Darslar soni')}</option>
          </select>
        </label>
        <button
          type="button"
          onClick={onCreate}
          className="btn-primary btn-k inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-white"
        >
          <Plus size={15} /> {t('Yangi kurs')}
        </button>
      </div>

      {courses.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title={t('Sizda hali kurs yo‘q')}
          description={t("Kurs yaratib, modul va darslarni qo'shing.")}
          action={{ label: t('Birinchi kursni yaratish'), onClick: onCreate }}
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {courses.map((course, i) => {
            const stats = draftStats(course);
            const badge = courseBadge(course);
            const tone = CATEGORY_TONE[course.category] ?? DEFAULT_TONE;
            return (
              <motion.article
                key={course.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: Math.min(i, 6) * 0.05, ease: [0.2, 0.8, 0.25, 1] }}
                className="clay overflow-hidden rounded-4xl bg-white"
              >
                <span aria-hidden="true" className={cn('block h-1 w-full', tone)} />
                <div className="p-5 sm:p-6">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[12.5px] font-bold uppercase tracking-[0.1em] text-keleshek-muted">
                        {course.category}
                      </p>
                      <h3 className="mt-1 font-display text-[19px] font-extrabold leading-snug text-keleshek-ink">
                        {course.title}
                      </h3>
                    </div>
                    <span
                      className={cn(
                        'inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold',
                        badge.tone
                      )}
                    >
                      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current" />
                      {t(badge.label)}
                    </span>
                  </div>

                  <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-keleshek-muted">
                    {course.description || t('Tavsif kiritilmagan.')}
                  </p>

                  <div className="mt-4 grid grid-cols-3 gap-2 rounded-3xl bg-keleshek-surface p-3">
                    {[
                      { icon: Layers, value: stats.modules, label: t('modul'), id: 'modules' },
                      { icon: BookOpen, value: stats.lessons, label: t('dars'), id: 'lessons' },
                      { icon: Clock, value: stats.minutes, label: t('daqiqa'), id: 'minutes' },
                    ].map(cell => (
                      <div key={cell.id} className="text-center">
                        <cell.icon size={14} className="mx-auto text-keleshek-purple-dark" />
                        <p className="mt-1 font-display text-[17px] font-extrabold tabular-nums leading-none text-keleshek-ink">
                          {cell.value}
                        </p>
                        <p className="mt-1 text-[12.5px] text-keleshek-muted">{cell.label}</p>
                      </div>
                    ))}
                  </div>

                  <div className="mt-3.5 flex flex-wrap items-center gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-keleshek-purple-glow px-3 py-1.5 font-semibold text-keleshek-purple-dark">
                      <CircleDollarSign size={13} />
                      {course.isFree ? t('bepul') : formatMoney(course.price)}
                    </span>
                    {course.hasCertificate && (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-keleshek-border px-3 py-1.5 font-semibold text-keleshek-muted">
                        <Award size={13} /> {t('Sertifikat beriladi')}
                      </span>
                    )}
                  </div>

                  <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-keleshek-border pt-4">
                    <button
                      type="button"
                      onClick={() => onManage(course.id)}
                      className="btn-primary btn-k inline-flex items-center gap-1.5 px-4 py-2 text-[13px] font-semibold text-white"
                    >
                      <PenLine size={14} /> {t('Dasturni tahrirlash')}
                    </button>
                    <button
                      type="button"
                      onClick={() => onPublish(course.id)}
                      disabled={course.status === 'published'}
                      className="btn-k inline-flex items-center gap-1.5 rounded-full border border-keleshek-border bg-white px-3.5 py-2 text-[13px] font-semibold text-keleshek-ink hover:bg-keleshek-purple-glow disabled:opacity-40"
                    >
                      <CheckCircle2 size={14} /> {t('Eʼlon qilish')}
                    </button>
                    <button
                      type="button"
                      onClick={() => onCopy(course.id)}
                      title={t('Kurs havolasini nusxalash')}
                      className="btn-k inline-flex items-center gap-1.5 rounded-full border border-keleshek-border bg-white px-3.5 py-2 text-[13px] font-semibold text-keleshek-ink hover:bg-keleshek-surface"
                    >
                      {copiedId === course.id ? (
                        <Check size={14} className="text-emerald-600" />
                      ) : (
                        <Copy size={14} />
                      )}
                      {copiedId === course.id ? t('Nusxalandi') : t('Havolani nusxalash')}
                    </button>
                    <AnimatePresence mode="wait" initial={false}>
                      {confirmId === course.id ? (
                        <motion.span
                          key="confirm"
                          initial={{ opacity: 0, x: 8 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: 8 }}
                          transition={{ duration: 0.18 }}
                          className="ml-auto flex items-center gap-2"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              onRemove(course.id);
                              setConfirmId(null);
                            }}
                            className="rounded-full bg-red-500 px-3.5 py-2 text-[13px] font-bold text-white hover:bg-red-600"
                          >
                            {t("Ha, o'chirish")}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmId(null)}
                            className="rounded-full border border-keleshek-border px-3.5 py-2 text-[13px] font-semibold text-keleshek-muted hover:bg-keleshek-surface"
                          >
                            {t('Bekor')}
                          </button>
                        </motion.span>
                      ) : (
                        <motion.button
                          key="delete"
                          type="button"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.18 }}
                          onClick={() => setConfirmId(course.id)}
                          className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-transparent p-2 text-keleshek-muted transition-colors hover:border-red-100 hover:bg-red-50 hover:text-red-600"
                          title={t("Kursni o'chirish")}
                          aria-label={t("Kursni o'chirish")}
                        >
                          <Trash2 size={15} />
                        </motion.button>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      )}
    </div>
  );
}

function NewCourseForm({
  onCancel,
  onCreate,
}: {
  onCancel: () => void;
  onCreate: (input: { title: string; description: string; category: string; price: number; isFree: boolean; hasCertificate: boolean }) => void;
}) {
  const t = useT();
  const [form, setForm] = useState({ title: '', description: '', category: COURSE_CATEGORIES[0], price: '0', isFree: true, hasCertificate: false });
  const invalid = form.title.trim().length < 4;

  return (
    <div className="clay clay-flat rounded-5xl bg-white p-6">
      <div className="flex items-center gap-3">
        <button type="button" onClick={onCancel} className="inline-flex items-center gap-1 text-sm font-medium text-keleshek-muted hover:text-keleshek-ink">
          <ArrowLeft size={14} /> {t('Orqaga')}
        </button>
        <h2 className="font-display text-lg font-bold text-keleshek-ink">{t('Yangi kurs')}</h2>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <label className="text-sm sm:col-span-2">
          <span className={FIELD_LABEL_CLS}>{t('Kurs nomi')}</span>
          <input
            value={form.title}
            onChange={e => setForm(p => ({ ...p, title: e.target.value }))}
            placeholder={t('Masalan: 9-sinf algebrani noldan mustahkamlash')}
            className={FIELD_CLS}
          />
        </label>
        <label className="text-sm sm:col-span-2">
          <span className={FIELD_LABEL_CLS}>{t('Tavsif')}</span>
          <textarea
            value={form.description}
            onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
            rows={3}
            placeholder={t('Kurs kimlar uchun va nima beradi')}
            className={FIELD_CLS}
          />
        </label>
        <label className="text-sm">
          <span className={FIELD_LABEL_CLS}>{t('Kategoriya')}</span>
          <select
            value={form.category}
            onChange={e => setForm(p => ({ ...p, category: e.target.value }))}
            className={cn(FIELD_CLS, "bg-white")}
          >
            {COURSE_CATEGORIES.map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          <span className={FIELD_LABEL_CLS}>{t("Narx (so'm)")}</span>
          <input
            type="number"
            min={0}
            step={1000}
            value={form.price}
            disabled={form.isFree}
            onChange={e => setForm(p => ({ ...p, price: e.target.value }))}
            className={cn(FIELD_CLS, "disabled:opacity-50")}
          />
        </label>
        <div className="flex flex-wrap gap-4 text-sm sm:col-span-2">
          <label className="inline-flex items-center gap-2">
            <input type="checkbox" checked={form.isFree} onChange={e => setForm(p => ({ ...p, isFree: e.target.checked, price: e.target.checked ? '0' : p.price }))} className="h-4 w-4 accent-keleshek-purple" />
            {t('Bepul kurs')}
          </label>
          <label className="inline-flex items-center gap-2">
            <input type="checkbox" checked={form.hasCertificate} onChange={e => setForm(p => ({ ...p, hasCertificate: e.target.checked }))} className="h-4 w-4 accent-keleshek-purple" />
            {t('Sertifikat beriladi')}
          </label>
        </div>
      </div>

      <p className="mt-4 text-xs leading-relaxed text-keleshek-muted">
        {t('Kurs avval')} <strong>{t('qoralama')}</strong> {t("bo'ladi — o'quvchilar katalogida ko'rinmaydi. Modul va darslar qo'shgach «Eʼlon qilish» bosiladi.")}
      </p>

      <div className="mt-5 flex gap-3">
        <button
          type="button"
          disabled={invalid}
          onClick={() =>
            onCreate({
              title: form.title.trim(),
              description: form.description.trim(),
              category: form.category,
              price: Number(form.price) || 0,
              isFree: form.isFree,
              hasCertificate: form.hasCertificate,
            })
          }
          className="btn-primary btn-k rounded-xl px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
        >
          {t('Kursni yaratish')}
        </button>
        <button type="button" onClick={onCancel} className="btn-k rounded-xl border border-keleshek-border px-5 py-2.5 text-sm font-semibold text-keleshek-ink hover:bg-keleshek-surface">
          {t('Bekor')}
        </button>
        {invalid && <span className="self-center text-xs text-keleshek-muted">{t("Nomni to'liq kiriting (kamida 4 belgi)")}</span>}
      </div>
    </div>
  );
}

function ManageCourse({
  course, onBack, onUpdate, onAddModule, onRemoveModule, onAddLesson, onRemoveLesson, onPublish,
}: {
  course: TeacherCourse;
  onBack: () => void;
  onUpdate: (patch: Partial<TeacherCourse>) => void;
  onAddModule: (title: string) => void;
  onRemoveModule: (id: string) => void;
  onAddLesson: (
    moduleId: string,
    lesson: Omit<DraftLesson, 'id' | 'moduleId' | 'orderIndex'> & { video?: LessonVideoSource | null },
  ) => void;
  onRemoveLesson: (id: string) => void;
  onPublish: () => void;
}) {
  const t = useT();
  const [moduleTitle, setModuleTitle] = useState('');
  const [openLessonFor, setOpenLessonFor] = useState<string | null>(course.modules[0]?.id ?? null);
  /** Tekshiruv savollarini ochilgan dars (`lessons.id`) — bir vaqtda bittasi. */
  const [checkpointFor, setCheckpointFor] = useState<string | null>(null);
  const [lesson, setLesson] = useState({
    title: '', description: '', contentType: 'video' as LessonContentType,
    textContent: '', videoUrl: '', durationMin: '0', isPreview: false, requiresPrevious: false,
  });
  const [uploading, setUploading] = useState(false);
  const [uploadNote, setUploadNote] = useState<string | null>(null);
  const [uploaded, setUploaded] = useState<LessonVideoSource | null>(null);
  const [uploadStage, setUploadStage] = useState<VideoUploadProgress['stage'] | null>(null);
  const [uploadPercent, setUploadPercent] = useState(0);
  const uploadAbort = useRef<AbortController | null>(null);

  /**
   * `video-upload` Edge Function’i orqali: katta fayllar bo‘laklanadi, kalit
   * sozlangan bo‘lsa Oracle (S3-uyg‘un) bucketiga multipart bilan ketadi.
   * Brauzerdan to‘g‘ridan-to‘g‘ri `storage.upload()` 50 MB’dan oshmagan fayl
   * uchunigina yorli — shu sabab bu yerda ishlatilmaydi.
   */
  const uploadVideo = async (file: File) => {
    setUploading(true);
    setUploadNote(null);
    setUploadPercent(0);
    setUploadStage('probing');
    const controller = new AbortController();
    uploadAbort.current = controller;
    try {
      const result = await uploadLessonVideo({
        file,
        onProgress: p => {
          setUploadStage(p.stage);
          setUploadPercent(p.percent);
        },
        signal: controller.signal,
      });
      setUploaded({
        path: result.path,
        filename: result.filename,
        sizeBytes: result.sizeBytes,
        backend: result.backend,
        videoFileId: result.videoFileId,
      });
      // Uzaytma o‘lchangan bo‘lsa va ustoz maydonni to‘ldirmagan bo‘lsa —
      // raqam uydurilmaydi, faylning haqiqiy uzaytmasi qo‘yiladi.
      if (result.durationSec > 0 && !(Number(lesson.durationMin) > 0)) {
        setLesson(p => ({ ...p, durationMin: String(Math.max(1, Math.round(result.durationSec / 60))) }));
      }
      setUploadNote(t('Fayl yuklandi — «Darsni qoʻshish» bosilsa darsga biriktiriladi.'));
    } catch (error) {
      console.warn('[teacher:video-upload]', error instanceof Error ? error.message : error);
      setUploaded(null);
      setUploadNote(t(error instanceof VideoUploadError ? error.key : 'Video yuklab bo‘lmadi. Fayl formati yoki hajmini tekshirib, qayta urinib ko‘ring.'));
    } finally {
      setUploading(false);
      setUploadStage(null);
      setUploadPercent(0);
      uploadAbort.current = null;
    }
  };

  const badge = courseBadge(course);
  const contentTypeLabel = (value: LessonContentType) =>
    t(CONTENT_TYPES.find(c => c.value === value)?.label ?? value);

  return (
    <div className="space-y-5">
      <div className="clay clay-flat rounded-5xl bg-white p-6">
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={onBack} className="inline-flex items-center gap-1 text-sm font-medium text-keleshek-muted hover:text-keleshek-ink">
            <ArrowLeft size={14} /> {t('Kurslar')}
          </button>
          <span className={cn('rounded-full px-3 py-1 text-xs font-semibold', badge.tone)}>
            {t(badge.label)}
          </span>
          <button
            type="button"
            onClick={onPublish}
            disabled={course.status === 'published'}
            className="btn-primary btn-k ml-auto rounded-xl px-4 py-2 text-sm font-semibold text-white disabled:opacity-40"
          >
            {t('Eʼlon qilish')}
          </button>
        </div>

        {course.status === 'published' && course.synced && course.moderation !== 'approved' && (
          <p className="mt-3 rounded-2xl bg-keleshek-surface px-4 py-3 text-xs text-keleshek-muted">
            {course.moderation === 'rejected'
              ? t('Moderatsiyadan rad etilgan — katalogda ko‘rinmaydi. Kamchilikni tuzatib, admin panelidan qayta tekshiruvga qo‘ying.')
              : t('Kurs eʼlon qilingan, lekin hali moderatsiya navbatida — o‘quvchilar katalogida ko‘rinmaydi, admin tasdig‘idan so‘ng ochiladi.')}
          </p>
        )}

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="text-sm sm:col-span-2">
            <span className={FIELD_LABEL_CLS}>{t('Kurs nomi')}</span>
            <input
              value={course.title}
              onChange={e => onUpdate({ title: e.target.value })}
              className={FIELD_CLS}
            />
          </label>
          <label className="text-sm sm:col-span-2">
            <span className={FIELD_LABEL_CLS}>{t('Tavsif')}</span>
            <textarea
              value={course.description}
              rows={3}
              onChange={e => onUpdate({ description: e.target.value })}
              className={FIELD_CLS}
            />
          </label>
          <label className="text-sm">
            <span className={FIELD_LABEL_CLS}>{t('Kategoriya')}</span>
            <select
              value={course.category}
              onChange={e => onUpdate({ category: e.target.value })}
              className={cn(FIELD_CLS, "bg-white")}
            >
              {COURSE_CATEGORIES.map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </label>
          <div className="flex flex-col justify-end gap-2 text-sm">
            <label className="inline-flex items-center gap-2">
              <input type="checkbox" checked={course.isFree} onChange={e => onUpdate({ isFree: e.target.checked, price: e.target.checked ? 0 : course.price })} className="h-4 w-4 accent-keleshek-purple" />
              {t('Bepul kurs')}
            </label>
            {!course.isFree && (
              <label className="inline-flex items-center gap-2">
                {t('Narx')}
                <input
                  type="number"
                  min={0}
                  step={1000}
                  value={course.price}
                  onChange={e => onUpdate({ price: Number(e.target.value) || 0 })}
                  className={cn(FIELD_CLS_INLINE, "w-32")}
                />
                {t("so'm")}
              </label>
            )}
            <label className="inline-flex items-center gap-2">
              <input type="checkbox" checked={course.hasCertificate} onChange={e => onUpdate({ hasCertificate: e.target.checked })} className="h-4 w-4 accent-keleshek-purple" />
              {t('Sertifikat beriladi')}
            </label>
          </div>
        </div>

        {!course.isFree && (
          <p className="mt-4 flex items-start gap-2 rounded-2xl bg-amber-50 p-3 text-xs leading-relaxed text-amber-800">
            <ShieldAlert size={14} className="mt-0.5 shrink-0" />
            {t("To'lov vaqtincha mavjud emas.")}
          </p>
        )}
      </div>

      <div className="clay clay-flat rounded-5xl bg-white p-6">
        <h2 className="font-display text-lg font-bold text-keleshek-ink">{t('Kurs dasturi')}</h2>

        <div className="mt-4 flex flex-wrap gap-3">
          <input
            value={moduleTitle}
            onChange={e => setModuleTitle(e.target.value)}
            placeholder={t('Yangi modul nomi')}
            className={FIELD_CLS_ROW}
          />
          <button
            type="button"
            disabled={moduleTitle.trim().length < 3}
            onClick={() => {
              onAddModule(moduleTitle.trim());
              setModuleTitle('');
            }}
            className="btn-k inline-flex items-center gap-1.5 rounded-2xl border border-keleshek-border px-4 py-2.5 text-sm font-semibold text-keleshek-ink hover:bg-keleshek-purple-glow disabled:opacity-40"
          >
            <Plus size={15} /> {t("Modul qo'shish")}
          </button>
        </div>

        {course.modules.length === 0 ? (
          <p className="mt-5 rounded-3xl bg-keleshek-surface p-5 text-sm text-keleshek-muted">
            {t('Modullar yo‘q. Kursni eʼlon qilish uchun kamida bitta modul va bitta dars kerak.')}
          </p>
        ) : (
          <div className="mt-5 space-y-4">
            {course.modules.map((module, mi) => (
              <div key={module.id} className="clay clay-flat overflow-hidden rounded-4xl border border-keleshek-border">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-keleshek-border bg-keleshek-purple-glow px-4 py-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-keleshek-border bg-white font-display text-xs font-extrabold text-keleshek-purple-dark">
                    {mi + 1}
                  </span>
                  <p className="min-w-0 flex-1 truncate text-sm font-semibold text-keleshek-ink">{module.title}</p>
                  <span className="text-xs text-keleshek-muted">{t('{count} dars', { count: module.lessons.length })}</span>
                  <button
                    type="button"
                    onClick={() => setOpenLessonFor(openLessonFor === module.id ? null : module.id)}
                    className="inline-flex items-center gap-1 rounded-full border border-keleshek-border bg-white px-3 py-1.5 text-xs font-semibold text-keleshek-ink hover:bg-keleshek-purple-glow"
                  >
                    {openLessonFor === module.id ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                    {t("Dars qo'shish")}
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveModule(module.id)}
                    className="rounded-full border border-red-100 bg-white p-1.5 text-red-500 hover:bg-red-50"
                    title={t("Modulni o'chirish")}
                  >
                    <X size={13} />
                  </button>
                </div>

                {module.lessons.length > 0 && (
                  <ul className="divide-y divide-keleshek-border bg-white">
                    {module.lessons.map(l => (
                      <Fragment key={l.id}>
                        <li className="flex items-center gap-3 px-4 py-2.5 text-sm">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-2xl bg-keleshek-surface text-keleshek-purple-dark">
                            {l.contentType === 'video' ? <Film size={13} /> : l.contentType === 'quiz' ? <Award size={13} /> : <BookOpen size={13} />}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-medium text-keleshek-ink">{l.title}</span>
                            <span className="block text-xs text-keleshek-muted">
                              {contentTypeLabel(l.contentType)}
                              {l.durationSec > 0 && ` · ${t('{count} daqiqa', { count: Math.round(l.durationSec / 60) })}`}
                              {l.video && ` · ${t('video: {filename}', { filename: l.video.filename })}`}
                              {l.isPreview && ` · ${t('ochiq dars')}`}
                              {l.requiresPrevious && ` · ${t('keyingisi uchun shart')}`}
                            </span>
                          </span>
                          <button
                            type="button"
                            onClick={() => setCheckpointFor(checkpointFor === l.id ? null : l.id)}
                            className={cn(
                              'shrink-0 rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors',
                              checkpointFor === l.id
                                ? 'border-keleshek-purple bg-keleshek-purple-glow text-keleshek-purple-dark'
                                : 'border-keleshek-border text-keleshek-muted hover:bg-keleshek-surface',
                            )}
                          >
                            {t('Savollar')}
                          </button>
                          <button
                            type="button"
                            onClick={() => onRemoveLesson(l.id)}
                            className="shrink-0 rounded-full border border-red-100 p-1.5 text-red-500 hover:bg-red-50"
                          >
                            <Trash2 size={13} />
                          </button>
                        </li>
                        {checkpointFor === l.id && (
                          <li className="block p-0">
                            <LessonCheckpoints
                              lessonId={l.id}
                              lessonTitle={l.title}
                              durationSec={l.durationSec}
                              synced={course.synced}
                              onClose={() => setCheckpointFor(null)}
                            />
                          </li>
                        )}
                      </Fragment>
                    ))}
                  </ul>
                )}

                <AnimatePresence initial={false}>
                  {openLessonFor === module.id && (
                    <motion.div
                      key="lesson-form"
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.24, ease: [0.2, 0.8, 0.25, 1] }}
                      className="overflow-hidden border-t border-keleshek-border bg-keleshek-surface"
                    >
                      <div className="p-4">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="text-sm sm:col-span-2">
                        <span className={FIELD_LABEL_CLS}>{t('Dars nomi')}</span>
                        <input
                          value={lesson.title}
                          onChange={e => setLesson(p => ({ ...p, title: e.target.value }))}
                          className={cn(FIELD_CLS, "bg-white py-2.5")}
                        />
                      </label>
                      <label className="text-sm">
                        <span className={FIELD_LABEL_CLS}>{t('Tur')}</span>
                        <select
                          value={lesson.contentType}
                          onChange={e => setLesson(p => ({ ...p, contentType: e.target.value as LessonContentType }))}
                          className={cn(FIELD_CLS, "bg-white py-2.5")}
                        >
                          {CONTENT_TYPES.map(c => (
                            <option key={c.value} value={c.value}>{t(c.label)}</option>
                          ))}
                        </select>
                      </label>
                      <label className="text-sm">
                        <span className={FIELD_LABEL_CLS}>{t('Davomiyligi (daqiqa)')}</span>
                        <input
                          type="number"
                          min={0}
                          value={lesson.durationMin}
                          onChange={e => setLesson(p => ({ ...p, durationMin: e.target.value }))}
                          className={cn(FIELD_CLS, "bg-white py-2.5")}
                        />
                      </label>
                      {lesson.contentType === 'text' && (
                        <label className="text-sm sm:col-span-2">
                          <span className={FIELD_LABEL_CLS}>{t('Dars matni')}</span>
                          <textarea
                            value={lesson.textContent}
                            rows={5}
                            onChange={e => setLesson(p => ({ ...p, textContent: e.target.value }))}
                            className={cn(FIELD_CLS, "bg-white py-2.5")}
                          />
                        </label>
                      )}
                      {lesson.contentType === 'video' && (
                        <>
                          <label className="text-sm sm:col-span-2">
                            <span className={FIELD_LABEL_CLS}>{t('Video URL (YouTube yoki fayl)')}</span>
                            <input
                              value={lesson.videoUrl}
                              onChange={e => setLesson(p => ({ ...p, videoUrl: e.target.value }))}
                              placeholder={t('https://youtube.com/watch?v=... yoki https://...mp4')}
                              className={cn(FIELD_CLS, "bg-white py-2.5")}
                            />
                          </label>
                          <div className="sm:col-span-2">
                            {uploading ? (
                              <div className="rounded-xl border border-keleshek-border bg-white px-4 py-3">
                                <div className="flex items-center justify-between gap-3 text-sm text-keleshek-ink">
                                  <span>
                                    {uploadStage === 'probing'
                                      ? t("Fayl o'qilmoqda…")
                                      : uploadStage === 'finishing'
                                        ? t('Yuklash yakunlanmoqda…')
                                        : t('Yuklanmoqda...')}
                                  </span>
                                  <span className="tabular-nums text-keleshek-muted">{uploadPercent}%</span>
                                </div>
                                <div className="mt-2 h-2 overflow-hidden rounded-full bg-keleshek-purple-glow">
                                  <div
                                    className="h-full rounded-full bg-keleshek-purple transition-all"
                                    style={{ width: `${uploadPercent}%` }}
                                  />
                                </div>
                                <button
                                  type="button"
                                  onClick={() => uploadAbort.current?.abort()}
                                  className="mt-2 inline-flex items-center gap-1 text-xs text-keleshek-muted underline hover:text-keleshek-ink"
                                >
                                  <X size={12} /> {t('Bekor qilish')}
                                </button>
                              </div>
                            ) : (
                              <label className="btn-k inline-flex cursor-pointer items-center gap-2 rounded-xl border border-keleshek-border bg-white px-4 py-2.5 text-sm font-semibold text-keleshek-ink hover:bg-keleshek-purple-glow">
                                <Upload size={14} />
                                {t('Faylni yuklash')}
                                <input
                                  type="file"
                                  accept="video/mp4,video/webm,video/ogg"
                                  className="sr-only"
                                  onChange={e => {
                                    const file = e.target.files?.[0];
                                    if (file) void uploadVideo(file);
                                    e.target.value = '';
                                  }}
                                />
                              </label>
                            )}
                            {uploaded && (
                              <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-keleshek-ink">
                                <Film size={13} />
                                {uploaded.filename} · {(uploaded.sizeBytes / 1024 / 1024).toFixed(1)} MB
                                <button
                                  type="button"
                                  onClick={() => {
                                    setUploaded(null);
                                    setUploadNote(null);
                                  }}
                                  className="text-keleshek-muted underline hover:text-keleshek-ink"
                                >
                                  {t('bek qilish')}
                                </button>
                              </p>
                            )}
                            {uploadNote && <p className="mt-2 text-xs text-keleshek-ink">{uploadNote}</p>}
                          </div>
                        </>
                      )}
                      <label className="text-sm sm:col-span-2">
                        <span className={FIELD_LABEL_CLS}>{t('Qisqa izoh')}</span>
                        <input
                          value={lesson.description}
                          onChange={e => setLesson(p => ({ ...p, description: e.target.value }))}
                          className={cn(FIELD_CLS, "bg-white py-2.5")}
                        />
                      </label>
                      <label className="inline-flex items-center gap-2 text-sm sm:col-span-2">
                        <input
                          type="checkbox"
                          checked={lesson.isPreview}
                          onChange={e => setLesson(p => ({ ...p, isPreview: e.target.checked }))}
                          className="h-4 w-4 accent-keleshek-purple"
                        />
                        {t("Ochiq dars — yozilmagan o'quvchi ham ko'radi")}
                      </label>
                      <label className="inline-flex items-start gap-2 text-sm sm:col-span-2">
                        <input
                          type="checkbox"
                          checked={lesson.requiresPrevious}
                          onChange={e => setLesson(p => ({ ...p, requiresPrevious: e.target.checked }))}
                          className="mt-0.5 h-4 w-4 accent-keleshek-purple"
                        />
                        <span>
                          {t('Bu darsdan keyingisi uchun shart')}
                          <span className="block text-xs text-keleshek-muted">
                            {t('Belgilansa, keyingi dars videosi bu dars 95% koʻrilmaguncha oʻchib turadi.')}
                          </span>
                        </span>
                      </label>
                    </div>

                    <button
                      type="button"
                      disabled={lesson.title.trim().length < 3}
                      onClick={() => {
                        onAddLesson(module.id, {
                          title: lesson.title.trim(),
                          description: lesson.description.trim(),
                          contentType: lesson.contentType,
                          textContent: lesson.textContent,
                          videoUrl: lesson.videoUrl.trim(),
                          durationSec: (Number(lesson.durationMin) || 0) * 60,
                          isPreview: lesson.isPreview,
                          requiresPrevious: lesson.requiresPrevious,
                          video: uploaded,
                        });
                        setLesson(p => ({ ...p, title: '', description: '', textContent: '', videoUrl: '' }));
                        setUploaded(null);
                        setUploadNote(null);
                      }}
                      className="btn-primary btn-k mt-4 inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-40"
                    >
                      <Plus size={15} /> {t("Darsni qo'shish")}
                    </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function PayoutRequest({ available, teacherId, onDone }: {
  available: number | null;
  teacherId: string | null;
  onDone: () => Promise<void>;
}) {
  const t = useT();
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('click');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  const request = async () => {
    if (!teacherId) {
      setNote(t('Tizimga kirmagan foydalanuvchi uchun so‘rov yuborilmaydi.'));
      return;
    }
    const value = Number(amount);
    if (!Number.isFinite(value) || value <= 0) {
      setNote(t("Summani to'g'ri kiriting."));
      return;
    }
    setBusy(true);
    const { error } = await supabase
      .from('teacher_payouts')
      .insert({ teacher_id: teacherId, amount: value, status: 'pending', payment_method: method });
    setBusy(false);
    if (error) {
      console.warn('[teacher:payout-request]', error.message);
      setNote(t("So'rov yuborilmadi. Birozdan so'ng qayta urinib ko'ring."));
      return;
    }
    setNote(t('So‘rov yuborildi — administrator ko‘rib chiqishida.'));
    setAmount('');
    await onDone();
  };

  return (
    <div className="clay clay-flat clay-inset mt-5 rounded-4xl p-4 sm:p-5">
      <p className="font-display text-[15px] font-extrabold text-keleshek-ink">
        {t("To'lov so'rovi")}
      </p>
      <p className="mt-1 max-w-[64ch] text-xs leading-relaxed text-keleshek-muted">
        {t('Mavjud summa: {amount}', {
          amount: available === null ? t('maʼlum emas') : formatMoney(available),
        })}
      </p>
      <div className="mt-3.5 flex flex-wrap items-end gap-3">
        <label className="text-sm">
          <span className={FIELD_LABEL_CLS}>{t("Summa (so'm)")}</span>
          <input
            type="number"
            min={0}
            value={amount}
            onChange={e => setAmount(e.target.value)}
            placeholder={t("Summa (so'm)")}
            className={cn(FIELD_CLS_INLINE, 'mt-1.5 w-40 bg-white')}
          />
        </label>
        <label className="text-sm">
          <span className={FIELD_LABEL_CLS}>{t("To'lov usuli")}</span>
          <select
            value={method}
            onChange={e => setMethod(e.target.value)}
            className={cn(FIELD_CLS_INLINE, 'mt-1.5 bg-white')}
          >
            <option value="click">Click</option>
            <option value="payme">Payme</option>
            <option value="uzum">Uzum</option>
            <option value="bank">{t("Bank o'tkazmasi")}</option>
          </select>
        </label>
        <button
          type="button"
          onClick={() => void request()}
          disabled={busy}
          className="btn-k inline-flex items-center gap-1.5 rounded-full border border-keleshek-border bg-white px-4 py-2.5 text-sm font-semibold text-keleshek-ink hover:bg-keleshek-purple-glow disabled:opacity-50"
        >
          {busy ? t('Yuborilmoqda...') : t("So'rov yuborish")}
        </button>
      </div>
      {note && <p className="mt-3 text-xs leading-relaxed text-keleshek-ink">{note}</p>}
    </div>
  );
}
