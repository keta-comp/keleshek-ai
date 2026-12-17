import { tr } from '@/i18n';
import { supabase } from './supabase';
import { fetchCareers, fetchUniversities, type CareerRow, type UniversityRow } from './api';

/**
 * Brain Arena savollari — HAQIQIY katalog ma'lumotidan tuziladi:
 *   • universitetlar → shahar bo'yicha (jadval: `universities`);
 *   • kasblar → yo'nalish guruhi bo'yicha (jadval: `careers`).
 * Bilimga asoslanmagan «o'yin» (masalan, xotira kartochkalari) qo'shilmaydi:
 * natija XPga aylandi degan gap bo'lmashi uchun savolning to'g'ri javobi
 * bazada bo'lishi kerak.
 */

export type ArenaGame = 'universities' | 'careers' | 'lessons';

export interface ArenaQuestion {
  id: string;
  prompt: string;
  options: string[];
  answer: number;
  /** Izoh — javobdan keyin ko'rsatiladi (katalogdagi haqiqiy qiymat). */
  hint: string;
}

export interface ArenaMode {
  game: ArenaGame;
  title: string;
  blurb: string;
  available: number;
  /** Katalog bo'sh bo'lsa o'yin ochilmaydi — sababi bilan. */
  reason: string | null;
}

/** Chiziqli PRNG: urinish davomida savollar tartibi barqaror bo'lsin. */
function rng(seed: number) {
  let state = (seed % 2147483647) + 1;
  return () => {
    state = (state * 16807) % 2147483647;
    return (state - 1) / 2147483646;
  };
}

function pick<T>(items: T[], count: number, random: () => number): T[] {
  const pool = items.slice();
  const out: T[] = [];
  while (pool.length && out.length < count) {
    out.push(pool.splice(Math.floor(random() * pool.length), 1)[0]);
  }
  return out;
}

function distractors(pool: string[], answer: string, count: number, random: () => number) {
  const unique = Array.from(new Set(pool.filter(v => v && v !== answer)));
  return pick(unique, count, random);
}

function buildUniversityQuestions(rows: UniversityRow[], random: () => number): ArenaQuestion[] {
  const usable = rows.filter(r => r.city && r.name);
  const cities = usable.map(r => String(r.city));
  return pick(usable, 10, random).map(row => {
    const answerText = String(row.city);
    const wrong = distractors(cities, answerText, 3, random);
    const options = pick([answerText, ...wrong], 4, random);
    return {
      id: `u:${row.id}`,
      prompt: tr('«{name}» universiteti qaysi shaharda?', { name: row.name }),
      options,
      answer: options.indexOf(answerText),
      hint: row.type ? tr('Tur: {type}', { type: String(row.type) }) : '',
    };
  });
}

function buildCareerQuestions(rows: CareerRow[], random: () => number): ArenaQuestion[] {
  const usable = rows.filter(r => r.name && (r.career_categories ?? []).length);
  const groups = usable.flatMap(r => (r.career_categories ?? []).map(c => c.name));
  return pick(usable, 10, random).map(row => {
    const answerText = (row.career_categories ?? [])[0]?.name ?? '';
    if (!answerText) return null;
    const wrong = distractors(groups, answerText, 3, random);
    const options = pick([answerText, ...wrong], 4, random);
    return {
      id: `c:${row.slug ?? row.id}`,
      prompt: tr('«{name}» kasbi qaysi yo‘nalishga mansub?', { name: row.name }),
      options,
      answer: options.indexOf(answerText),
      hint: row.study_years ? tr('O‘qish muddati: {n} yil', { n: String(row.study_years) }) : '',
    };
  }).filter((q): q is ArenaQuestion => Boolean(q));
}

/** Ustoz qo'shgan dars savollari — bo'lmasa ro'yxatda sababi ko'rinadi. */
async function fetchLessonQuestions(limit: number): Promise<ArenaQuestion[]> {
  const { data } = await supabase
    .from('quiz_questions')
    .select('id, question, options, lesson_id')
    .order('created_at', { ascending: false })
    .limit(40);
  if (!data?.length) return [];
  const ids = data.map(row => row.id as string);
  const { data: keys } = await supabase
    .from('quiz_answer_keys')
    .select('quiz_question_id, correct_answer')
    .in('quiz_question_id', ids);
  const keyBy = new Map((keys ?? []).map(k => [k.quiz_question_id as string, k.correct_answer as string]));

  return data
    .map(row => {
      const correct = keyBy.get(row.id as string);
      const options = Array.isArray(row.options) ? (row.options as string[]) : [];
      if (!correct || options.length < 2) return null;
      return {
        id: `q:${row.id}`,
        prompt: String(row.question ?? ''),
        options: options.slice(0, 4),
        answer: options.slice(0, 4).indexOf(correct),
        hint: '',
      };
    })
    .filter((q): q is ArenaQuestion => Boolean(q && q.answer >= 0))
    .slice(0, limit);
}

export interface ArenaRounds {
  modes: ArenaMode[];
  questions: Record<ArenaGame, ArenaQuestion[]>;
}

let cached: Promise<ArenaRounds> | null = null;

export function loadArena(force = false): Promise<ArenaRounds> {
  if (!cached || force) cached = buildArena();
  return cached;
}

async function buildArena(): Promise<ArenaRounds> {
  const random = rng(Date.now() % 2147483647);
  const [universities, careers, lessons] = await Promise.all([
    fetchUniversities(),
    fetchCareers(),
    fetchLessonQuestions(10),
  ]);

  const universityQuestions = buildUniversityQuestions(universities, random);
  const careerQuestions = buildCareerQuestions(careers, random);

  return {
    modes: [
      {
        game: 'universities',
        title: tr('Universitetni top'),
        blurb: tr('Katalogdagi haqiqiy OTMlar bo‘yicha 10 savol'),
        available: universityQuestions.length,
        reason: universityQuestions.length ? null : tr('Katalogda shahri ko‘rsatilgan OTM yetarli emas.'),
      },
      {
        game: 'careers',
        title: tr('Kasb guruhini aniqla'),
        blurb: tr('Kasblar katalogi bo‘yicha 10 savol'),
        available: careerQuestions.length,
        reason: careerQuestions.length ? null : tr('Kasblar katalogi hali to‘ldirilmagan.'),
      },
      {
        game: 'lessons',
        title: tr('Dars savollari'),
        blurb: tr('Ustozlar tayyorlagan viktorina savollari'),
        available: lessons.length,
        reason: lessons.length ? null : tr('Hali hech bir ustoz dars savoli qo‘shmagan.'),
      },
    ],
    questions: {
      universities: universityQuestions,
      careers: careerQuestions,
      lessons,
    },
  };
}
