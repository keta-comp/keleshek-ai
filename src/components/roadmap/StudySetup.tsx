/**
 * O'quv jadvalini sozlash — 6 savolli master-klass.
 *
 * Bloklovchi emas: «Keyinroq» tugmasi rejani buzmaydi, dvigatel standart
 * budjet bilan ishlaydi beradi. Javoblar `learning_preferences`ga yoziladi
 * (server bo'lmasa brauzerga), keyinchalik shu sahifadan tahrirlanadi.
 */
import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Sparkles, X } from 'lucide-react';
import { useT } from '../../i18n/hooks';
import { tr } from '../../i18n';
import {
  DAYS_PER_WEEK,
  HORIZON_CHOICES,
  PREFERRED_TIMES,
  STUDY_LEVELS,
  TIME_BANDS,
  HORIZON_LABEL,
  PREFERRED_TIME_LABEL,
  STUDY_LEVEL_LABEL,
  TIME_BAND_LABEL,
  ISO_DAY,
  bandMinutes,
  horizonChoiceDays,
  todayInStudyZone,
  type HorizonChoice,
  type PreferredTime,
  type StudyLevel,
  type TimeBand,
} from '../../lib/studySchedule';
import { EMPTY_PREFERENCES, useRoadmapStore, type StudyPreferences } from '../../stores/roadmapStore';
import { useAuthStore } from '../../stores/authStore';
import { useTestStore } from '../../stores/testStore';

interface Props {
  onClose: () => void;
  /** Jadval saqlangach chaqiriladi — sahifa rejani shu budjet bilan qayta tuzadi. */
  onSaved?: (prefs: StudyPreferences) => void;
}

/**
 * Savollar `tr()` ichida yoziladi: `i18n:audit` faqat shakldagi qatorlarni
 * sanaydi, yopiq ro'yxat bo'lsa tarjimasi yo'q savol sezilmay qolardi.
 */
const STEPS: { ask: () => string; hint: () => string }[] = [
  { ask: () => tr('Kuniga qancha vaqt ajratasiz?'), hint: () => tr('Bu — rejalashtiriladigan budjet, majburiy vaqt emas.') },
  { ask: () => tr("Haftada necha kun o'qiy olasiz?"), hint: () => tr("Tanlangan kunlar haftaga tekis bo'linadi, ketma-ket kunlar emas.") },
  { ask: () => tr("Qaysi vaqtda o'qish qulay?"), hint: () => tr('Vaqtni faqat maslahat uchun ishlatamiz.') },
  { ask: () => tr('Hozirgi bilim darajangiz?'), hint: () => tr("Daraja vazifa davomiyligiga ta'sir qiladi, mazmuniga emas.") },
  { ask: () => tr('Asosiy maqsadingiz?'), hint: () => tr("Test natijangiz va tanlagan yo'nalishingizdan keladi.") },
  { ask: () => tr('Muddat (horizon)?'), hint: () => tr("Imtihon yanvar/bakalavr sanasi bo'lsa — «O'zim» variantini tanlang.") },
];

/** Bir tanlovli qator — barmoq uchun katta, holati ko'rinadigan tugmalar. */
function ChoiceList<T extends string | number>({
  options,
  value,
  label,
  hint,
  onSelect,
}: {
  options: readonly T[];
  value: T | null;
  label: (v: T) => string;
  hint?: (v: T) => string;
  onSelect: (v: T) => void;
}) {
  return (
    <div className="grid gap-2.5 sm:grid-cols-2">
      {options.map(opt => {
        const active = opt === value;
        const note = hint?.(opt) ?? '';
        return (
          <button
            key={String(opt)}
            type="button"
            aria-pressed={active}
            onClick={() => onSelect(opt)}
            className={
              active
                ? 'flex items-start justify-between gap-3 rounded-2xl border-2 border-keleshek-purple bg-keleshek-purple-glow px-4 py-3.5 text-left transition-colors'
                : 'flex items-start justify-between gap-3 rounded-2xl border border-keleshek-border bg-white px-4 py-3.5 text-left transition-colors hover:border-keleshek-purple/60 hover:bg-keleshek-purple-glow/60'
            }
          >
            <span>
              <span
                className={`block text-sm font-semibold ${
                  active ? 'text-keleshek-purple-dark' : 'text-keleshek-ink'
                }`}
              >
                {label(opt)}
              </span>
              {note ? <span className="mt-0.5 block text-xs text-keleshek-muted">{note}</span> : null}
            </span>
            {active ? (
              <Check size={16} className="mt-0.5 shrink-0 text-keleshek-purple-dark" aria-hidden />
            ) : (
              <span className="mt-0.5 h-4 w-4 shrink-0 rounded-full border border-keleshek-border" aria-hidden />
            )}
          </button>
        );
      })}
    </div>
  );
}

