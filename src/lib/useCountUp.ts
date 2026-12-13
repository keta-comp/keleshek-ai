import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';

/**
 * Son «kopib chiqish» effekti: qiymat o'sganda sekin, kamayganda darhol o'tiradi.
 * `target === null` — ma'lumot hali yo'q, hech narsa chizilmaydi.
 */
export default function useCountUp(target: number | null): {
  value: number | null;
  bumped: boolean;
} {
  const reduce = useReducedMotion();
  const [value, setValue] = useState<number | null>(target);
  const [bumped, setBumped] = useState(false);
  const fromRef = useRef<number>(target ?? 0);
  const prevRef = useRef<number | null>(target);

  useEffect(() => {
    if (target === null) {
      setValue(null);
      prevRef.current = null;
      return;
    }
    const grew = prevRef.current !== null && target > prevRef.current;
    prevRef.current = target;
    let clear = 0;
    if (grew) {
      setBumped(true);
      clear = window.setTimeout(() => setBumped(false), 1400);
    }
    if (fromRef.current === target || reduce) {
      setValue(target);
      fromRef.current = target;
      return () => window.clearTimeout(clear);
    }
    const from = fromRef.current;
    const started = performance.now();
    const duration = 800;
    let raf = 0;
    const settle = () => {
      setValue(target);
      fromRef.current = target;
    };
    /* Yashirin tabda requestAnimationFrame umuman ishlamaydi — son
       orada qolmasligi uchun qiymat taymer bilan ham yopiladi. */
    const fallback = setTimeout(settle, duration + 80);
    const step = (now: number) => {
      const p = Math.min(1, (now - started) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setValue(Math.round(from + (target - from) * eased));
      if (p < 1) raf = requestAnimationFrame(step);
      else settle();
    };
    raf = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(fallback);
      clearTimeout(clear);
    };
  }, [target, reduce]);

  return { value, bumped };
}
