import { create } from 'zustand';
import type { QuestionDef } from '@/data/assessmentBank';
import type { AnswerMap, ScoringResult } from '@/lib/assessmentScoring';

/**
 * Test yugurtish holati — `test/index.tsx` yozadi, `test/result.tsx` o'qiydi.
 * Natijani bazadan qayta o'qish ham mumkin (`fetchLatestResult`), shuning
 * uchun ilova qayta ochilganda sahifa bo'sh qolmaydi.
 */
interface TestRunState {
  answers: AnswerMap;
  questions: QuestionDef[];
  scoring: ScoringResult | null;
  attemptId: string | null;
  setQuestions: (questions: QuestionDef[]) => void;
  setAnswer: (code: string, value: AnswerMap[string]) => void;
  setScoring: (scoring: ScoringResult | null, attemptId: string | null) => void;
  setAttemptId: (attemptId: string | null) => void;
  reset: () => void;
}

export const useTestRun = create<TestRunState>(set => ({
  answers: {},
  questions: [],
  scoring: null,
  attemptId: null,
  setQuestions: questions => set({ questions }),
  setAnswer: (code, value) =>
    set(state => ({ answers: { ...state.answers, [code]: value } })),
  setScoring: (scoring, attemptId) => set({ scoring, attemptId }),
  setAttemptId: attemptId => set({ attemptId }),
  reset: () => set({ answers: {}, scoring: null, attemptId: null }),
}));
