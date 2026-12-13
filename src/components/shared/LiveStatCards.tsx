import { BookOpen, Presentation, Users } from 'lucide-react';
import { formatNumber } from '../../i18n';
import { useT } from '../../i18n/hooks';
import { useLiveStats, type LiveCounters } from '../../lib/liveStats';
import useCountUp from '../../lib/useCountUp';
import { cn } from '../../lib/utils';

interface CardSpec {
  key: string;
  label: string;
  icon: typeof Users;
  /** Piktogramma planshetining tekis tusi (fon + yozuv rangi). */
  iconTint: string;
  /** Raqam ostidagi nozik qoida chizig'i. */
  rule: string;
  read: (c: LiveCounters) => number;
}

/* Uchta son ham `landing_counters()` agregatidan olinadi — ya'ni bazadagi
   haqiqiy qatorlar sanog'i. Klientda `select(count)` qilsak RLS tufayli 0
   qaytardi, shuning uchun sanov serverda bajariladi. */
const CARDS: CardSpec[] = [
  {
    key: 'students',
    label: "O'quvchilar",
    icon: Users,
    iconTint: 'bg-keleshek-purple-glow text-keleshek-purple-dark',
    rule: 'bg-keleshek-purple-dark',
    read: c => c.students,
  },
  {
    key: 'teachers',
    label: "O'qituvchilar",
    icon: Presentation,
    iconTint: 'bg-emerald-50 text-emerald-700',
    rule: 'bg-emerald-600',
    read: c => c.teachers,
  },
  {
    key: 'courses',
    label: 'Kurslar',
    icon: BookOpen,
    iconTint: 'bg-amber-50 text-amber-700',
    rule: 'bg-amber-500',
    read: c => c.coursesPublished,
  },
];

function StatCard({ spec, target }: { spec: CardSpec; target: number }) {
  const t = useT();
  const { value, bumped } = useCountUp(target);
  const Icon = spec.icon;

  if (value === null) return null;

  return (
    <div
      className={cn(
        /* Kartani bosib bo'lmaydi — `.clay` ko'targichi ishlatilmaydi: tekis
           oq sirt, 1px chegara, tus faqat ikonka planshetida va tag chizig'ida. */
        'flex flex-col items-start gap-2 rounded-3xl border border-keleshek-border bg-white px-2.5 py-3 sm:gap-3 sm:px-5 sm:py-5',
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'relative flex h-8 w-8 items-center justify-center rounded-2xl sm:h-11 sm:w-11',
          spec.iconTint,
        )}
      >
        <Icon strokeWidth={2.2} className="h-4 w-4 sm:h-[19px] sm:w-[19px]" />
      </span>
      <div className="min-w-0">
        <p
          className={cn(
            'font-display text-[22px] font-extrabold leading-none tabular-nums tracking-tight transition-colors duration-500 sm:text-[34px]',
            bumped ? 'text-emerald-600' : 'text-keleshek-ink',
          )}
        >
          {formatNumber(value)}
        </p>
        <span aria-hidden="true" className={cn('mt-1.5 block h-[3px] w-8 rounded-full sm:mt-2 sm:w-11', spec.rule)} />
        <p className="mt-1.5 text-[12.5px] font-semibold leading-snug text-keleshek-muted sm:mt-2.5 sm:text-[13.5px]">
          {t(spec.label)}
        </p>
      </div>
    </div>
  );
}

/**
 * Landing uchun uchta real statistika kartasi: o'quvchilar, o'qituvchilar,
 * kurslar. Baza javob bermaguncha (yoki umuman javob bo'lmasa) kartalar
 * chizilmaydi: joýga 0 yoki bezak son qo'yilmaydi.
 */
export default function LiveStatCards({ className = '' }: { className?: string }) {
  const { counters } = useLiveStats();
  if (!counters) return null;

  return (
    <div className={className}>
      <div className="grid grid-cols-3 gap-2 sm:gap-4">
        {CARDS.map(spec => (
          <StatCard key={spec.key} spec={spec} target={spec.read(counters)} />
        ))}
      </div>
    </div>
  );
}
