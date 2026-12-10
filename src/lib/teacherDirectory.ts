import { tr } from '../i18n';
import { isSupabaseConfigured, supabase } from './supabase';
import type { PublicTeacher } from '../types';

/** Ochiq profil + `teacher_profiles` ustunlaridan yig'iladigan real mentor yozuvi. */
export interface MentorDirectoryEntry {
  id: string;
  name: string;
  avatarUrl: string | null;
  role: string | null;
  headline: string | null;
  specialty: string | null;
  bio: string | null;
  position: string | null;
  university: string | null;
  experienceYears: number | null;
  /** Sharh bo'lmasa `null` — "baholanmagan" deb ko'rsatiladi, 0 chiqarilmaydi. */
  rating: number | null;
  reviewCount: number;
  hourlyRate: number | null;
  languages: string[];
  available: boolean;
  isVerified: boolean;
}

export type MentorDirectoryReason = 'ok' | 'partial' | 'unconfigured' | 'error';

export interface MentorDirectoryResult {
  mentors: MentorDirectoryEntry[];
  reason: MentorDirectoryReason;
  notice: string | null;
}

/** Backend sozlanmaganda soxta kishi chiqmaydi — xuddi shu matn hujjat bo'ylab ishlatiladi. */
export const MENTORS_OFFLINE_NOTICE =
  "Mentorlar ro'yxati backend ulanganda paydo bo'ladi — hozircha soxta kishi ko'rsatilmaydi.";

/**
 * Ommaviy katalog `mentor_directory` view'idan o'qiladi: `teacher_profiles`
 * endi faqat egasi va admin uchun (RLS), shuning uchun anon so'rovida tarif
 * maydoni `null` qaytadi — karta «narx ko'rsatilmagan» deydi, taxmin emas.
 */
const TEACHER_DETAIL_SELECT =
  'user_id, position, university, languages, hourly_rate, available, is_verified, rating, review_count, experience_years';

/**
 * `profiles` jadvali endi faqat egasi/admin uchun o'qiladi (RLS), shuning uchun
 * kurs/mentor kartalaridagi muallif ma'lumotlari `public_profiles` view'idan
 * olinadi. View PostgREST'da embed qilinmaydi — alohida so'rov bilan birlashtiramiz.
 */
async function loadTeachers(ids: string[]): Promise<{ teachers: Map<string, PublicTeacher>; failed: boolean }> {
  if (!ids.length) return { teachers: new Map(), failed: false };

  const { data, error } = await supabase
    .from('public_profiles')
    .select('id, full_name, avatar_url, role, headline, specialty, experience_years, rating, review_count')
    .in('id', ids);

  if (error || !data) return { teachers: new Map(), failed: true };
  return { teachers: new Map((data as PublicTeacher[]).map(row => [row.id, row])), failed: false };
}

export async function fetchTeachers(ids: (string | null | undefined)[]): Promise<Map<string, PublicTeacher>> {
  return (await fetchTeachersWithStatus(ids)).teachers;
}

/** Xato yashirilmaydi: kurs/mentor ro'yxatlari bo'sh ko'ringanda sababini bilish kerak. */
export async function fetchTeachersWithStatus(
  ids: (string | null | undefined)[]
): Promise<{ teachers: Map<string, PublicTeacher>; failed: boolean }> {
  const unique = [...new Set(ids.filter((id): id is string => Boolean(id)))];
  return loadTeachers(unique);
}

export async function fetchTeacher(id: string | null | undefined): Promise<PublicTeacher | null> {
  if (!id) return null;
  const map = await fetchTeachers([id]);
  return map.get(id) ?? null;
}

export function withTeachers<T extends { teacher_id?: string | null }>(
  rows: T[],
  teachers: Map<string, PublicTeacher>
): (T & { teacher: PublicTeacher | null })[] {
  return rows.map(row => ({ ...row, teacher: row.teacher_id ? teachers.get(row.teacher_id) ?? null : null }));
}

function toNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function cleanText(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length ? trimmed : null;
}

