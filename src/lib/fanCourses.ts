/**
 * Fan kaliti → kurslar (`course_fans`, 20261219180000).
 *
 * Kasb/yo'nalish fanlari va kurs kategoriyalari uch xil yozilgani uchun
 * solishtirish bazadagi `fan_key` kaliti orqali qilinadi. Bu modul JS'da
 * **ikkinchi normalizator yozmaydi**: kalitlar `career_subjects.fan_key`,
 * `study_directions.fan1_key/fan2_key` GENERATED ustunlaridan olinadi.
 * Kalit bo'lmasa (statik kataloq yoki migratsiyasiz baza) bo'lim umuman
 * ko'rsatilmaydi — «kurs yo'q» deb noto'g'ri xabar berilmaydi.
 */
import { isSupabaseConfigured, supabase } from './supabase';

export interface FanCourse {
  id: string;
  title: string;
  category: string;
  isFree: boolean;
  lessonCount: number | null;
  /** Kartaga tushish sababi — mos kelgan kalitlar (`ana-tili`, `informatika`). */
  matched: string[];
}

export type FanCourseMap = Map<string, FanCourse[]>;

let cached: Promise<FanCourseMap> | null = null;

/** Bitta so'rovlar juftligi: `course_fans` (kichik jadval) + kurslar. */
export function loadFanCourses(force = false): Promise<FanCourseMap> {
  if (!cached || force) cached = build();
  return cached;
}

async function build(): Promise<FanCourseMap> {
  if (!isSupabaseConfigured) return new Map();
  const { data: links, error } = await supabase
    .from('course_fans')
    .select('course_id, fan_key')
    .limit(1000);
  if (error || !links?.length) return new Map();

  const ids = [...new Set(links.map(l => String(l.course_id)).filter(Boolean))];
  if (!ids.length) return new Map();
  const { data: rows } = await supabase
    .from('courses')
    .select('id, title, category, is_free, lesson_count')
    .in('id', ids)
    .eq('status', 'published');
  if (!rows?.length) return new Map();

  const byId = new Map<string, FanCourse>(
    rows.map(r => [
      String(r.id),
      {
        id: String(r.id),
        title: String(r.title ?? ''),
        category: String(r.category ?? ''),
        isFree: Boolean(r.is_free),
        lessonCount: Number.isFinite(Number(r.lesson_count)) ? Number(r.lesson_count) : null,
        matched: [],
      },
    ]),
  );

  // Ko'proq fanga mos kurs tepaga: har kalit ostida bir xil kurs takrorlanadi.
  const matched = new Map<string, string[]>();
  links.forEach(l => {
    const key = String(l.fan_key ?? '');
    const id = String(l.course_id);
    if (!key || !byId.has(id)) return;
    matched.set(id, [...(matched.get(id) ?? []), key]);
  });

  const out: FanCourseMap = new Map();
  matched.forEach((keys, id) => {
    const course = { ...(byId.get(id) as FanCourse), matched: keys };
    keys.forEach(key => {
      const list = out.get(key) ?? [];
      list.push(course);
      out.set(key, list);
    });
  });
  out.forEach(list => {
    list.sort((a, b) => b.matched.length - a.matched.length);
    list.length = Math.min(list.length, 6);
  });
  return out;
}

/**
 * Kalit → fan nomi: kartada «sabab» yozuvi kalitning o'zi emas, yo'nalishdagi
 * fan nomi bo'ladi (o'quvchi `ana-tili` ni o'qiy olmaydi).
 */
export function directionFanLabels(dir: {
  fan1Key: string | null;
  fan2Key: string | null;
  fan1: string;
  fan2: string;
}): Record<string, string> {
  const out: Record<string, string> = {};
  if (dir.fan1Key) out[dir.fan1Key] = dir.fan1;
  if (dir.fan2Key && !out[dir.fan2Key]) out[dir.fan2Key] = dir.fan2;
  return out;
}

/**
 * Kalitlar to'plamidan kurslar: nechta fan mos kelgani bo'yicha tartiblanadi.
 * Bo'sh natija — haqiqatan mos kurs yo'q (yoki kalit yo'q).
 */
export function pickFanCourses(map: FanCourseMap, keys: (string | null | undefined)[], limit = 3): FanCourse[] {
  const uniq = [...new Set(keys.map(k => (k ?? '').trim()).filter(Boolean))];
  if (!uniq.length) return [];
  const score = new Map<string, { course: FanCourse; hits: number }>();
  uniq.forEach(key => {
    (map.get(key) ?? []).forEach(course => {
      const prev = score.get(course.id);
      if (prev) prev.hits += 1;
      else score.set(course.id, { course, hits: 1 });
    });
  });
  return [...score.values()]
    .sort((a, b) => b.hits - a.hits)
    .slice(0, limit)
    .map(v => v.course);
}

/** Bo'limni ko'rsatish mumkinmi — kalitsiz holatda «kurs yo'q» demaymiz. */
export function hasFanKeys(keys: (string | null | undefined)[]): boolean {
  return keys.some(k => Boolean((k ?? '').trim()));
}
