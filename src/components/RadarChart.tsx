import { useT } from '../i18n/hooks';

interface RadarAxis {
  label: string;
  value: number;
}

interface RadarChartProps {
  axes: RadarAxis[];
  size?: number;
  color?: string;
}

export default function RadarChart({ axes, size = 320, color = '#7C5CFF' }: RadarChartProps) {
  const t = useT();
  const center = size / 2;
  const radius = center - 54;
  const angleFor = (i: number) => (Math.PI * 2 * i) / axes.length - Math.PI / 2;

  const pointAt = (i: number, ratio: number) => {
    const angle = angleFor(i);
    return [center + Math.cos(angle) * radius * ratio, center + Math.sin(angle) * radius * ratio] as const;
  };

  const rings = [0.25, 0.5, 0.75, 1];
  const dataPoints = axes.map((axis, i) => pointAt(i, Math.max(0.04, axis.value / 100)));

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      style={{ maxWidth: size, width: '100%', height: 'auto' }}
      role="img"
      aria-label={t("Ko'nikmalar radari")}
    >
      <title>{t("Ko'nikmalar radari")}</title>
      {rings.map(ratio => (
        <polygon
          key={ratio}
          points={axes.map((_, i) => pointAt(i, ratio).join(',')).join(' ')}
          fill="none"
          stroke="#ECE7FB"
          strokeWidth={1}
        />
      ))}

      {axes.map((_, i) => {
        const [x, y] = pointAt(i, 1);
        return <line key={i} x1={center} y1={center} x2={x} y2={y} stroke="#ECE7FB" strokeWidth={1} />;
      })}

      <polygon
        points={dataPoints.map(p => p.join(',')).join(' ')}
        fill={`${color}26`}
        stroke={color}
        strokeWidth={2}
        strokeLinejoin="round"
      />

      {dataPoints.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={4} fill={color} stroke="#fff" strokeWidth={2}>
          <title>{`${t(axes[i].label)}: ${axes[i].value}%`}</title>
        </circle>
      ))}

      {axes.map((axis, i) => {
        const [x, y] = pointAt(i, 1.22);
        return (
          <g key={axis.label}>
            <title>{`${t(axis.label)}: ${axis.value}%`}</title>
            <text
              x={x}
              y={y}
              textAnchor={Math.abs(x - center) < 6 ? 'middle' : x > center ? 'start' : 'end'}
              className="fill-[#6A6482] font-sans"
              fontSize={12}
              fontWeight={600}
            >
              {t(axis.label)}
            </text>
            <text
              x={x}
              y={y + 15}
              textAnchor={Math.abs(x - center) < 6 ? 'middle' : x > center ? 'start' : 'end'}
              className="fill-[#5B3DF5] font-sans"
              fontSize={12}
              fontWeight={700}
            >
              {axis.value}%
            </text>
          </g>
        );
      })}
    </svg>
  );
}