/**
 * Mentorlar `public_profiles` (ism, avatar, rol) + `teacher_profiles` (lavozim,
 * narx, tillar) jadvallaridan yig'iladi. Birorta jadval o'qilmasa bo'sh ro'yxat
 * qaytadi va sababi `reason`/`notice` orqali ochiq aytiladi.
 */
export async function fetchMentorDirectory(): Promise<MentorDirectoryResult> {
  if (!isSupabaseConfigured) {
    return { mentors: [], reason: 'unconfigured', notice: tr(MENTORS_OFFLINE_NOTICE) };
  }

  const { data, error } = await supabase
    .from('public_profiles')
    .select('id, full_name, avatar_url, role, headline, specialty, bio, experience_years, rating, review_count')
    .in('role', ['teacher', 'mentor'])
    .order('full_name', { ascending: true })
    .limit(200);

  if (error || !data) {
    return {
      mentors: [],
      reason: 'error',
      notice: tr("Serverdan mentorlar ro'yxatini o'qib bo'lmadi — soxta kishi ko'rsatilmaydi."),
    };
  }

  const rows = data as PublicTeacher[];
  const ids = rows.map(row => row.id).filter(Boolean);

  const { data: detailRows, error: detailError } = ids.length
    ? await supabase.from('mentor_directory').select(TEACHER_DETAIL_SELECT).in('user_id', ids)
    : { data: [] as Record<string, unknown>[], error: null };

  const details = new Map<string, Record<string, unknown>>();
  for (const row of (detailRows ?? []) as Record<string, unknown>[]) {
    const key = cleanText(row.user_id);
    if (key) details.set(key, row);
  }

  const mentors = rows.map(row => mergeMentor(row, details.get(row.id) ?? null));

  if (detailError) {
    return {
      mentors,
      reason: 'partial',
      notice: tr("Kasbiy tafsilotlar jadvali ('teacher_profiles') o'qilmadi — faqat ochiq profil ma'lumotlari ko'rsatilgan."),
    };
  }
  return { mentors, reason: 'ok', notice: null };
}

function mergeMentor(row: PublicTeacher, detail: Record<string, unknown> | null): MentorDirectoryEntry {
  const reviewCount = toNumber(detail?.review_count) ?? toNumber(row.review_count) ?? 0;
  const rawRating = toNumber(detail?.rating) ?? toNumber(row.rating);
  return {
    id: row.id,
    name: cleanText(row.full_name) ?? tr('Ismi kiritilmagan'),
    avatarUrl: cleanText(row.avatar_url),
    role: cleanText(row.role),
    headline: cleanText(detail?.headline) ?? cleanText(row.headline),
    specialty: cleanText(detail?.specialty) ?? cleanText(row.specialty),
    bio: cleanText(detail?.bio) ?? cleanText(row.bio),
    position: cleanText(detail?.position),
    university: cleanText(detail?.university),
    experienceYears: toNumber(detail?.experience_years) ?? toNumber(row.experience_years),
    // rating/review_count kolonkalari NOT NULL DEFAULT 0 — sharh bo'lmasa 0 "baholamoq".
    rating: reviewCount > 0 && rawRating !== null && rawRating > 0 ? rawRating : null,
    reviewCount,
    hourlyRate: toNumber(detail?.hourly_rate),
    languages: Array.isArray(detail?.languages)
      ? (detail?.languages as unknown[]).map(cleanText).filter((l): l is string => Boolean(l))
      : [],
    available: detail ? detail.available !== false : true,
    isVerified: detail?.is_verified === true,
  };
}

/** Matnli moslik: yo'nalish/kasb nomi bo'yicha real qatorlarni saralaydi. */
export function mentorMatches(entry: MentorDirectoryEntry, needle: string): boolean {
  const term = needle.trim().toLowerCase();
  if (!term) return true;
  return [entry.name, entry.specialty, entry.headline, entry.position, entry.university, entry.bio, entry.languages.join(' ')]
    .some(field => (field ?? '').toLowerCase().includes(term));
}
