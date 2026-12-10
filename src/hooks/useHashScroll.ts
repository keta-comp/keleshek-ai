import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const NAV_OFFSET = 112; // sticky navbar + scroll-mt bo'shlig'i

/**
 * SPA da `/#bo'lim` havolalari o'zi scroll qilmaydi.
 * `behavior: 'instant'` — `html { scroll-behavior: smooth }` bo'lsa ham
 * animatsiyani chetlab o'tadi: smooth scroll DOM yangilanishida bekor bo'lib,
 * sahifa orada to'xtab qolardi.
 */
export default function useHashScroll() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (!hash) return;
    const id = decodeURIComponent(hash.slice(1));
    let frame = 0;

    const scrollToTarget = (attempt: number) => {
      const el = document.getElementById(id);
      if (el) {
        const top = el.getBoundingClientRect().top + window.scrollY - NAV_OFFSET;
        window.scrollTo({ top: Math.max(top, 0), left: 0, behavior: 'instant' });
        return;
      }
      // Sahifa lazy load bilan kech mount bo'lsa bir necha kadrinte kutamiz.
      if (attempt < 30) frame = requestAnimationFrame(() => scrollToTarget(attempt + 1));
    };

    scrollToTarget(0);
    return () => cancelAnimationFrame(frame);
  }, [pathname, hash]);
}
