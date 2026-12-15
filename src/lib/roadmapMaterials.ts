/**
 * Yo'l xaritasi vazifalariga haqiqiy material havolasi.
 *
 * Qat'iy qoida: kurs faqat `courses` jadvalida (yoki o'qituvchining lokal
 * katalogida) mavjud bo'lsa beriladi. Mos kurs topilmasa vazifa havolasiz
 * qoladi — interfeys «kurs yo'q» deb o'zini ko'rsatmaydi, faqat tugma
 * chizilmaydi. Ixtiro qilingan resurs havolasi mumkin emas.
 */
import type { CatalogCourse } from './courseCatalog';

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
