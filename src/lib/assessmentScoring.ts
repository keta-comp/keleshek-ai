/**
 * KELESHEK AI — karyera testini hisoblash dvigateli.
 *
 * Eski versiya natijaga `40 + Math.random()*20` aralashmasini qo'shardi, ya'ni
 * javoblar moslik foiziga deyarli ta'sir qilmas edi. Bu modul butunlay
 * deterministik: bir xil javoblar har doim bir xil natija beradi.
 *
 * Model — Holland (RIASEC):
 *   1) Har javob varianti 6 ta shaxs omiliga (+/-) ball qo'shadi.
 *   2) Omil ballari "shu omilga javob beruvchi savollarning mumkin bo'lgan
 *      oralig'i"ga nisbatan 0..100 ga normalizatsiya qilinadi — shuning uchun
 *      qisman topshirilgan test ham solishtirish mumkin bo'ladi.
 *   3) Kasb mosligi = omil affiniteti (CAREER_DOMAIN_AFFINITY) + bankda
 *      bevosita berilgan kasb ballari.
 *   4) Izohlar foydalanuvchining haqiqiy javoblaridan chiqariladi, shablon
 *      matnlardan emas.
 */

import { tr } from '../i18n';
import {
  CAREER_DOMAIN_AFFINITY,
  CAREER_NAMES,
  ENGINE_VERSION,
  orderedQuestions,
  RIASEC_DOMAINS,
} from '../data/assessmentBank';
import type { CareerSlug, DomainCode, QuestionDef } from '../data/assessmentBank';

export type AnswerValue = string[] | number;
export type AnswerMap = Record<string, AnswerValue>;

export interface ScoredCareer {
  slug: CareerSlug;
  name: string;
  /** 0..100 — yakuniy moslik. */
  score: number;
  /** Faqat RIASEC affinitetidan hisoblangan qism. */
  affinityScore: number;
  /** Bankdagi bevosita kasb og'irliklaridan hisoblangan qism (o'lchanmasa — null). */
  directScore: number | null;
  /** Javoblar bilan bog'langan izohlar (eng yuqoridan pastga). */
  reasons: string[];
  /** Moslikka eng ko'p hissa qo'shgan savol kodlari. */
  evidence: string[];
}

export interface ScoringResult {
  engineVersion: string;
  /** Har omil bo'yicha 0..100 normalizatsiyalangan ball. */
  domainScores: Record<DomainCode, number>;
  /** Xom (normalizatsiyalanmagan) ballar — nazorat va debug uchun. */
  domainRaw: Record<DomainCode, number>;
  /** Uchta yetakchi omil — RIASEC kodi, masalan ['I','R','A']. */
  riasecCode: DomainCode[];
  /** Yetakchi omilning golland tipi, masalan "RIA — Tadqiqotchi-Amalchi-Ijodkor". */
  riasecLabel: string;
  careers: ScoredCareer[];
  answeredCount: number;
  totalQuestions: number;
  /** Javob berish shart bo'lgan savollardan qanchasi javoblangan (0..1). */
  completeness: number;
  /** Yetakchi omillarning izohli tavsifi (DB'dagi strengths ustuni bilan bir xil). */
  strengths: string[];
  /** Eng past omillar bo'yicha rivojlantirish tavsiyalari. */
  improvements: string[];
  /** Tavsiyalar qaysi omillardan qurilgani — matn interfeys tilida qurilsin. */
  weakDomains: DomainCode[];
  /** Etarli javob bo'lmagan omillar — natijani ehtiyotkor o'qish kerak. */
  lowConfidenceDomains: DomainCode[];
  notes: string[];
}

const DOMAIN_ORDER: DomainCode[] = ['R', 'I', 'A', 'S', 'E', 'C'];
const CAREER_SLUGS = Object.keys(CAREER_NAMES) as CareerSlug[];

/** Bevosita kasb ballarining salmagi; qolgan qismi RIASEC affinitetidan olinadi. */
const DIRECT_WEIGHT = 0.28;
/** Kamida shuncha majburiy savol javoblanmasa — natija ishonchsiz deb belgilanadi. */
const MIN_RELIABLE_RATIO = 0.6;

