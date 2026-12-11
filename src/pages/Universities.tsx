/**
 * Universitet katalogi.
 *
 * Ma'lumot server sozlangan bo'lsa Supabase'dan, bo'lmasa statik katalogdan
 * olinadi va manba sahifa başida ochiq ko'rsatiladi. Filtrlar, sahifalash,
 * saqlash va solishtirish — barchasi haqiqiy amalni bajaradi; hero statistikasi
 * katalogdan hisoblanadi (qattiq yozilgan "18+" kabi raqamlar yo'q).
 */
import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Bookmark,
  BookmarkCheck,
  Building2,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  GitCompareArrows,
  Globe,
  GraduationCap,
  Layers,
  MapPin,
  Search,
  ShieldAlert,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { EmptyState, LoadingState } from '../components/shared/StateViews';
import { ROUTES } from '../config/routes';
import { formatNumber } from '../i18n';
import { useT, type TFn } from '../i18n/hooks';
import {
  loadUniversityCatalog,
  recommendUniversities,
  universityTypeLabel,
  verificationLabel,
  type CatalogUniversity,
  type UniversityCatalog,
} from '../lib/universitySource';
import { useSavedUniversities } from '../stores/savedUniversitiesStore';
import { useAuthStore } from '../stores/authStore';
import { useTestStore } from '../stores/testStore';

const PAGE_SIZE = 6;

