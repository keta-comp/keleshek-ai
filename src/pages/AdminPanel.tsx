import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  Bell,
  BookOpen,
  Boxes,
  Building2,
  ClipboardCheck,
  CreditCard,
  Database,
  GraduationCap,
  LayoutDashboard,
  ListChecks,
  RefreshCw,
  Settings as SettingsIcon,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Users,
  UsersRound,
} from 'lucide-react';
import {
  EMPTY_ACCESS,
  loadAdminAccess,
  type AdminAccess,
} from '../lib/adminApi';
import { ROUTES } from '../config/routes';
import { useT } from '../i18n/hooks';
import { useAuthStore } from '../stores/authStore';
import { Badge, Button, Card, Note } from '../components/admin/ui';
import { LoadingState } from '../components/shared/StateViews';
import { OverviewSection } from '../components/admin/OverviewSection';
import { UsersSection } from '../components/admin/UsersSection';
import { TeachersSection } from '../components/admin/TeachersSection';
import {
  CareersSection,
  CategoriesSection,
  UniversitiesSection,
} from '../components/admin/CatalogSections';
import { QuestionsSection } from '../components/admin/QuestionsSection';
import { ContentSection, CoursesSection } from '../components/admin/CoursesSection';
import { ActivitySection, ReportsSection } from '../components/admin/InsightsSections';
import {
  AiSection,
  NotificationsSection,
  PaymentsSection,
  SettingsSection,
} from '../components/admin/PlatformSections';
import SuperSection from '../components/admin/SuperSection';
import OwnerSection from '../components/admin/OwnerSection';

interface Tab {
  key: string;
  label: string;
  icon: typeof LayoutDashboard;
  group: string;
  /** Faqat super_admin ko'radi — `admin_can('role_manage')` server javobiga bog'liq. */
  superOnly?: boolean;
}

const TABS: Tab[] = [
  { key: 'overview', label: 'Umumiy', icon: LayoutDashboard, group: 'Panel' },
  { key: 'students', label: "O'quvchilar", icon: GraduationCap, group: 'Foydalanuvchilar' },
  { key: 'teachers', label: 'O‘qituvchilar', icon: Users, group: 'Foydalanuvchilar' },
  { key: 'users', label: 'Barcha hisoblar', icon: UsersRound, group: 'Foydalanuvchilar' },
  { key: 'universities', label: 'Universitetlar', icon: Building2, group: 'Katalog' },
  { key: 'careers', label: 'Kasblar', icon: Boxes, group: 'Katalog' },
  { key: 'questions', label: 'Test savollari', icon: ListChecks, group: 'Katalog' },
  { key: 'categories', label: 'Kategoriyalar', icon: BookOpen, group: 'Katalog' },
  { key: 'courses', label: 'Kurslar', icon: ClipboardCheck, group: 'Kontent' },
  { key: 'content', label: 'Moderatsiya', icon: ShieldAlert, group: 'Kontent' },
  { key: 'payments', label: 'Toʻlovlar', icon: CreditCard, group: 'Moliya' },
  { key: 'ai', label: 'AI sozlamalari', icon: Sparkles, group: 'AI va tahlil' },
  { key: 'reports', label: 'Hisobotlar', icon: BarChart3, group: 'AI va tahlil' },
  { key: 'activity', label: 'Faoliyat jurnali', icon: Activity, group: 'AI va tahlil' },
  { key: 'notifications', label: 'Xabarlar', icon: Bell, group: 'Tizim' },
  { key: 'settings', label: 'Sozlamalar', icon: SettingsIcon, group: 'Tizim' },
  { key: 'super', label: 'Super-admin', icon: ShieldCheck, group: 'Huquq boshqaruvi', superOnly: true },
  { key: 'owner', label: 'Owner konsoli', icon: Database, group: 'Huquq boshqaruvi', superOnly: true },
];

