import {
  CAREER_NAMES,
  RIASEC_DOMAINS,
  type CareerSlug,
  type DomainCode,
} from '@/data/assessmentBank';
import type {
  CareerEvidenceItem,
  ConfidenceLevel,
  ScoringResult,
} from '@/lib/assessmentScoring';
import { tr } from '@/i18n';
import { fetchLatestResult } from './api';

interface StoredMatch {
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
}

interface StoredResult {
  attempt_id: string;
  domain_scores: Record<string, number>;
  top_domains: DomainCode[];
  match_explanations: StoredMatch[];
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
}

const DOMAIN_ORDER: DomainCode[] = ['R', 'I', 'A', 'S', 'E', 'C'];

/**
 * Saqlangan natijani interfeys modeliga aylantiradi (web testStore'dagi
 * `loadLatest` bilan bir xil qoida). Server matni o'zbekchada saqlanadi,
 * omil nomlari esa ko'ruvchi tilidan qayta quriladi.
 */
export function restoreScoring(row: StoredResult, answerCount: number): ScoringResult {
  const total = row.total_questions ?? answerCount;
  const weakDomains = DOMAIN_ORDER.slice()
    .sort((a, b) => (row.domain_scores?.[a] ?? 0) - (row.domain_scores?.[b] ?? 0))
    .slice(0, 2);
  const codes = (row.top_domains ?? []).filter(code => DOMAIN_ORDER.includes(code));

  return {
    engineVersion: row.engine_version ?? '',
    domainScores: {
      R: row.domain_scores?.R ?? 0,
      I: row.domain_scores?.I ?? 0,
      A: row.domain_scores?.A ?? 0,
      S: row.domain_scores?.S ?? 0,
      E: row.domain_scores?.E ?? 0,
      C: row.domain_scores?.C ?? 0,
    },
    domainRaw: { R: 0, I: 0, A: 0, S: 0, E: 0, C: 0 },
    riasecCode: codes,
    riasecLabel: codes.map(code => tr(RIASEC_DOMAINS[code]?.nameUz ?? code)).join(', '),
    careers: (row.match_explanations ?? []).map(entry => ({
      slug: entry.slug as CareerSlug,
      name: CAREER_NAMES[entry.slug as CareerSlug] ?? entry.name ?? entry.slug,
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
    answeredCount: answerCount,
    totalQuestions: total,
    completeness: total ? Math.min(1, answerCount / total) : 1,
    strengths: row.strengths ?? [],
    improvements: row.improvements ?? [],
    weakDomains,
    lowConfidenceDomains: [],
    // Eski urinishlarda ishonchlilik saqlanmagan — yo'qini bor deb ko'rsatilmaydi.
    confidence: row.decision_confidence?.level
      ? {
          level: row.decision_confidence.level as ConfidenceLevel,
          score: row.decision_confidence.score ?? 0,
          reasons: row.decision_confidence.reasons ?? [],
        }
      : { level: 'past', score: 0, reasons: [tr('Bu natija eski dvigatel versiyasida saqlangan — ishonchlilik hisoblanmagan.')] },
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
    notes: row.decision_confidence?.notes ?? [],
  };
}

/** Bazadagi oxirgi natija — ilova qayta ochilganda ham sahifa bo'sh qolmasin. */
export async function loadStoredScoring(
  userId: string,
): Promise<{ scoring: ScoringResult; attemptId: string } | null> {
  const row = await fetchLatestResult(userId);
  if (!row) return null;
  const stored = row as unknown as StoredResult;
  return { scoring: restoreScoring(stored, stored.answered_count ?? 0), attemptId: stored.attempt_id };
}
