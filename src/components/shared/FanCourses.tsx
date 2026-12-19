/**
 * Fan kalitiga mos kurslar — «Yo'nalishlar» va kasb sahifalaridagi kartalar.
 *
 * Kurslar `course_fans.fan_key` orqali topiladi (`src/lib/fanCourses.ts`): bu
 * yerda fan nomi solishtirilmaydi. Mos kurs bo'lmasa yoki indeks kelmasa blok
 * umuman chiqmaydi — «kurs yo'q» degan noto'g'ri xabar berilmaydi.
 */
import { Link } from 'react-router-dom';
import { PlayCircle } from 'lucide-react';
import { ROUTES } from '../../config/routes';
import { useT } from '../../i18n/hooks';
import { pickFanCourses, type FanCourseMap } from '../../lib/fanCourses';

const SURFACE = {
  recessed: 'bg-keleshek-surface',
  raised: 'border border-keleshek-line bg-white',
} as const;

export function FanCourses({
  map,
  keys,
  fanLabels,
  label,
  surface = 'recessed',
  limit = 3,
}: {
  map: FanCourseMap | null;
  keys: (string | null | undefined)[];
  /** Kalit → o'qiladigan fan nomi (kalitning o'zi foydalanuvchiga kerak emas). */
  fanLabels: Record<string, string>;
  /** Sarlavqa chaqiruvchi sahifadan: kasb va yo'nalish kartasi turli so'z bilan yoziladi. */
  label: string;
  surface?: keyof typeof SURFACE;
  limit?: number;
}) {
  const t = useT();
  if (!map) return null;
  const courses = pickFanCourses(map, keys, limit);
  if (!courses.length) return null;

  return (
    <div className={`mt-2 rounded-2xl px-3 py-2 ${SURFACE[surface]}`}>
      <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-keleshek-muted">
        <PlayCircle size={12} className="text-keleshek-purple" />
        {label}
      </div>
      <ul className="mt-1.5 space-y-1.5">
        {courses.map(course => (
          <li key={course.id}>
            <Link
              to={`${ROUTES.courses}/${course.id}`}
              className="text-[11px] font-semibold leading-snug text-keleshek-purple-dark underline-offset-2 hover:underline"
            >
              {t(course.title)}
            </Link>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[10px] text-keleshek-muted">
              {course.lessonCount ? <span>{t('{n} dars', { n: course.lessonCount })}</span> : null}
              {course.isFree ? <span className="font-semibold text-emerald-700">{t('Bepul')}</span> : null}
              {course.matched.slice(0, 2).map(key =>
                fanLabels[key] ? (
                  <span key={key} className="rounded-full bg-white px-2 py-0.5 font-semibold text-keleshek-purple-dark">
                    {t(fanLabels[key])}
                  </span>
                ) : null,
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
