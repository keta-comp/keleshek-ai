/**
 * Mobil AI karyera hisoboti.
 *
 * Web `src/pages/AIAnalysis.tsx` + `src/lib/aiPayload.ts` bilan BIR XIL
 * shartnoma: `ai_career_reports` jadvali, xuddi shu ustunlar va
 * `generate_report` payloadi. Web qatlamlari (testStore, aiPayload) Metro'da
 * ishlamaydi — `window`/localStorage-ga tayanadi — shu sabab bu yerda faqat
 * kerakli qism takrorlanadi, so'rovlar esa bir xil jadval/RLS bilan yoziladi.
 *
 * Halollik: model javob bermasa «AI hisoboti» deyilmaydi — `generated_by`
 * ustuni 'rules' bo'lsa interfeys «qoidali tahlil» ko'rsatadi.
 */
import { CATEGORY_LABELS } from '@/data/assessmentBank';
import type { AnswerMap, AnswerValue, ScoringResult } from '@/lib/assessmentScoring';
import type { AiAnswerInput, AiCareerEvidence, AiReportInput, AiCareerInput } from '@/lib/ai';
import { requestAi, type AiResponse } from './ai';
import { buildAnswerCatalog, fetchAssessmentBank, fetchLatestResult, type BankQuestion } from './api';
import { supabase } from './supabase';
import { restoreScoring } from './resultRestore';
import { withTimeout } from './timeout';

export interface StoredReport {
  personality_type: string | null;
  personality_summary: string | null;
  strengths: string[] | null;
  weaknesses: string[] | null;
  learning_style: string | null;
  soft_skills: string[] | null;
  career_recommendations: { career: string; match_score: number; explanation: string }[] | null;
  recommended_universities: { name: string; program?: string; match_reason?: string }[] | null;
  recommended_subjects: string[] | null;
  recommended_exams: { name: string; score_required?: string; preparation_tips?: string[] }[] | null;
  generated_at: string | null;
  generated_by: string | null;
}

export interface ReportContext {
  topCareers: AiCareerInput[];
  answers: AiAnswerInput[];
  report: AiReportInput;
  /** Test 80% dan kam tugagan — hisobot taxmin, natija emas. */
  hasResult: boolean;
}

/**
 * Web `src/lib/ai.ts`dagi `reportRow()` bilan bir xil ustunlar. Alohida nusxa:
 * web moduli `./supabase` (brauzer) import qiladi — Metro'da yura olmaydi.
 */
