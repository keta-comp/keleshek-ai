import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BadgeCheck, Layers, Search, ShieldAlert, TrendingUp, Wallet } from 'lucide-react';
import { useCareerCatalog } from '../hooks/useCareerCatalog';
import { careerProvenance } from '../lib/careerSource';
import { salaryRangeLabel } from '../lib/utils';
import { useT } from '../i18n/hooks';
import { LoadingState } from '../components/shared/StateViews';

export default function Careers() {
  const t = useT();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('Barchasi');
  const catalog = useCareerCatalog();
  const list = useMemo(() => catalog?.list ?? [], [catalog]);
  const provenance = careerProvenance(catalog);

  const categories = useMemo(
    () => ['Barchasi', ...Array.from(new Set(list.map(c => c.category)))],
    [list]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return list.filter(c => {
      const inCategory = category === 'Barchasi' || c.category === category;
      const inQuery =
        q === '' ||
        c.title.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        c.tags.some(tag => tag.toLowerCase().includes(q));
      return inCategory && inQuery;
    });
  }, [list, query, category]);

  if (!catalog) return <LoadingState label={t('Kasblar yuklanmoqda…')} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-keleshek-ink">{t('Kasblar')}</h1>
          <p className="mt-1 text-sm text-keleshek-muted">
            {t("{count} ta kasb bo'yicha ma'lumot, maosh, fanlar va yo'l xaritasi.", { count: list.length })}
          </p>
          <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-keleshek-muted">
            {catalog.source === 'db'
              ? <BadgeCheck size={13} className="text-emerald-600" />
              : <Layers size={13} />}
            {catalog.source === 'db' ? t("Ma'lumot bazasidagi katalog") : t('Statik katalog (backend ulanmagan)')}
          </p>
        </div>
        <Link to="/test" className="btn-k btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-sm">
          <span>{t('Kasb testini topshirish')}</span>
          <ArrowRight size={15} />
        </Link>
      </div>

      <div className="glass flex flex-wrap items-center gap-3 rounded-4xl p-3">
        <label className="flex min-w-[240px] flex-1 items-center gap-2 rounded-2xl bg-white px-3.5 py-2.5">
          <Search size={16} className="text-keleshek-muted" />
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder={t("Kasb nomi yoki kalit so'z bo'yicha qidirish")}
            className="w-full bg-transparent text-sm text-keleshek-ink outline-none placeholder:text-keleshek-muted/70"
          />
        </label>
        <div className="flex flex-wrap gap-1.5">
          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`rounded-full px-3.5 py-2 text-xs font-medium transition-all ${
                category === cat
                  ? 'bg-keleshek-purple-dark text-white shadow-depth-sm'
                  : 'bg-white text-keleshek-muted hover:text-keleshek-ink'
              }`}
            >
              {t(cat)}
            </button>
          ))}
        </div>
      </div>

      {provenance && (
        <p className="flex items-start gap-2 rounded-2xl border border-keleshek-border bg-keleshek-surface px-4 py-3 text-xs leading-relaxed text-keleshek-muted">
          <ShieldAlert size={14} className="mt-0.5 shrink-0" />
          {provenance}
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {filtered.map(career => (
          <Link
            key={career.id}
            to={`/kasblar/${career.slug}`}
            className="glass group flex flex-col overflow-hidden rounded-5xl transition-transform hover:-translate-y-1"
          >
            <div className="relative h-36 overflow-hidden">
              <img
                src={career.image}
                alt={t(career.title)}
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-xs font-semibold text-keleshek-purple-dark backdrop-blur">
                {t(career.category)}
              </span>
            </div>
            <div className="flex flex-1 flex-col gap-3 p-5">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-keleshek-purple-glow text-xl">
                  {career.icon}
                </span>
                <div>
                  <p className="font-display text-base font-bold text-keleshek-ink">{t(career.title)}</p>
                  <p className="text-xs text-keleshek-muted">{t(career.type)}</p>
                </div>
              </div>
              <p className="line-clamp-2 text-sm leading-relaxed text-keleshek-muted">{t(career.description)}</p>
              <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-keleshek-muted">
                <span className="flex items-center gap-1.5">
                  <Wallet size={13} className="text-keleshek-purple" />
                  {salaryRangeLabel(career.salary)}
                </span>
                <span className="flex items-center gap-1.5 capitalize">
                  <TrendingUp size={13} className="text-emerald-600" />
                  {t('Talab: {demand}', { demand: t(career.demand) })}
                </span>
              </div>
            </div>
          </Link>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="glass rounded-5xl p-10 text-center">
          <p className="font-display text-lg font-bold text-keleshek-ink">{t('Hech narsa topilmadi')}</p>
          <p className="mt-1 text-sm text-keleshek-muted">{t("Boshqa kalit so'z yoki toifa bilan qidirib ko'ring.")}</p>
        </div>
      )}
    </div>
  );
}
