import { ENGINE_VERSION } from '@/data/assessmentBank';
import type { QuestionDef } from '@/data/assessmentBank';
import type { AnswerMap } from '@/lib/assessmentScoring';
import { scoreAssessment, toResultPayload } from '@/lib/assessmentScoring';
import {
  buildAnswerCatalog,
  ensureAttempt,
  finishAttempt,
  optionValue,
  saveAnswers,
} from './api';

/** Katalog bir marta o'qiladi — test davomida savollar ID'si o'zgarmaydi. */
let catalog: Promise<Map<string, { id: string; options: Map<string, string> }>> | null = null;

function catalogOnce() {
  if (!catalog) catalog = buildAnswerCatalog();
  return catalog;
}

export interface SyncInput {
  userId: string;
  questions: QuestionDef[];
  /** Ko'rsatilgan savollar — yashirin shoxdagi javoblar yuborilmaydi. */
  shown: QuestionDef[];
  answers: AnswerMap;
  index: number;
  attemptId: string | null;
}

/**
 * Javoblarni `assessment_answers`ga yozadi. Serverga faqat bazada faol bo'lgan
 * va ko'rsatilgan savollar boradi — qolgani interfeysda qoladi, yashirilmaydi.
 */
export async function syncAttempt(input: SyncInput): Promise<{ attemptId: string | null; error: string | null }> {
  try {
    const map = await catalogOnce();
    const attemptId = await ensureAttempt(input.userId, ENGINE_VERSION);
    if (!attemptId) return { attemptId: null, error: 'attempt' };

    const offered = new Set(input.shown.map(q => q.code));
    const rows = Object.entries(input.answers).flatMap(([code, value]) => {
      if (!offered.has(code)) return [];
      const question = map.get(code);
      if (!question) return [];
      const { ids, slider } = optionValue(input.questions, code, value);
      const optionIds = ids.map(key => question.options.get(key)).filter((v): v is string => Boolean(v));
      if (!optionIds.length && slider === null) return [];
      return [{
        attempt_id: attemptId,
        question_id: question.id,
        selected_option_ids: optionIds,
        slider_value: slider,
      }];
    });

    await saveAnswers(attemptId, rows, input.index);
    return { attemptId, error: null };
  } catch (error) {
    return { attemptId: null, error: error instanceof Error ? error.message : 'sync' };
  }
}

/** Baholash + `assessment_results` — payload webdagi bilan bir xil ustunlar. */
export async function finishAssessment(input: {
  userId: string;
  attemptId: string | null;
  questions: QuestionDef[];
  answers: AnswerMap;
}): Promise<{ scoring: ReturnType<typeof scoreAssessment>; error: string | null }> {
  const scoring = scoreAssessment(input.answers, input.questions);
  if (!input.attemptId) return { scoring, error: 'attempt' };
  const error = await finishAttempt(
    input.attemptId,
    input.userId,
    toResultPayload(scoring) as unknown as Record<string, unknown>,
  );
  return { scoring, error };
}
