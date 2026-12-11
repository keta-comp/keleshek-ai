/**
 * AI tahlil sahifasi.
 *
 * Bu yerda faqat haqiqiy ma'lumot turadi: kasb testi dvigateli chiqargan
 * ballar, test javoblari asosidagi izohlar va (kalit sozlangan bo'lsa)
 * edge funksiya yozgan hisobot. Statistika ixtiro qilinmaydi — AI bo'lmasa
 * sahiba "ma'lumot yo'q" holatini ochiq ko'rsatadi.
 */
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Brain,
  Briefcase,
  Download,
  GraduationCap,
  Lightbulb,
  RefreshCw,
  Sparkles,
  Target,
  TrendingUp,
  Wallet,
  X,
} from 'lucide-react';
import RadarChart from '../components/RadarChart';
import { EmptyState, LoadingState } from '../components/shared/StateViews';
import { ROUTES } from '../config/routes';
import { RIASEC_DOMAINS } from '../data/assessmentBank';
import type { DomainCode } from '../data/assessmentBank';
import { useUniversityCatalog } from '../hooks/useUniversityCatalog';
import { formatDateTime } from '../i18n/format';
import { useT } from '../i18n/hooks';
import { reportRow, requestAi } from '../lib/ai';
import { getAiContext } from '../lib/aiPayload';
import { downloadAnalysisPdf } from '../lib/reportPdf';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { useAuthStore } from '../stores/authStore';
import { useTestStore } from '../stores/testStore';
import { salaryRangeLabel, studyYearsLabel } from '../lib/utils';

interface StoredReport {
  personality_type: string | null;
  personality_summary: string | null;
  strengths: string[] | null;
  weaknesses: string[] | null;
  learning_style: string | null;
  soft_skills: string[] | null;
  career_recommendations: { career: string; match_score: number; explanation: string }[] | null;
  recommended_universities: { name: string; program?: string; match_reason?: string }[] | null;
  recommended_subjects: string[] | null;
  recommended_exams: { name: string; score_required?: string; preparation_tips?: string[] }[] | null;
  generated_at: string | null;
  /** 'rules' — deterministik qoidalar; 'gemini'/'openai' — haqiqiy model. */
  generated_by?: string | null;
}

const DEMAND_LABEL: Record<string, string> = {
  yuqori: 'Talab yuqori',
  "o'rta": 'Talab o‘rta',
  past: 'Talab past',
};

function useAnalysis() {
  const user = useAuthStore(s => s.user);
  const { results, scoring, computeResults, loadLatest, loadBank } = useTestStore();
  const [report, setReport] = useState<StoredReport | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    (async () => {
      await loadBank();
      const local = computeResults();
      if ((!local || local.length === 0) && user && isSupabaseConfigured) {
        await loadLatest(user.id);
      }
      if (user && isSupabaseConfigured) {
        const { data } = await supabase
          .from('ai_career_reports')
          .select('*')
          .eq('user_id', user.id)
          .maybeSingle();
        if (alive && data) setReport(data as StoredReport);
      }
      if (alive) setLoading(false);
    })();
    return () => {
      alive = false;
    };
  }, [user, computeResults, loadLatest, loadBank]);

  return { report, setReport, loading, results: results ?? [], scoring };
}

