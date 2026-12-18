/**
 * Mobil sertifikat qatlami.
 *
 * Sertifikatni mijoz YARATA OLMAINI: `certificates` jadvalida INSERT siyosati
 * yo'q, yozuvni faqat server (`issue_certificate_for`, kurs 100% bo'lganda
 * `certificates_on_completion` trigger'i) chiqaradi. Shu sabab bu yerda ham
 * faqat o'qish bor — soxta yoki «kutilmoqda» sertifikati ro'yxatga qo'shilmaydi.
 */
import { tr } from '@/i18n';
import { serverErrorMessage } from '@/lib/serverErrors';
import { SITE_URL } from './env';
import { withTimeout } from './timeout';
import { supabase } from './supabase';

export interface StudentCertificate {
  id: string;
  number: string;
  /** Kurs o'chirilgan bo'lsa `null` — sahifa buni ochiq yozadi. */
  courseTitle: string | null;
  issuedAt: string | null;
}

export interface CertificateList {
  items: StudentCertificate[];
  error: string | null;
}

/** Ochiq tekshirish sahifasi — vebdagi `/sertifikat/<raqam>`. */
export function verifyUrl(number: string) {
  return `${SITE_URL}/sertifikat/${encodeURIComponent(number)}`;
}

export async function fetchCertificates(userId: string | null): Promise<CertificateList> {
  if (!userId) return { items: [], error: null };
  const res = await withTimeout(
    supabase
      .from('certificates')
      .select('id, certificate_number, issued_at, course_id, courses(title)')
      .eq('user_id', userId)
      .order('issued_at', { ascending: false })
      .limit(100),
    null,
    15000,
  );
  if (!res) {
    return { items: [], error: tr('Ulanish sekin — sertifikatlar o‘qilmadi.') };
  }
  if (res.error) {
    return { items: [], error: serverErrorMessage(res.error.message, tr('Sertifikatlaringizni o‘qib bo‘lmadi.')) };
  }
  const items = (res.data ?? []).map(row => {
    const raw = row as unknown as Record<string, unknown>;
    const course = raw.courses as { title?: string } | null | undefined;
    return {
      id: String(raw.id ?? ''),
      number: String(raw.certificate_number ?? ''),
      courseTitle: typeof course?.title === 'string' ? course.title : null,
      issuedAt: typeof raw.issued_at === 'string' ? raw.issued_at : null,
    };
  });
  return { items, error: null };
}
