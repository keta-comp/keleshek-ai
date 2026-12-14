import { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, ChevronDown, LogOut, Settings, LayoutDashboard, LucideIcon } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useT } from '../i18n/hooks';
import { useAuthStore } from '../stores/authStore';
import LanguageSwitcher from './LanguageSwitcher';
import UserAvatar from './shared/UserAvatar';
import {
  PUBLIC_NAV_LINKS,
  PUBLIC_NAV_MORE,
  ROLE_DASHBOARD,
  ROUTES,
  STUDENT_NAV_LINKS,
  STUDENT_NAV_MORE,
  TEACHER_NAV_LINKS,
  MENTOR_NAV_LINKS,
  ADMIN_NAV_LINKS,
} from '../config/routes';
import { formatGrade } from '../config/locality';

interface NavLink {
  href: string;
  label: string;
  icon?: LucideIcon;
}

const ROLE_LABEL: Record<string, string> = {
  student: 'O\'quvchi',
  teacher: 'O\'qituvchi',
  mentor: 'Mentor',
  admin: 'Admin',
  super_admin: 'Super admin',
  parent: 'Ota-ona',
};

const publicNavLinks: NavLink[] = PUBLIC_NAV_LINKS;
const studentNavLinks: NavLink[] = STUDENT_NAV_LINKS;
const teacherNavLinks: NavLink[] = TEACHER_NAV_LINKS;
const mentorNavLinks: NavLink[] = MENTOR_NAV_LINKS;
const adminNavLinks: NavLink[] = ADMIN_NAV_LINKS;

