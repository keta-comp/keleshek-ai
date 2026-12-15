/**
 * Haftalik tahlil kartochkasi.
 *
 * Matn `plan_roadmap` so'rovidan keladi va serverda haqiqiy vazifa ID'lari
 * bilan tekshiriladi: noma'lum qatorga havola interfeysga tushmaydi. AI
 * ishlamagan holatda ham rejadagi haqiqiy sanalardan qurilgan qoidali matn
 * ko'rsatiladi — kartocha hech qachon o'zini «AI» deb atamaydi.
 */
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Lightbulb, MessageSquare, RefreshCw, Sparkles } from 'lucide-react';
import { useT } from '../../i18n/hooks';
import { ROUTES } from '../../config/routes';
import { useRoadmapStore } from '../../stores/roadmapStore';

export default function WeeklyInsight() {
  const t = useT();
  const roadmap = useRoadmapStore(s => s.roadmap);
  const insight = useRoadmapStore(s => s.insight);
  const loading = useRoadmapStore(s => s.insightLoading);
  const error = useRoadmapStore(s => s.insightError);
  const loadInsight = useRoadmapStore(s => s.loadInsight);

  /** `ref` → vazifa nomi: maslahat qaysi qatorga tegishli ekanini ko'rsatish uchun. */
  const titleByRef = useMemo(() => {
    const map = new Map<string, string>();
    for (const stage of roadmap?.stages ?? []) for (const task of stage.tasks) map.set(task.id, task.title);
    return map;
  }, [roadmap]);

  return (
    <section className="clay clay-flat rounded-4xl bg-white p-6 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 font-display text-lg font-extrabold text-keleshek-ink">
            <Sparkles size={17} className="text-keleshek-purple" />
            {t('Bu haftaga maslahat')}
          </h3>
          <p className="mt-1 text-[13px] leading-relaxed text-keleshek-muted">
            {t('Rejadagi haqiqiy vazifalar, daqiqa va sanalar bo‘yicha tayyorlanadi.')}
          </p>
        </div>
        <button
          type="button"
          disabled={loading}
          onClick={() => loadInsight()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-keleshek-purple/40 bg-white px-3.5 py-2 text-xs font-bold text-keleshek-purple-dark transition-colors hover:bg-keleshek-purple-glow disabled:opacity-60"
        >
          <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
          {loading ? t('Tayyorlanmoqda…') : insight ? t('Yangilash') : t('Maslahat olish')}
        </button>
      </div>

      {loading && !insight && (
        <div className="mt-5 space-y-2.5" aria-hidden>
          <div className="h-4 w-4/5 animate-pulse rounded-full bg-keleshek-purple-glow" />
          <div className="h-4 w-3/5 animate-pulse rounded-full bg-keleshek-purple-glow" />
          <div className="h-14 animate-pulse rounded-2xl bg-keleshek-surface" />
        </div>
      )}

      {!loading && error && !insight && (
        <p className="mt-5 rounded-2xl border border-dashed border-keleshek-border px-4 py-4 text-[13px] leading-relaxed text-keleshek-muted">
          {error}
        </p>
      )}

      {insight && (
        <>
          {insight.focus && (
            <p className="mt-5 text-sm font-medium leading-relaxed text-keleshek-ink">{insight.focus}</p>
          )}
          {insight.steps.length > 0 && (
            <ul className="mt-4 space-y-2.5">
              {insight.steps.map(step => (
                <li key={step.ref} className="rounded-2xl border border-keleshek-border bg-keleshek-surface px-4 py-3">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-keleshek-purple-dark">
                    {titleByRef.get(step.ref) ?? t('Vazifa')}
                  </p>
                  <p className="mt-1 flex gap-2 text-[13px] leading-relaxed text-keleshek-muted">
                    <Lightbulb size={14} className="mt-0.5 shrink-0 text-keleshek-purple" />
                    {step.tip}
                  </p>
                </li>
              ))}
            </ul>
          )}
          {insight.replan && (
            <p className="mt-4 rounded-2xl border border-keleshek-purple/25 bg-keleshek-purple-glow/70 px-4 py-3 text-[13px] leading-relaxed text-keleshek-purple-dark">
              {insight.replan}
            </p>
          )}
          <div className="mt-5 border-t border-keleshek-border pt-4">
            <Link
              to={`${ROUTES.mentor}?from=roadmap`}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-keleshek-purple-dark hover:underline"
            >
              <MessageSquare size={13} /> {t('AI mentordan so\'rash')}
            </Link>
          </div>
        </>
      )}
    </section>
  );
}
