import { tr } from '@/i18n';
import { serverErrorMessage } from '@/lib/serverErrors';
import { supabase } from './supabase';

/**
 * XP/daraja — bazadagi HAQIQIY yozuvlardan hisoblanadi (`mobile_home()`).
 * Ilova hech qanday sonni o'zi hisoblamaydi va serverga yubormaydi:
 * o'yin natijasi `arena_sessions`ga yoziladi, qolganlari allaqachon
 * `lesson_progress`, `roadmap_tasks`, `chat_messages`, `assessment_results`da.
 */

export interface ChallengeTask {
  kind: 'arena' | 'lesson' | 'mentor';
  label: string;
  done: boolean;
  amount: number;
}

export interface MobileHome {
  xp: { total: number; today: number; week: number };
  level: { current: number; floor: number; next: number; progress: number };
  streak: { current: number; best: number; activeDays: number };
  today: { tasks: number; done: number; left: number; percent: number };
  weekly: { goal: number; done: number };
  challenge: ChallengeTask[];
  unread: number;
  goalCareer: string | null;
  hasRoadmap: boolean;
  hasResult: boolean;
  todayIso: string;
}

function num(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function shape(raw: Record<string, unknown> | null): MobileHome {
  const block = (value: unknown): Record<string, unknown> =>
    (value && typeof value === 'object' ? value : {}) as Record<string, unknown>;
  const xp = block(raw?.xp);
  const level = block(raw?.level);
  const streak = block(raw?.streak);
  const today = block(raw?.today);
  const weekly = block(raw?.weekly);
  return {
    xp: { total: num(xp.total), today: num(xp.today), week: num(xp.week) },
    level: {
      current: num(level.current, 1),
      floor: num(level.floor),
      next: num(level.next),
      progress: num(level.progress),
    },
    streak: { current: num(streak.current), best: num(streak.best), activeDays: num(streak.activeDays) },
    today: { tasks: num(today.tasks), done: num(today.done), left: num(today.left), percent: num(today.percent) },
    weekly: { goal: num(weekly.goal), done: num(weekly.done) },
    challenge: Array.isArray(raw?.challenge)
      ? (raw.challenge as ChallengeTask[]).map(t => ({
          kind: t.kind, label: t.label, done: Boolean(t.done), amount: num(t.amount),
        }))
      : [],
    unread: num(raw?.unread),
    goalCareer: typeof raw?.goalCareer === 'string' ? raw.goalCareer : null,
    hasRoadmap: Boolean(raw?.hasRoadmap),
    hasResult: Boolean(raw?.hasResult),
    todayIso: String(raw?.todayIso ?? ''),
  };
}

export async function fetchHome(): Promise<MobileHome | null> {
  const { data, error } = await supabase.rpc('mobile_home');
  if (error || !data) return null;
  return shape(data as Record<string, unknown>);
}

/** Mini-o'yin natijasi: server `correct <= total` va kunlik limitni tekshiradi. */
export async function submitArenaSession(input: {
  game: string;
  questions: number;
  correct: number;
}): Promise<{ accepted: boolean; xp: number; reason?: string }> {
  const { data, error } = await supabase.rpc('arena_record', {
    p_game: input.game,
    p_questions: input.questions,
    p_correct: input.correct,
  });
  if (error) return { accepted: false, xp: 0, reason: serverErrorMessage(error.message, tr('server javob bermadi')) };
  const row = (data ?? {}) as Record<string, unknown>;
  return {
    accepted: Boolean(row.accepted),
    xp: num(row.xp),
    reason: typeof row.reason === 'string' ? row.reason : undefined,
  };
}
