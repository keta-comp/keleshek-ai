import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  BookMarked,
  BookOpen,
  ExternalLink,
  GraduationCap,
  MapPin,
  RotateCcw,
  School,
  Target,
  TriangleAlert,
} from 'lucide-react';
import { ROUTES } from '../config/routes';
import { formatNumber, useT } from '../i18n';
import { recommendCourses, type CatalogCourse } from '../lib/courseCatalog';
import type { StudyDirection } from '../lib/directionSource';
import type { RevealCareer, RevealMandatorySubject, RevealSubject, RevealUniversity } from '../lib/revealData';
import { universityTypeLabel } from '../lib/universitySource';

const EASE: [number, number, number, number] = [0.2, 0.8, 0.25, 1];
const STAGES = ['careers', 'directions', 'universities', 'subjects', 'courses'] as const;
type Stage = (typeof STAGES)[number];

/**
 * Foizni asta ko'tarib chiqaradi. Ko'rinmas yoki reduksiyalangan holatda
 * darhol yakuniy qiymat qo'yiladi — rAF to'xtab qolsa "0%" qolmasin.
 */
function useCountUp(target: number, active: boolean, duration = 900): number {
  const reduced = useReducedMotion();
  const [value, setValue] = useState(active && !reduced ? 0 : target);

  useEffect(() => {
    if (!active || reduced) {
      setValue(target);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      setValue(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    const fallback = window.setTimeout(() => setValue(target), duration + 250);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(fallback);
    };
  }, [target, active, reduced, duration]);

  return value;
}

function CareerCard({ career, index, lead }: { career: RevealCareer; index: number; lead: number }) {
  const t = useT();
  const score = useCountUp(career.score, true, 900 + index * 120);
  const gap = lead - career.score;
  return (
    <motion.div
      initial={{ opacity: 0, y: 26, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.5, delay: 0.12 + index * 0.14, ease: EASE }}
      className={`clay flex flex-col gap-3 rounded-4xl border p-5 ${
        index === 0 ? 'border-keleshek-purple/40 bg-white' : 'border-keleshek-border bg-white/80'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-keleshek-muted">
            {index === 0 ? t('Birinchi yoʻnalish') : t('{n}-oʻrin', { n: index + 1 })}
          </p>
          <p className="mt-1 font-display text-lg font-extrabold leading-tight text-keleshek-ink">
            {t(career.title)}
          </p>
          <p className="mt-0.5 text-xs text-keleshek-muted">{t(career.category)}</p>
        </div>
        <span className="font-display text-2xl font-extrabold text-keleshek-purple">{score}%</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-keleshek-surface">
        <motion.div
          className="h-full rounded-full bg-keleshek-purple"
          initial={{ width: 0 }}
          animate={{ width: `${career.score}%` }}
          transition={{ duration: 0.9, delay: 0.2 + index * 0.14, ease: EASE }}
        />
      </div>
      <p className="text-[11px] font-semibold text-keleshek-muted">
        {index === 0
          ? t('Eng yuqori moslik')
          : gap <= 0
            ? t('Birinchi yoʻnalish bilan teng')
            : t('Birinchi yoʻnalishdan {gap} ball past', { gap })}
      </p>
    </motion.div>
  );
}

export default function ResultReveal({
  careers,
  directions,
  universities,
  subjects,
  mandatorySubjects,
  courses,
  leadTitle,
  confidence,
  answeredCount,
  onDone,
}: {
  careers: RevealCareer[];
  directions: StudyDirection[];
  universities: RevealUniversity[];
  subjects: RevealSubject[];
  /** Ko'rsatilgan OTMlarning `is_primary` fanlari — bo'sh bo'lishi ham mumkin. */
  mandatorySubjects: RevealMandatorySubject[];
  courses: CatalogCourse[];
  leadTitle: string;
  confidence: 'yuqori' | "o'rtacha" | 'past' | null;
  answeredCount: number;
  onDone: () => void;
}) {
  const t = useT();
  const navigate = useNavigate();
  const reduced = useReducedMotion();
  const [stage, setStage] = useState<Stage>('careers');
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') doneRef.current();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  /** Kurslar fan nomiga qarab haqiqiy katalogdan topiladi — mos kelmasa bo'sh. */
  const courseGroups = useMemo(
    () =>
      subjects
        .map(subject => ({ subject, list: recommendCourses(courses, subject.name) }))
        .filter(group => group.list.length > 0),
    [subjects, courses],
  );

  /** Bog'lanish bo'lmasa ro'yxat so'z mosligi — bu rasmiy tavsiya emas. */
  const officialLinks = universities.length > 0 && universities.every(entry => entry.linked);
  /** Eng yuqori ball — qolganlariga nisbiy farq shu yerdan hisoblanadi. */
  const leadScore = careers.reduce((max, career) => Math.max(max, career.score), 0);
  /** Ko'rsatilgan kasblar orasidagi farq 6 balldan kam bo'lsa profil tekis. */
  const tailScore = careers.length ? Math.min(...careers.map(career => career.score)) : 0;
  const flatProfile = careers.length > 1 && leadScore - tailScore < 6;
  const localUnis = universities.filter(entry => entry.local);

  const head = {
    careers: {
      icon: Target,
      kicker: t('1-qadam · Natija'),
      title: t('Sizga bu kasblar mos keldi'),
      note: t(
        'Foiz — javoblaringizdagi RIASEC profilining kasb profili bilan shakliy mosligi (0–100 shkala). 50 — bu yoʻnalishga ishora yoʻq, yuqori ball — javoblar shu kasb omillariga toʻgʻri keladi. Bu imtihon balli yoki kafolat emas.',
      ),
    },
    directions: {
      icon: BookMarked,
      kicker: t('2-qadam · Yoʻnalishlar'),
      title: t('Qaysi rasmiy yoʻnalishga topshirish kerak'),
      note:
        directions.length > 0
          ? t('8 xonali kod va kirish fanlari — qabul qoidasi jadvalidan olingan, manba koʻrsatilgan.')
          : t('Bu kasb uchun rasmiy yoʻnalish hali bogʻlanmagan — roʻyxat toʻldirilmoqda.'),
    },
    universities: {
      icon: GraduationCap,
      kicker: t('3-qadam · Oʻquv yurtlari'),
      title: t('{career} uchun mos oʻquv yurtlari', { career: t(leadTitle) }),
      note: officialLinks
        ? t('Roʻyxat kasb katalogidagi rasmiy bogʻlanishlardan olingan.')
        : universities.length > 0
          ? t('Roʻyxat dastur nomlaridagi soʻz mosligi boʻyicha topildi — bu rasmiy tavsiya emas, tekshirish kerak.')
          : t('Kasb kartasi boʻyicha — quyidagi boʻshliq haqiqiy, biz uni toʻldirib boramiz.'),
    },
    subjects: {
      icon: BookOpen,
      kicker: t('4-qadam · Fanlar'),
      title: t('Bu oʻquv yurtlariga kirishda kuchaytiriladigan fanlar'),
      note: t('Kasb kartasidagi haqiqiy fanlar va ularning ahamiyati.'),
    },
    courses: {
      icon: School,
      kicker: t('5-qadam · Tayyorgarlik'),
      title: t('Fanlardan tayyorlanish va kurslarga oʻtish'),
      note: t('Platformada shu fan boʻyicha ochiq kurs boʻlsa koʻrsatiladi.'),
    },
  }[stage];

  const next = () => {
    const i = STAGES.indexOf(stage);
    if (i === STAGES.length - 1) doneRef.current();
    else setStage(STAGES[i + 1]);
  };

  const stageIndex = STAGES.indexOf(stage);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('Test natijasi bosqichlari')}
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-keleshek-ink/45 p-4 backdrop-blur-sm"
    >
      <motion.div
        initial={{ opacity: 0, y: reduced ? 0 : 22, scale: reduced ? 1 : 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.4, ease: EASE }}
        className="clay my-auto w-full max-w-3xl rounded-5xl bg-white p-6 shadow-xl sm:p-8"
      >
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            {STAGES.map((s, i) => (
              <span
                key={s}
                className={`h-1.5 rounded-full transition-all duration-500 ${
                  i === stageIndex ? 'w-7 bg-keleshek-purple' : i < stageIndex ? 'w-3 bg-keleshek-purple/50' : 'w-3 bg-keleshek-surface'
                }`}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={() => doneRef.current()}
            className="rounded-full px-3 py-1.5 text-xs font-semibold text-keleshek-muted transition-colors hover:bg-keleshek-surface hover:text-keleshek-ink"
          >
            {t('Yopish')}
          </button>
        </div>

        {/*
          `AnimatePresence` ataylab ishlatilmagan: sahifa fonda turganda rAF
          to'xtaydi, chiqish animatsiyasi tugamaydi va `mode="wait"` keyingi
          bosqichni umuman ko'rsatmay qo'yadi. Kalit almashganda yangi
          bosqich kirish animatsiyasi bilan chiqadi.
        */}
        <motion.div
          key={stage}
          initial={{ opacity: 0, y: reduced ? 0 : 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.32, ease: EASE }}
          className="mt-5"
        >
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-keleshek-purple-dark">
              <head.icon size={14} /> {head.kicker}
            </p>
            <h2 className="mt-2 font-display text-2xl font-extrabold leading-tight text-keleshek-ink sm:text-3xl">
              {head.title}
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-keleshek-muted">{head.note}</p>

            <div className="mt-5">
              {stage === 'careers' && (
                <div>
                  <div className="grid gap-3 sm:grid-cols-3">
                    {careers.map((career, index) => (
                      <CareerCard key={career.title} career={career} index={index} lead={leadScore} />
                    ))}
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                    {confidence && (
                      <span
                        className={`rounded-full border px-2.5 py-1 ${
                          confidence === 'yuqori'
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                            : confidence === "o'rtacha"
                              ? 'border-amber-200 bg-amber-50 text-amber-800'
                              : 'border-rose-200 bg-rose-50 text-rose-700'
                        }`}
                      >
                        {t('Ishonchlilik: {level}', {
                          level: { yuqori: t('Yuqori'), "o'rtacha": t("O'rtacha"), past: t('Past') }[confidence],
                        })}
                      </span>
                    )}
                    <span className="rounded-full bg-keleshek-surface px-2.5 py-1 text-keleshek-muted">
                      {t('{count} ta javob asosida', { count: answeredCount })}
                    </span>
                  </div>
                  {/* Yangi dvigatelda tekis profil ~50% atrofida qoladi — pastlik
                      emas, kasblar orasidagi farqning yoʻqligi signalni bildiradi. */}
                  {flatProfile && (
                    <p className="mt-3 flex items-start gap-2 rounded-3xl bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-900">
                      <TriangleAlert size={13} className="mt-0.5 shrink-0" />
                      {t(
                        'Profil tekis: javoblaringiz bir nechta yoʻnalishga birdek yaqin, keskin farq ajralib chiqmagan. 50% — «ishora yoʻq» degani; har savolga oʻzingizdek javob bersangiz farq ochiladi.',
                      )}
                    </p>
                  )}
                </div>
              )}

              {stage === 'directions' && (
                directions.length > 0 ? (
                  <ul className="grid gap-2.5">
                    {directions.map((dir, index) => (
                      <motion.li
                        key={dir.code}
                        initial={{ opacity: 0, x: reduced ? 0 : -18 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.4, delay: 0.1 + index * 0.09, ease: EASE }}
                        className="rounded-3xl bg-keleshek-surface px-4 py-3"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-xl bg-white px-2.5 py-1 font-mono text-xs font-bold tracking-wider text-keleshek-purple-dark">
                            {dir.code}
                          </span>
                          <p className="min-w-0 flex-1 text-sm font-semibold leading-snug text-keleshek-ink">
                            {t(dir.name)}
                          </p>
                          {dir.verification !== 'verified' && (
                            <span className="shrink-0 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-900">
                              {t('manba tekshirilmoqda')}
                            </span>
                          )}
                        </div>
                        <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                          <span className="rounded-full bg-white px-2.5 py-1 text-keleshek-ink">
                            {t('Fan 1')}: {t(dir.fan1)}
                          </span>
                          <span className="rounded-full bg-white px-2.5 py-1 text-keleshek-ink">
                            {t('Fan 2')}: {t(dir.fan2)}
                          </span>
                          <a
                            href={dir.sourceUrl}
                            target="_blank"
                            rel="noreferrer noopener"
                            className="ml-auto inline-flex items-center gap-1 py-1 text-keleshek-purple-dark underline-offset-2 hover:underline"
                          >
                            <ExternalLink size={12} />
                            {dir.sourceYear ? t('Manba · {year}', { year: dir.sourceYear }) : t('Manba')}
                            {dir.sourceRow ? ` · #${dir.sourceRow}` : ''}
                          </a>
                        </div>
                        {dir.note && (
                          <p className="mt-1.5 text-[11px] leading-relaxed text-keleshek-muted">{t(dir.note)}</p>
                        )}
                      </motion.li>
                    ))}
                  </ul>
                ) : (
                  <EmptyNote
                    text={t(
                      'Bu kasb uchun rasmiy yo‘nalish kodlari hali kiritilmagan. Katalog bo‘limidan yo‘nalish qidiring — biz ro‘yxatni rasmiy manbalardan to‘ldiramiz.',
                    )}
                  />
                )
              )}

              {stage === 'universities' && (
                universities.length > 0 ? (
                  <div>
                    {localUnis.length > 0 && (
                      <p className="mb-3 flex items-center gap-2 text-xs font-semibold text-keleshek-purple-dark">
                        <MapPin size={13} />
                        {t('Ular orasida Qoraqalpoqistondan {count} ta muassasa bor.', { count: localUnis.length })}
                      </p>
                    )}
                    <ul className="grid gap-2.5">
                      {universities.map((entry, index) => (
                        <motion.li
                          key={entry.name}
                          initial={{ opacity: 0, x: reduced ? 0 : -18 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ duration: 0.4, delay: 0.1 + index * 0.1, ease: EASE }}
                          className="rounded-3xl bg-keleshek-surface px-4 py-3"
                        >
                          <div className="flex items-center gap-4">
                            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-keleshek-purple-glow font-display text-xs font-extrabold text-keleshek-purple-dark">
                              {entry.uni?.shortName ?? entry.name.slice(0, 3).toUpperCase()}
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-semibold leading-snug text-keleshek-ink">{entry.name}</p>
                              <p className="mt-0.5 truncate text-xs text-keleshek-muted">
                                {entry.uni
                                  ? [
                                      entry.uni.city,
                                      universityTypeLabel(entry.uni.type),
                                      entry.uni.hasGrant ? t('Grant bor') : null,
                                    ]
                                      .filter(Boolean)
                                      .join(' · ')
                                  : t('Katalog bo‘limida topilmadi')}
                              </p>
                            </div>
                            {entry.local && (
                              <span className="shrink-0 rounded-full bg-keleshek-purple-glow px-2.5 py-1 text-[11px] font-bold text-keleshek-purple-dark">
                                {t('Qoraqalpoqiston')}
                              </span>
                            )}
                            {typeof entry.uni?.ranking === 'number' && entry.uni.ranking > 0 && (
                              <span className="shrink-0 rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-keleshek-purple-dark">
                                {t('reytingda {n}-oʻrin', { n: formatNumber(entry.uni.ranking) })}
                              </span>
                            )}
                          </div>
                          {entry.programs.length > 0 && (
                            <div className="mt-2 flex flex-wrap gap-1.5 pl-[3.75rem]">
                              {entry.programs.map(program => (
                                <span
                                  key={program}
                                  className="rounded-full border border-keleshek-border bg-white px-2.5 py-1 text-[11px] font-semibold text-keleshek-ink"
                                >
                                  {program}
                                </span>
                              ))}
                            </div>
                          )}
                        </motion.li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <EmptyNote
                    text={t(
                      'Bu kasb uchun katalogda hali birorta OTM bog‘lanmagan. Umumiy katalogdan yo‘nalish qidiring — biz ro‘yxatni to‘ldirib boramiz.',
                    )}
                  />
                )
              )}

              {stage === 'subjects' && (
                <div>
                  {mandatorySubjects.length > 0 ? (
                    <div className="mb-4 rounded-3xl border border-keleshek-purple/30 bg-keleshek-purple-glow p-4">
                      <p className="text-xs font-bold uppercase tracking-wider text-keleshek-purple-dark">
                        {t('Kirishda asosiy fanlar')}
                      </p>
                      <ul className="mt-2 flex flex-wrap gap-2">
                        {mandatorySubjects.map(subject => (
                          <li
                            key={subject.name}
                            className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-keleshek-ink"
                          >
                            {subject.qqAlias ? t('Ona tili (Qoraqalpoq tili)') : t(subject.name)}
                            <span className="ml-1 font-normal text-keleshek-muted">
                              · {t('{count} ta OTMda asosiy', { count: subject.count })}
                            </span>
                          </li>
                        ))}
                      </ul>
                      <p className="mt-2 text-[11px] leading-relaxed text-keleshek-muted">
                        {t('Yuqoridagi muassasalar katalog qatorida asosiy kirish fani deb belgilangan fanlar.')}
                        {mandatorySubjects.some(subject => subject.qqAlias) &&
                          ' ' + t('Qoraqalpoqiston institutlarida «Ona tili» fani Qoraqalpoq tili hisoblanadi.')}
                      </p>
                    </div>
                  ) : (
                    universities.length > 0 && (
                      <p className="mb-4 flex items-start gap-2 rounded-3xl bg-keleshek-surface px-4 py-3 text-xs leading-relaxed text-keleshek-muted">
                        <TriangleAlert size={13} className="mt-0.5 shrink-0" />
                        {t('Katalogda koʻrsatilgan OTMlar uchun asosiy kirish fani hali belgilanmagan — roʻyxat toʻldirilmoqda.')}
                      </p>
                    )
                  )}
                  {subjects.length > 0 ? (
                    <ul className="grid gap-2.5 sm:grid-cols-2">
                      {subjects.map((subject, index) => (
                        <motion.li
                          key={subject.name}
                          initial={{ opacity: 0, y: reduced ? 0 : 16 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.4, delay: 0.1 + index * 0.09, ease: EASE }}
                          className="flex items-center gap-3 rounded-3xl bg-keleshek-surface px-4 py-3"
                        >
                          <Target size={16} className="shrink-0 text-keleshek-purple" />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-keleshek-ink">{t(subject.name)}</p>
                            <p className="mt-0.5 text-xs text-keleshek-muted">
                              {subject.requiredBy > 0
                                ? t('{count} ta OTM kirish fani deb koʻrsatgan', { count: subject.requiredBy })
                                : t('Kasb kartasida muhim fan deb belgilangan')}
                            </p>
                          </div>
                          <span className="shrink-0 rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-keleshek-purple-dark">
                            {t(subject.importance)}
                          </span>
                        </motion.li>
                      ))}
                    </ul>
                  ) : (
                    <EmptyNote text={t('Bu kasb kartasida fanlar hali toʻldirilmagan.')} />
                  )}
                </div>
              )}

              {stage === 'courses' && (
                courseGroups.length > 0 ? (
                  <div className="space-y-4">
                    {courseGroups.map((group, index) => (
                      <motion.div
                        key={group.subject.name}
                        initial={{ opacity: 0, y: reduced ? 0 : 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.42, delay: 0.1 + index * 0.1, ease: EASE }}
                      >
                        <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-keleshek-purple-dark">
                          <BookOpen size={13} /> {t(group.subject.name)}
                        </p>
                        <div className="mt-2 grid gap-2.5 sm:grid-cols-2">
                          {group.list.map(course => (
                            <button
                              key={course.id}
                              type="button"
                              onClick={() => {
                                doneRef.current();
                                navigate(`${ROUTES.courses}/${course.id}`);
                              }}
                              className="flex items-center gap-3 rounded-3xl border border-keleshek-border bg-white px-4 py-3 text-left transition-colors hover:border-keleshek-purple/50 hover:bg-keleshek-purple-glow"
                            >
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-sm font-semibold text-keleshek-ink">{course.title}</span>
                                <span className="mt-0.5 block truncate text-xs text-keleshek-muted">
                                  {course.teacherName ? t('Ustoz: {name}', { name: course.teacherName }) : t('Muallif koʻrsatilmagan')}
                                </span>
                              </span>
                              <ArrowRight size={15} className="shrink-0 text-keleshek-purple" />
                            </button>
                          ))}
                        </div>
                      </motion.div>
                    ))}
                    {courseGroups.length < subjects.length && (
                      <p className="flex items-start gap-2 rounded-3xl bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-900">
                        <TriangleAlert size={13} className="mt-0.5 shrink-0" />
                        {t('Baʼzi fanlar boʻyicha hozircha kurs yoʻq — katalog toʻldirilmoqda.')}
                      </p>
                    )}
                  </div>
                ) : (
                  <EmptyNote text={t('Bu fanlar boʻyicha hozircha ochiq kurs yoʻq — katalog toʻldirilmoqda.')} />
                )
              )}
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={next}
                className="inline-flex items-center gap-2 rounded-full bg-keleshek-purple px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-keleshek-purple-dark"
              >
                {stageIndex === STAGES.length - 1 ? t('Natijani toʻliq koʻrish') : t('Davom etish')}
                <ArrowRight size={15} />
              </button>
              {stageIndex === STAGES.length - 1 ? (
                <button
                  type="button"
                  onClick={() => {
                    doneRef.current();
                    navigate(ROUTES.courses);
                  }}
                  className="inline-flex items-center gap-2 rounded-full border border-keleshek-border px-5 py-2.5 text-sm font-semibold text-keleshek-ink transition-colors hover:bg-keleshek-surface"
                >
                  <School size={15} className="text-keleshek-purple" /> {t('Barcha kurslar')}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => doneRef.current()}
                  className="text-sm font-semibold text-keleshek-muted transition-colors hover:text-keleshek-ink"
                >
                  {t('Hozircha oʻtkazib yuborish')}
                </button>
              )}
            </div>
        </motion.div>
      </motion.div>
    </div>
  );
}

function EmptyNote({ text }: { text: string }) {
  return (
    <p className="flex items-start gap-2 rounded-3xl bg-keleshek-surface px-4 py-3 text-xs leading-relaxed text-keleshek-muted">
      <RotateCcw size={13} className="mt-0.5 shrink-0" /> {text}
    </p>
  );
}
