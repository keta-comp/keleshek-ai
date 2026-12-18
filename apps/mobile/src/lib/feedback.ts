/**
 * «Fikr va tavsiyalar» — server shartnomasi.
 *
 * Yozuv `submit_feedback` orqali boradi: 10–2000 belgi, bir soatda 5 ta,
 * 24 soatda bir xil matn rad etiladi. Chegara shu yerda emas — brauzer/ilova
 * faqat server qaytargan kodni ko'rsatadi. `status` va `admin_reply`ni
 * yozib bo'lmaydi (INSERT siyosati `yangi` + NULL talab qiladi).
 */
import { tr } from '@/i18n';
import { withTimeout } from './timeout';
import { supabase } from './supabase';

export type FeedbackKind = 'fikr' | 'tavsiya' | 'xato';

export const KIND_LABEL: Record<FeedbackKind, string> = {
  fikr: 'Fikr',
  // Kalit «Tavsiya» emas: «Tavsiya etilgan OTMlar» kaliti bilan urishadi.
  tavsiya: 'Taklif',
  xato: 'Xato',
};

export const KIND_HINT: Record<FeedbackKind, string> = {
  fikr: 'Platforma haqidagi umumiy fikringiz',
  tavsiya: 'Nima qoʻshilishini xohlaysiz',
  xato: 'Ishlamayotgan yoki noto‘g‘ri ko‘rsatilgan joy',
};

export const STATUS_LABEL: Record<string, string> = {
  yangi: 'Yangi',
  korildi: "Ko'rib chiqildi",
  javob: 'Javob berildi',
  yopilgan: 'Yopilgan',
};

/** Server xato kodlari — qiymat tarjima kaliti (veb sahifa bilan bir xil). */
const SERVER_ERROR: Record<string, string> = {
  signed_out: 'Bu amal uchun tizimga kirish kerak.',
  bad_kind: 'Murojaat turini tanlang.',
  too_short: 'Kamida 10 ta belgi yozing — shunda fikringiz aniq bo‘ladi.',
  too_long: 'Juda uzun. 2000 belgigacha yozing.',
  rate_limited: 'So‘nggi bir soatda yetarlicha murojaat yubordingiz. Birozdan keyin qayta urinib ko‘ring.',
  duplicate: 'Bu matn allaqachon yuborilgan.',
};

export function errorText(code: string | null): string {
  return tr(SERVER_ERROR[code ?? ''] ?? 'Murojaatni yuborib bo‘lmadi. Qayta urinib ko‘ring.');
}

export interface FeedbackItem {
  id: string;
  kind: FeedbackKind;
  status: string;
  message: string;
  reply: string | null;
  repliedAt: string | null;
  createdAt: string;
}

export async function sendFeedback(
  kind: FeedbackKind,
  message: string,
  page: string | null
): Promise<{ ok: boolean; error: string | null }> {
  const res = await withTimeout(
    supabase.rpc('submit_feedback', { p_kind: kind, p_message: message, p_page: page }),
    null,
    20000
  );
  if (!res) return { ok: false, error: 'offline' };
  if (res.error) return { ok: false, error: null };
  const data = (res.data ?? {}) as { ok?: boolean; error?: string };
  if (data.ok !== true) return { ok: false, error: data.error ?? null };
  return { ok: true, error: null };
}

/** RLS faqat ega qatorlarini qaytaradi — filtr shu yerda emas, serverda. */
export async function fetchMyFeedback(
  userId: string | null
): Promise<{ items: FeedbackItem[]; error: string | null }> {
  if (!userId) return { items: [], error: null };
  const res = await withTimeout(
    supabase
      .from('feedback_messages')
      .select('id, kind, status, message, admin_reply, replied_at, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(30),
    null,
    20000
  );
  if (!res || res.error) return { items: [], error: tr('Murojaatlarni o‘qib bo‘lmadi') };
  const items = ((res.data ?? []) as Array<Record<string, unknown>>).map(row => ({
    id: String(row.id ?? ''),
    kind: (row.kind === 'tavsiya' || row.kind === 'xato' ? row.kind : 'fikr') as FeedbackKind,
    status: String(row.status ?? 'yangi'),
    message: String(row.message ?? ''),
    reply: (row.admin_reply as string | null) ?? null,
    repliedAt: (row.replied_at as string | null) ?? null,
    createdAt: String(row.created_at ?? ''),
  }));
  return { items, error: null };
}
