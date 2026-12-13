import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertCircle, ArrowLeft, ArrowRight, CheckCircle2, Clock, CloudOff, Database,
  Loader2, RefreshCw, Save, Target, TriangleAlert,
} from 'lucide-react';
import { useTestStore } from '../stores/testStore';
import { bankProvenance } from '../lib/assessmentSource';
import { hiddenQuestionCount, visibleQuestions } from '../lib/adaptiveBank';
import { BANK_CATEGORIES } from '../lib/assessmentBankMapper';
import type { AnswerMap } from '../lib/assessmentScoring';
import type { QuestionDef, QuestionCategory } from '../data/assessmentBank';
import { CATEGORY_LABELS } from '../data/assessmentBank';
import { useAuthStore } from '../stores/authStore';
import { ROUTES } from '../config/routes';
import { formatNumber } from '../i18n';
import { useT } from '../i18n/hooks';
import { cn } from '../lib/utils';

/* Bo'limlar ro'yxati bank bilan bir manbadan keladi — sahifada alohida
   nusxa saqlansa, yangi bo'lim qo'shilganda test uni ko'rsatmay qolardi. */
const SECTIONS = BANK_CATEGORIES;

const SECTION_LABELS: Record<QuestionCategory, string> = CATEGORY_LABELS;

function answered(answers: AnswerMap, code: string): boolean {
  const value = answers[code];
  if (value === undefined) return false;
  if (Array.isArray(value)) return value.length > 0;
  return Number.isFinite(value);
}

