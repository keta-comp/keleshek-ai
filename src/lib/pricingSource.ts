/**
 * Tarif narxlarining yagona manbai — `subscription_plans` jadvali.
 *
 * Frontend narxni hardcode qilmaydi: migratsiyada ham shu yozilgan
 * («Frontend narxlarni shu jadvaldan oladi, hardcode qilmaydi»). Baza
 * o'qilmasa (backend sozlanmagan, migratsiya qo'llanmagan, offlayn)
 * quyidagi `SEED_PLANS` ishlatiladi — bu qiymatlar
 * `20261214121000_billing_seed_plans.sql` dagi bilan bir xil va interfeysda
 * «bazadan o'qilmadi» deb ochiq belgilanadi. Soxta narx yoki «kelajakdagi
 * chegirma» yo'q.
 */
import { useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from './supabase';

export type PlanKind = 'student' | 'school';

export interface PlanRow {
  code: string;
  kind: PlanKind;
  /** null = narx kelishuv asosida (price_mode = 'contact'). */
  amountUzs: number | null;
  priceMode: string;
  periodDays: number;
  studentLimit: number | null;
  recommended: boolean;
}

export interface PricingModel {
  student: PlanRow | null;
  schools: PlanRow[];
  source: 'db' | 'seed';
  /** `seed` holida ekranda ko'rsatiladigan izoh. */
  notice: string | null;
}

/** Migratsiyadagi seed qatorlari — faqat baza o'qilmaganda ishlatiladi. */
const SEED_PLANS: PlanRow[] = [
  { code: 'student_premium', kind: 'student', amountUzs: 19000, priceMode: 'fixed', periodDays: 30, studentLimit: null, recommended: false },
  { code: 'school_start', kind: 'school', amountUzs: 499000, priceMode: 'fixed', periodDays: 30, studentLimit: 100, recommended: false },
  { code: 'school_standard', kind: 'school', amountUzs: 999000, priceMode: 'fixed', periodDays: 30, studentLimit: 300, recommended: true },
  { code: 'school_premium', kind: 'school', amountUzs: 1999000, priceMode: 'fixed', periodDays: 30, studentLimit: 700, recommended: false },
  { code: 'school_enterprise', kind: 'school', amountUzs: null, priceMode: 'contact', periodDays: 30, studentLimit: null, recommended: false },
];

function shape(rows: PlanRow[]): PricingModel {
  const student = rows.find((r) => r.kind === 'student') ?? null;
  const schools = rows.filter((r) => r.kind === 'school');
  return { student, schools, source: 'db', notice: null };
}

function fallback(): PricingModel {
  const shaped = shape(SEED_PLANS);
  return {
    ...shaped,
    source: 'seed',
    notice: 'Narxlar maʼlumotlar bazasidan oʻqilmadi — tarif jadvalidagi asosiy qiymatlar koʻrsatildi.',
  };
}

let cached: PricingModel | null = null;
let inflight: Promise<PricingModel> | null = null;

export async function loadPricing(force = false): Promise<PricingModel> {
  if (cached && !force) return cached;
  if (inflight) return inflight;
  if (!isSupabaseConfigured) {
    cached = fallback();
    return cached;
  }
  inflight = (async () => {
    try {
      const { data, error } = await supabase
        .from('subscription_plans')
        .select('code,kind,amount_uzs,price_mode,billing_period_days,student_limit,recommended')
        .eq('is_active', true)
        .order('sort_order', { ascending: true });
      const rows = (error ? null : (data as Array<Record<string, unknown>> | null)) ?? null;
      if (!rows || rows.length === 0) return fallback();
      const plans: PlanRow[] = rows.map((r) => ({
        code: String(r.code ?? ''),
        kind: r.kind === 'school' ? 'school' : 'student',
        amountUzs: r.amount_uzs === null || r.amount_uzs === undefined ? null : Number(r.amount_uzs),
        priceMode: String(r.price_mode ?? 'fixed'),
        periodDays: Number(r.billing_period_days ?? 30),
        studentLimit: r.student_limit === null || r.student_limit === undefined ? null : Number(r.student_limit),
        recommended: r.recommended === true,
      }));
      cached = shape(plans);
      return cached;
    } catch {
      return fallback();
    } finally {
      inflight = null;
    }
  })();
  return inflight;
}

export function usePricing(): PricingModel | null {
  const [model, setModel] = useState<PricingModel | null>(cached);
  useEffect(() => {
    let alive = true;
    void loadPricing().then((m) => {
      if (alive) setModel(m);
    });
    return () => {
      alive = false;
    };
  }, []);
  return model;
}