export default function Navbar() {
  const t = useT();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, profile, signOut } = useAuthStore();
  const userMenuRef = useRef<HTMLDivElement>(null);
  const moreMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
    setUserMenuOpen(false);
    setMoreOpen(false);
  }, [location.pathname, location.hash]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSignOut = async () => {
    setUserMenuOpen(false);
    await signOut();
    navigate('/');
  };

  const displayName = profile?.full_name || user?.email?.split('@')[0] || t('Foydalanuvchi');
  // Panel bilan bir xil qoida: o'quvchida sinf ("Talaba", "10-sinf"),
  // xodim/admin hisoblarida rol ko'rinadi.
  const navRole = profile?.role || 'student';
  const gradeLabel =
    navRole === 'student' && profile?.grade
      ? t(formatGrade(profile.grade))
      : t(ROLE_LABEL[navRole]);

  // Rol bo'yicha yuqori menyuni tanlash
  const getNavLinks = () => {
    if (!user) return publicNavLinks;
    switch (profile?.role) {
      case 'teacher':
        return teacherNavLinks;
      case 'mentor':
        return mentorNavLinks;
      case 'admin':
      case 'super_admin':
        return adminNavLinks;
      default:
        return studentNavLinks;
    }
  };

  const navLinks = getNavLinks();

  // Ikkilamchi bo'limlar desktopda «Ko'proq» menyusiga ko'chadi — qator
  // kichikroq noutbuk ekranlarida siqilib qolmasligi uchun. O'qituvchi,
  // mentor va admin menyulari dashboard tablaridan iborat: birlashtirilmaydi.
  const moreLinks = !user
    ? PUBLIC_NAV_MORE
    : profile?.role === 'teacher' || profile?.role === 'mentor' || profile?.role === 'admin' || profile?.role === 'super_admin'
      ? []
      : STUDENT_NAV_MORE;
  const primaryLinks = navLinks.filter(link => !moreLinks.some(m => m.href === link.href));

  const isLinkActive = (href: string) => {
    const [path, query] = href.split('?');
    if (location.pathname !== path && !location.pathname.startsWith(`${path}/`)) return false;
    return query ? location.search.includes(query) : true;
  };

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled ? 'bg-white shadow-card border-b border-keleshek-border' : 'bg-white'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex shrink-0 items-center gap-2.5 group">
            <img src="/images/logo.png" alt="Keleshek AI" className="h-8 w-8 object-contain" />
            <span className="whitespace-nowrap font-display text-lg font-extrabold tracking-tight">
              <span className="text-keleshek-ink">Keleshek</span>{' '}
              <span className="text-keleshek-purple-dark">AI</span>
            </span>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden lg:flex items-center gap-0.5">
            {primaryLinks.map(link => (
              <Link
                key={link.href}
                to={link.href}
                className={`whitespace-nowrap px-2.5 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                  isLinkActive(link.href)
                    ? 'text-violet-600 bg-violet-50'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                }`}
              >
                {link.icon && <link.icon size={14} className="inline mr-1.5" />}
                {t(link.label)}
              </Link>
            ))}

            {moreLinks.length > 0 && (
              <div className="relative" ref={moreMenuRef}>
                <button
                  type="button"
                  onClick={() => setMoreOpen(!moreOpen)}
                  aria-expanded={moreOpen}
                  className={`flex items-center gap-1 whitespace-nowrap px-2.5 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                    moreOpen || moreLinks.some(link => isLinkActive(link.href))
                      ? 'text-violet-600 bg-violet-50'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                  }`}
                >
                  {t("Ko'proq")}
                  <ChevronDown size={14} className={`transition-transform ${moreOpen ? 'rotate-180' : ''}`} />
                </button>

                <AnimatePresence>
                  {moreOpen && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.95, y: -8 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95, y: -8 }}
                      transition={{ duration: 0.15 }}
                      className="absolute right-0 top-full mt-2 w-48 bg-white rounded-2xl border border-gray-100 shadow-xl py-1.5 overflow-hidden"
                    >
                      {moreLinks.map(link => (
                        <Link
                          key={link.href}
                          to={link.href}
                          onClick={() => setMoreOpen(false)}
                          className={`flex items-center gap-3 px-4 py-2.5 text-sm transition-colors ${
                            isLinkActive(link.href)
                              ? 'text-violet-600 bg-violet-50'
                              : 'text-gray-900 hover:bg-gray-50'
                          }`}
                        >
                          {t(link.label)}
                        </Link>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}
          </nav>

          {/* Right actions */}
          <div className="hidden lg:flex items-center gap-2">
            <LanguageSwitcher className="mr-1" />
            {user ? (
              <>
                {/* User menu */}
                <div className="relative ml-2 shrink-0 pl-2 border-l border-gray-100" ref={userMenuRef}>
                  <button
                    onClick={() => setUserMenuOpen(!userMenuOpen)}
                    className="flex items-center gap-2 rounded-xl px-2 py-1.5 hover:bg-gray-50 transition-all"
                  >
                    <UserAvatar
                      src={profile?.avatar_url}
                      name={displayName}
                      gradient="from-violet-500 to-purple-600"
                      className="h-8 w-8 text-xs"
                    />
                    <div className="flex flex-col items-start gap-[3px]">
                      <span className="text-xs font-semibold text-gray-900 leading-none max-w-[80px] truncate">{displayName}</span>
                      <span className="hidden xl:block text-[11px] leading-none text-gray-500">{gradeLabel}</span>
                    </div>
                    <ChevronDown size={14} className={`text-gray-500 transition-transform ${userMenuOpen ? 'rotate-180' : ''}`} />
                  </button>

                  <AnimatePresence>
                    {userMenuOpen && (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: -8 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: -8 }}
                        transition={{ duration: 0.15 }}
                        className="absolute right-0 top-full mt-2 w-52 bg-white rounded-2xl border border-gray-100 shadow-xl py-1.5 overflow-hidden"
                      >
                        {/* User info header */}
                        <div className="px-4 py-3 border-b border-gray-100">
                          <p className="text-sm font-semibold text-gray-900 truncate">{displayName}</p>
                          <p className="text-xs text-gray-500 truncate">{user.email}</p>
                        </div>

                        <div className="py-1">
                          <Link
                            to={ROLE_DASHBOARD[profile?.role || 'student'] || ROUTES.dashboard}
                            className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-900 hover:bg-gray-50 transition-colors"
                          >
                            <LayoutDashboard size={15} className="text-gray-500" />
                            {t('Panelim')}
                          </Link>
                          <Link
                            to={ROUTES.settings}
                            className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-900 hover:bg-gray-50 transition-colors"
                          >
                            <Settings size={15} className="text-gray-500" />
                            {t('Sozlamalar')}
                          </Link>
                        </div>

                        <div className="border-t border-gray-100 py-1">
                          <button
                            onClick={handleSignOut}
                            className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors"
                          >
                            <LogOut size={15} />
                            {t('Chiqish')}
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/kirish"
                  className="px-4 py-2 text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors"
                >
                  {t('Kirish')}
                </Link>
                <Link
                  to="/kirish?mode=signup"
                  className="px-4 py-2 bg-violet-600 hover:bg-violet-700 text-white text-sm font-semibold rounded-xl transition-all shadow-sm hover:shadow-md hover:shadow-violet-500/25"
                >
                  {t("Ro'yxatdan o'tish")}
                </Link>
              </div>
            )}
          </div>

          {/* Mobile toggle */}
          <button
            type="button"
            aria-label={t('Menyu')}
            aria-expanded={menuOpen}
            className="lg:hidden w-9 h-9 rounded-lg flex items-center justify-center text-gray-500 hover:bg-gray-50"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="lg:hidden border-t border-gray-100 bg-white"
          >
            <div className="px-4 py-3 space-y-1">
              {navLinks.map(link => (
                <Link
                  key={link.href}
                  to={link.href}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                    location.pathname === link.href
                      ? 'text-violet-600 bg-violet-50'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                  }`}
                >
                  {'icon' in link && link.icon && <link.icon size={16} />}
                  {t(link.label)}
                </Link>
              ))}

              <div className="border-t border-gray-100 py-2">
                <LanguageSwitcher />
              </div>

              <div className="pt-2 border-t border-gray-100">
                {user ? (
                  <>
                    <div className="flex items-center gap-3 px-3 py-2.5 mb-1">
                      <UserAvatar
                        src={profile?.avatar_url}
                        name={displayName}
                        gradient="from-violet-500 to-purple-600"
                        className="h-8 w-8 text-xs"
                      />
                      <div>
                        <p className="text-sm font-semibold text-gray-900">{displayName}</p>
                        <p className="text-xs text-gray-500">{user.email}</p>
                      </div>
                    </div>
                    <button
                      onClick={handleSignOut}
                      className="w-full flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm text-red-600 hover:bg-red-50 transition-colors"
                    >
                      <LogOut size={15} />
                      {t('Chiqish')}
                    </button>
                  </>
                ) : (
                  <div className="space-y-2">
                    <Link to="/kirish" className="block text-center py-2.5 text-sm font-medium text-gray-600 hover:text-gray-900">
                      {t('Kirish')}
                    </Link>
                    <Link to="/kirish?mode=signup" className="block text-center py-2.5 bg-violet-600 text-white text-sm font-semibold rounded-xl">
                      {t("Ro'yxatdan o'tish")}
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
