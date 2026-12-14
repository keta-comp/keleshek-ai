/**
 * Admin panelining UI primitivlari.
 *
 * Umumiy qoida: har bir tugma haqiqiy amalni bajaradi yoki oʻchiriladi —
 * "bezak" tugma yoʻq. Amal natijasi `useAction` orqali inline xabar koʻrinishida
 * beriladi (loyihada toast tizimi ulanmagan).
 */
import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Search,
  X,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { formatDate, formatDateTime, formatMoney, formatNumber, tr } from '../../i18n';
import { useT } from '../../i18n/hooks';

// ------------------------------------------------------------------- formatlash
// Faol til bo'yicha formatlanadi (qarang src/i18n/format.ts). Eksport nomi
// saqlab qolindi — chaqiruvchilar o'zgarmaydi.
export const fmtDate = (value: string | null | undefined) => formatDateTime(value);

export const fmtDay = (value: string | null | undefined) => formatDate(value);

export const fmtNum = (value: number | null | undefined, digits = 0) =>
  formatNumber(value, { digits });

export const fmtMoney = (value: number | null | undefined, currency?: string) =>
  formatMoney(value, currency ? { suffix: currency } : {});

/**
 * Narx/maosh oraligʻi. Bitta chegara boʻlmasa u «0» boʻlib chiqmaydi —
 * nol maʼlumotning yoʻqligini haqiqiy qiymatdek koʻrsatish xato.
 */
export const fmtRange = (min?: number | null, max?: number | null) => {
  const a = min && min > 0 ? fmtNum(min) : '';
  const b = max && max > 0 ? fmtNum(max) : '';
  if (a && b) return a === b ? a : `${a}–${b}`;
  return a || b || '—';
};

/**
 * `numeric` ustunlari REST javobida satr boʻlib keladi ("4.80"), shuning
 * uchun avval songa aylantiriladi. Reyting 0 boʻlsa — maʼlumot yoʻq deb
 * koʻrsatiladi (soxta "0.0" chizishdan yaxshiroq).
 */
export const fmtRating = (value: unknown, reviews?: number | null) => {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n) || n <= 0) return '—';
  return `${n.toFixed(1)}${reviews ? ` (${reviews})` : ''}`;
};

export const shortId = (id: string) => (id.length > 8 ? id.slice(0, 8) : id);

// ------------------------------------------------------------------- ma'lumot yuklash
export interface LoadState<T> {
  data: T | null;
  error: string | null;
  /** Birinchi yuklash — mazmun o'rniga skelet chiqadi. */
  loading: boolean;
  /** Ma'lumot bor, qayta yuklanmoqda — skelet chiqmaydi, tugma aylanadi. */
  reloading: boolean;
  reload: () => void;
  setData: (updater: (prev: T | null) => T | null) => void;
}

/** loader — barqaror funksiya (modul darajasidagi yodlash kerak emas). */
export function useAdminLoad<T>(loader: () => Promise<{ data: T | null; error: string | null }>, deps: unknown[]): LoadState<T> {
  const [state, setState] = useState<{ data: T | null; error: string | null; fetching: boolean }>({
    data: null,
    error: null,
    fetching: true,
  });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    // Bayroq effect ICHIDA lokal: `useRef` bo'lsa u ikkala qatorga ham
    // umumiy — eski so'rov javobi `alive`ni qaytadan yoqqanini ko'rib,
    // yangi natijani ustidan yozib tashlaydi (kechikkan qidiruv/sahifa).
    let alive = true;
    setState(s => ({ ...s, fetching: true }));
    void loader()
      .then(result => {
        if (!alive) return;
        setState({ data: result.data, error: result.error, fetching: false });
      })
      // `.catch` bo'lmasa `fetching` abadiy `true` qoladi: skelet aylanadi,
      // xato bloki (LoadFailed) hech qachon ko'rinmaydi.
      .catch((err: unknown) => {
        if (!alive) return;
        setState(s => ({
          ...s,
          error: err instanceof Error ? err.message : String(err),
          fetching: false,
        }));
      });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);

  const setData = useCallback((updater: (prev: T | null) => T | null) => {
    setState(s => ({ ...s, data: updater(s.data) }));
  }, []);

  return {
    data: state.data,
    error: state.error,
    loading: state.fetching && state.data === null,
    reloading: state.fetching && state.data !== null,
    reload: () => setTick(t => t + 1),
    setData,
  };
}

// ----------------------------------------------------------------------- tugmalar
type ButtonVariant = 'primary' | 'ghost' | 'danger' | 'soft';

