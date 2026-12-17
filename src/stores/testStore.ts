import { create } from 'zustand';
import { CAREER_NAMES, ENGINE_VERSION, RIASEC_DOMAINS, orderedQuestions } from '../data/assessmentBank';
import type { CareerSlug, DomainCode, QuestionDef } from '../data/assessmentBank';
import { careers as careerCards } from '../data/careers';
import { tr } from '../i18n';
import { loadAssessmentBank } from '../lib/assessmentSource';
import { tierQuestions, visibleQuestions } from '../lib/adaptiveBank';
import { scoreAssessment, toResultPayload } from '../lib/assessmentScoring';
import type {
  AnswerMap,
  AnswerValue,
  CareerEvidenceItem,
  ConfidenceLevel,
  ScoringResult,
} from '../lib/assessmentScoring';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { claimLegacy, currentUserId, bindUserStorage, userKey } from '../lib/userStorage';
import type { CareerMatch } from '../types';

const STORAGE_KEY = 'keleshek:assessment:v2';
const STATIC_BANK = orderedQuestions();

export type SyncState = 'idle' | 'pending' | 'saving' | 'saved' | 'error';

interface Persisted {
  answers: AnswerMap;
  index: number;
  attemptId: string | null;
  savedAt: string;
}

interface TestState {
  index: number;
  answers: AnswerMap;
  /**
   * Faol savollar banki. Baza ulang bo'lmasa yoki bank to'liq bo'lmasa
   * statik `assessmentBank.ts` qoladi — manba `bankSource`da ko'rsatiladi.
   */
  questions: QuestionDef[];
  bankSource: 'db' | 'static';
  bankNotice: string | null;
  /** Dvigatel xulosasi — xom ballar, RIASEC kodi, izohlar. */
  scoring: ScoringResult | null;
  /** Interfeys uchun kasb obyektlari bilan bog'langan natija. */
  results: CareerMatch[] | null;
  topDomains: string[];
  savedAt: string | null;
  attemptId: string | null;
  sync: SyncState;
  syncError: string | null;
  /** Javob serverga yuborilmasa — sababi. «Saqlandi» deb yashirmaymiz. */
  syncNotice: string | null;
  userId: string | null;
  /** `true` — Premium: butun bank. Server javobi kelguncha `false` (asosiy). */
  premium: boolean;
  setPremium: (premium: boolean) => void;
  /** Bazadagi savollar bankini bir marta yuklaydi (statik bank — fallback). */
  loadBank: () => Promise<void>;
  setAnswer: (code: string, value: AnswerValue) => void;
  nextStep: () => void;
  prevStep: () => void;
  goToStep: (step: number) => void;
  computeResults: () => CareerMatch[] | null;
  /** Backend bilan urinish ochadi va javoblarni yuboradi. */
  syncAttempt: () => Promise<void>;
  /** Natijani saqlaydi; backend bo'lmasa lokal saqlangan holda qoladi. */
  /**
   * `saved` — natija serverda; `local` — shu brauzerdagi qoralma saqlangan.
   * Ikkalasi ham yo'q bo'lsa, Test sahifasi natijalar sahifasiga o'tkazmaydi.
   */
  finish: () => Promise<{ saved: boolean; local: boolean; message: string | null }>;
  setUser: (userId: string | null) => void;
  /** Saqlangan natijani serverdan qaytarib o'qiydi (lokal javoblar bo'lmasa). */
  loadLatest: (userId: string) => Promise<boolean>;
  resetTest: () => void;
  /** Hisob almashganda in-memory test holatini tozalaydi (localStoragega tegmaydi). */
  resetState: () => void;
  hasProgress: () => boolean;
}

