import { useEffect, useState } from 'react';
import { loadFanCourses, type FanCourseMap } from '../lib/fanCourses';

/**
 * Fan kaliti → kurslar indeksi bir marta yuklanadi: yo'nalish va kasb
 * sahifalaridagi kartalar bitta ro'yxatdan foydalanadi. `null` — so'rov
 * bajarilmadi yoki hali kelgan emas (bo'lim shunda ko'rsatilmaydi).
 */
export function useFanCourses(): FanCourseMap | null {
  const [map, setMap] = useState<FanCourseMap | null>(null);

  useEffect(() => {
    let alive = true;
    void loadFanCourses().then(next => {
      if (alive) setMap(next);
    });
    return () => {
      alive = false;
    };
  }, []);

  return map;
}
