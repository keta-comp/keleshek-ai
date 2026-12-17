/**
 * AI yordamchisini chaqirish qatlami.
 *
 * Maqsad — xatolik turlarini interfeysga tushunarli holatga aylantirish:
 * limit, avtorizatsiya, backend ulanmagan. Hech qachon "muvaffaqiyat"
 * taqlid qilinmaydi: javob kelmasa, foydalanuvchi shuni ko'radi.
 */
import { currentLocale, tr } from '../i18n';
import { entitlementNow } from './entitlement';
import { isSupabaseConfigured, supabase } from './supabase';
import type { DomainCode } from '../data/assessmentBank';

export interface AiCareerInput {
  title: string;
  score: number;
  category?: string;
  reasons?: string[];
}

export interface AiAnswerInput {
  question: string;
  category: string;
  selectedOptions: string[];
}

export interface AiCareerEvidence {
  slug: string;
  title: string;
  score: number;
  /** Bu kasbga oid savollarning qancha qismi javoblangan (0–1). */
  coverage: number;
  /** Bankdagi haqiqiy musbat og'irlikli javoblar. */
  supporting: { question: string; answer: string; weight: number }[];
  /** Bankdagi haqiqiy manfiy og'irlikli javoblar. */
  against: { question: string; answer: string; weight: number }[];
}

export interface AiReportInput {
  riasec?: DomainCode[];
  domainScores?: Record<string, number>;
  strengths?: string[];
  improvements?: string[];
  /** Testning necha qismi javob berilgani (0–1) — taxmin vs. natija chegarasi. */
  answeredCount?: number;
  totalQuestions?: number;
  completeness?: number;
  /** Dvigatel hisoblagan ishonchlilik — model buni "taxmin" deb o'qishi kerak. */
  confidence?: { level: string; score: number; reasons: string[] };
  /** Birinchi yo'nalishni ikkinchisidan farqlovchi haqiqiy javoblar. */
  rival?: { title: string; gap: number; onlyForTop: string[]; onlyForRival: string[] } | null;
  evidence?: AiCareerEvidence[];
}

export interface AiRoadmapTaskInput {
  /** Vazifa ID'si — model faqat shu ro'yxatdagi vazifaga havola qila oladi. */
  ref: string;
  title: string;
  stage: string;
  minutes: number;
  due: string;
  state: 'today' | 'upcoming' | 'overdue' | 'done';
  subject?: string | null;
  /** `courses` jadvalidagi haqiqiy kurs nomi; bo'lmasa — material yo'q. */
  material?: string | null;
}

/** Yo'l xaritasi konteksti — mentor va haftalik tahlil shu ma'lumotdan foydalanadi. */
export interface AiRoadmapInput {
  goal: string;
  goalSlug: string | null;
  schedule: { dailyMinutes: number; daysPerWeek: number; preferredTime: string; level: string };
  progress: { total: number; done: number; percent: number; late: number; streak: number };
  /** Reja boshi va bugun — hafta raqamlari shundan hisoblanadi. */
  startsOn: string | null;
  today: string;
  tasks: AiRoadmapTaskInput[];
}

export interface AiRequest {
  action: 'career_advice' | 'mentor_chat' | 'lesson_help' | 'generate_report' | 'plan_roadmap';
  /** Interfeys tili — server tomonidan qurilgan halol izohlar shu tilda chiqadi. */
  lang?: string;
  /**
   * `lesson_help`: faqat ID yuboriladi — dars matnini server bazadan o'zi
   * o'qiydi, shuning uchun «kontekst» brauzerden soxtalanishi mumkin emas.
   */
  lessonId?: string;
  topCareers?: AiCareerInput[];
  answers?: AiAnswerInput[];
  report?: AiReportInput;
  messages?: { role: 'user' | 'assistant'; content: string }[];
  roadmap?: AiRoadmapInput;
  basic_info?: { fullName?: string; grade?: string; region?: string; school?: string };
  academic_info?: { favoriteSubjects?: string[]; languages?: { name: string; level: string }[] };
}

export interface AiResponse {
  ok: boolean;
  text: string | null;
  report: Record<string, unknown> | null;
  /** `plan_roadmap` javobi — validatsiyadan o'tkazilmagan xom JSON. */
  plan: Record<string, unknown> | null;
  source: 'gemini' | 'openai' | 'rules' | null;
  configured: boolean;
  /** rate_limited | unauthorized | offline | not_configured | provider_error */
  code: string | null;
  message: string | null;
  remaining: number | null;
}