/**
 * Ko'rsatiladigan sahifa raqamlari: hozirgi atrofi + birinchi/oxirgi.
 * To'liq ro'yxat (masalan 37 ta tugma) flex o'ramasdan chiziqli qatorda
 * turib, ota flex elementning min-width ini kengaytirib qo'yadi — natijada
 * grid ustunlari ham kengayib, butun sahifa gorizontal oqib ketadi.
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
    // Oradagi faqat bitta tushib qolgan sahifani «…» o'rniga ko'rsatamiz.
    const bridgesGap = wanted.has(n + 1);
    if (bridgesGap && out[out.length - 1] !== 'ellipsis') {
      out.push(n);
    } else if (!ellipsis) {
      out.push('ellipsis');
      ellipsis = true;
    }
  }
  return out;
}

/** Yo'nalish nomlari apostrofsiz solishtiriladi ("o'qituvchi" → "oqituvchi"). */
function norm(value: string): string {
  return value
    .toLowerCase()
    .replace(/['ʻ’`ʼ´]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Sahifadagi yo'nalish tab'lari. Kalitlar katalogdagi haqiqiy dastur
 * nomlaridan olingan — mos kelmasa tab 0 ko'rsatadi va o'chiriladi.
 */
const FIELD_KEYWORDS: Record<string, string[]> = {
  Tibbiyot: ['tibbiyot', 'stomatolog', 'pediatr', 'farmatsevt', 'davolash', 'reabilitatsiya', 'anesteziolog'],
  Texnika: ['texnika', 'muhandis', 'mashinasozlik', 'elektr', 'mekatron', 'qurilish', 'texnologik'],
  Iqtisod: ['iqtisod', 'moliya', 'bank', 'hisob', 'biznes', 'marketing', 'logistika'],
  Pedagogika: ['pedagog', 'oqituvchi', 'maktab', 'boshlangich', 'psixolog', 'tarix', 'filolog'],
  Huquq: ['huquq', 'yuridik', 'sud', 'prokuror'],
  "San'at": ['sanat', 'dizayn', 'musiqa', 'rangtasvir', 'xoreograf', 'teatr'],
  "Qishloq xo'jaligi": ['qishloq', 'agronom', 'veterinar', 'ekinchilik', 'chorvachilik', 'baliq'],
  IT: ['kompyuter', 'axborot texnolog', 'dasturiy taminot', 'program', 'suniy', 'intellekt', 'kibernet', 'axborot xavfsiz'],
  Boshqa: ['til', 'jismoniy', 'mediatsiya', 'xalqaro', 'jurnalistika', 'shosh', 'neft', 'gaz', 'transport'],
};

function matchesField(uni: CatalogUniversity, field: string): boolean {
  const keywords = FIELD_KEYWORDS[field];
  if (!keywords) return true;
  const haystack = [...uni.programs, ...uni.admissionSubjects].map(norm).join(' | ');
  return keywords.some(k => haystack.includes(norm(k)));
}

// «Reyting bo‘yicha» varianti olib tashlandi: katalogda hech bir muassasaning
// tasdiqlangan reytingi yo‘q, shuning uchun saralash hech narsa qilmas edi va
// foydalanuvchida reytinglar mavjud degan tasavvur uyg‘otardi.
type SortKey = 'nukus' | 'nom' | 'yonalish';
const SORT_LABELS: Record<SortKey, string> = {
  nukus: "Nukus avval, so'ng nomi bo'yicha",
  nom: 'Nomi bo‘yicha (A–Z)',
  yonalish: "Yo‘nalishlar soni bo'yicha",
};

/**
 * Eski `mln` yordamchisining son mantig'i saqlanadi (mln = 1 000 000),
 * ammo raqam endi faol tilga qarab, birlik so'zi esa katalog orqali chiqadi.
 */
function mlnLabel(value: number, t: TFn): string {
  const m = value / 1_000_000;
  return `${formatNumber(m, { digits: Number.isInteger(m) ? 0 : 1 })} ${t('mln')}`;
}

function DetailPanel({
  uni,
  source,
  onClose,
}: {
  uni: CatalogUniversity;
  source: UniversityCatalog['source'];
  onClose: () => void;
}) {
  const t = useT();
  const tuition = (min: number, max: number) => `${mlnLabel(min, t)}–${mlnLabel(max, t)} ${t("so'm")}`;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-6" onClick={onClose}>
      <div
        className="max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl bg-white p-6 shadow-2xl sm:rounded-3xl"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="text-lg font-bold text-[#0B0B12]">{uni.name}</h3>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-keleshek-muted">
              <MapPin size={13} /> {t(uni.city)} · {t(universityTypeLabel(uni.type))}
              {uni.established ? t(' · {year}-yilda tashkil etilgan', { year: uni.established }) : ''}
            </p>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-keleshek-muted hover:bg-[#F4F0FF]">
            <X size={18} />
          </button>
        </div>

        {uni.description && <p className="mt-4 text-sm leading-relaxed text-[#3A3A48]">{uni.description}</p>}

        <dl className="mt-5 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
          {[
            { k: t('Yo‘nalishlar'), v: uni.programCount ? t('{n} ta', { n: uni.programCount }) : t("ma'lumot yo'q") },
            {
              k: t('Reyting'),
              v: uni.rating
                ? t('{rating}/5 ({count})', { rating: uni.rating, count: formatNumber(uni.reviewCount) })
                : t('baholanmagan'),
            },
            {
              k: t('Talab (yiliga)'),
              v: uni.tuitionMax ? tuition(uni.tuitionMin, uni.tuitionMax) : t("ma'lumot yo'q"),
            },
            { k: t('Grant'), v: uni.hasGrant ? t('mavjud') : t("ko'rsatilmagan") },
          ].map(row => (
            <div key={row.k} className="rounded-xl bg-[#FAFAFC] p-3">
              <dt className="text-xs text-keleshek-muted">{row.k}</dt>
              <dd className="mt-1 text-sm font-semibold text-[#0B0B12]">{row.v}</dd>
            </div>
          ))}
        </dl>

        {uni.verification !== 'verified' && (uni.rating || uni.tuitionMax || uni.ranking) && (
          <p className="mt-2 text-xs leading-relaxed text-keleshek-muted">
            {t(
              'Bu raqamlar katalog yozuvi ({label}) — administrator rasmiy manba bilan solishtirib tasdiqlaguncha kafolatlangan maʼlumot hisoblanmaydi.',
              { label: verificationLabel(uni.verification).toLowerCase() },
            )}
          </p>
        )}

        {uni.admissionSubjects.length > 0 && (
          <div className="mt-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-keleshek-muted">{t('Kirish fanlari')}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {uni.admissionSubjects.map(s => (
                <span key={s} className="rounded-lg bg-[#F4F0FF] px-2.5 py-1 text-xs font-medium text-[#5B3DF5]">
                  {t(s)}
                </span>
              ))}
            </div>
          </div>
        )}

        {uni.programs.length > 0 && (
          <div className="mt-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-keleshek-muted">
              {t('Katalogdagi yo‘nalishlar ({n})', { n: uni.programs.length })}
              {uni.programCount && uni.programCount !== uni.programs.length
                ? t(' · kartada {n} ta deb yozilgan', { n: uni.programCount })
                : ''}
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {uni.programs.slice(0, 14).map(p => (
                <span key={p} className="rounded-lg border border-[#ECECF1] px-2.5 py-1 text-xs text-[#3A3A48]">
                  {t(p)}
                </span>
              ))}
              {uni.programs.length > 14 && (
                <span className="rounded-lg px-2.5 py-1 text-xs text-keleshek-muted">
                  {t('+{n} yana', { n: uni.programs.length - 14 })}
                </span>
              )}
            </div>
          </div>
        )}

        <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-amber-900">
            <ShieldAlert size={15} />
            {t(verificationLabel(uni.verification))}
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-amber-800">
            {uni.verification === 'verified'
              ? t('Admin panelda manba bilan solishtirilgan.')
              : t(
                  'Kirish ballari, grant joylari va talab summalari rasmiy manbada hali tekshirilmagan. Qabul qilish idorasi e‘lonini asos qiling.',
                )}
            {source === 'static' ? t(' Hozirgi ro‘yxat statik katalogdan olingan.') : ''}
          </p>
        </div>

        {uni.website && (
          <a
            href={uni.website}
            target="_blank"
            rel="noreferrer noopener"
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#5B3DF5] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#4B2FD6]"
          >
            <Globe size={15} /> {t('Rasmiy sayt')}
          </a>
        )}
        {uni.language.length > 0 && (
          <p className="mt-4 text-xs text-keleshek-muted">
            {t("Ta'lim tili: {langs}", { langs: uni.language.map(l => t(l)).join(', ') })}
          </p>
        )}
      </div>
    </div>
  );
}

export default function Universities() {
  const t = useT();
  const [catalog, setCatalog] = useState<UniversityCatalog | null>(null);
  const [search, setSearch] = useState('');
  const [selectedCity, setSelectedCity] = useState('Barchasi');
  const [selectedType, setSelectedType] = useState<string[]>([]);
  const [hasGrant, setHasGrant] = useState('Barchasi');
  const [activeFieldTab, setActiveFieldTab] = useState('Barchasi');
  const [sort, setSort] = useState<SortKey>('nukus');
  const [onlySaved, setOnlySaved] = useState(false);
  const [page, setPage] = useState(1);
  const [detail, setDetail] = useState<CatalogUniversity | null>(null);
  const [compare, setCompare] = useState<string[]>([]);

  const results = useTestStore(s => s.results);
  const computeResults = useTestStore(s => s.computeResults);
  const user = useAuthStore(s => s.user);
  const { items: savedItems, notice: savedNotice, hydrate, toggle, dismissNotice } = useSavedUniversities();

  useEffect(() => {
    let alive = true;
    computeResults();
    void loadUniversityCatalog().then(c => {
      if (alive) setCatalog(c);
    });
    void hydrate();
    return () => {
      alive = false;
    };
  }, [computeResults, hydrate]);

  const list = useMemo(() => catalog?.list ?? [], [catalog]);
  const savedIds = useMemo(() => new Set(savedItems.map(i => i.id)), [savedItems]);

  const cities = useMemo(
    () => ['Barchasi', ...[...new Set(list.map(u => u.city).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'uz'))],
    [list],
  );

  const fieldCounts = useMemo(() => {
    const base: Record<string, number> = { Barchasi: list.length };
    for (const field of Object.keys(FIELD_KEYWORDS)) {
      base[field] = list.filter(u => matchesField(u, field)).length;
    }
    return base;
  }, [list]);

  const filtered = useMemo(() => {
    const q = norm(search);
    const matched = list.filter(uni => {
      if (q && !norm(uni.name).includes(q) && !norm(uni.shortName).includes(q) && !norm(uni.city).includes(q))
        return false;
      if (selectedCity !== 'Barchasi' && uni.city !== selectedCity) return false;
      if (selectedType.length > 0 && (!uni.type || !selectedType.includes(uni.type))) return false;
      if (hasGrant === 'Bor' && !uni.hasGrant) return false;
      if (hasGrant === "Yo'q" && uni.hasGrant) return false;
      if (activeFieldTab !== 'Barchasi' && !matchesField(uni, activeFieldTab)) return false;
      if (onlySaved && !savedIds.has(uni.id)) return false;
      return true;
    });

    return matched.sort((a, b) => {
      if (sort === 'nom') return a.name.localeCompare(b.name, 'uz');
      if (sort === 'yonalish') return b.programCount - a.programCount;
      if (a.city === 'Nukus' && b.city !== 'Nukus') return -1;
      if (a.city !== 'Nukus' && b.city === 'Nukus') return 1;
      // Reyting/ranking hozircha bo‘sh — oxirgi tie-break nom, shuning uchun
      // tartib har safar bir xil va yozuvdagi sarlavhaga mos keladi.
      return (a.ranking ?? 99) - (b.ranking ?? 99) || b.rating - a.rating || a.name.localeCompare(b.name, 'uz');
    });
  }, [list, search, selectedCity, selectedType, hasGrant, activeFieldTab, onlySaved, sort, savedIds]);

  useEffect(() => {
    setPage(1);
  }, [search, selectedCity, selectedType, hasGrant, activeFieldTab, onlySaved, sort]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const recommendations = useMemo(() => {
    if (!results?.length) return [];
    return recommendUniversities(list, results[0].career).slice(0, 3);
  }, [list, results]);

  const compareList = useMemo(() => list.filter(u => compare.includes(u.id)), [list, compare]);

  const stats = useMemo(() => {
    if (list.length === 0) return null;
    const programs = list.reduce((n, u) => n + (u.programCount || u.programs.length), 0);
    return {
      total: list.length,
      nukus: list.filter(u => u.city === 'Nukus').length,
      programs,
      grants: list.filter(u => u.hasGrant).length,
      verified: list.filter(u => u.verification === 'verified').length,
      sourced: list.filter(u => !!u.sourceUrl).length,
    };
  }, [list]);

  const resetFilters = () => {
    setSearch('');
    setSelectedCity('Barchasi');
    setSelectedType([]);
    setHasGrant('Barchasi');
    setActiveFieldTab('Barchasi');
    setOnlySaved(false);
    setSort('nukus');
  };

  const toggleCompare = (id: string) =>
    setCompare(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id].slice(-3)));

  const tuition = (min: number, max: number) => `${mlnLabel(min, t)}–${mlnLabel(max, t)}`;

  if (!catalog) return <LoadingState label={t('Universitetlar yuklanmoqda…')} />;

  return (
    <div className="min-h-screen bg-white pt-16">
      {/* Hero — raqamlar katalogdan hisoblanadi */}
      <div className="relative overflow-hidden bg-gradient-to-br from-keleshek-purple-dark via-[#4B2FD6] to-[#2C1A6B]">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute right-0 top-0 h-96 w-96 rounded-full bg-white/5 blur-3xl" />
          <div className="absolute bottom-0 left-1/4 h-64 w-64 rounded-full bg-white/5 blur-2xl" />
        </div>
        <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-8 px-4 py-12 sm:px-6 lg:grid-cols-2">
          <div>
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/20 px-4 py-1.5 backdrop-blur-sm">
              {catalog.source === 'db' ? <BadgeCheck size={14} className="text-white" /> : <Layers size={14} className="text-white" />}
              <span className="text-sm font-medium text-white">
                {catalog.source === 'db'
                  ? t('Maʼlumot bazasidagi katalog')
                  : t('Statik katalog (backend ulanmagan)')}
              </span>
            </div>
            <h1 className="mb-3 text-4xl font-bold text-white">{t('Universitetlar')}</h1>
            <p className="mb-6 text-white/90">
              {t(
                "Filtrlardan foydalanib, kasb natijangizga mos OTMlarni solishtiring. Har yozuvda tasdiqlash holati ko'rsatilgan.",
              )}
            </p>
            {stats && (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                {[
                  { value: String(stats.total), label: t('Universitetlar') },
                  { value: String(stats.nukus), label: t('Nukusdagi OTM') },
                  { value: String(stats.programs), label: t("Katalogdagi yo'nalish") },
                  { value: String(stats.grants), label: t('Grant ko‘rsatilgan') },
                ].map(stat => (
                  <div
                    key={stat.label}
                    className="rounded-xl border border-white/20 bg-white/15 p-3 text-center backdrop-blur-sm"
                  >
                    <div className="text-2xl font-bold text-white">{stat.value}</div>
                    <div className="text-xs text-white/90">{stat.label}</div>
                  </div>
                ))}
              </div>
            )}
            {stats && stats.verified === 0 && (
              <p className="mt-3 text-xs text-white/75">
                {stats.sourced > 0
                  ? t(
                      '{sourced}/{total} yozuv rasmiy manba havolasi bilan kelgan, ammo hali administrator tekshiruvidan oʻtmagan — raqamlarni kafolatlangan deb qabul qilmang.',
                      { sourced: formatNumber(stats.sourced), total: formatNumber(stats.total) },
                    )
                  : t('Hozircha hech bir yozuv manba bilan tasdiqlanmagan — raqamlarni tekshirilgan deb qabul qilmang.')}
              </p>
            )}
          </div>
          <div className="hidden lg:block">
            {/* Dekorativ blok: fotobank surati «shu universitet»dek ko‘rinmasligi
                uchun stok rasm olib tashlandi. */}
            <div className="flex h-52 w-full flex-col items-center justify-center gap-3 rounded-2xl bg-gradient-to-br from-[#5B3DF5] via-[#7A5CF7] to-[#9C7BFF] text-white shadow-2xl">
              <GraduationCap size={44} />
              <p className="max-w-[70%] text-center text-sm font-semibold leading-snug">
                {t('Haqiqiy OTM katalogi: reyestr, dasturlar va grant maʼlumotlari')}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {catalog.notice && (
          <p className="mb-5 flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-700">
            <ShieldAlert size={14} className="mt-0.5 shrink-0" />
            {t(catalog.notice)}
          </p>
        )}

        {/* Test natijasi asosidagi tavsiyalar */}
        {results?.length && recommendations.length > 0 && (
          <div className="mb-6 rounded-2xl border border-[#ECECF1] bg-[#FAFAFC] p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#0B0B12]">
              <Sparkles size={15} className="text-[#5B3DF5]" />
              {t('{career} uchun mos OTMlar', { career: results[0].career.title })}
            </div>
            <p className="mt-1 text-xs text-keleshek-muted">
              {t(
                'Kasb kartasi, kirish fanlari va yo‘nalish nomlari solishtirildi. Ball — faqat tartib uchun, kirish kafolat emas.',
              )}
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {recommendations.map(rec => (
                <div key={rec.university.id} className="rounded-xl border border-[#ECECF1] bg-white p-4">
                  <p className="text-sm font-semibold leading-snug text-[#0B0B12]">{rec.university.name}</p>
                  <p className="mt-1 flex items-center gap-1 text-xs text-keleshek-muted">
                    <MapPin size={11} /> {t(rec.university.city)}
                  </p>
                  <ul className="mt-2 space-y-1">
                    {rec.reasons.map(r => (
                      <li key={r} className="text-xs leading-relaxed text-[#3A3A48]">
                        · {t(r)}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Yo'nalish tab'lari — haqiqiy filtr */}
        <div className="mb-5 flex gap-2 overflow-x-auto pb-2">
          {['Barchasi', ...Object.keys(FIELD_KEYWORDS)].map(field => {
            const count = fieldCounts[field] ?? 0;
            return (
              <button
                key={field}
                type="button"
                disabled={count === 0 && field !== 'Barchasi'}
                onClick={() => setActiveFieldTab(field)}
                className={`flex-shrink-0 rounded-lg px-4 py-2 text-sm font-medium transition-all disabled:cursor-not-allowed disabled:opacity-40 ${
                  activeFieldTab === field
                    ? 'bg-[#5B3DF5] text-white shadow-sm'
                    : 'border border-[#ECECF1] bg-[#FAFAFC] text-keleshek-muted hover:bg-[#F4F0FF] hover:text-[#5B3DF5]'
                }`}
              >
                {t(field)} <span className="ml-1 text-xs opacity-90">{count}</span>
              </button>
            );
          })}
        </div>

        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-keleshek-muted">
            {t('Jami')} <span className="font-semibold text-[#0B0B12]">{filtered.length}</span> {t('ta universitet')}{' '}
            {filtered.length > PAGE_SIZE && t('(sahifa {page}/{pages})', { page, pages })}
          </p>
          <label className="flex items-center gap-2 text-sm text-keleshek-muted">
            {t('Saralash')}
            <select
              value={sort}
              onChange={e => setSort(e.target.value as SortKey)}
              className="rounded-lg border border-[#ECECF1] bg-white px-3 py-2 text-sm text-[#0B0B12] focus:border-[#7C5CFF] focus:outline-none"
            >
              {(Object.keys(SORT_LABELS) as SortKey[]).map(k => (
                <option key={k} value={k}>
                  {t(SORT_LABELS[k])}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex gap-6">
          {/* Filtrlar */}
          <div className="hidden w-60 flex-shrink-0 space-y-5 lg:block">
            <div>
              <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-keleshek-muted">{t('Qidiruv')}</p>
              <div className="relative">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-keleshek-muted" />
                <input
                  type="text"
                  placeholder={t('Nomi, qisqartmasi yoki shahar')}
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  className="w-full rounded-xl border border-[#ECECF1] bg-white py-2.5 pl-9 pr-3 text-sm focus:border-[#7C5CFF] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-keleshek-muted">{t('Shahar')}</p>
              <select
                value={selectedCity}
                onChange={e => setSelectedCity(e.target.value)}
                className="w-full rounded-xl border border-[#ECECF1] bg-white px-3 py-2.5 text-sm focus:border-[#7C5CFF] focus:outline-none"
              >
                {cities.map(c => (
                  <option key={c} value={c}>
                    {t(c)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-keleshek-muted">
                {t('Universitet turi')}
              </p>
              <div className="space-y-2">
                {[
                  { value: 'davlat', label: 'Davlat universiteti' },
                  { value: 'xususiy', label: 'Xususiy universitet' },
                  { value: 'xorijiy', label: 'Xorijiy universitet' },
                ].map(type => (
                  <label key={type.value} className="flex cursor-pointer items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={selectedType.includes(type.value)}
                      onChange={() =>
                        setSelectedType(prev =>
                          prev.includes(type.value) ? prev.filter(v => v !== type.value) : [...prev, type.value],
                        )
                      }
                      className="h-4 w-4 rounded border-[#ECECF1] accent-[#7C5CFF]"
                    />
                    <span className="text-sm text-[#0B0B12]">{t(type.label)}</span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-keleshek-muted">
                {t('Grant mavjudligi')}
              </p>
              <select
                value={hasGrant}
                onChange={e => setHasGrant(e.target.value)}
                className="w-full rounded-xl border border-[#ECECF1] bg-white px-3 py-2.5 text-sm focus:border-[#7C5CFF] focus:outline-none"
              >
                {['Barchasi', 'Bor', "Yo'q"].map(g => (
                  <option key={g} value={g}>
                    {t(g)}
                  </option>
                ))}
              </select>
            </div>

            <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-[#ECECF1] bg-[#FAFAFC] px-3 py-2.5">
              <input
                type="checkbox"
                checked={onlySaved}
                onChange={() => setOnlySaved(v => !v)}
                className="h-4 w-4 rounded border-[#ECECF1] accent-[#7C5CFF]"
              />
              <span className="text-sm text-[#0B0B12]">{t('Faqat saqlangan ({n})', { n: savedItems.length })}</span>
            </label>

            <button
              type="button"
              onClick={resetFilters}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#ECECF1] py-2.5 text-sm font-medium text-keleshek-muted transition-colors hover:border-[#7C5CFF] hover:text-[#5B3DF5]"
            >
              <X size={14} />
              {t('Filtrlarni tozalash')}
            </button>

            {!user && (
              <p className="rounded-xl border border-[#ECECF1] bg-[#FAFAFC] p-4 text-xs leading-relaxed text-keleshek-muted">
                {t('Saqlangan ro‘yxat hozircha faqat shu brauzerda turadi.')}{' '}
                <a href={`${ROUTES.auth}?redirect=${ROUTES.universities}`} className="font-semibold text-[#5B3DF5]">
                  {t('Kirish')}
                </a>{' '}
                {t('bilan serverga yoziladi.')}
              </p>
            )}
          </div>

          {/* Kartalar */}
          <div className="flex-1">
            {savedNotice && (
              <div className="mb-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                <ShieldAlert size={15} className="mt-0.5 shrink-0 text-amber-600" />
                <p className="flex-1">{t(savedNotice)}</p>
                <button type="button" onClick={dismissNotice} className="text-xs font-semibold text-amber-800">
                  {t('Yopish')}
                </button>
              </div>
            )}

            <div className="mb-4 lg:hidden">
              <div className="relative">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-keleshek-muted" />
                <input
                  type="text"
                  placeholder={t('Qidirish...')}
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  className="w-full rounded-xl border border-[#ECECF1] py-2.5 pl-9 pr-3 text-sm"
                />
              </div>
            </div>

            {compareList.length >= 2 && (
              <div className="mb-5 overflow-x-auto rounded-2xl border border-[#ECECF1]">
                <table className="w-full min-w-[520px] text-left text-sm">
                  <thead className="bg-[#FAFAFC] text-xs uppercase tracking-wider text-keleshek-muted">
                    <tr>
                      <th className="p-3">{t('Mezon')}</th>
                      {compareList.map(u => (
                        <th key={u.id} className="p-3">
                          <div className="flex items-start justify-between gap-2">
                            <span className="font-semibold text-[#0B0B12]" title={u.name}>{u.shortName || u.name}</span>
                            <button
                              type="button"
                              onClick={() => toggleCompare(u.id)}
                              className="text-keleshek-muted hover:text-[#5B3DF5]"
                            >
                              <X size={13} />
                            </button>
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ECECF1]">
                    {[
                      { k: t('Shahar'), f: (u: CatalogUniversity) => t(u.city) },
                      { k: t('Turi'), f: (u: CatalogUniversity) => t(u.type ?? '') },
                      {
                        k: t("Yo'nalishlar"),
                        f: (u: CatalogUniversity) =>
                          u.programCount ? t('{n} ta', { n: u.programCount }) : t("ma'lumot yo'q"),
                      },
                      { k: t('Grant'), f: (u: CatalogUniversity) => (u.hasGrant ? t('bor') : t("ko'rsatilmagan")) },
                      {
                        k: t('Talab (yiliga)'),
                        f: (u: CatalogUniversity) =>
                          u.tuitionMax ? `${tuition(u.tuitionMin, u.tuitionMax)} ${t("so'm")}` : t("ma'lumot yo'q"),
                      },
                      {
                        k: t('Kirish fanlari'),
                        f: (u: CatalogUniversity) => u.admissionSubjects.map(s => t(s)).join(', ') || t("ma'lumot yo'q"),
                      },
                      { k: t('Tasdiqlash'), f: (u: CatalogUniversity) => t(verificationLabel(u.verification)) },
                    ].map(row => (
                      <tr key={row.k}>
                        <td className="p-3 text-xs font-medium text-keleshek-muted">{row.k}</td>
                        {compareList.map(u => (
                          <td key={u.id} className="p-3 text-[#0B0B12]">
                            {row.f(u)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {visible.length === 0 ? (
              <EmptyState
                icon={onlySaved ? Bookmark : Search}
                title={onlySaved ? t('Saqlangan ro‘yxat bo‘sh') : t('Natija topilmadi')}
                description={
                  onlySaved
                    ? t('Kartadagi xatcho‘p tugmasi bilan universitetni saqlang — ro‘yxat shu yerda turadi.')
                    : t('Filtrlarni o‘zgartiring: yo‘nalish, shahar yoki grant mezoni bo‘yicha hozircha mos yozuv yo‘q.')
                }
                action={{ label: t('Filtrlarni tozalash'), onClick: resetFilters }}
              />
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-2">
                {visible.map((uni, i) => (
                  <motion.div
                    key={uni.id}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.04 }}
                    className="group overflow-hidden rounded-2xl border border-[#ECECF1] bg-white transition-all duration-300 hover:-translate-y-0.5 hover:shadow-card-hover"
                  >
                    <div className="relative h-44 overflow-hidden bg-[#F4F2FB]">
                      {uni.image ? (
                        <img
                          src={uni.image}
                          alt={uni.name}
                          loading="lazy"
                          onError={ev => {
                            ev.currentTarget.style.display = 'none';
                          }}
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-b from-[#FAF9FE] to-[#EFEAFB] px-4 text-center text-[#6B6580]">
                          <Building2 size={24} />
                          <span className="text-[12.5px] font-medium leading-snug">{t('Bu muassasa uchun hozircha foto yo‘q')}</span>
                        </div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent" />
                      {uni.image && uni.imageCredit && (
                        <a
                          href={uni.imageSourceUrl ?? '#'}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={t('Rasm manbasi va litsenziyasi')}
                          className="absolute bottom-3 right-3 max-w-[55%] truncate rounded-md bg-black/60 px-2 py-1 text-[11px] font-medium text-white hover:bg-black/75"
                        >
                          {t('Foto')}: {uni.imageCredit} · {uni.imageLicense ?? 'CC'}
                        </a>
                      )}
                      <div
                        className={`absolute left-3 top-3 rounded-lg px-2.5 py-1 text-xs font-semibold text-white ${
                          uni.type === 'davlat' ? 'bg-blue-600' : uni.type === 'xususiy' ? 'bg-emerald-600' : 'bg-purple-600'
                        }`}
                      >
                        {t(universityTypeLabel(uni.type))}
                      </div>
                      <div className="absolute right-3 top-3 flex gap-1.5">
                        <button
                          type="button"
                          title={compare.includes(uni.id) ? t('Solishtirishdan chiqarish') : t('Solishtirishga qo‘shish')}
                          onClick={() => toggleCompare(uni.id)}
                          className={`flex h-8 w-8 items-center justify-center rounded-lg backdrop-blur-sm transition-colors ${
                            compare.includes(uni.id)
                              ? 'bg-[#5B3DF5] text-white'
                              : 'bg-white/90 text-keleshek-muted hover:text-[#5B3DF5]'
                          }`}
                        >
                          <GitCompareArrows size={14} />
                        </button>
                        <button
                          type="button"
                          title={savedIds.has(uni.id) ? t('Ro‘yxatdan olib tashlash') : t('Saqlanganlarga qo‘shish')}
                          onClick={() => void toggle(uni)}
                          className={`flex h-8 w-8 items-center justify-center rounded-lg backdrop-blur-sm transition-colors ${
                            savedIds.has(uni.id) ? 'bg-white/90 text-[#5B3DF5]' : 'bg-white/90 text-keleshek-muted hover:text-[#5B3DF5]'
                          }`}
                        >
                          {savedIds.has(uni.id) ? <BookmarkCheck size={14} /> : <Bookmark size={14} />}
                        </button>
                      </div>
                      <div className="absolute bottom-3 left-3 flex h-10 w-10 items-center justify-center rounded-xl border border-[#ECECF1] bg-white shadow-md">
                        <GraduationCap size={18} className="text-[#5B3DF5]" />
                      </div>
                    </div>
                    <div className="p-4">
                      <div className="mb-2 flex items-start justify-between gap-2">
                        <h3 className="flex-1 pr-2 text-sm font-bold leading-snug text-[#0B0B12]">{uni.name}</h3>
                        {uni.rating ? (
                          <div className="flex flex-shrink-0 items-center gap-1">
                            <Star size={12} className="fill-amber-400 text-amber-400" />
                            <span className="text-xs font-semibold text-[#0B0B12]">{uni.rating}</span>
                            {uni.reviewCount > 0 && (
                              <span className="text-xs text-keleshek-muted">({formatNumber(uni.reviewCount)})</span>
                            )}
                          </div>
                        ) : (
                          <span className="flex-shrink-0 text-[12.5px] text-keleshek-muted">{t('baholanmagan')}</span>
                        )}
                      </div>
                      <div className="mb-3 flex items-center gap-1 text-xs text-keleshek-muted">
                        <MapPin size={11} />
                        {t(uni.city)}
                        {uni.hasGrant && (
                          <span className="ml-2 rounded-md bg-[#F4F0FF] px-1.5 py-0.5 text-xs font-medium text-[#5B3DF5]">
                            {t('Grant bor')}
                          </span>
                        )}
                        <span
                          className={`ml-2 rounded-md px-1.5 py-0.5 text-xs font-medium ${
                            uni.verification === 'verified'
                              ? 'bg-emerald-50 text-emerald-700'
                              : uni.verification === 'needs_review'
                                ? 'bg-amber-50 text-amber-800'
                                : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {t(verificationLabel(uni.verification))}
                        </span>
                      </div>
                      <p className="mb-3 text-xs text-keleshek-muted">
                        {uni.programCount || uni.programs.length
                          ? t('{n} ta yo‘nalish', { n: uni.programCount || uni.programs.length })
                          : t('Yo‘nalishlar soni kiritilmagan')}
                        {uni.programsFromDb ? t(' (bazadan)') : t(' (statik katalog)')}
                      </p>
                      <div className="mb-4 flex flex-wrap gap-1">
                        {uni.programs.slice(0, 3).map(p => (
                          <span
                            key={p}
                            className="rounded-md border border-[#ECECF1] bg-[#FAFAFC] px-2 py-0.5 text-xs text-keleshek-muted"
                          >
                            {t(p)}
                          </span>
                        ))}
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="text-xs text-keleshek-muted">
                          {uni.tuitionMax ? (
                            <>
                              <span className="font-semibold text-[#0B0B12]">{tuition(uni.tuitionMin, uni.tuitionMax)}</span>{' '}
                              {t("so'm/yil")}
                            </>
                          ) : (
                            t('Talab summasi maʼlum emas')
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => setDetail(uni)}
                          className="flex items-center gap-0.5 text-xs font-medium text-[#5B3DF5] hover:underline"
                        >
                          {t('Batafsil')} <ChevronRight size={12} />
                        </button>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}

            {pages > 1 && (
              <div className="mt-8 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  disabled={page === 1}
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#ECECF1] text-keleshek-muted transition-colors hover:border-[#7C5CFF] hover:text-[#5B3DF5] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft size={15} />
                </button>
                {pageNumbers(page, pages).map((item, idx) =>
                  item === 'ellipsis' ? (
                    <span key={`gap-${idx}`} className="px-1 text-sm text-keleshek-muted">
                      …
                    </span>
                  ) : (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setPage(item)}
                      className={`flex h-8 w-8 items-center justify-center rounded-lg text-sm font-medium transition-colors ${
                        page === item
                          ? 'bg-[#5B3DF5] text-white'
                          : 'border border-[#ECECF1] text-keleshek-muted hover:border-[#7C5CFF] hover:text-[#5B3DF5]'
                      }`}
                    >
                      {item}
                    </button>
                  ),
                )}
                <button
                  type="button"
                  disabled={page === pages}
                  onClick={() => setPage(p => Math.min(pages, p + 1))}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#ECECF1] text-keleshek-muted transition-colors hover:border-[#7C5CFF] hover:text-[#5B3DF5] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronRight size={15} />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Sahifalar orasida yo'l ko'rsatuvchi pastki panel */}
        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#ECECF1] bg-[#FAFAFC] p-5">
          <div className="flex items-center gap-2 text-sm text-[#3A3A48]">
            <CalendarClock size={16} className="text-[#5B3DF5]" />
            {t('Hujjat topshirish muddatlarini yo‘l xaritasida kuzating.')}
          </div>
          <div className="flex gap-3">
            <a
              href={ROUTES.roadmap}
              className="flex items-center gap-1.5 rounded-xl border border-[#ECECF1] bg-white px-4 py-2.5 text-sm font-semibold text-[#0B0B12] hover:border-[#7C5CFF]"
            >
              <ArrowLeft size={15} /> {t('Yo‘l xaritasi')}
            </a>
            <a
              href={ROUTES.careers}
              className="flex items-center gap-1.5 rounded-xl bg-[#5B3DF5] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#4B2FD6]"
            >
              {t('Kasblar')} <ArrowRight size={15} />
            </a>
          </div>
        </div>
      </div>

      {detail && <DetailPanel uni={detail} source={catalog.source} onClose={() => setDetail(null)} />}
    </div>
  );
}
