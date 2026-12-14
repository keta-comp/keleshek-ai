import { Link } from 'react-router-dom';
import { Instagram, Send, Youtube } from 'lucide-react';

import { FOOTER_LINKS as links, LEGAL_LINKS as legalLinks } from '../config/routes';
import { useT } from '../i18n/hooks';
import LanguageSwitcher from './LanguageSwitcher';

// URL manzillari kiritilgandagina ko'rinadi — bo'sh havola saytda qoldirilmaydi
const socials = [
  { icon: Send, label: 'Telegram', url: '' },
  { icon: Instagram, label: 'Instagram', url: '' },
  { icon: Youtube, label: 'YouTube', url: '' },
];

export default function Footer() {
  const t = useT();
  const activeSocials = socials.filter((social) => social.url);

  return (
    <footer className="relative px-4 pb-10 pt-10 sm:px-6">
      <div className="mx-auto flex max-w-7xl flex-col items-center gap-6 rounded-4xl border border-keleshek-border bg-white px-6 py-7 lg:flex-row lg:justify-between lg:px-9">
        <div className="flex flex-col items-center gap-3 lg:items-start">
          <Link to="/" className="flex items-center gap-2.5">
            <img src="/images/logo.png" alt="Keleshek AI" className="h-8 w-8 object-contain" />
            <span className="font-display text-[17px] font-extrabold tracking-tight">
              Keleshek <span className="text-keleshek-purple-dark">AI</span>
            </span>
          </Link>
          <p className="text-[13px] text-keleshek-muted">
            {t("O'quvchilar uchun AI ta'lim platformasi")}
          </p>
          <LanguageSwitcher className="mt-1" />
        </div>

        <nav className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
          {links.map((link) => (
            <Link
              key={link.href}
              to={link.href}
              className="text-[13px] font-medium text-keleshek-ink-soft transition-colors hover:text-keleshek-purple-dark"
            >
              {t(link.label)}
            </Link>
          ))}
        </nav>

        {activeSocials.length > 0 && (
          <div className="flex items-center gap-3">
            {activeSocials.map((social) => (
              <a
                key={social.label}
                href={social.url}
                target="_blank"
                rel="noreferrer"
                aria-label={social.label}
                className="clay-icon h-9 w-9 transition-transform hover:-translate-y-0.5"
              >
                <social.icon size={15} className="text-keleshek-purple-dark" />
              </a>
            ))}
          </div>
        )}
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
        {legalLinks.map((link) => (
          <Link
            key={link.href}
            to={link.href}
            className="text-[12.5px] font-medium text-keleshek-muted transition-colors hover:text-keleshek-purple-dark"
          >
            {t(link.label)}
          </Link>
        ))}
      </div>

      <p className="mt-4 text-center text-[13px] text-keleshek-muted">
        {t('© 2026 Keleshek AI. Barcha huquqlar himoyalangan.')}
      </p>
    </footer>
  );
}
