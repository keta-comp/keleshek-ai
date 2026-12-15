import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  TrendingUp, BookOpen, GraduationCap, Users, Target, Award,
  CheckCircle2, Clock, ChevronRight, Star, Map, Plus, Trash2,
  Loader2, X
} from 'lucide-react';
import ProgressRing from '../components/ProgressRing';
import { careers } from '../data/careers';
import { matchMentors, mentorInitials, mentorRatingLabel, useMentorDirectory } from '../stores/mentorDirectoryStore';
import { progressOf, useRoadmapStore } from '../stores/roadmapStore';
import { useSavedUniversities } from '../stores/savedUniversitiesStore';
import { useAuthStore } from '../stores/authStore';
import { useDashboardStore, type DashboardTask } from '../stores/dashboardStore';
import { useTestStore } from '../stores/testStore';
import { useT } from '../i18n/hooks';

const SUBJECTS = ['Matematika', 'Fizika', 'Biologiya', 'Kimyo', 'Ingliz tili', 'Ona tili', 'Tarix', 'Informatika', 'Maslahat'];

export default function Dashboard() {
  const t = useT();
  const { profile, user } = useAuthStore();
  const { tasks, loading, fetchTasks, addTask, toggleTask, deleteTask, subscribe } = useDashboardStore();
  const roadmap = useRoadmapStore(s => s.roadmap);
  const loadRoadmap = useRoadmapStore(s => s.load);
  const savedUniversities = useSavedUniversities(s => s.items);
  const hydrateSaved = useSavedUniversities(s => s.hydrate);
  const results = useTestStore(s => s.results);
  const computeResults = useTestStore(s => s.computeResults);
  const mentorItems = useMentorDirectory(s => s.items);
  const mentorLoading = useMentorDirectory(s => s.loading);
  const mentorNotice = useMentorDirectory(s => s.notice);
  const loadMentors = useMentorDirectory(s => s.load);
  const [showAdd, setShowAdd] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newSubject, setNewSubject] = useState(SUBJECTS[0]);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    fetchTasks();
    const unsub = subscribe();
    computeResults();
    void loadRoadmap();
    void hydrateSaved();
    void loadMentors();
    return () => unsub();
  }, [fetchTasks, subscribe, computeResults, loadRoadmap, hydrateSaved, loadMentors]);

  const displayName = profile?.full_name || user?.email?.split('@')[0] || t('Foydalanuvchi');
  const doneCount = tasks.filter(task => task.done).length;
  const totalCount = tasks.length;
  const progress = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;
  const roadmapStages = roadmap?.stages ?? [];
  const roadmapTasks = roadmapStages.flatMap(s => s.tasks);
  const roadmapProgress = roadmap ? progressOf(roadmapStages) : 0;
  const planLabel = roadmap?.goalCareer ?? t('reja tuzilmagan');

  /** Faqat haqiqiy amallardan chiqadigan belgilar — "streak" ixtiro qilinmaydi. */
  const achievements = [
    { title: t('Kasb testini yakunladingiz'), done: Boolean(results?.length) },
    { title: t("Birinchi vazifani bajarilgan belgiladingiz"), done: doneCount > 0 },
    { title: t("Yo'l xaritasi tuzdingiz"), done: Boolean(roadmap) },
    { title: t('Universitetni ro‘yxatga saqladingiz'), done: savedUniversities.length > 0 },
  ];
  const unlocked = achievements.filter(a => a.done).length;

  const recommendedCareers = (results?.length ? results.map(r => r.career) : careers.slice(0, 5)).slice(0, 5);
  const recommendedMentors = matchMentors(mentorItems, [results?.[0]?.career.title ?? ''], 3);

  const handleAdd = async () => {
    if (!newTitle.trim()) return;
    setAdding(true);
    await addTask(newTitle.trim(), newSubject);
    setNewTitle('');
    setNewSubject(SUBJECTS[0]);
    setAdding(false);
    setShowAdd(false);
  };

  return (
    <div className="pt-16 min-h-screen bg-[#FAFAFC]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-[#0B0B12] mb-1">{t('Salom, {name}! 👋', { name: displayName })}</h1>
              <p className="text-keleshek-muted">{t('Keling, bugun maqsadlaringizga bir qadam yaqinlashaylik.')}</p>
            </div>
            <button
              onClick={() => setShowAdd(true)}
              className="hidden sm:flex items-center gap-2 bg-[#5B3DF5] text-white px-4 py-2.5 rounded-xl text-sm font-medium hover:bg-[#4B2FD6] transition-colors shadow-sm"
            >
              <Plus size={14} />
              {t('Yangi vazifa')}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left col */}
          <div className="lg:col-span-2 space-y-5">
            {/* Quick stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {[
                { icon: Target, label: "Bajarilgan vazifalar", value: `${doneCount}`, color: 'bg-violet-50 text-violet-600', change: totalCount > 0 ? `${progress}%` : '—' },
                { icon: BookOpen, label: "Jami vazifalar", value: `${totalCount}`, color: 'bg-blue-50 text-blue-600', change: 'faol' },
                { icon: Clock, label: "Bugungi reja", value: `${tasks.filter(task => !task.done).length}`, color: 'bg-emerald-50 text-emerald-600', change: 'qoldi' },
                { icon: Award, label: 'Belgilar', value: `${unlocked}`, color: 'bg-amber-50 text-amber-600', change: `${achievements.length} tadan` },
              ].map(stat => (
                <div key={stat.label} className="bg-white rounded-2xl border border-[#ECECF1] p-4">
                  <div className={`w-9 h-9 rounded-xl ${stat.color} flex items-center justify-center mb-3`}>
                    <stat.icon size={16} />
                  </div>
                  <p className="text-xl font-bold text-[#0B0B12]">{stat.value}</p>
                  <p className="text-xs text-keleshek-muted">{t(stat.label)}</p>
                  <p className="text-xs text-emerald-600 font-medium mt-1">
                    {stat.change === 'faol' ? t('faol') : stat.change === 'qoldi' ? t('qoldi') : stat.change.endsWith(' tadan') ? t('{n} tadan', { n: achievements.length }) : stat.change}
                  </p>
                </div>
              ))}
            </div>

            {/* Roadmap — roadmapStore'dagi haqiqiy bosqichlar */}
            <div className="bg-white rounded-2xl border border-[#ECECF1] p-6">
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-2">
                  <Map size={18} className="text-[#5B3DF5]" />
                  <h2 className="font-semibold text-[#0B0B12]">{t("Mening yo'l xaritam")}</h2>
                </div>
                <span className="text-xs text-[#5B3DF5] bg-[#F4F0FF] px-2.5 py-1 rounded-full font-medium">
                  {planLabel}
                </span>
              </div>

              {roadmap ? (
                <>
                  <div className="mb-4 flex items-center justify-between text-xs text-keleshek-muted">
                    <span>
                      {t('{done}/{total} vazifa bajarilgan', { done: roadmapTasks.filter(task => task.isCompleted).length, total: roadmapTasks.length })}
                    </span>
                    <span className="font-semibold text-[#5B3DF5]">{roadmapProgress}%</span>
                  </div>
                  <div className="space-y-3">
                    {roadmapStages.slice(0, 4).map((step, i) => {
                      const state = step.status;
                      return (
                        <motion.div
                          key={step.id}
                          initial={{ opacity: 0, x: -16 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: i * 0.1 }}
                          className={`flex items-center gap-4 rounded-xl p-3.5 transition-all ${
                            state === 'in_progress' ? 'border border-[#7C5CFF]/30 bg-[#F4F0FF]' : 'hover:bg-[#FAFAFC]'
                          }`}
                        >
                          <div className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full ${
                            state === 'completed' ? 'bg-emerald-500' : state === 'in_progress' ? 'bg-[#7C5CFF]' : 'bg-[#ECECF1]'
                          }`}>
                            {state === 'completed' ? (
                              <CheckCircle2 size={16} className="text-white" />
                            ) : (
                              <span className={`text-xs font-bold ${state === 'in_progress' ? 'text-white' : 'text-keleshek-muted'}`}>
                                {i + 1}
                              </span>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className={`truncate text-sm font-medium ${state === 'pending' ? 'text-keleshek-muted' : 'text-[#0B0B12]'}`}>
                              {step.title}
                            </p>
                            <p className="text-xs text-keleshek-muted">{step.timeframe}</p>
                          </div>
                          <span className={`text-xs font-medium ${state === 'completed' ? 'text-emerald-600' : 'text-keleshek-muted'}`}>
                            {state === 'completed' ? t('Bajarildi') : state === 'in_progress' ? t('Davom etmoqda') : t('Rejada')}
                          </span>
                        </motion.div>
                      );
                    })}
                  </div>
                  <Link
                    to="/rejaim"
                    className="mt-4 flex items-center gap-1 text-xs font-medium text-[#5B3DF5] hover:underline"
                  >
                    {t("To'liq xarita va vazifalar")} <ChevronRight size={12} />
                  </Link>
                </>
              ) : (
                <div className="rounded-xl border border-dashed border-[#ECECF1] p-5 text-center">
                  <p className="text-sm font-medium text-[#0B0B12]">{t("Yo'l xaritasi hali tuzilmagan")}</p>
                  <p className="mx-auto mt-1 max-w-sm text-xs text-keleshek-muted">
                    {t("Reja kasb testi natijangiz va tanlangan kasb kartasidan tuziladi — oldindan «bajarilgan» bosqich ko'rsatilmaydi.")}
                  </p>
                  <Link
                    to={results?.length ? '/rejaim' : '/test'}
                    className="mt-3 inline-flex items-center gap-2 rounded-xl bg-[#5B3DF5] px-4 py-2 text-sm font-medium text-white hover:bg-[#4B2FD6]"
                  >
                    {results?.length ? t('Rejani tuzish') : t('Avval kasb testini topshirish')}
                  </Link>
                </div>
              )}
            </div>

            {/* Tasks — oyna faollashganda serverdan qayta o‘qiladi */}
            <div className="bg-white rounded-2xl border border-[#ECECF1] p-6">
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-2">
                  <Target size={18} className="text-[#5B3DF5]" />
                  <h2 className="font-semibold text-[#0B0B12]">{t('Mening vazifalarim')}</h2>
                  <span className="flex items-center gap-1 text-xs text-emerald-600 font-medium">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    {t('Real vaqt')}
                  </span>
                </div>
                <span className="text-xs text-keleshek-muted">{t('{done}/{total} bajarildi', { done: doneCount, total: totalCount })}</span>
              </div>

              {totalCount > 0 && (
                <div className="h-1.5 bg-[#ECECF1] rounded-full mb-5">
                  <motion.div
                    className="h-full bg-gradient-to-r from-[#7C5CFF] to-[#A89BFF] rounded-full"
                    initial={{ width: 0 }}
                    animate={{ width: `${progress}%` }}
                    transition={{ duration: 0.4 }}
                  />
                </div>
              )}

              {loading ? (
                <div className="flex items-center justify-center py-10 text-keleshek-muted">
                  <Loader2 size={20} className="animate-spin mr-2" /> {t('Yuklanmoqda...')}
                </div>
              ) : totalCount === 0 ? (
                <div className="text-center py-10">
                  <div className="w-12 h-12 rounded-full bg-[#F4F0FF] flex items-center justify-center mx-auto mb-3">
                    <Target size={20} className="text-[#5B3DF5]" />
                  </div>
                  <p className="text-sm font-medium text-[#0B0B12] mb-1">{t("Hali vazifalar yo'q")}</p>
                  <p className="text-xs text-keleshek-muted mb-4">{t("Birinchi vazifangizni qo'shing va rejangizni boshlang.")}</p>
                  <button
                    onClick={() => setShowAdd(true)}
                    className="inline-flex items-center gap-2 bg-[#5B3DF5] text-white px-4 py-2 rounded-xl text-sm font-medium hover:bg-[#4B2FD6] transition-colors"
                  >
                    <Plus size={14} /> {t("Vazifa qo'shish")}
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  <AnimatePresence>
                    {tasks.map((task: DashboardTask) => (
                      <motion.div
                        key={task.id}
                        layout
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, x: -16 }}
                        className={`group flex items-center gap-3 p-3 rounded-xl hover:bg-[#FAFAFC] transition-colors ${task.done ? 'opacity-60' : ''}`}
                      >
                        <button
                          onClick={() => toggleTask(task.id, !task.done)}
                          className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-colors ${
                            task.done ? 'border-emerald-500 bg-emerald-500' : 'border-[#ECECF1] hover:border-[#7C5CFF]'
                          }`}
                        >
                          {task.done && <CheckCircle2 size={12} className="text-white" />}
                        </button>
                        <span className={`text-sm flex-1 ${task.done ? 'line-through text-keleshek-muted' : 'text-[#0B0B12]'}`}>{task.title}</span>
                        <span className="text-xs bg-[#FAFAFC] border border-[#ECECF1] text-keleshek-muted px-2 py-0.5 rounded-md">{t(task.subject)}</span>
                        <button
                          onClick={() => deleteTask(task.id)}
                          className="opacity-0 group-hover:opacity-100 text-keleshek-muted hover:text-red-500 transition-all"
                        >
                          <Trash2 size={14} />
                        </button>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              )}
            </div>

            {/* Kasblar — test natijasi bo'lsa moslik tartibida */}
            <div className="bg-white rounded-2xl border border-[#ECECF1] p-6">
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-2">
                  <BookOpen size={18} className="text-[#5B3DF5]" />
                  <h2 className="font-semibold text-[#0B0B12]">
                    {results?.length ? t('Natijangizdagi kasblar') : t('Kasblar katalogidan')}
                  </h2>
                </div>
                <Link to="/kasblar" className="text-xs text-[#5B3DF5] hover:underline flex items-center gap-1">
                  {t("Ko'rish")} <ChevronRight size={12} />
                </Link>
              </div>
              <div className="flex gap-3 overflow-x-auto pb-1 scrollbar-hide">
                {recommendedCareers.map(career => (
                  <Link
                    key={career.id}
                    to={`/kasblar/${career.slug}`}
                    className="flex-shrink-0 w-28 group"
                  >
                    <div className="h-20 rounded-xl overflow-hidden mb-2 relative">
                      {career.image ? (
                        <img src={career.image} alt={career.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                      ) : (
                        <span aria-hidden className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#EDE7FF] to-white text-3xl">
                          {career.icon}
                        </span>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
                    </div>
                    <p className="text-xs font-semibold text-[#0B0B12] text-center group-hover:text-[#5B3DF5] transition-colors">{career.title}</p>
                  </Link>
                ))}
              </div>
              {!results?.length && (
                <p className="mt-3 text-xs text-keleshek-muted">
                  {t('Test topshirilsa, ro‘yxat sizning moslik ballaringiz bo‘yicha tartiblanadi.')}
                </p>
              )}
            </div>

            {/* Saqlangan universitetlar — foydalanuvchi ro'yxati */}
            <div className="bg-white rounded-2xl border border-[#ECECF1] p-6">
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-2">
                  <GraduationCap size={18} className="text-[#5B3DF5]" />
                  <h2 className="font-semibold text-[#0B0B12]">{t('Saqlangan universitetlar')}</h2>
                </div>
                <Link to="/universitetlar" className="text-xs text-[#5B3DF5] hover:underline flex items-center gap-1">
                  {t("Ko'rish")} <ChevronRight size={12} />
                </Link>
              </div>
              {savedUniversities.length === 0 ? (
                <p className="rounded-xl border border-dashed border-[#ECECF1] p-4 text-xs text-keleshek-muted">
                  {t('Siz hali birorta universitetni saqlagan emassiz. Katalogdagi xatcho‘p tugmasi ro‘yxatga qo‘shadi{tail}', {
                    tail: user ? t('va serverga yoziladi.') : t(' (brauzerda saqlanadi).'),
                  })}
                </p>
              ) : (
                <div className="space-y-3">
                  {savedUniversities.slice(0, 4).map(uni => (
                    <div key={uni.id} className="flex items-center gap-4 rounded-xl p-3 hover:bg-[#FAFAFC] transition-colors">
                      <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-[#F4F0FF]">
                        <GraduationCap size={18} className="text-[#5B3DF5]" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-[#0B0B12]">{uni.name || t("Nom ma'lum emas")}</p>
                        <p className="text-xs text-keleshek-muted">
                          {uni.city || t('shahar ko‘rsatilmagan')} · {uni.synced ? t('serverda') : t('shu brauzerda')}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right col */}
          <div className="space-y-5">
            {/* Progress ring */}
            <div className="bg-white rounded-2xl border border-[#ECECF1] p-6 text-center">
              <h3 className="font-semibold text-[#0B0B12] mb-4">{t('Vazifalar bajarishi')}</h3>
              <div className="flex justify-center mb-4">
                <ProgressRing score={progress} size={140} label="Umumiy progress" />
              </div>
              <div className="grid grid-cols-3 gap-2 text-center mt-3">
                {[
                  { label: 'Bajarildi', score: doneCount },
                  { label: 'Qoldi', score: totalCount - doneCount },
                  { label: 'Jami', score: totalCount },
                ].map(item => (
                  <div key={item.label} className="p-2 bg-[#FAFAFC] rounded-lg">
                    <p className="text-sm font-bold text-[#0B0B12]">{item.score}</p>
                    <p className="text-xs text-keleshek-muted">{t(item.label)}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Belgilar — faqat haqiqiy amallar natijasi */}
            <div className="bg-white rounded-2xl border border-[#ECECF1] p-5">
              <div className="flex items-center gap-2 mb-4">
                <Award size={16} className="text-[#5B3DF5]" />
                <h3 className="font-semibold text-[#0B0B12]">{t('Belgilar')} ({unlocked}/{achievements.length})</h3>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {achievements.map(a => (
                  <div
                    key={a.title}
                    className={`rounded-xl border p-3 text-center ${
                      a.done ? 'border-emerald-200 bg-emerald-50' : 'border-[#ECECF1] bg-[#FAFAFC] opacity-70'
                    }`}
                  >
                    <div className="mb-1 text-2xl">{a.done ? '✅' : '⏳'}</div>
                    <p className="text-xs font-semibold leading-snug text-[#0B0B12]">{a.title}</p>
                    <p className="text-xs text-keleshek-muted">{a.done ? t('bajarilgan') : t('hali')}</p>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-xs text-keleshek-muted">
                {t('Belgilar ilovadagi haqiqiy amallardan hisoblanadi — kunlama ketma-ketlik (streak) kuzatilmaydi.')}
              </p>
            </div>

            {/* Recommended mentors */}
            <div className="bg-white rounded-2xl border border-[#ECECF1] p-5">
              <div className="flex items-center gap-2 mb-4">
                <Users size={16} className="text-[#5B3DF5]" />
                <h3 className="font-semibold text-[#0B0B12]">{t('Tavsiya etilgan mentorlar')}</h3>
              </div>
              {mentorLoading ? (
                <p className="text-xs text-keleshek-muted">{t('Mentorlar serverdan o‘qilmoqda...')}</p>
              ) : recommendedMentors.length > 0 ? (
                <div className="space-y-3">
                  {recommendedMentors.map(m => (
                    <div key={m.id} className="flex items-center gap-3">
                      {m.avatarUrl ? (
                        <img src={m.avatarUrl} alt={m.name} className="w-9 h-9 rounded-full object-cover flex-shrink-0" />
                      ) : (
                        <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-[#F4F0FF] text-xs font-bold text-[#5B3DF5]">
                          {mentorInitials(m.name) || '—'}
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-[#0B0B12] truncate">{m.name}</p>
                        <div className="flex items-center gap-1">
                          <Star size={10} className={m.rating === null ? 'text-[#8E86A8]' : 'text-amber-400 fill-amber-400'} />
                          <span className="text-xs text-keleshek-muted">{mentorRatingLabel(m)}</span>
                        </div>
                      </div>
                      <Link to="/mentorlar" className="text-xs text-[#5B3DF5] hover:underline font-medium whitespace-nowrap">{t("Ko'rish")}</Link>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs leading-relaxed text-keleshek-muted">
                  {mentorNotice ?? t("Hozircha backend'da ochiq mentor profili yo'q — soxta kishi ko'rsatilmaydi.")}
                </p>
              )}
              <Link to="/mentorlar" className="mt-3 text-xs text-[#5B3DF5] hover:underline flex items-center gap-1">
                {t('Barcha mentorlar')} <ChevronRight size={12} />
              </Link>
            </div>

            {/* Pro upsell */}
            <div className="bg-gradient-to-br from-keleshek-purple-dark to-keleshek-purple-deep rounded-2xl p-5 text-white">
              <div className="flex items-center gap-2 mb-2">
                <TrendingUp size={16} />
                <h3 className="font-semibold text-sm">{t('AI Mentor bilan ishlang')}</h3>
              </div>
              <p className="text-xs text-white/90 mb-3">
                {t('AI suhbat, tahlil va mentor roʻyxati hozir bepul ishlaydi. Premium — toʻlov tizimi ulanganda kerak boʻladi; hozircha pul yechilmaydi.')}
              </p>
              <Link to="/narxlar" className="block text-center bg-white text-[#5B3DF5] text-xs font-bold py-2 rounded-lg hover:bg-[#FAFAFC] transition-colors">
                {t('Narxlar sahifasi →')}
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Add task modal */}
      <AnimatePresence>
        {showAdd && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
            onClick={() => setShowAdd(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 16 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-2xl border border-[#ECECF1] shadow-xl w-full max-w-md p-6"
            >
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-[#F4F0FF] flex items-center justify-center">
                    <Plus size={16} className="text-[#5B3DF5]" />
                  </div>
                  <h3 className="font-semibold text-[#0B0B12]">{t('Yangi vazifa')}</h3>
                </div>
                <button onClick={() => setShowAdd(false)} className="text-keleshek-muted hover:text-[#0B0B12] transition-colors">
                  <X size={18} />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="text-xs font-medium text-keleshek-muted mb-1.5 block">{t('Vazifa sarlavhasi')}</label>
                  <input
                    type="text"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
                    placeholder={t("Masalan: Biologiya 5-bobni o'qish")}
                    autoFocus
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#ECECF1] text-sm text-[#0B0B12] placeholder:text-keleshek-muted/60 focus:outline-none focus:border-[#7C5CFF] focus:ring-2 focus:ring-[#7C5CFF]/20 transition-all"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-keleshek-muted mb-1.5 block">{t('Fan / kategoriya')}</label>
                  <div className="flex flex-wrap gap-2">
                    {SUBJECTS.map(s => (
                      <button
                        key={s}
                        onClick={() => setNewSubject(s)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                          newSubject === s
                            ? 'bg-[#5B3DF5] text-white'
                            : 'bg-[#FAFAFC] text-keleshek-muted border border-[#ECECF1] hover:border-[#7C5CFF]/40'
                        }`}
                      >
                        {t(s)}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex gap-2 mt-6">
                <button
                  onClick={() => setShowAdd(false)}
                  className="flex-1 px-4 py-2.5 rounded-xl border border-[#ECECF1] text-sm font-medium text-keleshek-muted hover:text-[#0B0B12] hover:bg-[#FAFAFC] transition-all"
                >
                  {t('Bekor qilish')}
                </button>
                <button
                  onClick={handleAdd}
                  disabled={!newTitle.trim() || adding}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#5B3DF5] text-white text-sm font-medium hover:bg-[#4B2FD6] disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                >
                  {adding ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
                  {t("Qo'shish")}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