const OFFLINE = 'Internet aloqangizni tekshirib, qayta urinib ko‘ring.';
const NOT_LOGGED_IN = 'AI bilan suhbatlashish uchun tizimga kiring.';
const NO_BACKEND = 'AI yordamchi hozircha ishga tayyor emas — birozdan so‘ng qayta urinib ko‘ring.';
const NO_RESULT: AiResponse = {
  ok: false, text: null, report: null, plan: null, source: null, configured: false,
  code: 'offline', message: null, remaining: null,
};

export async function requestAi(body: AiRequest): Promise<AiResponse> {
  if (!isSupabaseConfigured) {
    return { ...NO_RESULT, code: 'not_configured', message: tr(NO_BACKEND) };
  }

  try {
    const { data, error } = await supabase.functions.invoke('ai-career-advice', {
      body: { ...body, lang: body.lang ?? currentLocale() },
    });

    // Edge function xatolikni JSON ko'rinishida qaytaradi (status <> 200).
    const parsed = (data ?? {}) as {
      advice?: string;
      reply?: string;
      report?: Record<string, unknown>;
      plan?: Record<string, unknown>;
      source?: AiResponse['source'];
      configured?: boolean;
      message?: string;
      remaining?: number | null;
      error?: string;
      code?: string;
    };

    if (error) {
      const text = parsed.error || error.message || '';
      if (/429|rate/i.test(text) || parsed.code === 'rate_limited') {
        /**
         * Kunlik limit serverda hisoblanadi (`ai_rate_limit_remaining`).
         * Bepul tarifdagilarga Premiumdagi kengroq limit aytiladi — taqiqni
         * aylanib o'tish yo'li emas, qonuniy yo'li.
         */
        const tier = entitlementNow();
        const premiumHint = tier.premium || !tier.known ? '' : ` ${tr('Premiumda kunlik limit katta.')}`;
        return {
          ok: false, text: null, report: null, plan: null, source: null, configured: true,
          code: 'rate_limited',
          message: (parsed.message || tr('Kunlik AI limiti tugadi — ertaga qayta urinib ko‘ring.')) + premiumHint,
          remaining: 0,
        };
      }
      if (/401|unauthor/i.test(text) || parsed.code === 'unauthorized') {
        return { ...NO_RESULT, code: 'unauthorized', message: tr(NOT_LOGGED_IN) };
      }
      if (text.includes('Failed to fetch') || error.name === 'TypeError') {
        return { ...NO_RESULT, message: tr(OFFLINE) };
      }
      console.warn('[ai:request]', text || error);
      if (parsed.message) console.warn('[ai:message]', parsed.message);
      return {
        ok: false, text: parsed.advice ?? parsed.reply ?? null, report: parsed.report ?? null,
        plan: parsed.plan ?? null,
        source: parsed.source ?? null, configured: Boolean(parsed.configured),
        code: parsed.code ?? 'provider_error',
        message: tr('AI javob bera olmadi.'),
        remaining: parsed.remaining ?? null,
      };
    }

    const text = parsed.advice ?? parsed.reply ?? null;
    return {
      ok: Boolean(text || parsed.report || parsed.plan),
      text,
      report: parsed.report ?? null,
      plan: parsed.plan ?? null,
      source: parsed.source ?? null,
      configured: Boolean(parsed.configured),
      code: parsed.configured ? null : 'not_configured',
      message: parsed.configured ? (parsed.message ?? null) : tr(NO_BACKEND),
      remaining: parsed.remaining ?? null,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : OFFLINE;
    if (message.includes('Failed to fetch') || message.includes('fetch')) {
      return { ...NO_RESULT, message: tr(OFFLINE) };
    }
    console.warn('[ai:request]', error);
    return { ...NO_RESULT, code: 'provider_error', message: tr('AI javob bera olmadi.') };
  }
}

/** Model qaytargan JSON'ni faqat jadvalda mavjud ustunlarga aylantiradi. */
export function reportRow(r: Record<string, unknown>, source: AiResponse['source'] = null) {
  const arr = (v: unknown) => (Array.isArray(v) ? v : []);
  const str = (v: unknown) => (typeof v === 'string' ? v : null);
  return {
    // Manbelik: AI kaliti sozlanmagan muhitda qoidalar yozadi — UI buni
    // «AI hisoboti» deb atay olmaydi.
    generated_by: source ?? 'rules',
    personality_type: str(r.personality_type) ?? 'Aniqlanmagan',
    personality_summary: str(r.personality_summary) ?? '',
    strengths: arr(r.strengths),
    weaknesses: arr(r.weaknesses),
    learning_style: str(r.learning_style) ?? '',
    soft_skills: arr(r.soft_skills),
    career_recommendations: arr(r.career_recommendations),
    recommended_universities: arr(r.recommended_universities),
    recommended_exams: arr(r.recommended_exams),
    recommended_subjects: arr(r.recommended_subjects),
  };
}

