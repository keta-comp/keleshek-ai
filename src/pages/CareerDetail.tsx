import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight, BarChart3, BookOpen, Briefcase, Building2, Check, ChevronRight,
  Clock, GraduationCap, Sparkles, Star, TrendingUp, Users, Wallet, ShieldAlert
} from 'lucide-react';
import { useCareerCatalog } from '../hooks/useCareerCatalog';
import { careerProvenance, findCareer } from '../lib/careerSource';
import { useUniversityCatalog } from '../hooks/useUniversityCatalog';
import { useDirectionCatalog } from '../hooks/useDirectionCatalog';
import { directionsForCareer } from '../lib/directionSource';
import { recommendUniversities } from '../lib/universitySource';
import { mln, salaryRangeLabel, studyYearsLabel } from '../lib/utils';
import { useT } from '../i18n/hooks';
import { formatNumber } from '../i18n';
import { LoadingState } from '../components/shared/StateViews';
import { mentorMatches } from '../lib/teacherDirectory';
import {
  mentorInitials,
  mentorRatingLabel,
  useMentorDirectory,
} from '../stores/mentorDirectoryStore';
import { useAuthStore } from '../stores/authStore';
import { useTestStore } from '../stores/testStore';

const tabs = [
  { id: 'umumiy', label: "Umumiy ma'lumot", icon: Briefcase },
  { id: 'koknikmalar', label: "Ko'nikmalar", icon: Star },
  { id: 'fanlar', label: 'Fanlar', icon: BookOpen },
  { id: 'universitetlar', label: 'Universitetlar', icon: GraduationCap },
  { id: 'karyera', label: 'Karyera yo\'li', icon: TrendingUp },
  { id: 'imkoniyatlar', label: 'Imkoniyatlar', icon: Building2 },
] as const;

type TabId = (typeof tabs)[number]['id'];

const demandLabel: Record<string, string> = {
  yuqori: 'Bozorda talab yuqori',
  "o'rta": 'Bozorda talab o\'rta',
  past: 'Bozorda talab past',
};

const importanceStyle: Record<string, string> = {
  yuqori: 'bg-keleshek-purple-glow text-keleshek-purple-dark',
  "o'rta": 'bg-blue-50 text-blue-700',
  asosiy: 'bg-keleshek-surface text-keleshek-muted',
};

