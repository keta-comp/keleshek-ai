import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { BookOpen, Presentation, Users } from 'lucide-react';
import { formatNumber } from '../../i18n';
import { useT } from '../../i18n/hooks';
import { refreshLiveStats, useLiveStats, type LiveCounters } from '../../lib/liveStats';
import useCountUp from '../../lib/useCountUp';
import { cn } from '../../lib/utils';

interface CardSpec {
  key: string;
  label: string;
  icon: typeof Users;
  /** Piktogramma planshetining tekis tusi (fon + yozuv rangi). */
  iconTint: string;
  /** Pastki-o'ng burchakdagi to'lqinning ikki qatlami. */
  waveSoft: string;
  waveDeep: string;
  read: (c: LiveCounters) => number;
}

/* Uchala son ham `landing_counters()` agregatidan olinadi — ya'ni bazadagi
   haqiqiy qatorlar sanog'i. Klientda `select(count)` qilsak RLS tufayli 0
   qaytardi, shuning uchun sanov serverda bajariladi. */
const CARDS: CardSpec[] = [
  {
    key: 'students',
    label: "O'quvchilar",
    icon: Users,
    iconTint: 'bg-keleshek-purple-glow text-keleshek-purple-dark',
    waveSoft: '#EAE1FF',
    waveDeep: '#C9B8FF',
    read: c => c.students,
  },
  {
    key: 'teachers',
    label: "O'qituvchilar",
    icon: Presentation,
    iconTint: 'bg-emerald-50 text-emerald-700',
    waveSoft: '#E1F6EC',
    waveDeep: '#B4E6D0',
    read: c => c.teachers,
  },
  {
    key: 'courses',
    label: 'Kurslar',
    icon: BookOpen,
    iconTint: 'bg-amber-50 text-amber-700',
    waveSoft: '#FDEEDC',
    waveDeep: '#F8D3A6',
    read: c => c.coursesPublished,
  },
];

/** Kartani pastki-o'ng burchagidagi nozik qatlamli to'lqin. */
function Wave({ soft, deep, lifted }: { soft: string; deep: string; lifted: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 140 64"
      preserveAspectRatio="none"
      className={cn(
        'pointer-events-none absolute bottom-0 right-0 h-[62%] w-[66%] transition-transform duration-300 ease-out',
        lifted ? 'translate-y-[6px] scale-[1.06]' : 'translate-y-0 scale-100',
      )}
    >
      <path d="M0 60C26 40 52 62 80 42 100 28 120 16 140 6v58H0z" fill={soft} />
      <path d="M0 64C22 52 48 60 76 46 98 35 120 28 140 22v42H0z" fill={deep} opacity="0.7" />
    </svg>
  );
}

function StatCard({ spec, target }: { spec: CardSpec; target: number }) {
  const t = useT();
  const reduce = useReducedMotion();
  const [replay, setReplay] = useState(0);
  const [pressed, setPressed] = useState(false);
  const { value, bumped } = useCountUp(target, replay);
  const Icon = spec.icon;
  /* Harakatni yoqmaagan foydalanuvchi uchun kartani siljitmaymiz — bosish
     faqat sonni qayta yangilaydi. */
  const dip = pressed && !reduce;

  if (value === null) return null;

  return (
    <motion.button
      type="button"
      onClick={() => {
        setReplay(r => r + 1);
        refreshLiveStats();
      }}
      onPointerDown={() => setPressed(true)}
      onPointerUp={() => setPressed(false)}
      onPointerLeave={() => setPressed(false)}
      onPointerCancel={() => setPressed(false)}
      onKeyDown={e => {
        if (e.key === 'Enter' || e.key === ' ') setPressed(true);
      }}
      onKeyUp={() => setPressed(false)}
      onBlur={() => setPressed(false)}
      aria-label={`${formatNumber(value)} ${t(spec.label)}`}
      title={t('Yangilash uchun bosing')}
      animate={reduce ? { scale: 1, y: 0 } : { scale: dip ? 0.955 : 1, y: dip ? 3 : 0 }}
      whileHover={reduce ? undefined : { y: -4, scale: 1.015 }}
      transition={{ type: 'spring', stiffness: 520, damping: 24, mass: 0.5 }}
      className="relative isolate w-full cursor-pointer overflow-hidden rounded-3xl border border-keleshek-border bg-white px-3 py-3.5 text-left shadow-[0_14px_34px_-24px_rgba(76,47,214,0.45)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-keleshek-purple/60 focus-visible:ring-offset-2 sm:px-6 sm:py-6"
    >
      <Wave soft={spec.waveSoft} deep={spec.waveDeep} lifted={dip} />
      <span className="relative z-10 flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:gap-4">
        <motion.span
          aria-hidden="true"
          animate={reduce ? { scale: 1, rotate: 0 } : { scale: dip ? 1.14 : 1, rotate: dip ? -9 : 0 }}
          transition={{ type: 'spring', stiffness: 460, damping: 18 }}
          className={cn(
            'flex h-8 w-8 shrink-0 items-center justify-center rounded-2xl sm:h-12 sm:w-12',
            spec.iconTint,
          )}
        >
          <Icon strokeWidth={2.2} className="h-4 w-4 sm:h-[22px] sm:w-[22px]" />
        </motion.span>
        <span className="block min-w-0">
          <span
            className={cn(
              'block font-display text-[22px] font-extrabold leading-none tabular-nums tracking-tight transition-colors duration-500 sm:text-[32px]',
              bumped ? 'text-emerald-600' : 'text-keleshek-ink',
            )}
          >
            {formatNumber(value)}
          </span>
          <span className="mt-1 block text-[13px] font-medium leading-snug text-keleshek-muted sm:mt-1.5 sm:text-[15px]">
            {t(spec.label)}
          </span>
        </span>
      </span>
    </motion.button>
  );
}

/**
 * Landing uchun uchta real statistika kartasi: o'quvchilar, o'qituvchilar,
 * kurslar. Baza javob bermaguncha (yoki umuman javob bo'lmasa) kartalar
 * chizilmaydi: joyiga 0 yoki bezak son qo'yilmaydi.
 */
export default function LiveStatCards({ className = '' }: { className?: string }) {
  const { counters } = useLiveStats();
  if (!counters) return null;

  return (
    <div className={className}>
      <div className="grid grid-cols-3 gap-2 sm:gap-5">
        {CARDS.map(spec => (
          <StatCard key={spec.key} spec={spec} target={spec.read(counters)} />
        ))}
      </div>
    </div>
  );
}
