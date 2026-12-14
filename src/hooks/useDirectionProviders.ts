import { useEffect, useState } from 'react';
import { loadDirectionProviders, type DirectionProviderIndex } from '../lib/directionProviders';

/**
 * Yo'nalish → OTMlar ko'rsatkichi bir marta yuklanadi: katalog bilan parallel
 * keladi, natijasi har qator uchun bir xil. `null` — server ma'lumoti yo'q.
 */
export function useDirectionProviders(): DirectionProviderIndex | null {
  const [index, setIndex] = useState<DirectionProviderIndex | null>(null);

  useEffect(() => {
    let alive = true;
    void loadDirectionProviders().then(next => {
      if (alive) setIndex(next);
    });
    return () => {
      alive = false;
    };
  }, []);

  return index;
}
