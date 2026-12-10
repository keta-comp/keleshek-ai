/**
 * Yo'l xaritasi dvigateli.
 *
 * Reja test natijasi (ScoringResult) va tanlangan kasb kartasidagi haqiqiy
 * maydonlardan quriladi: bosqichlar `career.roadmap`, fanlar `career.subjects`,
 * OTMlar `career.universities`, zaif omillar `scoring.improvements`. Sanalar
 * bugundan boshlab ketma-ket taqsimlanadi — o'tmishda «bajarilgan» deb soxta
 * holat yozilmaydi, muddatlar reja ekanligi matnda ochiq aytiladi.
 */
import { tr } from '../i18n';
import { RIASEC_DOMAINS } from '../data/assessmentBank';
import type { DomainCode } from '../data/assessmentBank';
import type { Career } from '../types';
import type { ScoringResult } from './assessmentScoring';

export type PlanTaskType = 'general' | 'course' | 'exam' | 'university' | 'skill' | 'project';

export interface PlanTask {
  title: string;
  description: string | null;
  task_type: PlanTaskType;
  /** Reja boshlanishidan necha kundan keyin — hisoblangan sana uchun. */
  dueInDays: number | null;
  order_index: number;
}

export interface PlanStage {
  title: string;
  description: string;
  /** ISO 8601 oraliq (`2026-12-10/2027-01-10`) — tilga bog'liq emas. */
  timeframe: string;
  order_index: number;
  tasks: PlanTask[];
}

export interface RoadmapPlan {
  title: string;
  goalCareer: string;
  goalCareerSlug: string;
  summary: string;
  stages: PlanStage[];
  startsOn: string;
  targetDate: string;
}

interface DraftTask extends Omit<PlanTask, 'order_index' | 'dueInDays'> {
  /** 0 — bosqich oynasiga teng bo'linadi; katta qiymat — bosqich boshidan offset (kun). */
  dueInDays: number;
}
interface DraftStage {
  title: string;
  description: string;
  weight: number;
  tasks: DraftTask[];
}

function addDays(base: Date, days: number): Date {
  const d = new Date(base.getTime());
  d.setDate(d.getDate() + days);
  return d;
}