export default function AdminPanel() {
  const t = useT();
  const [params, setParams] = useSearchParams();
  const [access, setAccess] = useState<AdminAccess>(EMPTY_ACCESS);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let alive = true;
    setAccess({ ...EMPTY_ACCESS, loading: true });
    void loadAdminAccess().then(value => {
      if (alive) setAccess(value);
    });
    return () => {
      alive = false;
    };
  }, [tick]);

  const visibleTabs = useMemo(
    () => TABS.filter(tab => !tab.superOnly || access.can.role_manage),
    [access.can.role_manage]
  );
  const visibleKeys = useMemo(() => new Set(visibleTabs.map(tab => tab.key)), [visibleTabs]);
  const groups = useMemo(() => Array.from(new Set(visibleTabs.map(tab => tab.group))), [visibleTabs]);

  const raw = params.get('tab') ?? 'overview';
  const tabKey = visibleKeys.has(raw) ? raw : 'overview';

  const openTab = useCallback(
    (key: string) => {
      const next = new URLSearchParams(params);
      next.set('tab', key);
      setParams(next, { replace: true });
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    },
    [params, setParams]
  );

  const active = visibleTabs.find(item => item.key === tabKey) ?? visibleTabs[0];

  if (access.loading) {
    return (
      <div className="min-h-[70vh] pt-16">
        <LoadingState label={t('Administrator ruxsati tekshirilmoqda...')} />
      </div>
    );
  }

  if (!access.reachable) {
    return (
      <Shell>
        <Card className="p-8">
          <h1 className="font-display text-xl font-extrabold">{t('Maʼlumotlar bazasiga ulanib boʻlmadi')}</h1>
          <p className="mt-2 max-w-2xl text-sm text-gray-600">
            {t('Panel serverdagi haqiqiy ruxsatlarni soʻraydi (`admin_can`). Soʻrov javobsiz qoldi, shuning uchun bu yerda hech qanday maʼlumot koʻrsatilmayapti — taxminiy statistika chizishdan koʻra bu holda qolish toʻgʻri.')}
          </p>
          <div className="mt-5 rounded-2xl bg-gray-950 p-4 font-mono text-xs text-gray-100">
            <p className="text-gray-400">{t('# lokal stackni yoqish')}</p>
            <p>node local-stack/cli.mjs start</p>
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Button icon={RefreshCw} onClick={() => setTick(x => x + 1)}>
              {t('Qayta urinish')}
            </Button>
            <Link to={ROUTES.dashboard} className="text-sm font-semibold text-keleshek-purple-dark hover:underline">
              {t('Panelga qaytish')}
            </Link>
          </div>
        </Card>
      </Shell>
    );
  }

  if (!access.isAdmin) {
    return (
      <Shell>
        <Card className="p-8">
          <Badge tone="bad">{t('Ruxsat yoʻq')}</Badge>
          <h1 className="mt-3 font-display text-xl font-extrabold">{t('Bu sahifa administratorlar uchun')}</h1>
          <p className="mt-2 max-w-2xl text-sm text-gray-600">
            {t('Server hisobingizda admin ruxsati yoʻqligini aytdi. Menyu yoki tugmalar yashirinishi yetarli emas — har bir administrator amali bazada tekshiriladi, shuning uchun bu sahifa ham, undagi soʻrovlar ham sizga boʻsh qaytadi.')}
          </p>
          <div className="mt-5">
            <Link to={ROUTES.dashboard} className="text-sm font-semibold text-keleshek-purple-dark hover:underline">
              {t('Oʻz panelimga oʻtish')}
            </Link>
          </div>
        </Card>
      </Shell>
    );
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-keleshek-ink sm:text-3xl">
              {t('Boshqaruv paneli')}
            </h1>
            <Badge tone={access.isSuper ? 'info' : 'neutral'}>
              {access.isSuper ? t('Super admin') : t('Admin')}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-gray-500">
            {t('Koʻrsatkichlar bazadan olinadi. Yozish huquqlari server tomonida cheklangan.')}
          </p>
        </div>
        <Button variant="ghost" icon={RefreshCw} onClick={() => setTick(x => x + 1)}>
          {t('Ruxsatlarni yangilash')}
        </Button>
      </header>

      <div className="mt-6 gap-7 lg:grid lg:grid-cols-[276px_minmax(0,1fr)]">
        <aside className="hidden lg:block">
          <div className="sticky top-24 rounded-[28px] border border-keleshek-border bg-white/95 p-3 shadow-[0_22px_46px_-32px_rgba(76,47,214,0.5)] backdrop-blur-md">
            <Whoami />
            <nav
              aria-label={t('Boʻlimlar')}
              className="mt-4 max-h-[calc(100vh-19rem)] space-y-5 overflow-y-auto px-1 pb-1"
            >
              {groups.map(group => (
                <div key={group}>
                  <p className="px-2 text-[11px] font-extrabold uppercase tracking-[0.14em] text-keleshek-muted">
                    {t(group)}
                  </p>
                  <ul className="mt-1.5 space-y-0.5">
                    {visibleTabs
                      .filter(tab => tab.group === group)
                      .map(tab => (
                        <li key={tab.key}>
                          <TabButton
                            tab={tab}
                            active={tab.key === tabKey}
                            onOpen={openTab}
                          />
                        </li>
                      ))}
                  </ul>
                </div>
              ))}
            </nav>
          </div>
        </aside>

        <div className="min-w-0">
          <nav
            aria-label={t('Boʻlimlar')}
            className="sticky top-16 z-30 -mx-4 overflow-x-auto border-y border-keleshek-border bg-white/95 px-4 py-3 backdrop-blur-md lg:hidden"
          >
            <div className="flex min-w-max items-center gap-6">
              {groups.map(group => (
                <div key={group} className="flex items-center gap-2">
                  <span className="px-1 text-[12.5px] font-bold uppercase tracking-wider text-keleshek-muted">
                    {t(group)}
                  </span>
                  {visibleTabs
                    .filter(tab => tab.group === group)
                    .map(tab => (
                      <TabButton
                        key={tab.key}
                        tab={tab}
                        active={tab.key === tabKey}
                        onOpen={openTab}
                        variant="chip"
                      />
                    ))}
                </div>
              ))}
            </div>
          </nav>

          <div className="mt-6">
            {tabKey === 'overview' && <OverviewSection onNavigate={openTab} />}
            {tabKey === 'students' && <UsersSection access={access} mode="students" />}
            {tabKey === 'teachers' && <TeachersSection access={access} />}
            {tabKey === 'users' && <UsersSection access={access} mode="all" />}
            {tabKey === 'universities' && <UniversitiesSection access={access} />}
            {tabKey === 'careers' && <CareersSection access={access} />}
            {tabKey === 'questions' && <QuestionsSection access={access} />}
            {tabKey === 'categories' && <CategoriesSection access={access} />}
            {tabKey === 'courses' && <CoursesSection access={access} />}
            {tabKey === 'content' && <ContentSection access={access} />}
            {tabKey === 'payments' && <PaymentsSection access={access} />}
            {tabKey === 'ai' && <AiSection access={access} />}
            {tabKey === 'reports' && <ReportsSection access={access} />}
            {tabKey === 'activity' && <ActivitySection access={access} />}
            {tabKey === 'notifications' && <NotificationsSection access={access} />}
            {tabKey === 'settings' && <SettingsSection access={access} />}
            {tabKey === 'super' && <SuperSection access={access} onReloadAccess={() => setTick(x => x + 1)} />}
            {tabKey === 'owner' && <OwnerSection access={access} onReloadAccess={() => setTick(x => x + 1)} />}
          </div>
        </div>
      </div>

      <footer className="mt-10 border-t border-keleshek-border pt-5">
        <Note>
          {t('“{label}” boʻlimidagi yozuvlar bazada', { label: t(active.label) })}{' '}
          <code className="text-xs">{guardOf(tabKey)}</code>{' '}
          {t('orqali tekshiriladi. UI gating yozilmasa ham, huquqsiz soʻrov serverda rad etiladi.')}
        </Note>
      </footer>
    </div>
  );
}

