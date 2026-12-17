/**
 * Haftalik reja + progress/gamifikatsiya bloklari.
 *
 * Haftalar `roadmap_tasks.week_no` va reja boshlanish sanasidan, haftalik
 * hisob esa `study_stats()` dan olinadi. Hisob serverdan kelmasa (lokal rejim)
 * raqamlar vazifalarning o'zidan hisoblanadi — hech qayerda nol uydirilmaydi.
 * Seriya (streak) jazolovchi emas: dam olish kuni va rejadagi bo'sh kunlar
 * seriyani uzmaydi.
 */
import { useMemo } from 'react';
import { Award, CalendarRange, Flame, TrendingDown, TrendingUp } from 'lucide-react';
import { useT } from '../../i18n/hooks';
import { formatDayMonth, tr } from '../../i18n';
import { addIsoDays } from '../../lib/roadmapEngine';
import { weekNumberOf } from '../../lib/studySchedule';
import { dayProgress, weekDelta } from '../../lib/studyStats';
import { useRoadmapStore, type RoadmapTask } from '../../stores/roadmapStore';

function isoAdd(iso: string, days: number): string {
  return addIsoDays(iso, days);
}

/** Vazifalardan haftalar: `week` bo'lmasa muddat sanasi bo'yicha tiklanadi. */
function groupByWeek(tasks: RoadmapTask[], startsOn: string | null) {
  const buckets = new Map<number, RoadmapTask[]>();
  for (const task of tasks) {
    const week = task.week ?? (task.dueDate && startsOn ? weekNumberOf(startsOn, task.dueDate) : null);
    if (week === null) continue;
    const list = buckets.get(week) ?? [];
    list.push(task);
    buckets.set(week, list);
  }
  return [...buckets.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([week, list]) => ({
      week,
      tasks: list,
      minutes: list.reduce((n, t) => n + (t.minutes || 0), 0),
      done: list.filter(t => t.isCompleted).length,
    }));
}

export function WeeklyPlan({ tasks, startsOn }: { tasks: RoadmapTask[]; startsOn: string | null }) {
  const t = useT();
  const weeks = useMemo(() => groupByWeek(tasks, startsOn), [tasks, startsOn]);
  if (weeks.length === 0) return null;

  return (
    <section className="clay clay-flat rounded-4xl bg-white p-6 sm:p-7">
      <h2 className="flex items-center gap-2 font-display text-lg font-extrabold text-keleshek-ink">
        <CalendarRange size={17} className="text-keleshek-purple-dark" />
        {t('Haftalik reja')}
      </h2>
      <p className="mt-1 text-[13px] leading-relaxed text-keleshek-muted">
        {t('Vazifalar o\'qish kunlariga tekis bo\'linadi — bir kunda budjetdan ko\'p vazifa bo\'lmaydi.')}
      </p>
      <ol className="mt-4 space-y-2.5">
        {weeks.slice(0, 8).map(w => {
          const pct = w.tasks.length ? Math.round((100 * w.done) / w.tasks.length) : 0;
          const from = startsOn ? isoAdd(startsOn, (w.week - 1) * 7) : null;
          return (
            <li key={w.week} className="rounded-2xl border border-keleshek-border bg-keleshek-surface px-4 py-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-sm font-bold text-keleshek-ink">{t('{week}-hafta', { week: w.week })}</p>
                <p className="text-[11px] font-semibold text-keleshek-muted">
                  {from ? `${formatDayMonth(new Date(`${from}T00:00:00`))} · ` : ''}
                  {t('{done}/{total} vazifa · {minutes} daqiqa', {
                    done: w.done,
                    total: w.tasks.length,
                    minutes: w.minutes,
                  })}
                </p>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white">
                <div className="h-full rounded-full bg-keleshek-purple" style={{ width: `${pct}%` }} />
              </div>
            </li>
          );
        })}
      </ol>
      {weeks.length > 8 && (
        <p className="mt-3 text-[12px] text-keleshek-muted">
          {t('Davomi rejadagi bosqichlarda: {count} hafta qoldi', { count: weeks.length - 8 })}
        </p>
      )}
    </section>
  );
}

