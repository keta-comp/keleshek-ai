/**
 * Rasmiy o'qish yo'nalishlari katalogi.
 *
 * Natijalar sahifasi faqat bitta kasbning yo'nalishlarini ko'rsatadi; testni
 * topshirmagan abituriyent uchun esa 152 qatorli milliy tasnifni koʻrib
 * chiqishning iloji yoʻq edi. Shu sahifa shu roʻyxatni qidiruv, fan va kasb
 * boʻyicha filtrlab beradi — har qatorda manba jadvalidagi qator raqami bilan.
 */
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { BookOpen, ChevronLeft, ChevronRight, ExternalLink, GraduationCap, Search, SlidersHorizontal, X } from 'lucide-react';
import { DirectionProviders } from '../components/shared/DirectionProviders';
import { FanCourses } from '../components/shared/FanCourses';
import { EmptyState, LoadingState } from '../components/shared/StateViews';
import { ROUTES } from '../config/routes';
import { careers } from '../data/careers';
import { useDirectionCatalog } from '../hooks/useDirectionCatalog';
import { useDirectionProviders } from '../hooks/useDirectionProviders';
import { useFanCourses } from '../hooks/useFanCourses';
import { useT } from '../i18n/hooks';
import { pickFanCourses, directionFanLabels } from '../lib/fanCourses';
import { subjectFrequency, type StudyDirection } from '../lib/directionSource';

const PAGE_SIZE = 12;
/** Mobil ekranda filtr chiplari natijalarni ekran ostiga itaradi — shuning uchun
 *  avvalgi bir nechtasi ko'rinadi, qolgani «Ko'proq» bilan ochiladi. */
const CHIP_LIMIT = 5;