const VARIANT: Record<ButtonVariant, string> = {
  primary: 'btn-primary text-white',
  ghost: 'btn-ghost text-keleshek-ink',
  danger: 'border border-red-200 bg-red-50 text-red-700 hover:bg-red-100',
  soft: 'border border-keleshek-border bg-keleshek-purple-glow text-keleshek-purple-dark hover:bg-violet-100',
};

export function Button({
  children,
  onClick,
  variant = 'primary',
  icon: Icon,
  busy,
  disabled,
  type = 'button',
  size = 'md',
  title,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  variant?: ButtonVariant;
  icon?: LucideIcon;
  busy?: boolean;
  disabled?: boolean;
  type?: 'button' | 'submit';
  size?: 'sm' | 'md';
  title?: string;
}) {
  return (
    <button
      type={type}
      title={title}
      onClick={onClick}
      disabled={disabled || busy}
      className={cn(
        'btn-k inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50',
        size === 'sm' ? 'px-3 py-1.5 text-xs' : 'px-4 py-2.5 text-sm',
        VARIANT[variant]
      )}
    >
      {busy ? <Loader2 size={14} className="animate-spin" /> : Icon ? <Icon size={size === 'sm' ? 13 : 15} /> : null}
      {children}
    </button>
  );
}

export function IconButton({
  icon: Icon,
  label,
  onClick,
  tone = 'default',
  disabled,
  title,
}: {
  icon: LucideIcon;
  label: string;
  onClick: () => void;
  tone?: 'default' | 'danger' | 'success';
  disabled?: boolean;
  /** Oʻchirilgan tugma sababini koʻrsatish uchun `label`dan boshqa matn. */
  title?: string;
}) {
  return (
    <button
      type="button"
      title={title ?? label}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors disabled:cursor-not-allowed disabled:opacity-40',
        tone === 'danger'
          ? 'border-red-200 bg-red-50 text-red-600 hover:bg-red-100'
          : tone === 'success'
          ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
          : 'border-keleshek-border bg-white text-keleshek-muted hover:bg-keleshek-surface'
      )}
    >
      <Icon size={15} />
    </button>
  );
}

// ------------------------------------------------------------------------ konteyner
export function Card({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn('clay rounded-4xl bg-white p-5', className)}>{children}</div>;
}

export function SectionCard({
  title,
  description,
  actions,
  children,
  className,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Card className={cn('space-y-4', className)}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-base font-bold tracking-tight text-keleshek-ink">{title}</h3>
          {description && <p className="mt-1 max-w-2xl text-sm text-keleshek-muted">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {children}
    </Card>
  );
}

export function StatCard({
  label,
  value,
  unit,
  icon: Icon,
  hint,
  tone = 'default',
  onClick,
}: {
  label: string;
  value: string | number;
  unit?: string;
  icon?: LucideIcon;
  hint?: string;
  tone?: 'default' | 'warn' | 'good';
  onClick?: () => void;
}) {
  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-semibold text-keleshek-muted">{label}</p>
        {Icon && (
          <span
            className={cn(
              'flex h-9 w-9 items-center justify-center rounded-xl',
              tone === 'warn' ? 'bg-amber-50 text-amber-800' : tone === 'good' ? 'bg-emerald-50 text-emerald-700' : 'bg-keleshek-purple-glow text-keleshek-purple-dark'
            )}
          >
            <Icon size={16} />
          </span>
        )}
      </div>
      <p className="mt-3 font-display text-3xl font-extrabold leading-none text-keleshek-ink">
        {value}
        {unit && <span className="ml-1 text-sm font-semibold text-keleshek-muted">{unit}</span>}
      </p>
      {hint && <p className="mt-2 text-xs leading-relaxed text-keleshek-muted">{hint}</p>}
    </>
  );

  const shell = cn('clay rounded-4xl bg-white p-5 text-left', onClick && 'transition-transform hover:-translate-y-0.5');

  return onClick ? (
    <button type="button" onClick={onClick} className={shell}>
      {body}
    </button>
  ) : (
    <div className={shell}>{body}</div>
  );
}

export function Badge({
  children,
  tone = 'neutral',
}: {
  children: React.ReactNode;
  tone?: 'neutral' | 'good' | 'warn' | 'bad' | 'info';
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-semibold',
        tone === 'good'
          ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
          : tone === 'warn'
          ? 'border-amber-200 bg-amber-50 text-amber-800'
          : tone === 'bad'
          ? 'border-red-200 bg-red-50 text-red-700'
          : tone === 'info'
          ? 'border-violet-200 bg-violet-50 text-violet-700'
          : 'border-keleshek-border bg-keleshek-surface text-keleshek-muted'
      )}
    >
      {children}
    </span>
  );
}

