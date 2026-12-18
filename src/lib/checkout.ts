/**
 * Narxlar sahifasi uchun to'lov niyati (checkout intent) qatlami.
 *
 * Hech qachon to'lov muvaffaqiyatini taqlid qilmaydi: provayder sozlanmagan
 * bo'lsa funksiya `{ ok: false, kind: 'no_provider' }` qaytaradi va UI ochiq
 * tarzda "pul yechilmadi" deb yozadi. Provayder sozlangan holatda ham niyat
 * server funksiyasi (`premium_checkout_start`) orqali yoziladi — narx
 * `subscription_plans`dan olinadi, `authorized`/`captured` holatlarini mijoz
 * kodi umuman yozmaydi, ularni faqat provayder tasdigi (server tomoni)
 * o'rnatadi.
 */
import { missingBackendKeys } from '../config/env';
import { tr } from '../i18n';
import { useAuthStore } from '../stores/authStore';
import { isSupabaseConfigured, supabase } from './supabase';
import { serverErrorMessage } from './serverErrors';

export type PlanId = 'free' | 'premium';

export interface CheckoutPlan {
  id: PlanId;
  name: string;
  /** Oylik to'lov, so'm. Bepul tarifda 0. */
  amount: number;
}

export type PaymentProvider = 'payme' | 'click' | 'uzum';

export interface CheckoutEnvDocs {
  frontend: string[];
  server: string[];
}

export type CheckoutResult =
  | { ok: true; kind: 'free' }
  | {
      ok: true;
      kind: 'pending';
      paymentId: string;
      provider: PaymentProvider;
      amount: number;
      /** `true` — avvalgi tasdiqlanmagan niyat qayta ishlatildi. */
      reused: boolean;
    }
  | { ok: false; kind: 'no_provider'; missingEnv: CheckoutEnvDocs }
  | { ok: false; kind: 'auth_required' }
  | { ok: false; kind: 'covered_by_school'; schoolName: string | null }
  | { ok: false; kind: 'insert_failed'; detail: string };

const rawEnv = import.meta.env as unknown as Record<string, string | undefined>;

// .env.example dagi namunaviy qiymatlar "sozlangan" hisoblanmaydi.
const PLACEHOLDER_PATTERN = /replace|your[-_]|changeme|xxxx|placeholder|example\.com/i;

function readProvider(): PaymentProvider | null {
  const value = (rawEnv.VITE_PAYMENT_PROVIDER ?? '').trim().toLowerCase();
  if (!value || PLACEHOLDER_PATTERN.test(value)) return null;
  return value === 'payme' || value === 'click' || value === 'uzum' ? value : null;
}

export const activePaymentProvider: PaymentProvider | null = readProvider();

export const isPaymentProviderConfigured = activePaymentProvider !== null;

/**
 * Provayder kalitlari brauzerga tushmaydi — ular Edge Function sirli
 * muhitida turadi, shuning uchun ro'yxat ikkiga bo'lingan.
 */
export const checkoutRequiredEnv: CheckoutEnvDocs = {
  frontend: [
    'VITE_PAYMENT_PROVIDER=payme | click | uzum',
    'VITE_PAYMENTS_LIVE=true (production hisob-kitob uchun)',
    ...missingBackendKeys,
  ],
  server: [
    'PAYME_SECRET_KEY',
    'CLICK_PROJECT_ID + CLICK_SERVICE_KEY',
    'UZUM_PRIVATE_KEY',
    'SUPABASE_SERVICE_ROLE_KEY',
    'SITE_ORIGIN',
  ],
};