export default function StudySetup({ onClose, onSaved }: Props) {
  const t = useT();
  const saved = useRoadmapStore(s => s.preferences);
  const savePreferences = useRoadmapStore(s => s.savePreferences);
  const saving = useRoadmapStore(s => s.savingPrefs);
  const results = useTestStore(s => s.results);
  const profile = useAuthStore(s => s.profile);

  const [step, setStep] = useState(0);
  const [prefs, setPrefs] = useState<StudyPreferences>(() => ({
    ...EMPTY_PREFERENCES,
    ...(saved ?? {}),
    /* Saqlangan javob bo'lsa — shu bosqichdan davom etamiz. */
  }));
  const [goal, setGoal] = useState(prefs.goalCareer ?? '');

  /** 5-savol: mavjud tanlovdan avtomatik to'ldiriladi (o'quvchi tahrirlaydi). */
  const suggestions = useMemo(() => {
    const fromTest = (results ?? []).slice(0, 3).map(r => ({ slug: r.career.slug, title: r.career.title }));
    return fromTest;
  }, [results]);

  useEffect(() => {
    if (!goal && suggestions[0]) setGoal(suggestions[0].title);
  }, [suggestions, goal]);

  const answered = (index: number): boolean => {
    if (index === 0) return Boolean(prefs.timeBand);
    if (index === 1) return Boolean(prefs.daysPerWeek);
    if (index === 2) return Boolean(prefs.preferredTime);
    if (index === 3) return Boolean(prefs.level);
    if (index === 4) return goal.trim().length >= 2;
    if (prefs.horizonChoice === 'custom') return ISO_DAY.test(String(prefs.targetDate ?? ''));
    return Boolean(prefs.horizonChoice);
  };

  const patch = (next: Partial<StudyPreferences>) =>
    setPrefs(prev => ({ ...prev, ...next, answers: { ...prev.answers, ...next } }));

  const finish = async () => {
    const chosenSlug = suggestions.find(s => s.title === goal)?.slug ?? prefs.goalCareerSlug ?? null;
    const final: StudyPreferences = {
      ...prefs,
      goalCareer: goal.trim(),
      goalCareerSlug: chosenSlug,
      dailyMinutes: bandMinutes(prefs.timeBand ?? 's30_60'),
      setupDone: true,
    };
    await savePreferences(final);
    /* Server javob bermasa ham davom etamiz: store lokal nusxani saqlagan. */
    onSaved?.(final);
  };

  const total = STEPS.length;
  const canNext = answered(step);
  const isLast = step === total - 1;

  return (
    <section
      role="dialog"
      aria-label={t('O\'quv jadvalini sozlash')}
      className="clay clay-flat rounded-4xl bg-white p-6 sm:p-8"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-keleshek-purple-dark">
            {t('{current}/{total} savol', { current: step + 1, total })}
          </p>
          <h2 className="mt-1.5 font-display text-xl font-extrabold leading-snug text-keleshek-ink sm:text-2xl">
            {STEPS[step].ask()}
          </h2>
          <p className="mt-1.5 text-[13px] leading-relaxed text-keleshek-muted">{STEPS[step].hint()}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={t('Yopish')}
          className="shrink-0 rounded-xl border border-keleshek-border p-2 text-keleshek-muted transition-colors hover:bg-keleshek-purple-glow hover:text-keleshek-purple-dark"
        >
          <X size={16} />
        </button>
      </div>

      {/* Bosqich indikatori — qaysi savollar javob olgani ko'rinadi. */}
      <div className="mt-4 flex gap-1.5" aria-hidden>
        {STEPS.map((_, i) => (
          <span
            key={i}
            className={`h-1.5 flex-1 rounded-full ${
              i < step || answered(i) ? 'bg-keleshek-purple' : 'bg-keleshek-purple-glow'
            }`}
          />
        ))}
      </div>

      <div className="mt-6 min-h-[196px]">
        {step === 0 && (
          <ChoiceList<TimeBand>
            options={TIME_BANDS}
            value={prefs.timeBand}
            label={b => tr(TIME_BAND_LABEL[b])}
            hint={b => tr('{minutes} daqiqa', { minutes: bandMinutes(b) })}
            onSelect={b => patch({ timeBand: b })}
          />
        )}
        {step === 1 && (
          <ChoiceList<number>
            options={DAYS_PER_WEEK}
            value={prefs.daysPerWeek}
            label={d => tr('{days} kun', { days: d })}
            onSelect={d => patch({ daysPerWeek: d })}
          />
        )}
        {step === 2 && (
          <ChoiceList<PreferredTime>
            options={PREFERRED_TIMES}
            value={prefs.preferredTime}
            label={time => tr(PREFERRED_TIME_LABEL[time])}
            onSelect={v => patch({ preferredTime: v })}
          />
        )}
        {step === 3 && (
          <ChoiceList<StudyLevel>
            options={STUDY_LEVELS}
            value={prefs.level}
            label={lvl => tr(STUDY_LEVEL_LABEL[lvl])}
            onSelect={lvl => patch({ level: lvl })}
          />
        )}
        {step === 4 && (
          <div className="space-y-3">
            <label className="block text-sm font-semibold text-keleshek-ink" htmlFor="study-goal">
              {t('Maqsad (kasb yoki yo\'nalish)')}
            </label>
            <input
              id="study-goal"
              value={goal}
              onChange={e => setGoal(e.target.value)}
              placeholder={t('Masalan: Frontend dasturchi')}
              className="w-full rounded-2xl border border-keleshek-border bg-white px-4 py-3 text-sm font-medium text-keleshek-ink outline-none transition-colors focus:border-keleshek-purple"
            />
            {suggestions.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {suggestions.map(s => (
                  <button
                    key={s.slug}
                    type="button"
                    onClick={() => {
                      setGoal(s.title);
                      patch({ goalCareerSlug: s.slug });
                    }}
                    className={`rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors ${
                      goal === s.title
                        ? 'border-keleshek-purple bg-keleshek-purple-glow text-keleshek-purple-dark'
                        : 'border-keleshek-border bg-white text-keleshek-muted hover:border-keleshek-purple/60'
                    }`}
                  >
                    {tr(s.title)}
                  </button>
                ))}
              </div>
            )}
            {suggestions.length === 0 && (
              <p className="text-[13px] leading-relaxed text-keleshek-muted">
                {profile?.grade
                  ? t('Kasb testini yakunlasangiz maqsad avtomatik to\'ldiriladi — hozir o\'zingiz yozing.')
                  : t('Maqsadni keyin ham o\'zgartirish mumkin.')}
              </p>
            )}
          </div>
        )}
        {step === 5 && (
          <div className="space-y-3">
            <ChoiceList<HorizonChoice>
              options={HORIZON_CHOICES}
              value={prefs.horizonChoice}
              label={c => tr(HORIZON_LABEL[c])}
              hint={c => {
                const days = horizonChoiceDays(c);
                return days ? t('{days} kunlik reja', { days }) : '';
              }}
              onSelect={c => patch({ horizonChoice: c })}
            />
            {prefs.horizonChoice === 'custom' && (
              <div>
                <label className="block text-sm font-semibold text-keleshek-ink" htmlFor="study-target">
                  {t('Oxirgi muddat sanasi')}
                </label>
                <input
                  id="study-target"
                  type="date"
                  value={prefs.targetDate ?? ''}
                  min={todayInStudyZone()}
                  onChange={e => patch({ targetDate: e.target.value || null })}
                  className="mt-2 w-full rounded-2xl border border-keleshek-border bg-white px-4 py-3 text-sm font-medium text-keleshek-ink outline-none focus:border-keleshek-purple"
                />
              </div>
            )}
          </div>
        )}
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        {step > 0 && (
          <button
            type="button"
            onClick={() => setStep(s => Math.max(0, s - 1))}
            className="inline-flex items-center gap-1.5 rounded-2xl border border-keleshek-border bg-white px-4 py-3 text-sm font-semibold text-keleshek-ink transition-colors hover:bg-keleshek-purple-glow"
          >
            <ArrowLeft size={15} /> {t('Orqaga')}
          </button>
        )}
        {isLast ? (
          <button
            type="button"
            disabled={!canNext || saving}
            onClick={finish}
            className="btn-primary inline-flex items-center gap-1.5 rounded-2xl px-5 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Sparkles size={15} className={saving ? 'animate-spin' : ''} />
            {saving ? t('Saqlanmoqda…') : t('Rejani shu jadvalga moslash')}
          </button>
        ) : (
          <button
            type="button"
            disabled={!canNext}
            onClick={() => setStep(s => Math.min(total - 1, s + 1))}
            className="btn-primary inline-flex items-center gap-1.5 rounded-2xl px-5 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
          >
            {t('Keyingi savol')} <ArrowRight size={15} />
          </button>
        )}
        <button
          type="button"
          onClick={onClose}
          className="ml-auto rounded-2xl px-4 py-3 text-sm font-semibold text-keleshek-muted underline-offset-4 transition-colors hover:text-keleshek-ink hover:underline"
        >
          {t('Keyinroq')}
        </button>
      </div>
    </section>
  );
}
