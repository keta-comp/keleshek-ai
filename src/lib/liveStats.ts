/**
 * Landing sahifasi uchun «jonli» raqamlar.
 *
 * Manba — `public.landing_counters()` (SECURITY DEFINER, faqat agregat).
 * `profiles` jadvali anon uchun yopiq, shuning uchun brauzer
 * `select count()` qila olmaydi: bunday so'rov RLS tufayli 0 qaytaradi va
 * ekranda soxta «0 ro'yxatdan o'tgan» ko'rinardi. Shu sabab sonlar faqat
 * server funksiyasidan, faqat yig'indi ko'rinishida chiqadi.
 *
 * Nima «jonli» degani: sahifa ko'rinib turganda har 20 sekundda so'rov,
 * yashirin tabda to'xtaydi, qaytib kelganda darhol yangilanadi. Postgres
 * real-time kanali bu yerda ishlamaydi — `profiles` qatorlari anon RLS
 * ostida, ya'ni obunachi hech qanday o'zgarishni ko'ra olmaydi.
 *
 * Holatlar soxta raqamga yo'l qo'ymaydi:
 *   loading     — birinchi javob kutilmoqda (ekranda «—», 0 emas),
 *   live        — oxirgi muvaffaqiyatli javob,
 *   stale       — oxirgi so'rov xato bo'ldi, oxirgi TO'G'RI javob
 *                 saqlanadi va «X soniya oldingi ma'lumot» deb yoziladi,
 *   unavailable — hech qachon javob olinmadi (backend yo'q / migratsiya
 *                 qo'llanmagan) — ekranda raqam umuman ko'rinmaydi.
 */
import { useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from './supabase';

export interface LiveCounters {
  registeredTotal: number;
  registeredToday: number;
  registeredWeek: number;
  students: number;
  teachers: number;
  testsCompleted: number;
  roadmapsCreated: number;
  coursesPublished: number;
  recentSignupTimes: string[];
  lastSignupAt: string | null;
  generatedAt: string | null;
}

export type LiveStatsStatus = 'loading' | 'live' | 'stale' | 'unavailable';

export interface LiveStatsSnapshot {
  status: LiveStatsStatus;
  counters: LiveCounters | null;
  /** Oxirgi muvaffaqiyatli javob vaqti (epoch ms); 0 — hech qachon. */
  syncedAt: number;
}

const REFRESH_MS = 20_000;

let snapshot: LiveStatsSnapshot = { status: 'loading', counters: null, syncedAt: 0 };
const listeners = new Set<(next: LiveStatsSnapshot) => void>();
let timer: ReturnType<typeof setInterval> | null = null;
let seq = 0;

function emit(next: LiveStatsSnapshot) {
  snapshot = next;
  listeners.forEach((fn) => fn(snapshot));
}

function asInt(value: unknown, fallback = 0): number {
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) && n >= 0 ? Math.trunc(n) : fallback;
}

function asStrings(value: unknown): string[] {
  return Array.isArray(value) ? value.map(String).filter(Boolean) : [];
}

function mapCounters(raw: Record<string, unknown>): LiveCounters {
  const last = typeof raw.last_signup_at === 'string' ? raw.last_signup_at : null;
  const recent = asStrings(raw.recent_signup_times);
  return {
    registeredTotal: asInt(raw.registered_total),
    registeredToday: asInt(raw.registered_today),
    registeredWeek: asInt(raw.registered_week),
    students: asInt(raw.students),
    teachers: asInt(raw.teachers),
    testsCompleted: asInt(raw.tests_completed),
    roadmapsCreated: asInt(raw.roadmaps_created),
    coursesPublished: asInt(raw.courses_published),
    // `last_signup_at` alohida maydon bo'lsa, ro'yxatni unga qarab to'ldiramiz.
    recentSignupTimes: recent.length ? recent : last ? [last] : [],
    lastSignupAt: last ?? recent[0] ?? null,
    generatedAt: typeof raw.generated_at === 'string' ? raw.generated_at : null,
  };
}

async function refresh() {
  const id = ++seq;
  if (!isSupabaseConfigured) {
    emit({ status: 'unavailable', counters: null, syncedAt: 0 });
    return;
  }
  const { data, error } = await supabase.rpc('landing_counters');
  if (id !== seq) return; // eskirgan javob ustiga yozmaymiz
  const row = (error ? null : (data as Record<string, unknown> | null)) ?? null;
  if (!row) {
    emit(
      snapshot.counters
        ? { status: 'stale', counters: snapshot.counters, syncedAt: snapshot.syncedAt }
        : { status: 'unavailable', counters: null, syncedAt: 0 },
    );
    return;
  }
  emit({ status: 'live', counters: mapCounters(row), syncedAt: Date.now() });
}

function onVisibility() {
  if (typeof document === 'undefined') return;
  if (document.visibilityState === 'visible') {
    if (!timer) {
      void refresh();
      timer = setInterval(() => void refresh(), REFRESH_MS);
    }
  } else if (timer) {
    clearInterval(timer);
    timer = null;
  }
}

function startPolling() {
  if (typeof window === 'undefined') return;
  if (!timer) {
    void refresh();
    timer = setInterval(() => void refresh(), REFRESH_MS);
  }
  window.addEventListener('visibilitychange', onVisibility);
}

function stopPolling() {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
  if (typeof window !== 'undefined') {
    window.removeEventListener('visibilitychange', onVisibility);
  }
}

/** Bir nechta komponent bitta pollerni bo'lishadi (sahifada ikkita panel). */
export function subscribeLiveStats(listener: (next: LiveStatsSnapshot) => void): () => void {
  listeners.add(listener);
  listener(snapshot);
  if (listeners.size === 1) startPolling();
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) stopPolling();
  };
}

export function useLiveStats(): LiveStatsSnapshot & { sinceMs: number } {
  const [state, setState] = useState<LiveStatsSnapshot>(snapshot);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => subscribeLiveStats(setState), []);

  /* «N soniya oldin» yozuvi har sekundda yangilanadi — so'rov emas, faqat
     mahalliy soat. Poller to'xtagan (stale) holatda ham ochiq ko'rinadi. */
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  return { ...state, sinceMs: state.syncedAt ? Math.max(0, now - state.syncedAt) : 0 };
}

/**
 * Sana satrlarini (ISO) xavfsiz vaqtga aylantirish: yaroqsiz bo'lsa null.
 *
 * Postgres `to_char(..., 'OF')` offset'ni `+00` ko'rinishida beradi
 * (`+00:00` emas), JavaScript esa bunday yozuvni rad etadi — shu sabab
 * sabab qisqa offset kengaytiriladi.
 */
export function parseSignupTime(value: string | null): number | null {
  if (!value) return null;
  const normalized = /[+-]\d{2}$/.test(value) ? `${value}:00` : value;
  const ts = Date.parse(normalized);
  return Number.isFinite(ts) ? ts : null;
}
