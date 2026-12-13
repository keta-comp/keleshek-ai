import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { formatNumber } from '../../i18n';
import { useT } from '../../i18n/hooks';
import { useLiveStats } from '../../lib/liveStats';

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
    let clear = 0;
    if (grew) {
      setBumped(true);
      clear = window.setTimeout(() => setBumped(false), 1400);
    }
    if (fromRef.current === target || reduce) {
      setValue(target);
      fromRef.current = target;
      return () => window.clearTimeout(clear);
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
      clearTimeout(clear);
    };
  }, [target, reduce]);

  return { value, bumped };
}

/**
 * nechta odam ro'yxatdan o'tgani — bitta son.
 *
 * Qiymat faqat `landing_counters()` agregatidan (baza `profiles` qatorlarini
 * sanaydi) va sahifa ko'rinib turganda har 20 sekundda qayta so'raladi:
 * yangi ro'yxatdan o'tish sonni o'zi oshiradi. Baza javob bermasa hech narsa
 * chizilmaydi — 0 yoki «10 000+» ixtiro qilinmaydi.
 */
export default function RegisteredCount({ className = '' }: { className?: string }) {
  const t = useT();
  const { counters } = useLiveStats();
  const { value, bumped } = useCountUp(counters?.registeredTotal ?? null);

  if (value === null) return null;

  return (
    <p
      className={`inline-flex flex-wrap items-center gap-x-2 gap-y-1 text-[13.5px] text-keleshek-muted sm:text-[14.5px] ${className}`}
      title={t("Raqam maʼlumotlar bazasidagi haqiqiy roʻyxatdan oʻtishlardan sanaladi.")}
    >
      <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400/60" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
      </span>
      <span
        className={`font-display text-[17px] font-extrabold tabular-nums tracking-tight transition-colors duration-500 sm:text-[19px] ${
          bumped ? 'text-emerald-600' : 'text-keleshek-ink'
        }`}
      >
        {formatNumber(value)}
      </span>
      <span>{t("odam roʻyxatdan oʻtgan")}</span>
    </p>
  );
}
