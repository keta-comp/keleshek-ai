/**
 * Foydalanuvchining bildirishnomalari (ommaviy qo'ng'iroq qatori).
 *
 * RLS: `notifications_own_select/update/delete` — har bir so'rov faqat
 * `auth.uid()` egasiga tegishli qatorlarni qaytaradi, shuning uchun bu
 * yerda user_id bilan filtrlash shart emas (qo'shimcha filtr xavfsizlik
 * emas, aniqlik uchun).
 */
import { formatDayMonth } from '../i18n/format';
import { tr } from '../i18n';
import { supabase } from './supabase';

export type NotificationKind =
  | 'welcome'
  | 'roadmap'
  | 'course'
  | 'lesson'
  | 'announcement'
  | 'payment'
  | 'system'
  | 'test_results'
  | 'new_mentors'
  | 'university_news';

export interface InboxItem {
  id: string;
  kind: NotificationKind;
  title: string;
  body: string | null;
  action_url: string | null;
  icon: string | null;
  is_read: boolean;
  created_at: string;
  /** Server shablon kaliti (20261218231000) — bo'lmasa matn o'zgarishsiz. */
  template_key: string | null;
  params: Record<string, string | number> | null;
}

export interface InboxResult {
  items: InboxItem[];
  unread: number;
  error: string | null;
}

export const INBOX_LOAD_FAILED = "Bildirishnomalarni yuklab bo'lmadi. Sahifani yangilab ko'ring.";
export const INBOX_ACTION_FAILED = 'Amal bajarilmadi. Qayta urinib koʻring.';

/**
 * Kelishuv: `table(count)` agregati lokal shimda ishlamaydi, shuning uchun
 * o'qilmaganlar soni shu bir tanadan hisoblanadi. 60 ta — ko'z bilan
 * ko'rinadigan ro'yxat chegarasi; undan ko'pi "60+" deb ko'rsatiladi.
 */
export async function fetchInbox(limit = 60): Promise<InboxResult> {
  const { data, error } = await supabase
    .from('notifications')
    .select('id, kind, title, body, action_url, icon, is_read, created_at, template_key, params')
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) {
    console.warn('[notifications:load]', error.message);
    return { items: [], unread: 0, error: INBOX_LOAD_FAILED };
  }
  const items = (data ?? []) as unknown as InboxItem[];
  return { items, unread: items.filter(i => !i.is_read).length, error: null };
}

export async function markRead(id: string) {
  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true, read_at: new Date().toISOString() })
    .eq('id', id)
    .eq('is_read', false);
  if (error) console.warn('[notifications:read]', error.message);
  return { error: error ? INBOX_ACTION_FAILED : null };
}

export async function markAllRead() {
  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true, read_at: new Date().toISOString() })
    .eq('is_read', false);
  if (error) console.warn('[notifications:read-all]', error.message);
  return { error: error ? INBOX_ACTION_FAILED : null };
}

/** Xabarni o'chirish — RLS faqat egasiga ruxsat beradi. */
export async function dismiss(id: string) {
  const { error } = await supabase.from('notifications').delete().eq('id', id);
  if (error) console.warn('[notifications:dismiss]', error.message);
  return { error: error ? INBOX_ACTION_FAILED : null };
}

export function timeAgo(iso: string): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return '—';
  const sec = Math.max(0, Math.round((Date.now() - then) / 1000));
  if (sec < 60) return tr('hozir');
  const min = Math.round(sec / 60);
  if (min < 60) return tr('{min} daqiqa oldin', { min });
  const hours = Math.round(min / 60);
  if (hours < 24) return tr('{hours} soat oldin', { hours });
  const days = Math.round(hours / 24);
  if (days < 7) return tr('{days} kun oldin', { days });
  return formatDayMonth(iso);
}