export function StudyProgress({ tasks }: { tasks: RoadmapTask[] }) {
  const t = useT();
  const stats = useRoadmapStore(s => s.stats);
  const streak = stats?.streak ?? null;
  const delta = weekDelta(stats);
  const pct = dayProgress(stats);
  const week = stats?.week ?? {
    done: tasks.filter(x => x.isCompleted).length,
    planned: tasks.length,
    minutes: tasks.filter(x => x.isCompleted).reduce((n, x) => n + (x.minutes || 0), 0),
    activeDays: new Set(tasks.filter(x => x.isCompleted && x.dueDate).map(x => x.dueDate)).size,
  };
  const badges = stats?.badges ?? [];
  const days = (stats?.days ?? []).slice(-14);

  return (
    <section className="clay clay-flat rounded-4xl bg-white p-6 sm:p-7">
      <h2 className="flex items-center gap-2 font-display text-lg font-extrabold text-keleshek-ink">
        <Flame size={17} className="text-keleshek-purple-dark" />
        {t('Progress va yutuqlar')}
      </h2>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="rounded-3xl border border-keleshek-border bg-keleshek-surface px-4 py-3.5">
          <p className="text-xs font-semibold text-keleshek-muted">{t('O\'qish seriyasi')}</p>
          <p className="mt-1 font-display text-2xl font-bold text-keleshek-ink">
            {streak ? `${streak.current} ${t('kun')}` : '—'}
          </p>
          <p className="text-[11px] text-keleshek-muted">
            {streak
              ? t('Rekord {best} kun · dam olish kunlari seriyani uzmaydi', { best: streak.best })
              : t('Seriya birinchi bajarilgan vazifadan boshlanadi.')}
          </p>
        </div>
        <div className="rounded-3xl border border-keleshek-border bg-keleshek-surface px-4 py-3.5">
          <p className="text-xs font-semibold text-keleshek-muted">{t('Shu hafta')}</p>
          <p className="mt-1 font-display text-2xl font-bold text-keleshek-ink">
            {week.done}
            <span className="ml-1.5 text-xs font-semibold text-keleshek-muted">
              {t('/ {planned} vazifa', { planned: week.planned })}
            </span>
          </p>
          <p
            className={`inline-flex items-center gap-1 text-[11px] font-semibold ${
              delta > 0 ? 'text-emerald-600' : delta < 0 ? 'text-keleshek-muted' : 'text-keleshek-muted'
            }`}
          >
            {delta > 0 ? <TrendingUp size={12} /> : delta < 0 ? <TrendingDown size={12} /> : null}
            {delta === 0 ? t('O\'tgan hafta bilan bir xil') : t('O\'tgan haftaga nisbatan {delta} ta', { delta: delta > 0 ? `+${delta}` : delta })}
          </p>
        </div>
      </div>

      {/* Oxirgi 14 kun — faqat haqiqiy yozuv bor kunlar ranglanadi. */}
      {days.length > 0 && (
        <div className="mt-4">
          <p className="text-xs font-semibold text-keleshek-muted">{t('Oxirgi 14 kun')}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {days.map(d => (
              <span
                key={d.day}
                title={`${d.day} · ${d.done} ${tr('vazifa')}`}
                className={`h-7 w-7 rounded-lg border text-center text-[10px] font-bold leading-7 ${
                  d.rest
                    ? 'border-keleshek-purple/30 bg-keleshek-purple-glow text-keleshek-purple-dark'
                    : d.done > 0
                      ? 'border-transparent bg-keleshek-purple text-white'
                      : 'border-keleshek-border bg-white text-keleshek-muted'
                }`}
              >
                {Number(d.day.slice(8))}
              </span>
            ))}
          </div>
        </div>
      )}

      {stats && (
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {[
            { label: t('Bajarilgan vazifalar'), value: `${stats.tasksDone}/${stats.tasksTotal}` },
            { label: t('Oy natijasi'), value: `${stats.month.done} · ${t('{weeks} hafta', { weeks: stats.month.weeks })}` },
            { label: t('Kunlik bajarilish'), value: `${pct}%` },
          ].map(box => (
            <div key={box.label} className="rounded-2xl border border-keleshek-border px-4 py-3">
              <p className="text-[11px] font-semibold text-keleshek-muted">{box.label}</p>
              <p className="mt-0.5 font-display text-lg font-bold text-keleshek-ink">{box.value}</p>
            </div>
          ))}
        </div>
      )}

      <div className="mt-5">
        <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-keleshek-muted">
          <Award size={13} /> {t('Yutuqlar')}
        </p>
        {badges.length === 0 ? (
          <p className="mt-2 text-[13px] leading-relaxed text-keleshek-muted">{t('Birinchi bosqichni yakunlasangiz birinchi nishonni olasiz.')}</p>
        ) : (
          <ul className="mt-3 flex flex-wrap gap-2">
            {badges.map(b => (
              <li
                key={b.code}
                title={b.note ? t(b.note) : undefined}
                className="rounded-2xl border border-keleshek-purple/25 bg-keleshek-purple-glow px-3.5 py-2"
              >
                <p className="text-xs font-bold text-keleshek-purple-dark">{t(b.title)}</p>
                {b.note && <p className="mt-0.5 max-w-[220px] text-[11px] leading-snug text-keleshek-muted">{t(b.note)}</p>}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
