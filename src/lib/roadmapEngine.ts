/**
 * Yo'l xaritasi dvigateli.
 *
 * Reja test natijasi (ScoringResult) va tanlangan kasb kartasidagi haqiqiy
 * maydonlardan quriladi: bosqichlar `career.roadmap`, fanlar `career.subjects`,
 * OTMlar `career.universities`, zaif omillar `scoring.improvements`. Bosqich
 * oynalari bugundan boshlab ketma-ket taqsimlanadi, vazifalar esa o'quvchining
 * o'qish kunlariga (studySchedule) bo'yicha joylashtiriladi — o'tmishda
 * «bajarilgan» deb soxta holat yozilmaydi, muddatlar reja ekanligi matnda ochiq
 * aytiladi. Bosqich vazifalari ham karta matniga bog'lanadi: fan yoki ko'nikma
 * nomi o'sha bosqichda tilga olinmagan bo'lsa, unga bog'lanmaydi.
 */
import { tr } from '../i18n';
import { RIASEC_DOMAINS } from '../data/assessmentBank';
import type { DomainCode } from '../data/assessmentBank';
import type { Career } from '../types';
import type { ScoringResult } from './assessmentScoring';
import {
  distributeTasks,
  levelLabel,
  maxTasksPerDay,
  nextStudyDay,
  prevStudyDay,
  resolveSchedule,
  studyWeekdays,
  weekdayOf,
  type StudySchedule,
} from './studySchedule';

export type PlanTaskType = 'general' | 'course' | 'exam' | 'university' | 'skill' | 'project';

export interface PlanTask {
  title: string;
  description: string | null;
  task_type: PlanTaskType;
  /** Reja boshlanishidan necha kundan keyin — hisoblangan sana uchun. */
  dueInDays: number | null;
  /** Bajarishga ajratilgan daqiqa — kunlik budjetdan hisoblangan. */
  minutes: number;
  /** Reja boshidan hafta raqami (1 dan) — haftalik ko'rinish shundan quriladi. */
  week: number | null;
  order_index: number;
  /**
   * Fan nomi (kasb kartasidagi haqiqiy yozuv) — faqat generator uchun:
   * material havolasi shu fan bo'yicha topiladigan haqiqiy kursdan qo'yiladi.
   */
  subject?: string | null;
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
  /** Reja qurilgan jadval — DB'ga ham yoziladi, til almashganda qayta hisoblash uchun. */
  schedule: StudySchedule;
}

