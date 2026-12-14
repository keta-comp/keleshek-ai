/**
 * «Fikr va tavsiyalar» maʼlumot qatlami.
 *
 * Backend: `supabase/migrations/20261215130000_feedback_messages.sql`.
 * Bu yerdagi tekshiruvlar qulaylik uchun — asl chegara serverda:
 *  * foydalanuvchi RLS tufayli faqat O'Z murojaatlarini o'qiydi;
 *  * `status` va `admin_reply`ni brauzer yaza olmaydi (INSERT siyosati
 *    `status = 'yangi'` va javob maydonlarining NULL ligini talab qiladi,
 *    UPDATE ruxsati esa umidan berilmagan);
 *  * admin funksiyalari `require_admin('feedback_manage')` bilan ochiladi,
 *    shuning uchun `access.can.feedback_manage` faqat interfeys belgisi.
 */
import { supabase } from './supabase';

export type FeedbackKind = 'fikr' | 'tavsiya' | 'xato';
export type FeedbackStatus = 'yangi' | 'korildi' | 'javob' | 'yopilgan';

export interface FeedbackRow {
  id: string;
  user_id?: string;
  name?: string;
  role?: string;
  kind: FeedbackKind;
  status: FeedbackStatus;
  message: string;
  page_path: string | null;
  admin_reply: string | null;
  replied_at: string | null;
  created_at: string;
}

export interface SubmitResult {
  ok: boolean;
  id: string | null;
  /** Server qaytargan barqaror kod: too_short | too_long | bad_kind | rate_limited | duplicate | signed_out */
  error: string | null;
}

export interface FeedbackListResult {
  rows: FeedbackRow[];
  total: number;
  counts: Record<FeedbackStatus, number>;
  error: string | null;
}

export interface AdminListOptions {
  status?: FeedbackStatus | '';
  kind?: FeedbackKind | '';
  q?: string;
  limit?: number;
  offset?: number;
}

const EMPTY_COUNTS: Record<FeedbackStatus, number> = {
  yangi: 0,
  korildi: 0,
  javob: 0,
  yopilgan: 0,
};

/** Xato kodini tarjima kalitiga bog'laydi (kalit = o'zbekcha matn). */
export const FEEDBACK_ERROR_KEY: Record<string, string> = {
  signed_out: 'Bu amal uchun tizimga kirish kerak.',
  bad_kind: 'Murojaat turini tanlang.',
  bad_device: 'Bu brauzer murojaat qabul qila olmaydi.',
  too_short: 'Kamida 10 ta belgi yozing — shunda fikringiz aniq bo‘ladi.',
  too_long: 'Juda uzun. 2000 belgigacha yozing.',
  rate_limited: 'So‘nggi bir soatda yetarlicha murojaat yubordingiz. Birozdan keyin qayta urinib ko‘ring.',
  duplicate: 'Bu matn allaqachon yuborilgan.',
};

export async function submitFeedback(
  kind: FeedbackKind,
  message: string,
  page: string | null
): Promise<SubmitResult> {
  const { data, error } = await supabase.rpc('submit_feedback', {
    p_kind: kind,
    p_message: message,
    p_page: page,
  });
  const res = (data ?? {}) as { ok?: boolean; id?: string; error?: string };
  if (error) return { ok: false, id: null, error: error.message ?? 'submit_failed' };
  if (res.ok !== true) return { ok: false, id: null, error: res.error ?? 'submit_failed' };
  return { ok: true, id: res.id ?? null, error: null };
}

const DEVICE_KEY = 'keleshek:device:v1';
let deviceFallback: string | null = null;

/**
 * Qurilma kaliti — foydalanuvchini «tani» uchun emas, spam chegarasi uchun.
 * Hisobsiz xato hisoboti shu kalit bo'yicha cheklanadi; localStorage yozilmagan
 * holda kalit faqat shu sessiyada yashaydi (server baribir qabul qiladi).
 */
export function deviceId(): string {
  try {
    const stored = localStorage.getItem(DEVICE_KEY);
    if (stored && /^[a-z0-9_-]{8,64}$/.test(stored)) return stored;
    const created = crypto.randomUUID();
    localStorage.setItem(DEVICE_KEY, created);
    return created;
  } catch {
    deviceFallback ??= crypto.randomUUID();
    return deviceFallback;
  }
}

/**
 * Chirash sahifasi hisoboti. Matn — ilovaning o'zi yasadigan digest, erkin
 * matn emas, shuning uchun uni hisobsiz yuborish mumkin. Kirgan
 * foydalanuvchini server `submit_feedback` chegaralariga uzatadi.
 */
export async function submitErrorReport(message: string, page: string | null): Promise<SubmitResult> {
  const { data, error } = await supabase.rpc('submit_error_report', {
    p_message: message,
    p_page: page,
    p_device: deviceId(),
  });
  const res = (data ?? {}) as { ok?: boolean; id?: string; error?: string };
  if (error) return { ok: false, id: null, error: error.message ?? 'submit_failed' };
  if (res.ok !== true) return { ok: false, id: null, error: res.error ?? 'submit_failed' };
  return { ok: true, id: res.id ?? null, error: null };
}

/** RLS foydalanuvchiga faqat o'z qatorlarini qaytaradi — filtr brauzerdan emas. */
export async function listMyFeedback(limit = 20): Promise<{ rows: FeedbackRow[]; error: string | null }> {
  const { data, error } = await supabase
    .from('feedback_messages')
    .select('id,kind,status,message,page_path,admin_reply,replied_at,created_at')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) return { rows: [], error: error.message };
  return { rows: (data ?? []) as FeedbackRow[], error: null };
}

export async function adminFeedbackList(opts: AdminListOptions = {}): Promise<FeedbackListResult> {
  const { data, error } = await supabase.rpc('admin_feedback_list', {
    p_status: opts.status || null,
    p_kind: opts.kind || null,
    p_q: opts.q?.trim() || null,
    p_limit: opts.limit ?? 25,
    p_offset: opts.offset ?? 0,
  });
  if (error) return { rows: [], total: 0, counts: EMPTY_COUNTS, error: error.message };
  const res = (data ?? {}) as {
    rows?: FeedbackRow[];
    total?: number;
    counts?: Partial<Record<FeedbackStatus, number>>;
  };
  return {
    rows: Array.isArray(res.rows) ? res.rows : [],
    total: Number(res.total ?? 0),
    counts: { ...EMPTY_COUNTS, ...(res.counts ?? {}) },
    error: null,
  };
}

export async function adminFeedbackUpdate(
  id: string,
  status: FeedbackStatus,
  reply: string | null
): Promise<{ ok: boolean; notified: number; error: string | null }> {
  const { data, error } = await supabase.rpc('admin_feedback_update', {
    p_id: id,
    p_status: status,
    p_reply: reply,
  });
  if (error) return { ok: false, notified: 0, error: error.message };
  const res = (data ?? {}) as { ok?: boolean; notified?: number; error?: string };
  return { ok: res.ok === true, notified: Number(res.notified ?? 0), error: res.ok ? null : res.error ?? 'update_failed' };
}
