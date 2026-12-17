/**
 * Kunlik panel — «bugun nima qildim».
 *
 * Kun va vazifalar `study_stats()` / `roadmap_tasks` sanalaridan keladi,
 * interfeys hech qanday raqamni uydirmaydi: hisob bo'sh bo'lsa «bugun
 * o'qish kunisi» degan holat ham ochiq ko'rsatiladi. Kechikkan vazifalar
 * `roadmap_rebalance()` orqali keyingi o'qish kunlariga tarqaladi.
 */
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  BookOpen,
  CalendarOff,
  Check,
  Clock,
  MessageSquare,
  Play,
  RefreshCw,
  Target,
} from 'lucide-react';
import { useT } from '../../i18n/hooks';
import { formatDate, formatDayMonth } from '../../i18n';
import { ROUTES } from '../../config/routes';
import { loadCourseById, type CatalogCourse } from '../../lib/courseCatalog';
import { nextLessonTarget, type LessonTarget } from '../../lib/roadmapMaterials';
import { dayPhase } from '../../lib/roadmapView';
import { isStudyDay, studyWeekdays, tasksOnDay, weekdayOf } from '../../lib/studySchedule';
import { minutesLeftToday } from '../../lib/studyStats';
import { EMPTY_PREFERENCES, todayIso, useRoadmapStore, type RoadmapTask } from '../../stores/roadmapStore';
import { completedLessonIds, useLearningStore } from '../../stores/learningStore';

interface Props {
  tasks: RoadmapTask[];
  /** Reja boshlanishi — o'qish kunlari shu kundan siljiydi. */
  startsOn: string | null;
  overallProgress: number;
  doneCount: number;
}

/** Vazifa kursga ulangan bo'lsa — shu kursdagi keyingi dars. */
export type MaterialMap = Record<
  string,
  | {
      target: LessonTarget | null;
      done: number;
      total: number;
      /** Yozilgan o'quvchi butun ro'yxatni ko'radi — san belgisi shundagina halol. */
      countable: boolean;
    }
  | undefined
>;

function useMaterials(tasks: RoadmapTask[]): MaterialMap {
  const lessons = useLearningStore(s => s.lessons);
  const enrollments = useLearningStore(s => s.enrollments);
  const hydrate = useLearningStore(s => s.hydrate);
  const [courses, setCourses] = useState<Record<string, CatalogCourse>>({});
  const ids = useMemo(
    () => [...new Set(tasks.filter(x => x.refTable === 'courses' && x.refId).map(x => x.refId!))],
    [tasks],
  );

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  useEffect(() => {
    const missing = ids.filter(id => !courses[id]);
    if (missing.length === 0) return;
    let alive = true;
    void Promise.all(missing.map(async id => ({ id, course: (await loadCourseById(id)).course }))).then(rows => {
      if (!alive) return;
      setCourses(prev => {
        const next = { ...prev };
        rows.forEach(r => {
          if (r.course) next[r.id] = r.course;
        });
        return next;
      });
    });
    return () => {
      alive = false;
    };
  }, [ids, courses]);

  return useMemo(() => {
    const out: MaterialMap = {};
    ids.forEach(id => {
      const course = courses[id];
      if (!course) return;
      const enrolled = enrollments.some(e => e.courseId === id);
      const doneIds = new Set(completedLessonIds(lessons, id));
      const total = course.modules.reduce((n, m) => n + m.lessons.length, 0);
      const done = course.modules.reduce(
        (n, m) => n + m.lessons.filter(l => doneIds.has(l.id)).length,
        0,
      );
      out[id] = { target: nextLessonTarget(course, doneIds), done, total, countable: enrolled && total > 0 };
    });
    return out;
  }, [ids, courses, lessons, enrollments]);
}


function DayHead({ iso }: { iso: string }) {
  const t = useT();
  const d = new Date(`${iso}T00:00:00`);
  const sameAsToday = iso === new Date().toISOString().slice(0, 10);
  return (
    <div className="flex items-baseline gap-2">
      <span className="font-display text-2xl font-extrabold leading-none text-keleshek-ink">
        {Number.isNaN(d.getTime()) ? iso : String(d.getDate()).padStart(2, '0')}
      </span>
      <span className="text-sm font-semibold text-keleshek-muted">
        {formatDate(iso)}
        {sameAsToday ? ` · ${t('bugun')}` : ''}
      </span>
    </div>
  );
}

