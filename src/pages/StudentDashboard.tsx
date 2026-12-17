/**
 * O'quvchi paneli.
 *
 * Bu sahifadagi har bir sonha haqiqiy manbadan olinadi: test dvijatelining
 * top kasbi, roadmapStore'dagi bosqichlar, dashboardStore vazifalari va
 * saqlangan universitetlar. Ketma-ketlik (streak) kuzatilmagani uchun bu
 * yerda ko'rsatilmaydi; oylik hisobot esa jadval yozuvlaridan chiqadi
 * (MonthReportCard).
 */
import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  Clock,
  GraduationCap,
  Sparkles,
  Target,
} from 'lucide-react';
import { ROUTES } from '../config/routes';
import MonthReportCard from '../components/roadmap/MonthReportCard';
import { formatDate, formatDayMonth } from '../i18n/format';
import { useT } from '../i18n/hooks';
import { progressOf, useRoadmapStore } from '../stores/roadmapStore';
import { stageWindow } from '../lib/roadmapView';
import { useRoadmapView } from '../hooks/useRoadmapView';
import { useSavedUniversities } from '../stores/savedUniversitiesStore';
import { useAuthStore } from '../stores/authStore';
import { useDashboardStore } from '../stores/dashboardStore';
import { useTestStore } from '../stores/testStore';

const WEEKDAYS = ['yakshanba', 'dushanba', 'seshanba', 'chorshanba', 'payshanba', 'juma', 'shanba'];

/** `formatDate`dan yilni olib tashlaymiz: bugungi kun uchun oy/kun yetarli. */
function dayMonth(value: Date): string {
  return formatDate(value).replace(/,?\s*\d{4}$/, '');
}

