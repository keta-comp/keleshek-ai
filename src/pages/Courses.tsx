/**
 * Kurs katalogi.
 *
 * Kurslar faqat `courses` jadvalidan yoki o'qituvchi shu brauzerda yaratgan
 * kurslardan olinadi. Katalog bo'sh bo'lsa bo'sh holat ko'rsatiladi —
 * soxta kurs, soxta reyting yoki soxta o'quvchilar soni chiqarilmaydi.
 */
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  Clock,
  GraduationCap,
  Layers,
  Search,
  ShieldAlert,
  Star,
  Users,
} from 'lucide-react';
import { ROUTES } from '../config/routes';
import { formatMoney } from '../i18n/format';
import { useT } from '../i18n/hooks';
import {
  COURSE_CATEGORIES,
  catalogTotals,
  categoryCounts,
  courseStats,
  filterCourses,
  loadCourseCatalog,
  type CatalogCourse,
  type CourseFilters,
} from '../lib/courseCatalog';
import { useLearningStore } from '../stores/learningStore';
import { EmptyState, LoadingState } from '../components/shared/StateViews';
import { cn } from '../lib/utils';

const PRICE_LABEL: Record<CourseFilters['price'], string> = {
  all: 'Bepul va pullik',
  free: 'Faqat bepul',
  paid: 'Faqat pullik',
};

function ratingLabel(course: CatalogCourse) {
  return course.rating === null ? "baholanmagan" : `${course.rating.toFixed(1)} / 5`;
}