interface DraftTask extends Omit<PlanTask, 'order_index' | 'dueInDays' | 'minutes' | 'week'> {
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

/**
 * Vazifani istalgan kunidan kechikmagan birinchi bo'sh o'qish kuniga qo'yadi.
 * Kunlik sig'im (vazifa soni va daqiqa budjeti) bosilsa keyingi o'qish kuniga
 * o'tadi — «bugun 5 ta vazifa» holati reja tuzilishidayoq yuzaga kelmasin.
 * Oynada joy qolmasa oxirgi o'qish kunida qoladi: muddat bosqichidan chiqmaydi.
 */
function fitStudyDay(opts: {
  perDay: Map<number, { n: number; m: number }>;
  desired: number;
  earliest: number;
  latest: number;
  weekdays: number[];
  anchorWeekday: number;
  minutes: number;
  dailyMinutes: number;
}): number {
  const { perDay, weekdays, anchorWeekday, minutes, dailyMinutes } = opts;
  const cap = maxTasksPerDay(dailyMinutes, minutes);
  const budget = Math.max(15, dailyMinutes, minutes);
  const fits = (day: number) => {
    const slot = perDay.get(day);
    return !slot || (slot.n < cap && slot.m + minutes <= budget);
  };
  /** Istalgan kun o'yndan chiqsa — oyna ichidagi so'nggi o'qish kuniga qisqaradi. */
  let day = Math.min(nextStudyDay(Math.min(Math.max(opts.desired, opts.earliest), opts.latest), weekdays, anchorWeekday), opts.latest);
  for (let guard = 0; guard < 14 && !fits(day); guard += 1) {
    const next = nextStudyDay(day + 1, weekdays, anchorWeekday);
    if (next > opts.latest) break;
    day = next;
  }
  if (fits(day)) return day;
  /* O'yin oxirida joy qolmasa vazifa keyingi bosqichga o'tkazilmaydi
     (bosqich tartumi buziladi) — shu o'yinning bo'sh kuniga qaytadi. */
  let back = prevStudyDay(day, weekdays, anchorWeekday);
  for (let guard = 0; guard < 14; guard += 1) {
    if (back <= opts.earliest || fits(back)) break;
    back = prevStudyDay(back - 1, weekdays, anchorWeekday);
  }
  return back >= opts.earliest && fits(back) ? back : day;
}

/** 9-sinf 24 oygacha, 10-sinf 20 oy, 11-sinf imtihon mavsumigacha (~7 oy). */
function horizonDays(grade: number | null | undefined): number {
  if (grade == null) return 540;
  if (grade >= 11) return 210;
  if (grade === 10) return 600;
  return 720;
}

/**
 * Reja ufqi. O'quvchi muddat tanlasa — shu (eng aniq ma'lumot), bo'lmasa
 * sinfga qarab taxmin. `targetDate` sana ko'rinishida berilsa, shu sanagacha
 * bo'lgan haqiqiy kun soni olinadi.
 */
export function planHorizon(schedule: StudySchedule, grade: number | null | undefined, startIso: string): number {
  const base = horizonDays(grade);
  if (schedule.targetDate) {
    const target = Date.parse(`${schedule.targetDate}T00:00:00Z`);
    const from = Date.parse(`${startIso}T00:00:00Z`);
    if (Number.isNaN(target) || Number.isNaN(from)) return schedule.horizonDays ?? base;
    return clamp(Math.round((target - from) / 86_400_000), 21, 1460);
  }
  return schedule.horizonDays ?? base;
}

/**
 * Bosqich matnida kasb kartasidagi nomzodni izlash uchun bir xil ko'rinish:
 * kichik harf, aptrofsiz, bo'shliqlar bitta. O'zbek tilida qo'shimchalar
 * keladi (`kimyoni`), shuning uchun solishtirish 5 belgili prefiks bilan.
 */
function foldName(value: string): string {
  return value
    .replace(/[ʻʼ’‘´`']/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Bosqichning nomi va izohida tilga olingan fan/ko'nikmani kartadan topadi.
 * Topilmasa `null` — navbatdagi nomni qo'yish ma'nosiz birikma beradi
 * («Ona tili: DTM ga tayyorgarlik»), shuning uchun bog'lamaymiz.
 */
function boundName(pool: string[], haystack: string, used: Set<string>): string | null {
  const hay = foldName(haystack);
  const hit = pool.find(name => {
    if (used.has(name)) return false;
    const needle = foldName(name);
    return needle.length >= 4 && hay.includes(needle.slice(0, 5));
  });
  if (!hit) return null;
  used.add(hit);
  return hit;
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
  /** O'quvchi javoblari (vaqt, kunlar, daraja, muddat). Bo'lmasa standart budjet. */
  schedule?: Partial<StudySchedule> | null;
}): RoadmapPlan {
  const { career, scoring } = input;
  const start = input.startsOn ?? new Date();
  const schedule = resolveSchedule(input.schedule);
  const startIso = isoDate(start);
  const total = planHorizon(schedule, input.grade, startIso);
  /** Bosqich kunlari `startsOn`-dan nisbiy — haftaning haqiqiy kuni shundan sanaladi. */
  const anchorWeekday = weekdayOf(startIso) ?? 0;
  const weekdays = studyWeekdays(schedule.daysPerWeek, anchorWeekday);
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
  /**
   * Bosqich vazifalari kasb kartasidagi haqiqiy fan va ko'nikma nomlariga
   * bog'lanadi: aks holda 9 ta vazifa faqat bosqich nomini almashtirib, bir
   * xil matn bo'lib qoladi. Aylantirib olinadi — har bosqich boshqa fandan.
   */
  const subjectPool = [...career.subjects]
    .sort((a, b) => importanceRank(a.importance) - importanceRank(b.importance))
    .slice(0, 6)
    .map(s => s.name);
  const skillPool = [...career.skills]
    .sort((a, b) => b.level - a.level)
    .slice(0, 6)
    .map(s => s.name)
    .filter(n => n.trim().length > 2);
  const opportunities = career.opportunities.filter(o => o.trim().length > 2);
  /** Bir fan/ko'nikma ikki bosqichga bir xil yozilmasin. */
  const usedSubjects = new Set<string>();
  const usedSkills = new Set<string>();
  const subjectHint = subjectPool.length
    ? tr('Kasb uchun muhim fanlar: {subjects}.', {
        subjects: subjectPool.slice(0, 3).map(s => tr(s)).join(', '),
      })
    : '';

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
          /* Bosqich boshidan nisbiy: reja bugun boshlanganda o'quvchi bo'sh
             kun ko'rmasin — birinchi qadam darhol bugungi o'qish kunida. */
          dueInDays: 0,
        },
        {
          title: tr('AI mentor bilan 1 marta suhbat'),
          description: tr("Savol uchun: «{career} bo'lish uchun maktabda qaysi fanlarni kuchaytiray?»", { career: tr(career.title) }),
          task_type: 'general',
          dueInDays: 7,
        },
        {
          title: tr("Natijalar sahifasini yuklab olib oilaga ko'rsatish"),
          description: tr("Test xulosasidagi izohlarni birga o'qib, tanlovni tasdiqlang."),
          task_type: 'general',
          dueInDays: 14,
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
          subject: s.name,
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
        // Daraja javobi rejaning og'irligini o'zgartiradi — ma'lumotni emas.
        {
          title:
            schedule.level === 'beginner'
              ? tr("Fanlarning 7-sinf boshlang'ich mavzularini qayta ko'rib chiqish")
              : schedule.level === 'advanced'
                ? tr("Har bir fan bo'yicha murakkab masalalar to'plamini yechish")
                : tr("Fanlar bo'yicha mavjud bilimingizni test bilan tekshirish"),
          description:
            schedule.level === 'beginner'
              ? tr("Tanlangan daraja: {level}. Asos mavzular tushunilmagan bo'lsa, yangi mavzu qo'shmang.", {
                  level: levelLabel(schedule.level),
                })
              : schedule.level === 'advanced'
                ? tr("Tanlangan daraja: {level}. Oson savollardan o'ting, vaqtni amaliyotga sarflang.", {
                    level: levelLabel(schedule.level),
                  })
                : tr("Tanlangan daraja: {level}. Bo'sh joylarni topib, o'sha mavzuga qayting.", {
                    level: levelLabel(schedule.level),
                  }),
          task_type: 'skill' as PlanTaskType,
          dueInDays: 0,
        },
      ],
    },
  ];

  steps.forEach((step, i) => {
    const stepTitle = tr(step.title);
    /* Tur `general` bo'lib qoladi: `planMatchesModel()` saqlangan reja bilan
       `task_type` ketma-ketligini solishtiradi — birinchi vazifani `skill`ga
       o'girish avval tuzilgan rejallarni til almashuvdan uzib qo'yadi. */
    const stepText = `${step.title} ${step.description ?? ''}`;
    const subject = boundName(subjectPool, stepText, usedSubjects);
    const skill = boundName(skillPool, stepText, usedSkills);
    const durationNote = tr('Bazadagi muddat "{duration}" — bu taxmin, rasmiy sana emas.', {
      duration: tr(step.duration),
    });
    drafts.push({
      title: stepTitle,
      weight: 1.5,
      description: tr('Kasb bazasidagi {step}-bosqich muddati: {duration}.', {
        step: i + 1,
        duration: tr(step.duration),
      }),
      tasks: [
        {
          /* Sarlavha bosqichning o'z izohidan olinadi: «Python yoki JavaScript
             bilan boshlash» har kasbda boshqa. Fan bosqich matnida uchramasa
             unga bog'lanmaymiz — faqat ro'yxat ko'rsatiladi. */
          title: subject
            ? step.description
              ? tr('{subject}: {action}', { subject: tr(subject), action: tr(step.description) })
              : tr("{subject}: «{step}» bo'yicha o'qish", { subject: tr(subject), step: stepTitle })
            : step.description
              ? tr(step.description)
              : tr("«{step}» bo'yicha o'qish", { step: stepTitle }),
          description: [
            step.description ? tr('Bosqich: {step}.', { step: stepTitle }) : '',
            durationNote,
            subject ? '' : subjectHint,
          ]
            .filter(Boolean)
            .join(' '),
          task_type: 'general',
          dueInDays: 0,
          subject,
        },
        {
          title: tr("«{step}» bo'yicha namoyish ishi", { step: stepTitle }),
          description: skill
            ? `${tr("Kasb talab qiladigan ko'nikma: {skill}.", { skill: tr(skill) })} ${tr(
                "Sertifikat, loyiha havolasi, baho yoki tajriba yozuvi qo'shing.",
              )}`
            : tr("«{step}» natijasi sifatida sertifikat, loyiha havolasi, baho yoki tajriba yozuvi qo'shing.", {
                step: stepTitle,
              }),
          task_type: 'project',
          dueInDays: 0,
        },
        {
          title: tr("«{step}» bo'yicha o'zini tekshirish", { step: stepTitle }),
          description: tr(
            "«{step}» bo'yicha asosiy atamalarni yozib oling va har birini o'z so'zingiz bilan tushuntira olishingizni tekshiring.",
            { step: stepTitle },
          ),
          task_type: 'general',
          dueInDays: 0,
        },
      ],
    });
  });

  drafts.push({
    title: tr("O'qishga hujjat topshirish"),
    weight: 1.5,
    description:
      (unis.length
        ? tr(
            "Kasb bazasida bog'langan OTMlar: {unis}. Kirish shartlarini rasmiy manbadan tekshiring.",
            { unis: unis.map(u => tr(u)).join(', ') },
          )
        : tr("Bu kasb uchun OTM ro'yxati bazada yo'q — rasmiy ariza tizimidan tekshirilgan ro'yxat kiriting.")) +
      (opportunities.length
        ? ` ${tr('Kasb imkoniyatlari: {opps}.', { opps: opportunities.slice(0, 3).map(o => tr(o)).join(', ') })}`
        : ''),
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

    const placed = distributeTasks({
      schedule,
      stageFromDay: from,
      stageToDay: to,
      taskCount: draft.tasks.length,
      weekdays,
      anchorWeekday,
    });
    /** Bosqich oynasidagi so'nggi o'qish kuni — muddat o'yndan chiqmasin. */
    const lastStudyDay = prevStudyDay(to, weekdays, anchorWeekday);

    const tasks: PlanTask[] = [];
    const perDay = new Map<number, { n: number; m: number }>();
    draft.tasks.forEach((t, i) => {
      const slot = placed[i] ?? { dayOffset: 0, minutes: Math.min(90, Math.max(10, schedule.dailyMinutes)) };
      /* Sabit offsetli vazifalar («0-kunda kasb kartasini o'qish») ham
         faqat o'qish kuniga tushadi va kunlik sig'imni bosmaydi. */
      const day = fitStudyDay({
        perDay,
        desired: from + (t.dueInDays > 0 ? t.dueInDays : slot.dayOffset),
        earliest: from,
        latest: lastStudyDay,
        weekdays,
        anchorWeekday,
        minutes: slot.minutes,
        dailyMinutes: schedule.dailyMinutes,
      });
      const used = perDay.get(day) ?? { n: 0, m: 0 };
      used.n += 1;
      used.m += slot.minutes;
      perDay.set(day, used);
      const due = clamp(day, from, to);
      tasks.push({
        title: t.title,
        description: t.description,
        task_type: t.task_type,
        dueInDays: due,
        minutes: slot.minutes,
        week: Math.floor(due / 7) + 1,
        order_index: i,
        subject: t.subject ?? null,
      });
    });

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
      }) +
      ' ' +
      scheduleClause(schedule),
    startsOn: startIso,
    targetDate: isoDate(addDays(start, clamp(cursor, 1, total * 2))),
    schedule,
  };
}

/** Xulosaning jadval bandi — dvigatel uni har doim oxirga qo'yadi. */
function scheduleClause(schedule: StudySchedule): string {
  return tr('Jadval: kuniga ~{minutes} daqiqa, haftada {days} kun, daraja — {level}.', {
    minutes: schedule.dailyMinutes,
    days: schedule.daysPerWeek,
    level: levelLabel(schedule.level),
  });
}

/**
 * O'quvchi kestenu ózgartirganda saqlangan xulosadagi jadval bandi eskiradi:
 * sahifa «kuniga 90 daqiqa» deb yozib, yonida «25 daqiqa» ko'rsatadi.
 * Band oxirgi gap bo'lgani va ichida «. » bo'lmagani uchun tildan qat'iy
 * bo'lmagan holda almashtiriladi.
 */
export function rescheduleSummary(summary: string | null, schedule: StudySchedule): string {
  const clause = scheduleClause(schedule);
  if (!summary?.trim()) return clause;
  const cut = summary.lastIndexOf('. ');
  return cut < 0 ? `${summary.trim()} ${clause}` : `${summary.slice(0, cut + 1).trim()} ${clause}`;
}