export default function CareerDetail() {
  const t = useT();
  const { slug } = useParams<{ slug: string }>();
  const [activeTab, setActiveTab] = useState<TabId>('umumiy');
  const mentorItems = useMentorDirectory(s => s.items);
  const loadMentors = useMentorDirectory(s => s.load);
  const careerCatalog = useCareerCatalog();
  const career = findCareer(careerCatalog?.list ?? [], slug || '');
  const user = useAuthStore(s => s.user);
  const results = useTestStore(s => s.results);
  const scoring = useTestStore(s => s.scoring);
  const answers = useTestStore(s => s.answers);
  const loadLatest = useTestStore(s => s.loadLatest);

  const catalog = useUniversityCatalog();
  const catalogUniversities = catalog?.list ?? [];
  const directionCatalog = useDirectionCatalog();
  const careerDirections =
    career && directionCatalog ? directionsForCareer(directionCatalog.list, career.slug) : [];

  useEffect(() => {
    void loadMentors();
  }, [loadMentors]);

  // Natija boshqa sessiyada topshirilgan bo'lsa brauzerda bo'sh bo'ladi —
  // serverdagi yozuvni olamiz, aks holda moslik foizi yo'q deb ko'rsatiladi.
  useEffect(() => {
    if (!user?.id || results || Object.keys(answers).length > 0) return;
    void loadLatest(user.id);
  }, [user?.id, results, answers, loadLatest]);

  if (!careerCatalog) return <LoadingState label={t('Kasb kartasi yuklanmoqda…')} />;

  if (!career) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-keleshek-surface px-6 text-center">
        <p className="font-display text-2xl font-bold text-keleshek-ink">{t('Kasb topilmadi')}</p>
        <p className="max-w-md text-sm leading-relaxed text-keleshek-muted">
          {careerCatalog.source === 'db'
            ? t("Bunda slug bilan kasb ma'lumot bazasida yo'q ({count} ta faol karta o'qildi). Yangi kasbni administrator panelidagi «Kasblar» bo'limidan qo'shish kerak.", { count: careerCatalog.list.length })
            : t("Bu slug statik kasblar kartasida yo'q va ma'lumot bazasi ulang holda ham topilmadi.")}
        </p>
        <Link to="/kasblar" className="btn-k btn-primary px-5 py-2.5 text-sm">
          {t("Kasblar ro'yxatiga qaytish")}
        </Link>
      </div>
    );
  }

  // Maosh oralig'i manbladagi ikki raqamga asoslanadi (boshlang'ich va yuqori).
  // O'rtadagi qiymat — shu ikki nuqtaning o'rtachasi, alohida tadqiqot emas,
  // shuning uchun yil bo'yicha aniq va'da yozmaymiz.
  const salaryLadder =
    career.salary.min !== null && career.salary.max !== null
      ? [
          { label: 'Boshlangʻich', salary: career.salary.min },
          { label: "O'rta", salary: Math.round((career.salary.min + career.salary.max) / 2) },
          { label: 'Yuqori', salary: career.salary.max },
        ]
      : [];
  const topSalary = salaryLadder.length ? salaryLadder[salaryLadder.length - 1].salary : 0;

  // Haqiqiy moslik faqat test dvigatelidan olinadi: 80% dan kam javob berilgan
  // bo'lsa yoki bu kasb natijada yo'qbo'lmasa foiz ko'rsatilmaydi.
  const myMatch = (scoring?.completeness ?? 0) >= 0.8
    ? (results?.find(r => r.career.slug === career.slug)?.score ?? null)
    : null;

  // Moslik dvigateli xuddi natija sahifasidagidek: kasb kartasidagi OTM, kirish
  // fanlari va yo'nalish mosligi. Har kartaga sabab yoziladi — «kuchli» deb
  // baholanmagan.
  const matchedUniversities = recommendUniversities(catalogUniversities, career).slice(0, 4);

  const matchedMentors = mentorItems
    .filter(m =>
      mentorMatches(m, career.category) ||
      mentorMatches(m, career.title) ||
      career.skills.some(s => mentorMatches(m, s.name))
    )
    .slice(0, 3);

  const fitReasons = [
    ...career.skills.slice(0, 3).map(s => t('{skill} bilan ishlash sizga yoqadi', { skill: t(s.name) })),
    t("{subject}ni chuqur bilish muhim", { subject: t(career.subjects[0]?.name || t('Asosiy fan')) }),
    t("{category} sohasida uzluksiz o'sib borishga intilasiz", { category: t(career.category) }),
  ];

  return (
    <div className="space-y-6">
      {/* Hero */}
      <div className="clay relative overflow-hidden rounded-5xl">
        <img src={career.image} alt={t(career.title)} className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-r from-keleshek-ink/90 via-keleshek-ink/70 to-keleshek-purple-deep/40" />
        <div className="grain pointer-events-none absolute inset-0 opacity-30" />
        <div className="relative flex flex-col gap-6 p-6 sm:p-10 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white backdrop-blur-md">
                {t(career.category)}
              </span>
              {myMatch !== null ? (
                <span className="flex items-center gap-1.5 rounded-full bg-keleshek-purple-dark px-3 py-1 text-xs font-semibold text-white">
                  <Sparkles size={12} />
                  {t('{percent}% moslik', { percent: myMatch })}
                </span>
              ) : (
                <Link
                  to="/test"
                  className="flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white backdrop-blur-md hover:bg-white/25"
                >
                  <Sparkles size={12} />
                  {t('Moslingizni bilish uchun testni topshiring')}
                </Link>
              )}
            </div>
            <div className="mb-3 flex items-center gap-4">
              <span className="flex h-14 w-14 items-center justify-center rounded-3xl bg-white/15 text-3xl backdrop-blur-md">
                {career.icon}
              </span>
              <h1 className="font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                {t(career.title)}
              </h1>
            </div>
            <p className="text-sm leading-relaxed text-white/90">{t(career.description)}</p>
            <div className="mt-5 flex flex-wrap gap-2">
              {[
                { icon: GraduationCap, text: t(career.educationLevel) },
                { icon: Clock, text: career.studyYears ? t("{years} ta'lim", { years: formatNumber(career.studyYears) }) : studyYearsLabel(null) },
                { icon: Wallet, text: salaryRangeLabel(career.salary) },
              ].map(item => (
                <span
                  key={item.text}
                  className="flex items-center gap-2 rounded-2xl bg-white/12 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-md"
                >
                  <item.icon size={13} />
                  {item.text}
                </span>
              ))}
            </div>
          </div>

          <div className="glass-frost flex shrink-0 items-center gap-5 rounded-4xl bg-white/12 px-5 py-4 backdrop-blur-xl">
            <div>
              <p className="font-display text-3xl font-extrabold text-white capitalize">{t(career.demand)}</p>
              <p className="text-xs text-white/75">{t('bozor talabi')}</p>
            </div>
            <div className="h-10 w-px bg-white/25" />
            <div>
              <p className="font-display text-3xl font-extrabold text-white">
                {career.roadmap.length || '—'}
              </p>
              <p className="text-xs text-white/75">
                {career.roadmap.length ? t('bosqichli reja') : t('reja kiritilmagan')}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="glass sticky top-[72px] z-20 flex gap-1 overflow-x-auto rounded-3xl p-1.5">
        {(career.roadmap.length ? tabs : tabs.filter(tab => tab.id !== 'karyera')).map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex shrink-0 items-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-medium transition-all ${
              activeTab === tab.id
                ? 'bg-keleshek-purple-dark text-white shadow-depth-sm'
                : 'text-keleshek-muted hover:bg-white hover:text-keleshek-ink'
            }`}
          >
            <tab.icon size={15} />
            {t(tab.label)}
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          {activeTab === 'umumiy' && (
            <>
              <section className="glass rounded-5xl p-6 sm:p-8">
                <h2 className="mb-3 font-display text-xl font-bold text-keleshek-ink">{t('Bu kasb haqida')}</h2>
                <p className="leading-relaxed text-keleshek-muted">{t(career.longDescription)}</p>
                <p className="mt-4 flex items-start gap-2 rounded-2xl bg-keleshek-surface px-4 py-3 text-xs leading-relaxed text-keleshek-muted">
                  <ShieldAlert size={14} className="mt-0.5 shrink-0" />
                  <span>
                    {careerProvenance(careerCatalog)}
                    {career.sourceUrl && (
                      <>
                        {' '}
                        <a
                          href={career.sourceUrl}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="font-semibold text-keleshek-purple-dark hover:underline"
                        >
                          {t("Manbani ko'rish")}
                        </a>
                      </>
                    )}
                  </span>
                </p>
              </section>

              <section className="glass rounded-5xl p-6 sm:p-8">
                <h2 className="mb-5 font-display text-xl font-bold text-keleshek-ink">{t("Asosiy ma'lumotlar")}</h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  {[
                    { icon: Briefcase, label: 'Kasb turi', value: t(career.type || 'Ko‘rsatilmagan') },
                    { icon: GraduationCap, label: "Ta'lim darajasi", value: t(career.educationLevel || 'Ko‘rsatilmagan') },
                    { icon: Clock, label: "O'qish muddati", value: t(studyYearsLabel(career.studyYears)) },
                    { icon: TrendingUp, label: 'Bozor talabi', value: t(demandLabel[career.demand] || career.demand) },
                  ].map(item => (
                    <div key={item.label} className="flex items-start gap-3 rounded-3xl bg-keleshek-surface p-4">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-keleshek-purple-glow text-keleshek-purple-dark">
                        <item.icon size={17} />
                      </span>
                      <div>
                        <p className="text-xs text-keleshek-muted">{t(item.label)}</p>
                        <p className="text-sm font-semibold text-keleshek-ink">{item.value}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <section className="glass rounded-5xl p-6 sm:p-8">
                <h2 className="mb-1 font-display text-xl font-bold text-keleshek-ink">{t('Kimlarga mos')}</h2>
                <p className="mb-5 text-sm text-keleshek-muted">
                  {t("Quyidagi belgilar sizga to'g'ri kelsa, {career} yo'nalishini jiddiy ko'rib chiqing.", { career: t(career.title) })}
                </p>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {fitReasons.map(reason => (
                    <div key={reason} className="flex items-start gap-2.5 rounded-2xl bg-keleshek-surface p-3.5">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-keleshek-purple-dark text-white">
                        <Check size={12} />
                      </span>
                      <p className="text-sm text-keleshek-ink">{reason}</p>
                    </div>
                  ))}
                </div>
              </section>

              <section className="glass rounded-5xl p-6 sm:p-8">
                <h2 className="mb-1 font-display text-xl font-bold text-keleshek-ink">{t("Mashhur yo'nalishlar")}</h2>
                <p className="mb-5 text-sm text-keleshek-muted">
                  {t("{career} ichida eng ko'p tanlanadigan ixtisosliklar.", { career: t(career.title) })}
                </p>
                <div className="flex flex-wrap gap-2">
                  {[...career.tags, ...career.opportunities].map(tag => (
                    <span
                      key={tag}
                      className="rounded-full border border-keleshek-border bg-white px-3.5 py-1.5 text-xs font-medium text-keleshek-muted transition-colors hover:border-keleshek-purple/40 hover:text-keleshek-purple-dark"
                    >
                      {t(tag)}
                    </span>
                  ))}
                </div>
              </section>
            </>
          )}

          {activeTab === 'koknikmalar' && (
            <section className="glass rounded-5xl p-6 sm:p-8">
              <h2 className="mb-1 font-display text-xl font-bold text-keleshek-ink">{t("Kerakli ko'nikmalar")}</h2>
              <p className="mb-2 text-sm text-keleshek-muted">
                {t("{career} bo'lish uchun rivojlantirishingiz kerak bo'lgan asosiy qobiliyatlar.", { career: t(career.title) })}
              </p>
              {career.skills.length === 0 ? (
                <p className="mb-6 rounded-2xl bg-keleshek-surface px-4 py-3 text-xs leading-relaxed text-keleshek-muted">
                  {t("Bu kasb uchun bazada hali ko'nikma kiritilmagan — ro'yxatni administrator panelidan to'ldirish kerak.")}
                </p>
              ) : (
                <>
                  <p className="mb-6 text-xs text-keleshek-muted">
                    {t('Foizlar — kasb kartasiga kiritilgan taxminiy miqyos, o\'lchangan imtihon natijasi emas.')}
                  </p>
                  <div className="space-y-5">
                    {career.skills.map(skill => (
                      <div key={skill.name}>
                        <div className="mb-2 flex items-center justify-between">
                          <span className="text-sm font-medium text-keleshek-ink">{t(skill.name)}</span>
                          <span className="text-sm font-bold text-keleshek-purple-dark">{skill.level}%</span>
                        </div>
                        <div className="h-2.5 overflow-hidden rounded-full bg-keleshek-surface">
                          <motion.div
                            className="h-full rounded-full bg-gradient-to-r from-keleshek-purple to-keleshek-purple-light"
                            initial={{ width: 0 }}
                            whileInView={{ width: `${skill.level}%` }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.7 }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </section>
          )}

          {activeTab === 'fanlar' && (
            <section className="glass rounded-5xl p-6 sm:p-8">
              <h2 className="mb-1 font-display text-xl font-bold text-keleshek-ink">{t('Muhim fanlar')}</h2>
              <p className="mb-6 text-sm text-keleshek-muted">
                {t("{career} kasbi uchun maktab va kollej davrida kuchli bilishingiz shart bo'lgan fanlar.", { career: t(career.title) })}
              </p>
              {career.subjects.length === 0 ? (
                <p className="mb-6 rounded-2xl bg-keleshek-surface px-4 py-3 text-xs leading-relaxed text-keleshek-muted">
                  {t("Bu kasb uchun bazada hali fan kiritilmagan — ularni administrator panelidagi kasb kartasidan qo'shish kerak.")}
                </p>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {career.subjects.map(s => (
                    <div
                      key={s.name}
                      className="flex items-center justify-between rounded-3xl bg-keleshek-surface p-4"
                    >
                      <span className="flex items-center gap-3 text-sm font-medium text-keleshek-ink">
                        <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-white text-keleshek-purple-dark">
                          <BookOpen size={15} />
                        </span>
                        {t(s.name)}
                      </span>
                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${importanceStyle[s.importance]}`}>
                        {s.importance === 'yuqori' ? t('Yuqori') : s.importance === "o'rta" ? t("O'rta") : t('Asosiy')}
                      </span>
                    </div>
                  ))}
                </div>
              )}
              <Link to="/universitetlar" className="mt-6 flex items-center gap-1 text-sm font-medium text-keleshek-purple-dark hover:underline">
                {t("Fan bo'yicha yo'nalishlarni ko'rish")} <ChevronRight size={15} />
              </Link>
            </section>
          )}

          {activeTab === 'universitetlar' && (
            <section className="glass rounded-5xl p-6 sm:p-8">
              <h2 className="mb-1 font-display text-xl font-bold text-keleshek-ink">{t("Qayerda o'qish mumkin")}</h2>
              <p className="mb-6 text-sm text-keleshek-muted">
                {t("Katalogdagi mos muassasalar — ro'yxat tartibi uchun hisoblanadi, kirish kafolati emas.")}
              </p>
              {matchedUniversities.length > 0 ? (
                <div className="space-y-3">
                  {matchedUniversities.map(({ university: uni, reasons }) => {
                    const relevant = uni.programs.filter(prog =>
                      career.subjects.some(s =>
                        prog.toLowerCase().includes(s.name.toLowerCase().split(' ')[0]) ||
                        s.name.toLowerCase().includes(prog.toLowerCase().split(' ')[0])
                      )
                    );
                    const shown = [...new Set(relevant.length > 0 ? relevant : uni.programs.slice(0, 2))];
                    return (
                      <div key={uni.id} className="rounded-3xl border border-keleshek-border bg-white p-4 transition-colors hover:border-keleshek-purple/40">
                        <div className="flex items-start gap-4">
                          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-keleshek-purple-glow font-display text-sm font-extrabold text-keleshek-purple-dark">
                            {uni.shortName.slice(0, 2).toUpperCase()}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="text-sm font-semibold text-keleshek-ink">{t(uni.name)}</p>
                              {uni.hasGrant && (
                                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">{t('Grant bor')}</span>
                              )}
                            </div>
                            <p className="mt-0.5 flex items-center gap-2 text-xs text-keleshek-muted">
                              {t(uni.city)}
                              <span>·</span>
                              {uni.rating ? (
                                <span className="flex items-center gap-1">
                                  <Star size={11} className="fill-amber-400 text-amber-400" />
                                  {uni.rating}
                                </span>
                              ) : (
                                <span className="flex items-center gap-1">
                                  <Star size={11} className="text-keleshek-border" />
                                  {t('baholanmagan')}
                                </span>
                              )}
                            </p>
                            <div className="mt-2.5 flex flex-wrap gap-1.5">
                              {shown.map(prog => (
                                <span key={prog} className="rounded-full bg-keleshek-surface px-2.5 py-1 text-xs text-keleshek-purple-dark">
                                  {t(prog)}
                                </span>
                              ))}
                            </div>
                            {reasons[0] && (
                              <p className="mt-2 text-xs leading-relaxed text-keleshek-muted">{t(reasons[0])}</p>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : career.universities.length ? (
                <div className="space-y-3">
                  {career.universities.map((name, i) => (
                    <div key={name} className="flex items-center gap-3 rounded-3xl bg-keleshek-surface p-4">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-xs font-bold text-keleshek-purple-dark">
                        {i + 1}
                      </span>
                      <p className="text-sm font-medium text-keleshek-ink">{t(name)}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="rounded-2xl bg-keleshek-surface px-4 py-3 text-xs leading-relaxed text-keleshek-muted">
                  {t("Bu kasb kartasiga hali muassasa bog'lanmagan va katalogdan ham mos yozuv chiqmadi — «Universitetlar» sahifasidan yo'nalishlar bo'yicha qidirib ko'ring.")}
                </p>
              )}
              <Link to="/universitetlar" className="mt-6 flex items-center gap-1 text-sm font-medium text-keleshek-purple-dark hover:underline">
                {t('Barcha universitetlar')} <ChevronRight size={15} />
              </Link>
            </section>
          )}

          {activeTab === 'universitetlar' && (
            <section className="glass rounded-5xl p-6 sm:p-8">
              <h2 className="mb-1 font-display text-xl font-bold text-keleshek-ink">
                {t("Rasmiy o'qish yo'nalishlari")}
              </h2>
              <p className="mb-6 text-sm text-keleshek-muted">
                {careerDirections.length
                  ? t('8 xonali kod va kirish fanlari — qabul qoidasi jadvalidan olingan.')
                  : t('Bu kasb uchun yo‘nalish kodlari hali kiritilmagan — ro‘yxat rasmiy manbalardan to‘ldirilmoqda.')}
              </p>
              {careerDirections.length > 0 && (
                <div className="grid gap-3 sm:grid-cols-2">
                  {careerDirections.map(dir => (
                    <div key={dir.code} className="rounded-3xl bg-keleshek-surface p-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-xl bg-white px-2.5 py-1 font-mono text-xs font-bold tracking-wider text-keleshek-purple-dark">
                          {dir.code}
                        </span>
                        <p className="min-w-0 flex-1 text-sm font-semibold leading-snug text-keleshek-ink">
                          {t(dir.name)}
                        </p>
                        {dir.verification !== 'verified' && (
                          <span className="shrink-0 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                            {t('manba tekshirilmoqda')}
                          </span>
                        )}
                      </div>
                      <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-xs font-semibold text-keleshek-ink">
                        <span className="rounded-full bg-white px-2.5 py-1">
                          {t('Fan 1')}: {t(dir.fan1)}
                        </span>
                        <span className="rounded-full bg-white px-2.5 py-1">
                          {t('Fan 2')}: {t(dir.fan2)}
                        </span>
                      </div>
                      {dir.note && (
                        <p className="mt-2 text-xs leading-relaxed text-keleshek-muted">{t(dir.note)}</p>
                      )}
                      <a
                        href={dir.sourceUrl}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="mt-2 inline-flex items-center gap-1 py-1 text-xs font-semibold text-keleshek-purple-dark hover:underline"
                      >
                        {dir.sourceYear ? t('Manba · {year}', { year: dir.sourceYear }) : t('Manba')}
                        {dir.sourceRow ? ` · #${dir.sourceRow}` : ''}
                        <ChevronRight size={13} />
                      </a>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {activeTab === 'karyera' && (
            <>
              <section className="glass rounded-5xl p-6 sm:p-8">
                <h2 className="mb-1 font-display text-xl font-bold text-keleshek-ink">{t('Maosh bosqichlari')}</h2>
                <p className="mb-6 text-sm text-keleshek-muted">
                  {t("{career} kasbida maosh boshlang‘ich darajadan yuqori lavozimgacha o‘sadi. Quyidagi uchta raqam — kasb uchun keltirilgan maosh oralig‘idan olingan: boshlanish, o‘rtacha va chekka qiymat.", { career: t(career.title) })}
                </p>
                {salaryLadder.length ? (
                  <div className="grid gap-3 sm:grid-cols-3">
                    {salaryLadder.map((level, i) => (
                      <div key={level.label} className="rounded-4xl bg-keleshek-surface p-4">
                        <div className="mb-3 flex items-center justify-between">
                          <span className={`flex h-8 w-8 items-center justify-center rounded-xl font-display text-xs font-extrabold ${
                            i === 0 ? 'bg-white text-keleshek-purple-dark' : 'bg-keleshek-purple-dark text-white'
                          }`}>
                            {i + 1}
                          </span>
                        </div>
                        <p className="font-display text-sm font-bold text-keleshek-ink">{t(level.label)}</p>
                        <p className="mt-1 text-lg font-extrabold text-keleshek-purple-dark">{t("{amount} so'm", { amount: mln(level.salary) })}</p>
                        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-keleshek-purple to-keleshek-purple-light"
                            style={{ width: `${Math.round((level.salary / topSalary) * 100)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="rounded-4xl bg-keleshek-surface p-5 text-sm text-keleshek-muted">
                    {t('Bu kasb uchun maosh oralig‘i ko‘rsatilmagan: daromad sohaning kengligi va loyihadan loyihaga farq qiladi. Aniq raqamni berish uchun mustaqil ma‘lumot kerak.')}
                  </p>
                )}
                <p className="mt-4 text-xs leading-relaxed text-keleshek-muted">
                  {t('Raqamlar kasb kartasidagi ochiq eʼlonlar va umumiy bozor taxminidan olingan — haqiqiy daromad hududga, tajribaga va tashkilotga qarab farq qiladi. Admin panelda bu oraliq yangilanadi.')}
                </p>
              </section>

              <section className="glass rounded-5xl p-6 sm:p-8">
                <h2 className="mb-1 font-display text-xl font-bold text-keleshek-ink">{t("Yo'l xaritasi")}</h2>
                <p className="mb-6 text-sm text-keleshek-muted">
                  {t('Ushbu kasbga yetib borish uchun {count} ta asosiy bosqich.', { count: career.roadmap.length })}
                </p>
                <div className="space-y-1">
                  {career.roadmap.map((step, i) => (
                    <div key={step.step} className="flex gap-4">
                      <div className="flex flex-col items-center">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-keleshek-purple-dark to-keleshek-purple-deep text-sm font-bold text-white">
                          {step.step}
                        </span>
                        {i < career.roadmap.length - 1 && <span className="my-1 w-px flex-1 bg-keleshek-border" />}
                      </div>
                      <div className="pb-6">
                        <div className="mb-1 flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-semibold text-keleshek-ink">{t(step.title)}</h3>
                          <span className="rounded-full bg-keleshek-purple-glow px-2.5 py-0.5 text-xs font-medium text-keleshek-purple-dark">
                            {t(step.duration)}
                          </span>
                        </div>
                        <p className="text-sm text-keleshek-muted">{t(step.description)}</p>
                      </div>
                    </div>
                  ))}
                </div>
                <Link to="/rejaim" className="btn-k btn-primary mt-2 inline-flex items-center gap-2 px-5 py-2.5 text-sm">
                  <span>{t("Rejamga qo'shish")}</span>
                  <ArrowRight size={15} />
                </Link>
              </section>
            </>
          )}

          {activeTab === 'imkoniyatlar' && (
            <>
              <section className="glass rounded-5xl p-6 sm:p-8">
                <h2 className="mb-1 font-display text-xl font-bold text-keleshek-ink">{t('Ish imkoniyatlari')}</h2>
                <p className="mb-6 text-sm text-keleshek-muted">
                  {t("{career} mutaxassisi ishlay oladigan soha va formatlar.", { career: t(career.title) })}
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  {career.opportunities.map(opp => (
                    <div key={opp} className="flex items-center gap-3 rounded-3xl bg-keleshek-surface p-4">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-white text-keleshek-purple-dark">
                        <Briefcase size={15} />
                      </span>
                      <p className="text-sm font-medium text-keleshek-ink">{t(opp)}</p>
                    </div>
                  ))}
                </div>
                <div className="mt-6 flex flex-wrap items-center gap-4 rounded-4xl bg-gradient-to-br from-keleshek-purple-dark to-keleshek-purple-deep p-5 text-white">
                  <BarChart3 size={26} className="shrink-0" />
                  <div className="flex-1">
                    <p className="font-display text-sm font-bold">{t('Bozor talabi')}</p>
                    <p className="text-xs text-white/85">
                      {t("Kasblar ro‘yxatida bugungi talab darajasi")}{' '}
                      <span className="font-semibold">
                        {t(demandLabel[career.demand] ?? career.demand)}
                      </span>{' '}
                      {t("deb belgilangan. Aniq foizli prognoz berilmaydi — buncha ma‘lumot manbalarimizda yo‘q.")}
                    </p>
                  </div>
                </div>
              </section>

              {matchedMentors.length > 0 && (
                <section className="glass rounded-5xl p-6 sm:p-8">
                  <h2 className="mb-1 font-display text-xl font-bold text-keleshek-ink">{t('Sizga mos mentorlar')}</h2>
                  <p className="mb-6 text-sm text-keleshek-muted">
                    {t("{career} yo'nalishida amalda ishlayotgan mutaxassislar.", { career: t(career.title) })}
                  </p>
                  <div className="space-y-3">
                    {matchedMentors.map(mentor => (
                      <div key={mentor.id} className="flex items-center gap-4 rounded-3xl border border-keleshek-border bg-white p-4">
                        {mentor.avatarUrl ? (
                          <img src={mentor.avatarUrl} alt={mentor.name} className="h-12 w-12 shrink-0 rounded-full object-cover" />
                        ) : (
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-keleshek-purple-glow text-sm font-bold text-keleshek-purple-dark">
                            {mentorInitials(mentor.name) || '—'}
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-keleshek-ink">{mentor.name}</p>
                          <p className="text-xs text-keleshek-muted">
                            {t(mentor.position ?? mentor.headline ?? mentor.specialty ?? "lavozim ko'rsatilmagan")}
                          </p>
                          <p className="mt-1 flex items-center gap-2 text-xs text-keleshek-muted">
                            <Star size={11} className={mentor.rating === null ? 'text-keleshek-muted' : 'fill-amber-400 text-amber-400'} />
                            {mentorRatingLabel(mentor)}
                            <span>·</span>
                            {mentor.experienceYears === null
                              ? t("tajriba ko'rsatilmagan")
                              : t('{count} yil tajriba', { count: mentor.experienceYears })}
                          </p>
                        </div>
                        <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${
                          mentor.available ? 'bg-emerald-50 text-emerald-700' : 'bg-keleshek-surface text-keleshek-muted'
                        }`}>
                          {mentor.available ? t('Band emas') : t('Band')}
                        </span>
                      </div>
                    ))}
                  </div>
                  <Link to="/mentorlar" className="mt-6 flex items-center gap-1 text-sm font-medium text-keleshek-purple-dark hover:underline">
                    {t('Barcha mentorlar')} <ChevronRight size={15} />
                  </Link>
                </section>
              )}
            </>
          )}
        </div>

        {/* Right rail */}
        <aside className="space-y-5">
          <div className="glass rounded-5xl p-5">
            <h3 className="mb-4 flex items-center gap-2 font-display text-sm font-bold text-keleshek-ink">
              <Wallet size={16} className="text-keleshek-purple" />
              {t("O'rtacha maosh")}
            </h3>
            <p className="font-display text-2xl font-extrabold text-keleshek-ink">
              {salaryRangeLabel(career.salary)}
              {career.salary.min !== null && (
                <span className="ml-1 text-sm font-semibold text-keleshek-muted">{'/ '}{t('oy')}</span>
              )}
            </p>
            <p className="mt-1 text-xs text-keleshek-muted">{t("Tajribaga qarab o'zgaradi")}</p>
            {salaryLadder.length > 0 && (
              <div className="mt-5 space-y-3">
                {salaryLadder.map(level => (
                  <div key={level.label}>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="font-medium text-keleshek-ink">{t(level.label)}</span>
                      <span className="text-keleshek-muted">{mln(level.salary)}</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-keleshek-surface">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-keleshek-purple to-keleshek-purple-light"
                        style={{ width: `${Math.round((level.salary / topSalary) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="glass rounded-5xl p-5">
            <h3 className="mb-4 flex items-center gap-2 font-display text-sm font-bold text-keleshek-ink">
              <TrendingUp size={16} className="text-keleshek-purple" />
              {t("Bozor ko'rsatkichlari")}
            </h3>
            <div className="space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-keleshek-muted">{t('Talab darajasi')}</span>
                <span className="font-semibold text-keleshek-ink capitalize">{t(career.demand)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-keleshek-muted">{t("Ta'lim muddati")}</span>
                <span className="font-semibold text-keleshek-ink">{t(studyYearsLabel(career.studyYears))}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-keleshek-muted">{t('Kerakli fanlar')}</span>
                <span className="font-semibold text-keleshek-ink">{t('{count} ta', { count: career.subjects.length })}</span>
              </div>
            </div>
          </div>

          <div className="clay relative overflow-hidden rounded-5xl bg-gradient-to-br from-keleshek-purple-dark to-keleshek-purple-deep p-5 text-white">
            <div className="halo pointer-events-none absolute -right-8 -top-10 h-28 w-28 rounded-full bg-white/25 blur-2xl" />
            <div className="relative">
              <p className="mb-2 flex items-center gap-2 font-display text-sm font-bold">
                <Sparkles size={15} />
                {t('AI bilan tekshir')}
              </p>
              <p className="text-xs leading-relaxed text-white/85">
                {t("Bu kasb sening qiziqishlaring va qobiliyatlaringga qanchalik mos kelishini AI tahlildan ko'r.")}
              </p>
              <Link
                to="/ai-tahlil"
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-white px-3 py-2.5 text-xs font-bold text-keleshek-purple-dark transition-transform hover:scale-[1.02]"
              >
                <Users size={14} />
                {t("AI tahlilga o'tish")}
              </Link>
            </div>
          </div>

          <div className="glass rounded-5xl p-5">
            <h3 className="mb-3 flex items-center gap-2 font-display text-sm font-bold text-keleshek-ink">
              <BookOpen size={16} className="text-keleshek-purple" />
              {t("Bog'liq bo'limlar")}
            </h3>
            <div className="space-y-1.5">
              {[
                { href: '/kurslar', label: 'Kurslar' },
                { href: '/universitetlar', label: 'Universitetlar' },
                { href: '/kasblar', label: 'Boshqa kasblar' },
              ].map(item => (
                <Link
                  key={item.href}
                  to={item.href}
                  className="flex items-center justify-between rounded-2xl px-3 py-2.5 text-sm text-keleshek-muted transition-colors hover:bg-keleshek-purple-glow hover:text-keleshek-purple-dark"
                >
                  {t(item.label)}
                  <ChevronRight size={15} />
                </Link>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
