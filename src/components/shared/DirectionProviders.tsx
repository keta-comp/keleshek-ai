/**
 * Yo'nalish kodini beruvchi OTMlar ro'yxati — «Yo'nalishlar», kasb kartasi va
 * test natijasi sahifalarida bir xil ko'rinishda ishlatiladi.
 *
 * Ma'lumot `direction_universities()` RPC'sidan keladi (bazadagi
 * `university_programs.direction_code`). Uch holat bir-biridan farq qiladi:
 * so'rov bajarilmadi → hech narsa chiqmaydi; bajarildi, lekin bu kod yo'q →
 * «hali kiritilmagan» deyiladi; bor → sanaq bilan ro'yxat bir xil son beradi.
 */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2 } from 'lucide-react';
import { ROUTES } from '../../config/routes';
import { useT } from '../../i18n/hooks';
import { universityDisplayName } from '../../lib/universitySource';
import type { DirectionProviderEntry } from '../../lib/directionProviders';

/** Kartochka katta bo'lmasligi uchun avvalgilari ko'rinadi, qolgani ochiladi. */
const SHOWN = 4;

/**
 * `recessed` — oq kartochka ichida kuldon plitka; `raised` — kuldon kartochka
 * ichida oq plitka (kasb kartasi va natija sahifasi shu rejimda).
 */
const SURFACE = {
  recessed: 'bg-keleshek-surface',
  raised: 'border border-keleshek-line bg-white',
} as const;

export function DirectionProviders({
  code,
  entry,
  queryReady,
  surface = 'recessed',
}: {
  code: string;
  entry: DirectionProviderEntry | undefined;
  queryReady: boolean;
  surface?: keyof typeof SURFACE;
}) {
  const t = useT();
  const [expanded, setExpanded] = useState(false);

  if (!entry) {
    if (!queryReady) return null;
    return (
      <p className="mt-2 text-[11px] font-semibold text-keleshek-muted">
        {t('Bu yoʻnalish boʻyicha OTM roʻyxati hali kiritilmagan')}
      </p>
    );
  }

  const shown = expanded ? entry.list : entry.list.slice(0, SHOWN);
  const hidden = entry.total - shown.length;
  return (
    <div className={`mt-2 rounded-2xl px-3 py-2 ${SURFACE[surface]}`}>
      <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-keleshek-muted">
        <Building2 size={12} className="text-keleshek-purple" />
        {t('{count} ta OTM beradi', { count: entry.total })}
      </div>
      <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1">
        {shown.map(u => {
          const label = t(universityDisplayName(u.name));
          const text = u.city ? `${label} · ${t(u.city)}` : label;
          return u.slug ? (
            <Link
              key={`${code}-${u.slug}`}
              to={`${ROUTES.universities}?otsm=${encodeURIComponent(u.slug)}`}
              className="text-[11px] font-semibold leading-snug text-keleshek-purple-dark underline-offset-2 hover:underline"
            >
              {text}
            </Link>
          ) : (
            <span key={`${code}-${u.name}`} className="text-[11px] font-semibold leading-snug text-keleshek-ink">
              {text}
            </span>
          );
        })}
        {hidden > 0 && (
          <button
            type="button"
            onClick={() => setExpanded(true)}
            className="text-[11px] font-bold text-keleshek-purple-dark hover:underline"
          >
            {t('+{count} yana', { count: hidden })}
          </button>
        )}
        {expanded && entry.total > SHOWN && (
          <button
            type="button"
            onClick={() => setExpanded(false)}
            className="text-[11px] font-semibold text-keleshek-muted hover:text-keleshek-ink hover:underline"
          >
            {t('Yashirish')}
          </button>
        )}
      </div>
    </div>
  );
}