export async function startCheckout(plan: CheckoutPlan): Promise<CheckoutResult> {
  if (plan.id === 'free') return { ok: true, kind: 'free' };

  if (!activePaymentProvider || !isSupabaseConfigured) {
    return { ok: false, kind: 'no_provider', missingEnv: checkoutRequiredEnv };
  }

  const userId = useAuthStore.getState().user?.id;
  if (!userId) return { ok: false, kind: 'auth_required' };

  /**
   * Narx, maktab litsenziyasi qamrovi va takrorlanmaslik — barchasi
   * `premium_checkout_start` ichida. Mijoz `payments`ga o'zi qator
   * qo'shmaydi: shunda summani brauzerdan o'zgartirib bo'lmaydi va
   * maktabi to'lab bo'lgan o'quvchidan ikkinchi marta undirilmaydi.
   */
  const { data, error } = await supabase.rpc('premium_checkout_start', {
    p_plan_code: 'student_premium',
    p_provider: activePaymentProvider,
  });

  if (error) {
    const authIssue = /kirilmagan|faqat tizimga|authorization|jwt|foreign key/i.test(error.message);
    console.warn('[checkout:premium]', error.message);
    return {
      ok: false,
      kind: authIssue ? 'auth_required' : 'insert_failed',
      detail: authIssue
        ? tr('Davom etish uchun tizimga qaytadan kiring.')
        : serverErrorMessage(error.message, tr("Sotib olish so'rovi yuborilmadi. Birozdan so'ng qayta urinib ko'ring.")),
    };
  }

  const row = (data ?? {}) as Record<string, unknown>;
  if (row.kind === 'covered_by_school') {
    return {
      ok: false,
      kind: 'covered_by_school',
      schoolName: typeof row.school_name === 'string' ? row.school_name : null,
    };
  }
  if (row.ok !== true || typeof row.payment_id !== 'string') {
    return { ok: false, kind: 'insert_failed', detail: tr("To'lov niyati yaratilmadi.") };
  }

  return {
    ok: true,
    kind: 'pending',
    paymentId: row.payment_id,
    provider: activePaymentProvider,
    amount: Number(row.amount_uzs ?? plan.amount),
    reused: row.reused === true,
  };
}

export type PurchaseState = 'pending' | 'authorized' | 'captured' | 'failed' | 'refunded' | 'cancelled';

export type PurchaseResult =
  | {
      ok: true;
      state: PurchaseState;
      paymentId: string;
      enrollmentId: string;
      amount: number;
      /** `false` — avvalgi so'rov qaytarildi (takiy yozuv yaratilmadi). */
      created: boolean;
      isTest: boolean;
    }
  | { ok: false; kind: 'no_backend' | 'auth_required' | 'failed'; detail: string };

/**
 * Pullik kurs uchun toʻlov niyati.
 *
 * Mijoz `course_enrollments`ga `pending` yozuvi yarata olmaydi
 * (`enrollments_insert_own` faqat bepul kurslarni ochadi), shuning uchun
 * yozuv + toʻlov qatorini server funksiyasi yaratadi. Natija hech qachon
 * «toʻlov oʻtdi» demaydi: holat `captured`ga faqat administrator
 * (`admin_verify_payment`) oʻtkazadi.
 */
export async function startCoursePurchase(courseId: string): Promise<PurchaseResult> {
  if (!isSupabaseConfigured) {
    return {
      ok: false,
      kind: 'no_backend',
      detail: tr(
        'Backend ulangachani pullik kurs sotib olinmaydi — pul yechilmaydi va yozuv yaratilmaydi.',
      ),
    };
  }

  const { data, error } = await supabase.rpc('start_course_purchase', { p_course_id: courseId });
  if (error) {
    // `user_id_fkey` — JWT yaroqli, lekin hisob bazada yoʻq (oʻchirilgan yoki
    // bloklangan) sessiya. Bunday holda ham foydalanuvchidan kirish soʻraladi:
    // xatoning SQL matni interfeysda chiqmaydi.
    const authIssue = /kirilmagan|faqat tizimga|user_id_fkey|foreign key/i.test(error.message);
    console.warn('[checkout:purchase]', error.message);
    return {
      ok: false,
      kind: authIssue ? 'auth_required' : 'failed',
      detail: authIssue
        ? tr('Davom etish uchun tizimga qaytadan kiring.')
        : tr("Sotib olish so'rovi yuborilmadi. Birozdan so'ng qayta urinib ko'ring."),
    };
  }

  const row = (data ?? {}) as Record<string, unknown>;
  return {
    ok: true,
    state: (row.status as PurchaseState) ?? 'pending',
    paymentId: String(row.payment_id ?? ''),
    enrollmentId: String(row.enrollment_id ?? ''),
    amount: Number(row.amount ?? 0),
    created: row.created === true,
    isTest: row.is_test !== false,
  };
}
