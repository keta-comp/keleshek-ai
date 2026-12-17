/**
 * Oylik hisobot kartochkasi.
 *
 * Raqamlar faqat `study_day_stats`, `lesson_progress` va `user_achievements`
 * yozuvlaridan yig'iladi (qarang src/lib/monthReport.ts). So'rov javob
 * bermasa kartocha «0» ko'rsatmaydi — xato ochiq aytiladi, chunki bo'sh
 * hisob bilan nolga tushgan hisob bir-biridan farq qiladi.
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flame,
} from 'lucide-react';
import { useT } from '../../i18n/hooks';
import { formatDayMonth, formatMonth } from '../../i18n/format';
import { ROUTES } from '../../config/routes';
import { clampMonthKey, fromIso, loadMonthReport, shiftMonth, type MonthReport } from '../../lib/monthReport';
import { todayIso } from '../../stores/roadmapStore';

interface Props {
  userId: string | null | undefined;
}

export default function MonthReportCard({ userId }: Props) {
  const t = useT();
  const nowKey = fromIso(todayIso(null));
  const [month, setMonth] = useState(nowKey);
  const [report, setReport] = useState<MonthReport | null>(null);
  const [pending, setPending] = useState(true);

  useEffect(() => {
    if (!userId) {
      setPending(false);
      return;
    }
    let alive = true;
    setPending(true);
    void loadMonthReport({ userId, month }).then(next => {
      if (!alive) return;
      setReport(next);
      setPending(false);
    });
    return () => {
      alive = false;
    };
  }, [userId, month]);

  const empty =
    !!report &&
    report.loaded &&
    report.tasksDone === 0 &&
    report.minutes === 0 &&
    report.lessonsMarked === 0 &&
    report.badges.length === 0;

  const maxMinutes = Math.max(1, ...(report?.daily ?? []).map(d => d.minutes));

  const boxes = [
    { icon: CheckCircle2, label: t('Bajarilgan vazifalar'), value: `${report?.tasksDone ?? 0}` },
    { icon: Clock, label: t('O\'qish vaqti'), value: t('{minutes} daqiqa', { minutes: report?.minutes ?? 0 }) },
    { icon: BookOpen, label: t('Belgilangan darslar'), value: `${report?.lessonsMarked ?? 0}` },
    { icon: CalendarDays, label: t('Faol kunlar'), value: `${report?.studyDays ?? 0}` },
  ];

  return (
    <section className="clay clay-flat rounded-4xl bg-white p-6 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-keleshek-ink">
            <Flame size={17} className="text-keleshek-purple-dark" />
            {t('Oylik hisobot')}
          </h2>
          <span className="rounded-full border border-keleshek-purple/25 bg-keleshek-purple-glow px-3 py-1 text-xs font-bold text-keleshek-purple-dark">
            {formatMonth(`${month}-01T00:00:00`)}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setMonth(m => shiftMonth(m, -1))}
            aria-label={t('Oldingi oy')}
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-keleshek-border text-keleshek-muted transition-colors hover:border-keleshek-purple hover:text-keleshek-purple-dark"
          >
            <ChevronLeft size={15} />
          </button>
          <button
            type="button"
            disabled={month >= nowKey}
            onClick={() => setMonth(m => clampMonthKey(shiftMonth(m, 1)))}
            aria-label={t('Keyingi oy')}
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-keleshek-border text-keleshek-muted transition-colors hover:border-keleshek-purple hover:text-keleshek-purple-dark disabled:opacity-40 disabled:hover:border-keleshek-border disabled:hover:text-keleshek-muted"
          >
            <ChevronRight size={15} />
          </button>
        </div>
      </div>

      {pending && !report && (
        <div className="mt-5 grid gap-3 sm:grid-cols-4" aria-hidden>
          {[0, 1, 2, 3].map(i => (
            <div key={i} className="h-[78px] animate-pulse rounded-3xl bg-keleshek-purple-glow" />
          ))}
        </div>
      )}

      {!pending && report?.error && (
        <p className="mt-4 rounded-2xl border border-dashed border-keleshek-border px-4 py-3 text-[13px] leading-relaxed text-keleshek-muted">
          {t('Hisobni yuklab bo\'lmadi: {detail}', { detail: report.error })}
        </p>
      )}

      {report && !report.error && (
        <>
          <div className="mt-5 grid gap-3 sm:grid-cols-4">
            {boxes.map(box => (
              <div key={box.label} className="rounded-3xl border border-keleshek-border bg-keleshek-surface px-4 py-3">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-keleshek-muted">
                  <box.icon size={13} className="text-keleshek-purple-dark" /> {box.label}
                </p>
                <p className="mt-1 font-display text-xl font-bold text-keleshek-ink">{box.value}</p>
              </div>
            ))}
          </div>

          {report.daily.length > 0 && (
            <div className="mt-4">
              <div className="flex flex-wrap items-end gap-1" aria-hidden>
                {report.daily.map(d => (
                  <span
                    key={d.day}
                    title={`${formatDayMonth(d.day)} · ${t('{minutes} daqiqa', { minutes: d.minutes })}`}
                    className="w-2.5 rounded-t bg-keleshek-purple/70"
                    style={{ height: `${8 + Math.round((d.minutes / Math.max(1, maxMinutes)) * 30)}px` }}
                  />
                ))}
              </div>
              <p className="mt-2 text-[11px] text-keleshek-muted">
                {t('Har bir ustun — o\'sha kundagi daqiqa: {count} faol kun', { count: report.daily.length })}
              </p>
            </div>
          )}

          {empty ? (
            <p className="mt-4 text-[13px] leading-relaxed text-keleshek-muted">
              {report.isCurrent
                ? t('Bu oyda hali yozuv yo\'q — birinchi vazifani belgilang, hisob shundan boshlanadi.')
                : t('Bu oyda o\'qish yozuvi qolmagan.')}
            </p>
          ) : (
            <>
              <p className="mt-4 text-[13px] leading-relaxed text-keleshek-muted">
                {t('O\'tgan oy: {tasks} vazifa · {minutes} daqiqa', {
                  tasks: report.prevTasksDone,
                  minutes: report.prevMinutes,
                })}
                {report.bestDay
                  ? ` · ${t('Eng faol kun: {day} · {minutes} daqiqa', {
                      day: formatDayMonth(report.bestDay.day),
                      minutes: report.bestDay.minutes,
                    })}`
                  : ''}
              </p>
              {report.badges.length > 0 && (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-keleshek-purple-dark">
                    <Award size={13} /> {t('Bu oydagi yutuqlar')}
                  </span>
                  {report.badges.map(b => (
                    <span
                      key={b.code}
                      // Belgi nomi `achievements` jadvalidagi yozuv: kalit — o'zbekcha matn.
                      className="rounded-2xl border border-keleshek-purple/25 bg-keleshek-purple-glow px-3 py-1 text-xs font-bold text-keleshek-purple-dark"
                    >
                      {t(b.title)}
                    </span>
                  ))}
                </div>
              )}
            </>
          )}
        </>
      )}

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-keleshek-border pt-4">
        <p className="flex-1 text-[13px] leading-relaxed text-keleshek-muted">
          {t('Har oy o\'sgan yozuv — keyingi oyga kirish uchun asos.')}
        </p>
        <Link
          to={ROUTES.roadmap}
          className="inline-flex items-center gap-1.5 rounded-xl border border-keleshek-purple/40 bg-white px-3.5 py-2 text-xs font-bold text-keleshek-purple-dark transition-colors hover:bg-keleshek-purple-glow"
        >
          {t('Rejamni davom ettirish')} <ArrowRight size={13} />
        </Link>
      </div>
    </section>
  );
}