export function Note({
  children,
  tone = 'info',
  onClose,
}: {
  children: React.ReactNode;
  tone?: 'info' | 'warn' | 'error' | 'good';
  onClose?: () => void;
}) {
  const t = useT();
  return (
    <div
      className={cn(
        'flex items-start gap-3 rounded-2xl border p-4 text-sm leading-relaxed',
        tone === 'warn'
          ? 'border-amber-200 bg-amber-50 text-amber-800'
          : tone === 'error'
          ? 'border-red-200 bg-red-50 text-red-700'
          : tone === 'good'
          ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
          : 'border-keleshek-border bg-keleshek-purple-glow/50 text-keleshek-ink'
      )}
    >
      {tone === 'good' ? <Check size={16} className="mt-0.5 shrink-0" /> : <AlertTriangle size={16} className="mt-0.5 shrink-0" />}
      <div className="flex-1 space-y-1">{children}</div>
      {onClose && (
        <button type="button" onClick={onClose} className="text-xs font-semibold underline">
          {t('Yashirish')}
        </button>
      )}
    </div>
  );
}

/**
 * Yuklab bo'lmagan bo'lim. Xodim interfeysida ma'lumot bazasining xabar
 * ko'rsatmalari (ustun/jadval nomlari, PostgREST kodlari) chiqmaydi —
 * ular konsolda qoladi, foydalanuvchi esa nima bo'lganini tushunadi.
 */
export function LoadFailed({ what }: { what: string }) {
  const t = useT();
  return <Note tone="error">{t('{what} yuklanmadi. Sahifani yangilab koʻring.', { what })}</Note>;
}

/** Amal (saqlash/oʻchirish/tasdiq) yozuvining interfeysdagi matni. */
export const ACTION_FAILED = 'Amal bajarilmadi. Qayta urinib koʻring.';

/** Sabab konsolda qoladi — interfeysda jadval/ustun nomlari koʻrinmaydi. */
export function logFailure(scope: string, reason: unknown) {
  console.warn(`[admin:${scope}]`, reason);
}

/**
 * Server matnlari ikki xil: bizning SQL koʻtargan ish xabari (oʻzbekcha,
 * foydalanuvchiga kerak) va PostgREST/Postgres texnik xato (jadval, ustun,
 * kod). Ikkinchisi interfeysga chiqmaydi — konsolga yoziladi.
 */
const TECHNICAL_ERROR =
  /PGRST\d+|PostgREST|Supabase|row-level security|relation .* does not exist|column .* does not exist|violates|duplicate key|syntax error|malformed|invalid input syntax|null value in column|more than one relationship|could not|Failed to fetch|authorization|JWT|insert into|update .* set |select .* from /i;

export function friendlyError(scope: string, raw: string | null | undefined, fallbackText: string): string {
  const text = (raw ?? '').trim();
  if (!text) return fallbackText;
  if (TECHNICAL_ERROR.test(text)) {
    logFailure(scope, text);
    return fallbackText;
  }
  return text;
}

// ------------------------------------------------------------------------ formalar
export function Field({
  label,
  children,
  hint,
  className,
}: {
  label: string;
  children: React.ReactNode;
  hint?: string;
  className?: string;
}) {
  return (
    <label className={cn('block space-y-1.5', className)}>
      <span className="text-xs font-semibold uppercase tracking-wide text-keleshek-muted">{label}</span>
      {children}
      {hint && <span className="block text-xs text-keleshek-muted">{hint}</span>}
    </label>
  );
}

const INPUT =
  'w-full rounded-xl border border-keleshek-border bg-white px-3 py-2.5 text-sm outline-none transition-colors focus:border-keleshek-purple disabled:bg-keleshek-surface disabled:text-keleshek-muted';

export function TextInput({
  value,
  onChange,
  placeholder,
  type = 'text',
  disabled,
  className,
  list,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
  disabled?: boolean;
  className?: string;
  list?: string;
}) {
  return (
    <input
      type={type}
      value={value}
      list={list}
      disabled={disabled}
      placeholder={placeholder}
      onChange={e => onChange(e.target.value)}
      className={cn(INPUT, className)}
    />
  );
}

export function NumberInput({
  value,
  onChange,
  placeholder,
  disabled,
  min,
  step,
}: {
  value: number | null;
  onChange: (v: number | null) => void;
  placeholder?: string;
  disabled?: boolean;
  min?: number;
  step?: number;
}) {
  return (
    <input
      type="number"
      value={value ?? ''}
      min={min}
      step={step}
      disabled={disabled}
      placeholder={placeholder}
      onChange={e => onChange(e.target.value === '' ? null : Number(e.target.value))}
      className={INPUT}
    />
  );
}

