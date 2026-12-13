import { useEffect, useState } from 'react';
import { loadDirectionCatalog, type DirectionCatalog } from '../lib/directionSource';

/**
 * Kasb → rasmiy yo'nalish katalogi bir marta yuklanadi: sahifalar uni prop
 * sifatida oladi, har komponent qayta so'rov yubormaydi.
 */
export function useDirectionCatalog(): DirectionCatalog | null {
  const [catalog, setCatalog] = useState<DirectionCatalog | null>(null);

  useEffect(() => {
    let alive = true;
    void loadDirectionCatalog().then(c => {
      if (alive) setCatalog(c);
    });
    return () => {
      alive = false;
    };
  }, []);

  return catalog;
}
