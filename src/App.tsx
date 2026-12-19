import { lazy, Suspense, useEffect, useState } from 'react';
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Outlet,
  Navigate,
  useLocation,
} from 'react-router-dom';
import Navbar from './components/Navbar';
import AppShell from './components/AppShell';
import Footer from './components/Footer';
import LanguageSwitcher from './components/LanguageSwitcher';
import ConfigBanner from './components/shared/ConfigBanner';
import OfflineBanner from './components/shared/OfflineBanner';
import AiAssistantWidget from './components/shared/AiAssistantWidget';
import { ErrorState, LoadingState } from './components/shared/StateViews';
import { useAuthStore } from './stores/authStore';
import { useT } from './i18n/hooks';
import useHashScroll from './hooks/useHashScroll';
import { ROUTES, ROLE_DASHBOARD } from './config/routes';
import { useRouteMeta } from './lib/pageSeo';
import './App.css';

const Home = lazy(() => import('./pages/Home'));
const About = lazy(() => import('./pages/About'));
const Test = lazy(() => import('./pages/Test'));
const Results = lazy(() => import('./pages/Results'));
const CareerDetail = lazy(() => import('./pages/CareerDetail'));
const Careers = lazy(() => import('./pages/Careers'));
const Universities = lazy(() => import('./pages/Universities'));
const Directions = lazy(() => import('./pages/Directions'));
const Mentors = lazy(() => import('./pages/Mentors'));
const Pricing = lazy(() => import('./pages/Pricing'));
const Auth = lazy(() => import('./pages/Auth'));
const ResetPassword = lazy(() => import('./pages/ResetPassword'));
const Settings = lazy(() => import('./pages/Settings'));
const StudentDashboard = lazy(() => import('./pages/StudentDashboard'));
const TeacherDashboard = lazy(() => import('./pages/TeacherDashboard'));
const MentorDashboard = lazy(() => import('./pages/MentorDashboard'));
const Courses = lazy(() => import('./pages/Courses'));
const CourseDetail = lazy(() => import('./pages/CourseDetail'));
const MyLearning = lazy(() => import('./pages/MyLearning'));
const Certificates = lazy(() => import('./pages/Certificates'));
const Feedback = lazy(() => import('./pages/Feedback'));
const Legal = lazy(() => import('./pages/Legal'));
const CertificateVerify = lazy(() => import('./pages/CertificateVerify'));
const Roadmap = lazy(() => import('./pages/Roadmap'));
const AIAnalysis = lazy(() => import('./pages/AIAnalysis'));
const AiMentor = lazy(() => import('./pages/AiMentor'));
const AdminPanel = lazy(() => import('./pages/AdminPanel'));
const NotFound = lazy(() => import('./pages/NotFound'));

function RouteFallback() {
  const t = useT();
  return (
    <div className="min-h-[60vh]">
      <LoadingState label={t('Sahifa yuklanmoqda...')} />
    </div>
  );
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);
  return null;
}

/**
 * Kirish va parolni tiklash sahifalari Navbar/Footer shakliga
 * kirmaydi — til almashtirgich shu yerda suzib yuruvchi blok bo'ladi.
 */
function StandaloneRouteSwitcher() {
  const { pathname } = useLocation();
  const standalone = [ROUTES.auth, ROUTES.resetPassword];
  if (!standalone.some(route => pathname === route || pathname.startsWith(route + '/'))) return null;
  return (
    <div className="pointer-events-none fixed right-4 top-4 z-50 sm:right-6 sm:top-6">
      <div className="pointer-events-auto rounded-full">
        <LanguageSwitcher />
      </div>
    </div>
  );
}

