/**
 * Universitet katalogini bir marta o'qib beradi.
 *
 * Sahifalar `src/data/universities.ts` massivini to'g'ridan-to'g'ri emas, shu
 * hook orqali o'qiydi: sonlar va dasturlar backend ulangan holda ma'lumot
 * bazasidan keladi, aks holda statik nusxadan (holati `notice`da yoziladi).
 */
import { useEffect, useState } from 'react';
import { loadUniversityCatalog, type UniversityCatalog } from '../lib/universitySource';

export function useUniversityCatalog(): UniversityCatalog | null {
  const [catalog, setCatalog] = useState<UniversityCatalog | null>(null);

  useEffect(() => {
    let alive = true;
    void loadUniversityCatalog().then(c => {
      if (alive) setCatalog(c);
    });
    return () => {
      alive = false;
    };
  }, []);

  return catalog;
}
