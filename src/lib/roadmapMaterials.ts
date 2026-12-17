/**
 * Yo'l xaritasi vazifalariga haqiqiy material havolasi.
 *
 * Qat'iy qoida: kurs faqat `courses` jadvalida (yoki o'qituvchining lokal
 * katalogida) mavjud bo'lsa beriladi. Mos kurs topilmasa vazifa havolasiz
 * qoladi — interfeys «kurs yo'q» deb o'zini ko'rsatmaydi, faqat tugma
 * chizilmaydi. Ixtiro qilingan resurs havolasi mumkin emas.
 */
import { type CatalogCourse } from './courseCatalog';

const APOS = /[ʻʼ’‘´`']/g;

/** Fan/kurs nomini solishtirish uchun: kichik harf, bosh bo'shliq, aptrofsiz. */
export function normalizeTitle(value: string): string {
  return value
    .replace(APOS, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

export function isLinkableCourse(course: CatalogCourse): boolean {
  return course.status === 'published' && Boolean(course.id);
}

/**
 * Fan bo'yicha katalogdan mos kursni qaytaradi. Avval nom mosligi (aniqroq),
 * so'ng toifa mosligi. `used` — bir kursni bir nechta vazifaga biriktirmaslik
 * uchun, aks holda ro'yxatda bitta havola takrorlanadi.
 */
export function courseForSubject(
  subject: string | null | undefined,
  courses: CatalogCourse[],
  used: Set<string>,
): CatalogCourse | null {
  const key = normalizeTitle(subject ?? '');
  if (key.length < 3) return null;
  const pool = courses.filter(c => isLinkableCourse(c) && !used.has(c.id));

  const byTitle = pool.find(c => normalizeTitle(c.title).includes(key));
  if (byTitle) return byTitle;

  const byCategory = pool.find(c => {
    const cat = normalizeTitle(c.category);
    return cat.length >= 3 && (cat.includes(key) || key.includes(cat));
  });
  return byCategory ?? null;
}

export interface LessonTarget {
  lessonId: string;
  title: string;
  /** Kursdagi ko'rinadigan darslar bo'ylab tartib raqami (1-den boshlanadi). */
  position: number;
  total: number;
}

/**
 * Reja vazifasidagi «keyingi dars» — ko'rinadigan darslar ichida
 * bajarılmagan birinchisi. Ro'yxat allaqachon RLS'dan o'tgan: yozilmagan
 * o'quvchiga faqat `is_preview` darslar keladi, shuning uchun bu yerda
 * qo'shimcha qulf tekshirilmaydi. Darslar bo'lmasa `null` — interfeys
 * «Materialni ochish» deb kurs sahifasiga qoladi, soxta «1-dars» yozilmaydi.
 */
export function nextLessonTarget(course: CatalogCourse, completed: Set<string>): LessonTarget | null {
  const ordered = [...course.modules]
    .sort((a, b) => a.orderIndex - b.orderIndex)
    .flatMap(m => [...m.lessons].sort((a, b) => a.orderIndex - b.orderIndex));
  if (ordered.length === 0) return null;

  const pick = ordered.find(l => !completed.has(l.id)) ?? ordered[ordered.length - 1];
  return {
    lessonId: pick.id,
    title: pick.title,
    position: ordered.indexOf(pick) + 1,
    total: ordered.length,
  };
}