export default function Test() {
  const t = useT();
  const navigate = useNavigate();
  const {
    index, answers, setAnswer, nextStep, prevStep, goToStep, finish,
    resetTest, sync, syncError, setUser, hasProgress,
    questions, bankSource, bankNotice, syncNotice, loadBank,
  } = useTestStore();
  const { user, profile, initialized } = useAuthStore();
  const [askingRestart, setAskingRestart] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (initialized && user && profile && profile.role !== 'student') {
      navigate(ROUTES.dashboard);
    }
  }, [initialized, user, profile, navigate]);

  useEffect(() => {
    setUser(user?.id ?? null);
  }, [user, setUser]);

  // Bank bazadan keladi; kelmasa statik fayl ishlatiladi va sahifa buni yozadi.
  useEffect(() => {
    void loadBank();
  }, [loadBank]);

  /** Shoxlanish: javoblarga qarab ochiladigan ro'yxat — indeks shu bo'yicha yuradi. */
  const shown = useMemo(() => visibleQuestions(questions, answers), [questions, answers]);
  const baseTotal = useMemo(() => questions.filter(q => !q.followUp?.length).length, [questions]);
  const branchTotal = questions.length - baseTotal;
  const pendingBranches = useMemo(() => hiddenQuestionCount(questions, answers), [questions, answers]);
  const total = shown.length;
  const question = shown[Math.min(index, total - 1)];
  const answeredCount = useMemo(
    () => shown.filter(q => answered(answers, q.code)).length,
    [shown, answers],
  );
  const percent = Math.round((answeredCount / Math.max(total, 1)) * 100);
  const isLast = index === total - 1;
  const missingRequired = useMemo(
    () => shown.filter(q => q.isRequired && !answered(answers, q.code)).length,
    [shown, answers],
  );

  const current = question ? answers[question.code] : undefined;
  const selected = Array.isArray(current) ? current : [];
  const sliderValue = typeof current === 'number' ? current : undefined;
  const isAnswered = question ? answered(answers, question.code) : false;

  const handleSelect = (optionKey: string) => {
    if (!question) return;
    if (question.type !== 'multi_select') {
      setAnswer(question.code, [optionKey]);
      return;
    }
    const max = question.maxSelect ?? question.options.length;
    if (selected.includes(optionKey)) {
      setAnswer(question.code, selected.filter(k => k !== optionKey));
    } else if (selected.length < max) {
      setAnswer(question.code, [...selected, optionKey]);
    } else {
      setNotice(t('Bu savolda ko‘pi bilan {max} ta variant tanlanadi.', { max }));
      setTimeout(() => setNotice(null), 2600);
    }
  };

  const handleNext = async () => {
    if (!question) return;
    if (question.isRequired && !isAnswered) {
      setNotice(t('Bu savolga javob berying — javobsiz davom etib bo‘lmaydi.'));
      setTimeout(() => setNotice(null), 2600);
      return;
    }
    if (!isLast) {
      nextStep();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const outcome = await finish();
    if (!outcome.saved && !outcome.local) {
      setNotice(outcome.message ?? t('Natija serverga saqlanmadi'));
      return;
    }
    // `fresh` — natijalar sahifasidagi bosqichli animatsiya faqat shu
    // topshirishdan keyin o'ynaydi, orqaga qaytilganda emas.
    navigate(ROUTES.results, { state: { fresh: true } });
  };

  const handleSkip = () => {
    if (!question || question.isRequired) return;
    nextStep();
  };

  /* Butun testni o'tkazib yuborish: javoblar store'da qoladi, foydalanuvchi
     dashboardga kiradi va keyin istalgan payt davom ettira oladi. */
  const leaveToDashboard = () => {
    navigate(user ? ROUTES.dashboard : `${ROUTES.auth}?redirect=${ROUTES.dashboard}`);
  };

  if (!question) return null;

  const radius = 52;
  const circumference = radius * 2 * Math.PI;
  const sectionIndex = SECTIONS.indexOf(question.category);

  return (
    <div className="space-y-6">
      <div className="mx-auto w-full max-w-6xl">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-keleshek-purple-dark">
              <Target size={14} />
              {t('Kasb testi')}
            </span>
            <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-keleshek-ink">
              {t('{total} ta savol orqali o‘z profilingizni aniqlang', { total: baseTotal })}
            </h1>
            <p className="mt-1.5 text-sm text-keleshek-muted">
              {t("Holland (RIASEC) modeliga asoslangan strukturali baholash — javoblaringiz ballga bevosita ta'sir qiladi.")}
            </p>
            {branchTotal > 0 && (
              <p className="mt-1 text-sm text-keleshek-muted">
                {t('Test adaptiv: javoblaringizga qarab {n} ta shox savoldan sizga tegishlilari ochiladi.', {
                  n: branchTotal,
                })}
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs text-keleshek-muted">
            <span className="flex items-center gap-1.5">
              <Clock size={14} />
              {t('Taxminiy vaqt: 12–15 daqiqa')}
            </span>
            <SyncBadge sync={sync} offline={Boolean(syncError)} />
            <button
              onClick={leaveToDashboard}
              title={t('Javoblaringiz saqlanadi — istalgan payt qaytib davom ettirishingiz mumkin.')}
              className="flex items-center gap-1.5 rounded-2xl border border-keleshek-border bg-white px-3.5 py-2 text-xs font-semibold text-keleshek-ink transition-all hover:border-keleshek-purple hover:text-keleshek-purple-dark"
            >
              <ArrowRight size={14} />
              {t('Testni o‘tkazib yuborish')}
            </button>
          </div>
        </div>

        <div className="mt-4 space-y-2">
          <p className="flex items-start gap-2 rounded-2xl border border-keleshek-border bg-keleshek-surface px-4 py-3 text-xs leading-relaxed text-keleshek-muted">
            <Database size={14} className="mt-0.5 shrink-0" />
            {bankProvenance({ questions, source: bankSource, notice: bankNotice })}
          </p>
          {syncNotice && (
            <p className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-800">
              <TriangleAlert size={14} className="mt-0.5 shrink-0" />
              {syncNotice}
            </p>
          )}
        </div>

        {askingRestart && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-4xl border border-keleshek-border bg-white p-4">
            <p className="text-sm text-keleshek-ink">
              {t('Testni boshidan boshlaysizmi? Javoblaringiz o‘chiriladi.')}
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setAskingRestart(false)}
                className="rounded-2xl border border-keleshek-border px-4 py-2 text-sm font-semibold text-keleshek-ink hover:bg-keleshek-surface"
              >
                {t('Bekor qilish')}
              </button>
              <button
                onClick={() => {
                  resetTest();
                  setAskingRestart(false);
                }}
                className="flex items-center gap-2 rounded-2xl bg-red-500 px-4 py-2 text-sm font-semibold text-white hover:bg-red-600"
              >
                <RefreshCw size={14} />
                {t('Boshidan')}
              </button>
            </div>
          </div>
        )}

        <div className="mt-5 flex gap-2 overflow-x-auto pb-1">
          {SECTIONS.map((section, i) => {
            const items = shown.filter(q => q.category === section);
            const done = items.filter(q => answered(answers, q.code)).length;
            const active = section === question.category;
            const complete = items.length > 0 && done === items.length;
            const firstIndex = shown.findIndex(q => q.category === section);
            return (
              <button
                key={section}
                onClick={() => goToStep(firstIndex)}
                disabled={items.length === 0}
                className={cn(
                  'flex min-w-fit items-center gap-2 rounded-2xl border px-4 py-2.5 text-sm font-medium transition-all',
                  active
                    ? 'border-keleshek-purple bg-white text-keleshek-purple-dark shadow-depth-sm'
                    : complete
                      ? 'border-emerald-200 bg-white/70 text-keleshek-ink'
                      : 'border-keleshek-border bg-white/50 text-keleshek-muted',
                  items.length === 0 && 'opacity-50',
                )}
              >
                {complete && !active
                  ? <CheckCircle2 size={15} className="text-emerald-500" />
                  : <span className="text-xs font-bold">{i + 1}</span>}
                {t(SECTION_LABELS[section])}
                <span className="text-xs text-keleshek-muted">{done}/{items.length}</span>
              </button>
            );
          })}
          {hasProgress() && (
            <button
              onClick={() => setAskingRestart(v => !v)}
              className="ml-auto flex min-w-fit items-center gap-2 rounded-2xl border border-keleshek-border px-4 py-2.5 text-sm font-medium text-keleshek-muted hover:border-red-200 hover:text-red-600"
            >
              <RefreshCw size={14} />
              {t('Boshidan')}
            </button>
          )}
        </div>

        <div className="mt-6 grid gap-5 lg:grid-cols-[1fr_290px]">
          <div className="clay rounded-5xl bg-white p-6 sm:p-7">
            <AnimatePresence mode="wait">
              <motion.div
                key={question.code}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.25 }}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-block rounded-full bg-keleshek-purple-glow px-3 py-1 text-xs font-semibold text-keleshek-purple-dark">
                    {t(SECTION_LABELS[question.category])}
                  </span>
                  <span className="text-xs font-medium text-keleshek-muted">
                    {t('{current} / {total}', { current: index + 1, total })}
                  </span>
                  {!question.isRequired && (
                    <span className="rounded-full bg-keleshek-surface px-3 py-1 text-xs text-keleshek-muted">
                      {t('Ixtiyoriy')}
                    </span>
                  )}
                  <span className="ml-auto font-mono text-[12.5px] text-keleshek-muted">{question.code}</span>
                </div>

                <h2 className="mt-3 font-display text-2xl font-bold leading-snug text-keleshek-ink">
                  {t(question.text)}
                </h2>
                {question.help && (
                  <p className="mt-1.5 flex items-start gap-2 text-sm text-keleshek-muted">
                    <AlertCircle size={15} className="mt-0.5 shrink-0" />
                    {t(question.help)}
                  </p>
                )}

                {question.type === 'slider' && question.scale ? (
                  <SliderAnswer
                    question={question}
                    value={sliderValue}
                    onChange={v => setAnswer(question.code, v)}
                  />
                ) : (
                  <div className="mt-6 grid gap-3 sm:grid-cols-2">
                    {question.options.map(option => {
                      const active = selected.includes(option.key);
                      const limit = question.maxSelect ?? 1;
                      const blocked = question.type === 'multi_select' && !active && selected.length >= limit;
                      return (
                        <button
                          key={option.key}
                          onClick={() => handleSelect(option.key)}
                          aria-pressed={active}
                          className={cn(
                            'clay relative flex items-start gap-3 rounded-4xl p-4 text-left transition-all',
                            active
                              ? 'bg-keleshek-purple-glow ring-2 ring-keleshek-purple'
                              : 'bg-white hover:bg-keleshek-surface',
                            blocked && 'opacity-60',
                          )}
                        >
                          {option.icon && (
                            <span
                              className={cn(
                                'flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-base',
                                active ? 'bg-keleshek-purple-dark text-white' : 'bg-keleshek-surface',
                              )}
                            >
                              {option.icon}
                            </span>
                          )}
                          <span className="flex-1 text-sm font-semibold text-keleshek-ink">
                            {t(option.label)}
                          </span>
                          {active && (
                            <CheckCircle2 size={17} className="absolute right-3 top-3 text-keleshek-purple" />
                          )}
                        </button>
                      );
                    })}
                    {question.type === 'multi_select' && (
                      <p className="text-xs text-keleshek-muted">
                        {t('{selected}/{limit} tanlandi', {
                          selected: selected.length,
                          limit: question.maxSelect ?? question.options.length,
                        })}
                      </p>
                    )}
                  </div>
                )}

                {notice && (
                  <p className="mt-5 flex items-center gap-2 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
                    <TriangleAlert size={15} />
                    {notice}
                  </p>
                )}

                <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-keleshek-border pt-5">
                  <button
                    onClick={prevStep}
                    disabled={index === 0}
                    className="btn-k flex items-center gap-2 rounded-2xl border border-keleshek-border px-4 py-2.5 text-sm font-semibold text-keleshek-ink hover:bg-keleshek-purple-glow disabled:opacity-40"
                  >
                    <ArrowLeft size={16} />
                    {t('Orqaga')}
                  </button>
                  <div className="flex items-center gap-2">
                    {!question.isRequired && !isAnswered && !isLast && (
                      <button
                        onClick={handleSkip}
                        className="rounded-2xl px-4 py-2.5 text-sm font-semibold text-keleshek-muted hover:text-keleshek-ink"
                      >
                        {t('O‘tkazib yuborish')}
                      </button>
                    )}
                    <button
                      onClick={handleNext}
                      disabled={sync === 'saving'}
                      className={cn(
                        'btn-primary flex items-center gap-2 rounded-2xl px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60',
                        !isAnswered && question.isRequired && 'opacity-70',
                      )}
                    >
                      {sync === 'saving' ? (
                        <>
                          <Loader2 size={16} className="animate-spin" />
                          {t('Saqlanmoqda')}
                        </>
                      ) : isLast ? (
                        <>
                          {missingRequired > 0
                            ? t('{count} ta javobsiz — baribir yakunlash', { count: missingRequired })
                            : t('Natijani ko‘rish')}
                          <ArrowRight size={16} />
                        </>
                      ) : (
                        <>
                          {t('Keyingi savol')}
                          <ArrowRight size={16} />
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="space-y-5">
            <div className="glass flex flex-col items-center rounded-5xl bg-white/70 p-6">
              <div className="relative flex h-[128px] w-[128px] items-center justify-center">
                <svg width={128} height={128} className="-rotate-90">
                  <circle cx={64} cy={64} r={radius} fill="none" stroke="#ECE7FB" strokeWidth={10} />
                  <circle
                    cx={64}
                    cy={64}
                    r={radius}
                    fill="none"
                    stroke="#7C5CFF"
                    strokeWidth={10}
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={circumference - (percent / 100) * circumference}
                    style={{ transition: 'stroke-dashoffset 0.6s ease-in-out' }}
                  />
                </svg>
                <div className="absolute text-center">
                  <p className="font-display text-2xl font-extrabold text-keleshek-ink">{formatNumber(percent)}%</p>
                  <p className="text-xs text-keleshek-muted">{t('javob berildi')}</p>
                </div>
              </div>
              <p className="mt-4 text-sm font-semibold text-keleshek-ink">
                {t('{answered} / {total} savol', { answered: answeredCount, total })}
              </p>
              {pendingBranches > 0 && (
                <p className="mt-1 text-xs text-keleshek-muted">
                  {t('Javoblaringizga qarab yana {n} ta shox savol ochilishi mumkin.', { n: pendingBranches })}
                </p>
              )}
              <p className="mt-1 text-xs text-keleshek-muted">
                {t('Bo‘lim: {current}/{total}', { current: sectionIndex + 1, total: SECTIONS.length })}
              </p>
            </div>

            <div className="clay rounded-5xl bg-white p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-keleshek-muted">{t('Javoblar')}</p>
              <div className="mt-3 space-y-2">
                {SECTIONS.map(section => {
                  const items = shown.filter(q => q.category === section);
                  const done = items.filter(q => answered(answers, q.code)).length;
                  return (
                    <div key={section} className="flex items-center gap-3">
                      <span className="flex-1 truncate text-sm text-keleshek-ink">
                        {t(SECTION_LABELS[section])}
                      </span>
                      <span
                        className={cn(
                          'rounded-full px-2.5 py-1 text-xs font-bold',
                          items.length > 0 && done === items.length
                            ? 'bg-emerald-50 text-emerald-700'
                            : done > 0
                              ? 'bg-keleshek-purple-glow text-keleshek-purple-dark'
                              : 'bg-keleshek-surface text-keleshek-muted',
                        )}
                      >
                        {done}/{items.length}
                      </span>
                    </div>
                  );
                })}
              </div>
              <p className="mt-4 text-xs leading-relaxed text-keleshek-muted">
                {t('Javoblaringiz avtomatik saqlanadi — sahifani yopib, keyinroq davom ettirishingiz mumkin.')}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function SliderAnswer({
  question,
  value,
  onChange,
}: {
  question: QuestionDef;
  value: number | undefined;
  onChange: (v: number) => void;
}) {
  const t = useT();
  const scale = question.scale!;
  const steps = Math.round((scale.max - scale.min) / scale.step);
  const current = value ?? scale.min;
  const touched = value !== undefined;

  return (
    <div className="mt-6 rounded-4xl bg-keleshek-surface p-5">
      <div className="flex items-baseline justify-between">
        <span className="font-display text-3xl font-extrabold text-keleshek-purple-dark">
          {touched ? current : '—'}
        </span>
        {!touched && <span className="text-xs text-keleshek-muted">{t('Qiymat tanlang')}</span>}
      </div>
      <input
        type="range"
        min={scale.min}
        max={scale.max}
        step={scale.step}
        value={current}
        onChange={e => onChange(Number(e.target.value))}
        className="mt-4 w-full accent-[#7C5CFF]"
        aria-label={t(question.text)}
      />
      <div className="mt-1 flex justify-between text-[12.5px] text-keleshek-muted">
        <span>{t(scale.minLabel)}</span>
        <span>{t(scale.maxLabel)}</span>
      </div>
      <div className="mt-2 flex justify-between text-[12.5px] text-keleshek-muted/70">
        {Array.from({ length: Math.min(steps + 1, 11) }).map((_, i) => (
          <span key={i}>•</span>
        ))}
      </div>
    </div>
  );
}

function SyncBadge({ sync, offline }: { sync: string; offline: boolean }) {
  const t = useT();
  if (offline) {
    return (
      <span className="flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 font-medium text-amber-700">
        <CloudOff size={14} />
        {t('Serverga saqlanmadi')}
      </span>
    );
  }
  if (sync === 'saving') {
    return (
      <span className="flex items-center gap-1.5 rounded-full bg-keleshek-purple-glow px-3 py-1 font-medium text-keleshek-purple-dark">
        <Loader2 size={14} className="animate-spin" />
        {t('Saqlanmoqda')}
      </span>
    );
  }
  if (sync === 'saved') {
    return (
      <span className="flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 font-medium text-emerald-700">
        <Save size={14} />
        {t('Serverda saqlandi')}
      </span>
    );
  }
  return (
    <span className="flex items-center gap-1.5 rounded-full bg-keleshek-surface px-3 py-1 font-medium text-keleshek-muted">
      <Save size={14} />
      {t('Bu brauzerda saqlanmoqda')}
    </span>
  );
}
