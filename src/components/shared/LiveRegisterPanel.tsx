import { useEffect, useMemo, useRef, useState } from 'react';
import { Activity, Radio, TrendingUp, Users } from 'lucide-react';
import { useReducedMotion } from 'framer-motion';
import { formatNumber } from '../../i18n';
import { useT } from '../../i18n/hooks';
import { parseSignupTime, useLiveStats } from '../../lib/liveStats';

/** Son «kopib chiqish» effekti: qator o'sganda sekin, kamayganda darhol. */
function useCountUp(target: number | null): { value: number | null; bumped: boolean } {
  const reduce = useReducedMotion();
  const [value, setValue] = useState<number | null>(target);
  const [bumped, setBumped] = useState(false);
  const fromRef = useRef<number>(target ?? 0);
  const prevRef = useRef<number | null>(target);

  useEffect(() => {
    if (target === null) {
      setValue(null);
      prevRef.current = null;
      return;
    }
    const grew = prevRef.current !== null && target > prevRef.current;
    prevRef.current = target;
    if (grew) {
      setBumped(true);
      const clear = setTimeout(() => setBumped(false), 1400);
      if (reduce) {
        setValue(target);
        fromRef.current = target;
        return () => clearTimeout(clear);
      }
    }
    if (reduce || fromRef.current === target) {
      setValue(target);
      fromRef.current = target;
      return;
    }
    const from = fromRef.current;
    const started = performance.now();
    const duration = 800;
    let raf = 0;
    const settle = () => {
      setValue(target);
      fromRef.current = target;
    };
    /* Yashirin tabda requestAnimationFrame umuman ishlamaydi — son
       «—» bo'lib qolmasligi uchun qiymat taymer bilan ham yopiladi. */
    const fallback = setTimeout(settle, duration + 80);
    const step = (now: number) => {
      const p = Math.min(1, (now - started) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setValue(Math.round(from + (target - from) * eased));
      if (p < 1) raf = requestAnimationFrame(step);
      else settle();
    };
    raf = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(fallback);
    };
  }, [target, reduce]);

  return { value, bumped };
}

function relativeLabel(ts: number | null, now: number, t: (s: string, v?: Record<string, number | string>) => string): string {
  if (ts === null) return '—';
  const diff = Math.max(0, Math.round((now - ts) / 1000));
  if (diff < 45) return t('hozir');
  const min = Math.round(diff / 60);
  /* Kalitlar `src/lib/notifications.ts`dagilar bilan bir xil — bitta
     «N daqiqa oldin» tarjimasi ikki joyda ham ishlaydi. */
  if (min < 60) return t('{min} daqiqa oldin', { min });
  const hours = Math.round(min / 60);
  if (hours < 24) return t('{hours} soat oldin', { hours });
  return t('{days} kun oldin', { days: Math.round(hours / 24) });
}

function Tile({ value, label }: { value: number | null; label: string }) {
  const t = useT();
  return (
    <div className="clay-inset rounded-2xl px-4 py-3">
      <p className="font-display text-xl font-extrabold tracking-tight text-white">
        {value === null ? '—' : formatNumber(value)}
      </p>
      <p className="mt-0.5 text-[12px] leading-snug text-white/80">{t(label)}</p>
    </div>
  );
}

/**
 * Realtime «nechta odam ro'yxatdan o'tdi» paneli.
 *
 * Raqamlar faqat `landing_counters()` agregatidan: bitta qator yoki shaxsiy
 * ma'lumot chizilmaydi. Baza javob bermasa son ko'rsatilmaydi — nol yoki
 * «10 000+ o'quvchi» ham ixtiro qilinmaydi.
 */
