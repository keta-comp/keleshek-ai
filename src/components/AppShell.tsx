import { useEffect, useState, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Award,
  BookOpen,
  Briefcase,
  Check,
  ChevronDown,
  GraduationCap,
  Home,
  LayoutDashboard,
  Library,
  LogOut,
  Menu,
  MessageSquare,
  MessageSquareText,
  Rocket,
  Settings,
  Sparkles,
  TrendingUp,
  X,
  type LucideIcon,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { formatGrade } from '../config/locality';
import { formatMoney } from '../i18n/format';
import { useT } from '../i18n/hooks';
import { useAuthStore } from '../stores/authStore';
import { usePricing } from '../lib/pricingSource';
import LanguageSwitcher from './LanguageSwitcher';
import NotificationBell from './NotificationBell';
import UserAvatar from './shared/UserAvatar';

interface ShellLink {
  href: string;
  label: string;
  icon: LucideIcon;
}

const shellLinks: ShellLink[] = [
  { href: '/dashboard', label: 'Bosh sahifa', icon: Home },
  { href: '/test', label: 'Kasb testi', icon: LayoutDashboard },
  { href: '/rejaim', label: 'Mening rejam', icon: Rocket },
  { href: '/kasblar', label: 'Kasblar', icon: Briefcase },
  { href: '/universitetlar', label: 'Universitetlar', icon: GraduationCap },
  { href: '/kurslar', label: 'Kurslar', icon: BookOpen },
  { href: '/mening-kurslarim', label: 'Mening kurslarim', icon: Library },
  { href: '/natijalar', label: 'Test natijalari', icon: TrendingUp },
  { href: '/ai-mentor', label: 'AI Mentor', icon: MessageSquare },
  { href: '/ai-tahlil', label: 'AI tahlil', icon: Sparkles },
  { href: '/sozlamalar', label: 'Sozlamalar', icon: Settings },
];

/** Menyuning pastki qismi — bo'limlar ro'yxatidan chiziq bilan ajraladi. */
const shellBottomLinks: ShellLink[] = [
  { href: '/fikr', label: 'Fikr va tavsiyalar', icon: MessageSquareText },
];

const roleLabel: Record<string, string> = {
  student: "O'quvchi",
  teacher: "O'qituvchi",
  mentor: 'Mentor',
  admin: 'Admin',
  // `super_admin` bo‘lmasa yon menyudagi rol yozuvi `undefined`ga aylanadi.
  super_admin: 'Super admin',
  parent: 'Ota-ona',
};

export default function AppShell({ children }: { children: ReactNode }) {
  const t = useT();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const { user, profile, signOut } = useAuthStore();
  /* Narx `subscription_plans`'dan: sahifadagi raqam bilan chakka
     nomuvofiqlik bo'lmasligi uchun bu yerda ham son yozilmagan. */
  const premiumAmount = usePricing().student?.amountUzs ?? null;

  useEffect(() => {
    setDrawerOpen(false);
    setMenuOpen(false);
  }, [location.pathname]);

  const fullName = profile?.full_name || user?.email?.split('@')[0] || t('Mehmon');
  // O'quvchida sinf ko'rinadi, xodim/admin hisoblarida esa rol: aks holda
  // super_admin profili "Talaba" sinfi tufayli oddiy o'quvchidek ko'rinardi.
  const profileRole = profile?.role || 'student';
  const gradeLabel =
    profileRole === 'student' && profile?.grade
      ? t(formatGrade(profile.grade))
      : t(roleLabel[profileRole]);

  const isActive = (href: string) =>
    location.pathname === href || location.pathname.startsWith(href + '/');

  const sidebar = (
    <div className="flex h-full flex-col gap-6 px-4 py-6">
      <Link to="/" className="flex items-center gap-2.5 px-2">
        <img src="/images/logo.png" alt="Keleshek AI" className="h-9 w-9 object-contain" />
        <span className="font-display text-lg font-extrabold tracking-tight">
          <span className="text-keleshek-ink">Keleshek</span>
          <span className="text-keleshek-purple-dark">AI</span>
        </span>
      </Link>

      <nav className="flex flex-1 flex-col gap-1 overflow-y-auto">
        {shellLinks.map(link => {
          const active = isActive(link.href);
          return (
            <Link
              key={link.href}
              to={link.href}
              aria-current={active ? 'page' : undefined}
              className={`group flex items-center gap-3 rounded-2xl border px-3.5 py-2.5 text-sm font-medium transition-colors ${
                active
                  ? 'border-keleshek-border bg-white font-semibold text-keleshek-purple-dark'
                  : 'border-transparent text-keleshek-muted hover:bg-white hover:text-keleshek-ink'
              }`}
            >
              <span
                className={`flex h-8 w-8 items-center justify-center rounded-xl transition-colors ${
                  active ? 'bg-keleshek-purple-dark text-white' : 'bg-white text-keleshek-muted group-hover:text-keleshek-ink'
                }`}
              >
                <link.icon size={16} />
              </span>
              {t(link.label)}
              {active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-keleshek-purple" />}
            </Link>
          );
        })}
      </nav>

      {/* Murojaat — ro'yxatning PASTIDA: qidirib topish shart bo'lmagan
          joyda tursin. Chiziqdan yuqoridagilar bo'lim, pastdagilari yordam. */}
      <div className="mt-1 border-t border-keleshek-border pt-2">
        {shellBottomLinks.map(link => {
          const active = isActive(link.href);
          return (
            <Link
              key={link.href}
              to={link.href}
              aria-current={active ? 'page' : undefined}
              className={`group flex items-center gap-3 rounded-2xl border px-3.5 py-2.5 text-sm font-medium transition-colors ${
                active
                  ? 'border-keleshek-border bg-white font-semibold text-keleshek-purple-dark'
                  : 'border-transparent text-keleshek-muted hover:bg-white hover:text-keleshek-ink'
              }`}
            >
              <span
                className={`flex h-8 w-8 items-center justify-center rounded-xl transition-colors ${
                  active ? 'bg-keleshek-purple-dark text-white' : 'bg-white text-keleshek-muted group-hover:text-keleshek-ink'
                }`}
              >
                <link.icon size={16} />
              </span>
              {t(link.label)}
              {active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-keleshek-purple" />}
            </Link>
          );
        })}
      </div>

      <div className="flex items-center justify-center">
        <LanguageSwitcher />
      </div>

      {/* Tarif bloki — tekis violet sirt: gradient fondan va nur dog'idan
          voz kechildi, matn esa to'liq oq (kontrast uchun). */}
      <div className="rounded-4xl bg-keleshek-purple-dark p-4 text-white">
        <div className="mb-2 flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-keleshek-purple-deep">
            <Sparkles size={15} />
          </span>
          <p className="font-display text-sm font-bold">Premium</p>
        </div>
        <p className="text-xs leading-relaxed text-white">
          {t("Kengaytirilgan kasb testi, shaxsiy yo'l xaritasi va ko'proq AI so'rovi Premiumda.")}
        </p>
        <Link
          to="/narxlar"
          className="mt-3 flex w-full items-center justify-center rounded-xl bg-white px-3 py-2 text-xs font-bold text-keleshek-purple-dark transition-colors hover:bg-keleshek-purple-glow"
        >
          {t('Narxlar')}
          {premiumAmount !== null && ` · ${formatMoney(premiumAmount)}`}
        </Link>
      </div>
    </div>
  );

  return (
    <div className="relative min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[264px] border-r border-keleshek-border bg-keleshek-surface lg:block">
        {sidebar}
      </aside>

      <AnimatePresence>
        {drawerOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDrawerOpen(false)}
              className="fixed inset-0 z-50 bg-keleshek-ink/50 lg:hidden"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 26, stiffness: 260 }}
              className="fixed inset-y-0 left-0 z-50 w-[280px] border-r border-keleshek-border bg-keleshek-surface lg:hidden"
            >
              <button
                onClick={() => setDrawerOpen(false)}
                className="absolute right-3 top-5 flex h-9 w-9 items-center justify-center rounded-xl text-keleshek-muted hover:bg-white"
                aria-label={t('Menyuni yopish')}
              >
                <X size={18} />
              </button>
              {sidebar}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <div className="lg:pl-[264px]">
        <header className="sticky top-0 z-30 border-b border-keleshek-border bg-white">
          <div className="flex h-16 items-center gap-3 px-4 sm:px-6">
            <button
              onClick={() => setDrawerOpen(true)}
              className="flex h-10 w-10 items-center justify-center rounded-xl text-keleshek-muted hover:bg-keleshek-purple-glow lg:hidden"
              aria-label={t('Menyu')}
            >
              <Menu size={20} />
            </button>

            <div className="ml-auto flex items-center gap-2">
              {user && <NotificationBell />}
              <div className="relative">
                <button
                  onClick={() => setMenuOpen(open => !open)}
                  className="flex items-center gap-2.5 rounded-2xl px-2 py-1.5 transition-colors hover:bg-keleshek-purple-glow"
                >
                  <UserAvatar
                    src={profile?.avatar_url}
                    name={fullName}
                    className="h-9 w-9 text-xs"
                  />
                  <span className="hidden flex-col items-start leading-tight sm:flex">
                    <span className="text-sm font-semibold text-keleshek-ink">{fullName}</span>
                    <span className="text-xs text-keleshek-muted">{gradeLabel}</span>
                  </span>
                  <ChevronDown
                    size={14}
                    className={`hidden text-keleshek-muted transition-transform sm:block ${menuOpen ? 'rotate-180' : ''}`}
                  />
                </button>

                <AnimatePresence>
                  {menuOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -8, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -8, scale: 0.96 }}
                      transition={{ duration: 0.15 }}
                      className="absolute right-0 top-full mt-2 w-56 overflow-hidden rounded-3xl border border-keleshek-border bg-white py-1.5 shadow-card"
                    >
                      <div className="flex items-center gap-2.5 border-b border-keleshek-border px-4 py-3">
                        <UserAvatar
                          src={profile?.avatar_url}
                          name={fullName}
                          className="h-8 w-8 text-[11px]"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-keleshek-ink">{fullName}</p>
                          <p className="truncate text-xs text-keleshek-muted">{user?.email || t('Tizimga kirmagan')}</p>
                        </div>
                      </div>
                      <div className="py-1">
                        <Link
                          to="/rejaim"
                          className="flex items-center gap-3 px-4 py-2.5 text-sm text-keleshek-ink hover:bg-keleshek-purple-glow"
                        >
                          <Check size={15} className="text-keleshek-muted" />
                          {t('Mening rejam')}
                        </Link>
                        <Link
                          to="/sertifikatlar"
                          className="flex items-center gap-3 px-4 py-2.5 text-sm text-keleshek-ink hover:bg-keleshek-purple-glow"
                        >
                          <Award size={15} className="text-keleshek-muted" />
                          {t('Sertifikatlarim')}
                        </Link>
                        <Link
                          to="/sozlamalar"
                          className="flex items-center gap-3 px-4 py-2.5 text-sm text-keleshek-ink hover:bg-keleshek-purple-glow"
                        >
                          <Settings size={15} className="text-keleshek-muted" />
                          {t('Sozlamalar')}
                        </Link>
                      </div>
                      {user && (
                        <div className="border-t border-keleshek-border py-1">
                          <button
                            onClick={signOut}
                            className="flex w-full items-center gap-3 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50"
                          >
                            <LogOut size={15} />
                            {t('Chiqish')}
                          </button>
                        </div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1400px] px-4 pb-16 pt-6 sm:px-6">{children}</main>
      </div>
    </div>
  );
}