export default function StudentDashboard() {
  const t = useT();
  const { profile, user } = useAuthStore();
  const results = useTestStore(s => s.results);
  const scoring = useTestStore(s => s.scoring);
  const computeResults = useTestStore(s => s.computeResults);
  const roadmapStored = useRoadmapStore(s => s.roadmap);
  const loadRoadmap = useRoadmapStore(s => s.load);
  /** Bosqich/vazifa matni joriy tildan qayta quriladi. */
  const { roadmap } = useRoadmapView(roadmapStored);
  const saved = useSavedUniversities(s => s.items);
  const hydrateSaved = useSavedUniversities(s => s.hydrate);
  const tasks = useDashboardStore(s => s.tasks);
  const fetchTasks = useDashboardStore(s => s.fetchTasks);

  useEffect(() => {
    computeResults();
    void loadRoadmap();
    void hydrateSaved();
    void fetchTasks();
  }, [computeResults, loadRoadmap, hydrateSaved, fetchTasks]);

  const firstName = (profile?.full_name ?? '').trim().split(' ')[0] || (user ? t('salom') : t('Mehmon'));
  // Dvigatel bo'sh javoblar uchun ham ball chiqaradi — 80% dan kam javob
  // berilgan bo'lsa bu natija emas, shuning uchun kartada ko'rsatilmaydi.
  const hasRealResult = (scoring?.completeness ?? 0) >= 0.8;
  const top = hasRealResult ? (results?.[0] ?? null) : null;
  const stages = roadmap?.stages ?? [];
  const roadmapTasks = stages.flatMap(s => s.tasks);
  const roadmapProgress = roadmap ? progressOf(stages) : 0;
  const doneTasks = tasks.filter(t => t.done).length;
  const today = new Date();
  const todayLabel = `${dayMonth(today)} · ${t(WEEKDAYS[today.getDay()])}`;

  /** Bugungi kun: muddati o'tmagan yoki 14 kundun ichidagi haqiqiy vazifalar. */
  const horizon = new Date(today.getTime() + 14 * 86_400_000);
  const upcoming = roadmapTasks
    .filter(t => !t.isCompleted && t.dueDate)
    .map(t => ({ task: t, date: new Date(`${t.dueDate}T00:00:00`) }))
    .filter(x => !Number.isNaN(x.date.getTime()) && x.date <= horizon)
    .sort((a, b) => a.date.getTime() - b.date.getTime())
    .slice(0, 4);
  const openStage = stages.find(s => s.status !== 'completed') ?? null;

  const stats = [
    {
      label: "Yo'l xaritasi vazifalari",
      value: roadmap ? String(roadmapTasks.length) : '—',
      unit: roadmap ? t('ta vazifa') : t('reja tuzilmagan'),
      icon: Target,
      tint: 'border-keleshek-purple/20 bg-keleshek-purple-glow text-keleshek-purple-dark',
    },
    {
      label: 'Bajarilgan vazifalar',
      value: roadmap ? String(roadmapTasks.filter(task => task.isCompleted).length) : '—',
      unit: roadmap ? t('{pct}% reja', { pct: roadmapProgress }) : t('avval reja tuzing'),
      icon: CheckCircle2,
      tint: 'border-emerald-200 bg-emerald-50 text-emerald-600',
    },
    {
      label: 'O‘z vazifalaringiz',
      value: String(tasks.length),
      unit: t('{n} ta bajarilgan', { n: doneTasks }),
      icon: ClipboardList,
      tint: 'border-sky-200 bg-sky-50 text-sky-600',
    },
    {
      label: 'Saqlangan universitetlar',
      value: String(saved.length),
      unit: saved.length ? t('ta OTM') : t('hali saqlanmagan'),
      icon: GraduationCap,
      tint: 'border-amber-200 bg-amber-50 text-amber-600',
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-keleshek-ink sm:text-4xl">
          {user ? t('{name}!', { name: firstName }) : t('Salom, mehmon!')}
        </h1>
        <p className="mt-1.5 text-sm text-keleshek-muted">{todayLabel}</p>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="clay clay-flat rounded-4xl bg-white p-6">
          <div className="relative flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-keleshek-muted">
                {t('Test natijangizdagi eng kuchli moslik')}
              </p>
              <div className="mt-3 flex items-center gap-3">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-keleshek-purple/20 bg-keleshek-purple-glow text-keleshek-purple-dark">
                  <BookOpen size={22} />
                </span>
                <div>
                  <p className="font-display text-2xl font-bold text-keleshek-ink">
                    {top ? top.career.title : t('Hali natija yo‘q')}
                  </p>
                  <Link
                    to={top ? `${ROUTES.careers}/${top.career.slug}` : ROUTES.test}
                    className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-keleshek-purple-dark hover:underline"
                  >
                    {top ? t("Kasbni ko'rish") : t('Kasb testini topshirish')} <ArrowRight size={13} />
                  </Link>
                </div>
              </div>
            </div>
            <div className="text-right">
              <p className="font-display text-5xl font-extrabold leading-none tabular-nums tracking-tight text-keleshek-purple-dark">
                {top ? `${top.score}%` : '—'}
              </p>
              <p className="mt-1 text-xs text-keleshek-muted">
                {top ? t('kasbga moslik') : t('test kerak')}
              </p>
            </div>
          </div>
          <div className="relative mt-5 h-2 overflow-hidden rounded-full bg-keleshek-purple-glow">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${top?.score ?? 0}%` }}
              transition={{ duration: 1, ease: 'easeOut' }}
              className="h-full rounded-full bg-keleshek-purple-dark"
            />
          </div>
          {top && top.matchReasons[0] && (
            <p className="relative mt-4 text-xs leading-relaxed text-keleshek-muted">
              {t('Izoh: {reason}', { reason: top.matchReasons[0] })}
            </p>
          )}
        </div>

        <div className="clay clay-flat rounded-4xl bg-white p-6">
          <div className="relative">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-keleshek-muted">
              <Target size={14} className="text-keleshek-purple-dark" />
              {t('Maqsadingiz')}
            </div>
            <p className="mt-3 font-display text-xl font-bold leading-snug text-keleshek-ink">
              {roadmap
                ? t(roadmap.goalCareer ?? t('Yo‘l xaritasi'))
                : t('Maqsad kasb tanlanmagan')}
            </p>
            <div className="mt-4 flex items-center gap-4">
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-keleshek-purple-glow">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${roadmapProgress}%` }}
                  transition={{ duration: 1, ease: 'easeOut' }}
                  className="h-full rounded-full bg-keleshek-purple-dark"
                />
              </div>
              <span className="font-display text-lg font-bold tabular-nums text-keleshek-purple-dark">{roadmapProgress}%</span>
            </div>
            <div className="mt-4 flex flex-wrap gap-2 text-xs text-keleshek-muted">
              {roadmap ? (
                <>
                  <span className="rounded-full border border-keleshek-border bg-keleshek-surface px-3 py-1.5">
                    {t('{stages} bosqich · {tasks} vazifa', { stages: stages.length, tasks: roadmapTasks.length })}
                  </span>
                  <span className="rounded-full border border-keleshek-border bg-keleshek-surface px-3 py-1.5">
                    {t('oxiri: {date}', { date: roadmap.targetDate ? formatDate(roadmap.targetDate) : t('belgilanmagan') })}
                  </span>
                </>
              ) : (
                <span className="rounded-full border border-keleshek-border bg-keleshek-surface px-3 py-1.5">
                  {t('Reja test natijangizdan tuziladi')}
                </span>
              )}
            </div>
            <Link
              to={roadmap ? ROUTES.roadmap : results?.length ? ROUTES.roadmap : ROUTES.test}
              className="btn-k mt-5 flex w-full items-center justify-center gap-1.5 rounded-xl border border-keleshek-border py-2.5 text-sm font-semibold text-keleshek-ink transition-colors hover:bg-keleshek-purple-glow"
            >
              {roadmap ? t('Yo‘l xaritasini ochish') : results?.length ? t('Rejani tuzish') : t('Testni topshirish')}
              <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(stat => (
          <div key={stat.label} className="clay clay-flat rounded-4xl bg-white p-5">
            <span className={`flex h-11 w-11 items-center justify-center rounded-2xl border ${stat.tint}`}>
              <stat.icon size={19} />
            </span>
            <p className="mt-4 font-display text-[34px] font-extrabold leading-none tabular-nums tracking-tight text-keleshek-ink">
              {stat.value}
              <span className="ml-1 text-[13px] font-semibold tracking-normal text-keleshek-muted">{stat.unit}</span>
            </p>
            <p className="mt-2 text-[13.5px] font-bold text-keleshek-ink">{t(stat.label)}</p>
          </div>
        ))}
      </div>

      <MonthReportCard userId={user?.id} />

      <div className="grid gap-5 xl:grid-cols-3">
        <div className="clay clay-flat rounded-4xl bg-white p-6 xl:col-span-2">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-lg font-bold text-keleshek-ink">{t('Shaxsiy rivojlanish rejasi')}</h2>
            <Link
              to={ROUTES.roadmap}
              className="inline-flex items-center gap-1 text-sm font-medium text-keleshek-purple-dark hover:underline"
            >
              {t("To'liq ko'rish")} <ArrowRight size={14} />
            </Link>
          </div>
          {stages.length === 0 ? (
            <p className="mt-5 rounded-3xl border border-keleshek-border bg-keleshek-surface p-5 text-sm text-keleshek-muted">
              {results?.length
                ? t("Yo‘l xaritasi hali tuzilmagan. «Yo‘l xaritasi» sahifasida bir tugma bilan tuzasiz.")
                : t('Bosqichlar kasb testi natijasidan keyin paydo bo‘ladi.')}
            </p>
          ) : (
            <ol className="mt-5 space-y-1">
              {stages.map((item, i) => (
                <li key={item.id} className="relative flex gap-4 pb-5 last:pb-0">
                  {i < stages.length - 1 && (
                    <span className="absolute left-[15px] top-9 h-[calc(100%-1.5rem)] w-px bg-keleshek-border" />
                  )}
                  <span
                    className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                      item.status === 'completed'
                        ? 'bg-emerald-500 text-white'
                        : item.status === 'in_progress'
                          ? 'bg-keleshek-purple-dark text-white'
                          : 'border-2 border-keleshek-border bg-white text-keleshek-muted'
                    }`}
                  >
                    {item.status === 'completed' ? (
                      <CheckCircle2 size={16} />
                    ) : (
                      <span className="text-xs font-bold">{i + 1}</span>
                    )}
                  </span>
                  <div className="flex-1 pt-1">
                    <p className="text-sm font-semibold text-keleshek-ink">{t(item.title)}</p>
                    <p className="mt-0.5 text-xs text-keleshek-muted">
                      {stageWindow(item.timeframe)} · {t('{done}/{total} vazifa', { done: item.tasks.filter(task => task.isCompleted).length, total: item.tasks.length })}
                    </p>
                  </div>
                  {item.status === 'in_progress' && (
                    <span className="mt-1 rounded-full bg-keleshek-purple-glow px-2.5 py-1 text-xs font-semibold text-keleshek-purple-dark">
                      {t('Joriy')}
                    </span>
                  )}
                </li>
              ))}
            </ol>
          )}
        </div>

        <div className="space-y-5">
          <div className="clay clay-flat rounded-4xl bg-white p-6">
            <h2 className="font-display text-lg font-bold text-keleshek-ink">{t('Kuzatuv')}</h2>
            <div className="mt-4 space-y-3">
              {[
                {
                  label: 'Joriy bosqich',
                  note: openStage ? t(openStage.title) : roadmap ? t('barcha bosqichlar tugagan') : t('reja yo‘q'),
                  icon: Target,
                  tint: 'border-keleshek-purple/20 bg-keleshek-purple-glow text-keleshek-purple-dark',
                },
                {
                  label: 'Muddatga yaqin vazifa',
                  note: upcoming[0] ? t(upcoming[0].task.title) : t('14 kun ichida muddat belgilanmagan'),
                  icon: CalendarCheck,
                  tint: 'border-sky-200 bg-sky-50 text-sky-600',
                },
                {
                  label: 'Sizning vazifalaringiz',
                  note: t('{done}/{total} ta bajarilgan belgilangan', { done: doneTasks, total: tasks.length }),
                  icon: ClipboardList,
                  tint: 'border-amber-200 bg-amber-50 text-amber-600',
                },
              ].map(r => (
                <div key={r.label} className="flex items-center gap-3 rounded-2xl border border-keleshek-border bg-keleshek-surface p-3">
                  <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${r.tint}`}>
                    <r.icon size={17} />
                  </span>
                  <div className="flex-1">
                    <p className="text-xs font-semibold uppercase tracking-wider text-keleshek-muted">{t(r.label)}</p>
                    <p className="mt-0.5 text-sm font-semibold text-keleshek-ink">{r.note}</p>
                  </div>
                </div>
              ))}
            </div>
            <Link
              to={ROUTES.results}
              className="btn-k mt-4 flex w-full items-center justify-center gap-1.5 rounded-xl border border-keleshek-border py-2.5 text-sm font-semibold text-keleshek-ink transition-colors hover:bg-keleshek-purple-glow"
            >
              {t('Barcha natijalar')} <ArrowRight size={14} />
            </Link>
          </div>

          <div className="clay clay-flat rounded-4xl bg-white p-6">
            <div className="relative">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-keleshek-muted">
                <Sparkles size={14} className="text-keleshek-purple-dark" />
                {t('AI Mentor')}
              </div>
              <p className="mt-3 font-display text-base font-bold leading-snug text-keleshek-ink">
                {openStage
                  ? t("{stage} bo'yicha savol bering", { stage: t(openStage.title) })
                  : t('Kasb tanlash haqida savol bering')}
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-keleshek-muted">
                {t('Mentor test javoblaringizni biladi — maslahat umumiy emas, sizga tegishli bo‘ladi.')}
              </p>
              <Link
                to={ROUTES.mentor}
                className="btn-primary mt-4 flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-sm font-semibold text-white"
              >
                {t('Suhbatni ochish')} <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="clay clay-flat rounded-4xl bg-white p-6">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-lg font-bold text-keleshek-ink">{t('Saqlangan universitetlar')}</h2>
            <Link to={ROUTES.universities} className="text-sm font-medium text-keleshek-purple-dark hover:underline">
              {t('Katalog')}
            </Link>
          </div>
          {saved.length === 0 ? (
            <p className="mt-5 rounded-3xl border border-keleshek-border bg-keleshek-surface p-5 text-sm text-keleshek-muted">
              {t('Siz hali universitet saqlagan emassiz. Katalogdagi xatcho‘p tugmasi orqali solishtirish uchun 3 tagacha OTM tanlang.')}
            </p>
          ) : (
            <div className="mt-5 space-y-4">
              {saved.slice(0, 3).map(uni => (
                <div key={uni.id} className="rounded-3xl border border-keleshek-border bg-keleshek-surface p-4">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-keleshek-purple/20 bg-keleshek-purple-glow text-keleshek-purple-dark">
                      <GraduationCap size={17} />
                    </span>
                    <div className="flex-1">
                      <p className="text-sm font-semibold text-keleshek-ink">{uni.name || t('Nom ma\'lum emas')}</p>
                      <p className="text-xs text-keleshek-muted">{uni.city || t('shahar ko‘rsatilmagan')}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="clay clay-flat rounded-4xl bg-white p-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-bold text-keleshek-ink">{t('Yaqin muddatlar')}</h2>
              <p className="text-xs text-keleshek-muted">{todayLabel} · {t('keyingi 14 kun')}</p>
            </div>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-keleshek-purple/20 bg-keleshek-purple-glow text-keleshek-purple-dark">
              <Clock size={17} />
            </span>
          </div>
          {upcoming.length === 0 ? (
            <p className="mt-5 rounded-3xl border border-keleshek-border bg-keleshek-surface p-5 text-sm text-keleshek-muted">
              {roadmap
                ? t('Keyingi 14 kunda muddati keladigan vazifa yo‘q. Boshqa bosqich vazifalarini yo‘l xaritasidan ko‘rasiz.')
                : t('Muddatlar yo‘l xaritasi tuzilganda paydo bo‘ladi.')}
            </p>
          ) : (
            <div className="mt-5 space-y-3">
              {upcoming.map(({ task, date }) => (
                <div key={task.id} className="flex items-center gap-4 rounded-3xl border border-keleshek-border bg-keleshek-surface p-4">
                  <span className="w-16 shrink-0 font-display text-sm font-bold tabular-nums text-keleshek-purple-dark">
                    {formatDayMonth(date)}
                  </span>
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-keleshek-border bg-white text-keleshek-purple-dark">
                    <CalendarCheck size={16} />
                  </span>
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-keleshek-ink">{task.title}</p>
                    <p className="text-xs text-keleshek-muted">
                      {stages.find(s => s.id === task.stageId)?.title ?? t('bosqich')}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
