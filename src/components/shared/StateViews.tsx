import { Link } from 'react-router-dom';
import { AlertTriangle, Inbox, Loader2, RefreshCw, type LucideIcon } from 'lucide-react';
import { cn } from '../../lib/utils';
import { useT } from '../../i18n/hooks';

export function LoadingState({ label }: { label?: string }) {
  const t = useT();
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col items-center justify-center gap-3 py-16 text-keleshek-muted"
    >
      <Loader2 size={26} className="animate-spin text-keleshek-purple-dark" />
      {/* Sahifa o'zi yuborgan `label`ni tarjima qiladi — bu yerda faqat standart yozuv tarjima qilinadi. */}
      <p className="text-sm">{label ?? t('Yuklanmoqda...')}</p>
    </div>
  );
}

function SkeletonBlock({ className }: { className?: string }) {
  return <div className={cn('rounded-2xl border border-keleshek-border bg-keleshek-surface', className)} />;
}

export function SkeletonGrid({ count = 6, cardClass = 'h-56' }: { count?: number; cardClass?: string }) {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-hidden="true">
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonBlock key={i} className={cardClass} />
      ))}
    </div>
  );
}

export function EmptyState({
  icon: Icon = Inbox,
  title,
  description,
  action,
}: {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: { label: string; to?: string; onClick?: () => void };
}) {
  return (
    <div className="clay clay-flat flex flex-col items-center rounded-4xl bg-white px-6 py-12 text-center">
      <span className="clay-icon h-14 w-14">
        <Icon size={22} className="text-keleshek-purple-dark" />
      </span>
      <h3 className="mt-5 font-display text-lg font-bold tracking-tight">{title}</h3>
      {description && <p className="mt-2 max-w-md text-sm text-keleshek-muted">{description}</p>}
      {action && (
        <div className="mt-6">
          {action.to ? (
            <Link to={action.to} className="btn-k btn-primary px-5 py-3 text-sm">
              {action.label}
            </Link>
          ) : (
            <button type="button" onClick={action.onClick} className="btn-k btn-primary px-5 py-3 text-sm">
              {action.label}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export function ErrorState({
  title,
  description,
  onRetry,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
}) {
  const t = useT();
  return (
    <div className="flex flex-col items-center rounded-4xl border border-red-100 bg-red-50 px-6 py-12 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-red-500 shadow-sm">
        <AlertTriangle size={22} />
      </span>
      <h3 className="mt-5 font-display text-lg font-bold tracking-tight text-keleshek-ink">
        {title ?? t("Ma'lumotni yuklab bo'lmadi")}
      </h3>
      {description && <p className="mt-2 max-w-md text-sm text-keleshek-muted">{description}</p>}
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn-k btn-ghost mt-6 px-5 py-3 text-sm">
          <RefreshCw size={15} />
          {t('Qayta urinish')}
        </button>
      )}
    </div>
  );
}
