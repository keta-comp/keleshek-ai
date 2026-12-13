import { formatNumber } from '../../i18n';
import { useT } from '../../i18n/hooks';
import { useLiveStats } from '../../lib/liveStats';
import useCountUp from '../../lib/useCountUp';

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
