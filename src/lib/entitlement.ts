/**
 * Foydalanuvchining tarif holati — yagona manba server.
 *
 * `has_premium()` bazadagi `user_entitlement()` natijasini qaytaradi: aktiv
 * shaxsiy obuna yoki maktab litsenziyasi. Klientda rolga yoki lokal
 * saqlangan qatorga qarab qaror qabul qilinmaydi, shuning uchun javob
 * o'qilmagan holda tarif `premium: false` (ya'ni Bepul) hisoblanadi —
 * imtiyoz taqlid qilinmaydi.
 */
import { useSyncExternalStore } from 'react';
import { useAuthStore } from '../stores/authStore';
import { isSupabaseConfigured, supabase } from './supabase';

export interface Entitlement {
  premium: boolean;
  /** `false` — server javobi yo'q (ulashmagan yoki xatolik). */
  known: boolean;
  loading: boolean;
}

const FREE: Entitlement = { premium: false, known: false, loading: true };

let state: Entitlement = FREE;
let loadedFor: string | null | undefined;
let inflight: Promise<void> | null = null;

const listeners = new Set<() => void>();

function emit(next: Entitlement) {
  state = next;
  listeners.forEach(listener => listener());
}

async function read(userId: string | null): Promise<void> {
  if (!isSupabaseConfigured || !userId) {
    emit({ premium: false, known: isSupabaseConfigured, loading: false });
    loadedFor = userId;
    return;
  }
  try {
    const { data, error } = await supabase.rpc('has_premium');
    if (error) throw error;
    emit({ premium: data === true, known: true, loading: false });
  } catch (error) {
    console.warn('[entitlement:read]', error);
    emit({ premium: false, known: false, loading: false });
  }
  loadedFor = userId;
}

function refresh(): Promise<void> {
  const userId = useAuthStore.getState().user?.id ?? null;
  if (loadedFor === userId) return Promise.resolve();
  if (inflight) return inflight;
  inflight = read(userId).finally(() => {
    inflight = null;
  });
  return inflight;
}

/** Hisob almashganda eski tarif holati yangisiga o'rin bosmasin. */
let lastUserId: string | null = useAuthStore.getState().user?.id ?? null;
useAuthStore.subscribe(s => {
  const next = s.user?.id ?? null;
  if (next === lastUserId) return;
  lastUserId = next;
  loadedFor = undefined;
  emit(FREE);
  void refresh();
});

function subscribeEntitlement(listener: () => void): () => void {
  listeners.add(listener);
  void refresh();
  return () => {
    listeners.delete(listener);
  };
}

/** Hook yetmagan joylar uchun sinkron o'qish (masalan xabar matnlari). */
export function entitlementNow(): Entitlement {
  return state;
}

export function useEntitlement(): Entitlement {
  return useSyncExternalStore(subscribeEntitlement, () => state, () => FREE);
}