function readPersisted(): Persisted | null {
  try {
    const raw = localStorage.getItem(userKey(STORAGE_KEY));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<Persisted>;
    if (!parsed || typeof parsed !== 'object' || !parsed.answers) return null;
    return {
      answers: parsed.answers,
      index: typeof parsed.index === 'number' ? parsed.index : 0,
      attemptId: parsed.attemptId ?? null,
      savedAt: parsed.savedAt ?? new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

type PersistInput = Pick<TestState, 'answers' | 'index' | 'attemptId'>;

function persist(state: PersistInput): string | null {
  try {
    const payload: Persisted = {
      answers: state.answers,
      index: state.index,
      attemptId: state.attemptId,
      savedAt: new Date().toISOString(),
    };
    localStorage.setItem(userKey(STORAGE_KEY), JSON.stringify(payload));
    return payload.savedAt;
  } catch {
    return null;
  }
}

// ------------------------------------------------------------- katalog cache
interface QuestionCatalog {
  id: string;
  options: Map<string, string>;
}

let catalogPromise: Promise<Map<string, QuestionCatalog>> | null = null;

/** Savol kodlarini UUIDlarga aylantiradi — DB javoblari shu orqali yoziladi. */
async function loadCatalog(): Promise<Map<string, QuestionCatalog>> {
  if (!catalogPromise) {
    catalogPromise = (async () => {
      const [{ data: questions, error: qError }, { data: options, error: oError }] = await Promise.all([
        supabase.from('assessment_questions').select('id, code').eq('is_active', true),
        supabase.from('assessment_options').select('id, value_key, question_id').eq('is_active', true),
      ]);
      if (qError || oError || !questions) {
        catalogPromise = null;
        throw new Error(qError?.message || oError?.message || tr('Savollar katalogini olib bo‘lmadi'));
      }
      const byId = new Map<string, QuestionCatalog>();
      for (const row of questions as { id: string; code: string }[]) {
        byId.set(row.code, { id: row.id, options: new Map() });
      }
      for (const row of (options ?? []) as { id: string; value_key: string; question_id: string }[]) {
        for (const entry of byId.values()) {
          if (entry.id === row.question_id) entry.options.set(row.value_key, row.id);
        }
      }
      return byId;
    })();
  }
  return catalogPromise;
}

function optionValue(questions: QuestionDef[], questionCode: string, answer: AnswerValue): { ids: string[]; slider: number | null } {
  const question = questions.find(q => q.code === questionCode);
  if (!question) return { ids: [], slider: null };
  if (question.type === 'slider') {
    return { ids: [], slider: typeof answer === 'number' ? answer : Number(answer) };
  }
  const selected = Array.isArray(answer) ? answer : [String(answer)];
  return { ids: selected, slider: null };
}

async function ensureAttempt(userId: string, attemptId: string | null): Promise<string> {
  if (attemptId) return attemptId;
  const { data: existing } = await supabase
    .from('assessment_attempts')
    .select('id')
    .eq('user_id', userId)
    .eq('status', 'in_progress')
    .order('started_at', { ascending: false })
    .maybeSingle();
  if (existing?.id) return existing.id as string;

  const { data: created, error } = await supabase
    .from('assessment_attempts')
    .insert({ user_id: userId, status: 'in_progress', engine_version: ENGINE_VERSION })
    .select('id')
    .single();
  if (error || !created) throw new Error(error?.message || tr('Urinish ochilmadi'));
  return created.id as string;
}

function toCareerMatches(scoring: ScoringResult): CareerMatch[] {
  return scoring.careers
    .map(entry => {
      const career = careerCards.find(c => c.slug === entry.slug);
      if (!career) return null;
      return {
        career,
        score: entry.score,
        matchReasons: entry.reasons,
        evidence: entry.evidence,
        directScore: entry.directScore,
        affinityScore: entry.affinityScore,
        coverage: entry.coverage,
      } as CareerMatch;
    })
    .filter((m): m is CareerMatch => m !== null);
}

const restored = readPersisted();

/** `setPremium` orqali yoziladi — server javobi kelguncha Bepul deb olinadi. */
let premiumBank = false;

/**
 * `index` — shoxlanishdan keyingi ro'yxatdagi ordinal, ya'ni javoblarga qarab
 * o'zgaruvchi ko'rinadigan savollar bo'yicha sano'ladi. Shartli savol
 * yashirinsa indeks ro'yxatdan tashqariga chiqmasligi kerak.
 *
 * Tarif filtri shu yerdan: Bepul tarifda asosiy bo'limlar topshiriladi,
 * kengaytirilganlari Premiumda ochiladi.
 */
function shownOf(questions: QuestionDef[], answers: AnswerMap): QuestionDef[] {
  return visibleQuestions(tierQuestions(questions, premiumBank), answers);
}

function clampIndex(index: number, questions: QuestionDef[], answers: AnswerMap): number {
  const total = shownOf(questions, answers).length;
  return Math.min(Math.max(index, 0), Math.max(total - 1, 0));
}

export const useTestStore = create<TestState>((set, get) => ({
  index: restored?.index ?? 0,
  answers: restored?.answers ?? {},
  scoring: null,
  results: null,
  topDomains: [],
  savedAt: restored?.savedAt ?? null,
  attemptId: restored?.attemptId ?? null,
  sync: 'idle',
  syncError: null,
  syncNotice: null,
  userId: null,
  premium: false,
  questions: STATIC_BANK,
  bankSource: 'static',
  bankNotice: null,

  loadBank: async () => {
    const bank = await loadAssessmentBank();
    set(state => ({
      questions: bank.questions,
      bankSource: bank.source,
      bankNotice: bank.notice,
      // Bank qisqarsa yoki shoxlar yashirinsa saqlangan indeks chegaradan chiqib ketmasligi kerak.
      index: clampIndex(state.index, bank.questions, state.answers),
    }));
  },

  /**
   * Tarif holati o'zgarsa ko'rinadigan ro'yxat uzunlashadi/qisqaradi — indeks
   * va progress shundan keyin qayta hisoblanadi.
   */
  setPremium: premium => {
    if (premiumBank === premium) return;
    premiumBank = premium;
    set(state => ({
      premium,
      index: clampIndex(state.index, state.questions, state.answers),
    }));
  },

  setAnswer: (code, value) => {
    set(state => {
      const answers = { ...state.answers, [code]: value };
      const index = clampIndex(state.index, state.questions, answers);
      const savedAt = persist({ answers, index, attemptId: state.attemptId });
      return { answers, index, savedAt: savedAt ?? state.savedAt, sync: 'pending' as SyncState };
    });
    const { userId } = get();
    if (userId && isSupabaseConfigured) void get().syncAttempt();
  },

  nextStep: () => {
    set(state => {
      const index = Math.min(state.index + 1, Math.max(shownOf(state.questions, state.answers).length - 1, 0));
      return { index, savedAt: persist({ ...state, index }) ?? state.savedAt };
    });
  },

  prevStep: () => {
    set(state => {
      const index = Math.max(state.index - 1, 0);
      return { index, savedAt: persist({ ...state, index } as TestState) ?? state.savedAt };
    });
  },

  goToStep: step => {
    set(state => {
      const index = clampIndex(step, state.questions, state.answers);
      return { index, savedAt: persist({ ...state, index } as TestState) ?? state.savedAt };
    });
  },

  computeResults: () => {
    const { answers, questions } = get();
    /** Bo'sh javobdan «natija» chiqarilmaydi. Qurilmadagi javoblar o'chirilgan
     *  bo'lsa nol ballar serverdagi haqiqiy natijani bosib, butun platformada
     *  «0% moslik» ko'rsatardi; javob bo'lmasa sahifalar `loadLatest`ga tayanadi. */
    if (Object.keys(answers).length === 0) return get().results;
    /** Faqat shu o'quvchiga ko'rsatilgan savollar hisobga kiradi — yashirin
     *  shoxlar maxrajga qo'shilsa, qamrov sun'iy pasayadi. */
    const scoring = scoreAssessment(answers, shownOf(questions, answers));
    const results = toCareerMatches(scoring);
    set({ scoring, results, topDomains: scoring.riasecCode });
    return results;
  },

  setUser: userId => {
    const prev = get().userId;
    if (prev === userId) return;
    set({ userId });
    // Brauzerdagi javoblar boshqa hisobga tegishli bo'lsa ularni serverga
    // yubormaymiz — aks holda bir o'quvchining urinishi ikkinchisiga yoziladi.
    const foreign = Boolean(prev) && prev !== currentUserId();
    if (userId && isSupabaseConfigured && !foreign && Object.keys(get().answers).length > 0) {
      void get().syncAttempt();
    }
  },

  loadLatest: async userId => {
    if (!userId || !isSupabaseConfigured) return false;
    if ((get().results ?? []).length > 0) return true;
    const { data, error } = await supabase
      .from('assessment_results')
      .select('*')
      .eq('user_id', userId)
      .order('calculated_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error || !data) return false;

    const row = data as {
      attempt_id: string;
      domain_scores: Record<string, number>;
      top_domains: DomainCode[];
      match_explanations: {
        slug: string;
        score: number;
        name?: string;
        affinity_score?: number;
        direct_score?: number | null;
        reasons: string[];
        evidence: string[];
        supporting?: CareerEvidenceItem[];
        against?: CareerEvidenceItem[];
        counter_reasons?: string[];
        coverage?: number;
      }[];
      decision_confidence?: { level?: string; score?: number; reasons?: string[]; notes?: string[] };
      career_contrast?: {
        slug?: string;
        name?: string;
        gap?: number;
        only_for_top?: string[];
        only_for_rival?: string[];
      } | null;
      answered_count?: number;
      total_questions?: number;
      strengths: string[];
      improvements: string[];
      engine_version: string;
    };
    const { data: answerRows } = await supabase
      .from('assessment_answers')
      .select('question_id')
      .eq('attempt_id', row.attempt_id);
    const answered = new Set((answerRows ?? []).map(a => a.question_id as string)).size;
    const total = shownOf(get().questions, get().answers).length;
    /** Dvigatel qoidasi — eng past ikki omil. Matn ko'ruvchi tilida qayta qurilsin. */
    const weakDomains = (Object.keys(RIASEC_DOMAINS) as DomainCode[])
      .sort((a, b) => (row.domain_scores?.[a] ?? 0) - (row.domain_scores?.[b] ?? 0))
      .slice(0, 2);
    const scoring: ScoringResult = {
      engineVersion: row.engine_version,
      domainScores: {
        R: row.domain_scores?.R ?? 0,
        I: row.domain_scores?.I ?? 0,
        A: row.domain_scores?.A ?? 0,
        S: row.domain_scores?.S ?? 0,
        E: row.domain_scores?.E ?? 0,
        C: row.domain_scores?.C ?? 0,
      },
      domainRaw: { R: 0, I: 0, A: 0, S: 0, E: 0, C: 0 },
      riasecCode: row.top_domains ?? [],
      riasecLabel: (row.top_domains ?? []).map(code => tr(RIASEC_DOMAINS[code]?.nameUz ?? code)).filter(Boolean).join(', '),
      careers: (row.match_explanations ?? []).map(entry => ({
        slug: entry.slug as CareerSlug,
        name: CAREER_NAMES[entry.slug as CareerSlug] ?? entry.slug,
        score: entry.score,
        affinityScore: entry.affinity_score ?? entry.score,
        directScore: entry.direct_score ?? null,
        reasons: entry.reasons ?? [],
        evidence: entry.evidence ?? [],
        supporting: entry.supporting ?? [],
        against: entry.against ?? [],
        counterReasons: entry.counter_reasons ?? [],
        coverage: entry.coverage ?? 0,
      })),
      answeredCount: answered,
      totalQuestions: total,
      completeness: total ? Math.min(1, answered / total) : 1,
      strengths: row.strengths ?? [],
      improvements: row.improvements ?? [],
      // Serverdagi matn kanonik o'zbekchada qoladi, ammo omil kodlari
      // tiklangani uchun izohlar ko'ruvchi tilidan qayta quriladi.
      weakDomains,
      lowConfidenceDomains: [],
      /** Eski urinishlarda ishonchlilik saqlanmagan — yo'qini bor deb ko'rsatilmaydi. */
      confidence: row.decision_confidence?.level
        ? {
            level: row.decision_confidence.level as ConfidenceLevel,
            score: row.decision_confidence.score ?? 0,
            reasons: row.decision_confidence.reasons ?? [],
          }
        : {
            level: 'past',
            score: 0,
            reasons: [tr('Bu natija eski dvigatel versiyasida saqlangan — ishonchlilik hisoblanmagan.')],
          },
      contrast: row.career_contrast?.slug
        ? {
            slug: row.career_contrast.slug as CareerSlug,
            name:
              CAREER_NAMES[row.career_contrast.slug as CareerSlug] ??
              row.career_contrast.name ??
              row.career_contrast.slug,
            gap: row.career_contrast.gap ?? 0,
            onlyForTop: row.career_contrast.only_for_top ?? [],
            onlyForRival: row.career_contrast.only_for_rival ?? [],
          }
        : null,
      notes: [
        ...(row.decision_confidence?.notes ?? []),
        tr('Bu natija serverdagi saqlangan {answered}/{total} javobdan yuklandi.', { answered, total }),
      ],
    };
    set({
      scoring,
      results: toCareerMatches(scoring),
      topDomains: scoring.riasecCode,
      attemptId: row.attempt_id,
    });
    return true;
  },

  syncAttempt: async () => {
    const { userId, answers, attemptId, questions } = get();
    if (!userId || !isSupabaseConfigured) {
      set({ sync: 'idle' });
      return;
    }
    set({ sync: 'saving', syncError: null });
    try {
      const catalog = await loadCatalog();
      const id = await ensureAttempt(userId, attemptId);
      if (id !== attemptId) set({ attemptId: id });

      /** Yashirin shoxda qolgan javob serverga yuborilmaydi — savol ko'rsatilmagan. */
      const offered = new Set(shownOf(questions, answers).map(q => q.code));
      const rows = Object.entries(answers).flatMap(([code, value]) => {
        if (!offered.has(code)) return [];
        const question = catalog.get(code);
        if (!question) return [];
        const { ids, slider } = optionValue(questions, code, value);
        const optionIds = ids.map(key => question.options.get(key)).filter((v): v is string => Boolean(v));
        if (optionIds.length === 0 && slider === null) return [];
        return [{
          attempt_id: id,
          question_id: question.id,
          selected_option_ids: optionIds,
          slider_value: slider,
        }];
      });

      if (rows.length > 0) {
        const { error } = await supabase
          .from('assessment_answers')
          .upsert(rows, { onConflict: 'attempt_id,question_id' });
        if (error) throw new Error(error.message);
      }
      await supabase
        .from('assessment_attempts')
        .update({ current_index: get().index, updated_at: new Date().toISOString() })
        .eq('id', id);
      const skipped = Object.keys(answers).filter(code => !catalog.has(code)).length;
      const hidden = Object.keys(answers).filter(code => !offered.has(code) && catalog.has(code)).length;
      set({
        sync: 'saved',
        syncError: null,
        syncNotice: skipped
          ? tr('{skipped} ta javob serverga yuborilmadi — bu savollar bazada faol emas.', { skipped })
          : hidden
            ? tr('{n} ta javob yuborilmadi — javoblaringizga ko‘ra bu savollar endi ko‘rsatilmaydi.', { n: hidden })
            : null,
      });
    } catch (error) {
      set({ sync: 'error', syncError: error instanceof Error ? error.message : tr('Server bilan bog‘lanmadi') });
    }
  },

  finish: async () => {
    const results = get().computeResults();
    const local = Boolean(get().savedAt);
    if (!results || results.length === 0) return { saved: false, local, message: tr('Natija hisoblanmadi') };

    const { userId, scoring } = get();
    if (!userId || !scoring || !isSupabaseConfigured) {
      return {
        saved: false,
        local,
        message: isSupabaseConfigured
          ? tr('Natija faqat shu brauzerda saqlandi — serverga yozib bo‘lmadi.')
          : tr('Backend ulanmagan: natija faqat shu qurilmada saqlandi.'),
      };
    }

    set({ sync: 'saving' });
    try {
      await get().syncAttempt();
      // Attempt birinchi marta shu yerda ochiladi: `attemptId` ni oldindan
      // kutsek, birinchi yakunlashda serverga hech qanday natija yozilmaydi.
      const attemptId = get().attemptId;
      const syncFailure = get().syncError;
      if (syncFailure) throw new Error(syncFailure);
      if (!attemptId) throw new Error(tr('Urinish ochilmadi'));
      const payload = toResultPayload(scoring);
      const { error: resultError } = await supabase
        .from('assessment_results')
        .upsert(
          { ...payload, attempt_id: attemptId, user_id: userId },
          { onConflict: 'attempt_id' },
        );
      if (resultError) throw new Error(resultError.message);
      const { error: attemptError } = await supabase
        .from('assessment_attempts')
        .update({ status: 'completed', completed_at: new Date().toISOString() })
        .eq('id', attemptId);
      if (attemptError) throw new Error(attemptError.message);
      set({ sync: 'saved', syncError: null, attemptId: null });
      return { saved: true, local: true, message: null };
    } catch (error) {
      const message = error instanceof Error ? error.message : tr('Server xatosi');
      set({ sync: 'error', syncError: message });
      return { saved: false, local, message };
    }
  },

  resetTest: () => {
    const { userId, attemptId } = get();
    try {
      localStorage.removeItem(userKey(STORAGE_KEY));
    } catch {
      /* localStorage yopiq bo'lsa — faqat state tozalanadi */
    }
    set({
      index: 0,
      answers: {},
      scoring: null,
      results: null,
      topDomains: [],
      savedAt: null,
      attemptId: null,
      sync: 'idle',
      syncError: null,
      syncNotice: null,
    });
    if (userId && attemptId && isSupabaseConfigured) {
      void supabase
        .from('assessment_attempts')
        .update({ status: 'abandoned' })
        .eq('id', attemptId)
        .eq('user_id', userId);
    }
  },

  resetState: () => {
    set({
      index: 0,
      answers: readPersisted()?.answers ?? {},
      scoring: null,
      results: null,
      topDomains: [],
      savedAt: null,
      attemptId: null,
      sync: 'idle',
      syncError: null,
      syncNotice: null,
      userId: null,
    });
  },

  hasProgress: () => Object.keys(get().answers).length > 0,
}));

/**
 * Hisob almashganda javoblar saqlanadigan bo'lim shu foydalanuvchinikiga
 * almashtiriladi. Server tomonida hech narsa o'chirilmaydi — faqat in-memory
 * holat tozalanadi, shuning uchun urinish keyingi hisobga yozib yuborilmaydi.
 */
bindUserStorage(() => {
  claimLegacy(STORAGE_KEY);
  useTestStore.getState().resetState();
  const uid = currentUserId();
  if (uid) void useTestStore.getState().loadLatest(uid);
});