export default function TodayPanel({ tasks, startsOn, overallProgress, doneCount }: Props) {
  const t = useT();
  const stats = useRoadmapStore(s => s.stats);
  const prefs = useRoadmapStore(s => s.preferences) ?? EMPTY_PREFERENCES;
  const toggleTask = useRoadmapStore(s => s.toggleTask);
  const startTask = useRoadmapStore(s => s.startTask);
  const rebalance = useRoadmapStore(s => s.rebalance);
  const rebalancing = useRoadmapStore(s => s.rebalancing);
  const lastRebalance = useRoadmapStore(s => s.lastRebalance);
  const setRestDay = useRoadmapStore(s => s.setRestDay);
  const dismissNotice = useRoadmapStore(s => s.dismissNotice);
  const logMaterialOpen = useRoadmapStore(s => s.logMaterialOpen);
  const materials = useMaterials(tasks);
  const [showAll, setShowAll] = useState(false);

  const day = todayIso(stats);
  const today = useMemo(() => {
    const n = new Date(`${day}T00:00:00Z`);
    return Number.isNaN(n.getTime()) ? 0 : Math.round(n.getTime() / 86_400_000);
  }, [day]);

  const plan = useMemo(() => tasksOnDay(tasks, day), [tasks, day]);
  /** Bugun o'quvchi tanlagan haftalik ritmda tushadimi? (reja boshlanishi — anchor). */
  const weekdays = useMemo(
    () => studyWeekdays(prefs.daysPerWeek ?? 5, weekdayOf(startsOn ?? day) ?? 0),
    [prefs.daysPerWeek, startsOn, day],
  );
  const inCadence = isStudyDay(day, weekdays);
  const late = useMemo(
    () => tasks.filter(task => !task.isCompleted && dayPhase(task.dueDate, today) === 'late'),
    [tasks, today],
  );
  const upcoming = useMemo(
    () =>
      tasks
        .filter(task => !task.isCompleted && task.dueDate && task.dueDate > day)
        .sort((a, b) => String(a.dueDate).localeCompare(String(b.dueDate))),
    [tasks, day],
  );

  const dailyBudget = prefs.dailyMinutes ?? 0;
  const doneToday = plan.list.filter(task => task.isCompleted).length;
  const dayDone = stats?.todayDone ?? doneToday;
  const dayTotal = stats?.todayTasks ?? plan.list.length;
  const leftMinutes = stats ? minutesLeftToday(stats) : plan.minutesLeft;
  const dayPct = dayTotal > 0 ? Math.round((100 * dayDone) / dayTotal) : 0;
  const nextTask = plan.list.find(task => !task.isCompleted) ?? upcoming[0] ?? null;
  /** Budjetdan katta ro'yxat darhol ko'rsatilmaydi — «yana» tugmasi bilan ochiladi. */
  const visible = showAll ? plan.list : plan.list.slice(0, 4);

  return (
    <section className="clay clay-flat rounded-4xl bg-white p-6 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <DayHead iso={day} />
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setRestDay(day, !(stats?.days.find(d => d.day === day)?.rest ?? false))}
            className="inline-flex items-center gap-1.5 rounded-xl border border-keleshek-border bg-white px-3 py-2 text-xs font-semibold text-keleshek-muted transition-colors hover:border-keleshek-purple/60 hover:text-keleshek-purple-dark"
          >
            <CalendarOff size={13} />
            {stats?.days.find(d => d.day === day)?.rest ? t('Dam kunini bekor qilish') : t('Bugun dam olish kunisi')}
          </button>
        </div>
      </div>

      {/* Kun maqsadi — raqamlar jadval va vazifalardan. */}
      <p className="mt-2 text-sm leading-relaxed text-keleshek-muted">
        {dayTotal === 0
          ? inCadence
            ? t('Bugun o\'qish kunisi, lekin rejada vazifa qolmagan — keyingi qadamni pastda ko\'ring.')
            : t('Bugun o\'qish kunisi emas — vazifalar keyingi rejadagi kunlarga mo\'ljallangan.')
          : t('Bugun {count} vazifa · {minutes} daqiqa · {done} bajarildi', {
              count: dayTotal,
              minutes: stats?.todayMinutesPlanned ?? plan.list.reduce((n, x) => n + x.minutes, 0),
              done: dayDone,
            })}
      </p>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        {[
          { label: t('Kunlik bajarilish'), value: `${dayPct}%`, note: t('{done}/{total} vazifa', { done: dayDone, total: dayTotal }) },
          { label: t('Qolgan vaqt'), value: leftMinutes ? `${leftMinutes} daq` : t('tamom'), note: t('budjet {minutes} daqiqa', { minutes: dailyBudget || leftMinutes }) },
          { label: t('Umumiy reja'), value: `${overallProgress}%`, note: t('{done}/{total} vazifa', { done: doneCount, total: tasks.length }) },
        ].map(box => (
          <div key={box.label} className="rounded-3xl border border-keleshek-border bg-keleshek-surface px-4 py-3">
            <p className="text-xs font-semibold text-keleshek-muted">{box.label}</p>
            <p className="mt-1 font-display text-xl font-bold text-keleshek-ink">{box.value}</p>
            <p className="text-[11px] text-keleshek-muted">{box.note}</p>
          </div>
        ))}
      </div>

      <div className="mt-4 h-2 overflow-hidden rounded-full bg-keleshek-purple-glow" role="progressbar" aria-valuenow={dayPct} aria-valuemin={0} aria-valuemax={100}>
        <div
          className="h-full rounded-full bg-keleshek-purple transition-[width] duration-500"
          style={{ width: `${Math.max(dayPct, dayDone ? 6 : 0)}%` }}
        />
      </div>

      {late.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3">
          <AlertTriangle size={16} className="shrink-0 text-amber-600" />
          <p className="flex-1 text-[13px] font-medium leading-relaxed text-amber-900">
            {t('{count} vazifa muddati o\'tgan. Bir kunga yig\'ilib qolmasligi uchun keyingi o\'qish kunlariga taqsimlaymiz.', {
              count: late.length,
            })}
          </p>
          <button
            type="button"
            disabled={rebalancing}
            onClick={async () => {
              await rebalance();
              setShowAll(false);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-bold text-white transition-colors hover:bg-amber-700 disabled:opacity-60"
          >
            <RefreshCw size={13} className={rebalancing ? 'animate-spin' : ''} />
            {rebalancing ? t('Taqsimlanmoqda…') : t('Qayta taqsimlash')}
          </button>
        </div>
      )}

      {lastRebalance && lastRebalance.moved > 0 && (
        <div className="mt-3 flex items-start justify-between gap-3 rounded-2xl border border-keleshek-purple/25 bg-keleshek-purple-glow/70 px-4 py-3">
          <p className="text-[13px] leading-relaxed text-keleshek-purple-dark">
            {t('Kechikkan vazifalarni keyingi o\'qish kunlariga joyladik: {count} ta yangi sanaga o\'tdi.', {
              count: lastRebalance.moved,
            })}
          </p>
          <button type="button" onClick={dismissNotice} className="shrink-0 text-xs font-bold text-keleshek-purple-dark underline">
            {t('Yashirish')}
          </button>
        </div>
      )}

      <ul className="mt-5 space-y-2.5">
        {visible.map(task => (
          <TaskRow
            key={task.id}
            task={task}
            material={task.refTable === 'courses' && task.refId ? materials[task.refId] : undefined}
            onStart={() => startTask(task.id)}
            onToggle={() => toggleTask(task.id)}
            onOpenMaterial={() => logMaterialOpen(task)}
          />
        ))}
        {plan.list.length === 0 && (
          <li className="rounded-2xl border border-dashed border-keleshek-border px-4 py-6 text-center text-sm text-keleshek-muted">
            {t('Bugunga vazifa yo\'q. Keyingi qadam:')}{' '}
            {nextTask ? (
              <span className="font-semibold text-keleshek-ink">
                {nextTask.title} · {formatDayMonth(new Date(`${nextTask.dueDate}T00:00:00`))}
              </span>
            ) : (
              t('reja bo\'sh')
            )}
          </li>
        )}
      </ul>

      {plan.list.length > visible.length && (
        <button
          type="button"
          onClick={() => setShowAll(true)}
          className="mt-3 text-xs font-bold text-keleshek-purple-dark underline underline-offset-4"
        >
          {t('Yana {count} vazifa ko\'rsatish', { count: plan.list.length - visible.length })}
        </button>
      )}

      {plan.list.length > 0 && (
        <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-keleshek-border pt-4">
          {nextTask && (
            <p className="flex-1 text-[13px] font-medium text-keleshek-muted">
              {t('Keyingi qadam:')} <span className="font-bold text-keleshek-ink">{nextTask.title}</span>
            </p>
          )}
          <Link
            to={`${ROUTES.mentor}?from=roadmap`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-keleshek-purple/40 bg-white px-3.5 py-2 text-xs font-bold text-keleshek-purple-dark transition-colors hover:bg-keleshek-purple-glow"
          >
            <MessageSquare size={13} /> {t('AI mentordan so\'rash')}
          </Link>
        </div>
      )}
    </section>
  );
}

function TaskRow({
  task,
  material,
  onStart,
  onToggle,
  onOpenMaterial,
}: {
  task: RoadmapTask;
  material: MaterialMap[string];
  onStart: () => void;
  onToggle: () => void;
  onOpenMaterial: () => void;
}) {
  const t = useT();
  const target = material?.target ?? null;
  const total = material?.total ?? 0;
  const done = material?.done ?? 0;
  const countable = material?.countable ?? false;
  /** «Tugagan» — yozilgan o'quvchi `lesson_progress`da barcha darsni belgilagan. */
  const finished = countable && done >= total;
  const linkTo = `${ROUTES.courses}/${task.refId}${target ? `?lesson=${target.lessonId}` : ''}`;
  return (
    <li
      className={`flex flex-wrap items-start gap-3 rounded-2xl border px-4 py-3.5 transition-colors ${
        task.isCompleted ? 'border-keleshek-purple/20 bg-keleshek-purple-glow/45' : 'border-keleshek-border bg-white'
      }`}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-pressed={task.isCompleted}
        aria-label={task.isCompleted ? t('Bajarilmagan deb belgilash') : t('Bajarildi deb belgilash')}
        className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
          task.isCompleted
            ? 'border-keleshek-purple bg-keleshek-purple text-white'
            : 'border-keleshek-border text-transparent hover:border-keleshek-purple'
        }`}
      >
        <Check size={13} strokeWidth={3} />
      </button>
      <div className="min-w-0 flex-1">
        <p className={`text-sm font-semibold leading-snug ${task.isCompleted ? 'text-keleshek-muted line-through' : 'text-keleshek-ink'}`}>
          {task.title}
        </p>
        {task.description && (
          <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-keleshek-muted">{task.description}</p>
        )}
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] font-semibold text-keleshek-muted">
          <span className="inline-flex items-center gap-1">
            <Clock size={12} /> {t('{minutes} daqiqa', { minutes: task.minutes })}
          </span>
          {task.startedAt && !task.isCompleted && (
            <span className="inline-flex items-center gap-1 text-keleshek-purple-dark">
              <Play size={11} /> {t('boshlangan')}
            </span>
          )}
          {task.refTable === 'courses' && task.refId && (
            <Link
              to={linkTo}
              onClick={onOpenMaterial}
              className="inline-flex items-center gap-1 text-keleshek-purple-dark hover:underline"
            >
              <BookOpen size={12} />
              {finished
                ? t('Kursni qayta ko‘rish')
                : target
                  ? t('Darsni ochish: «{title}»', { title: target.title })
                  : t('Materialni ochish')}
              {countable && (
                <span className="font-bold text-keleshek-muted">
                  {done}/{total}
                </span>
              )}
            </Link>
          )}
          {task.week != null && (
            <span className="inline-flex items-center gap-1">
              <Target size={12} /> {t('{week}-hafta', { week: task.week })}
            </span>
          )}
        </div>
      </div>
      {!task.isCompleted && !task.startedAt && (
        <button
          type="button"
          onClick={onStart}
          className="inline-flex items-center gap-1.5 rounded-xl border border-keleshek-purple/40 bg-white px-3 py-2 text-xs font-bold text-keleshek-purple-dark transition-colors hover:bg-keleshek-purple-glow"
        >
          <Play size={12} /> {t('Boshlash')}
        </button>
      )}
      {!task.isCompleted && task.startedAt && (
        <button
          type="button"
          onClick={onToggle}
          className="btn-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-white"
        >
          <Check size={13} /> {t('Bajarildi')}
        </button>
      )}
    </li>
  );
}
