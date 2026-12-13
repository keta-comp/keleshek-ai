/**
 * AI so'roviga test natijalarini real ma'lumot sifatida yig'ib beradi.
 *
 * Funksiyaga "bo'sh" payload ketmasligi kerak — aks holda model ixtiroga
 * majbur bo'ladi. Shuning uchun bu yerda faqat dvigatel chiqargan haqiqiy
 * ballar, javoblar va izohlar qatordan o'tkaziladi.
 */
import { CATEGORY_LABELS, orderedQuestions } from '../data/assessmentBank';
import type { AnswerMap, AnswerValue, ScoringResult } from './assessmentScoring';
import { useTestStore } from '../stores/testStore';
import type { CareerMatch } from '../types';
import type { AiAnswerInput, AiCareerInput, AiCareerEvidence, AiReportInput } from './ai';

const STATIC_QUESTIONS = orderedQuestions();

/**
 * Joriy bank — `testStore` uni bazadan oladi. AI so'rovida savol matni
 * o'quvchi ko'rgan matn bilan bir xil bo'lishi kerak, aks holda model
 * javob bermagan savolga javob izlaydi.
 */
function bank() {
  const questions = useTestStore.getState().questions;
  return questions.length > 0 ? questions : STATIC_QUESTIONS;
}

function labelFor(questionCode: string, value: AnswerValue): string[] {
  const question = bank().find(q => q.code === questionCode);
  if (!question) return [];
  if (question.type === 'slider') {
    const n = typeof value === 'number' ? value : Number(value);
    return [String(Number.isFinite(n) ? n : value)];
  }
  const keys = Array.isArray(value) ? value : [String(value)];
  return keys.map(k => question.options.find(o => o.key === k)?.label ?? k);
}

function questionText(code: string): string {
  return bank().find(q => q.code === code)?.text ?? code;
}

/** Dvigatel dalillarini savol matni bilan birga beradi — model tushunishi uchun. */
function buildEvidence(scoring: ScoringResult | null): AiCareerEvidence[] {
  return (scoring?.careers ?? []).slice(0, 3).map(career => ({
    slug: career.slug,
    title: career.name,
    score: career.score,
    coverage: career.coverage,
    supporting: career.supporting.slice(0, 4).map(item => ({
      question: questionText(item.code),
      answer: item.label,
      weight: item.weight,
    })),
    against: career.against.slice(0, 3).map(item => ({
      question: questionText(item.code),
      answer: item.label,
      weight: item.weight,
    })),
  }));
}

export function buildAnswerPayload(answers: AnswerMap): AiAnswerInput[] {
  return Object.entries(answers)
    .filter(([, value]) => value !== undefined && value !== null &&
      !(Array.isArray(value) && value.length === 0))
    .map(([code, value]) => {
      const question = bank().find(q => q.code === code);
      if (!question) return null;
      return {
        question: question.text,
        category: CATEGORY_LABELS[question.category],
        selectedOptions: labelFor(code, value),
      } satisfies AiAnswerInput;
    })
    .filter((a): a is AiAnswerInput => a !== null);
}

export interface AiContext {
  topCareers: AiCareerInput[];
  answers: AiAnswerInput[];
  report: AiReportInput;
  /** Test tugallanmagan — AI chaqiruv oldidan ogohlantirish uchun. */
  hasResult: boolean;
}
/** Store'dagi holatni o'qiydi; natija bo'lmasa hisoblab ko'radi. */
export function getAiContext(): AiContext {
  const state = useTestStore.getState();
  const results = state.results ?? state.computeResults();
  return buildContext(results, state.scoring ?? useTestStore.getState().scoring, state.answers);
}

/**
 * AI chaqiruvidan oldin brauzerda yozib olingan javoblar bo'lmasa, serverdagi
 * yakunlangan testni yuklaydi. Shuni hisobga olmasak, testni boshqa
 * sessiyada topshirgan o'quvchiga "natijangiz hali hisoblanmagan" deyiladi.
 */
export async function refreshAiContext(userId?: string | null): Promise<AiContext> {
  const state = useTestStore.getState();
  if (userId && !state.results && Object.keys(state.answers).length === 0) {
    await state.loadLatest(userId);
  }
  return getAiContext();
}

/** React'dan chaqirish uchun toza versiya — store'ni yozmaydi. */
export function buildContext(
  results: CareerMatch[] | null,
  scoring: ScoringResult | null,
  answers: AnswerMap,
): AiContext {
  const topCareers: AiCareerInput[] = (results ?? []).slice(0, 6).map(m => ({
    title: m.career.title,
    score: m.score,
    category: m.career.category,
    reasons: m.matchReasons.slice(0, 3),
  }));

  // Savollarning 80% dan kamigana javob berilgan bo'lsa, bu — test natijasi
  // emas, taxmin. AI shuni bilishi kerak: aks holda "test javoblaringiz
  // bo'yicha" deb noto'g'ri da'vo qiladi.
  const completeness = scoring?.completeness ?? 0;

  return {
    topCareers,
    answers: buildAnswerPayload(answers),
    report: {
      riasec: scoring?.riasecCode ?? [],
      domainScores: scoring?.domainScores ?? {},
      strengths: scoring?.strengths ?? [],
      improvements: scoring?.improvements ?? [],
      answeredCount: scoring?.answeredCount ?? 0,
      totalQuestions: scoring?.totalQuestions ?? 0,
      completeness,
      confidence: scoring?.confidence,
      rival: scoring?.contrast
        ? {
            title: scoring.contrast.name,
            gap: scoring.contrast.gap,
            onlyForTop: scoring.contrast.onlyForTop,
            onlyForRival: scoring.contrast.onlyForRival,
          }
        : null,
      evidence: buildEvidence(scoring),
    },
    hasResult: Boolean(results && results.length > 0 && scoring && completeness >= 0.8),
  };
}

/** Yo'l xaritasi va boshqa sahnalar uchun qisqa referat (so'z chegarasi muhim). */
export function summarizeContext(ctx: AiContext): string {
  const top = ctx.topCareers[0];
  const domains = Object.entries(ctx.report.domainScores ?? {})
    .sort((a, b) => b[1] - a[1])
    .map(([k, v]) => `${k}:${v}`)
    .join(' ');
  if (!top) return 'Test natijasi yo‘q — avval kasb testini yakunlang.';
  const conf = ctx.report.confidence;
  return `RIASEC ${(ctx.report.riasec ?? []).join('–') || '—'}; omillar ${domains || '—'}; birinchi yo‘nalish ${top.title} (${top.score}%)${
    conf ? `; ishonchlilik ${conf.level} (${conf.score}/100)` : ''
  }.`;
}
