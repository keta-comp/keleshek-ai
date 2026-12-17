import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Brain,
  CheckCircle2,
  Download,
  GraduationCap,
  Info,
  Loader2,
  Lock,
  Map,
  RefreshCw,
  Scale,
  ShieldCheck,
  Sparkles,
  Star,
  TrendingUp,
  TriangleAlert,
  Users,
} from 'lucide-react';
import RadarChart from '../components/RadarChart';
import ProgressRing from '../components/ProgressRing';
import { useTestStore } from '../stores/testStore';
import { RIASEC_DOMAINS } from '../data/assessmentBank';
import type { DomainCode } from '../data/assessmentBank';
import { useCareerCatalog } from '../hooks/useCareerCatalog';
import { resolveCareer } from '../lib/careerSource';
import { useUniversityCatalog } from '../hooks/useUniversityCatalog';
import {
  matchMentors,
  mentorInitials,
  mentorRatingLabel,
  useMentorDirectory,
} from '../stores/mentorDirectoryStore';
import { requestAi } from '../lib/ai';
import { demandText, studyYearsLabel } from '../lib/utils';
import { buildContext } from '../lib/aiPayload';
import { ROUTES } from '../config/routes';
import { useAuthStore } from '../stores/authStore';
import { formatNumber } from '../i18n';
import { useT } from '../i18n/hooks';
import { DirectionProviders } from '../components/shared/DirectionProviders';
import { LoadingState } from '../components/shared/StateViews';
import ResultReveal from '../components/ResultReveal';
import { loadCourseCatalog, type CatalogCourse } from '../lib/courseCatalog';
import {
  buildMandatorySubjects,
  buildRevealUniversities,
  type RevealSubject,
} from '../lib/revealData';
import { useDirectionCatalog } from '../hooks/useDirectionCatalog';
import { useDirectionProviders } from '../hooks/useDirectionProviders';
import { directionsForCareer } from '../lib/directionSource';
import { recommendationLimit } from '../lib/universitySource';
import { useEntitlement } from '../lib/entitlement';

const DOMAIN_CODES: DomainCode[] = ['R', 'I', 'A', 'S', 'E', 'C'];

/**
 * Yangi topshirilgan testdan keyin ochiladigan bosqichli animatsiya.
 * Kimlik oxirgi saqlash vaqtiga bog'langan: kurs sahifasidan «orqaga»
 * qaytilganda qayta o'ynalmaydi, yangi testda esa yana ishga tushadi.
 */
let revealedFor: string | null = null;

/** Kontrast yozmasi `savol → javob`: ikkala qism ham katalogda alohida kalit. */
function contrastLine(item: string, t: (key: string) => string): string {
  return item.split(' → ').map(part => t(part)).join(' → ');
}

