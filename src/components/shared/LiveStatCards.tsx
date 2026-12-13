import { BookOpen, CloudOff, Database, Presentation, Users } from 'lucide-react';
import { formatNumber } from '../../i18n';
import { useT } from '../../i18n/hooks';
import { useLiveStats, type LiveCounters } from '../../lib/liveStats';
import useCountUp from '../../lib/useCountUp';

interface CardSpec {
  key: string;
  label: string;
  tip: string;
  /** Son qaysi jadvadan kelishi ochiq yoziladi — ishonch uchun. */
  src: string;
  icon: typeof Users;
  chip: string;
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
    chip: 'bg-violet-50 text-violet-600',
    read: c => c.students,
  },
  {
    key: 'teachers',
    label: "O'qituvchilar",
    tip: "Ro'yxatdan o'tgan faol o'qituvchi va mentorlar soni — ma'lumotlar bazasidan.",
    src: 'profiles',
    icon: Presentation,
    chip: 'bg-emerald-50 text-emerald-600',
    read: c => c.teachers,
  },
  {
    key: 'courses',
    label: 'Kurslar',
    tip: "E'lon qilingan va moderatsiyadan o'tgan kurslar soni — ma'lumotlar bazasidan.",
    src: 'courses',
    icon: BookOpen,
    chip: 'bg-amber-50 text-amber-600',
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
      className="flex flex-col items-start gap-2 rounded-3xl border border-keleshek-border bg-white/80 px-3 py-3.5 shadow-depth-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-keleshek-purple/30 hover:bg-white sm:gap-3 sm:px-5 sm:py-5"
    >
      <span
        aria-hidden="true"
        className={`flex h-7 w-7 items-center justify-center rounded-2xl sm:h-9 sm:w-9 ${spec.chip}`}
      >
        <Icon size={15} strokeWidth={2.1} />
      </span>
      <div className="min-w-0">
        <p
          className={`font-display text-[22px] font-extrabold leading-none tabular-nums tracking-tight transition-colors duration-500 sm:text-[32px] ${
            bumped ? 'text-emerald-600' : 'text-keleshek-ink'
          }`}
        >
          {formatNumber(value)}
        </p>
        <p className="mt-1.5 text-xs leading-snug text-keleshek-muted sm:mt-2 sm:text-[13.5px]">
          {t(spec.label)}
        </p>
        <p className="mt-1 font-mono text-[10.5px] leading-none text-keleshek-muted">{spec.src}</p>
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
      <div className="mt-3 flex flex-wrap items-start gap-x-3 gap-y-2">
        <span
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs ${
            stale
              ? 'border-amber-200 bg-amber-50 text-amber-800'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800'
          }`}
        >
          {stale ? <CloudOff size={12} /> : <Database size={12} />}
          {stale ? t("Oxirgi toʻgʻri javob saqlanib qolgan") : t('server bilan sinxron')}
        </span>
        <p className="min-w-[240px] flex-1 text-xs leading-relaxed text-keleshek-muted">
          {t("Oʻquvchilar va oʻqituvchilar soni")}{' '}
          <code className="rounded bg-keleshek-surface px-1.5 py-0.5 font-mono text-[11px]">profiles</code>{' '}
          {t("jadvalidagi faol rollardan sanaladi; kurslar")}{' '}
          <code className="rounded bg-keleshek-surface px-1.5 py-0.5 font-mono text-[11px]">courses</code>{' '}
          {t("jadvalidagi eʼlon qilingan va tasdiqlangan qatorlar.")}{' '}
          {t("Baza javob bermasa karta umuman koʻrsatilmaydi — nol yoki bezak son yoʻq.")}
        </p>
      </div>
    </div>
  );
}