export function reportRow(r: Record<string, unknown>, source: AiResponse['source'] = null) {
  const arr = (v: unknown) => (Array.isArray(v) ? v : []);
  const str = (v: unknown) => (typeof v === 'string' ? v : null);
  return {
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

export async function loadStoredReport(userId: string): Promise<StoredReport | null> {
  const { data } = await supabase.from('ai_career_reports').select('*').eq('user_id', userId).maybeSingle();
  return (data as StoredReport | null) ?? null;
}

/**
 * Javoblarni `assessment_answers`dan tiklaydi: jadval DB ID'larini saqlaydi,
 * interfeys esa savol kodi + variant kaliti bilan ishlaydi (testSync.
 * `buildAnswerCatalog` shu xaritaning teskarisi).
 */
export async function loadAttemptAnswers(attemptId: string): Promise<AnswerMap> {
  const [catalog, answersRes] = await Promise.all([
    buildAnswerCatalog(),
    supabase
      .from('assessment_answers')
      .select('question_id, selected_option_ids, slider_value')
      .eq('attempt_id', attemptId)
      .limit(400),
  ]);
  const questionIdToCode = new Map<string, string>();
  const optionKeyById = new Map<string, string>();
  for (const [code, entry] of catalog) {
    questionIdToCode.set(entry.id, code);
    for (const [key, id] of entry.options) optionKeyById.set(`${entry.id}:${id}`, key);
  }
  const answers: AnswerMap = {};
  const rows = (answersRes.data ?? []) as Array<{
    question_id: string;
    selected_option_ids: string[] | null;
    slider_value: number | null;
  }>;
  for (const row of rows) {
    const code = questionIdToCode.get(row.question_id);
    if (!code) continue;
    if (typeof row.slider_value === 'number') {
      answers[code] = row.slider_value;
      continue;
    }
    const keys = (row.selected_option_ids ?? [])
      .map(id => optionKeyById.get(`${row.question_id}:${id}`))
      .filter((v): v is string => Boolean(v));
    if (keys.length) answers[code] = keys;
  }
  return answers;
}

function answerInputs(answers: AnswerMap, bank: BankQuestion[]): AiAnswerInput[] {
  return Object.entries(answers)
    .filter(([, value]) => value !== undefined && value !== null &&
      !(Array.isArray(value) && value.length === 0))
    .flatMap(([code, value]) => {
      const question = bank.find(q => q.code === code);
      if (!question) return [];
      const labels = (() => {
        if (question.question_type === 'slider') {
          const n = typeof value === 'number' ? value : Number(value);
          return [String(Number.isFinite(n) ? n : (value as AnswerValue))];
        }
        const keys = Array.isArray(value) ? value : [String(value)];
        return keys.map(k => question.assessment_options.find(o => o.value_key === k)?.label ?? k);
      })();
      return [{
        question: question.prompt,
        category: CATEGORY_LABELS[question.category as keyof typeof CATEGORY_LABELS] ?? question.category,
        selectedOptions: labels,
      } satisfies AiAnswerInput];
    });
}

/** Dvigatel dalillari savol matni bilan (web `buildEvidence` bilan bir xil). */
function buildEvidence(scoring: ScoringResult, bank: BankQuestion[]): AiCareerEvidence[] {
  const textOf = (code: string) => bank.find(q => q.code === code)?.prompt ?? code;
  return (scoring.careers ?? []).slice(0, 3).map(career => ({
    slug: career.slug,
    title: career.name,
    score: career.score,
    coverage: career.coverage,
    supporting: career.supporting.slice(0, 4).map(item => ({
      question: textOf(item.code),
      answer: item.label,
      weight: item.weight,
    })),
    against: career.against.slice(0, 3).map(item => ({
      question: textOf(item.code),
      answer: item.label,
      weight: item.weight,
    })),
  }));
}

/** Payload — web `buildContext()` maydonlari bilan bir xil tartibda. */
export function buildReportContext(
  scoring: ScoringResult,
  answers: AnswerMap,
  bank: BankQuestion[],
): ReportContext {
  const completeness = scoring.completeness ?? 0;
  return {
    topCareers: (scoring.careers ?? []).slice(0, 6).map(career => ({
      title: career.name,
      score: career.score,
      reasons: career.reasons.slice(0, 3),
    })),
    answers: answerInputs(answers, bank),
    report: {
      riasec: scoring.riasecCode ?? [],
      domainScores: scoring.domainScores ?? {},
      strengths: scoring.strengths ?? [],
      improvements: scoring.improvements ?? [],
      answeredCount: scoring.answeredCount ?? 0,
      totalQuestions: scoring.totalQuestions ?? 0,
      completeness,
      confidence: scoring.confidence,
      rival: scoring.contrast
        ? {
            title: scoring.contrast.name,
            gap: scoring.contrast.gap,
            onlyForTop: scoring.contrast.onlyForTop,
            onlyForRival: scoring.contrast.onlyForRival,
          }
        : null,
      evidence: buildEvidence(scoring, bank),
    },
    hasResult: Boolean(scoring.careers?.length && completeness >= 0.8),
  };
}

export interface ReportOutcome {
  ok: boolean;
  report: StoredReport | null;
  /** 'saved' | 'save_failed' | 'no_report'. */
  status: 'saved' | 'save_failed' | 'no_report';
  degraded: boolean;
}

/** Hisobotni `ai_career_reports`ga yozadi (web `refreshReport` bilan bir xil). */
export async function saveReport(input: {
  userId: string;
  res: AiResponse;
}): Promise<ReportOutcome> {
  const raw = input.res.report as Record<string, unknown> | null | undefined;
  if (!raw) return { ok: false, report: null, status: 'no_report', degraded: false };
  const next = { ...(raw as unknown as StoredReport), generated_by: input.res.source ?? 'rules' };
  const { error } = await supabase
    .from('ai_career_reports')
    .upsert(
      { ...reportRow(raw, input.res.source), user_id: input.userId, generated_at: new Date().toISOString() },
      { onConflict: 'user_id' },
    );
  return {
    ok: true,
    report: next,
    status: error ? 'save_failed' : 'saved',
    degraded: input.res.configured === false,
  };
}

/**
 * Hisobot manbai: oxirgi yakunlangan test + uning javoblari + bank.
 * Test bo'lmasa `null` — sahifa ixtiro qilingan natija ko'rsatmaydi.
 */
export async function loadReportSource(userId: string): Promise<{
  scoring: ScoringResult;
  answers: AnswerMap;
  bank: BankQuestion[];
  attemptId: string;
} | null> {
  const row = await fetchLatestResult(userId);
  if (!row) return null;
  const stored = row as unknown as Parameters<typeof restoreScoring>[0];
  const attemptId = stored.attempt_id;
  if (!attemptId) return null;
  const [bank, answers] = await Promise.all([
    fetchAssessmentBank(),
    loadAttemptAnswers(attemptId),
  ]);
  return {
    scoring: restoreScoring(stored, stored.answered_count ?? 0),
    answers,
    bank,
    attemptId,
  };
}

const NO_RESPONSE: AiResponse = {
  ok: false, text: null, report: null, plan: null, source: null, configured: false,
  code: 'timeout', message: null, remaining: null,
};

/**
 * Hisobot so'rovi. Edge funksiya Google tomonidan 503 bo'lganda 16 s gacha
 * kutadi; qurilmada ulanish uzilib qolsa tugma cheksiz aylanib qolmasligi uchun
 * 75 s chegara qo'yilgan — interfeys shunda halol «jawob kelmadi» deydi.
 */
export function requestReport(ctx: ReportContext): Promise<AiResponse> {
  return withTimeout(
    requestAi({
      action: 'generate_report',
      topCareers: ctx.topCareers,
      answers: ctx.answers,
      report: ctx.report,
    }),
    NO_RESPONSE,
    75_000,
  );
}
