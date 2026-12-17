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

/** Javobning bir kasbga bo'lgan bevosita hissi (bankdagi haqiqiy og'irlik). */
export interface CareerEvidenceItem {
  /** Savol kodi (`assessment_questions.code`). */
  code: string;
  /** Tanlangan variant yozmasi yoki shkala javobi. */
  label: string;
  /** Savolning qaysi bo'limidan kelgani. */
  category: string;
  /** Bankdagi bevosita kasb og'irligi (musbat yoki manfiy). */
  weight: number;
}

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
  /** Bu kasbga bevosita hissa qo'shgan haqiqiy javoblar. */
  supporting: CareerEvidenceItem[];
  /** Bu kasbga zid bo'lgan javoblar (bankdagi manfiy og'irliklar). */
  against: CareerEvidenceItem[];
  /** Nega bu kasb mos kelmasligi mumkin — javobdan chiqarilgan ogohlantirishlar. */
  counterReasons: string[];
  /** Bu kasbga og'irlik beruvchi savollarning qancha qismi javoblangan (0..1). */
  coverage: number;
}

/** Yetakchi kasb bilan raqobatchi o'rtasidagi haqiqiy farq. */
export interface CareerContrast {
  slug: CareerSlug;
  name: string;
  /** Birinchi va ikkinchi natija o'rtasidagi ball farqi. */
  gap: number;
  /** Faqat yetakchini kuchaytirgan javoblar. */
  onlyForTop: string[];
  /** Faqat raqobatchini kuchaytirgan javoblar. */
  onlyForRival: string[];
}

export type ConfidenceLevel = 'yuqori' | "o'rtacha" | 'past';

export interface DecisionConfidence {
  level: ConfidenceLevel;
  /** 0..100 — javoblar hajmi, qamrov va natijalar orasidagi farqdan hisoblanadi. */
  score: number;
  /** Ishonchlilikni pasaytirgan (yoki oshirgan) aniq sabablar. */
  reasons: string[];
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
  /** Yetakchi natijaga qancha ishonish mumkinligi — hisoblangan, taxmin emas. */
  confidence: DecisionConfidence;
  /** Birinchi va ikkinchi kasb o'rtasidagi javoblarga asoslangan farq. */
  contrast: CareerContrast | null;
  notes: string[];
}

const DOMAIN_ORDER: DomainCode[] = ['R', 'I', 'A', 'S', 'E', 'C'];
const CAREER_SLUGS = Object.keys(CAREER_NAMES) as CareerSlug[];

/** Bevosita kasb ballarining salmagi; qolgan qismi RIASEC affinitetidan olinadi. */
const DIRECT_WEIGHT = 0.28;
/** Kasb bo'yicha dalilning qanchasi maydonda bo'lsa, bevosita ball shuncha
 *  ko'proq ishonadi: affinitet — 6 sondan iborat qo'pol signal, birodar
 *  kasblar (veterinar/agronoom) unda deyarli bir xil ko'rinadi. */
const DIRECT_EVIDENCE_GAIN = 0.32;
const DIRECT_WEIGHT_CAP = 0.6;
/** Kamida shuncha majburiy savol javoblanmasa — natija ishonchsiz deb belgilanadi. */
const MIN_RELIABLE_RATIO = 0.6;
/** Hech qachon "100% moslik" deb da'vo qilinmaydi — kataloq taxmin, kafolat emas. */
const CAREER_SCORE_CEILING = 99;
/** Yetakchi natiyani ishonchli deb bilish uchun raqobatchidan shuncha ball ortiqcha bo'lishi kerak. */
const CLEAR_MARGIN_POINTS = 12;
/** Shuncha balldan kam farq — tasodifiy natijalar bilan ham chiqadigan yaqin raqobat. */
const NEAR_TIE_POINTS = 5;
const NEAR_TIE_SCORE_CAP = 69;
/** Yetakchi kasb shuncha balldan past bo'lsa — javoblar biror kasbni tasdiqlamagan. */
const WEAK_LEAD_SCORE = 40;
const WEAK_SCORE_CAP = 59;
const VERY_WEAK_SCORE_CAP = 44;
/** Yetakchi shuncha balldan past bo'lsa raqobatchidan katta farq ham «yuqori
 *  ishonch» bermaydi: javoblar hech bir kasbni kuchli tasdiqlamaydi. */
