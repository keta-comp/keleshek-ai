/**
 * O'qituvchi paneli — kurs, modul va darslarni boshqarish.
 *
 * Backend sozlangan bo'lsa kurslar `courses / course_modules / lessons`
 * jadvallariga yoziladi; sozlanmagan bo'lsa kurslar shu brauzerda
 * (`keleshek:teacher-courses:v1`) saqlanadi va har joyda «lokal» deb
 * belgilanadi. O'quvchilar va daromad yozuvlari faqat ma'lumot bazasida —
 * ulanmagan holatda 0 emas, «maʼlumot yo‘q» deb ko'rsatiladi.
 */
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CircleDollarSign,
  Copy,
  Database,
  Film,
  HardDrive,
  Layers,
  Plus,
  ShieldAlert,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { ROUTES } from '../config/routes';
import { formatMoney, formatNumber } from '../i18n/format';
import { useT } from '../i18n/hooks';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { COURSE_CATEGORIES, type CourseFilters } from '../lib/courseCatalog';
import { useTeacherCourses, type CourseStatus, type DraftLesson, type LessonVideoSource, type LessonContentType, type TeacherCourse } from '../stores/teacherCourseStore';
import { useAuthStore } from '../stores/authStore';
import { EmptyState, LoadingState } from '../components/shared/StateViews';
import TeacherProfilePanel from '../components/TeacherProfilePanel';
import { cn } from '../lib/utils';

type Tab = 'dashboard' | 'courses' | 'students' | 'earnings' | 'profil';

const TABS: { key: Tab; label: string }[] = [
  { key: 'dashboard', label: 'Umumiy' },
  { key: 'courses', label: 'Kurslar' },
  { key: 'students', label: "O'quvchilar" },
  { key: 'earnings', label: 'Daromad' },
  { key: 'profil', label: 'Kasbiy profil' },
];