export default function Results() {
  const t = useT();
  const navigate = useNavigate();
  /** Tarif serverda hisoblanadi; ro'yxat chuqligi shunga qarab qisqaradi. */
  const entitlement = useEntitlement();
  const uniLimit = recommendationLimit(entitlement.premium);
  const { results, scoring, computeResults, answers, resetTest, loadLatest, loadBank, savedAt } =
    useTestStore();
  const { user, initialized } = useAuthStore();
  const [aiAdvice, setAiAdvice] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiSource, setAiSource] = useState<'gemini' | 'openai' | 'rules' | null>(null);
  const [aiNote, setAiNote] = useState<string | null>(null);
  const [historyLoading, setHistoryLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      // Sessiya oʻqib boʻlinmaguncha «natija yoʻq» demaymiz: aks holda
      // sahifani F5 qilgan oʻquvchi saqlangan natijasi boʻlsa ham test
      // sahifasiga qaytib ketadi.
      if (!initialized) return;
      if (results) {
        setHistoryLoading(false);
        return;
      }
      if (Object.keys(answers).length > 0) {
        // Javoblar kod bo'yicha bog'langan — bank kelmasa savollar soni va
        // ballar noto'g'ri hisoblanadi.
        await loadBank();
        computeResults();
        setHistoryLoading(false);
        return;
      }
      const restored = user ? await loadLatest(user.id) : false;
      if (cancelled) return;
      setHistoryLoading(false);
      if (!restored) navigate(ROUTES.test);
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [results, answers, computeResults, loadLatest, loadBank, user, initialized, navigate]);

  useEffect(() => {
    if (!results || results.length === 0 || aiAdvice || aiLoading) return;
    setAiLoading(true);

    /**
     * Payload `buildContext` orqali yig'iladi: test necha savoldan iboratligi,
     * qanchasi javoblangani, ishonchlilik va dalillar ham shu yerda — aks holda
     * AI qisman testni "yakunlangan natija" deb o'qiydi.
     */
    const ctx = buildContext(results, scoring, answers);
    void requestAi({
      action: 'career_advice',
      topCareers: ctx.topCareers,
      answers: ctx.answers,
      report: ctx.report,
    }).then(res => {
      if (res.text) {
        setAiAdvice(res.text);
        setAiSource(res.source === 'openai' ? 'openai' : res.source === 'gemini' ? 'gemini' : 'rules');
      }
      setAiNote(res.message ?? null);
    }).finally(() => setAiLoading(false));
  }, [results, answers, scoring, aiAdvice, aiLoading]);

  const radar = useMemo(() => {
    if (!scoring) return [];
    return DOMAIN_CODES.map(code => ({
      label: t(RIASEC_DOMAINS[code].nameUz),
      value: scoring.domainScores[code],
    }));
  }, [scoring, t]);


  const mentorItems = useMentorDirectory(s => s.items);
  const mentorNotice = useMentorDirectory(s => s.notice);
  const loadMentors = useMentorDirectory(s => s.load);

  const careerCatalog = useCareerCatalog();
  const catalog = useUniversityCatalog();
  const uniList = catalog?.list ?? [];
  const directionCatalog = useDirectionCatalog();
  const directionProviders = useDirectionProviders();

  /** Testni yangi topshirish — bosqichli ochilish faqat shunda yoqiladi. */
  const location = useLocation();
  const freshlySubmitted = Boolean((location.state as { fresh?: boolean } | null)?.fresh);
  const [revealDismissed, setRevealDismissed] = useState(false);
  const [revealCourses, setRevealCourses] = useState<CatalogCourse[]>([]);
  const revealKey = savedAt ?? 'lokal-qoralama';

  useEffect(() => {
    if (!freshlySubmitted || revealedFor === revealKey) return;
    let cancelled = false;
    void loadCourseCatalog().then(bundle => {
      if (!cancelled) setRevealCourses(bundle.courses);
    });
    return () => {
      cancelled = true;
    };
  }, [freshlySubmitted, revealKey]);

  useEffect(() => {
    void loadMentors();
  }, [loadMentors]);

  if (historyLoading || !results || results.length === 0) {
    return <LoadingState label={t('Natijalar tayyorlanmoqda...')} />;
  }

  // Kartalar joriy katalogdan o'qiladi: administrator maosh yoki nomni
  // o'zgartirsa, saqlangan natijada eski son qolmaydi.
  const matches = results.map(m => ({ ...m, career: resolveCareer(m.career, careerCatalog) }));
  /** Bevosita savollar bilan o'lchangan kasblar — ro'yxat shulardan tuziladi.
   *  `directScore === null` dvigatel o'zi qo'yadi; maydon umuman bo'lmasa
   *  (eski natija) «o'lchangan» deb qoldiriladi, chunki yo'qligi dalil emas. */
  const measured = matches.filter(m => m.directScore !== null);
  const speculative = matches.filter(m => m.directScore === null);
  const evidenced = measured.slice(0, 8);
  const alsoMeasured = measured.slice(8);
  const near = speculative;
  const topCareer = matches[0];
  const strengths = topCareer.career.skills.slice(0, 5);
  const growth = topCareer.career.subjects
    .filter(s => s.importance === 'yuqori' || s.importance === "o'rta")
    .slice(0, 3);
  /**
   * Kasb katalogidagi HAQIQIY bog'lanishlar (`career_universities`). Avval bu
   * yerda faqat kategoriya so'zi dastur nomlaridan qidirilardi — natijada
   * «Tibbiyot» kartasiga ixtiyoriy texnikum tavsiya bo'lib chiqib qolardi.
   */
  // `Map` nomi lucide ikonasi bilan to'qnashgani uchun oddiy obyektdan foydalaniladi.
  const uniByName: Record<string, (typeof uniList)[number]> = {};
  for (const uni of uniList) uniByName[uni.name.trim().toLowerCase()] = uni;
  const catalogUnis = topCareer.career.universities
    .map(name => ({ name, uni: uniByName[name.trim().toLowerCase()] }))
    .slice(0, 4);
  const recommendedMentors = matchMentors(mentorItems, [topCareer.career.category, topCareer.career.title], 3);
  /**
   * Bosqichli ochilish ma'lumotlari. `useMemo` ishlatilmaydi: sahifada
   * shartli return bor, hook qoidasi buzilmasligi kerak.
   */
  const revealCareers = matches.slice(0, 3).map(m => ({
    title: m.career.title,
    score: m.score,
    category: m.career.category,
  }));
  /** Rasmiy bog'lanish + dastur nom mosligi + Qoraqalpoqiston ustuvorligi. */
  const revealUniversities = buildRevealUniversities(topCareer.career, uniList, uniLimit);
  /** Kasb katalogidagi `career_directions` — 8 xonali kod va Fan-1/Fan-2. */
  const careerDirections = directionCatalog
    ? directionsForCareer(directionCatalog.list, topCareer.career.slug)
    : [];
  const revealDirections = careerDirections.slice(0, 5);
  const revealMandatory = buildMandatorySubjects(revealUniversities);
  const revealSubjects: RevealSubject[] = topCareer.career.subjects
    .filter(s => s.importance === 'yuqori' || s.importance === "o'rta")
    .sort((a, b) => (a.importance === 'yuqori' ? 0 : 1) - (b.importance === 'yuqori' ? 0 : 1))
    .slice(0, 5)
    .map(s => ({
      name: s.name,
      importance: s.importance,
      requiredBy: revealUniversities.filter(entry =>
        (entry.uni?.admissionSubjects ?? []).some(subject => subject.trim().toLowerCase() === s.name.trim().toLowerCase()),
      ).length,
    }));
  const revealOpen = freshlySubmitted && revealedFor !== revealKey && !revealDismissed;
  const closeReveal = () => {
    revealedFor = revealKey;
    setRevealDismissed(true);
    if (freshlySubmitted) navigate(ROUTES.results, { replace: true, state: null });
  };
  /** Dvigatel dalillari — saralash `results`da saqlanmaydi, scoring'dan olinadi. */
  const scoredTop = scoring?.careers.find(c => c.slug === topCareer.career.slug);
  const confidenceStyles: Record<string, string> = {
    yuqori: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    "o'rtacha": 'bg-amber-50 text-amber-800 border-amber-200',
    past: 'bg-rose-50 text-rose-700 border-rose-200',
  };
  const confidenceLabel = scoring
    ? { yuqori: t('Yuqori'), "o'rtacha": t("O'rtacha"), past: t('Past') }[scoring.confidence.level]
    : '—';

  const nextSteps = [
    {
      icon: Sparkles,
      title: 'Kasbiy tahlilni oʻqing',
      note: 'Nega aynan shu kasb — javoblaringizdan hisoblangan izoh',
      to: ROUTES.aiAnalysis,
    },
    {
      icon: Map,
      title: "Yo'l xaritasini oching",
      note: growth.length
        ? t('Hal qiluvchi fanlar: {list}', { list: growth.map(g => t(g.name)).join(', ') })
        : t('Bosqichlar, muddat va vazifalar'),
      to: ROUTES.roadmap,
    },
    {
      icon: GraduationCap,
      title: 'Universitetlarni tanlang',
      note: catalogUnis.length > 0
        ? t('Kasb katalogida {count} ta OTM bog‘langan', { count: catalogUnis.length })
        : catalog
          ? t('{count} ta OTM katalogi — grant va kirish fanlari bilan', { count: uniList.length })
          : 'OTM katalogi — grant va kirish fanlari bilan',
      to: ROUTES.universities,
    },
    { icon: BookOpen, title: 'Kursga yoziling', note: "Bilimni amaliyotga aylantiring", to: ROUTES.courses },
  ];

  return (
    <div className="space-y-6">
      {revealOpen && (
        <ResultReveal
          careers={revealCareers}
          directions={revealDirections}
          universities={revealUniversities}
          subjects={revealSubjects}
          mandatorySubjects={revealMandatory}
          courses={revealCourses}
          leadTitle={topCareer.career.title}
          confidence={scoring?.confidence.level ?? null}
          answeredCount={scoring?.answeredCount ?? Object.keys(answers).length}
          onDone={closeReveal}
        />
      )}
      <div className="mx-auto w-full max-w-6xl space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-keleshek-purple-dark">
              <TrendingUp size={14} />
              {t('Test yakunlandi')}
            </span>
            <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-keleshek-ink sm:text-4xl">
              {t('Sizning test natijalaringiz')}
            </h1>
            <p className="mt-1.5 text-sm text-keleshek-muted">
              {scoring
                ? t('{count} ta javob asosida hisoblandi · RIASEC tipi: {code}.', {
                    count: scoring.answeredCount,
                    code: scoring.riasecCode.join(''),
                  })
                : t('{count} ta javob asosida hisoblandi.', { count: Object.keys(answers).length })}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => window.print()}
              className="btn-k flex items-center gap-2 rounded-2xl border border-keleshek-border bg-white px-4 py-2.5 text-sm font-semibold text-keleshek-ink hover:bg-keleshek-purple-glow"
            >
              <Download size={15} />
              {t('Natijani yuklab olish')}
            </button>
            <Link
              to={ROUTES.test}
              onClick={() => resetTest()}
              className="btn-primary flex items-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-semibold text-white"
            >
              <RefreshCw size={15} />
              {t('Testni qayta topshirish')}
            </Link>
          </div>
        </div>

        {scoring && scoring.notes.length > 0 && (
          <div className="flex items-start gap-3 rounded-4xl border border-amber-200 bg-amber-50 p-4">
            <TriangleAlert size={17} className="mt-0.5 shrink-0 text-amber-600" />
            <div className="text-sm text-amber-900">
              {scoring.notes.map(note => <p key={note}>{note}</p>)}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_0.95fr]">
          <div className="relative overflow-hidden rounded-4xl bg-keleshek-purple-deep p-7 text-white">
                        <div className="relative">
              <p className="text-xs font-semibold uppercase tracking-wider text-white">{t("Sizga eng mos yo'nalish")}</p>
              <div className="mt-3 flex flex-wrap items-end gap-x-4 gap-y-1">
                <p className="font-display text-3xl font-extrabold leading-tight">{t(topCareer.career.title)}</p>
                <span className="font-display text-4xl font-extrabold">{formatNumber(topCareer.score)}%</span>
              </div>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-white">
                {t(topCareer.career.longDescription)}
              </p>
              <div className="mt-5 flex flex-wrap gap-2 text-xs">
                <span className="rounded-full border border-white/25 bg-white/15 px-3 py-1.5">{t(topCareer.career.category)}</span>
                <span className="rounded-full border border-white/25 bg-white/15 px-3 py-1.5">
                  {t("{years} o'qish", { years: studyYearsLabel(topCareer.career.studyYears) })}
                </span>
                <span className="rounded-full border border-white/25 bg-white/15 px-3 py-1.5">
                  {t('Talab: {demand}', { demand: demandText(topCareer.career.demand) })}
                </span>
                {scoring && (
                  <span className="rounded-full border border-white/25 bg-white/15 px-3 py-1.5">{scoring.riasecCode.join('')}</span>
                )}
              </div>
              <Link
                to={`/kasblar/${topCareer.career.slug}`}
                className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-white px-4 py-2.5 text-sm font-bold text-keleshek-purple-dark transition-colors hover:bg-keleshek-purple-glow"
              >
                {t("Kasbni to'liq ko'rish")} <ArrowRight size={15} />
              </Link>
            </div>
          </div>

          <div className="clay clay-flat rounded-4xl bg-white p-6">
            <h2 className="font-display text-lg font-bold text-keleshek-ink">{t('RIASEC profilingiz')}</h2>
            <div className="mt-2 flex justify-center">
              <RadarChart axes={radar} size={310} />
            </div>
            {scoring && (
              <p className="mt-2 text-center text-xs text-keleshek-muted">
                {scoring.riasecCode.map(c => t(RIASEC_DOMAINS[c]?.nameUz ?? c)).join(', ')}
              </p>
            )}
          </div>
        </div>

        {scoring && (
          <div className="clay clay-flat rounded-4xl bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 font-display text-lg font-bold text-keleshek-ink">
                <ShieldCheck size={17} className="text-keleshek-purple-dark" />
                {t('Natija qanchalik ishonchli')}
              </h2>
              <span
                className={`rounded-full border px-3 py-1.5 text-xs font-bold ${confidenceStyles[scoring.confidence.level] ?? confidenceStyles.past}`}
              >
                {t('Ishonch: {level} · {score}/100', { level: confidenceLabel, score: scoring.confidence.score })}
              </span>
            </div>
            <ul className="mt-4 grid gap-2.5 sm:grid-cols-2">
              {scoring.confidence.reasons.map(reason => (
                <li key={reason} className="flex items-start gap-2 rounded-2xl border border-keleshek-border bg-keleshek-surface px-4 py-3 text-xs leading-relaxed text-keleshek-ink">
                  <Info size={13} className="mt-0.5 shrink-0 text-keleshek-purple-dark" />
                  {t(reason)}
                </li>
              ))}
            </ul>

            {scoring.contrast && scoring.contrast.gap >= 0 && (
              <div className="mt-4 rounded-3xl border border-keleshek-border p-4">
                <p className="flex items-center gap-2 text-sm font-semibold text-keleshek-ink">
                  <Scale size={15} className="text-keleshek-purple-dark" />
                  {t('{top} va {rival} o‘rtasidagi farq — {gap} ball', {
                    top: t(topCareer.career.title),
                    rival: t(scoring.contrast.name),
                    gap: scoring.contrast.gap,
                  })}
                </p>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-2xl border border-keleshek-border bg-keleshek-surface px-3.5 py-3">
                    <p className="text-xs font-bold uppercase tracking-wide text-keleshek-purple-dark">
                      {t('Faqat {name}ni kuchaytirgan javoblar', { name: t(topCareer.career.title) })}
                    </p>
                    <ul className="mt-1.5 space-y-1 text-xs leading-relaxed text-keleshek-muted">
                      {scoring.contrast.onlyForTop.length > 0
                        ? scoring.contrast.onlyForTop.map(item => <li key={item}>· {contrastLine(item, t)}</li>)
                        : <li>· {t('Farqlovchi javob topilmadi')}</li>}
                    </ul>
                  </div>
                  <div className="rounded-2xl border border-keleshek-border bg-keleshek-surface px-3.5 py-3">
                    <p className="text-xs font-bold uppercase tracking-wide text-keleshek-muted">
                      {t('Faqat {name}ni kuchaytirgan javoblar', { name: t(scoring.contrast.name) })}
                    </p>
                    <ul className="mt-1.5 space-y-1 text-xs leading-relaxed text-keleshek-muted">
                      {scoring.contrast.onlyForRival.length > 0
                        ? scoring.contrast.onlyForRival.map(item => <li key={item}>· {contrastLine(item, t)}</li>)
                        : <li>· {t('Farqlovchi javob topilmadi')}</li>}
                    </ul>
                  </div>
                </div>
              </div>
            )}

            {scoredTop && scoredTop.counterReasons.length > 0 && (
              <div className="mt-4 rounded-3xl border border-amber-200 bg-amber-50 p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-amber-800">
                  {t('Nega ehtiyot bo‘lish kerak')}
                </p>
                <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-amber-900">
                  {scoredTop.counterReasons.map(item => (
                    <li key={item} className="flex items-start gap-2">
                      <TriangleAlert size={12} className="mt-0.5 shrink-0" />
                      {t(item)}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        <div className="clay clay-flat rounded-4xl bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-lg font-bold text-keleshek-ink">
              {t('Sizga mos kasblar (Top {count})', { count: evidenced.length })}
            </h2>
            <Link to={ROUTES.careers} className="text-sm font-medium text-keleshek-purple-dark hover:underline">
              {t('Barcha kasblar')}
            </Link>
          </div>
          <div className="mt-5 space-y-3">
            {evidenced.map((match, i) => (
              <Link
                key={match.career.slug}
                to={`/kasblar/${match.career.slug}`}
                className="block rounded-3xl border border-keleshek-border bg-keleshek-surface p-4 transition-colors hover:border-keleshek-purple/40 hover:bg-keleshek-purple-glow"
              >
                <div className="flex items-center gap-4">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-keleshek-border bg-white font-display text-base font-extrabold tabular-nums text-keleshek-purple-dark">
                    {i + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-keleshek-ink">{t(match.career.title)}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-keleshek-muted">{t(match.matchReasons[0])}</p>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white">
                      <div
                        className="h-full rounded-full bg-keleshek-purple-dark"
                        style={{ width: `${match.score}%` }}
                      />
                    </div>
                  </div>
                  <span className="font-display text-xl font-bold text-keleshek-purple-dark">{formatNumber(match.score)}%</span>
                  <ArrowRight size={16} className="hidden shrink-0 text-keleshek-muted sm:block" />
                </div>
                {match.matchReasons.length > 1 && (
                  <ul className="mt-3 space-y-1 border-t border-keleshek-border pt-3">
                    {match.matchReasons.slice(1, 3).map(reason => (
                      <li key={reason} className="flex items-start gap-2 text-xs leading-relaxed text-keleshek-muted">
                        <Info size={13} className="mt-0.5 shrink-0 text-keleshek-purple-dark" />
                        {t(reason)}
                      </li>
                    ))}
                  </ul>
                )}
              </Link>
            ))}
          </div>

          {alsoMeasured.length > 0 && (
            <div className="mt-5">
              <p className="text-xs font-bold uppercase tracking-wider text-keleshek-muted">
                {t('Yana o‘lchangan kasblar')}
              </p>
              <ul className="mt-3 flex flex-wrap gap-2">
                {alsoMeasured.map(match => (
                  <li key={match.career.slug}>
                    <Link
                      to={`/kasblar/${match.career.slug}`}
                      className="block rounded-2xl border border-keleshek-border bg-keleshek-surface px-3 py-2 text-xs font-medium text-keleshek-ink transition-colors hover:border-keleshek-purple/40"
                    >
                      {t(match.career.title)} · {formatNumber(match.score)}%
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {near.length > 0 && (
            <div className="mt-6 border-t border-keleshek-border pt-5">
              <p className="text-xs font-bold uppercase tracking-wider text-keleshek-muted">
                {t('Umumiy profilingizga yaqin')}
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-keleshek-muted">
                {t('Bu kasblar bo‘yicha sizga alohida savol berilmagan — ular faqat umumiy profilingizdan hisoblandi.')}
              </p>
              <ul className="mt-3 flex flex-wrap gap-2">
                {near.slice(0, 8).map(match => (
                  <li key={match.career.slug}>
                    <Link
                      to={`/kasblar/${match.career.slug}`}
                      className="block rounded-2xl border border-keleshek-border bg-keleshek-surface px-3 py-2 text-xs font-medium text-keleshek-ink transition-colors hover:border-keleshek-purple/40"
                    >
                      {t(match.career.title)} · {formatNumber(match.score)}%
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="clay clay-flat rounded-4xl bg-white p-6">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-keleshek-muted">
              <Star size={14} className="text-amber-500" />
              {t('Kuchli tomonlaringiz')}
            </div>
            <ul className="mt-4 space-y-2.5">
              {strengths.map(s => (
                <li key={s.name} className="flex items-center gap-3 rounded-2xl border border-keleshek-border bg-keleshek-surface px-4 py-3">
                  <CheckCircle2 size={16} className="shrink-0 text-emerald-500" />
                  <span className="flex-1 text-sm text-keleshek-ink">{t(s.name)}</span>
                  <span className="text-xs font-bold text-keleshek-purple-dark">{formatNumber(s.level)}%</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="clay clay-flat rounded-4xl bg-white p-6">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-keleshek-muted">
              <Brain size={14} className="text-keleshek-purple-dark" />
              {t('Rivojlantirish tavsiyalari')}
            </div>
            <div className="mt-4 space-y-3">
              {growth.map(s => (
                <div key={s.name} className="rounded-2xl border border-keleshek-border bg-keleshek-surface px-4 py-3">
                  <p className="text-sm font-semibold text-keleshek-ink">{t(s.name)}</p>
                  <p className="mt-0.5 text-xs text-keleshek-muted">
                    {s.importance === 'yuqori'
                      ? t("Kasb uchun hal qiluvchi fan — chuqur o'rganing")
                      : t("Baza kerak — maktab dasturidan tashqari ishlang")}
                  </p>
                </div>
              ))}
              {(scoring?.weakDomains.length
                ? scoring.weakDomains.map(code => {
                    const d = RIASEC_DOMAINS[code];
                    return t('{name} omilini rivojlantiring — {keywords}.', {
                      name: t(d?.nameUz ?? code),
                      keywords: (d?.keywords ?? []).slice(0, 3).map(k => t(k)).join(', '),
                    });
                  })
                : (scoring?.improvements ?? []).map(item => t(item))
              ).map(text => (
                <div key={text} className="rounded-2xl border border-keleshek-border bg-keleshek-surface px-4 py-3">
                  <p className="text-xs leading-relaxed text-keleshek-muted">{text}</p>
                </div>
              ))}
            </div>
            <p className="mt-4 text-xs leading-relaxed text-keleshek-muted">
              {t('Tavsiyalar {career} kasbi talab qiladigan fanlar asosida tuzildi.', { career: t(topCareer.career.title) })}
            </p>
          </div>
        </div>

        <div className="clay clay-flat rounded-4xl bg-white p-6">
          <div>
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-keleshek-purple/20 bg-keleshek-purple-glow text-keleshek-purple-dark">
                <Brain size={18} />
              </span>
              <div>
                <p className="font-display text-sm font-bold text-keleshek-ink">{t('Keleshek AI tahlili')}</p>
                <p className="text-xs text-keleshek-muted">
                  {aiSource === 'gemini'
                    ? t('Gemini AI shaxsiylashtirilgan izoh berdi')
                    : aiSource === 'openai'
                      ? t('Ochiq AI shaxsiylashtirilgan izoh berdi')
                      : aiSource === 'rules'
                        ? t('Javoblaringiz asosidagi qoidali tahlil')
                        : t('AI xizmati ulanmagan')}
                </p>
              </div>
              {aiLoading && <Loader2 size={16} className="ml-auto animate-spin text-keleshek-purple-dark" />}
            </div>
            {aiAdvice ? (
              <>
                <p className="mt-4 max-w-3xl whitespace-pre-line text-sm leading-relaxed text-keleshek-ink">
                  {aiAdvice}
                </p>
                {aiNote && (
                  <p className="mt-3 rounded-2xl border border-keleshek-border bg-keleshek-surface px-3.5 py-2 text-xs leading-relaxed text-keleshek-muted">
                    {aiNote}
                  </p>
                )}
              </>
            ) : (
              <p className="mt-4 text-sm text-keleshek-muted">
                {aiLoading
                  ? t('Maslahat tayyorlanmoqda...')
                  : aiNote ?? t('AI maslahati hozircha mavjud emas.')}
              </p>
            )}
          </div>
        </div>

        <div>
          <h2 className="mb-4 font-display text-xl font-bold text-keleshek-ink">{t('Keyingi qadamlar')}</h2>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {nextSteps.map(step => (
              <Link key={step.title} to={step.to} className="clay group rounded-4xl bg-white p-5">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-keleshek-purple/20 bg-keleshek-purple-glow text-keleshek-purple-dark">
                  <step.icon size={19} />
                </span>
                <p className="mt-4 text-sm font-bold text-keleshek-ink">{t(step.title)}</p>
                <p className="mt-1 text-xs leading-relaxed text-keleshek-muted">{t(step.note)}</p>
                <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-keleshek-purple-dark">
                  {t("O'tish")} <ArrowRight size={13} className="transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            ))}
          </div>
        </div>

        <div className="clay clay-flat rounded-4xl bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-keleshek-muted">
              <BookOpen size={14} className="text-keleshek-purple-dark" />
              {t("Rasmiy o'qish yo'nalishlari")}
            </div>
          </div>
          {careerDirections.length > 0 ? (
            <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
              {careerDirections.slice(0, 6).map(dir => (
                <div key={dir.code} className="rounded-3xl border border-keleshek-border bg-keleshek-surface px-4 py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-xl border border-keleshek-purple/20 bg-keleshek-purple-glow px-2.5 py-1 font-mono text-xs font-bold tracking-wider text-keleshek-purple-dark">
                      {dir.code}
                    </span>
                    <p className="min-w-0 flex-1 text-sm font-semibold leading-snug text-keleshek-ink">
                      {t(dir.name)}
                    </p>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs font-semibold text-keleshek-ink">
                    <span className="rounded-full border border-keleshek-border bg-white px-2.5 py-1">
                      {t('Fan 1')}: {t(dir.fan1)}
                    </span>
                    <span className="rounded-full border border-keleshek-border bg-white px-2.5 py-1">
                      {t('Fan 2')}: {t(dir.fan2)}
                    </span>
                    <a
                      href={dir.sourceUrl}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="ml-auto py-1 text-keleshek-purple-dark underline-offset-2 hover:underline"
                    >
                      {dir.sourceYear ? t('Manba · {year}', { year: dir.sourceYear }) : t('Manba')}
                    </a>
                  </div>
                  {dir.note && (
                    <p className="mt-1.5 text-xs leading-relaxed text-keleshek-muted">{t(dir.note)}</p>
                  )}
                  <DirectionProviders
                    code={dir.code}
                    entry={directionProviders?.get(dir.code)}
                    queryReady={directionProviders !== null}
                    surface="raised"
                  />
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-4 rounded-3xl border border-dashed border-keleshek-border bg-keleshek-surface px-4 py-3 text-xs leading-relaxed text-keleshek-muted">
              {t("Bu kasb uchun rasmiy yo'nalish kodlari hali kiritilmagan.")}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="clay clay-flat rounded-4xl bg-white p-6">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-keleshek-muted">
              <GraduationCap size={14} className="text-keleshek-purple-dark" />
              {t("{category} yo'nalishidagi OTMlar", { category: t(topCareer.career.category) })}
            </div>
            <div className="mt-4 space-y-3">
              {revealUniversities.length > 0 ? (
                revealUniversities.map(entry => (
                  <div key={entry.name} className="rounded-3xl border border-keleshek-border bg-keleshek-surface px-4 py-3">
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-keleshek-purple/20 bg-keleshek-purple-glow font-display text-xs font-extrabold text-keleshek-purple-dark">
                        {entry.uni?.shortName ?? entry.name.slice(0, 3).toUpperCase()}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-keleshek-ink">{entry.name}</p>
                        <p className="mt-0.5 truncate text-xs text-keleshek-muted">
                          {entry.uni
                            ? `${entry.uni.city}${entry.uni.hasGrant ? t(' · grant bor') : ''}`
                            : t('Katalog bo‘limida topilmadi')}
                        </p>
                      </div>
                      {entry.local && (
                        <span className="shrink-0 rounded-full border border-keleshek-purple/20 bg-keleshek-purple-glow px-2.5 py-1 text-xs font-bold text-keleshek-purple-dark">
                          {t('Qoraqalpoqiston')}
                        </span>
                      )}
                      {entry.linked ? (
                        <span className="shrink-0 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                          {t('Kasb bilan bog‘langan')}
                        </span>
                      ) : (
                        <span className="shrink-0 text-xs font-semibold text-keleshek-muted">
                          {t('{count} mos dastur', { count: entry.programs.length })}
                        </span>
                      )}
                    </div>
                    {entry.programs.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5 pl-[3.75rem]">
                        {entry.programs.map(program => (
                          <span
                            key={program}
                            className="rounded-full border border-keleshek-border bg-keleshek-surface px-2.5 py-1 text-xs font-semibold text-keleshek-ink"
                          >
                            {program}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <p className="rounded-3xl border border-dashed border-keleshek-border bg-keleshek-surface px-4 py-3 text-xs leading-relaxed text-keleshek-muted">
                  {t('Bu kasb uchun hali birorta OTM bog‘lanmagan.')}
                </p>
              )}
            </div>
            {!entitlement.premium && revealUniversities.length >= uniLimit && (
              <p className="mt-3 flex items-start gap-2 rounded-3xl border border-dashed border-keleshek-border bg-keleshek-surface px-4 py-3 text-[13px] leading-relaxed text-keleshek-muted">
                <Lock size={14} className="mt-0.5 shrink-0 text-keleshek-purple-dark" />
                <span>
                  {t('Bu — bepul tarifdagi qisqa tanlov. Premiumda mos muassasalar roʻyxati kengayadi.')}{' '}
                  <Link to={ROUTES.pricing} className="font-semibold text-keleshek-purple-dark hover:underline">
                    {t('Tariflarni koʻrish')}
                  </Link>
                </span>
              </p>
            )}
            <Link
              to={ROUTES.universities}
              className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-keleshek-purple-dark hover:underline"
            >
              {t('Barcha universitetlar')} <ArrowRight size={14} />
            </Link>
          </div>

          <div className="clay clay-flat flex flex-col justify-between rounded-4xl bg-white p-6">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-keleshek-muted">
                <Users size={14} className="text-keleshek-purple-dark" />
                {t('Mentor bilan maslahat')}
              </div>
              <div className="mt-4 space-y-3">
                {recommendedMentors.length > 0 ? recommendedMentors.map(m => (
                  <div key={m.id} className="flex items-center gap-3 rounded-3xl border border-keleshek-border bg-keleshek-surface px-4 py-3">
                    {m.avatarUrl ? (
                      <img src={m.avatarUrl} alt={m.name} className="h-10 w-10 shrink-0 rounded-full object-cover" />
                    ) : (
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-keleshek-purple/20 bg-keleshek-purple-glow text-xs font-bold text-keleshek-purple-dark">
                        {mentorInitials(m.name) || '—'}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-keleshek-ink">{m.name}</p>
                      <p className="truncate text-xs text-keleshek-muted">
                        {m.specialty ?? m.headline ?? t("yo'nalish ko'rsatilmagan")} · {mentorRatingLabel(m)}
                      </p>
                    </div>
                    <Link to={ROUTES.mentors} className="text-xs font-semibold text-keleshek-purple-dark hover:underline">
                      {t("Ko'rish")}
                    </Link>
                  </div>
                )) : (
                  <p className="rounded-3xl border border-dashed border-keleshek-border bg-keleshek-surface px-4 py-3 text-xs leading-relaxed text-keleshek-muted">
                    {mentorNotice ?? t('Hozircha bu yo‘nalishda mentor profili yo‘q — AI Mentor darhol javob beradi.')}
                  </p>
                )}
              </div>
            </div>
            <div className="mt-5 flex items-center gap-4">
              <ProgressRing score={topCareer.score} size={72} strokeWidth={7} />
              <p className="text-sm leading-relaxed text-keleshek-muted">
                {t('Eng yuqori moslik {score}%.', { score: formatNumber(topCareer.score) })}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
