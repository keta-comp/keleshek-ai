/**
 * Sertifikatlar — faqat serverdagi yozuvlar.
 *
 * Yozuvni yaratadigan yagona joy: `issue_certificate_for()`
 * (`20261211003000_certificate_issuance.sql`). Jadvelda INSERT siyosati
 * yoʻq, shuning uchun brauzer sertifikat yasay olmaydi — bu faylda ham
 * lokal nusxa saqlanmaydi: oʻqib boʻlmaganda sababi ochiq aytiladi.
 */
import { tr } from '../i18n';
import { ROUTES } from '../config/routes';
import { isSupabaseConfigured, supabase } from './supabase';

/** Ochiq tekshirish sahifasi havolasi — `/sertifikat/<raqam>`. */
export function certificateVerifyUrl(number: string) {
  return `${window.location.origin}${ROUTES.certificate}/${encodeURIComponent(number)}`;
}

export interface StudentCertificate {
  id: string;
  number: string;
  courseId: string;
  /** Kurs oʻchirilgan boʻlsa `null` — sahifa buni ochiq yozadi. */
  courseTitle: string | null;
  issuedAt: string;
  path: string;
}

export type CertificateFetchReason = 'ok' | 'signed-out' | 'unconfigured' | 'error';

export interface CertificateFetchResult {
  items: StudentCertificate[];
  reason: CertificateFetchReason;
  notice: string | null;
}

interface CertificateRow {
  id: string;
  certificate_number: string;
  certificate_url: string;
  issued_at: string;
  course_id: string;
  courses?: { title?: string } | null;
}

export async function fetchMyCertificates(userId: string | null | undefined): Promise<CertificateFetchResult> {
  if (!userId) {
    return {
      items: [],
      reason: 'signed-out',
      notice: tr('Sertifikatlar serverda saqlanadi — ularni koʻrish uchun tizimga kiring.'),
    };
  }
  if (!isSupabaseConfigured) {
    return {
      items: [],
      reason: 'unconfigured',
      notice: tr('Backend ulangach sertifikat roʻyxati boʻsh koʻrinadi — soxta sertifikat chiqarilmaydi.'),
    };
  }

  const { data, error } = await supabase
    .from('certificates')
    .select('id, certificate_number, certificate_url, issued_at, course_id, courses(title)')
    .eq('user_id', userId)
    .order('issued_at', { ascending: false })
    .limit(100);

  if (error || !data) {
    return {
      items: [],
      reason: 'error',
      notice: tr("Serverdan sertifikatlaringizni o'qib bo'lmadi — hech qanday maʼlumot to'qib ko'rsatilmaydi."),
    };
  }

  const items = (data as CertificateRow[]).map(row => ({
    id: row.id,
    number: row.certificate_number,
    courseId: row.course_id,
    courseTitle: row.courses?.title ?? null,
    issuedAt: row.issued_at,
    path: row.certificate_url,
  }));
  return { items, reason: 'ok', notice: null };
}

export interface CertificateVerification {
  valid: boolean;
  number: string;
  holderName: string | null;
  courseTitle: string | null;
  teacherName: string | null;
  issuedAt: string | null;
}

/**
 * Raqam boʻyicha tasdiq — `certificate_verify` RPC. Funksiya faqat ega
 * ismi, kurs, muallif va sanani qaytaradi; email yoki boshqa profil
 * maʼlumoti chiqmaydi.
 */
export async function verifyCertificate(number: string): Promise<CertificateVerification | null> {
  if (!isSupabaseConfigured) return null;
  const { data, error } = await supabase.rpc('certificate_verify', { p_certificate_number: number });
  if (error || !data) return null;
  const row = data as Record<string, unknown>;
  return {
    valid: row.valid === true,
    number: (row.certificate_number as string) ?? number,
    holderName: (row.holder_name as string) ?? null,
    courseTitle: (row.course_title as string) ?? null,
    teacherName: (row.teacher_name as string) ?? null,
    issuedAt: (row.issued_at as string) ?? null,
  };
}