const CONTENT_TYPES: { value: LessonContentType; label: string }[] = [
  { value: 'video', label: 'Video dars' },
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
  const storage = useTeacherCourses(s => s.storage);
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
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [sort, setSort] = useState<CourseFilters['sort']>('newest');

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

  const copyLink = (id: string) => {
    void navigator.clipboard.writeText(`${window.location.origin}${ROUTES.courses}/${id}`);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  if (!hydrated) return <LoadingState label={t('Kurslaringiz yuklanmoqda...')} />;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-keleshek-ink">
            {t("O'qituvchi paneli")}
          </h1>
          <p className="mt-1.5 flex items-center gap-2 text-sm text-keleshek-muted">
            {profile?.full_name ?? t('Muallif')}
            <span className="inline-flex items-center gap-1.5 rounded-full border border-keleshek-border px-2.5 py-1 text-xs">
              {storage === 'server' ? <Database size={12} /> : <HardDrive size={12} />}
              {storage === 'server' ? t('server bilan sinxron') : t('shu brauzerda saqlanadi')}
            </span>
          </p>
        </div>
        <div className="flex gap-2">
          {TABS.map(tab => (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setActiveTab(tab.key);
                setManagingId(null);
                navigate(`${ROUTES.teacherDashboard}?tab=${tab.key}`, { replace: true });
              }}
              className={cn(
                'rounded-xl px-4 py-2 text-sm font-semibold transition-colors',
                activeTab === tab.key
                  ? 'bg-keleshek-purple-dark text-white'
                  : 'border border-keleshek-border bg-white text-keleshek-muted hover:bg-keleshek-surface',
              )}
            >
              {t(tab.label)}
            </button>
          ))}
        </div>
      </div>

      {notice && (
        <div className="clay flex items-start gap-3 rounded-3xl bg-amber-50 p-4 text-sm leading-relaxed text-amber-800">
          <ShieldAlert size={16} className="mt-0.5 shrink-0" />
          <p className="flex-1">{notice}</p>
          <button type="button" onClick={dismissNotice} className="text-xs font-semibold underline">
            {t('Yashirish')}
          </button>
        </div>
      )}

      {activeTab === 'dashboard' && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { value: String(totals.courses), label: t('Kurslarim'), unit: t('{count} tasi eʼlon qilingan', { count: totals.published }), icon: BookOpen },
            { value: String(totals.lessons), label: t('Darslar'), unit: t('{count} modul', { count: courses.reduce((s, c) => s + c.modules.length, 0) }), icon: Layers },
            {
              value: totals.students === null ? '—' : String(totals.students),
              label: t("O'quvchilar yozuvi"),
              unit: totals.students === null ? t('maʼlumot bazasi ulanmagan') : t('jadvaldagi yozuvlar'),
              icon: Users,
            },
            {
              // Valyuta so'zi `unit` ichida — soni alohida formatlaymiz,
              // aks holda «0 so'mso'm» chiqadi.
              value: totals.revenue === null ? '—' : formatNumber(totals.revenue),
              label: t('Daromad'),
              unit: totals.revenue === null ? t("to'lov yozuvlari yo‘q") : t("so'm (yozuvlar bo'yicha)"),
              icon: CircleDollarSign,
            },
          ].map(card => (
            <div key={card.label} className="clay rounded-4xl bg-white p-5">
              <span className="clay-icon flex h-11 w-11 items-center justify-center rounded-2xl bg-keleshek-purple-glow text-keleshek-purple-dark">
                <card.icon size={19} />
              </span>
              <p className="mt-4 font-display text-3xl font-extrabold text-keleshek-ink">
                {card.value}
                <span className="ml-1 text-sm font-semibold text-keleshek-muted">{card.unit}</span>
              </p>
              <p className="mt-1 text-sm text-keleshek-muted">{card.label}</p>
            </div>
          ))}
          <div className="clay rounded-4xl bg-white p-5 sm:col-span-2 xl:col-span-4">
            <p className="text-sm leading-relaxed text-keleshek-muted">
              {t('Bu sahifadagi raqamlar faqat haqiqiy yozuvlardan hisoblanadi: kurslar —')}{' '}
              <code className="rounded bg-keleshek-surface px-1.5 py-0.5 text-xs">courses</code>{' '}
              {t('jadvali yoki shu brauzerdagi lokal kurslar, o\'quvchilar va daromad esa')}{' '}
              <code className="rounded bg-keleshek-surface px-1.5 py-0.5 text-xs">course_enrollments</code>{' '}
              {t('bilan')} <code className="rounded bg-keleshek-surface px-1.5 py-0.5 text-xs">teacher_payouts</code>.{' '}
              {t("Ma'lumot bo'lmasa «—» ko'rsatiladi, nol emas.")}
            </p>
          </div>
        </div>
      )}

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
        <div className="clay rounded-5xl bg-white p-6">
          <h2 className="font-display text-lg font-bold text-keleshek-ink">{t('Kursga yozilganlar')}</h2>
          {!isSupabaseConfigured ? (
            <p className="mt-4 rounded-3xl bg-keleshek-surface p-5 text-sm leading-relaxed text-keleshek-muted">
              {t("O'quvchilar ro'yxati faqat ma'lumot bazasida saqlanadi")} (<code>course_enrollments</code>).{' '}
              {t("Backend ulanmagan — shu brauzerda yaratilgan kurslarning yozuvchilari bo'lmaydi, chunki ular serverga yuborilmagan.")}
            </p>
          ) : !enrollments || enrollments.length === 0 ? (
            <p className="mt-4 rounded-3xl bg-keleshek-surface p-5 text-sm text-keleshek-muted">
              {t("Hozircha birorta o'quvchi yozilmagan.")} {t("Ro'yxat")}{' '}
              <code>course_enrollments</code> {t("bo'yicha jonli yangilanadi.")}
            </p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-xs uppercase tracking-wider text-keleshek-muted">
                  <tr>
                    <th className="py-2 pr-4">{t('Kurs')}</th>
                    <th className="py-2 pr-4">{t('Yozilgan')}</th>
                    <th className="py-2 pr-4">{t('Bosqich')}</th>
                    <th className="py-2">{t("To'lov")}</th>
                  </tr>
                </thead>
                <tbody>
                  {enrollments.map((e, i) => (
                    <tr key={`${e.course_id}-${e.created_at}-${i}`} className="border-t border-keleshek-border">
                      <td className="py-2.5 pr-4 font-medium text-keleshek-ink">
                        {courses.find(c => c.id === e.course_id)?.title ?? t('Kurs o‘chirilgan')}
                      </td>
                      <td className="py-2.5 pr-4 text-keleshek-muted">{e.created_at.slice(0, 10)}</td>
                      <td className="py-2.5 pr-4 text-keleshek-muted">
                        {e.progress === null ? t('hisoblanmagan') : `${Math.round(Number(e.progress))}%`}
                      </td>
                      <td className="py-2.5 text-keleshek-muted">
                        {e.payment_status === 'completed'
                          ? formatMoney(Number(e.amount_paid ?? 0))
                          : e.payment_status}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="mt-4 text-xs leading-relaxed text-keleshek-muted">
                {t("RLS o'quvchining shaxsiy ma'lumotini")} (<code>profiles</code>){' '}
                {t("o'qituvchiga bermaydi — shuning uchun bu yerda faqat yozuv faktlari ko'rsatiladi.")}
              </p>
            </div>
          )}
        </div>
      )}

      {activeTab === 'earnings' && (
        <div className="clay rounded-5xl bg-white p-6">
          <h2 className="font-display text-lg font-bold text-keleshek-ink">{t("Daromad va to'lov so'rovlari")}</h2>
          {!isSupabaseConfigured ? (
            <p className="mt-4 rounded-3xl bg-keleshek-surface p-5 text-sm leading-relaxed text-keleshek-muted">
              {t("To'lov tizimi sozlanmagan. Haqiqiy provayder (Payme/Click/Uzum) ulangach")}{' '}
              <code>payments</code> {t('jadvalidagi')} <code>completed</code>{' '}
              {t("yozuvlar hisobga olinadi — hozircha bu bo'limda hech qanday summa «tushdi» deb ko'rsatilmaydi.")}
            </p>
          ) : !payouts || payouts.length === 0 ? (
            <p className="mt-4 rounded-3xl bg-keleshek-surface p-5 text-sm text-keleshek-muted">
              <code>teacher_payouts</code> {t("jadvalida so'rov yozuvlari yo'q.")}
            </p>
          ) : (
            <ul className="mt-4 space-y-2">
              {payouts.map(p => (
                <li key={p.id} className="flex flex-wrap items-center gap-3 rounded-2xl bg-keleshek-surface p-4 text-sm">
                  <span className="font-semibold text-keleshek-ink">{formatMoney(p.amount)}</span>
                  <span className="rounded-full bg-white px-2.5 py-1 text-xs text-keleshek-muted">{p.status}</span>
                  <span className="text-xs text-keleshek-muted">{p.created_at.slice(0, 10)}</span>
                  <span className="ml-auto text-xs text-keleshek-muted">{p.payment_method ?? t('usul ko‘rsatilmagan')}</span>
                </li>
              ))}
            </ul>
          )}
          {isSupabaseConfigured && (
            <PayoutRequest
              available={totals.revenue ?? 0}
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
          )}
        </div>
      )}

      {activeTab === 'profil' && <TeacherProfilePanel />}

      {storage === 'local' && activeTab === 'courses' && (
        <p className="glass rounded-3xl bg-white/70 p-4 text-xs leading-relaxed text-keleshek-muted">
          {t('Lokal rejim: kurslar shu brauzerdagi')} <code>keleshek:teacher-courses:v1</code>{' '}
          {t('da saqlanadi va katalogda «shu brauzerdagi kurs» belgisi bilan chiqadi. Serverga yuborish uchun')}{' '}
          <Link to={ROUTES.auth} className="font-semibold text-keleshek-purple-dark hover:underline">
            {t('tizimga kiring')}
          </Link>{' '}
          {t('va')} <code>VITE_SUPABASE_*</code> {t('kalitlarini sozlang.')}
        </p>
      )}
    </div>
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
      <div className="clay flex flex-wrap items-center gap-3 rounded-4xl bg-white p-4">
        <button
          type="button"
          onClick={onCreate}
          className="btn-primary btn-k inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold text-white"
        >
          <Plus size={15} /> {t('Yangi kurs')}
        </button>
        <label className="ml-auto flex items-center gap-2 text-xs text-keleshek-muted">
          {t('Tartib')}
          <select
            value={sort}
            onChange={e => onSort(e.target.value as CourseFilters['sort'])}
            className="rounded-xl border border-keleshek-border bg-white px-3 py-1.5 text-xs font-semibold text-keleshek-ink"
          >
            <option value="newest">{t('Avval yangi')}</option>
            <option value="lessons">{t('Darslar soni')}</option>
          </select>
        </label>
      </div>

      {courses.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title={t('Sizda hali kurs yo‘q')}
          description={t("Kurs yaratib, modul va darslarni qo'shing. Backend sozlanmagan bo'lsa kurs shu brauzerda saqlanadi — biz buni ochiq yozamiz.")}
          action={{ label: t('Birinchi kursni yaratish'), onClick: onCreate }}
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {courses.map(course => {
            const stats = draftStats(course);
            const badge = courseBadge(course);
            return (
              <div key={course.id} className="clay rounded-4xl bg-white p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-display text-lg font-bold leading-snug text-keleshek-ink">{course.title}</h3>
                    <p className="mt-1 text-xs text-keleshek-muted">
                      {course.category} · {course.isFree ? t('bepul') : formatMoney(course.price)}
                    </p>
                  </div>
                  <span
                    className={cn(
                      'shrink-0 rounded-full px-3 py-1 text-xs font-semibold',
                      badge.tone,
                    )}
                  >
                    {t(badge.label)}
                  </span>
                </div>

                <p className="mt-3 line-clamp-2 text-sm text-keleshek-muted">
                  {course.description || t('Tavsif kiritilmagan.')}
                </p>

                <div className="mt-4 flex flex-wrap gap-2 text-xs text-keleshek-muted">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-keleshek-surface px-3 py-1.5">
                    <Layers size={13} /> {t('{count} modul', { count: stats.modules })}
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-keleshek-surface px-3 py-1.5">
                    <BookOpen size={13} /> {t('{count} dars', { count: stats.lessons })}
                  </span>
                  {!course.synced && (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-keleshek-border px-3 py-1.5">
                      <HardDrive size={13} /> {t('serverga yuborilmagan')}
                    </span>
                  )}
                </div>

                <div className="mt-5 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onManage(course.id)}
                    className="btn-k inline-flex items-center gap-1.5 rounded-xl border border-keleshek-border px-3.5 py-2 text-xs font-semibold text-keleshek-ink hover:bg-keleshek-purple-glow"
                  >
                    <Film size={13} /> {t('Dasturni tahrirlash')}
                  </button>
                  <button
                    type="button"
                    onClick={() => onPublish(course.id)}
                    disabled={course.status === 'published'}
                    className="btn-k inline-flex items-center gap-1.5 rounded-xl border border-keleshek-border px-3.5 py-2 text-xs font-semibold text-keleshek-ink hover:bg-keleshek-purple-glow disabled:opacity-40"
                  >
                    <CheckCircle2 size={13} /> {t('Eʼlon qilish')}
                  </button>
                  <button
                    type="button"
                    onClick={() => onCopy(course.id)}
                    className="btn-k inline-flex items-center gap-1.5 rounded-xl border border-keleshek-border px-3.5 py-2 text-xs font-semibold text-keleshek-ink hover:bg-keleshek-surface"
                  >
                    {copiedId === course.id ? <Check size={13} className="text-emerald-600" /> : <Copy size={13} />}
                    {copiedId === course.id ? t('Nusxalandi') : t('Havolani nusxalash')}
                  </button>
                  {confirmId === course.id ? (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          onRemove(course.id);
                          setConfirmId(null);
                        }}
                        className="rounded-xl bg-red-500 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-600"
                      >
                        {t("Ha, o'chirish")}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmId(null)}
                        className="rounded-xl border border-keleshek-border px-3.5 py-2 text-xs font-semibold text-keleshek-muted"
                      >
                        {t('Bekor')}
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmId(course.id)}
                      className="ml-auto inline-flex items-center gap-1.5 rounded-xl border border-red-100 px-3 py-2 text-xs font-semibold text-red-500 hover:bg-red-50"
                    >
                      <Trash2 size={13} /> {t("O'chirish")}
                    </button>
                  )}
                </div>
              </div>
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
    <div className="clay rounded-5xl bg-white p-6">
      <div className="flex items-center gap-3">
        <button type="button" onClick={onCancel} className="inline-flex items-center gap-1 text-sm font-medium text-keleshek-muted hover:text-keleshek-ink">
          <ArrowLeft size={14} /> {t('Orqaga')}
        </button>
        <h2 className="font-display text-lg font-bold text-keleshek-ink">{t('Yangi kurs')}</h2>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <label className="text-sm sm:col-span-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-keleshek-muted">{t('Kurs nomi')}</span>
          <input
            value={form.title}
            onChange={e => setForm(p => ({ ...p, title: e.target.value }))}
            placeholder={t('Masalan: 9-sinf algebrani noldan mustahkamlash')}
            className="mt-1.5 w-full rounded-2xl border border-keleshek-border bg-keleshek-surface px-4 py-3 text-sm outline-none focus:border-keleshek-purple focus:bg-white"
          />
        </label>
        <label className="text-sm sm:col-span-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-keleshek-muted">{t('Tavsif')}</span>
          <textarea
            value={form.description}
            onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
            rows={3}
            placeholder={t('Kurs kimlar uchun va nima beradi')}
            className="mt-1.5 w-full rounded-2xl border border-keleshek-border bg-keleshek-surface px-4 py-3 text-sm outline-none focus:border-keleshek-purple focus:bg-white"
          />
        </label>
        <label className="text-sm">
          <span className="text-xs font-semibold uppercase tracking-wider text-keleshek-muted">{t('Kategoriya')}</span>
          <select
            value={form.category}
            onChange={e => setForm(p => ({ ...p, category: e.target.value }))}
            className="mt-1.5 w-full rounded-2xl border border-keleshek-border bg-white px-4 py-3 text-sm outline-none focus:border-keleshek-purple"
          >
            {COURSE_CATEGORIES.map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          <span className="text-xs font-semibold uppercase tracking-wider text-keleshek-muted">{t("Narx (so'm)")}</span>
          <input
            type="number"
            min={0}
            step={1000}
            value={form.price}
            disabled={form.isFree}
            onChange={e => setForm(p => ({ ...p, price: e.target.value }))}
            className="mt-1.5 w-full rounded-2xl border border-keleshek-border bg-keleshek-surface px-4 py-3 text-sm outline-none focus:border-keleshek-purple disabled:opacity-50"
          />
        </label>
        <div className="flex flex-wrap gap-4 text-sm sm:col-span-2">
          <label className="inline-flex items-center gap-2">
            <input type="checkbox" checked={form.isFree} onChange={e => setForm(p => ({ ...p, isFree: e.target.checked, price: e.target.checked ? '0' : p.price }))} className="h-4 w-4 accent-[#7C5CFF]" />
            {t('Bepul kurs')}
          </label>
          <label className="inline-flex items-center gap-2">
            <input type="checkbox" checked={form.hasCertificate} onChange={e => setForm(p => ({ ...p, hasCertificate: e.target.checked }))} className="h-4 w-4 accent-[#7C5CFF]" />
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
  const [lesson, setLesson] = useState({
    title: '', description: '', contentType: 'video' as LessonContentType,
    textContent: '', videoUrl: '', durationMin: '0', isPreview: false,
  });
  const [uploading, setUploading] = useState(false);
  const [uploadNote, setUploadNote] = useState<string | null>(null);
  const [uploaded, setUploaded] = useState<LessonVideoSource | null>(null);

  const uploadVideo = async (file: File) => {
    if (!isSupabaseConfigured) {
      setUploadNote(t('Video faylni serverga yuklab bo‘lmadi — Storage sozlanmagan. Video URL’ini qo‘lda kiriting.'));
      return;
    }
    setUploading(true);
    setUploadNote(null);
    const userId = useAuthStore.getState().user?.id;
    const path = `${userId}/${course.id}/${Date.now()}-${file.name.replace(/[^\w.-]/g, '_')}`;
    const { error, data } = await supabase.storage.from('videos').upload(path, file);
    if (error) {
      setUploadNote(t('Yuklash xatosi: {message}', { message: error.message }));
    } else if (data) {
      // `videos` bucketi yopiq: ommaviy URL ishlamaydi. Oʻquvchi faylni
      // `video-playback` edge funksiyasi beradigan signed URL orqali koʻradi,
      // shuning uchun bu yerda faqat obyekt kaliti saqlanadi.
      setUploaded({ path: data.path, filename: file.name, sizeBytes: file.size });
      setUploadNote(t('Fayl `videos` bucketiga yuklandi — «Darsni qoʻshish» basylsa darsga biriktiriladi.'));
    }
    setUploading(false);
  };

  const badge = courseBadge(course);
  const contentTypeLabel = (value: LessonContentType) =>
    t(CONTENT_TYPES.find(c => c.value === value)?.label ?? value);

  return (
    <div className="space-y-5">
      <div className="clay rounded-5xl bg-white p-6">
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
            <span className="text-xs font-semibold uppercase tracking-wider text-keleshek-muted">{t('Kurs nomi')}</span>
            <input
              value={course.title}
              onChange={e => onUpdate({ title: e.target.value })}
              className="mt-1.5 w-full rounded-2xl border border-keleshek-border bg-keleshek-surface px-4 py-3 text-sm outline-none focus:border-keleshek-purple focus:bg-white"
            />
          </label>
          <label className="text-sm sm:col-span-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-keleshek-muted">{t('Tavsif')}</span>
            <textarea
              value={course.description}
              rows={3}
              onChange={e => onUpdate({ description: e.target.value })}
              className="mt-1.5 w-full rounded-2xl border border-keleshek-border bg-keleshek-surface px-4 py-3 text-sm outline-none focus:border-keleshek-purple focus:bg-white"
            />
          </label>
          <label className="text-sm">
            <span className="text-xs font-semibold uppercase tracking-wider text-keleshek-muted">{t('Kategoriya')}</span>
            <select
              value={course.category}
              onChange={e => onUpdate({ category: e.target.value })}
              className="mt-1.5 w-full rounded-2xl border border-keleshek-border bg-white px-4 py-3 text-sm outline-none focus:border-keleshek-purple"
            >
              {COURSE_CATEGORIES.map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </label>
          <div className="flex flex-col justify-end gap-2 text-sm">
            <label className="inline-flex items-center gap-2">
              <input type="checkbox" checked={course.isFree} onChange={e => onUpdate({ isFree: e.target.checked, price: e.target.checked ? 0 : course.price })} className="h-4 w-4 accent-[#7C5CFF]" />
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
                  className="w-32 rounded-xl border border-keleshek-border bg-keleshek-surface px-3 py-1.5 text-sm outline-none focus:border-keleshek-purple"
                />
                {t("so'm")}
              </label>
            )}
            <label className="inline-flex items-center gap-2">
              <input type="checkbox" checked={course.hasCertificate} onChange={e => onUpdate({ hasCertificate: e.target.checked })} className="h-4 w-4 accent-[#7C5CFF]" />
              {t('Sertifikat beriladi')}
            </label>
          </div>
        </div>

        {!course.isFree && (
          <p className="mt-4 flex items-start gap-2 rounded-2xl bg-amber-50 p-3 text-xs leading-relaxed text-amber-800">
            <ShieldAlert size={14} className="mt-0.5 shrink-0" />
            {t("Pullik kurs uchun to'lov provayderi sozlanmagan — o'quvchi «Sotib olish» bosganida pul yechilmaydi va yozuv yaratilmaydi.")}
          </p>
        )}
      </div>

      <div className="clay rounded-5xl bg-white p-6">
        <h2 className="font-display text-lg font-bold text-keleshek-ink">{t('Kurs dasturi')}</h2>

        <div className="mt-4 flex flex-wrap gap-3">
          <input
            value={moduleTitle}
            onChange={e => setModuleTitle(e.target.value)}
            placeholder={t('Yangi modul nomi')}
            className="flex-1 rounded-2xl border border-keleshek-border bg-keleshek-surface px-4 py-2.5 text-sm outline-none focus:border-keleshek-purple focus:bg-white"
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
              <div key={module.id} className="overflow-hidden rounded-3xl border border-keleshek-border">
                <div className="flex items-center gap-3 bg-keleshek-surface px-4 py-3">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-keleshek-purple-glow text-xs font-bold text-keleshek-purple-dark">
                    {mi + 1}
                  </span>
                  <p className="min-w-0 flex-1 truncate text-sm font-semibold text-keleshek-ink">{module.title}</p>
                  <span className="text-xs text-keleshek-muted">{t('{count} dars', { count: module.lessons.length })}</span>
                  <button
                    type="button"
                    onClick={() => setOpenLessonFor(openLessonFor === module.id ? null : module.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-keleshek-border bg-white px-2.5 py-1 text-xs font-semibold text-keleshek-ink hover:bg-keleshek-purple-glow"
                  >
                    {openLessonFor === module.id ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                    {t("Dars qo'shish")}
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveModule(module.id)}
                    className="rounded-lg border border-red-100 bg-white p-1.5 text-red-500 hover:bg-red-50"
                    title={t("Modulni o'chirish")}
                  >
                    <X size={13} />
                  </button>
                </div>

                {module.lessons.length > 0 && (
                  <ul className="divide-y divide-keleshek-border bg-white">
                    {module.lessons.map(l => (
                      <li key={l.id} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-keleshek-surface text-keleshek-purple-dark">
                          {l.contentType === 'video' ? <Film size={13} /> : l.contentType === 'quiz' ? <Award size={13} /> : <BookOpen size={13} />}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-medium text-keleshek-ink">{l.title}</span>
                          <span className="block text-xs text-keleshek-muted">
                            {contentTypeLabel(l.contentType)}
                            {l.durationSec > 0 && ` · ${t('{count} daqiqa', { count: Math.round(l.durationSec / 60) })}`}
                            {l.video && ` · ${t('video: {filename}', { filename: l.video.filename })}`}
                            {l.isPreview && ` · ${t('ochiq dars')}`}
                          </span>
                        </span>
                        <button
                          type="button"
                          onClick={() => onRemoveLesson(l.id)}
                          className="rounded-lg border border-red-100 p-1.5 text-red-500 hover:bg-red-50"
                        >
                          <Trash2 size={13} />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}

                {openLessonFor === module.id && (
                  <div className="border-t border-keleshek-border bg-keleshek-surface/60 p-4">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="text-sm sm:col-span-2">
                        <span className="text-xs font-semibold uppercase tracking-wider text-keleshek-muted">{t('Dars nomi')}</span>
                        <input
                          value={lesson.title}
                          onChange={e => setLesson(p => ({ ...p, title: e.target.value }))}
                          className="mt-1.5 w-full rounded-2xl border border-keleshek-border bg-white px-4 py-2.5 text-sm outline-none focus:border-keleshek-purple"
                        />
                      </label>
                      <label className="text-sm">
                        <span className="text-xs font-semibold uppercase tracking-wider text-keleshek-muted">{t('Tur')}</span>
                        <select
                          value={lesson.contentType}
                          onChange={e => setLesson(p => ({ ...p, contentType: e.target.value as LessonContentType }))}
                          className="mt-1.5 w-full rounded-2xl border border-keleshek-border bg-white px-4 py-2.5 text-sm outline-none focus:border-keleshek-purple"
                        >
                          {CONTENT_TYPES.map(c => (
                            <option key={c.value} value={c.value}>{t(c.label)}</option>
                          ))}
                        </select>
                      </label>
                      <label className="text-sm">
                        <span className="text-xs font-semibold uppercase tracking-wider text-keleshek-muted">{t('Davomiyligi (daqiqa)')}</span>
                        <input
                          type="number"
                          min={0}
                          value={lesson.durationMin}
                          onChange={e => setLesson(p => ({ ...p, durationMin: e.target.value }))}
                          className="mt-1.5 w-full rounded-2xl border border-keleshek-border bg-white px-4 py-2.5 text-sm outline-none focus:border-keleshek-purple"
                        />
                      </label>
                      {lesson.contentType === 'text' && (
                        <label className="text-sm sm:col-span-2">
                          <span className="text-xs font-semibold uppercase tracking-wider text-keleshek-muted">{t('Dars matni')}</span>
                          <textarea
                            value={lesson.textContent}
                            rows={5}
                            onChange={e => setLesson(p => ({ ...p, textContent: e.target.value }))}
                            className="mt-1.5 w-full rounded-2xl border border-keleshek-border bg-white px-4 py-2.5 text-sm outline-none focus:border-keleshek-purple"
                          />
                        </label>
                      )}
                      {lesson.contentType === 'video' && (
                        <>
                          <label className="text-sm sm:col-span-2">
                            <span className="text-xs font-semibold uppercase tracking-wider text-keleshek-muted">{t('Video URL (YouTube yoki fayl)')}</span>
                            <input
                              value={lesson.videoUrl}
                              onChange={e => setLesson(p => ({ ...p, videoUrl: e.target.value }))}
                              placeholder={t('https://youtube.com/watch?v=... yoki https://...mp4')}
                              className="mt-1.5 w-full rounded-2xl border border-keleshek-border bg-white px-4 py-2.5 text-sm outline-none focus:border-keleshek-purple"
                            />
                          </label>
                          <div className="sm:col-span-2">
                            <label className="btn-k inline-flex cursor-pointer items-center gap-2 rounded-xl border border-keleshek-border bg-white px-4 py-2.5 text-sm font-semibold text-keleshek-ink hover:bg-keleshek-purple-glow">
                              <Upload size={14} />
                              {uploading ? t('Yuklanmoqda...') : t('Faylni yuklash')}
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
                            <p className="mt-2 text-xs leading-relaxed text-keleshek-muted">
                              {t('Yuklash faqat')} <code>videos</code>{' '}
                              {t("bucketi va RLS sozlanganda ishlaydi. Bucket yopiq — o‘quvchi faylni kirish huquqi tekshirilgach berilgan signed URL orqali ko‘radi. Protssent ko‘rsatkichi atayin qo‘yilmagan — Supabase")}{' '}
                              <code>upload()</code> {t('haqiqiy progress bermaydi, soxta foiz ko‘rsatishdan yozib turamiz.')}
                            </p>
                            {uploaded && (
                              <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-keleshek-ink">
                                <Film size={13} />
                                {uploaded.filename} · {(uploaded.sizeBytes / 1024 / 1024).toFixed(1)} MB
                                <span className="text-keleshek-muted">{t('(transkod yo‘q — asl fayl bilan o‘ynatiladi)')}</span>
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
                      {lesson.contentType === 'quiz' && (
                        <p className="text-xs leading-relaxed text-keleshek-muted sm:col-span-2">
                          {t("Test savollari {table} jadvalida saqlanadi va ular faqat kurs serverga yuborilgandan keyi qo'shiladi. Hozircha bu dars «test» turi bilan belgilanadi.", { table: 'quiz_questions' })}
                        </p>
                      )}
                      <label className="text-sm sm:col-span-2">
                        <span className="text-xs font-semibold uppercase tracking-wider text-keleshek-muted">{t('Qisqa izoh')}</span>
                        <input
                          value={lesson.description}
                          onChange={e => setLesson(p => ({ ...p, description: e.target.value }))}
                          className="mt-1.5 w-full rounded-2xl border border-keleshek-border bg-white px-4 py-2.5 text-sm outline-none focus:border-keleshek-purple"
                        />
                      </label>
                      <label className="inline-flex items-center gap-2 text-sm sm:col-span-2">
                        <input
                          type="checkbox"
                          checked={lesson.isPreview}
                          onChange={e => setLesson(p => ({ ...p, isPreview: e.target.checked }))}
                          className="h-4 w-4 accent-[#7C5CFF]"
                        />
                        {t("Ochiq dars — yozilmagan o'quvchi ham ko'radi")}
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
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function PayoutRequest({ available, teacherId, onDone }: { available: number; teacherId: string | null; onDone: () => Promise<void> }) {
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
      setNote(t('So‘rov yuborilmadi: {message}', { message: error.message }));
      return;
    }
    setNote(t('So‘rov `teacher_payouts` jadvaliga «pending» deb yozildi. Pul o‘tkazish admin to‘lov tizimi orqali tasdiqlanadi.'));
    setAmount('');
    await onDone();
  };

  return (
    <div className="mt-5 rounded-3xl bg-keleshek-surface p-4">
      <p className="text-sm font-semibold text-keleshek-ink">{t("To'lov so'rovi")}</p>
      <p className="mt-1 text-xs leading-relaxed text-keleshek-muted">
        {t("Hisoblangan summa yozuvlar bo'yicha: {amount}. So'rov yuborish pulni harakatlatmaydi — u faqat navbatga qo'yiladi.", { amount: formatMoney(available) })}
      </p>
      <div className="mt-3 flex flex-wrap gap-3">
        <input
          type="number"
          min={0}
          value={amount}
          onChange={e => setAmount(e.target.value)}
          placeholder={t("Summa (so'm)")}
          className="w-40 rounded-xl border border-keleshek-border bg-white px-3 py-2 text-sm outline-none focus:border-keleshek-purple"
        />
        <select
          value={method}
          onChange={e => setMethod(e.target.value)}
          className="rounded-xl border border-keleshek-border bg-white px-3 py-2 text-sm outline-none focus:border-keleshek-purple"
        >
          <option value="click">Click</option>
          <option value="payme">Payme</option>
          <option value="uzum">Uzum</option>
          <option value="bank">{t("Bank o'tkazmasi")}</option>
        </select>
        <button
          type="button"
          onClick={() => void request()}
          disabled={busy}
          className="btn-k rounded-xl border border-keleshek-border bg-white px-4 py-2 text-sm font-semibold text-keleshek-ink hover:bg-keleshek-purple-glow disabled:opacity-50"
        >
          {busy ? t('Yuborilmoqda...') : t("So'rov yuborish")}
        </button>
      </div>
      {note && <p className="mt-3 text-xs leading-relaxed text-keleshek-ink">{note}</p>}
    </div>
  );
}