export default function Courses() {
  const t = useT();
  const [courses, setCourses] = useState<CatalogCourse[]>([]);
  const [fromDb, setFromDb] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<CourseFilters>({ q: '', category: 'Barchasi', price: 'all', sort: 'newest' });

  const enrollments = useLearningStore(s => s.enrollments);
  const hydrateLearning = useLearningStore(s => s.hydrate);

  const load = async () => {
    setLoading(true);
    const result = await loadCourseCatalog();
    setCourses(result.courses);
    setFromDb(result.fromDb);
    setNotice(result.notice);
    setLoading(false);
  };

  useEffect(() => {
    void load();
    void hydrateLearning();
  }, [hydrateLearning]);

  const shown = useMemo(() => filterCourses(courses, filters), [courses, filters]);
  const counts = useMemo(() => categoryCounts(courses), [courses]);
  const totals = useMemo(() => catalogTotals(courses), [courses]);
  const enrolledIds = useMemo(() => new Set(enrollments.map(e => e.courseId)), [enrollments]);

  const set = <K extends keyof CourseFilters>(key: K, value: CourseFilters[K]) =>
    setFilters(prev => ({ ...prev, [key]: value }));

  return (
    <div className="space-y-6">
      <div className="clay relative overflow-hidden rounded-5xl bg-gradient-to-br from-keleshek-purple-dark to-keleshek-purple-deep p-6 text-white sm:p-8">
        <div className="halo pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full bg-white/[0.12] blur-3xl" />
        <div className="relative">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1.5 text-xs font-semibold">
            <BookOpen size={13} />
            {fromDb ? t("Maʼlumot bazasidagi katalog") : t('Lokal katalog (backend ulanmagan)')}
          </span>
          <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">{t('Kurslar')}</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/85">
            {t("O'qituvchilar tayyorlagan kurslar. Ro'yxat `courses` jadvalidan va shu brauzerdagi lokal kurslardan olinadi — bu yerda soxta kurs yoki soxta reyting ko'rsatilmaydi.")}
          </p>

          <div className="mt-6 grid gap-3 sm:grid-cols-4">
            {[
              { value: totals.total, label: t('Kurslar') },
              { value: totals.free, label: t('Bepul kurslar') },
              { value: totals.lessons, label: t("Jami darslar") },
              { value: totals.rated, label: t('Reytingi ko‘rsatilgan') },
            ].map(stat => (
              <div key={stat.label} className="rounded-2xl border border-white/20 bg-white/15 p-3 text-center backdrop-blur-sm">
                <p className="font-display text-2xl font-extrabold">{stat.value}</p>
                <p className="mt-1 text-xs text-white">{stat.label}</p>
              </div>
            ))}
          </div>

          {totals.rated === 0 && totals.total > 0 && (
            <p className="mt-4 flex items-start gap-2 rounded-2xl bg-white/10 p-3 text-xs leading-relaxed">
              <ShieldAlert size={14} className="mt-0.5 shrink-0" />
              {t("Hech bir kurs baholanmagan — reyting ustuni bo'sh. Kartadagi «baholanmagan» yozuvini o'qib chiqing.")}
            </p>
          )}
        </div>
      </div>

      <div className="clay rounded-4xl bg-white p-5">
        <div className="relative">
          <Search size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-keleshek-muted" />
          <input
            value={filters.q}
            onChange={e => set('q', e.target.value)}
            placeholder={t("Kurs nomi, tavsifi yoki kategoriyasi bo'yicha qidirish")}
            className="w-full rounded-2xl border border-keleshek-border bg-keleshek-surface py-3 pl-11 pr-4 text-sm text-keleshek-ink outline-none transition focus:border-keleshek-purple focus:bg-white"
          />
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {['Barchasi', ...COURSE_CATEGORIES].map(cat => {
            const count = cat === 'Barchasi' ? courses.length : counts.get(cat) ?? 0;
            return (
              <button
                key={cat}
                type="button"
                disabled={count === 0 && cat !== 'Barchasi'}
                onClick={() => set('category', cat)}
                className={cn(
                  'rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors',
                  filters.category === cat
                    ? 'bg-keleshek-purple-dark text-white'
                    : 'border border-keleshek-border bg-white text-keleshek-muted hover:bg-keleshek-surface',
                  count === 0 && cat !== 'Barchasi' && 'cursor-not-allowed opacity-40',
                )}
              >
                {t(cat)} {count}
              </button>
            );
          })}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <div className="flex gap-2">
            {(['all', 'free', 'paid'] as const).map(p => (
              <button
                key={p}
                type="button"
                onClick={() => set('price', p)}
                className={cn(
                  'rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors',
                  filters.price === p
                    ? 'bg-keleshek-purple-glow text-keleshek-purple-dark'
                    : 'border border-keleshek-border text-keleshek-muted hover:bg-keleshek-surface',
                )}
              >
                {t(PRICE_LABEL[p])}
              </button>
            ))}
          </div>

          <label className="ml-auto flex items-center gap-2 text-xs text-keleshek-muted">
            {t('Saralash')}
            <select
              value={filters.sort}
              onChange={e => set('sort', e.target.value as CourseFilters['sort'])}
              className="rounded-xl border border-keleshek-border bg-white px-3 py-1.5 text-xs font-semibold text-keleshek-ink"
            >
              <option value="newest">{t('Avval yangi')}</option>
              <option value="rating">{t("Reyting bo'yicha")}</option>
              <option value="lessons">{t("Darslar soni bo'yicha")}</option>
            </select>
          </label>
        </div>

        <p className="mt-4 text-xs text-keleshek-muted">
          {t("{count} ta kurs ko'rsatilmoqda", { count: shown.length })}
          {filters.q && <> {' · '}{t('«{q}» bo\'yicha', { q: filters.q })}</>}
          {enrolledIds.size > 0 && <> {' · '}{t('siz yozilgan: {count}', { count: enrolledIds.size })}</>}
        </p>
      </div>

      {loading ? (
        <LoadingState label={t('Katalog yuklanmoqda...')} />
      ) : shown.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title={courses.length === 0 ? t('Katalogda hozircha kurs yo‘q') : t('Bu filtrlarga mos kurs yo‘q')}
          description={
            courses.length === 0
              ? notice ??
                t("Kurslar o'qituvchi panelidan yaratiladi yoki backend ulanganda `courses` jadvalidan olinadi.")
              : t('Filtrlarni tozalab qayta urinib ko‘ring.')
          }
          action={
            courses.length === 0
              ? { label: t('O‘qituvchi paneliga o‘tish'), to: ROUTES.teacherDashboard }
              : { label: t('Filtrlarni tozalash'), onClick: () => setFilters({ q: '', category: 'Barchasi', price: 'all', sort: 'newest' }) }
          }
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((course, i) => (
            <CourseCard key={course.id} course={course} idx={i} enrolled={enrolledIds.has(course.id)} />
          ))}
        </div>
      )}

      {notice && (
        <p className="clay flex items-start gap-2 rounded-3xl bg-amber-50 p-4 text-xs leading-relaxed text-amber-800">
          <ShieldAlert size={14} className="mt-0.5 shrink-0" />
          {notice}
        </p>
      )}

      <div className="glass rounded-4xl bg-white/70 p-5 text-sm text-keleshek-muted">
        {t("O'z kurslaringiz va dars bosqichingiz")}{' '}
        <Link to={ROUTES.myLearning} className="font-semibold text-keleshek-purple-dark hover:underline">
          {t('Mening kurslarim')}
        </Link>{' '}
        {t("sahifasida ko'rinadi.")}
      </div>
    </div>
  );
}