export function TextArea({
  value,
  onChange,
  rows = 3,
  placeholder,
  disabled,
}: {
  value: string;
  onChange: (v: string) => void;
  rows?: number;
  placeholder?: string;
  disabled?: boolean;
}) {
  return (
    <textarea
      value={value}
      rows={rows}
      disabled={disabled}
      placeholder={placeholder}
      onChange={e => onChange(e.target.value)}
      className={cn(INPUT, 'resize-y leading-relaxed')}
    />
  );
}

export function Select({
  value,
  onChange,
  options,
  placeholder,
  disabled,
  className,
}: {
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <div className={cn('relative', className)}>
      <select
        value={value}
        disabled={disabled}
        onChange={e => onChange(e.target.value)}
        className={cn(INPUT, 'appearance-none pr-9')}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map(o => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown size={15} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-keleshek-muted" />
    </div>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        'inline-flex items-center gap-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50',
        checked ? 'text-keleshek-ink' : 'text-keleshek-muted'
      )}
    >
      <span
        className={cn(
          'relative h-6 w-11 rounded-full border transition-colors',
          checked ? 'border-keleshek-purple bg-keleshek-purple' : 'border-keleshek-border bg-keleshek-surface'
        )}
      >
        <span
          className={cn(
            'absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all',
            checked ? 'left-5.5' : 'left-0.5'
          )}
        />
      </span>
      {label}
    </button>
  );
}

