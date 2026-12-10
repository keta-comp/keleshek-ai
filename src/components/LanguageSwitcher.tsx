import { Languages } from 'lucide-react';
import { LOCALES, LOCALE_META, type Locale } from '../i18n/locale';
import { useLocale, useSetLocale, useT } from '../i18n/hooks';

/**
 * Til almashtirgich — segmented control. Tanlov localStorage'da saqlanadi,
 * `?lang=` parametri esa bir marta kirishda undan ustun bo'ladi.
 * Tugmalar qisqa belgi (UZ/QA/RU/EN) ko'rsatadi, to'liq til nomi ekran
 * o'quvchilari va maxsus belgilar uchun ochiq qoldiriladi.
 */
export default function LanguageSwitcher({ className = '' }: { className?: string }) {
  const t = useT();
  const locale = useLocale();
  const setLocale = useSetLocale();

  return (
    <div
      role="group"
      aria-label={t('Interfeys tili')}
      className={`inline-flex items-center gap-0.5 rounded-full border border-keleshek-border bg-white/80 p-0.5 ${className}`}
    >
      <Languages size={14} className="ml-1.5 mr-0.5 shrink-0 text-keleshek-muted" aria-hidden />
      {LOCALES.map((code: Locale) => {
        const active = code === locale;
        const meta = LOCALE_META[code];
        return (
          <button
            key={code}
            type="button"
            onClick={() => setLocale(code)}
            aria-pressed={active}
            title={meta.endonym}
            className={`rounded-full px-2 py-1 text-xs font-bold tracking-wide transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-keleshek-purple-dark ${
              active
                ? 'bg-keleshek-purple-dark text-white'
                : 'text-keleshek-muted hover:bg-keleshek-purple-glow hover:text-keleshek-purple-dark'
            }`}
          >
            <span aria-hidden>{meta.badge}</span>
            <span className="sr-only">{meta.endonym}</span>
          </button>
        );
      })}
    </div>
  );
}