function CourseCard({ course, idx, enrolled }: { course: CatalogCourse; idx: number; enrolled: boolean }) {
  const t = useT();
  const stats = courseStats(course);
  const detail = `${ROUTES.courses}/${course.id}`;

  return (
    <motion.article
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: idx * 0.03 }}
      className="clay flex flex-col rounded-4xl bg-white p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <span className="rounded-full bg-keleshek-purple-glow px-3 py-1 text-xs font-semibold text-keleshek-purple-dark">
          {t(course.category)}
        </span>
        {course.source === 'local' && (
          <span className="rounded-full border border-keleshek-border px-2.5 py-1 text-[12.5px] text-keleshek-muted">
            {t('shu brauzerdagi kurs')}
          </span>
        )}
      </div>

      <h2 className="mt-3 font-display text-lg font-bold leading-snug text-keleshek-ink">
        <Link to={detail} className="hover:text-keleshek-purple-dark">
          {t(course.title)}
        </Link>
      </h2>
      <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-keleshek-muted">
        {t(course.description || "Tavsif kiritilmagan.")}
      </p>

      <div className="mt-4 flex flex-wrap gap-2 text-xs text-keleshek-muted">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-keleshek-surface px-3 py-1.5">
          <Layers size={13} /> {t('{count} modul', { count: stats.modules })}
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-keleshek-surface px-3 py-1.5">
          <BookOpen size={13} /> {t('{count} dars', { count: stats.lessons })}
        </span>
        {stats.minutes > 0 && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-keleshek-surface px-3 py-1.5">
            <Clock size={13} /> {t('{count} daqiqa', { count: stats.minutes })}
          </span>
        )}
        {course.hasCertificate && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-keleshek-surface px-3 py-1.5">
            <GraduationCap size={13} /> {t('sertifikat')}
          </span>
        )}
      </div>

      <div className="mt-4 flex items-center gap-4 text-xs text-keleshek-muted">
        <span className="inline-flex items-center gap-1">
          <Star size={13} className={course.rating === null ? 'text-keleshek-border' : 'text-amber-400'} />
          {t(ratingLabel(course))}
        </span>
        <span className="inline-flex items-center gap-1">
          <Users size={13} />
          {course.enrollmentCount === null
            ? t("o'quvchilar soni ko‘rsatilmagan")
            : t("{count} o'quvchi", { count: course.enrollmentCount })}
        </span>
      </div>

      <p className="mt-3 text-xs text-keleshek-muted">
        {course.teacherName ? t("O'qituvchi: {name}", { name: course.teacherName }) : t("Muallif ko‘rsatilmagan")}
        {stats.previews > 0 && <> · {t('{count} ta ochiq dars', { count: stats.previews })}</>}
        {stats.previews === 0 && course.isFree === false && <> · {t('darslar faqat yozilgandan keyin')}</>}
      </p>

      <div className="mt-auto flex items-center justify-between gap-3 pt-5">
        <span className={cn('font-display text-lg font-extrabold', course.isFree ? 'text-emerald-700' : 'text-keleshek-purple-dark')}>
          {course.isFree ? t('Bepul') : formatMoney(course.price)}
        </span>
        <Link
          to={detail}
          className="btn-k inline-flex items-center gap-1.5 rounded-xl border border-keleshek-border px-4 py-2 text-xs font-semibold text-keleshek-ink transition-colors hover:bg-keleshek-purple-glow"
        >
          {enrolled ? (
            <>{t('Davom etish')} <ArrowRight size={13} /></>
          ) : (
            <>{t('Kursni ochish')} <ArrowRight size={13} /></>
          )}
        </Link>
      </div>
    </motion.article>
  );
}
