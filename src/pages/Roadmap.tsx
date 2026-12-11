/**
 * Shaxsiy yo'l xaritasi.
 *
 * Bosqichlar va vazifalar test natijasi + kasb kartasidan roadmapEngine
 * tomonidan tuziladi, holat roadmapStore'da (server bo'lmasa brauzerda)
 * saqlanadi. Bu yerda oldindan «bajarilgan» deb yozilgan soxta qatorlar yo'q:
 * foiz va bosqich holati faqat belgilangan vazifalardan hisoblanadi.
 */
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CalendarDays,
  Check,
  Circle,
  Database,
  HardDriveDownload,
  RefreshCw,
  Sparkles,
  Target,
  Trash2,
} from 'lucide-react';
import { EmptyState, LoadingState } from '../components/shared/StateViews';
import { ROUTES } from '../config/routes';
import { isSupabaseConfigured } from '../lib/supabase';
import { progressOf, useRoadmapStore, type RoadmapStage } from '../stores/roadmapStore';
import { useAuthStore } from '../stores/authStore';
import { useTestStore } from '../stores/testStore';
import { salaryRangeLabel, studyYearsLabel } from '../lib/utils';
import { formatDayMonth, formatDate, formatNumber, tr } from '../i18n';
import { stageWindow } from '../lib/roadmapView';
import { useRoadmapView } from '../hooks/useRoadmapView';
import { useT } from '../i18n/hooks';

/**
 * Oy va kun endi faol tilga qarab chiqadi (`src/i18n/format.ts`).
 * Shu sabab sahifada qo'lda yozilgan oy ro'yxatlari qolmadi.
 */
const TASK_TYPE_LABEL: Record<string, string> = {
  general: 'Vazifa',
  course: 'Kurs',
  exam: 'Imtihon',
  university: 'OTM',
  skill: 'Ko‘nikma',
  project: 'Loyiha',
};

