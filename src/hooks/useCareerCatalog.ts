/**
 * Kasblar katalogini bir marta o'qib beradi (`loadCareerCatalog`).
 *
 * Sahifalar `src/data/careers.ts` massivini to'g'ridan-to'g'ri emas, shu hook
 * orqali o'qiydi: admin panelidagi tahrirlar ma'lumot bazasida turadi, ular
 * shu yo'l bilan ko'rinadi. Manba `catalog.source`da, eslatma `notice`da.
 */
import { useEffect, useState } from 'react';
import { loadCareerCatalog, type CareerCatalog } from '../lib/careerSource';

export function useCareerCatalog(): CareerCatalog | null {
  const [catalog, setCatalog] = useState<CareerCatalog | null>(null);

  useEffect(() => {
    let alive = true;
    void loadCareerCatalog().then(result => {
      if (alive) setCatalog(result);
    });
    return () => {
      alive = false;
    };
  }, []);

  return catalog;
}
