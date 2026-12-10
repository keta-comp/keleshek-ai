import { Link } from 'react-router-dom';
import { ArrowRight, Compass, Home as HomeIcon } from 'lucide-react';
import { PUBLIC_NAV_LINKS } from '../config/routes';
import { useT } from '../i18n/hooks';

export default function NotFound() {
  const t = useT();
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-2xl flex-col items-center justify-center px-4 text-center">
      <p className="font-display text-[5.5rem] font-extrabold leading-none text-keleshek-purple">
        404
      </p>
      <h1 className="mt-2 text-3xl sm:text-4xl">{t('Bu sahifa topilmadi')}</h1>
      <p className="mt-4 text-[15px] text-keleshek-muted">
        {t("Manzil ko'chirilgan yoki havola noto'g'ri bo'lishi mumkin. Quyidagi bo'limlardan davom eting.")}
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link to="/" className="btn-k btn-primary px-5 py-3 text-sm">
          <HomeIcon size={16} />
          {t('Bosh sahifa')}
        </Link>
        <Link to="/test" className="btn-k btn-ghost px-5 py-3 text-sm">
          <Compass size={16} />
          {t('Kasb testini boshlash')}
          <ArrowRight size={15} />
        </Link>
      </div>
      <nav
        aria-label={t("Asosiy bo'limlar")}
        className="mt-10 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[13px] text-keleshek-muted"
      >
        {PUBLIC_NAV_LINKS.filter((link: { href: string }) => link.href !== '/').map((link) => (
          <Link key={link.href} to={link.href} className="transition-colors hover:text-keleshek-purple-dark">
            {t(link.label)}
          </Link>
        ))}
      </nav>
    </div>
  );
}