export default function AIAnalysis() {
  const t = useT();
  const { report, setReport, loading, results, scoring } = useAnalysis();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const top = results[0];
  const donePct = scoring ? Math.round((scoring.completeness ?? 0) * 100) : 0;
  const isTestDone = Boolean(scoring && (scoring.completeness ?? 0) >= 0.8);

  const radar = useMemo(() => {
    const codes = Object.keys(RIASEC_DOMAINS) as DomainCode[];
    return codes.map(code => ({
      label: RIASEC_DOMAINS[code].nameUz,
      value: scoring?.domainScores?.[code] ?? 0,
    }));
  }, [scoring]);

  const catalog = useUniversityCatalog();

  const matchedUniversities = useMemo(() => {
    const names = top?.career.universities ?? [];
    if (names.length === 0) return [];
    const list = catalog?.list ?? [];
    return names
      .map(name => {
        const found = list.find(
          u => name.includes(u.shortName) || u.name.includes(name.split(' ')[0]),
        );
        return {
          name,
          city: found?.city ?? null,
          programs: found?.programCount ?? null,
          fromDb: found?.programsFromDb ?? false,
        };
      })
      .slice(0, 4);
  }, [top, catalog]);

  async function refreshReport() {
    setBusy(true);
    setNotice(null);
    const ctx = getAiContext();
    if (!ctx.hasResult) {
      setNotice(
        t(
          'Kasb testi yakunlanmagan ({answered}/{total} savol) — hisobot yozilmadi. Yakunlanmagan javoblar asosidagi ball natija emas, shuning uchun uni serverga saqlamaymiz.',
          { answered: ctx.report.answeredCount ?? 0, total: ctx.report.totalQuestions ?? 0 },
        ),
      );
      setBusy(false);
      return;
    }
    const res = await requestAi({
      action: 'generate_report',
      topCareers: ctx.topCareers,
      answers: ctx.answers,
      report: ctx.report,
    });
    if (res.report) {
      const next: StoredReport = { ...(res.report as unknown as StoredReport), generated_by: res.source ?? 'rules' };
      setReport(next);
      const userId = useAuthStore.getState().user?.id;
      if (userId && isSupabaseConfigured) {
        const { error } = await supabase
          .from('ai_career_reports')
          .upsert(
            { ...reportRow(res.report, res.source), user_id: userId, generated_at: new Date().toISOString() },
            { onConflict: 'user_id' },
          );
        if (error) setNotice(t('Hisobot tayyor, lekin serverga yozib bo‘lmadi: {message}', { message: error.message }));
      }
      if (!res.configured) {
        setNotice(t('AI kaliti sozlanmagan — ko‘rsatilgan tahlil to‘g‘ridan-to‘g‘ri test javoblaringizdan hisoblandi.'));
      }
    } else {
      setNotice(res.message ?? t('AI hisobot qaytarmadi.'));
    }
    setBusy(false);
  }

  async function downloadReport() {
    if (!top || !scoring) return;
    const userName = useAuthStore.getState().profile?.full_name ?? null;
    const labels = {
      brand: 'Keleshek AI',
      docTitle: t('Kasb tahlili hisoboti'),
      preparedFor: t('Foydalanuvchi'),
      engineLine: t('Dvigatel versiyasi'),
      answeredLine: t('Javob berilgan savollar'),
      matchCaption: t("Eng mos yo'nalish"),
      whyTitle: t('Moslik asoslari'),
      riasecTitle: t('RIASEC profilingiz'),
      careersTitle: t("Keyingi yo'nalishlar"),
      strengthsTitle: t('Kuchli tomonlaringiz'),
      improvementsTitle: t('Rivojlanish nuqtalari'),
      factsTitle: t('Kasb kartasi'),
      salaryLabel: t("Maosh oralig'i"),
      demandLabel: t('Bozordagi talab'),
      subjectsLabel: t('Kasb uchun muhim fanlar'),
      universitiesTitle: t('Tavsiya etilgan OTMlar'),
      aiTitle: t('AI hisoboti'),
      aiPersonalityLabel: t('Shaxsiyat tipi'),
      aiStrengthsLabel: t('Kuchli tomonlaringiz'),
      aiWeaknessesLabel: t("Rivojlanish kerak bo'lgan jihatlar"),
      aiSoftSkillsLabel: t('Qobiliyatlar'),
      aiLearningStyleLabel: t("O'rganish usuli"),
      aiSubjectsLabel: t('Tavsiya etilgan fanlar'),
      aiExamsLabel: t('Tavsiya etilgan imtihonlar'),
      disclaimer: t(
        'Bu hisobot test javoblaringiz asosida avtomatik tuzildi va maslahat xarakteriga ega. Rasmiy qabul shartlarini universitetlardan tekshiring.',
      ),
      footerSite: 'keleshek-ai.uz',
    };
    try {
      await downloadAnalysisPdf({
        userName,
        generatedAtLabel: formatDateTime(new Date().toISOString()),
        engineVersion: scoring.engineVersion ?? null,
        answeredCount: scoring.answeredCount,
        totalQuestions: scoring.totalQuestions,
        isTestDone,
        incompleteWarning: isTestDone
          ? null
          : t(
              "Quyidagilar kasb katalogidagi ma'lumotlar — javoblaringiz yetarli bo'lmagani uchun bularni sizga mos deb da'vo qilmaymiz.",
            ),
        riasec: radar.map(d => ({ label: d.label, score: d.value })),
        careers: results.map(r => ({
          title: t(r.career.title),
          score: r.score,
          category: t(r.career.category),
          reasons: r.matchReasons,
        })),
        strengths: scoring.strengths.map(s => t(s)),
        improvements: scoring.improvements.map(s => t(s)),
        topSalary: salaryRangeLabel(top.career.salary),
        topDemand: DEMAND_LABEL[top.career.demand]
          ? t(DEMAND_LABEL[top.career.demand])
          : t(top.career.demand),
        topSubjects: top.career.subjects.map(s => `${t(s.name)} · ${t(s.importance)}`),
        universities: matchedUniversities.map(u => ({
          name: u.name,
          note:
            [
              u.city,
              u.programs
                ? u.fromDb
                  ? t('{n} dastur', { n: u.programs })
                  : t('{n} dastur (statik katalog)', { n: u.programs })
                : null,
            ]
              .filter(Boolean)
              .join(' · ') || null,
        })),
        ai: report
          ? {
              sourceLabel:
                report.generated_by === 'gemini'
                  ? t('Gemini AI shaxsiylashtirilgan izoh berdi')
                  : report.generated_by && report.generated_by !== 'rules'
                    ? t('AI modeli hisobot yozdi')
                    : t('Javoblaringiz asosidagi qoidali tahlil'),
              personalityType: report.personality_type || t('Tip aniqlanmagan'),
              personalitySummary: report.personality_summary,
              strengths: report.strengths ?? [],
              weaknesses: report.weaknesses ?? [],
              softSkills: report.soft_skills ?? [],
              learningStyle: report.learning_style,
              subjects: report.recommended_subjects ?? [],
              exams: (report.recommended_exams ?? []).map(e => ({
                name: e.name,
                scoreRequired: e.score_required,
              })),
            }
          : null,
        labels,
      });
    } catch {
      setNotice(t('Xatolik yuz berdi'));
    }
  }

  if (loading) {
    return (
      <div className="min-h-[50vh]">
        <LoadingState label={t('Tahlil tayyorlanmoqda...')} />
      </div>
    );
  }

  if (!top || !scoring) {
    return (
      <EmptyState
        icon={Sparkles}
        title={t('Uchun tahlil hali mavjud emas')}
        description={t("Bu sahifa kasb testi javoblaringizdan tuziladi. Testni yakunlaganingizda RIASEC profilingiz va mos kasblar shu yerda paydo bo'ladi.")}
        action={{ label: t('Kasb testini boshlash'), to: ROUTES.test }}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-keleshek-purple-dark">
            <Sparkles size={14} />
            {t('Javoblardan hisoblangan tahlil')}
          </span>
          <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-keleshek-ink">
            {isTestDone
              ? t("Eng mos yo'nalish: {career}", { career: t(top.career.title) })
              : t("Katalogdagi yo'nalish: {career}", { career: t(top.career.title) })}
          </h1>
          <p className="mt-1.5 text-sm text-keleshek-muted">
            {t('{answered}/{total} savolga javob berdingiz · dvigatel versiyasi {version}', {
              answered: scoring.answeredCount,
              total: scoring.totalQuestions,
              version: scoring.engineVersion,
            })}
          </p>
          {!isTestDone && (
            <Link
              to={ROUTES.test}
              className="mt-1.5 inline-flex items-center gap-1.5 text-sm font-semibold text-amber-800 underline decoration-amber-400 underline-offset-2"
            >
              <AlertTriangle size={13} /> {t('Testning {pct}% i tugadi — quyidagilar taxmin, natija emas', { pct: donePct })}
            </Link>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void downloadReport()}
            className="btn-k flex items-center gap-2 rounded-2xl border border-keleshek-border bg-white px-4 py-3 text-sm font-semibold text-keleshek-ink"
          >
            <Download size={15} /> {t('Yuklab olish')}
          </button>
          <button
            type="button"
            onClick={() => void refreshReport()}
            disabled={busy}
            className="btn-k btn-primary flex items-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold text-white disabled:opacity-60"
          >
            <RefreshCw size={15} className={busy ? 'animate-spin' : ''} />
            {busy ? t('Yangilanmoqda...') : report ? t('AI hisobotni yangilash') : t('AI hisobotini olish')}
          </button>
        </div>
      </div>

      {notice && (
        <div className="flex items-start gap-3 rounded-3xl border border-amber-200 bg-amber-50 px-5 py-3.5">
          <AlertTriangle size={16} className="mt-0.5 shrink-0 text-amber-600" />
          <p className="flex-1 text-sm text-amber-900">{notice}</p>
          <button type="button" onClick={() => setNotice(null)} aria-label={t('Yopish')} className="text-amber-800">
            <X size={15} />
          </button>
        </div>
      )}

      {scoring.notes.length > 0 && (
        <div className="glass rounded-3xl bg-white/70 px-5 py-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-keleshek-muted">
            {t('Natiyaga oid eslatmalar')}
          </p>
          <ul className="mt-2 space-y-1.5 text-sm text-keleshek-ink">
            {scoring.notes.map(n => (
              <li key={n} className="flex gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-keleshek-purple" />
                {n}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-[1fr_0.85fr]">
        <div className="clay relative overflow-hidden rounded-5xl bg-gradient-to-br from-keleshek-purple-dark to-keleshek-purple-deep p-7 text-white">
          <div className="halo pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-white/[0.12] blur-3xl" />
          <div className="relative">
            <div className="flex items-end gap-5">
              <p className="font-display text-7xl font-extrabold leading-none">{top.score}%</p>
              <div className="pb-2">
                <p className="text-xs uppercase tracking-wider text-white/95">{t('moslik')}</p>
                <p className="font-display text-2xl font-bold">{t(top.career.title)}</p>
              </div>
            </div>
            <div className="mt-6 h-2 overflow-hidden rounded-full bg-white/25">
              <div className="h-full rounded-full bg-white" style={{ width: `${top.score}%` }} />
            </div>
            <p className="mt-6 max-w-md text-sm leading-relaxed text-white/85">
              {isTestDone
                ? (report?.personality_summary ?? top.matchReasons[0] ?? t(top.career.description))
                : t('Siz {n} ta savolga javob bergansiz — bu yetarli emas, shuning uchun moslik bali hisoblanmagan. Roʻyxat kasb katalogidan olindi.', { n: scoring?.answeredCount ?? 0 })}
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              {(scoring.strengths.length ? scoring.strengths : [top.career.category]).slice(0, 4).map(s => (
                <span key={s} className="rounded-full bg-white/15 px-3 py-1.5 text-xs font-medium text-white">
                  {t(s)}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="glass rounded-5xl bg-white/70 p-6">
          <h2 className="font-display text-lg font-bold text-keleshek-ink">{t('RIASEC profilingiz')}</h2>
          <p className="mt-1 text-xs text-keleshek-muted">
            {t('Ballar 0–100 oraliqda — javob berilgan savollardan hisoblanadi; kam javobda past ko‘rsatkichlar o‘lchov yetishmasligidan bo‘lishi mumkin.')}
          </p>
          <div className="mt-2 flex justify-center">
            <RadarChart axes={radar} size={330} />
          </div>
        </div>
      </div>

      <div>
        <h2 className="mb-1 font-display text-xl font-bold text-keleshek-ink">
          {isTestDone
            ? t('Nega aynan {career}?', { career: t(top.career.title) })
            : t('{career} haqida', { career: t(top.career.title) })}
        </h2>
        {!isTestDone && (
          <p className="mb-4 max-w-2xl text-sm leading-relaxed text-amber-800">
            {t('Quyidagilar kasb katalogidagi maʼlumotlar — javoblaringiz yetarli boʻlmagani uchun bularni sizga mos deb daʼvo qilmaymiz.')}
          </p>
        )}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {top.matchReasons.map((reason, i) => {
            const Icon = [Brain, Target, Lightbulb][i % 3];
            const headline = reason.split('.')[0];
            return (
              <div key={reason} className="clay rounded-4xl bg-white p-5">
                <span className="clay-icon flex h-11 w-11 items-center justify-center rounded-2xl bg-keleshek-purple-glow text-keleshek-purple-dark">
                  <Icon size={19} />
                </span>
                <p className="mt-4 text-sm font-bold text-keleshek-ink">
                  {i + 1}. {headline}
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-keleshek-muted">{reason}</p>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <div className="clay rounded-5xl bg-white p-6">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-keleshek-muted">
            <Briefcase size={14} className="text-keleshek-purple" />
            {t("Keyingi yo'nalishlar")}
          </div>
          <div className="mt-4 space-y-3">
            {results.slice(1, 4).map(c => (
              <Link
                key={c.career.slug}
                to={`${ROUTES.careers}/${c.career.slug}`}
                className="flex items-center gap-4 rounded-3xl bg-keleshek-surface p-4 transition hover:bg-keleshek-purple-glow"
              >
                <div className="flex-1">
                  <p className="text-sm font-semibold text-keleshek-ink">{t(c.career.title)}</p>
                  <p className="mt-0.5 text-xs text-keleshek-muted">{t(c.matchReasons[0] ?? c.career.category)}</p>
                </div>
                <div className="text-right">
                  <p className="font-display text-lg font-bold text-keleshek-purple-dark">{c.score}%</p>
                  <div className="mt-1 h-1.5 w-20 overflow-hidden rounded-full bg-white">
                    <div className="h-full rounded-full bg-keleshek-purple" style={{ width: `${c.score}%` }} />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>

        <div className="glass rounded-5xl bg-white/70 p-6">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-keleshek-muted">
            <TrendingUp size={14} className="text-keleshek-purple" />
            {t('Kasb kartasi')}
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded-3xl bg-white p-4 shadow-depth-sm">
              <p className="text-xs text-keleshek-muted">{t('Maosh oralig‘i')}</p>
              <p className="mt-1 font-display text-lg font-extrabold text-keleshek-ink">
                {salaryRangeLabel(top.career.salary)}
              </p>
              <p className="mt-1 flex items-center gap-1 text-[12.5px] text-keleshek-muted">
                <Wallet size={11} /> {t('kasb bazasidagi ko‘rsatkich')}
              </p>
            </div>
            <div className="rounded-3xl bg-white p-4 shadow-depth-sm">
              <p className="text-xs text-keleshek-muted">{t('Bozordagi talab')}</p>
              <p className="mt-1 font-display text-lg font-extrabold text-keleshek-ink">
                {DEMAND_LABEL[top.career.demand]
                  ? t(DEMAND_LABEL[top.career.demand])
                  : t(top.career.demand)}
              </p>
              <p className="mt-1 text-[12.5px] text-keleshek-muted">
                {t('O‘qish muddati: {years} · {level}', {
                  years: studyYearsLabel(top.career.studyYears),
                  level: t(top.career.educationLevel),
                })}
              </p>
            </div>
          </div>
          <div className="mt-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-keleshek-muted">
              {t('Kasb uchun muhim fanlar')}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {top.career.subjects.map(s => (
                <span
                  key={s.name}
                  className="rounded-full border border-keleshek-border bg-white px-3 py-1.5 text-xs font-medium text-keleshek-ink"
                >
                  {t(s.name)} · {t(s.importance)}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.1fr_0.9fr]">
        <div className="clay rounded-5xl bg-white p-6">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-keleshek-muted">
            <GraduationCap size={14} className="text-keleshek-purple" />
            {t('Tavsiya etilgan OTMlar')}
          </div>
          {matchedUniversities.length === 0 ? (
            <p className="mt-4 text-sm text-keleshek-muted">
              {t('Bu kasb uchun bazada universitet ro‘yxati bog‘lanmagan.')}
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {matchedUniversities.map(u => (
                <div key={u.name} className="flex items-center gap-4 rounded-3xl bg-keleshek-surface p-4">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white font-display text-sm font-extrabold text-keleshek-purple-dark shadow-depth-sm">
                    {u.name
                      .split(' ')
                      .filter(w => w.length > 2)
                      .map(w => w[0])
                      .join('')
                      .slice(0, 4) || t('OTM')}
                  </span>
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-keleshek-ink">{u.name}</p>
                    <p className="mt-0.5 text-xs text-keleshek-muted">
                      {[
                        u.city,
                        u.programs
                          ? u.fromDb
                            ? t('{n} dastur', { n: u.programs })
                            : t('{n} dastur (statik katalog)', { n: u.programs })
                          : null,
                      ]
                        .filter(Boolean)
                        .join(' · ') || t('Baza maʼlumoti cheklangan')}
                    </p>
                  </div>
                  <Link to={ROUTES.universities} className="text-xs font-semibold text-keleshek-purple-dark hover:underline">
                    {t('Batafsil')}
                  </Link>
                </div>
              ))}
            </div>
          )}
          <p className="mt-4 text-xs leading-relaxed text-keleshek-muted">
            {t("Ro'yxat kasb bazasidagi bog'lanishlardan olingan. Kirish ballari va grantlar hali teksharilmagan — rasmiy manbalardan tasdiqlang.")}
          </p>
        </div>

        <div className="glass rounded-5xl bg-white/70 p-6">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-keleshek-muted">
            <BookOpen size={14} className="text-keleshek-purple" />
            {report?.generated_by && report.generated_by !== 'rules'
              ? t('AI hisoboti')
              : t('Javoblaringiz asosidagi qoidali tahlil')}
          </div>
          {report ? (
            <div className="mt-3 space-y-3 text-sm text-keleshek-ink">
              <p className="font-display text-base font-bold">{report.personality_type || t('Tip aniqlanmagan')}</p>
              {report.learning_style && (
                <p className="text-xs text-keleshek-muted">{t('O‘rganish usuli: {style}', { style: report.learning_style })}</p>
              )}
              {(report.soft_skills ?? []).length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {(report.soft_skills ?? []).map(s => (
                    <span key={s} className="rounded-full bg-white px-3 py-1.5 text-xs shadow-depth-sm">
                      {s}
                    </span>
                  ))}
                </div>
              )}
              {(report.recommended_subjects ?? []).length > 0 && (
                <p className="text-xs leading-relaxed text-keleshek-muted">
                  {t('Tavsiya etilgan fanlar: {subjects}', { subjects: (report.recommended_subjects ?? []).join(', ') })}
                </p>
              )}
              {(report.recommended_exams ?? []).length > 0 && (
                <ul className="space-y-1.5">
                  {(report.recommended_exams ?? []).map(e => (
                    <li key={e.name} className="text-xs text-keleshek-ink">
                      {e.name}
                      {e.score_required ? ` — ${e.score_required}` : ''}
                    </li>
                  ))}
                </ul>
              )}
              <p className="text-[12.5px] text-keleshek-muted">
                {t('Hisobot yaratilgan: {date}', { date: formatDateTime(report.generated_at) })}
              </p>
            </div>
          ) : (
            <p className="mt-3 text-sm leading-relaxed text-keleshek-muted">
              {t('Hali AI hisoboti yaratilmagan. «AI hisobotini olish» tugmasi test natijangizni haqiqiy ma\'lumot sifatida yuboradi; kalit sozlanmagan bo\'lsa, sahifa buni yashirmaydi va javoblaringizdan hisoblangan qoidali tahlilni ko\'rsatadi.')}
            </p>
          )}
        </div>
      </div>

      <div className="clay relative overflow-hidden rounded-5xl bg-white p-6">
        <div className="halo pointer-events-none absolute -left-10 -bottom-14 h-40 w-40 rounded-full bg-keleshek-purple/20 blur-3xl" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-keleshek-ink">{t('Xulosa haqiqiy rejaga aylansin')}</h2>
            <p className="mt-1 text-sm text-keleshek-muted">
              {t("Mentor bilan muhokama qiling yoki yo'l xaritasidagi bosqichlarni ko'ring.")}
            </p>
          </div>
          <div className="flex gap-2">
            <Link
              to={ROUTES.mentor}
              className="btn-k flex items-center justify-center gap-2 rounded-2xl border border-keleshek-border bg-white px-4 py-3 text-sm font-semibold text-keleshek-ink"
            >
              <Sparkles size={15} /> {t('Mentor bilan')}
            </Link>
            <Link
              to={ROUTES.roadmap}
              className="btn-primary flex items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-semibold text-white"
            >
              {t("Yo'l xaritasiga o'tish")} <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