function isoDate(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/**
 * ISO sanaga kun qo'shadi. `toISOString()` ishlatilmaydi: u UTC'ga
 * o'girganda mahalliy yarim tun oldingi kunga siljiydi (+05:00 da bir kun).
 */
export function addIsoDays(iso: string, days: number): string {
  const base = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(base.getTime())) return iso;
  return isoDate(addDays(base, days));
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** 9-sinf 24 oygacha, 10-sinf 20 oy, 11-sinf imtihon mavsumigacha (~7 oy). */
function horizonDays(grade: number | null | undefined): number {
  if (grade == null) return 540;
  if (grade >= 11) return 210;
  if (grade === 10) return 600;
  return 720;
}

function importanceRank(value: string): number {
  if (value === 'asosiy') return 0;
  if (value === 'yuqori') return 1;
  if (value === "o'rta") return 2;
  return 3;
}

/** Kasb kartasidagi fan ro'yxatidan eng muhimlarini tanlaydi. */
function keySubjects(career: Career, limit = 3) {
  return [...career.subjects]
    .sort((a, b) => importanceRank(a.importance) - importanceRank(b.importance))
    .slice(0, limit);
}

export function buildRoadmapPlan(input: {
  career: Career;
  scoring: ScoringResult;
  grade?: number | null;
  startsOn?: Date;
}): RoadmapPlan {
  const { career, scoring } = input;
  const start = input.startsOn ?? new Date();
  const total = horizonDays(input.grade);
  const match = scoring.careers.find(c => c.slug === career.slug);
  const matchScore = match?.score ?? career.matchScore ?? 0;

  const subjects = keySubjects(career);
  // Yangi natijalarda omil kodlari saqlanadi; eski yozuvlarda faqat kanonik
  // o'zbekcha tavsiya matni bor — o'sha matndan qayta tiklanadi.
  const weak: { name: string; keywords: string[] }[] = scoring.weakDomains.length
    ? scoring.weakDomains.map(code => {
        const d = RIASEC_DOMAINS[code];
        return { name: d?.nameUz ?? code, keywords: d?.keywords.slice(0, 3) ?? [] };
      })
    : scoring.improvements.slice(0, 2).map(text => {
        const [head, tail] = text.split(' — ');
        return {
          name: head.replace(' omilini rivojlantiring', '').trim(),
          keywords: tail ? tail.replace(/\.$/, '').split(', ') : [],
        };
      });
  const steps = career.roadmap.slice(0, 3);
  const unis = career.universities.slice(0, 3);

  const drafts: DraftStage[] = [
    {
      title: tr('Tanlovni tasdiqlash'),
      weight: 1,
      description: tr(
        "{career} yo'nalishi test natijangizda {score}% moslik ko'rsatdi ({riasec}). Tanlovni faktlar bilan mustahkamlaymiz.",
        {
          career: tr(career.title),
          score: matchScore,
          // Bazadagi nomlar interfeys tili bilan chiqishi kerak.
          riasec: scoring.riasecCode.map(c => tr(RIASEC_DOMAINS[c as DomainCode]?.nameUz ?? c)).join(', '),
        },
      ),
      tasks: [
        {
          title: tr("{career} kasb kartasini to'liq o'qib chiqish", { career: tr(career.title) }),
          description: tr(career.description),
          task_type: 'general',
          dueInDays: 14,
        },
        {
          title: tr('AI mentor bilan 1 marta suhbat'),
          description: tr("Savol uchun: «{career} bo'lish uchun maktabda qaysi fanlarni kuchaytiray?»", { career: tr(career.title) }),
          task_type: 'general',
          dueInDays: 21,
        },
        {
          title: tr("Natijalar sahifasini yuklab olib oilaga ko'rsatish"),
          description: tr("Test xulosasidagi izohlarni birga o'qib, tanlovni tasdiqlang."),
          task_type: 'general',
          dueInDays: 30,
        },
      ],
    },
    {
      title: tr('Asosiy fanlarni mustahkamlash'),
      weight: 3,
      description: subjects.length
        ? tr('Kasb bazasidagi talab qilingan fanlar: {subjects}.', { subjects: subjects.map(s => tr(s.name)).join(', ') })
        : tr("Bu kasb uchun fan ro'yxati bazada yo'q — o'qituvchingiz bilan birga aniqlang."),
      tasks: [
        ...subjects.map(s => ({
          title: tr("{subject} bo'yicha rejalik o'zlashtirish", { subject: tr(s.name) }),
          description: tr(
            "Kasb kartasidagi ahamiyati: {importance}. Haftada belgilangan soatni belgilang.",
            { importance: tr(s.importance) },
          ),
          task_type: 'skill' as PlanTaskType,
          dueInDays: 0,
        })),
        ...weak.map(w => ({
          title: tr('{domain} omilini mustahkamlash', { domain: tr(w.name) }),
          description: w.keywords.length
            ? tr('Dvigatel bu omilni eng past ball bilan baholadi: {tail}.', {
                tail: w.keywords.map(k => tr(k)).join(', '),
              })
            : tr('Dvigatel bu omilni eng past ball bilan baholadi.'),
          task_type: 'general' as PlanTaskType,
          dueInDays: 0,
        })),
      ],
    },
  ];

  steps.forEach((step, i) => {
    drafts.push({
      title: tr(step.title),
      weight: 1.5,
      description: step.description
        ? `${tr(step.description)} ${tr('Bazadagi muddat: {duration}.', { duration: tr(step.duration) })}`
        : tr('Kasb bazasidagi {step}-bosqich muddati: {duration}.', { step: i + 1, duration: tr(step.duration) }),
      tasks: [
        {
          title: tr("{step}: resurs va rejalarni yig'ish", { step: tr(step.title) }),
          description: tr('Bazadagi muddat "{duration}" — bu taxmin, rasmiy sana emas.', { duration: tr(step.duration) }),
          task_type: 'general',
          dueInDays: 0,
        },
        {
          title: tr('{step}: natijani isbotlash', { step: tr(step.title) }),
          description: tr("Sertifikat, loyiha havolasi, baho yoki tajriba yozuvi qo'shing."),
          task_type: 'project',
          dueInDays: 0,
        },
      ],
    });
  });

  drafts.push({
    title: tr("O'qishga hujjat topshirish"),
    weight: 1.5,
    description: unis.length
      ? tr(
          "Kasb bazasida bog'langan OTMlar: {unis}. Kirish shartlarini rasmiy manbadan tekshiring.",
          { unis: unis.map(u => tr(u)).join(', ') },
        )
      : tr("Bu kasb uchun OTM ro'yxati bazada yo'q — rasmiy ariza tizimidan tekshirilgan ro'yxat kiriting."),
    tasks: [
      ...(unis[0]
        ? [{
            title: tr('{uni} dasturlari va grantlarini tekshirish', { uni: tr(unis[0]) }),
            description: tr("Portal ma'lumotlari hali tasdiqlanmagan — universitet sayti bilan solishtiring."),
            task_type: 'university' as PlanTaskType,
            dueInDays: 0,
          }]
        : []),
      {
        title: tr("Hujjat to'plamini tayyorlash"),
        description: tr("Attestat, identifikatsiya hujjati, tibbiy ma'lumot, ariza formasi."),
        task_type: 'general',
        dueInDays: 0,
      },
      {
        title: tr("Kirish imtihoniga ro'yxatdan o'tish"),
        description: tr("Imtihon sanasi va joyi DTM rasmiy e'loni bo'yicha aniqlanadi."),
        task_type: 'exam',
        dueInDays: 0,
      },
    ],
  });

  // Bosqichlarni ketma-ket, bir-biri bilan to'qnashmaydigan oynalarga bo'lamiz.
  const weightSum = drafts.reduce((s, d) => s + d.weight, 0);
  const stages: PlanStage[] = [];
  let cursor = 0;

  drafts.forEach((draft, idx) => {
    const span = Math.max(21, Math.round((total * draft.weight) / weightSum));
    const from = cursor;
    const to = cursor + span;
    cursor = to;

    const tasks: PlanTask[] = draft.tasks.map((t, i) => ({
      title: t.title,
      description: t.description,
      task_type: t.task_type,
      dueInDays: t.dueInDays > 0 ? Math.min(from + t.dueInDays, to) : Math.round(from + (span * (i + 1)) / (draft.tasks.length + 1)),
      order_index: i,
    }));

    stages.push({
      order_index: idx,
      title: draft.title,
      description: draft.description,
      timeframe: `${isoDate(addDays(start, from))}/${isoDate(addDays(start, to))}`,
      tasks,
    });
  });

  return {
    title: tr('{career} — shaxsiy yo\'l xaritasi', { career: tr(career.title) }),
    goalCareer: career.title,
    goalCareerSlug: career.slug,
    stages,
    summary:
      tr('Test natijasi ({code}, {answered} ta savolga javob) asosidagi reja.', {
        code: scoring.riasecCode.join('–'),
        answered: scoring.answeredCount,
      }) +
      ' ' +
      tr('{stages} bosqich, {tasks} vazifa. Sanalar taxminiy rejadir.', {
        stages: stages.length,
        tasks: stages.reduce((n, s) => n + s.tasks.length, 0),
      }),
    startsOn: isoDate(start),
    targetDate: isoDate(addDays(start, clamp(cursor, 1, total * 2))),
  };
}