/** Apostrof va koʻrinish belgilari qidiruvga taʼsir qilmasligi uchun. */
function norm(value: string): string {
  return value
    .toLowerCase()
    .replace(/[\u02BB\u02BC\u2018\u2019`']/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function Chip({
  active,
  label,
  count,
  onClick,
  folded,
}: {
  active: boolean;
  label: string;
  count?: number;
  onClick: () => void;
  /** Tanlangan filtr yashirinsa odam nima filtrlanganini ko'rmaydi — shuning uchun faol chip hech qachon buklanmaydi. */
  folded?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={
        'inline-flex min-w-0 items-center justify-between gap-1.5 rounded-full border px-3 py-2 text-xs font-semibold transition ' +
        (folded ? ' hidden sm:inline-flex' : '') +
        (active
          ? 'border-keleshek-purple bg-keleshek-purple text-white'
          : 'border-keleshek-border bg-white text-keleshek-ink hover:border-keleshek-purple/60')
      }
    >
      <span className="truncate">{label}</span>
      {count !== undefined && (
        <span className={'shrink-0 tabular-nums ' + (active ? 'text-white/75' : 'text-keleshek-muted')}>{count}</span>
      )}
    </button>
  );
}

/**
 * Mobilga moʻljallangan ochib-yopuvchi tugma: filtr roʻyxati uzun boʻlsa
 * natijalar birinchi ekrandan tushib qoladi. Desktopda (`sm:` yuqorida)
 * chiplar toʻliq koʻrinadi, shuning uchun tugma kerak emas.
 */
function FoldButton({
  open,
  hidden,
  onToggle,
}: {
  open: boolean;
  hidden: number;
  onToggle: () => void;
}) {
  const t = useT();
  if (!hidden) return null;
  return (
    <button
      type="button"
      onClick={onToggle}
      className="mt-2 text-xs font-semibold text-keleshek-purple-dark hover:underline sm:hidden"
    >
      {open ? t('Yashirish') : t("Ko'proq") + ` (+${hidden})`}
    </button>
  );
}

/**
 * Sahifa raqamlari: mobil ekranlarda 13 tugma qatorga sig'maydi va
 * gorizontal oqib ketadi — shuning uchun faqat birinchi/oxirgi va hozirgi
 * atrofidagilari chiqadi.
 */
function pageNumbers(page: number, pages: number): (number | 'ellipsis')[] {
  const wanted = new Set([1, pages, page - 1, page, page + 1].filter(n => n >= 1 && n <= pages));
  const out: (number | 'ellipsis')[] = [];
  let ellipsis = false;
  for (let n = 1; n <= pages; n++) {
    if (wanted.has(n)) {
      out.push(n);
      ellipsis = false;
      continue;
    }
    if (!ellipsis) {
      out.push('ellipsis');
      ellipsis = true;
    }
  }
  return out;
}

/**
 * Yo'nalishni beruvchi OTMlar bloki umumiy komponentda: kasb kartasi va test
 * natijasi sahifalari ham xuddi shu ma'lumotni ko'rsatadi.
 */
export default function Directions() {
  const t = useT();
  const catalog = useDirectionCatalog();
  const providers = useDirectionProviders();
  const fanCourses = useFanCourses();
  const [search, setSearch] = useState('');
  const [career, setCareer] = useState('Barchasi');
  const [subject, setSubject] = useState('Barchasi');
  const [page, setPage] = useState(1);
  const [moreCareers, setMoreCareers] = useState(false);
  const [moreSubjects, setMoreSubjects] = useState(false);

  const list = useMemo(() => catalog?.list ?? [], [catalog]);

  const careerCounts = useMemo(() => {
    const base: Record<string, number> = { Barchasi: list.length };
    for (const c of careers) base[c.slug] = list.filter(d => d.careers.includes(c.slug)).length;
    return base;
  }, [list]);

  const subjects = useMemo(
    () => [{ subject: 'Barchasi', count: list.length }, ...subjectFrequency(list)],
    [list],
  );

  const filtered = useMemo(() => {
    const q = norm(search);
    return list
      .filter(d => {
        if (career !== 'Barchasi' && !d.careers.includes(career)) return false;
        if (subject !== 'Barchasi' && norm(d.fan1) !== norm(subject) && norm(d.fan2) !== norm(subject)) return false;
        if (!q) return true;
        return (
          d.code.includes(q) ||
          norm(d.name).includes(q) ||
          norm(d.fan1).includes(q) ||
          norm(d.fan2).includes(q) ||
          norm(d.note ?? '').includes(q)
        );
      })
      .sort((a, b) => a.code.localeCompare(b.code));
  }, [list, search, career, subject]);

  useEffect(() => {
    setPage(1);
  }, [search, career, subject]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const visible: StudyDirection[] = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const filtersOn = Boolean(search) || career !== 'Barchasi' || subject !== 'Barchasi';
  const reset = () => {
    setSearch('');
    setCareer('Barchasi');
    setSubject('Barchasi');
  };

  if (!catalog) return <LoadingState label={t("Yo'nalishlar yuklanmoqda")} />;

  return (
    <div className="mx-auto max-w-6xl px-4 pb-12 pt-24 sm:px-6">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="rounded-5xl border border-keleshek-border bg-white p-5 sm:p-8">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-keleshek-muted">
          <BookOpen size={14} className="text-keleshek-purple" />
          {t("Rasmiy o'qish yo'nalishlari")}
        </div>
        <h1 className="mt-3 font-display text-3xl font-bold text-keleshek-ink sm:text-4xl">
          {t('Qaysi kodga, qaysi ikki fandan topshiriladi?')}
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-keleshek-muted">
          {t('Milliy tasnifdagi 8 xonali yoʻnalish kodlari va ulardagi Fan-1 / Fan-2 juftligi — bir joyda.')}
        </p>
        <div className="mt-5 flex flex-wrap gap-2 text-[11px] font-semibold">
          <span className="rounded-full bg-keleshek-purple-glow px-3 py-1.5 text-keleshek-purple-dark">
            {t('{count} ta yoʻnalish', { count: list.length })}
          </span>
          <span className="rounded-full bg-keleshek-surface px-3 py-1.5 text-keleshek-ink">
            {t('{count} ta kirish fani', { count: subjects.length - 1 })}
          </span>
          <span className="rounded-full bg-keleshek-surface px-3 py-1.5 text-keleshek-ink">
            {t('{count} ta kasb qamlangan', { count: careers.filter(c => (careerCounts[c.slug] ?? 0) > 0).length })}
          </span>
          {providers && (
            <span className="rounded-full bg-keleshek-surface px-3 py-1.5 text-keleshek-ink">
              {t('{count} ta yoʻnalishda OTM roʻyxati bor', {
                count: list.filter(d => providers.has(d.code)).length,
              })}
            </span>
          )}
          {fanCourses && (
            <span className="rounded-full bg-keleshek-surface px-3 py-1.5 text-keleshek-ink">
              {t('{count} ta yoʻnalishga kurs topildi', {
                count: list.filter(d => pickFanCourses(fanCourses, [d.fan1Key, d.fan2Key], 1).length).length,
              })}
            </span>
          )}
        </div>
      </motion.div>

      <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,320px)]">
        <div className="rounded-4xl border border-keleshek-border bg-white p-4 sm:p-5">
          <label className="flex items-center gap-2 rounded-2xl border border-keleshek-line bg-white px-4 py-3">
            <Search size={16} className="shrink-0 text-keleshek-purple" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder={t('Kod, nom yoki fan boʻyicha qidiring — masalan 60610400')}
              className="w-full bg-transparent text-base text-keleshek-ink outline-none placeholder:text-keleshek-muted sm:text-sm"
            />
            {search && (
              <button type="button" onClick={() => setSearch('')} className="text-keleshek-muted hover:text-keleshek-ink">
                <X size={16} />
              </button>
            )}
          </label>

          {/* Kasb filtri mobil ekranda natijalardan yuqorida turishi kerak —
              sharida esa pastga tushib qoladi va filtrga yetib boʻlmaydi. */}
          <div className="mt-4 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-keleshek-muted">
            <SlidersHorizontal size={14} className="text-keleshek-purple" />
            {t('Kasb boʻyicha')}
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
            <Chip
              active={career === 'Barchasi'}
              label={t('Barchasi')}
              count={careerCounts.Barchasi}
              onClick={() => setCareer('Barchasi')}
            />
            {careers.map((c, i) => (
              <Chip
                key={c.slug}
                active={career === c.slug}
                label={t(c.title)}
                count={careerCounts[c.slug] ?? 0}
                folded={i + 1 >= CHIP_LIMIT && !moreCareers && career !== c.slug}
                onClick={() => setCareer(c.slug)}
              />
            ))}
          </div>
          {careers.length + 1 > CHIP_LIMIT && (
            <FoldButton
              open={moreCareers}
              hidden={careers.length + 1 - CHIP_LIMIT}
              onToggle={() => setMoreCareers(v => !v)}
            />
          )}

          <div className="mt-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-keleshek-muted">
            <BookOpen size={14} className="text-keleshek-purple" />
            {t('Fan boʻyicha')}
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
            {subjects.map((s, i) => (
              <Chip
                key={s.subject}
                active={subject === s.subject}
                label={s.subject === 'Barchasi' ? t('Barchasi') : t(s.subject)}
                count={s.count}
                folded={i + 1 >= CHIP_LIMIT && !moreSubjects && subject !== s.subject}
                onClick={() => setSubject(s.subject)}
              />
            ))}
          </div>
          {subjects.length > CHIP_LIMIT && (
            <FoldButton
              open={moreSubjects}
              hidden={subjects.length - CHIP_LIMIT}
              onToggle={() => setMoreSubjects(v => !v)}
            />
          )}

          <div className="mt-4 flex items-center justify-between gap-3 text-xs text-keleshek-muted">
            <span>
              {t('{count} ta natija topildi', { count: filtered.length })}
              {filtersOn ? ' · ' + t('filtr boʻyicha') : ''}
            </span>
            {filtersOn && (
              <button type="button" onClick={reset} className="font-semibold text-keleshek-purple-dark hover:underline">
                {t('Filtrni tozalash')}
              </button>
            )}
          </div>

          {visible.length ? (
            <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
              {visible.map(dir => (
                <div key={dir.code} className="rounded-3xl bg-white px-4 py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-xl bg-keleshek-purple-glow px-2.5 py-1 font-mono text-xs font-bold tracking-wider text-keleshek-purple-dark">
                      {dir.code}
                    </span>
                    <p className="min-w-0 flex-1 text-sm font-semibold leading-snug text-keleshek-ink">{t(dir.name)}</p>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] font-semibold text-keleshek-ink">
                    <span className="rounded-full bg-keleshek-surface px-2.5 py-1">
                      {t('Fan 1')}: {t(dir.fan1)}
                    </span>
                    <span className="rounded-full bg-keleshek-surface px-2.5 py-1">
                      {t('Fan 2')}: {t(dir.fan2)}
                    </span>
                    <span className="rounded-full bg-keleshek-surface px-2.5 py-1 text-keleshek-muted">
                      {t(dir.degreeLevel)}
                    </span>
                  </div>
                  {dir.note && <p className="mt-1.5 text-[11px] leading-relaxed text-keleshek-muted">{t(dir.note)}</p>}
                  <DirectionProviders code={dir.code} entry={providers?.get(dir.code)} queryReady={providers !== null} />
                  <FanCourses
                    map={fanCourses}
                    keys={[dir.fan1Key, dir.fan2Key]}
                    fanLabels={directionFanLabels(dir)}
                    label={t('Bu yoʻnalishga tayyorlaydigan kurslar')}
                  />
                  <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px]">
                    {dir.careers.map(slug => (
                      <Link
                        key={slug}
                        to={`${ROUTES.careers}/${slug}`}
                        className="py-1 font-semibold text-keleshek-purple-dark underline-offset-2 hover:underline"
                      >
                        {t(careers.find(c => c.slug === slug)?.title ?? slug)}
                      </Link>
                    ))}
                    <a
                      href={dir.sourceUrl}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="ml-auto inline-flex items-center gap-1 py-1 text-keleshek-muted hover:text-keleshek-purple-dark hover:underline"
                    >
                      <ExternalLink size={11} />
                      {dir.sourceYear ? t('Manba · {year}', { year: dir.sourceYear }) : t('Manba')}
                      {dir.sourceRow ? ` · #${dir.sourceRow}` : ''}
                    </a>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              title={t('Bu shartlar boʻyicha yoʻnalish topilmadi')}
              description={t(
                'Kodni toʻliq yozib koʻring yoki filtrni boʻshatiling — katalogda {count} ta yoʻnalish bor.',
                { count: list.length },
              )}
              action={{ label: t('Filtrni tozalash'), onClick: reset }}
            />
          )}

          {pages > 1 && (
            <div className="mt-5 flex flex-wrap items-center justify-center gap-1.5">
              <button
                type="button"
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                aria-label={t('Oldingi sahifa')}
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-keleshek-muted disabled:opacity-40"
              >
                <ChevronLeft size={16} />
              </button>
              {pageNumbers(page, pages).map((n, i) =>
                n === 'ellipsis' ? (
                  <span key={`e${i}`} className="px-1 text-xs text-keleshek-muted">
                    …
                  </span>
                ) : (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setPage(n)}
                    aria-current={n === page ? 'page' : undefined}
                    className={
                      'h-9 w-9 rounded-xl text-sm font-bold tabular-nums transition ' +
                      (n === page ? 'bg-keleshek-purple text-white' : 'bg-white text-keleshek-muted hover:bg-keleshek-surface')
                    }
                  >
                    {n}
                  </button>
                ),
              )}
              <button
                type="button"
                onClick={() => setPage(p => Math.min(pages, p + 1))}
                disabled={page === pages}
                aria-label={t('Keyingi sahifa')}
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-keleshek-muted disabled:opacity-40"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          )}
          {pages > 1 && (
            <p className="mt-2 text-center text-[11px] font-semibold text-keleshek-muted">
              {t('Sahifa {page} / {total}', { page, total: pages })}
            </p>
          )}
        </div>

        <aside className="space-y-4">
          <div className="rounded-4xl bg-keleshek-purple-glow p-5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-keleshek-purple-dark">
              <GraduationCap size={14} />
              {t('Qanday ishlatish')}
            </div>
            <ol className="mt-3 space-y-2 text-[12px] leading-relaxed text-keleshek-ink">
              <li>{t('1. Kasb testini topshiring — mos kasblar roʻyxati chiqadi.')}</li>
              <li>{t('2. Kasbga mos yoʻnalish kodlaridan birini tanlang.')}</li>
              <li>{t('3. Fan-1 va Fan-2 boʻyicha tayyorlaning — ularning ogʻirligi har xil.')}</li>
            </ol>
            <p className="mt-3 text-[11px] leading-relaxed text-keleshek-muted">
              {t('Qoraqalpoqistondagi muassasalarda «Ona tili» fani Qoraqalpoq tili hisoblanadi.')}
            </p>
            <Link
              to={ROUTES.test}
              className="mt-4 inline-flex items-center gap-1.5 rounded-2xl bg-keleshek-purple px-4 py-2 text-sm font-semibold text-white"
            >
              {t('Kasb testini topshirish')}
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
