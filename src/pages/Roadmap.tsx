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
  ArrowRight,
  BookOpen,
  CalendarDays,
  Check,
  Circle,
  Lock,
  RefreshCw,
  Sparkles,
  Target,
} from 'lucide-react';
import { EmptyState, LoadingState } from '../components/shared/StateViews';
import { ROUTES } from '../config/routes';
import { useEntitlement } from '../lib/entitlement';
import { isSupabaseConfigured } from '../lib/supabase';
import { progressOf, useRoadmapStore, type RoadmapStage } from '../stores/roadmapStore';
import { STUDY_LEVEL_LABEL, TIME_BAND_LABEL } from '../lib/studySchedule';
import { useAuthStore } from '../stores/authStore';
import { useTestStore } from '../stores/testStore';
import { demandText, salaryRangeLabel, studyYearsLabel } from '../lib/utils';
import { formatDayMonth, formatDate, formatNumber, tr } from '../i18n';
import { dayNumber, dayPhase, stagePhase, stageWindow, todayNumber } from '../lib/roadmapView';
import { useRoadmapView } from '../hooks/useRoadmapView';
import StudySetup from '../components/roadmap/StudySetup';
import TodayPanel from '../components/roadmap/TodayPanel';
import WeeklyInsight from '../components/roadmap/WeeklyInsight';
import { StudyProgress, WeeklyPlan } from '../components/roadmap/StudyProgress';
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
  const entitlement = useEntitlement();
  /* Reja tuzish — Premium imkoniyati. Mavjud rejani o'qish va vazifani
     belgilash tarifga bog'liq emas: obuna tugasa ham hech kim
     ma'lumotini yo'qotmaydi. */
  const canGenerate = entitlement.premium;

  const {
    roadmap: storedRoadmap,
    loading,
    generating,
    notice,
    preferences,
    prefsLoaded,
    hydrated,
    load,
    generate,
    toggleTask,
    remove,
    rebalance,
    refreshStats,
    dismissNotice,
  } = useRoadmapStore();
  const [pickedIndex, setPickedIndex] = useState<number | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  /** Sozlash master-klassi — bloklovchi emas: yopilsa reja standart budjet bilan ishlaydi. */
  const [setupOpen, setSetupOpen] = useState(false);
  const [setupSeen, setSetupSeen] = useState(false);

  useEffect(() => {
    if (!hydrated || !prefsLoaded || setupSeen) return;
    setSetupSeen(true);
    if (!preferences?.setupDone) setSetupOpen(true);
  }, [hydrated, prefsLoaded, preferences, setupSeen]);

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

  /** Reja almashganda qo'ldan tanlangan bosqich unutib, amaldagiga qaytiladi. */
  useEffect(() => setPickedIndex(null), [roadmap?.id]);

  const stages = useMemo(() => roadmap?.stages ?? [], [roadmap]);
  /** Bugun — barcha kun belgilarining yagona manbasi (kechikkan/bugungi/kelgusi). */
  const today = useMemo(() => todayNumber(), []);
  const stagePhases = useMemo(
    () =>
      stages.map(stage =>
        stagePhase(stage.timeframe, {
          completed: stage.tasks.length > 0 && stage.tasks.every(task => task.isCompleted),
          today,
        }),
      ),
    [stages, today],
  );
  /** Tanlanmagan bo'lsa ochiladigan bosqich: avval amaldagi, bo'lmasa o'tib ketgani. */
  const autoIndex = Math.max(
    stagePhases.indexOf('active') >= 0
      ? stagePhases.indexOf('active')
      : stagePhases.indexOf('past') >= 0
        ? stagePhases.indexOf('past')
        : 0,
    0,
  );
  const activeIndex = pickedIndex ?? autoIndex;
  const active = stages[Math.min(activeIndex, Math.max(stages.length - 1, 0))] ?? null;
  const progress = roadmap ? progressOf(stages) : 0;
  const tasksAll = useMemo(() => stages.flatMap(s => s.tasks), [stages]);
  const doneCount = tasksAll.filter(task => task.isCompleted).length;
  const firstName = (profile?.full_name ?? '').trim().split(' ')[0] || (user ? t('siz') : t('Mehmon'));
  const openTask = (task: (typeof tasksAll)[number]) => !task.isCompleted;
  /** Amaldagi qadam: sanasi kelgan birinchi bajarilmagan vazifa. */
  const nextTask = tasksAll.find(task => openTask(task) && dayPhase(task.dueDate, today) !== 'planned') ?? null;
  /** Navbatdagi vazifa: sanasi hali kelmagan — u belgilanmaydi, faqat ko'rsatiladi. */
  const nextPlanned = tasksAll.find(task => openTask(task) && dayPhase(task.dueDate, today) === 'planned') ?? null;
  /** Xaritada e'lon qilinadigan qadam: avval sanasi kelgani, bo'lmasa birinchisi. */
  const focusTask = nextTask ?? nextPlanned;
  const hasResults = Boolean(results && results.length > 0);

  /** Vazifa muddatlaridan haqiqiy oy ro'yxati — ixtiro qilingan sana yo'q. */
  const timeline = useMemo(() => {
    const byMonth = new Map<string, { start: Date; total: number; done: number; reached: string[]; planned: number }>();
    for (const task of tasksAll) {
      const d = parseDay(task.dueDate);
      if (!d) continue;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const entry = byMonth.get(key) ?? {
        start: new Date(d.getFullYear(), d.getMonth(), 1),
        total: 0,
        done: 0,
        reached: [],
        planned: 0,
      };
      entry.total += 1;
      if (task.isCompleted) entry.done += 1;
      /** Kelgusi kunning vazifasi ro'yxatga olinmaydi — ular sana kelgach ko'rinadi. */
      if (dayPhase(task.dueDate, today) === 'planned') entry.planned += 1;
      else if (entry.reached.length < 4) entry.reached.push(task.title);
      byMonth.set(key, entry);
    }
    const now = new Date();
    const nowKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    return [...byMonth.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([key, v]) => ({
        key,
        ...v,
        phase: key < nowKey ? ('past' as const) : key === nowKey ? ('now' as const) : ('next' as const),
      }));
  }, [tasksAll, today]);

  if (loading && !roadmap) {
    return <LoadingState label={t("Yo'l xaritasi yuklanmoqda…")} />;
  }

  if (!roadmap && !canGenerate) {
    /* Mehmon «Premium»ga to‘qnagan bo‘lmaydi — u hisobga kirishi kerak:
       reja foydalanuvchi qatorlariga yoziladi. Tarif cheklovi faqat kirgan
       foydalanuvchida hisobga olinadi. */
    const guest = !user;
    return (
      <div className="mx-auto max-w-2xl">
        <div className="clay clay-flat rounded-4xl bg-white p-7 sm:p-8">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-keleshek-purple-glow text-keleshek-purple-dark">
              <Lock size={19} />
            </span>
            <h1 className="font-display text-xl font-extrabold text-keleshek-ink">
              {guest ? t("Yo'l xaritasini ochish uchun kiring") : t("Yo'l xaritasi Premium tarifda")}
            </h1>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-keleshek-muted">
            {t(
              'Kasb natijangiz asosida bosqichlar, oqiladigan fanlar, imtihon muddatlari va haftalik vazifalar rejasi tuziladi — bajarilganligi shu sahifada yuritiladi.',
            )}
          </p>
          {!entitlement.known && !guest && (
            <p className="mt-3 text-[13px] leading-relaxed text-keleshek-muted">
              {t('Tarif holati tekshirilmadi — sahifani yangilab koʻring.')}
            </p>
          )}
          <div className="mt-6 flex flex-wrap gap-3">
            {guest ? (
              <Link
                to={`${ROUTES.auth}?redirect=${encodeURIComponent(ROUTES.roadmap)}`}
                className="btn-primary inline-flex items-center gap-1.5 rounded-2xl px-5 py-3 text-sm font-semibold text-white"
              >
                {t("Kirish yoki ro'yxatdan o'tish")}
                <ArrowRight size={15} />
              </Link>
            ) : (
              <Link
                to={ROUTES.pricing}
                className="btn-primary inline-flex items-center gap-1.5 rounded-2xl px-5 py-3 text-sm font-semibold text-white"
              >
                {t('Tariflarni ko\'rish')}
                <ArrowRight size={15} />
              </Link>
            )}
            <Link
              to={ROUTES.test}
              className="inline-flex items-center gap-1.5 rounded-2xl border border-keleshek-border bg-white px-5 py-3 text-sm font-semibold text-keleshek-ink transition-colors hover:bg-keleshek-purple-glow"
            >
              {t('Kasb testini davom ettirish')}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Sarlavha — faqat hisoblangan ko'rsatkichlar.
          Sahifadagi yagona violet blok: tekis `bg-keleshek-purple-deep`,
          ustida oq matn (`.clay` oq gradienti uni bosardi). */}
      <div className="relative overflow-hidden rounded-4xl bg-keleshek-purple-deep">
        <div className="grid md:grid-cols-[1.15fr_0.85fr]">
          <div className="relative z-10 p-7 sm:p-9">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/15 px-3 py-1.5 text-xs font-semibold text-white">
              <Target size={13} />
              {roadmap
                ? t('{stages} bosqich · {name} uchun', { stages: stages.length, name: firstName })
                : t('Reja hali tuzilmagan')}
            </span>
            <h1 className="mt-4 font-display text-3xl font-extrabold leading-tight text-white sm:text-4xl">
              {roadmap?.title ?? t("Shaxsiy rivojlanish yo'l xaritasi")}
            </h1>
            <p className="mt-2.5 max-w-lg text-sm leading-relaxed text-white">
              {roadmap?.summary ??
                t('Reja kasb testi natijangiz va tanlangan kasb kartasidagi fanlar, bosqichlar va OTMlar asosida tuziladi.')}
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-4">
              <div className="rounded-3xl border border-white/25 bg-white/15 px-4 py-3">
                <p className="text-xs text-white">{t('Bajarilgan')}</p>
                <p className="font-display text-2xl font-bold text-white">
                  {formatNumber(progress)}%
                  <span className="ml-1.5 text-xs font-medium text-white">
                    {t('{done}/{total} vazifa', { done: doneCount, total: tasksAll.length })}
                  </span>
                </p>
              </div>
              <div className="rounded-3xl border border-white/25 bg-white/15 px-4 py-3">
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
                        setPickedIndex(null);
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
                  /**
                   * Qaytadan tuzish — avval reyani o'chirib, yangisini yozadi.
                   * Bepul tarifda INSERT RLS tomonidan rad etiladi, shuning
                   * uchun tugma o'chirilgan holatda turadi: aks holda foyda
                   * yuzasidan mavjud reja yo'qolardi.
                   */
                  <button
                    type="button"
                    disabled={!canGenerate || generating}
                    title={canGenerate ? undefined : t("Yo'l xaritasi Premium tarifda")}
                    onClick={() => setConfirmReset(true)}
                    className="flex items-center gap-1.5 rounded-2xl border border-white/35 bg-white/15 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/25 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <RefreshCw size={15} className={generating ? 'animate-spin' : ''} />
                    {t('Rejani qaytadan tuzish')}
                  </button>
                )
              ) : (
                <button
                  type="button"
                  disabled={!hasResults || generating || !canGenerate}
                  title={canGenerate ? undefined : t("Yo'l xaritasi Premium tarifda")}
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

      {notice && (
        <div className="flex items-start justify-between gap-3 rounded-3xl border border-keleshek-purple/25 bg-keleshek-purple-glow px-5 py-4">
          <p className="text-[13px] leading-relaxed text-keleshek-purple-dark">{notice}</p>
          <button
            type="button"
            onClick={dismissNotice}
            className="shrink-0 text-xs font-bold text-keleshek-purple-dark underline underline-offset-4"
          >
            {t('Yashirish')}
          </button>
        </div>
      )}

      {setupOpen && (
        <StudySetup
          onClose={() => setSetupOpen(false)}
          onSaved={async () => {
            setSetupOpen(false);
            /* Yangi budjet: avval holat yangilanadi, kechikkanlar shu kunning
               o'qish kunlariga tarqaladi (bajarilganlar saqlanadi). */
            await refreshStats();
            await rebalance();
          }}
        />
      )}

      {roadmap && !setupOpen && (
        <div className="flex flex-wrap items-center gap-2 rounded-3xl border border-keleshek-border bg-white px-5 py-3.5">
          <p className="mr-auto text-[13px] font-semibold text-keleshek-ink">{t('O\'quv jadvalingiz')}</p>
          {[
            t('{minutes} daqiqa', { minutes: preferences?.dailyMinutes ?? 45 }),
            t('haftada {days} kun', { days: preferences?.daysPerWeek ?? 5 }),
            preferences?.level ? t(STUDY_LEVEL_LABEL[preferences.level]) : t('daraja belgilanmagan'),
            preferences?.timeBand ? t(TIME_BAND_LABEL[preferences.timeBand]) : t('vaqt tanlanmagan'),
          ].map(chip => (
            <span key={chip} className="rounded-full bg-keleshek-purple-glow px-3 py-1.5 text-xs font-bold text-keleshek-purple-dark">
              {chip}
            </span>
          ))}
          <button
            type="button"
            onClick={() => setSetupOpen(true)}
            className="rounded-full border border-keleshek-purple/40 px-3.5 py-1.5 text-xs font-bold text-keleshek-purple-dark transition-colors hover:bg-keleshek-purple-glow"
          >
            {t('Jadvalni o\'zgartirish')}
          </button>
        </div>
      )}

      {roadmap && (
        <TodayPanel
          tasks={tasksAll}
          startsOn={roadmap.startsOn}
          overallProgress={progress}
          doneCount={doneCount}
        />
      )}

      {roadmap && <WeeklyInsight />}

      {!roadmap && (
        <EmptyState
          icon={Target}
          title={hasResults ? t('Yo‘l xaritasi hali tuzilmagan') : t('Reja uchun kasb testi kerak')}
          description={
            hasResults
              ? t('Test natijangiz va top kasb kartasi asosida bosqichlar, fanlar va hujjat muddatlari tuziladi. Bir tugma bilan boshlang.')
              : t('Reja uchun avval kasb testini yakunlang.')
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
          <div className="clay clay-flat rounded-4xl bg-white p-5 sm:p-6">
            <div className="flex gap-3 overflow-x-auto pb-1">
              {stages.map((stage, i) => {
                const pct = stageProgress(stage);
                const phase = stagePhases[i];
                const startsOn = phase === 'upcoming' ? stage.timeframe?.split('/')[0] : null;
                const barCls =
                  phase === 'done'
                    ? 'bg-emerald-500'
                    : phase === 'upcoming'
                      ? 'bg-keleshek-border'
                      : 'bg-keleshek-purple-dark';
                return (
                  <button
                    key={stage.id}
                    type="button"
                    onClick={() => setPickedIndex(i)}
                    className={`min-w-[190px] flex-1 rounded-3xl border p-4 text-left transition-colors ${
                      i === activeIndex
                        ? 'border-keleshek-purple-dark bg-white'
                        : 'border-keleshek-border bg-keleshek-surface hover:bg-white'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${
                          phase === 'done'
                            ? 'bg-emerald-500 text-white'
                            : phase === 'active'
                              ? 'bg-keleshek-purple-dark text-white'
                              : phase === 'past'
                                ? 'bg-amber-100 text-amber-700'
                                : 'border border-dashed border-keleshek-border text-keleshek-muted'
                        }`}
                      >
                        {phase === 'done' ? <Check size={14} /> : i + 1}
                      </span>
                      <span className="text-xs font-semibold text-keleshek-muted">{stageWindow(stage.timeframe)}</span>
                    </div>
                    <p className="mt-2.5 text-sm font-semibold text-keleshek-ink">{t(stage.title)}</p>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-keleshek-surface">
                      <div
                        className={`h-full rounded-full ${barCls}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <p className="mt-1.5 text-xs text-keleshek-muted">
                      {startsOn
                        ? t('Boshlanadi: {date}', { date: formatDate(startsOn) })
                        : `${formatNumber(pct)}% · ${t('{done}/{total} vazifa', {
                            done: stage.tasks.filter(task => task.isCompleted).length,
                            total: stage.tasks.length,
                          })}`}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-5 xl:grid-cols-[1.1fr_0.9fr]">
            {/* Tanlangan bosqich vazifalari */}
            <div className="clay clay-flat min-w-0 rounded-4xl bg-white p-6">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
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
                <p className="mt-5 rounded-2xl border border-dashed border-keleshek-border bg-keleshek-surface px-4 py-6 text-center text-sm text-keleshek-muted">
                  {t('Bu bosqichda vazifa yo‘q.')}
                </p>
              ) : (
                <ul className="mt-5 space-y-2.5">
                  {active.tasks.map(task => {
                    const phase = dayPhase(task.dueDate, today);
                    const locked = phase === 'planned' && !task.isCompleted;
                    const rowCls = `flex w-full items-start gap-3 rounded-2xl px-4 py-3 text-left transition ${
                      locked ? 'border border-dashed border-keleshek-border bg-white' : 'border border-transparent bg-keleshek-surface hover:border-keleshek-purple/30 hover:bg-keleshek-purple-glow'
                    }`;
                    const body = (
                      <>
                        <span
                          className={`mt-0.5 shrink-0 ${
                            task.isCompleted
                              ? 'text-emerald-500'
                              : phase === 'late'
                                ? 'text-amber-500'
                                : locked
                                  ? 'text-keleshek-muted'
                                  : 'text-keleshek-purple-dark'
                          }`}
                        >
                          {task.isCompleted ? <Check size={17} /> : <Circle size={17} />}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span
                            className={`block text-sm ${
                              task.isCompleted
                                ? 'text-keleshek-muted line-through'
                                : locked
                                  ? 'text-keleshek-muted'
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
                            <span className="rounded-full border border-keleshek-border bg-white px-2 py-0.5 font-semibold">
                              {t(TASK_TYPE_LABEL[task.taskType] ?? task.taskType)}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 ${
                                phase === 'late' && !task.isCompleted ? 'font-semibold text-amber-600' : ''
                              }`}
                            >
                              <CalendarDays size={11} />
                              {dayLabel(task.dueDate)}
                            </span>
                          </span>
                        </span>
                      </>
                    );
                    return (
                      <li key={task.id}>
                        {locked ? (
                          <div className={rowCls}>{body}</div>
                        ) : (
                          <button type="button" onClick={() => void toggleTask(task.id)} className={rowCls}>
                            {body}
                          </button>
                        )}
                      </li>
                    );
                  })}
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

            <div className="min-w-0 space-y-5">
              {/* Umumiy holat */}
              <div className="clay clay-flat rounded-4xl bg-white p-6">
                <h2 className="font-display text-lg font-bold text-keleshek-ink">
                  {t('Umumiy reja ({count} bosqich)', { count: stages.length })}
                </h2>
                <div className="mt-4 space-y-3">
                  {stages.map((stage, i) => {
                    const pct = stageProgress(stage);
                    return (
                      <div key={stage.id} className="flex items-center gap-3">
                        <span className="w-6 shrink-0 text-xs font-semibold text-keleshek-muted">{i + 1}</span>
                        {/* Kenglik tar qilib berilmaydi: 390px da mini-chiziq nomni
                            97px ga qisib «Tiykarǵı pánderdi…» qilib tashlardi.
                            Kichik ekranda foiz yetarli — chiziq o'sha yerda yashirinadi. */}
                        <span className="min-w-0 flex-1 truncate text-sm text-keleshek-ink">{t(stage.title)}</span>
                        <div className="hidden h-1.5 w-24 shrink-0 overflow-hidden rounded-full bg-keleshek-border sm:block">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${pct}%` }}
                            transition={{ duration: 0.8, ease: 'easeOut' }}
                            className="h-full rounded-full bg-keleshek-purple-dark"
                          />
                        </div>
                        <span className="w-10 shrink-0 text-right text-xs font-bold tabular-nums text-keleshek-purple-dark">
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
              <div className="clay clay-flat rounded-4xl bg-white p-6">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-keleshek-muted">
                  <Target size={14} className="text-keleshek-purple-dark" />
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
                      <div className="rounded-2xl border border-keleshek-border bg-keleshek-surface py-3">
                        <p className="font-display text-lg font-bold text-keleshek-purple-dark">
                          {salaryRangeLabel(goalCareer.salary)}
                        </p>
                        <p className="text-xs text-keleshek-muted">{t('baza')}</p>
                      </div>
                      <div className="rounded-2xl border border-keleshek-border bg-keleshek-surface py-3">
                        <p className="font-display text-lg font-bold text-keleshek-purple-dark">
                          {demandText(goalCareer.demand)}
                        </p>
                        <p className="text-xs text-keleshek-muted">{t('bozor talabi')}</p>
                      </div>
                      <div className="rounded-2xl border border-keleshek-border bg-keleshek-surface py-3">
                        <p className="font-display text-lg font-bold text-keleshek-purple-dark">
                          {formatNumber(goalCareer.universities.length)}
                        </p>
                        <p className="text-xs text-keleshek-muted">{t("bog'langan OTM")}</p>
                      </div>
                    </div>
                  </>
                ) : (
                  <p className="mt-2 text-sm text-keleshek-muted">
                    {t('Bu kasb uchun maʼlumot kiritilmagan.')}
                  </p>
                )}
                {roadmap.goalCareerSlug && (
                  <Link
                    to={`${ROUTES.careers}/${roadmap.goalCareerSlug}`}
                    className="btn-k mt-4 flex items-center justify-center gap-2 rounded-2xl border border-keleshek-border py-3 text-sm font-semibold text-keleshek-ink hover:bg-keleshek-purple-glow"
                  >
                    {t('Kasb kartasini ochish')} <ArrowRight size={15} />
                  </Link>
                )}
              </div>

              {/* Kasbni almashtirish */}
              {results && results.length > 1 && (
                <div className="clay clay-flat rounded-4xl bg-white p-6">
                  <h3 className="font-display text-base font-bold text-keleshek-ink">
                    {t('Boshqa kasb uchun reja')}
                  </h3>
                  <p className="mt-1 text-xs text-keleshek-muted">
                    {canGenerate
                      ? t("Testdagi top-3 moslik. Tanlansa, joriy reja o'rniga yangisi tuziladi.")
                      : t("Yangi reja tuzish Premium tarifda ochiladi — joriy rejangiz ishlayveradi.")}
                  </p>
                  <div className="mt-4 space-y-2">
                    {results.slice(0, 3).map((m, i) => (
                      <button
                        key={m.career.slug}
                        type="button"
                        disabled={generating || !canGenerate || m.career.slug === roadmap.goalCareerSlug}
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

          {/* Haftalik reja + seriya/nishonlar */}
          <div className="grid gap-5 xl:grid-cols-2">
            <WeeklyPlan tasks={tasksAll} startsOn={roadmap.startsOn} />
            <StudyProgress tasks={tasksAll} />
          </div>

          {/* Taqvim — vazifa muddatlaridan */}
          {timeline.length > 0 && (
            <div className="clay clay-flat rounded-4xl bg-white p-6">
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
                      m.phase === 'now'
                        ? 'border-keleshek-purple-dark bg-white'
                        : m.phase === 'past'
                          ? 'border-keleshek-border bg-keleshek-surface'
                          : 'border-dashed border-keleshek-border bg-white'
                    }`}
                  >
                    <p
                      className={`text-xs font-bold uppercase tracking-wider ${
                        m.phase === 'now' ? 'text-keleshek-purple-dark' : 'text-keleshek-muted'
                      }`}
                    >
                      {monthYearLabel(m.start)}
                    </p>
                    {m.phase === 'next' ? (
                      <p className="mt-2 text-sm text-keleshek-muted">
                        {t('{count} vazifa', { count: m.total })}
                      </p>
                    ) : m.phase === 'past' ? (
                      <p className="mt-2 text-sm text-keleshek-ink">
                        {t('{done}/{total} vazifa bajarildi', { done: m.done, total: m.total })}
                      </p>
                    ) : (
                      <>
                        <ul className="mt-2 space-y-1.5">
                          {m.reached.map(item => (
                            <li key={item} className="text-sm leading-snug text-keleshek-ink">
                              {t(item)}
                            </li>
                          ))}
                        </ul>
                        {m.planned > 0 && (
                          <p className="mt-2 text-xs text-keleshek-muted">
                            {t('Oyning keyingi kunlarida: {count}', { count: m.planned })}
                          </p>
                        )}
                        <span className="mt-2 inline-block rounded-full border border-keleshek-purple/20 bg-keleshek-purple-glow px-2.5 py-1 text-xs font-semibold text-keleshek-purple-dark">
                          {t('Shu oy')}
                        </span>
                      </>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Keyingi qadam — sanasi kelgan vazifa; kelgusi sana faqat e'lon qilinadi */}
          {focusTask && (
            <div className="clay clay-flat clay-tint rounded-4xl p-6 sm:p-7">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="max-w-xl">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-keleshek-purple-dark">
                    <Sparkles size={14} />
                    {nextTask ? t('Keyingi qadam') : t('Birinchi qadam')}
                  </div>
                  <p className="mt-2.5 font-display text-lg font-bold leading-snug text-keleshek-ink">{t(focusTask.title)}</p>
                  <p className="mt-2 flex items-start gap-2 text-sm text-keleshek-ink">
                    <CalendarDays size={16} className="mt-0.5 shrink-0 text-keleshek-purple-dark" />
                    {nextTask
                      ? t('Muddat: {date} · {done}/{total} vazifa bajarilgan', {
                          date: dayLabel(nextTask.dueDate),
                          done: doneCount,
                          total: tasksAll.length,
                        })
                      : t('Sanasi: {date} · {days} kundan so‘ng boshlanadi', {
                          date: dayLabel(nextPlanned?.dueDate ?? null),
                          days: formatNumber((dayNumber(nextPlanned?.dueDate) ?? today) - today),
                        })}
                  </p>
                  {nextTask && nextPlanned && (
                    <p className="mt-1.5 text-sm text-keleshek-muted">
                      {t('Navbatda: {title} — {date}', {
                        title: t(nextPlanned.title),
                        date: dayLabel(nextPlanned.dueDate),
                      })}
                    </p>
                  )}
                </div>
                <Link
                  to={ROUTES.mentor}
                  className="btn-k btn-primary flex shrink-0 items-center justify-center gap-1.5 rounded-2xl px-5 py-3 text-sm font-semibold text-white"
                >
                  {t('Mentor bilan muhokama')} <ArrowRight size={15} />
                </Link>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
