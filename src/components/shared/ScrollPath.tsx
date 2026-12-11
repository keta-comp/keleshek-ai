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
 * Bosh sahifa bo‘ylab tepadan pastgacha cho‘ziluvchan ikki paralle «yo‘l» —
 * chap va o‘ng tomonlarda simmetrik, scroll bosqichida o‘zlari bilan
 * chizilib boradi, bekatlarda yorug‘ nuqtalar yonadi. Dekorativ:
 * aria-hidden, pointer-events yo‘q, matn ostida.
 *
 * SVG viewBox 0 0 100 1000 + preserveAspectRatio="none": yo‘llar foizli
 * koordinatalarda turadi va konteyner balandligiga mos cho‘ziladi;
 * vectorEffect chiziq qalinligini har qanday o‘lchamda tekis saqlaydi.
 */
const SIDE_PATHS = [
  // Chap yo‘l (markazi 20%): to‘lqin chetlarga borib qolmasligi uchun
  // amplitudasi markaziy variantdan kichik (6–34% oralig‘ida).
  'M 20 0 C 32 110 8 190 20 300 C 34 400 6 490 20 600 C 32 700 8 810 20 930 C 26 965 24 985 20 1000',
  // O‘ng yo‘l — chapning 50% o‘qi atrofida aksi (x' = 100 − x).
  'M 80 0 C 68 110 92 190 80 300 C 66 400 94 490 80 600 C 68 700 92 810 80 930 C 74 965 76 985 80 1000',
];

const VIEW_H = 1000;
const SAMPLES = 121;
/** Yo‘l bo‘yidagi bekatlar (0..1) — sahifa bo‘limlari o‘rtasiga taxminan to‘g‘ri keladi. */
const STOPS = [0.16, 0.38, 0.58, 0.76, 0.93];

interface Pt {
  x: number;
  y: number;
}

/** Nuqtalar massivida p (0..1) bo‘yicha chiziqli interpolatsiya. */
function sampleAt(pts: Pt[], p: number): Pt | null {
  if (!pts.length) return null;
  const f = Math.min(1, Math.max(0, p));
  const pos = f * (pts.length - 1);
  const i = Math.floor(pos);
  const j = Math.min(pts.length - 1, i + 1);
  const k = pos - i;
  return {
    x: pts[i].x + (pts[j].x - pts[i].x) * k,
    y: pts[i].y + (pts[j].y - pts[i].y) * k,
  };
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

/** Yo‘l «boshi» — scroll bosqichi bilan siljiydigan yorug‘ nuqta. */
function HeadDot({
  progress,
  pointsRef,
  side,
}: {
  progress: MotionValue<number>;
  pointsRef: RefObject<Pt[][] | null>;
  side: number;
}) {
  const left = useTransform(progress, p => {
    const pt = sampleAt(pointsRef.current?.[side] ?? [], p);
    return pt ? `${pt.x * 100}%` : '50%';
  });
  const top = useTransform(progress, p => {
    const pt = sampleAt(pointsRef.current?.[side] ?? [], p);
    return pt ? `${pt.y * 100}%` : '0%';
  });
  const opacity = useTransform(progress, p => (pointsRef.current?.[side]?.length && p > 0.004 ? 1 : 0));

  return (
    <motion.span
      style={{ left, top, opacity, marginLeft: -9, marginTop: -9 }}
      className="absolute h-[18px] w-[18px]"
    >
      <span className="absolute inset-0 rounded-full bg-keleshek-purple/35 blur-[7px]" />
      <span className="absolute inset-[4px] rounded-full bg-keleshek-purple-dark shadow-[0_0_14px_rgba(91,61,245,0.85)]" />
    </motion.span>
  );
}

export default function ScrollPath({ targetRef }: { targetRef: RefObject<HTMLElement | null> }) {
  const reduced = useReducedMotion();
  const pathRefs = useRef<(SVGPathElement | null)[]>([]);
  const [points, setPoints] = useState<Pt[][] | null>(null);
  // useTransform ichidagi closure eskirib qolmasligi uchun nuqtalar refda.
  const pointsRef = useRef<Pt[][] | null>(null);
  pointsRef.current = points;

  // Foizli koordinatalar konteyner o‘lchamiga bog‘liq emas — bir marta o‘lchanadi.
  useLayoutEffect(() => {
    const pts: Pt[][] = [];
    for (const path of pathRefs.current) {
      if (!path) {
        pts.push([]);
        continue;
      }
      const total = path.getTotalLength();
      const arr: Pt[] = [];
      for (let i = 0; i < SAMPLES; i++) {
        const p = path.getPointAtLength((total * i) / (SAMPLES - 1));
        arr.push({ x: p.x / 100, y: p.y / VIEW_H });
      }
      pts.push(arr);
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
  // `prefers-reduced-motion`: chiziqlar to‘liq chizilgan holatda turadi, bekatlar yoniq.
  const staticProgress = useMotionValue(1);
  const dotProgress = reduced ? staticProgress : progress;
  const pathLength = reduced ? 1 : progress;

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
        {SIDE_PATHS.map((d, i) => (
          <g key={i}>
            <motion.path
              ref={el => {
                pathRefs.current[i] = el;
              }}
              d={d}
              stroke="url(#scroll-path-grad)"
              strokeWidth={9}
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
              opacity={0.12}
              style={{ pathLength }}
            />
            <motion.path
              d={d}
              stroke="url(#scroll-path-grad)"
              strokeWidth={2.5}
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
              opacity={0.45}
              style={{ pathLength }}
            />
          </g>
        ))}
      </svg>

      {points && !reduced && (
        <>
          {SIDE_PATHS.map((_, side) => (
            <HeadDot key={side} progress={progress} pointsRef={pointsRef} side={side} />
          ))}
        </>
      )}

      {points &&
        SIDE_PATHS.map((_, side) =>
          STOPS.map((at, i) => {
            const pts = points[side];
            const idx = Math.round(at * (pts.length - 1));
            if (!pts[idx]) return null;
            return <StopDot key={`${side}-${i}`} progress={dotProgress} at={at} point={pts[idx]} />;
          }),
        )}
    </div>
  );
}
