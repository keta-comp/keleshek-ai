import { useLayoutEffect, useRef, useState, type RefObject } from 'react';
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from 'framer-motion';

/**
 * Bosh sahifa bo‘ylab tepadan pastgacha cho‘ziluvchan «yo‘l» — scroll
 * bosqichida o‘zi bilan chizilib boradi, bekatlarda yorug‘ nuqtalar
 * yonadi. Dekorativ: aria-hidden, pointer-events yo‘q, matn ostida.
 *
 * SVG viewBox 0 0 100 1000 + preserveAspectRatio="none": yo‘l foizli
 * koordinatalarda turadi va konteyner balandligiga mos cho‘ziladi;
 * vectorEffect chiziq qalinligini har qanday o‘lchamda tekis saqlaydi.
 */
const PATH_D =
  'M 50 0 C 30 110 70 190 50 300 C 32 400 68 490 50 600 C 30 700 72 810 50 930 C 44 965 46 985 50 1000';

const VIEW_H = 1000;
const SAMPLES = 121;
/** Yo‘l bo‘yidagi bekatlar (0..1) — sahifa bo‘limlari o‘rtasiga taxminan to‘g‘ri keladi. */
const STOPS = [0.16, 0.38, 0.58, 0.76, 0.93];

interface Pt {
  x: number;
  y: number;
}

function StopDot({ progress, at, point }: { progress: MotionValue<number>; at: number; point: Pt }) {
  const scale = useTransform(progress, [at - 0.06, at - 0.005], [0.2, 1]);
  const opacity = useTransform(progress, [at - 0.06, at - 0.005], [0, 1]);
  return (
    <motion.span
      style={{
        left: `${point.x * 100}%`,
        top: `${point.y * 100}%`,
        marginLeft: -6,
        marginTop: -6,
        scale,
        opacity,
      }}
      className="absolute h-3 w-3"
    >
      <span className="block h-2 w-2 translate-x-0.5 translate-y-0.5 rounded-full bg-white shadow-[0_0_0_3px_rgba(91,61,245,0.28)]" />
    </motion.span>
  );
}

export default function ScrollPath({ targetRef }: { targetRef: RefObject<HTMLElement | null> }) {
  const reduced = useReducedMotion();
  const pathRef = useRef<SVGPathElement>(null);
  const [points, setPoints] = useState<Pt[] | null>(null);
  // useTransform ichidagi closure eskirib qolmasligi uchun nuqtalar refda.
  const pointsRef = useRef<Pt[] | null>(null);
  pointsRef.current = points;

  // Foizli koordinatalar konteyner o‘lchamiga bog‘liq emas — bir marta o‘lchanadi.
  useLayoutEffect(() => {
    const path = pathRef.current;
    if (!path) return;
    const total = path.getTotalLength();
    const pts: Pt[] = [];
    for (let i = 0; i < SAMPLES; i++) {
      const p = path.getPointAtLength((total * i) / (SAMPLES - 1));
      pts.push({ x: p.x / 100, y: p.y / VIEW_H });
    }
    setPoints(pts);
  }, []);

  const { scrollYProgress } = useScroll({
    target: targetRef,
    // `end 100%` — `end end` bilan bir xil, lekin ViewTimeline presetiga
    // tushmaydi (faol JS tinglovchi majburlanadi; ayrim brauzerlarda
    // subject'li view-timeline bir marta hisoblanib qotib qoladi).
    offset: ['start start', 'end 100%'],
  });
  const progress = useSpring(scrollYProgress, { stiffness: 55, damping: 20, mass: 0.5 });
  // `prefers-reduced-motion`: chiziq to‘liq chizilgan holatda turadi, bekatlar yoniq.
  const staticProgress = useMotionValue(1);
  const dotProgress = reduced ? staticProgress : progress;
  const pathLength = reduced ? 1 : progress;

  // Nuqtalar 0..1 fraksiyalarda (pts.x = p.x/100, pts.y = p.y/1000).
  const pointAt = (p: number): Pt | null => {
    const pts = pointsRef.current;
    if (!pts) return null;
    const f = Math.min(1, Math.max(0, p));
    const pos = f * (pts.length - 1);
    const i = Math.floor(pos);
    const j = Math.min(pts.length - 1, i + 1);
    const k = pos - i;
    return {
      x: pts[i].x + (pts[j].x - pts[i].x) * k,
      y: pts[i].y + (pts[j].y - pts[i].y) * k,
    };
  };

  const headLeft = useTransform(progress, p => {
    const pt = pointAt(p);
    return pt ? `${pt.x * 100}%` : '50%';
  });
  const headTop = useTransform(progress, p => {
    const pt = pointAt(p);
    return pt ? `${pt.y * 100}%` : '0%';
  });
  const headOpacity = useTransform(progress, p => (pointsRef.current && p > 0.004 ? 1 : 0));

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0">
      <svg className="h-full w-full" viewBox={`0 0 100 ${VIEW_H}`} preserveAspectRatio="none" fill="none">
        <defs>
          <linearGradient id="scroll-path-grad" x1="0" y1="0" x2="0" y2={VIEW_H} gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#a08bff" />
            <stop offset="55%" stopColor="#7c5cff" />
            <stop offset="100%" stopColor="#5b3df5" />
          </linearGradient>
        </defs>
        <motion.path
          ref={pathRef}
          d={PATH_D}
          stroke="url(#scroll-path-grad)"
          strokeWidth={9}
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          opacity={0.12}
          style={{ pathLength }}
        />
        <motion.path
          d={PATH_D}
          stroke="url(#scroll-path-grad)"
          strokeWidth={2.5}
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          opacity={0.45}
          style={{ pathLength }}
        />
      </svg>

      {points && !reduced && (
        <motion.span
          style={{ left: headLeft, top: headTop, opacity: headOpacity, marginLeft: -9, marginTop: -9 }}
          className="absolute h-[18px] w-[18px]"
        >
          <span className="absolute inset-0 rounded-full bg-keleshek-purple/35 blur-[7px]" />
          <span className="absolute inset-[4px] rounded-full bg-keleshek-purple-dark shadow-[0_0_14px_rgba(91,61,245,0.85)]" />
        </motion.span>
      )}

      {points &&
        STOPS.map((at, i) => {
          const idx = Math.round(at * (points.length - 1));
          return <StopDot key={i} progress={dotProgress} at={at} point={points[idx]} />;
        })}
    </div>
  );
}