/**
 * Yon menyudagi bo'lim tugmasi. `variant="chip"` — tor ekrandagi gorizontal
 * chiziqli navigatsiya uchun.
 */
function TabButton({
  tab,
  active,
  onOpen,
  variant = 'sidebar',
}: {
  tab: Tab;
  active: boolean;
  onOpen: (key: string) => void;
  variant?: 'sidebar' | 'chip';
}) {
  const t = useT();
  const Icon = tab.icon;
  const label = t(tab.label);

  if (variant === 'chip') {
    return (
      <button
        type="button"
        onClick={() => onOpen(tab.key)}
        aria-current={active ? 'page' : undefined}
        className={`flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-semibold transition ${
          active
            ? 'bg-keleshek-purple-dark text-white shadow-sm'
            : 'text-keleshek-muted hover:bg-keleshek-surface hover:text-keleshek-purple-dark'
        }`}
      >
        <Icon size={15} />
        {label}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => onOpen(tab.key)}
      aria-current={active ? 'page' : undefined}
      className={`flex w-full items-center gap-2.5 rounded-2xl px-2.5 py-2 text-left text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-keleshek-purple-dark ${
        active
          ? 'bg-keleshek-purple-dark text-white shadow-[0_2px_0_rgba(60,36,168,0.35)]'
          : 'text-keleshek-ink hover:bg-keleshek-purple-glow hover:text-keleshek-purple-dark'
      }`}
    >
      <span
        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl ${
          active ? 'bg-white/18 text-white' : 'bg-keleshek-surface text-keleshek-purple-dark'
        }`}
      >
        <Icon size={15} />
      </span>
      <span className="truncate">{label}</span>
    </button>
  );
}

/**
 * Kim kirgan — `profiles` qatoridagi haqiqiy ism/avl. Profil bo'lmasa blok
 * butunlay ko'rsatilmaydi (bo'sh joyni soxta "Administrator" bilan to'ldirmaslik
 * uchun).
 */
function Whoami() {
  const t = useT();
  const profile = useAuthStore(state => state.profile);
  const name = (profile?.full_name ?? '').trim();
  if (!name) return null;
  const initial = Array.from(name)[0]?.toUpperCase() ?? '';
  const place = profile?.region || profile?.city || '';
  return (
    <div className="flex items-center gap-3 rounded-3xl bg-keleshek-surface px-3 py-3">
      {profile?.avatar_url ? (
        <img
          src={profile.avatar_url}
          alt=""
          className="h-10 w-10 shrink-0 rounded-2xl border border-keleshek-border object-cover"
        />
      ) : (
        <span
          aria-hidden="true"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-keleshek-purple-glow font-display text-base font-extrabold text-keleshek-purple-dark"
        >
          {initial}
        </span>
      )}
      <div className="min-w-0">
        <p className="truncate text-sm font-bold text-keleshek-ink">{name}</p>
        <p className="mt-0.5 truncate text-xs text-keleshek-muted">{place || t('Kirilgan hisob')}</p>
      </div>
    </div>
  );
}

/** Bu boʻlim yozuvlarini bazada qaysi tekshiruv himoya qiladi. */
function guardOf(tab: string): string {
  switch (tab) {
    case 'students':
    case 'users':
      return "require_admin('user_activate')";
    case 'teachers':
    case 'courses':
      return "require_admin('moderate_course')";
    case 'content':
      return "require_admin('moderate_course') / ('review_moderate')";
    case 'universities':
    case 'careers':
    case 'categories':
    case 'questions':
      return "jadval siyosati: is_admin()";
    case 'payments':
      return "require_admin('payment_verify')";
    case 'ai':
      return "require_admin('ai_settings')";
    case 'notifications':
      return "require_admin('announce')";
    case 'settings':
      return "require_admin('settings_write')";
    case 'super':
      return "require_admin('role_manage')";
    case 'owner':
      return "require_admin('owner_console')";
    default:
      return "require_admin('view')";
  }
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-16 sm:px-6">{children}</div>
  );
}
