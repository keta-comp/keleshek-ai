/**
 * Mening kurslarim — yozuvlar, dars bosqichi va saqlangan kurslar.
 *
 * Foiz `lesson_progress` holatidan qayta hisoblanadi. Kurs nomi yozuvda
 * saqlanadi, lekin kurs katalogdan yo'qolgan bo'lsa bu ochiq aytiladi —
 * o'lik havola ko'rsatilmaydi.
 */
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Database,
  HardDrive,
  Play,
  ShieldAlert,
} from 'lucide-react';
import { ROUTES } from '../config/routes';
import { formatMoney } from '../i18n/format';
import { useT } from '../i18n/hooks';
import { allLessons, loadCourseCatalog, type CatalogCourse } from '../lib/courseCatalog';
import { progressPercent, useLearningStore } from '../stores/learningStore';
import { EmptyState, LoadingState } from '../components/shared/StateViews';
import { cn } from '../lib/utils';

export default function MyLearning() {
  const t = useT();
  const [catalog, setCatalog] = useState<CatalogCourse[]>([]);
  const [loading, setLoading] = useState(true);
  const enrollments = useLearningStore(s => s.enrollments);
  const lessons = useLearningStore(s => s.lessons);
  const savedIds = useLearningStore(s => s.saved);
  const storage = useLearningStore(s => s.storage);
  const notice = useLearningStore(s => s.notice);
  const hydrate = useLearningStore(s => s.hydrate);
  const dismissNotice = useLearningStore(s => s.dismissNotice);
  const toggleSave = useLearningStore(s => s.toggleSave);

  useEffect(() => {
    let alive = true;
    void (async () => {
      await hydrate();
      const result = await loadCourseCatalog();
      if (!alive) return;
      setCatalog(result.courses);
      setLoading(false);
    })();
    return () => {
      alive = false;
    };
  }, [hydrate]);

  const byId = useMemo(() => new Map(catalog.map(c => [c.id, c])), [catalog]);

  const rows = useMemo(
    () =>
      enrollments.map(e => {
        const course = byId.get(e.courseId) ?? null;
        const ids = course ? allLessons(course).map(l => l.id) : [];
        const done = lessons.filter(l => l.courseId === e.courseId && l.completed).length;
        const percent = course ? progressPercent(lessons, e.courseId, ids) : 0;
        const nextLesson = course
          ? allLessons(course).find(l => !lessons.some(x => x.lessonId === l.id && x.courseId === e.courseId && x.completed)) ?? null
          : null;
        return { enrollment: e, course, percent, done, total: ids.length, nextLesson };
      }),
    [enrollments, byId, lessons],
  );

  const savedRows = useMemo(
    () => savedIds.map(id => ({ id, course: byId.get(id) ?? null })),
    [savedIds, byId],
  );

  const totals = useMemo(() => {
    // To‘lov kutilayotgan yozuvda darslar ko‘rinmaydi — maxraj yozilgan
    // kursdagi darslar sonidan emas, ochiq darslardan hisoblansa noto‘g‘ri
    // «0/1» chiqadi. Bunday yozuv hisobga kirmaydi.
    const counted = rows.filter(r => r.enrollment.paymentStatus !== 'pending');
    return {
      courses: rows.length,
      finished: rows.filter(r => r.total > 0 && r.percent === 100).length,
      lessonsDone: counted.reduce((sum, r) => sum + r.done, 0),
      lessonsAll: counted.reduce((sum, r) => sum + r.total, 0),
    };
  }, [rows]);

  if (loading) return <LoadingState label={t("O'qish ma'lumotlari yuklanmoqda...")} />;

  return (
    <div className="space-y-6">
      <div className="clay relative overflow-hidden rounded-5xl bg-white p-6">
        <div className="halo pointer-events-none absolute -right-12 -top-16 h-44 w-44 rounded-full bg-keleshek-purple/20 blur-3xl" />
        <div className="relative flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-extrabold tracking-tight text-keleshek-ink">{t('Mening kurslarim')}</h1>
            <p className="mt-1.5 text-sm text-keleshek-muted">
              {t('Yozuvlar va dars bosqichi — {source}.', {
                source: storage === 'server' ? t('serverdagi maʼlumotlar bilan') : t('faqat shu brauzerda'),
              })}
            </p>
          </div>
          <span className="inline-flex items-center gap-2 rounded-full border border-keleshek-border px-3 py-1.5 text-xs font-semibold text-keleshek-muted">
            {storage === 'server' ? <Database size={13} /> : <HardDrive size={13} />}
            {storage === 'server' ? t('server bilan sinxron') : t('lokal saqlash')}
          </span>
        </div>

        <div className="relative mt-5 grid gap-3 sm:grid-cols-4">
          {[
            { value: totals.courses, label: 'Yozilgan kurslar' },
            { value: totals.finished, label: 'Tugatilgan' },
            { value: totals.lessonsAll ? `${totals.lessonsDone}/${totals.lessonsAll}` : '—', label: 'Bajarilgan darslar' },
            { value: savedRows.length, label: 'Saqlangan kurslar' },
          ].map(stat => (
            <div key={stat.label} className="rounded-2xl bg-keleshek-surface p-4">
              <p className="font-display text-2xl font-extrabold text-keleshek-ink">{stat.value}</p>
              <p className="mt-1 text-xs text-keleshek-muted">{t(stat.label)}</p>
            </div>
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

      {rows.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title={t('Hali biror kursga yozilmadingiz')}
          description={t("Katalogdan bepul kurs tanlang — yozuv backend sozlanmagan bo'lsa shu brauzerda saqlanadi va buni ochiq ko'rsatamiz.")}
          action={{ label: t('Kurslarni ko‘rish'), to: ROUTES.courses }}
        />
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {rows.map(row => (
            <div key={row.enrollment.courseId} className="clay flex flex-col rounded-4xl bg-white p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="font-display text-lg font-bold leading-snug text-keleshek-ink">
                    {t(row.course?.title ?? row.enrollment.title)}
                  </h2>
                  <p className="mt-1 text-xs text-keleshek-muted">
                    {row.course
                      ? t('{category} · {teacher}', {
                          category: t(row.course.category),
                          teacher: t(row.course.teacherName ?? 'muallif ko‘rsatilmagan'),
                        })
                      : t('Kurs katalogda topilmadi')}
                    {!row.enrollment.synced && <> · {t('yozuv shu brauzerda')}</>}
                  </p>
                </div>
                {row.total > 0 && row.percent === 100 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700">
                    <CheckCircle2 size={13} /> {t('tugatilgan')}
                  </span>
                )}
              </div>

              {!row.course && (
                <p className="mt-4 rounded-2xl bg-keleshek-surface p-3 text-xs leading-relaxed text-keleshek-muted">
                  {t("Bu kurs o'chirilgan yoki katalogdan tushib qolgan — yozuv saqlanib turadi, lekin darslar hisoblanmaydi.")}
                </p>
              )}

              {row.enrollment.paymentStatus === 'pending' && (
                <div className="mt-4 rounded-2xl bg-amber-50 p-4">
                  <p className="flex items-center gap-2 text-sm font-semibold text-amber-800">
                    <Clock size={14} /> {t('To‘lov tasdiqlanishi kutilmoqda')}
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-amber-900">
                    {t('Darslar hali ochilmagan — bosqich hisoblanmaydi va «barcha darslar bajarilgan» deb yozilmaydi. To‘lov tasdiqlangach ro‘yxat to‘ladi.')}
                  </p>
                </div>
              )}

              {row.course && row.enrollment.paymentStatus !== 'pending' && (
                <>
                  <div className="mt-4">
                    <div className="h-2 overflow-hidden rounded-full bg-keleshek-purple-glow">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-keleshek-purple-dark to-keleshek-purple-deep transition-all"
                        style={{ width: `${row.percent}%` }}
                      />
                    </div>
                    <p className="mt-1.5 text-xs text-keleshek-muted">
                      {t('{percent}% · {done}/{total} dars', { percent: row.percent, done: row.done, total: row.total })}
                    </p>
                  </div>

                  <div className="mt-4 rounded-2xl bg-keleshek-surface p-4">
                    <p className="text-xs text-keleshek-muted">{t('Keyingi dars')}</p>
                    <p className="mt-1 flex items-center gap-2 text-sm font-semibold text-keleshek-ink">
                      <Play size={14} className="text-keleshek-purple-dark" />
                      {row.nextLesson ? t(row.nextLesson.title) : t("Barcha darslar bajarilgan")}
                    </p>
                    {row.nextLesson && row.nextLesson.durationSec > 0 && (
                      <p className="mt-1 flex items-center gap-1.5 text-xs text-keleshek-muted">
                        <Clock size={12} /> {t('taxminan {count} daqiqa', { count: Math.round(row.nextLesson.durationSec / 60) })}
                      </p>
                    )}
                  </div>

                  <Link
                    to={`${ROUTES.courses}/${row.course.id}`}
                    className={cn(
                      'btn-k mt-auto flex w-full items-center justify-center gap-1.5 rounded-xl border border-keleshek-border py-2.5 text-sm font-semibold text-keleshek-ink transition-colors hover:bg-keleshek-purple-glow',
                    )}
                  >
                    {t('Davom etish')} <ArrowRight size={14} />
                  </Link>
                  {row.percent === 100 && row.course.hasCertificate && (
                    <p className="text-xs leading-relaxed text-keleshek-muted">
                      {t('Kurs sertifikat beradi — raqami')}{' '}
                      <Link
                        to={ROUTES.certificates}
                        className="font-semibold text-keleshek-purple-dark hover:underline"
                      >
                        {t('Sertifikatlarim')}
                      </Link>{' '}
                      {t('sahifasida.')}
                    </p>
                  )}
                </>
              )}
            </div>
          ))}
        </div>
      )}

      {savedRows.length > 0 && (
        <div className="clay rounded-5xl bg-white p-6">
          <h2 className="font-display text-lg font-bold text-keleshek-ink">{t('Keyinroq ko‘rish uchun saqlangan')}</h2>
          <div className="mt-4 space-y-3">
            {savedRows.map(row => (
              <div key={row.id} className="flex items-center gap-4 rounded-3xl bg-keleshek-surface p-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white text-keleshek-purple-dark">
                  <BookOpen size={16} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-keleshek-ink">
                    {row.course ? t(row.course.title) : t('Kurs katalogda topilmadi')}
                  </p>
                  <p className="text-xs text-keleshek-muted">
                    {row.course
                      ? t('{category} · {price}', {
                          category: t(row.course.category),
                          price: row.course.isFree ? t('bepul') : formatMoney(row.course.price),
                        })
                      : t('saqlangan identifikator: {id}', { id: row.id.slice(0, 8) })}
                  </p>
                </div>
                {row.course ? (
                  <Link
                    to={`${ROUTES.courses}/${row.course.id}`}
                    className="rounded-xl border border-keleshek-border bg-white px-3 py-1.5 text-xs font-semibold text-keleshek-ink hover:bg-keleshek-purple-glow"
                  >
                    {t('Ochish')}
                  </Link>
                ) : null}
                <button
                  type="button"
                  onClick={() => void toggleSave(row.id)}
                  className="rounded-xl border border-keleshek-border bg-white px-3 py-1.5 text-xs font-semibold text-keleshek-muted hover:bg-white/70"
                >
                  {t('Olib tashlash')}
                </button>
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs leading-relaxed text-keleshek-muted">
            {t("Saqlangan ro'yxat tizimga kirilganda `saved_courses` jadvaliga yoziladi; backend sozlanmagan bo'lsa shu brauzerda qoladi.")}
          </p>
        </div>
      )}
    </div>
  );
}
