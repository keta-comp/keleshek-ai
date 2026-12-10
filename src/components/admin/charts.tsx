/**
 * Admin analogik grafiklari. Maʼlumotlar faqat serverdan kelgan haqiqiy
 * qatorlar — `admin_stats` / `admin_reports` natijalari.
 */
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatNumber } from '../../i18n';
import { useT } from '../../i18n/hooks';

const AXIS = { fontSize: 11, fill: '#7c7595' } as const;

export function BarSeries({
  data,
  xKey,
  yKey,
  height = 200,
  label = 'Soni',
  color = '#7c5cff',
}: {
  data: Record<string, unknown>[];
  xKey: string;
  yKey: string;
  height?: number;
  label?: string;
  color?: string;
}) {
  const t = useT();
  if (!data.length) return <p className="py-8 text-center text-sm text-keleshek-muted">{t('Koʻrsatkich yetarli emas.')}</p>;
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -18 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#eee7fb" vertical={false} />
          <XAxis dataKey={xKey} tick={AXIS} tickLine={false} axisLine={false} interval="preserveStartEnd" />
          <YAxis tick={AXIS} tickLine={false} axisLine={false} allowDecimals={false} width={48} />
          <Tooltip
            contentStyle={{ borderRadius: 14, border: '1px solid #e6e0f5', fontSize: 12 }}
            formatter={(value: number) => [value, t(label)]}
          />
          <Bar dataKey={yKey} fill={color} radius={[6, 6, 0, 0]} maxBarSize={38} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function AreaSeries({
  data,
  xKey,
  yKey,
  height = 220,
  label = 'Faollik',
}: {
  data: Record<string, unknown>[];
  xKey: string;
  yKey: string;
  height?: number;
  label?: string;
}) {
  const t = useT();
  if (!data.length) return <p className="py-8 text-center text-sm text-keleshek-muted">{t('Koʻrsatkich yetarli emas.')}</p>;
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -18 }}>
          <defs>
            <linearGradient id="adminArea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#7c5cff" stopOpacity={0.35} />
              <stop offset="100%" stopColor="#7c5cff" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#eee7fb" vertical={false} />
          <XAxis dataKey={xKey} tick={AXIS} tickLine={false} axisLine={false} interval="preserveStartEnd" />
          <YAxis tick={AXIS} tickLine={false} axisLine={false} allowDecimals={false} width={48} />
          <Tooltip
            contentStyle={{ borderRadius: 14, border: '1px solid #e6e0f5', fontSize: 12 }}
            formatter={(value: number) => [value, t(label)]}
          />
          <Area type="monotone" dataKey={yKey} stroke="#7c5cff" strokeWidth={2} fill="url(#adminArea)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Gorizontal taqsimot (top kasblar, yoʻnalishlar, hududlar). */
export function RankBars({
  rows,
  unit = '',
}: {
  rows: { label: string; value: number }[];
  /** Birlikbelgisi — chaqiruvchi tomondan tarjima qilingan holda keladi. */
  unit?: string;
}) {
  const t = useT();
  if (!rows.length) return <p className="py-6 text-center text-sm text-keleshek-muted">{t('Maʼlumot yoʻq.')}</p>;
  const max = Math.max(...rows.map(r => r.value), 1);
  return (
    <ul className="space-y-2.5">
      {rows.map(r => (
        <li key={r.label} className="space-y-1">
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="truncate font-semibold text-keleshek-ink">{r.label}</span>
            <span className="shrink-0 tabular-nums text-keleshek-muted">
              {formatNumber(r.value)}
              {unit ? ` ${unit}` : ''}
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-keleshek-purple-glow">
            <div className="h-full rounded-full bg-keleshek-purple" style={{ width: `${Math.round((r.value / max) * 100)}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