function parseDay(iso: string | null): Date | null {
  if (!iso) return null;
  const d = new Date(`${iso}T00:00:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}

function dayLabel(iso: string | null): string {
  return iso ? formatDate(iso) : tr('muddatsiz');
}

/** Oy + yil: `formatDayMonth` qaytargan qisqa oy nomidan kun olinadi. */
function monthYearLabel(d: Date): string {
  const month = formatDayMonth(d).replace(/^\d+[\s-]?/, '');
  return `${month.charAt(0).toUpperCase()}${month.slice(1)} ${d.getFullYear()}`;
}

function stageProgress(stage: RoadmapStage): number {
  if (stage.tasks.length === 0) return 0;
  return Math.round((100 * stage.tasks.filter(t => t.isCompleted).length) / stage.tasks.length);
}

export default function Roadmap() {
  const t = useT();
  const user = useAuthStore(s => s.user);
  const profile = useAuthStore(s => s.profile);
  const results = useTestStore(s => s.results);
  const computeResults = useTestStore(s => s.computeResults);
  const loadLatest = useTestStore(s => s.loadLatest);
  const loadBank = useTestStore(s => s.loadBank);

  const {
    roadmap: storedRoadmap,
    loading,
    generating,
    notice,
    storage,
    load,
    generate,
    toggleTask,
    remove,
    dismissNotice,
  } = useRoadmapStore();
  const [activeIndex, setActiveIndex] = useState(0);
  const [confirmReset, setConfirmReset] = useState(false);

  /** Reja matni doim joriy tildan qayta quriladi (saqlangan qator tilga bog'liq). */
  const { roadmap, goalCareer } = useRoadmapView(storedRoadmap);

  useEffect(() => {
    let alive = true;
    (async () => {
      // Bank oldin kelishi kerak: lokal javoblar kod bo'yicha bog'lanadi va
      // serverdan tiklangan natijada «N/48 savol» shu bankdan olinadi.
      await loadBank();
      const local = computeResults();
      if ((!local || local.length === 0) && user && isSupabaseConfigured) await loadLatest(user.id);
      if (alive) await load();
    })();
    return () => {
      alive = false;
    };
  }, [user, computeResults, loadLatest, loadBank, load]);

  const stages = useMemo(() => roadmap?.stages ?? [], [roadmap]);
  const active = stages[Math.min(activeIndex, Math.max(stages.length - 1, 0))] ?? null;
  const progress = roadmap ? progressOf(stages) : 0;
  const tasksAll = useMemo(() => stages.flatMap(s => s.tasks), [stages]);
  const doneCount = tasksAll.filter(task => task.isCompleted).length;
  const firstName = (profile?.full_name ?? '').trim().split(' ')[0] || (user ? t('siz') : t('Mehmon'));
  const nextTask = tasksAll.find(task => !task.isCompleted) ?? null;
  const hasResults = Boolean(results && results.length > 0);

  /** Vazifa muddatlaridan haqiqiy oy ro'yxati — ixtiro qilingan sana yo'q. */
  const timeline = useMemo(() => {
    const byMonth = new Map<string, { start: Date; items: string[] }>();
    for (const task of tasksAll) {
      const d = parseDay(task.dueDate);
      if (!d) continue;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const entry = byMonth.get(key) ?? {
        start: new Date(d.getFullYear(), d.getMonth(), 1),
        items: [],
      };
      if (entry.items.length < 4) entry.items.push(task.title);
      byMonth.set(key, entry);
    }
    const now = new Date();
    const nowKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    return [...byMonth.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([key, v]) => ({ key, ...v, isNow: key === nowKey }));
  }, [tasksAll]);

  if (loading && !roadmap) {
    return <LoadingState label={t("Yo'l xaritasi yuklanmoqda…")} />;
  }

  return (
    <div className="space-y-6">
      {/* Sarlavha — faqat hisoblangan ko'rsatkichlar.
          Fon shu yerda: oq matn `.clay` oq panelida koʻrinmas edi. */}
      <div className="clay relative overflow-hidden rounded-5xl bg-gradient-to-br from-keleshek-purple-dark to-keleshek-purple-deep">
        <div className="grid md:grid-cols-[1.15fr_0.85fr]">
          <div className="relative z-10 p-7 sm:p-9">
            <span className="glass-frost inline-flex items-center gap-2 rounded-full border border-white/25 px-3 py-1.5 text-xs font-semibold text-white">
              <Target size={13} />
              {roadmap
                ? t('{stages} bosqich · {name} uchun', { stages: stages.length, name: firstName })
                : t('Reja hali tuzilmagan')}
            </span>
            <h1 className="mt-4 font-display text-3xl font-extrabold leading-tight text-white sm:text-4xl">
              {roadmap?.title ?? t("Shaxsiy rivojlanish yo'l xaritasi")}
            </h1>
            <p className="mt-2.5 max-w-lg text-sm leading-relaxed text-white/95">
              {roadmap?.summary ??
                t('Reja kasb testi natijangiz va tanlangan kasb kartasidagi fanlar, bosqichlar va OTMlar asosida tuziladi.')}
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-4">
              <div className="glass-frost rounded-3xl border border-white/25 px-4 py-3">
                <p className="text-xs text-white">{t('Bajarilgan')}</p>
                <p className="font-display text-2xl font-bold text-white">
                  {formatNumber(progress)}%
                  <span className="ml-1.5 text-xs font-medium text-white/95">
                    {t('{done}/{total} vazifa', { done: doneCount, total: tasksAll.length })}
                  </span>
                </p>
              </div>
              <div className="glass-frost rounded-3xl border border-white/25 px-4 py-3">
                <p className="text-xs text-white">{t('Reja muddati')}</p>
                <p className="text-sm font-semibold text-white">
                  {roadmap
                    ? t('{start} → {end}', { start: dayLabel(roadmap.startsOn), end: dayLabel(roadmap.targetDate) })
                    : t('test natijasidan keyin')}
                </p>
              </div>
              {roadmap ? (
                confirmReset ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        await remove();
                        await generate();
                        setConfirmReset(false);
                        setActiveIndex(0);
                      }}
                      className="flex items-center gap-1.5 rounded-2xl bg-white px-4 py-3 text-sm font-bold text-keleshek-purple-dark"
                    >
                      <Check size={15} /> {t('Ha, qaytadan')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="rounded-2xl border border-white/40 px-4 py-3 text-sm font-semibold text-white"
                    >
                      {t('Bekor')}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="flex items-center gap-1.5 rounded-2xl bg-white/15 px-4 py-3 text-sm font-semibold text-white ring-1 ring-white/30 transition hover:bg-white/25"
                  >
                    <RefreshCw size={15} className={generating ? 'animate-spin' : ''} />
                    {t('Rejani qaytadan tuzish')}
                  </button>
                )
              ) : (
                <button
                  type="button"
                  disabled={!hasResults || generating}
                  onClick={() => generate()}
                  className="btn-primary flex items-center gap-1.5 rounded-2xl px-5 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Sparkles size={15} className={generating ? 'animate-spin' : ''} />
                  {generating ? t('Tuzilmoqda…') : t('Rejani tuzish')}
                </button>
              )}
            </div>
          </div>

          <div className="relative min-h-[220px]">
            <img
              src="/images/photos/campus.jpg"
              alt={t('Universitet binosi')}
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-keleshek-purple-deep/90 via-keleshek-ink/60 to-keleshek-ink/30" />
          </div>
        </div>
      </div>

      {/* Holat xabarlari */}
      {notice && (
        <div className="flex items-start gap-3 rounded-3xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <AlertTriangle size={17} className="mt-0.5 shrink-0 text-amber-600" />
          <p className="flex-1">{notice}</p>
          <button type="button" onClick={dismissNotice} className="text-xs font-semibold text-amber-700">
            {t('Yopish')}
          </button>
        </div>
      )}
      {roadmap && (
        <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-keleshek-muted">
          <span className="inline-flex items-center gap-1.5">
            {storage === 'server' ? <Database size={13} /> : <HardDriveDownload size={13} />}
            {storage === 'server'
              ? t('Reja serverda saqlangan — boshqa qurilmadan ham ko‘rinadi.')
              : t('Reja faqat shu brauzerda saqlanmoqda (backend ulanmagan yoki kirilmagan).')}
          </span>
          <span>{t('Sanalar taxminiy rejadir, rasmiy muddat emas.')}</span>
        </p>
      )}

      {!roadmap && (
        <EmptyState
          icon={Target}
          title={hasResults ? t('Yo‘l xaritasi hali tuzilmagan') : t('Reja uchun kasb testi kerak')}
          description={
            hasResults
              ? t('Test natijangiz va top kasb kartasi asosida bosqichlar, fanlar va hujjat muddatlari tuziladi. Bir tugma bilan boshlang.')
              : t('Dvigatel natija chiqarmagani uchun reja ham tuzilmaydi. Avval kasb testini yakunlang — soxta reja ko‘rsatilmaydi.')
          }
          action={
            hasResults
              ? { label: generating ? t('Tuzilmoqda…') : t('Rejani tuzish'), onClick: () => void generate() }
              : { label: t("Kasb testiga o‘tish"), to: ROUTES.test }
          }
        />
      )}

      {roadmap && active && (
        <>
          {/* Bosqichlar tanlagichi */}
          <div className="glass rounded-5xl bg-white/70 p-5 sm:p-6">
            <div className="flex gap-3 overflow-x-auto pb-1">
              {stages.map((stage, i) => {
                const pct = stageProgress(stage);
                return (
                  <button
                    key={stage.id}
                    type="button"
                    onClick={() => setActiveIndex(i)}
                    className={`min-w-[190px] flex-1 rounded-3xl border p-4 text-left transition-all ${
                      i === Math.min(activeIndex, stages.length - 1)
                        ? 'border-keleshek-purple bg-white shadow-depth'
                        : 'border-keleshek-border bg-white/60 hover:bg-white'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${
                          stage.status === 'completed'
                            ? 'bg-emerald-500 text-white'
                            : stage.status === 'in_progress'
                              ? 'bg-keleshek-purple-dark text-white'
                              : 'bg-keleshek-surface text-keleshek-muted'
                        }`}
                      >
                        {stage.status === 'completed' ? <Check size={14} /> : i + 1}
                      </span>
                      <span className="text-xs font-semibold text-keleshek-muted">{stageWindow(stage.timeframe)}</span>
                    </div>
                    <p className="mt-2.5 text-sm font-semibold text-keleshek-ink">{t(stage.title)}</p>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-keleshek-surface">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-keleshek-purple-dark to-keleshek-purple-deep"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <p className="mt-1.5 text-xs text-keleshek-muted">
                      {formatNumber(pct)}% ·{' '}
                      {t('{done}/{total} vazifa', {
                        done: stage.tasks.filter(task => task.isCompleted).length,
                        total: stage.tasks.length,
                      })}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-5 xl:grid-cols-[1.1fr_0.9fr]">
            {/* Tanlangan bosqich vazifalari */}
            <div className="clay rounded-5xl bg-white p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-keleshek-muted">
                    {stageWindow(active.timeframe)}
                  </p>
                  <h2 className="mt-1 font-display text-xl font-bold text-keleshek-ink">{t(active.title)}</h2>
                  {active.description && (
                    <p className="mt-2 max-w-xl text-sm leading-relaxed text-keleshek-muted">
                      {t(active.description)}
                    </p>
                  )}
                </div>
                <span className="font-display text-2xl font-extrabold text-keleshek-purple-dark">
                  {formatNumber(stageProgress(active))}%
                </span>
              </div>

              {active.tasks.length === 0 ? (
                <p className="mt-5 rounded-2xl bg-keleshek-surface px-4 py-6 text-center text-sm text-keleshek-muted">
                  {t('Bu bosqichda vazifa yo‘q.')}
                </p>
              ) : (
                <ul className="mt-5 space-y-2.5">
                  {active.tasks.map(task => (
                    <li key={task.id}>
                      <button
                        type="button"
                        onClick={() => void toggleTask(task.id)}
                        className="flex w-full items-start gap-3 rounded-2xl bg-keleshek-surface px-4 py-3 text-left transition hover:bg-keleshek-purple-glow"
                      >
                        <span className={task.isCompleted ? 'text-emerald-500' : 'text-keleshek-muted/60'}>
                          {task.isCompleted ? <Check size={17} /> : <Circle size={17} />}
                        </span>
                        <span className="flex-1">
                          <span
                            className={`block text-sm ${
                              task.isCompleted
                                ? 'text-keleshek-muted line-through'
                                : 'font-medium text-keleshek-ink'
                            }`}
                          >
                            {t(task.title)}
                          </span>
                          {task.description && (
                            <span className="mt-1 block text-xs leading-relaxed text-keleshek-muted">
                              {t(task.description)}
                            </span>
                          )}
                          <span className="mt-1.5 flex flex-wrap items-center gap-2 text-[12.5px] text-keleshek-muted">
                            <span className="rounded-full bg-white px-2 py-0.5 font-semibold">
                              {t(TASK_TYPE_LABEL[task.taskType] ?? task.taskType)}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <CalendarDays size={11} />
                              {dayLabel(task.dueDate)}
                            </span>
                          </span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                <Link
                  to={ROUTES.courses}
                  className="btn-k flex items-center justify-center gap-2 rounded-2xl border border-keleshek-border py-3 text-sm font-semibold text-keleshek-ink hover:bg-keleshek-purple-glow"
                >
                  <BookOpen size={15} />
                  {t("Kurslarga o'tish")}
                </Link>
                <Link
                  to={ROUTES.test}
                  className="btn-k flex items-center justify-center gap-2 rounded-2xl border border-keleshek-border py-3 text-sm font-semibold text-keleshek-ink hover:bg-keleshek-purple-glow"
                >
                  <Target size={15} />
                  {t('Testni yangilash')}
                </Link>
              </div>
            </div>

            <div className="space-y-5">
              {/* Umumiy holat */}
              <div className="glass rounded-5xl bg-white/70 p-6">
                <h2 className="font-display text-lg font-bold text-keleshek-ink">
                  {t('Umumiy reja ({count} bosqich)', { count: stages.length })}
                </h2>
                <div className="mt-4 space-y-3">
                  {stages.map((stage, i) => {
                    const pct = stageProgress(stage);
                    return (
                      <div key={stage.id} className="flex items-center gap-3">
                        <span className="w-6 text-xs font-semibold text-keleshek-muted">{i + 1}</span>
                        <span className="flex-1 truncate text-sm text-keleshek-ink">{t(stage.title)}</span>
                        <div className="h-1.5 w-24 overflow-hidden rounded-full bg-keleshek-surface">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${pct}%` }}
                            transition={{ duration: 0.8, ease: 'easeOut' }}
                            className="h-full rounded-full bg-keleshek-purple"
                          />
                        </div>
                        <span className="w-10 text-right text-xs font-bold text-keleshek-purple-dark">
                          {formatNumber(pct)}%
                        </span>
                      </div>
                    );
                  })}
                </div>
                {tasksAll.length > 0 && doneCount === tasksAll.length && (
                  <p className="mt-4 rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                    {t('Barcha vazifalar belgilandi. Rejani yangi kasb maqsadi uchun qaytadan tuzishingiz mumkin.')}
                  </p>
                )}
              </div>

              {/* Maqsad — kasb bazasidagi haqiqiy raqamlar */}
              <div className="clay rounded-5xl bg-white p-6">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-keleshek-muted">
                  <Target size={14} className="text-keleshek-purple" />
                  {t('Maqsad kasb')}
                </div>
                <p className="mt-3 font-display text-base font-bold text-keleshek-ink">
                  {roadmap.goalCareer ? t(roadmap.goalCareer) : t('Maqsad kasb tanlanmagan')}
                </p>
                {goalCareer ? (
                  <>
                    <p className="mt-1 text-sm text-keleshek-muted">
                      {t(goalCareer.educationLevel)} ·{' '}
                      {t("{years}lik o'qish", { years: studyYearsLabel(goalCareer.studyYears) })}
                    </p>
                    <div className="mt-4 grid grid-cols-3 gap-3 text-center">
                      <div className="rounded-2xl bg-keleshek-surface py-3">
                        <p className="font-display text-lg font-bold text-keleshek-purple-dark">
                          {salaryRangeLabel(goalCareer.salary)}
                        </p>
                        <p className="text-xs text-keleshek-muted">{t('baza')}</p>
                      </div>
                      <div className="rounded-2xl bg-keleshek-surface py-3">
                        <p className="font-display text-lg font-bold text-keleshek-purple-dark">
                          {t(goalCareer.demand)}
                        </p>
                        <p className="text-xs text-keleshek-muted">{t('bozor talabi')}</p>
                      </div>
                      <div className="rounded-2xl bg-keleshek-surface py-3">
                        <p className="font-display text-lg font-bold text-keleshek-purple-dark">
                          {formatNumber(goalCareer.universities.length)}
                        </p>
                        <p className="text-xs text-keleshek-muted">{t("bog'langan OTM")}</p>
                      </div>
                    </div>
                    <p className="mt-3 text-xs leading-relaxed text-keleshek-muted">
                      {t('Raqamlar ilovadagi kasb bazasidan olingan, rasmiy manbada hali teksharilmagan.')}
                    </p>
                  </>
                ) : (
                  <p className="mt-2 text-sm text-keleshek-muted">
                    {t("Bu kasb uchun ma'lumot bazada karta topilmadi — raqamlar ko'rsatilmaydi.")}
                  </p>
                )}
                <Link
                  to={`${ROUTES.careers}/${roadmap.goalCareerSlug ?? ''}`}
                  className="btn-k mt-4 flex items-center justify-center gap-2 rounded-2xl border border-keleshek-border py-3 text-sm font-semibold text-keleshek-ink hover:bg-keleshek-purple-glow"
                >
                  {t('Kasb kartasini ochish')} <ArrowRight size={15} />
                </Link>
              </div>

              {/* Kasbni almashtirish */}
              {results && results.length > 1 && (
                <div className="glass rounded-5xl bg-white/70 p-6">
                  <h3 className="font-display text-base font-bold text-keleshek-ink">
                    {t('Boshqa kasb uchun reja')}
                  </h3>
                  <p className="mt-1 text-xs text-keleshek-muted">
                    {t("Testdagi top-3 moslik. Tanlansa, joriy reja o'rniga yangisi tuziladi.")}
                  </p>
                  <div className="mt-4 space-y-2">
                    {results.slice(0, 3).map((m, i) => (
                      <button
                        key={m.career.slug}
                        type="button"
                        disabled={generating || m.career.slug === roadmap.goalCareerSlug}
                        onClick={() => void generate(m.career)}
                        className="flex w-full items-center justify-between gap-3 rounded-2xl border border-keleshek-border bg-white px-4 py-3 text-left text-sm font-medium text-keleshek-ink transition hover:border-keleshek-purple disabled:cursor-not-allowed disabled:opacity-55"
                      >
                        <span>
                          {i + 1}. {t(m.career.title)}
                        </span>
                        <span className="text-xs font-bold text-keleshek-purple-dark">{formatNumber(m.score)}%</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Taqvim — vazifa muddatlaridan */}
          {timeline.length > 0 && (
            <div className="glass rounded-5xl bg-white/70 p-6">
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-display text-lg font-bold text-keleshek-ink">{t("Yo'l xaritasi taqvimi")}</h2>
                <span className="flex items-center gap-2 text-xs text-keleshek-muted">
                  <CalendarDays size={14} />
                  {monthYearLabel(timeline[0].start)} — {monthYearLabel(timeline[timeline.length - 1].start)}
                </span>
              </div>
              <div className="mt-5 grid gap-3 sm:grid-cols-3 xl:grid-cols-5">
                {timeline.map(m => (
                  <div
                    key={m.key}
                    className={`rounded-3xl border p-4 ${
                      m.isNow
                        ? 'border-keleshek-purple bg-white shadow-depth'
                        : 'border-keleshek-border bg-white/50'
                    }`}
                  >
                    <p
                      className={`text-xs font-bold uppercase tracking-wider ${
                        m.isNow ? 'text-keleshek-purple-dark' : 'text-keleshek-muted'
                      }`}
                    >
                      {monthYearLabel(m.start)}
                    </p>
                    <ul className="mt-2 space-y-1.5">
                      {m.items.map(item => (
                        <li key={item} className="text-sm leading-snug text-keleshek-ink">
                          {item}
                        </li>
                      ))}
                    </ul>
                    {m.isNow && (
                      <span className="mt-2 inline-block rounded-full bg-keleshek-purple-glow px-2.5 py-1 text-xs font-semibold text-keleshek-purple-dark">
                        {t('Shu oy')}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Keyingi qadam — navbatdagi bajarilmagan vazifa */}
          {nextTask && (
            <div className="clay relative overflow-hidden rounded-5xl bg-gradient-to-br from-keleshek-purple-dark to-keleshek-purple-deep p-6 text-white sm:p-7">
              <div className="halo pointer-events-none absolute -right-10 -top-12 h-44 w-44 rounded-full bg-white/[0.12] blur-3xl" />
              <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="max-w-xl">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-white/90">
                    <Sparkles size={14} />
                    {t('Keyingi qadam')}
                  </div>
                  <p className="mt-2.5 font-display text-lg font-bold leading-snug">{t(nextTask.title)}</p>
                  <p className="mt-2 flex items-start gap-2 text-sm text-white/90">
                    <CalendarDays size={16} className="mt-0.5 shrink-0" />
                    {t('Muddat: {date} · {done}/{total} vazifa bajarilgan', {
                      date: dayLabel(nextTask.dueDate),
                      done: doneCount,
                      total: tasksAll.length,
                    })}
                  </p>
                </div>
                <Link
                  to={ROUTES.mentor}
                  className="flex shrink-0 items-center justify-center gap-1.5 rounded-2xl bg-white px-5 py-3 text-sm font-bold text-keleshek-purple-dark transition-transform hover:scale-[1.02]"
                >
                  {t('Mentor bilan muhokama')} <ArrowRight size={15} />
                </Link>
              </div>
            </div>
          )}

          {storage === 'local' && (
            <div className="flex items-center gap-2 text-xs text-keleshek-muted">
              <Trash2 size={13} />
              {t('Backend ulangach reja {tables} jadvallariga yoziladi.', {
                tables: 'roadmaps / roadmap_stages / roadmap_tasks',
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