const SOFT_LEAD_SCORE = 55;
/** Dalilsiz kasb (aloqali savol javoblanmagan) eng yaxshi o'lchangan kasbdan
 *  kamida shuncha ball past turadi — taxmin dalilni bosmasin. */
const UNMEASURED_CAP_POINTS = 3;
/** Yetakchi kasb butunlay taxminga asoslansa isonch shundan oshmaydi. */
const SPECULATIVE_CONFIDENCE_CAP = 54;

function directWeightOf(coverage: number): number {
  return Math.min(DIRECT_WEIGHT + DIRECT_EVIDENCE_GAIN * coverage, DIRECT_WEIGHT_CAP);
}

/** Yetakchi kasbning kuchi ishonch «yuqori» bo'lishi uchun kerakli minimumlar. */
function weakConfidenceCap(leadScore: number): number {
  if (leadScore < 30) return VERY_WEAK_SCORE_CAP;
  if (leadScore < WEAK_LEAD_SCORE) return WEAK_SCORE_CAP;
  if (leadScore < SOFT_LEAD_SCORE) return NEAR_TIE_SCORE_CAP;
  return 100;
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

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

interface ContributionItem {
  label: string;
  careers: Record<CareerSlug, number>;
  domains: Record<DomainCode, number>;
}

interface Contribution {
  domains: Record<DomainCode, number>;
  careers: Record<CareerSlug, number>;
  /** Har tanlangan variant (yoki shkala) bo'yicha alohida hissa. */
  items: ContributionItem[];
}

/** Javoblangan savoldan kelib chiqqan hissa. */
function contributionOf(question: QuestionDef, answer: AnswerValue): Contribution | null {
  const domains = emptyDomainRecord();
  const careers = Object.fromEntries(CAREER_SLUGS.map(s => [s, 0])) as Record<CareerSlug, number>;
  const items: ContributionItem[] = [];

  if (question.type === 'slider') {
    const value = typeof answer === 'number' ? answer : Number(answer);
    if (!Number.isFinite(value) || !question.scale) return null;
    const factor = sliderFactor(question.scale, value);
    const effect = question.scale.effect;
    const item: ContributionItem = {
      label: `${question.scale.minLabel} → ${value}`,
      careers: Object.fromEntries(CAREER_SLUGS.map(s => [s, 0])) as Record<CareerSlug, number>,
      domains: emptyDomainRecord(),
    };
    if (effect) {
      for (const code of DOMAIN_ORDER) {
        const add = (effect.domains?.[code] ?? 0) * factor;
        domains[code] += add;
        item.domains[code] = add;
      }
      for (const slug of CAREER_SLUGS) {
        const add = (effect.careers?.[slug] ?? 0) * factor;
        careers[slug] += add;
        item.careers[slug] = add;
      }
    }
    items.push(item);
    return { domains, careers, items };
  }

  const selected = Array.isArray(answer) ? answer : [String(answer)];
  const matched = question.options.filter(o => selected.includes(o.key));
  if (matched.length === 0) return null;

  for (const option of matched) {
    const item: ContributionItem = {
      label: option.label,
      careers: Object.fromEntries(CAREER_SLUGS.map(s => [s, option.careers?.[s] ?? 0])) as Record<
        CareerSlug,
        number
      >,
      domains: Object.fromEntries(
        DOMAIN_ORDER.map(c => [c, option.domains?.[c] ?? 0]),
      ) as Record<DomainCode, number>,
    };
    for (const code of DOMAIN_ORDER) domains[code] += item.domains[code];
    for (const slug of CAREER_SLUGS) careers[slug] += item.careers[slug];
    items.push(item);
  }
  return { domains, careers, items };
}

/** Kasb vektori bilan profil shakli umuman mos kelmasa — shu neytral ball. */
const NEUTRAL_AFFINITY = 50;
/** Omillar bo'yicha o'rtacha og'ish shu ballga yetganda yaqinlik to'liq qo'llaniladi. */
const DISPERSION_FULL_POINTS = 12;

/**
 * Holland yaqinligi (congruence): kasbning RIASEC vektori bilan o'quvchi
 * profilining **shakli** solishtiriladi (Pearson r), qiymatlar o'rtachasi emas.
 *
 * Avingi formula og'irlikka ko'ra o'rtalgan `Σ(score·w)/Σw` edi: tekis
 * profil (barcha omil 30-45 atrofida) hamma kasbga bir xil 34-41 ball berardi
 * — «nega moslik juda kam» degan shikoyatning ildizi shu, javoblar emas.
 * Endi 50 = «bu kasbga ishora yo'q», profil keskinlashsa farq ochiladi.
 *
 * Og'ish kichik bo'lganda r shovqinli — u `DISPERSION_FULL_POINTS`ga nisbatan
 * 50 ga tortiladi, shuning uchun tekis javoblar sun'iy yuqori ball olmaydi.
 */
function affinityScoreFor(slug: CareerSlug, domainScores: Record<DomainCode, number>): number {
  const affinity = CAREER_DOMAIN_AFFINITY[slug];
  const xs = DOMAIN_ORDER.map(code => domainScores[code] ?? 0);
  const ys = DOMAIN_ORDER.map(code => affinity[code] ?? 0);
  const mx = xs.reduce((a, b) => a + b, 0) / xs.length;
  const my = ys.reduce((a, b) => a + b, 0) / ys.length;
  let num = 0;
  let varX = 0;
  let varY = 0;
  for (let i = 0; i < xs.length; i++) {
    const dx = xs[i] - mx;
    const dy = ys[i] - my;
    num += dx * dy;
    varX += dx * dx;
    varY += dy * dy;
  }
  if (varX <= 0 || varY <= 0) return NEUTRAL_AFFINITY;
  const correlation = num / Math.sqrt(varX * varY);
  const dispersion = Math.sqrt(varX / xs.length);
  const shrink = Math.min(1, dispersion / DISPERSION_FULL_POINTS);
  return clamp(((correlation * shrink + 1) / 2) * 100, 0, 100);
}

/** Bir javobning kasbga bo'lgan bevosita + affinitet hisasi (izoh saralash uchun). */
function optionImpact(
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

/** Kasb profili uchun muhim, lekin foydalanuvchida past bo'lgan omillar. */
function weakAffinityDomains(
  slug: CareerSlug,
  domainScores: Record<DomainCode, number>,
): { code: DomainCode; score: number }[] {
  return DOMAIN_ORDER
    .filter(code => (CAREER_DOMAIN_AFFINITY[slug][code] ?? 0) >= 0.6)
    .map(code => ({ code, score: domainScores[code] }))
    .filter(entry => entry.score < 45)
    .sort((a, b) => a.score - b.score);
}

/** Kasb profiliga nisbatan bitta javobning yozmasi (izoh/qarshi izoh uchun). */
interface EvidenceEntry {
  question: QuestionDef;
  label: string;
  /** Bankdagi bevosita kasb og'irligi (musbat — kuchaytiradi, manfiy — zid). */
  direct: number;
  /** Bevosita og'irlik + omil yaqinligi aralashmasi (saralash uchun). */
  impact: number;
}

function evidenceItemOf(e: EvidenceEntry): CareerEvidenceItem {
  return {
    code: e.question.code,
    label: e.label,
    category: e.question.category,
    weight: round1(e.direct),
  };
}

/** Kasbning haqiqiy javoblaridan yig'ilgan musbat dalil og'irligi. */
function evidenceWeight(career: ScoredCareer): number {
  return career.supporting.reduce((sum, item) => sum + item.weight, 0);
}

/** Moslik tartibi: ball, keyin haqiqiy dalil hajmi, affinitet va qamrov.
 *  Alphabetlik nom — oxirgi chora, u gacha bir xil balli kasblarni ajratadigan
 *  hech qanday o'lchov qolmasligi kerak. */
function byCareerFit(a: ScoredCareer, b: ScoredCareer): number {
  return (
    b.score - a.score ||
    evidenceWeight(b) - evidenceWeight(a) ||
    b.affinityScore - a.affinityScore ||
    b.coverage - a.coverage ||
    a.slug.localeCompare(b.slug)
  );
}

/** Bir xil savol bir necha marta tanlanishi mumkin — kodlar takrorlanmasin. */
function uniqueCodes(entries: EvidenceEntry[], limit: number): string[] {
  const out: string[] = [];
  for (const entry of entries) {
    if (out.includes(entry.question.code)) continue;
    out.push(entry.question.code);
    if (out.length >= limit) break;
  }
  return out;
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

function evidenceText(entry: EvidenceEntry, careerName: string): string {
  const base = tr(REASON_TEMPLATES[entry.question.category] ?? entry.question.category);
  const detail = translateLabel(entry.label);
  return tr('{base} — «{detail}» javobingiz {name} yo‘nalishini bevosita kuchaytiradi (+{points} ball).', {
    base,
    detail,
    name: tr(careerName),
    points: round1(entry.direct),
  });
}

/**
 * Izohlar faqat shu kasbga bankda haqiqiy musbat og'irlik bergan javoblardan
 * quriladi. Ilgari affinitetga ko'ra tanlangan javoblar ham "bevosita mos"
 * deb yozilardi — masalan fizika javobi tibbiyot izohiga kirib ketardi.
 */
function buildReasons(slug: CareerSlug, entries: EvidenceEntry[]): string[] {
  const name = CAREER_NAMES[slug];
  const seen = new Set<string>();
  const reasons: string[] = [];
  for (const entry of entries) {
    // Bir xil yozmali variantlar (masalan ikki savolda "Biologiya") takrorlanmasin.
    const fingerprint = `${entry.question.code}|${entry.label}`;
    if (seen.has(fingerprint)) continue;
    seen.add(fingerprint);
    reasons.push(evidenceText(entry, name));
    if (reasons.length >= 3) break;
  }

  const topAffinity = DOMAIN_ORDER
    .filter(code => (CAREER_DOMAIN_AFFINITY[slug][code] ?? 0) >= 0.6)
    .map(code => RIASEC_DOMAINS[code].nameUz);
  if (topAffinity.length > 0) {
    reasons.push(
      tr('{name} kasb profili {domains} omillariga tayanadi (kasb katalogidagi profil).', {
        name: tr(name),
        domains: topAffinity.map(x => tr(x)).join(` ${tr('va')} `),
      }),
    );
  }
  if (reasons.length === 1) {
    reasons.unshift(
      tr('{name} yo‘nalishi uchun javoblaringizda bevosita dalil topilmadi — natija faqat umumiy profilingizga asoslangan.', {
        name: tr(name),
      }),
    );
  }
  return reasons;
}

/** Bu kasbga zid bo'lgan javoblar va profil bo'shliqlari. */
function buildCounterReasons(
  slug: CareerSlug,
  against: EvidenceEntry[],
  domainScores: Record<DomainCode, number>,
): string[] {
  const name = CAREER_NAMES[slug];
  const out: string[] = [];
  const seen = new Set<string>();
  for (const entry of against) {
    const fingerprint = `${entry.question.code}|${entry.label}`;
    if (seen.has(fingerprint)) continue;
    seen.add(fingerprint);
    out.push(
      tr('{base}: «{detail}» javobingiz {name} yo‘nalishiga zid ({points} ball).', {
        base: tr(REASON_TEMPLATES[entry.question.category] ?? entry.question.category),
        detail: translateLabel(entry.label),
        name: tr(name),
        points: round1(entry.direct),
      }),
    );
    if (out.length >= 2) break;
  }
  const weak = weakAffinityDomains(slug, domainScores).slice(0, 2);
  for (const entry of weak) {
    out.push(
      tr('{name} uchun muhim boʻlgan {domain} omili sizda {percent}% — bu yoʻnalishda qoʻshimcha kuch talab qilinadi.', {
        name: tr(name),
        domain: tr(RIASEC_DOMAINS[entry.code].nameUz),
        percent: entry.score,
      }),
    );
  }
  return out;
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

  /** Kasb => har bir tanlangan javobning hissi — izohlar shundan quriladi. */
  const entries = Object.fromEntries(CAREER_SLUGS.map(s => [s, [] as EvidenceEntry[]])) as Record<
    CareerSlug,
    EvidenceEntry[]
  >;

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
      for (const item of made.items) {
        const direct = item.careers[slug] ?? 0;
        const impact = optionImpact(slug, item.domains, direct);
        if (direct === 0 && impact <= 0) continue;
        entries[slug].push({ question, label: item.label, direct, impact });
      }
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
    /** Javob bo'lmasa «50% ehtimal» deb yozmaymiz — signal umuman yo'q. */
    const affinity = answeredCount === 0 ? 0 : affinityScoreFor(slug, domainScores);
    // Bevosita ball faqat uni o'lchay oladigan savollar javoblangan bo'lsa hisobga olinadi,
    // aks holda nolga bo'lish xato past natija beradi.
    const direct = measurableCareers.has(slug)
      ? clamp((careerDirect[slug] / careerMax[slug]) * 100, 0, 100)
      : null;
    const coverage =
      bankCareerMax[slug] > 0 ? clamp(careerMax[slug] / bankCareerMax[slug], 0, 1) : 0;
    const directWeight = directWeightOf(coverage);
    const raw =
      direct === null
        ? affinity
        : affinity * (1 - directWeight) + direct * directWeight;

    const all = entries[slug];
    const support = all
      .filter(e => e.direct > 0)
      .sort((a, b) => b.direct - a.direct || b.impact - a.impact || a.question.code.localeCompare(b.question.code));
    const conflict = all
      .filter(e => e.direct < 0)
      .sort((a, b) => a.direct - b.direct || b.impact - a.impact);
    /** Bevosita dalil bo'lmagan kasblar uchun omil yaqinligi bo'yicha ketma-ketlik. */
    const affinityRanked = all
      .filter(e => e.direct === 0 && e.impact > 0)
      .sort((a, b) => b.impact - a.impact || a.question.code.localeCompare(b.question.code));
    const evidencePool = support.length > 0 ? support : affinityRanked;

    return {
      slug,
      name: CAREER_NAMES[slug],
      score: Math.round(clamp(raw, 0, CAREER_SCORE_CEILING)),
      affinityScore: Math.round(affinity),
      directScore: direct === null ? null : Math.round(direct),
      reasons: buildReasons(slug, support),
      evidence: uniqueCodes(evidencePool, 3),
      supporting: support.slice(0, 6).map(evidenceItemOf),
      against: conflict.slice(0, 4).map(evidenceItemOf),
      counterReasons: buildCounterReasons(slug, conflict, domainScores),
      coverage: Math.round(coverage * 100) / 100,
    };
  }).sort(byCareerFit);

  /** Umumiy profilinga yaqin bo'lsa-yu alohida savoli javoblanmagan kasblar
   *  kuchli dalil bilan topilgan kasbdan yuqoriga chiqmasligi kerak: aks holda
   *  «o'lchangan» natija «taxmin qilingan» natija bilan bosiladi. */
  const bestMeasured = Math.max(
    0,
    ...careers.filter(c => c.directScore !== null && c.score >= WEAK_LEAD_SCORE).map(c => c.score),
  );
  if (bestMeasured > 0) {
    let capped = false;
    for (const career of careers) {
      if (career.directScore === null && career.score > bestMeasured - UNMEASURED_CAP_POINTS) {
        career.score = Math.max(0, bestMeasured - UNMEASURED_CAP_POINTS);
        capped = true;
      }
    }
    /** Ball kesilgach tartib eskiradi — qaytadan saralanadi. */
    if (capped) careers.sort(byCareerFit);
  }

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

  /** Ishonchlilik — taxmin emas: qamrov, javoblar hajmi va natijalar farqidan chiqadi. */
  const top = careers[0];
  const rival = careers[1];
  const margin = top ? top.score - (rival?.score ?? 0) : 0;
  const confidenceReasons: string[] = [];
  if (completeness >= 1) {
    confidenceReasons.push(tr('Barcha majburiy savollar javoblangan.'));
  } else {
    confidenceReasons.push(
      tr('Majburiy savollarning {percent}% i javoblangan — natija to‘liq emas.', {
        percent: Math.round(completeness * 100),
      }),
    );
  }
  if (top) {
    confidenceReasons.push(
      top.coverage === 0
        ? tr('{name} bo‘yicha sizga alohida savol berilmagan — natija faqat umumiy profilingizdan hisoblandi.', {
            name: tr(top.name),
          })
        : top.coverage >= 0.6
          ? tr('{name} bo‘yicha savollarning {percent}% qismi javoblangan.', {
              name: tr(top.name),
              percent: Math.round(top.coverage * 100),
            })
          : tr('{name} bo‘yicha savollarning faqat {percent}% i javoblangan — bu yo‘nalish yetarli o‘lchanmagan.', {
              name: tr(top.name),
              percent: Math.round(top.coverage * 100),
            }),
    );
    confidenceReasons.push(
      margin >= NEAR_TIE_POINTS
        ? tr('Yetakchi natija raqobatchidan {gap} ball oldinda.', { gap: margin })
        : tr(
            'Birinchi ({top}) va ikkinchi ({second}) yo‘nalish orasidagi farq {gap} ball — ularni birga ko‘rib chiqish to‘g‘ri.',
            { top: tr(top.name), second: tr(rival?.name ?? ''), gap: margin },
          ),
    );
    if (top.score < SOFT_LEAD_SCORE) {
      confidenceReasons.push(
        tr('Yetakchi yo‘nalishning o‘zi {percent}% — javoblaringiz hech bir kasbni kuchli tasdiqlamaydi.', {
          percent: top.score,
        }),
      );
    }
  }
  if (lowConfidenceDomains.length > 0) {
    confidenceReasons.push(
      tr('{domains} omillari bo‘yicha dalil kam.', {
        domains: lowConfidenceDomains.map(c => tr(RIASEC_DOMAINS[c].nameUz)).join(', '),
      }),
    );
  }
  const rawConfidence = Math.round(
    clamp(
      completeness * 35 +
        (top?.coverage ?? 0) * 20 +
        clamp(margin / CLEAR_MARGIN_POINTS, 0, 1) * 25 +
        clamp((top?.score ?? 0) / 60, 0, 1) * 20,
      0,
      100,
    ),
  );
  /** Farq shovqindan kattaroq bo'lmasa — "yuqori ishonch" bo'la olmaydi. */
  const nearTie = margin < NEAR_TIE_POINTS;
  /** Yetakchi kasbda umuman bevosita dalil yo'q — bu taxmin, tasdiq emas. */
  const speculative = Boolean(top && top.directScore === null);
  if (speculative && top) {
    confidenceReasons.push(
      tr('{name} bo‘yicha savollaringiz javoblanmagan — bu umumiy profilingizdan chiqqan taxmin.', {
        name: tr(top.name),
      }),
    );
  }
  /** Hech bir kasb kuchli tasdiqlanmagan bo'lsa — to'liq javob ham ishonch qo'shmaydi. */
  const leadScore = top?.score ?? 0;
  const weakCap = weakConfidenceCap(leadScore);
  const confidenceScore = Math.min(
    rawConfidence,
    nearTie ? NEAR_TIE_SCORE_CAP : 100,
    weakCap,
    speculative ? SPECULATIVE_CONFIDENCE_CAP : 100,
  );
  const confidence: DecisionConfidence = {
    level: confidenceScore >= 70 ? 'yuqori' : confidenceScore >= 45 ? "o'rtacha" : 'past',
    score: confidenceScore,
    reasons: confidenceReasons,
  };

  /** Birinchi va ikkinchi natijani farqlovchi haqiqiy javoblar. */
  let contrast: CareerContrast | null = null;
  if (top && rival) {
    const topCodes = new Set(top.supporting.map(i => i.code));
    const rivalCodes = new Set(rival.supporting.map(i => i.code));
    /** Javob matni yolg'iz «Ha» bo'lib qolmasligi uchun savol bilan birga beriladi. */
    const textOf = new Map(questions.map(q => [q.code, q.text]));
    const line = (item: { code: string; label: string }) =>
      `${textOf.get(item.code) ?? item.code} → ${translateLabel(item.label)}`;
    contrast = {
      slug: rival.slug,
      name: rival.name,
      gap: top.score - rival.score,
      onlyForTop: top.supporting.filter(i => !rivalCodes.has(i.code)).slice(0, 3).map(line),
      onlyForRival: rival.supporting.filter(i => !topCodes.has(i.code)).slice(0, 3).map(line),
    };
  }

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
    confidence,
    contrast,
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
    // 12 ta — natijani qayta ochganda ro'yxat yangi topshirilgan kabi ko'rinishi uchun.
    match_explanations: result.careers.slice(0, 12).map(c => ({
      slug: c.slug,
      name: c.name,
      score: c.score,
      affinity_score: c.affinityScore,
      direct_score: c.directScore,
      reasons: c.reasons,
      evidence: c.evidence,
      supporting: c.supporting,
      against: c.against,
      counter_reasons: c.counterReasons,
      coverage: c.coverage,
    })),
    decision_confidence: {
      level: result.confidence.level,
      score: result.confidence.score,
      reasons: result.confidence.reasons,
      notes: result.notes,
    },
    career_contrast: result.contrast
      ? {
          slug: result.contrast.slug,
          name: result.contrast.name,
          gap: result.contrast.gap,
          only_for_top: result.contrast.onlyForTop,
          only_for_rival: result.contrast.onlyForRival,
        }
      : null,
    answered_count: result.answeredCount,
    total_questions: result.totalQuestions,
    completeness: Math.round(result.completeness * 100) / 100,
    strengths: result.strengths,
    improvements: result.improvements,
    recommended_activities: result.careers.slice(0, 3).map(c => tr("{name} bo'yicha amaliy topshiriq bajarish", { name: tr(c.name) })),
    engine_version: result.engineVersion,
  };
}