export function SearchBox({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  const t = useT();
  return (
    <div className="relative min-w-[200px] flex-1">
      <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-keleshek-muted" />
      <input
        value={value}
        placeholder={placeholder ?? t('Qidirish...')}
        onChange={e => onChange(e.target.value)}
        className={cn(INPUT, 'pl-9')}
      />
    </div>
  );
}

export function Toolbar({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-wrap items-center gap-2">{children}</div>;
}

// ------------------------------------------------------------------- jadval/view'lar
export interface Column<T> {
  key: string;
  label: string;
  render: (row: T) => React.ReactNode;
  className?: string;
}

export function DataTable<T>({
  rows,
  columns,
  keyOf,
  onRowClick,
  empty,
  loading,
}: {
  rows: T[];
  columns: Column<T>[];
  keyOf: (row: T, index: number) => string;
  onRowClick?: (row: T) => void;
  empty?: string;
  loading?: boolean;
}) {
  const t = useT();
  if (loading) return <Rows count={4} />;
  if (!rows.length) return <p className="rounded-2xl bg-keleshek-surface px-4 py-6 text-center text-sm text-keleshek-muted">{empty ?? t('Yozuv topilmadi.')}</p>;
  return (
    <div className="-mx-5 overflow-x-auto px-5">
      <table className="w-full min-w-[720px] border-collapse text-sm">
        <thead>
          <tr className="border-b border-keleshek-border text-left">
            {columns.map(c => (
              <th key={c.key} className={cn('whitespace-nowrap px-3 py-2.5 text-xs font-bold uppercase tracking-wide text-keleshek-muted', c.className)}>
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr
              key={keyOf(row, i)}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              className={cn(
                'border-b border-keleshek-border/60 last:border-0',
                onRowClick && 'cursor-pointer transition-colors hover:bg-keleshek-purple-glow/40'
              )}
            >
              {columns.map(c => (
                <td key={c.key} className={cn('px-3 py-3 align-middle', c.className)}>
                  {c.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Rows({ count = 5 }: { count?: number }) {
  return (
    <div className="space-y-2" aria-hidden="true">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="h-11 animate-pulse rounded-2xl bg-keleshek-purple-glow" />
      ))}
    </div>
  );
}

/** Offset-based sahifalash: jami qatorlar soni serverdan kelmaydi (lokal
 *  stack Content-Range'ni qo'llab-quvvatlamaydi), shuning uchun "keyingi"
 *  tugma bo'sh javobda o'chadi. */
export function Pager({
  from,
  pageSize,
  loaded,
  onPrev,
  onNext,
}: {
  from: number;
  pageSize: number;
  loaded: number;
  onPrev: () => void;
  onNext: () => void;
}) {
  const t = useT();
  return (
    <div className="flex items-center justify-between gap-3 text-sm text-keleshek-muted">
      <p>{t('{from}–{to} qatorlar', { from: from + 1, to: from + loaded })}</p>
      <div className="flex items-center gap-2">
        <IconButton icon={ChevronLeft} label={t('Oldingi')} onClick={onPrev} disabled={from <= 0} />
        <span className="text-xs font-semibold">{t('{page}-sahifa', { page: Math.floor(from / pageSize) + 1 })}</span>
        <IconButton icon={ChevronRight} label={t('Keyingi')} onClick={onNext} disabled={loaded < pageSize} />
      </div>
    </div>
  );
}

// ----------------------------------------------------------------------- modal/drawer
export function Modal({
  open,
  title,
  onClose,
  children,
  footer,
  wide,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  wide?: boolean;
}) {
  const t = useT();
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-keleshek-ink/45 p-4 sm:items-center">
      <div className={cn('clay w-full rounded-4xl bg-white p-6', wide ? 'max-w-3xl' : 'max-w-lg')}>
        <div className="flex items-start justify-between gap-4">
          <h3 className="font-display text-lg font-bold tracking-tight text-keleshek-ink">{title}</h3>
          <IconButton icon={X} label={t('Yopish')} onClick={onClose} />
        </div>
        <div className="mt-4 space-y-4">{children}</div>
        {footer && <div className="mt-6 flex flex-wrap justify-end gap-2">{footer}</div>}
      </div>
    </div>
  );
}

export function Drawer({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const t = useT();
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-keleshek-ink/35" onClick={onClose}>
      <aside
        className="h-full w-full max-w-xl overflow-y-auto border-l border-keleshek-border bg-white p-6 shadow-2xl"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <h3 className="font-display text-lg font-bold tracking-tight text-keleshek-ink">{title}</h3>
          <IconButton icon={X} label={t('Yopish')} onClick={onClose} />
        </div>
        <div className="mt-5 space-y-5">{children}</div>
      </aside>
    </div>
  );
}

/**
 * Xavfli amal uchun tasdiqlash. `word` berilsa — foydalanuvchi oʻsha so'zni
 * yozmaguncha tugma oʻchib turadi (o'chirish kabi qaytarib bo'lmaydigan amallar).
 */
export function ConfirmPanel({
  title,
  description,
  word,
  busy,
  onConfirm,
  onCancel,
  confirmLabel,
  children,
}: {
  title: string;
  description: string;
  word?: string;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  confirmLabel?: string;
  children?: React.ReactNode;
}) {
  const t = useT();
  const [typed, setTyped] = useState('');
  const ready = !word || typed.trim() === word;
  return (
    <Modal
      open
      title={title}
      onClose={onCancel}
      footer={
        <>
          <Button variant="ghost" onClick={onCancel}>
            {t('Bekor qilish')}
          </Button>
          <Button variant="danger" busy={busy} disabled={!ready} onClick={onConfirm}>
            {confirmLabel ?? t('Tasdiqlash')}
          </Button>
        </>
      }
    >
      <Note tone="warn">{description}</Note>
      {children}
      {word && (
        <Field label={t('Tasdiqlash uchun “{word}” deb yozing', { word })}>
          <TextInput value={typed} onChange={setTyped} placeholder={word} />
        </Field>
      )}
    </Modal>
  );
}

// ---------------------------------------------------------------------- ish natijasi
export function useAction(onDone?: () => void) {
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: 'good' | 'error'; text: string } | null>(null);

  const run = useCallback(
    async (key: string, task: () => Promise<{ error: string | null } | void | unknown>, successText?: string) => {
      setBusy(key);
      setNotice(null);
      try {
        const result = (await task()) as { error?: string | null } | void;
        if (result && result.error) {
          setNotice({ tone: 'error', text: friendlyError('action', result.error, tr(ACTION_FAILED)) });
          return false;
        }
        setNotice({ tone: 'good', text: successText ?? tr('Bajarildi.') });
        onDone?.();
        return true;
      } catch (err) {
        const raw = err instanceof Error ? err.message : String(err);
        setNotice({ tone: 'error', text: friendlyError('action', raw, tr(ACTION_FAILED)) });
        return false;
      } finally {
        setBusy(null);
      }
    },
    [onDone]
  );

  return { busy, notice, setNotice, run };
}

export function Clamped({ text, lines = 2 }: { text: string | null | undefined; lines?: number }) {
  return (
    <span
      className="block text-keleshek-muted"
      style={{
        display: '-webkit-box',
        WebkitLineClamp: lines,
        WebkitBoxOrient: 'vertical',
        overflow: 'hidden',
      }}
    >
      {text || '—'}
    </span>
  );
}
