/**
 * Pufakchaning «bugungi dars» so'rovi — faqat haqiqiy reja qatorlaridan.
 *
 * Bu yerda hech qanday va'da yoki sun'iy holat yo'q: vazifalar
 * `roadmap_tasks` qatorlaridan keladi, ularning bajatilgani
 * `is_completed` ustunidan. Reja bo'lmasa yoki bugun uchun vazifa
 * bo'lmasa pufakcha avvalgi statik savollariga qaytadi.
 */
import { tasksOnDay } from './studySchedule';
import { tr } from '../i18n';
import type { RoadmapModel, RoadmapTask } from '../stores/roadmapStore';

export type DailyCheckIn =
  | { kind: 'open'; total: number; done: number; left: number; minutesLeft: number; next: RoadmapTask }
  | { kind: 'finished'; total: number }
  | { kind: 'behind'; overdue: number; next: RoadmapTask }
  | { kind: 'rest' }
  | { kind: 'none' };

function byDateThenOrder(a: RoadmapTask, b: RoadmapTask) {
  const d = (a.dueDate ?? '').localeCompare(b.dueDate ?? '');
  return d !== 0 ? d : a.orderIndex - b.orderIndex;
}

/**
 * `plannedDay` — bugun foydalanuvchi tanlagan o'qish kunlaridan birimi.
 * Undan tashqari kun «dam olish» hisoblanadi (seriyani uzmaydi).
 */
export function dailyCheckIn(args: {
  model: RoadmapModel | null;
  today: string;
  plannedDay: boolean;
}): DailyCheckIn {
  const { model, today, plannedDay } = args;
  const tasks = (model?.stages ?? []).flatMap(s => s.tasks);
  if (tasks.length === 0) return { kind: 'none' };

  const { list, doneCount, minutesLeft } = tasksOnDay(tasks, today);
  const open = list.filter(t => !t.isCompleted);
  if (open.length > 0) {
    return {
      kind: 'open',
      total: list.length,
      done: doneCount,
      left: open.length,
      minutesLeft,
      next: [...open].sort(byDateThenOrder)[0],
    };
  }
  if (list.length > 0) return { kind: 'finished', total: list.length };

  const overdue = tasks.filter(t => !t.isCompleted && t.dueDate && t.dueDate < today);
  if (overdue.length > 0) return { kind: 'behind', overdue: overdue.length, next: [...overdue].sort(byDateThenOrder)[0] };

  return plannedDay ? { kind: 'none' } : { kind: 'rest' };
}

/** Savol matni — vazifa nomi bilan haqiqiy mavzu, soxta «kontekst» yo'q. */
export function questionAboutTask(task: RoadmapTask): string {
  const subject = task.subject ? `${task.title} (${task.subject})` : task.title;
  // Savol suhbatda foydalanuvchi xabari bo'lib ko'rinadi — shu tilda yoziladi.
  return tr('Bugungi vazifam: «{title}». Buni qanday qilishni qadamma-qadam tushuntir.', {
    title: subject,
  });
}
