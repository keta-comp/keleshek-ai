import { BookOpen, CloudOff, Database, Presentation, Users } from 'lucide-react';
import { formatNumber } from '../../i18n';
import { useT } from '../../i18n/hooks';
import { useLiveStats, type LiveCounters } from '../../lib/liveStats';
import useCountUp from '../../lib/useCountUp';
import { cn } from '../../lib/utils';

interface CardSpec {
  key: string;
  label: string;
  tip: string;
  /** Son qaysi jadvadan kelishi ochiq yoziladi — ishonch uchun. */
  src: string;
  icon: typeof Users;
  /** Piktogramma gradienti, kartaning tusli foni, soya-nur dog'i va tag chizig'i. */
  iconBg: string;
  surface: string;
  halo: string;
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
    tip: "Hisob qayd etilgan faol o'quvchilar soni — ma'lumotlar bazasidan.",
    src: 'profiles',
    icon: Users,
    iconBg: 'from-violet-500 to-indigo-500',
    surface: 'from-violet-50 via-white to-white',
    halo: 'bg-violet-300/50',
    rule: 'from-violet-500 to-indigo-400',
    read: c => c.students,
  },
  {
    key: 'teachers',
    label: "O'qituvchilar",
    tip: "Ro'yxatdan o'tgan faol o'qituvchi va mentorlar soni — ma'lumotlar bazasidan.",
    src: 'profiles',
    icon: Presentation,
    iconBg: 'from-emerald-500 to-teal-500',
    surface: 'from-emerald-50 via-white to-white',
    halo: 'bg-emerald-300/45',
    rule: 'from-emerald-500 to-teal-400',
    read: c => c.teachers,
  },
  {
    key: 'courses',
    label: 'Kurslar',
    tip: "E'lon qilingan va moderatsiyadan o'tgan kurslar soni — ma'lumotlar bazasidan.",
    src: 'courses',
    icon: BookOpen,
    iconBg: 'from-amber-500 to-orange-500',
    surface: 'from-amber-50 via-white to-white',
    halo: 'bg-amber-300/50',
    rule: 'from-amber-500 to-orange-400',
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
      title={t(spec.tip)}
      className={cn(
        /* Kartani bosib bo'lmaydi — `.clay` ko'targichi ishlatilmaydi: faqat
           yuzqa yumshaydi, element «bosiladigan»dek ko'rmasin. Chegara va
           chuqur soya `.clay`dan, tusli fon esa `surface`dan keladi. */
        'clay clay-flat relative flex flex-col items-start gap-2 overflow-hidden rounded-3xl bg-gradient-to-br px-2.5 py-3 transition-[filter] duration-300 hover:brightness-[1.03] sm:gap-3 sm:px-5 sm:py-5',
        spec.surface,
      )}
    >
      {/* Nur dog'i — bezak. Hech qanday sonni yoki foizni ifodalamaydi. */}
      <span
        aria-hidden="true"
        className={cn('pointer-events-none absolute -right-9 -top-11 h-24 w-24 rounded-full blur-2xl', spec.halo)}
      />
      <span
        aria-hidden="true"
        className={cn(
          'relative flex h-8 w-8 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-depth-sm ring-1 ring-white/60 sm:h-11 sm:w-11',
          spec.iconBg,
        )}
      >
        <Icon strokeWidth={2.2} className="h-4 w-4 sm:h-[19px] sm:w-[19px]" />
      </span>
      <div className="relative min-w-0">
        <p
          className={cn(
            'font-display text-[22px] font-extrabold leading-none tabular-nums tracking-tight transition-colors duration-500 sm:text-[34px]',
            bumped ? 'text-emerald-600' : 'text-keleshek-ink',
          )}
        >
          {formatNumber(value)}
        </p>
        <span aria-hidden="true" className={cn('mt-1.5 block h-[3px] w-8 rounded-full bg-gradient-to-r sm:mt-2 sm:w-11', spec.rule)} />
        <p className="mt-1.5 text-[11px] font-semibold leading-snug text-keleshek-muted sm:mt-2.5 sm:text-[13.5px]">
          {t(spec.label)}
        </p>
        <p className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-white/75 px-1.5 py-0.5 font-mono text-[9px] leading-tight text-keleshek-muted ring-1 ring-keleshek-border sm:mt-2 sm:px-2 sm:text-[10.5px]">
          <Database size={9} aria-hidden="true" className="shrink-0 sm:size-[11px]" />
          {spec.src}
        </p>
      </div>
    </div>
  );
}

/**
 * Landing uchun uchta real statistika kartasi: o'quvchilar, o'qituvchilar,
 * kurslar — ostida esa har bir son qaysi jadvadan kelishi yozilgan.
 * Baza javob bermaguncha (yoki umuman javob bo'lmasa) kartalar chizilmaydi:
 * joýga 0 yoki bezak son qo'yilmaydi.
 */
export default function LiveStatCards({ className = '' }: { className?: string }) {
  const t = useT();
  const { counters, status } = useLiveStats();
  if (!counters) return null;

  const stale = status === 'stale';

  return (
    <div className={className}>
      <div className="grid grid-cols-3 gap-2 sm:gap-4">
        {CARDS.map(spec => (
          <StatCard key={spec.key} spec={spec} target={spec.read(counters)} />
        ))}
      </div>

      {/* Ma'lumot manbasi — raqamning qayerdan kelishini yashirmaymiz. */}
      <div className="clay clay-flat clay-inset mt-3 rounded-3xl px-3.5 py-3 sm:px-4">
        <div className="flex flex-wrap items-start gap-x-3 gap-y-2">
          <span
            className={cn(
              'inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset',
              stale ? 'bg-amber-50 text-amber-800 ring-amber-200' : 'bg-emerald-50 text-emerald-800 ring-emerald-200',
            )}
          >
            {stale ? <CloudOff size={12} /> : <Database size={12} />}
            {stale ? t("Oxirgi toʻgʻri javob saqlanib qolgan") : t('server bilan sinxron')}
          </span>
          <p className="min-w-[240px] flex-1 text-xs leading-relaxed text-keleshek-muted">
            {t("Oʻquvchilar va oʻqituvchilar soni")}{' '}
            <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] ring-1 ring-keleshek-border">profiles</code>{' '}
            {t("jadvalidagi faol rollardan sanaladi; kurslar")}{' '}
            <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] ring-1 ring-keleshek-border">courses</code>{' '}
            {t("jadvalidagi eʼlon qilingan va tasdiqlangan qatorlar.")}{' '}
            {t("Baza javob bermasa karta umuman koʻrsatilmaydi — nol yoki bezak son yoʻq.")}
          </p>
        </div>
      </div>
    </div>
  );
}