export default function LiveRegisterPanel() {
  const t = useT();
  const { status, counters, sinceMs } = useLiveStats();
  const [now, setNow] = useState(() => Date.now());
  const total = counters?.registeredTotal ?? null;
  const { value: animated, bumped } = useCountUp(total);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const lastTs = useMemo(() => parseSignupTime(counters?.lastSignupAt ?? null), [counters?.lastSignupAt]);
  const syncSeconds = Math.floor(sinceMs / 1000);
  const live = status === 'live';
  const showNumbers = counters !== null;

  return (
    <div className="glass-deep relative overflow-hidden rounded-5xl px-6 py-7 text-white sm:px-9 sm:py-9">
      <div className="halo -top-24 right-[-8%] h-[320px] w-[380px] bg-keleshek-purple/30" />

      <div className="relative flex flex-wrap items-center justify-between gap-3">
        <p className="inline-flex items-center gap-2 font-display text-[12.5px] font-bold uppercase tracking-[0.16em] text-keleshek-purple-mist">
          <span className="relative flex h-2.5 w-2.5">
            {(live || status === 'stale') && (
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-keleshek-purple-mist/70" />
            )}
            <span className={`relative inline-flex h-2.5 w-2.5 rounded-full ${live ? 'bg-emerald-300' : status === 'stale' ? 'bg-amber-300' : 'bg-white/50'}`} />
          </span>
          {t('Jonli sanoq')}
        </p>
        <p className="text-[12px] text-white/75">
          {status === 'loading'
            ? t('maʼlumot soʻralmoqda…')
            : status === 'stale'
              ? t('oxirgi maʼlumot {n} soniya oldin', { n: syncSeconds })
              : showNumbers
                ? t('har 20 sekundda yangilanadi · {n} soniya oldin tekshirildi', { n: syncSeconds })
                : t('yangilanmadi')}
        </p>
      </div>

      {status === 'unavailable' ? (
        <div className="relative mt-6 flex items-start gap-3">
          <Radio size={18} className="mt-0.5 shrink-0 text-white/80" />
          <p className="text-[14px] leading-relaxed text-white/90">
            {t(
              "Roʻyxatdan oʻtganlar soni hozircha koʻrsatilmaydi: maʼlumotlar bazasi bilan bogʻlanib boʻlmadi. Biz sonni javob kelgunicha kutamiz va uni hech qachon oʻzimiz hisoblamaymiz.",
            )}
          </p>
        </div>
      ) : (
        <div className="relative mt-6 grid gap-7 lg:grid-cols-[1.05fr_1fr] lg:items-center">
          <div>
            <p
              className={`font-display text-[3.4rem] font-extrabold leading-none tracking-tight transition-colors duration-500 sm:text-7xl ${
                bumped ? 'text-emerald-200' : 'text-white'
              }`}
            >
              {animated === null ? '—' : formatNumber(animated)}
            </p>
            <p className="mt-2 flex items-center gap-2 text-[15px] font-semibold text-white/92">
              <Users size={16} className="shrink-0 text-keleshek-purple-mist" />
              {t("odam roʻyxatdan oʻtgan")}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-3 py-1.5 text-[12.5px] font-semibold text-white">
                <TrendingUp size={13} className="text-emerald-300" />
                {counters ? `+${formatNumber(counters.registeredToday)} ` : ''}
                {t('bugun')}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-3 py-1.5 text-[12.5px] font-semibold text-white">
                <Activity size={13} className="text-keleshek-purple-mist" />
                {counters ? `+${formatNumber(counters.registeredWeek)} ` : ''}
                {t('soʻnggi 7 kunda')}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Tile value={counters?.students ?? null} label="Oʻquvchilar" />
            <Tile value={counters?.teachers ?? null} label="Ustoz va mentorlar" />
            <Tile value={counters?.testsCompleted ?? null} label="Topshirilgan test natijalari" />
            <Tile value={counters?.coursesPublished ?? null} label="Eʼlon qilingan kurslar" />
          </div>
        </div>
      )}

      {showNumbers && (
        <p className="relative mt-6 border-t border-white/15 pt-4 text-[12.5px] leading-relaxed text-white/75">
          {lastTs === null
            ? t("Sanoq maʼlumotlar bazasidagi roʻyxatdan oʻtishlar ustuniga asoslangan — oxirgi yozuv aniqlanmadi.")
            : t("Oxirgi roʻyxatdan oʻtish: {when}. Raqamlar faqat yigʻindi koʻrinishida beriladi, hech qanday shaxsiy maʼlumot koʻrsatilmaydi.", {
                when: relativeLabel(lastTs, now, t),
              })}
        </p>
      )}
    </div>
  );
}