function MainLayout() {
  useHashScroll();
  return (
    <>
      <Navbar />
      <main className="flex-1">
        <Suspense fallback={<RouteFallback />}>
          <Outlet />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}

function DashboardLayout() {
  return (
    <main className="flex-1 bg-keleshek-surface min-h-screen pt-16">
      <Navbar />
      <Suspense fallback={<RouteFallback />}>
        <Outlet />
      </Suspense>
    </main>
  );
}

function StudentShellLayout() {
  return (
    <main className="min-h-screen bg-keleshek-surface">
      <AppShell>
        <Suspense fallback={<RouteFallback />}>
          <Outlet />
        </Suspense>
      </AppShell>
    </main>
  );
}

function AuthGate({ children }: { children: React.ReactNode }) {
  const t = useT();
  const { initialized } = useAuthStore();
  if (!initialized) return <LoadingState label={t("Sessiya tekshirilmoqda...")} />;
  return <>{children}</>;
}

function DashboardRouter() {
  const { profile } = useAuthStore();

  if (!profile) {
    return <Navigate to={`${ROUTES.auth}?redirect=${ROUTES.dashboard}`} replace />;
  }

  if (profile.role && profile.role !== 'student') {
    const target = ROLE_DASHBOARD[profile.role];
    if (target) return <Navigate to={target} replace />;
  }

  return <StudentDashboard />;
}

/**
 * Fail-closed: profil o‘qilmasa himoyalangan kontent umuman rendrlanmaydi.
 * `initialized === true` bo‘lishi profil borligini anglatmaydi — qator
 * rostdan yo‘q bo‘lishi yoki so‘rov javobsiz qolishi mumkin. Sababni
 * almashtirmaymiz: ikkala holatda ham kirish berilmaydi.
 */
function ProfileUnavailable() {
  const t = useT();
  const { fetchProfile } = useAuthStore();
  return (
    <ErrorState
      title={t("Profilni o‘qib bo‘lmadi")}
      description={t(
        "Himoyalangan sahifa ko‘rsatilmadi: hisob profilingiz topilmadi yoki server javob bermadi."
      )}
      onRetry={() => void fetchProfile()}
    />
  );
}

function ProtectedRoute({ children, allowedRoles }: { children: React.ReactNode; allowedRoles: string[] }) {
  const t = useT();
  const { profile, initialized, user, fetchProfile } = useAuthStore();
  // Sessiya yangilangan paytda profil `onAuthStateChange` ichida kech yoziladi,
  // shuning uchun bir qayta o‘qishga ruxsat beramiz; shundan keyin ham bo‘lmasa
  // — ochiq xato, kontent emas.
  const [rechecked, setRechecked] = useState(false);

  useEffect(() => {
    setRechecked(false);
  }, [user?.id]);

  useEffect(() => {
    if (!initialized || !user || profile) return;
    void fetchProfile().finally(() => setRechecked(true));
  }, [initialized, user, profile, fetchProfile]);

  if (!initialized) return <LoadingState label={t("Ruxsat tekshirilmoqda...")} />;

  if (!user) {
    return <Navigate to={ROUTES.auth} replace />;
  }

  if (!profile) {
    return rechecked ? <ProfileUnavailable /> : <LoadingState label={t('Profil tekshirilmoqda...')} />;
  }

  if (!allowedRoles.includes(profile.role || '')) {
    return <Navigate to={ROUTES.dashboard} replace />;
  }

  return <>{children}</>;
}

function AppContent() {
  const { initialize } = useAuthStore();
  // Kasb testini topshirayotganda suzuvchi robot va uning pufakchasi savol
  // matnini bosadi va javob tugmalarini qoplaydi — test yo'lidanda umuman
  // chiqmaydi (natijalar sahifasida yana kerak).
  const { pathname } = useLocation();
  const onTestPath = pathname === ROUTES.test || pathname.startsWith(`${ROUTES.test}/`);
  // Panellarda robot pastki-o‘ng burchakni egallaydi va tugmalarni bosib
  // qo‘yadi (kurs tahrirchidagi «Modul qo‘shish» urib bo‘lmagan) — bu yerda yo‘q.
  const onPanelPath = pathname.startsWith(ROUTES.teacherDashboard) || pathname.startsWith(ROUTES.adminDashboard);

  useRouteMeta();

  useEffect(() => {
    void initialize();
  }, [initialize]);

  return (
    <div className="min-h-screen bg-white flex flex-col">
      <ScrollToTop />
      <StandaloneRouteSwitcher />
      <Routes>
        {/* Auth — alohida, menyusiz */}
        <Route path={ROUTES.auth} element={<Suspense fallback={<RouteFallback />}><Auth /></Suspense>} />
        <Route
          path={ROUTES.resetPassword}
          element={<Suspense fallback={<RouteFallback />}><ResetPassword /></Suspense>}
        />

        {/* O'quvchi paneli — yon menyu qobig'i */}
        <Route element={<StudentShellLayout />}>
          <Route path={ROUTES.dashboard} element={<AuthGate><DashboardRouter /></AuthGate>} />
          <Route path={ROUTES.test} element={<Test />} />
          <Route path={ROUTES.results} element={<Results />} />
          <Route path={ROUTES.roadmap} element={<Roadmap />} />
          <Route path={ROUTES.aiAnalysis} element={<AIAnalysis />} />
          <Route path={ROUTES.mentor} element={<AiMentor />} />
          <Route path={ROUTES.careers} element={<Careers />} />
          <Route path={`${ROUTES.careers}/:slug`} element={<CareerDetail />} />
          <Route path={ROUTES.myLearning} element={<MyLearning />} />
          <Route path={ROUTES.certificates} element={<Certificates />} />
          <Route path={ROUTES.feedback} element={<Feedback />} />
        </Route>

        {/* Rol panellari — navbar bor, footer yo'q */}
        <Route element={<DashboardLayout />}>
          <Route
            path={ROUTES.teacherDashboard}
            element={
              <ProtectedRoute allowedRoles={['teacher', 'admin', 'super_admin']}>
                <TeacherDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path={ROUTES.mentorDashboard}
            element={
              <ProtectedRoute allowedRoles={['mentor', 'admin', 'super_admin']}>
                <MentorDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path={ROUTES.adminDashboard}
            element={
              <ProtectedRoute allowedRoles={['admin', 'super_admin']}>
                <AdminPanel />
              </ProtectedRoute>
            }
          />
        </Route>

        {/* Ommaviy sahifalar */}
        <Route element={<MainLayout />}>
          <Route path={ROUTES.home} element={<Home />} />
          <Route path={ROUTES.about} element={<About />} />
          <Route path={ROUTES.universities} element={<Universities />} />
          <Route path={ROUTES.directions} element={<Directions />} />
          <Route path={ROUTES.mentors} element={<Mentors />} />
          <Route path={ROUTES.pricing} element={<Pricing />} />
          <Route path={ROUTES.settings} element={<Settings />} />
          <Route path={ROUTES.courses} element={<Courses />} />
          <Route path={`${ROUTES.courses}/:id`} element={<CourseDetail />} />
          {/* Huquqiy sahifalar — ochiq: ro'yxatdan o'tishdagi rozilik havolasi shu yerga boradi. */}
          <Route path={ROUTES.terms} element={<Legal kind="terms" />} />
          <Route path={ROUTES.privacy} element={<Legal kind="privacy" />} />
          {/* Sertifikat raqami — ochiq tekshirish sahifasi (sessiya talab qilinmaydi). */}
          <Route path={`${ROUTES.certificate}/:number`} element={<CertificateVerify />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
      {/* Suzuvchi AI yordamchi — barcha sahifalarda, kasb testi va panellardan tashqari. */}
      {!onTestPath && !onPanelPath && <AiAssistantWidget />}
      <OfflineBanner />
      <ConfigBanner />
    </div>
  );
}

function App() {
  return (
    <Router>
      <AppContent />
    </Router>
  );
}

export default App;