function emptyDomainRecord(): Record<DomainCode, number> {
  return { R: 0, I: 0, A: 0, S: 0, E: 0, C: 0 };
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Slider qiymatini 0..1 koeffitsiyentiga aylantiradi. */
function sliderFactor(scale: NonNullable<QuestionDef['scale']>, value: number): number {
  const span = scale.max - scale.min;
  if (span <= 0) return 0;
  return clamp((value - scale.min) / span, 0, 1);
}

interface QuestionWeights {
  /** Har omil bo'yicha berilishi mumkin bo'lgan eng katta / eng kichik ball. */
  domainMax: Record<DomainCode, number>;
  domainMin: Record<DomainCode, number>;
  careerMax: Record<CareerSlug, number>;
}

/**
 * Bir savol uchun javob berish mumkin bo'lgan variantlardan kelib chiqib,
 * mumkin bo'lgan minimal va maksimal ballarni hisoblaydi.
 * multi_select'da eng yaxshi `maxSelect` ta variant yig'indisi olinadi.
 */
function measurableRange(question: QuestionDef): QuestionWeights {
  const domainMax = emptyDomainRecord();
  const domainMin = emptyDomainRecord();
  const careerMax = Object.fromEntries(CAREER_SLUGS.map(s => [s, 0])) as Record<CareerSlug, number>;

  if (question.type === 'slider') {
    const effect = question.scale?.effect;
    if (!effect) return { domainMax, domainMin, careerMax };
    for (const code of DOMAIN_ORDER) domainMax[code] += Math.max(0, effect.domains?.[code] ?? 0);
    for (const slug of CAREER_SLUGS) careerMax[slug] += Math.max(0, effect.careers?.[slug] ?? 0);
    return { domainMax, domainMin, careerMax };
  }

  const limit = question.type === 'multi_select' ? (question.maxSelect ?? question.options.length) : 1;

  for (const code of DOMAIN_ORDER) {
    const perOption = question.options.map(o => o.domains?.[code] ?? 0).sort((a, b) => b - a);
    domainMax[code] += topSum(perOption, limit, 1);
    domainMin[code] += topSum(perOption, limit, -1);
  }
  for (const slug of CAREER_SLUGS) {
    const perOption = question.options.map(o => o.careers?.[slug] ?? 0).sort((a, b) => b - a);
    careerMax[slug] += topSum(perOption, limit, 1);
  }

  return { domainMax, domainMin, careerMax };
}

/** Saralangan massivdan eng yaxshi `limit` ta element yig'indisi (direction=-1 — eng yomon). */
function topSum(sortedDesc: number[], limit: number, direction: 1 | -1): number {
  const picked = direction === 1
    ? sortedDesc.filter(v => v > 0).slice(0, limit)
    : sortedDesc.filter(v => v < 0).reverse().slice(0, limit);
  return picked.reduce((a, b) => a + b, 0);
}

interface Contribution {
  domains: Record<DomainCode, number>;
  careers: Record<CareerSlug, number>;
  labels: string[];
}

/** Javoblangan savoldan kelib chiqqan hissa. */
function contributionOf(question: QuestionDef, answer: AnswerValue): Contribution | null {
  const domains = emptyDomainRecord();
  const careers = Object.fromEntries(CAREER_SLUGS.map(s => [s, 0])) as Record<CareerSlug, number>;
  const labels: string[] = [];

  if (question.type === 'slider') {
    const value = typeof answer === 'number' ? answer : Number(answer);
    if (!Number.isFinite(value) || !question.scale) return null;
    const factor = sliderFactor(question.scale, value);
    const effect = question.scale.effect;
    if (effect) {
      for (const code of DOMAIN_ORDER) domains[code] += (effect.domains?.[code] ?? 0) * factor;
      for (const slug of CAREER_SLUGS) careers[slug] += (effect.careers?.[slug] ?? 0) * factor;
    }
    labels.push(`${question.scale.minLabel} → ${value}`);
    return { domains, careers, labels };
  }

  const selected = Array.isArray(answer) ? answer : [String(answer)];
  const matched = question.options.filter(o => selected.includes(o.key));
  if (matched.length === 0) return null;

  for (const option of matched) {
    for (const code of DOMAIN_ORDER) domains[code] += option.domains?.[code] ?? 0;
    for (const slug of CAREER_SLUGS) careers[slug] += option.careers?.[slug] ?? 0;
    labels.push(option.label);
  }
  return { domains, careers, labels };
}

/** Kasbning RIASEC affinitetidan keladigan mosligi (0..100). */
function affinityScoreFor(slug: CareerSlug, domainScores: Record<DomainCode, number>): number {
  const affinity = CAREER_DOMAIN_AFFINITY[slug];
  let sum = 0;
  let weight = 0;
  for (const code of DOMAIN_ORDER) {
    const w = affinity[code] ?? 0;
    if (w <= 0) continue;
    sum += domainScores[code] * w;
    weight += w;
  }
  return weight > 0 ? sum / weight : 0;
}

/** Kasbga bir savolning hissi — izoh tanlash uchun. */
function careerContribution(
  slug: CareerSlug,
  domains: Record<DomainCode, number>,
  careerPoints: number,
): number {
  const affinity = CAREER_DOMAIN_AFFINITY[slug];
  let weight = 0;
  let sum = 0;
  for (const code of DOMAIN_ORDER) {
    const w = affinity[code] ?? 0;
    if (w <= 0) continue;
    sum += (domains[code] ?? 0) * w;
    weight += w;
  }
  const fromDomains = weight > 0 ? sum / weight : 0;
  return fromDomains + careerPoints * 1.5;
}

const REASON_TEMPLATES: Record<string, string> = {
  interests: 'Sizning qiziqishlaringiz',
  school_subjects: 'Maktab fanlaridagi tajribangiz',
  skills: 'Ko‘nikmalaringiz',
  work_style: 'Ish uslubingiz',
  goals: "Maqsadlaringiz",
  personality: 'Xarakter xususiyatlaringiz',
};

/**
 * Shkala yozmasi `nom → qiymat` ko'rinishida: butun satr katalog kaliti
 * bo'la olmaydi, shuning uchun nom qismi tarjima qilinadi.
 */
function translateLabel(label: string): string {
  const [name, value] = label.split(' → ');
  return value === undefined ? tr(label) : `${tr(name)} → ${value}`;
}

function buildReasons(
  slug: CareerSlug,
  ranked: { question: QuestionDef; contribution: number; labels: string[] }[],
): string[] {
  const name = CAREER_NAMES[slug];
  const reasons = ranked.slice(0, 3).map(entry => {
    const base = tr(REASON_TEMPLATES[entry.question.category] ?? entry.question.category);
    // Variant yozmalari kasb/savol katalogidan keladi — ular ham tarjima bo'ladi.
    const detail = entry.labels.slice(0, 2).map(translateLabel).join(' · ');
    return tr('{base} ({detail}) {name} yo‘nalishi bilan bevosita mos keladi.', { base, detail, name: tr(name) });
  });

  const topAffinity = DOMAIN_ORDER
    .filter(code => (CAREER_DOMAIN_AFFINITY[slug][code] ?? 0) >= 0.6)
    .map(code => RIASEC_DOMAINS[code].nameUz);
  if (topAffinity.length > 0) {
    reasons.push(
      tr('{name} asosan {domains} omillariga tayanadi (kasb katalogidagi profil).', {
        name: tr(name),
        domains: topAffinity.map(x => tr(x)).join(` ${tr('va')} `),
      }),
    );
  }
  return reasons;
}

/**
 * `questions` — joriy savollar banki (`testStore` uni bazadan oladi). Kiritilmasa
 * kod ichidagi statik bank ishlatiladi. Bankni almashtirish butun hisob
 * maxrajini ham almashtiradi, shuning uchun natija bilan bir xil bank saqlanadi.
 */
export function scoreAssessment(answers: AnswerMap, questions: QuestionDef[] = orderedQuestions()): ScoringResult {
  const domainRaw = emptyDomainRecord();
  const careerDirect = Object.fromEntries(CAREER_SLUGS.map(s => [s, 0])) as Record<CareerSlug, number>;
  const rangeMax = emptyDomainRecord();
  const rangeMin = emptyDomainRecord();
  /** Butun bank bo'yicha maksimal — qancha qismi o'lchanganligini bilish uchun. */
  const bankMax = emptyDomainRecord();
  const bankCareerMax = Object.fromEntries(CAREER_SLUGS.map(s => [s, 0])) as Record<CareerSlug, number>;
  const careerMax = Object.fromEntries(CAREER_SLUGS.map(s => [s, 0])) as Record<CareerSlug, number>;

  let answeredCount = 0;
  let requiredTotal = 0;
  let requiredAnswered = 0;

  /** Kasb => savol bo'yicha hissa, izohlar uchun saqlanadi. */
  const contributions: Record<CareerSlug, { question: QuestionDef; contribution: number; labels: string[] }[]> =
    Object.fromEntries(CAREER_SLUGS.map(s => [s, []])) as never;

  for (const question of questions) {
    if (question.isRequired) requiredTotal += 1;
    const range = measurableRange(question);
    for (const code of DOMAIN_ORDER) bankMax[code] += range.domainMax[code];
    for (const slug of CAREER_SLUGS) bankCareerMax[slug] += range.careerMax[slug];

    const answer = answers[question.code];
    const hasAnswer =
      answer !== undefined &&
      !(Array.isArray(answer) && answer.length === 0) &&
      !(typeof answer === 'number' && !Number.isFinite(answer));
    if (!hasAnswer) continue;
    if (question.isRequired) requiredAnswered += 1;
    answeredCount += 1;

    for (const code of DOMAIN_ORDER) {
      rangeMax[code] += range.domainMax[code];
      rangeMin[code] += range.domainMin[code];
    }
    for (const slug of CAREER_SLUGS) careerMax[slug] += range.careerMax[slug];

    const made = contributionOf(question, answer);
    if (!made) continue;
    for (const code of DOMAIN_ORDER) domainRaw[code] += made.domains[code];
    for (const slug of CAREER_SLUGS) careerDirect[slug] += made.careers[slug];

    for (const slug of CAREER_SLUGS) {
      const value = careerContribution(slug, made.domains, made.careers[slug]);
      if (value > 0) contributions[slug].push({ question, contribution: value, labels: made.labels });
    }
  }

  const domainScores = emptyDomainRecord();
  const lowConfidenceDomains: DomainCode[] = [];
  for (const code of DOMAIN_ORDER) {
    const span = rangeMax[code] - rangeMin[code];
    if (span <= 0 || bankMax[code] === 0) {
      lowConfidenceDomains.push(code);
      continue;
    }
    domainScores[code] = Math.round(clamp(((domainRaw[code] - rangeMin[code]) / span) * 100, 0, 100));
    if (rangeMax[code] / bankMax[code] < 0.5) lowConfidenceDomains.push(code);
  }

  const riasecCode = [...DOMAIN_ORDER]
    .sort((a, b) => domainScores[b] - domainScores[a] || DOMAIN_ORDER.indexOf(a) - DOMAIN_ORDER.indexOf(b))
    .slice(0, 3);
  const riasecLabel = `${riasecCode.join('')} — ${riasecCode.map(c => tr(RIASEC_DOMAINS[c].shortUz)).join(', ')}`;

  /** Bevosita kasb balli faqat shu kasbga og'irlik beruvchi savollarning
   *  yetarli qismi javoblangan bo'lsagina ishlatiladi. */
  const measurableCareers = new Set(
    CAREER_SLUGS.filter(slug =>
      careerMax[slug] > 0 && careerMax[slug] / Math.max(bankCareerMax[slug], 0.0001) >= 0.4,
    ),
  );
  const careers: ScoredCareer[] = CAREER_SLUGS.map(slug => {
    const affinity = affinityScoreFor(slug, domainScores);
    // Bevosita ball faqat uni o'lchay oladigan savollar javoblangan bo'lsa hisobga olinadi,
    // aks holda nolga bo'lish xato past natija beradi.
    const direct = measurableCareers.has(slug)
      ? clamp((careerDirect[slug] / careerMax[slug]) * 100, 0, 100)
      : null;
    const raw = direct === null ? affinity : affinity * (1 - DIRECT_WEIGHT) + direct * DIRECT_WEIGHT;

    const ranked = contributions[slug].sort((a, b) => b.contribution - a.contribution);
    return {
      slug,
      name: CAREER_NAMES[slug],
      score: Math.round(clamp(raw, 0, 99)),
      affinityScore: Math.round(affinity),
      directScore: direct === null ? null : Math.round(direct),
      reasons: buildReasons(slug, ranked),
      evidence: ranked.slice(0, 3).map(r => r.question.code),
    };
  }).sort((a, b) => b.score - a.score || a.slug.localeCompare(b.slug));

  const completeness = requiredTotal > 0 ? requiredAnswered / requiredTotal : 0;
  const notes: string[] = [];
  if (completeness < MIN_RELIABLE_RATIO) {
    notes.push(
      tr('Majburiy savollarning faqat {percent}% javoblangan — natijani taxminiy deb o‘qing.', {
        percent: Math.round(completeness * 100),
      }),
    );
  }
  if (lowConfidenceDomains.length > 0) {
    notes.push(
      tr('{domains} bo‘yicha yetarli dalil yo‘q.', {
        domains: lowConfidenceDomains.map(c => tr(RIASEC_DOMAINS[c].nameUz)).join(', '),
      }),
    );
  }
  const spread = careers.length ? careers[0].score - careers[careers.length - 1].score : 0;
  if (answeredCount > 0 && spread < 8) {
    notes.push(tr('Barcha kasblar mosligi deyarli teng — javoblar bir xil darajada tanlangan.'));
  }

  /** Omil yozmalari katalogdan — butun satr kalit bo'lmagani uchun qismlar tarjima qilinadi. */
  const strengths = riasecCode
    .filter(code => domainScores[code] >= 55)
    .map(code => `${tr(RIASEC_DOMAINS[code].nameUz)}: ${tr(RIASEC_DOMAINS[code].description)}`);
  const weakest = [...DOMAIN_ORDER]
    .sort((a, b) => domainScores[a] - domainScores[b])
    .slice(0, 2);
  const improvements = weakest.map(code =>
    tr('{name} omilini rivojlantiring — {keywords}.', {
      name: tr(RIASEC_DOMAINS[code].nameUz),
      keywords: RIASEC_DOMAINS[code].keywords.slice(0, 3).map(k => tr(k)).join(', '),
    }),
  );

  return {
    engineVersion: ENGINE_VERSION,
    domainScores,
    domainRaw,
    riasecCode,
    riasecLabel,
    careers,
    answeredCount,
    totalQuestions: questions.length,
    completeness,
    strengths,
    improvements,
    weakDomains: weakest,
    lowConfidenceDomains,
    notes,
  };
}

/** Natijani DBdagi assessment_results shakliga moslashtiradi. */
export function toResultPayload(result: ScoringResult) {
  const careerScores: Record<string, number> = {};
  for (const career of result.careers) careerScores[career.slug] = career.score;
  return {
    domain_scores: Object.fromEntries(
      DOMAIN_ORDER.map(code => [code, result.domainScores[code]]),
    ) as unknown as Record<string, number>,
    career_scores: careerScores,
    top_domains: result.riasecCode,
    top_careers: result.careers.slice(0, 5).map(c => c.slug),
    match_explanations: result.careers.slice(0, 5).map(c => ({
      slug: c.slug,
      name: c.name,
      score: c.score,
      affinity_score: c.affinityScore,
      direct_score: c.directScore,
      reasons: c.reasons,
      evidence: c.evidence,
    })),
    strengths: result.strengths,
    improvements: result.improvements,
    recommended_activities: result.careers.slice(0, 3).map(c => tr("{name} bo'yicha amaliy topshiriq bajarish", { name: tr(c.name) })),
    engine_version: result.engineVersion,
  };
}
