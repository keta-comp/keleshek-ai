import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Eye,
  EyeOff,
  GraduationCap,
  Loader2,
  Lock,
  Mail,
  MapPin,
  Phone,
  Sparkles,
  Target,
  User,
} from 'lucide-react';
import { useAuthStore, passwordStrength } from '../stores/authStore';
import { useCareerCatalog } from '../hooks/useCareerCatalog';
import { useUniversityCatalog } from '../hooks/useUniversityCatalog';
import { CORE_QUESTIONS, TOTAL_QUESTIONS } from '../data/assessmentBank';
import { ROUTES } from '../config/routes';
import { GRADE_OPTIONS, REGIONS } from '../config/locality';
import { isHostedSupabase, MIN_PASSWORD_LENGTH } from '../config/env';
import {
  clearAuthIntent,
  consumeAppRelayNotice,
  normalizeTelegramPayload,
  onTelegramHandoff,
  openTelegramLogin,
  prepareTelegramWidget,
  readAuthIntent,
  safeInternalPath,
  saveAuthIntent,
  startTelegramHandoff,
  useAuthProviders,
} from '../lib/authProviders';
import { formatNumber } from '../i18n';
import { useLocale, useT } from '../i18n/hooks';

type Mode = 'signin' | 'signup' | 'recover';

/**
 * Kalit — server xato matni (o'zgarmaydi), qiymat — o'zbekcha asl matn.
 * Aynan shu o'zbekcha matn `t()` ichida tarjimaga o'tadi (display paytida).
 */
const errorMessages: Record<string, string> = {
  'Invalid login credentials': "Email yoki parol noto'g'ri",
  'Email not confirmed': 'Email manzilingizni tasdiqlang',
  'User already registered': "Bu email allaqachon ro'yxatdan o'tgan",
  'Password should be at least': 'Parol juda qisqa — kamida 8 ta belgi kiriting',
  'signup is disabled': "Ro'yxatdan o'tish vaqtincha o‘chirilgan",
  'For more information': '',
  'rate limit': "Juda ko'p urinish — bir necha daqiqadan so'ng qayta urinib ko'ring",
  /* Tashqi provayder xato kodlari — server ularni texnik yiberadi,
     foydalanuvchi esa quyidagi matnni ko'radi. */
  network_offline: 'Server bilan bog‘lab bo‘lmadi. Internet aloqangizni tekshirib, qayta urinib ko‘ring.',
  oauth_url_missing: 'Google bilan kirishni boshlab bo‘lmadi. Qayta urinib ko‘ring.',
  'Unsupported provider': 'Bu kirish usuli hozir yoqilmagan — email bilan kiring.',
  provider_not_configured: 'Bu kirish usuli hozir yoqilmagan — email bilan kiring.',
  telegram_not_configured: 'Telegram orqali kirish hozir yoqilmagan — email bilan kiring.',
  telegram_invalid_hash: "Telegram ma'lumotlari tasdiqlanmadi. Qayta urinib ko‘ring.",
  telegram_stale_auth_date: 'Telegram oynasi eskirgan. Qayta urinib ko‘ring.',
  telegram_missing_fields: "Telegram ma'lumotlari to'liq kelmadi. Qayta urinib ko‘ring.",
  telegram_session_failed: "Telegram hisobi uchun sessiya ochildi, lekin kirish tugamadi. Qayta urinib ko'ring.",
  telegram_link_failed: 'Telegram hisobi profilingiz bilan bog‘lanmadi. Qayta urinib ko‘ring.',
  telegram_failed: 'Telegram orqali kirish amalga oshmadi. Qayta urinib ko‘ring.',
};

/**
 * Server xabari → foydalanuvchi tiliga. `errorMessages` qiymatlari katalogda
 * allaqachon mavjud, lekin ular `t()` orqasidan o'tmasa ru/kaa/interfeysda
 * o'zbekcha qolardi (jadval qiymatlari `i18n-audit`ga ko'rinmaydi).
 */
function translateError(msg: string, t: (source: string) => string): string {
  const lower = msg.toLowerCase();
  for (const [key, value] of Object.entries(errorMessages)) {
    if (lower.includes(key.toLowerCase())) {
      return t(value || 'Bir xatolik bo‘ldi. Qayta urinib ko‘ring.');
    }
  }
  console.warn('[auth:server]', msg);
  return t('Bir xatolik bo‘ldi. Qayta urinib ko‘ring.');
}

const grades = GRADE_OPTIONS as unknown as string[];

const regions = REGIONS as unknown as string[];

const signupRoles = [
  { value: 'student', label: "O'quvchi", hint: 'Kasb testi va yo‘l xaritasi uchun' },
  { value: 'teacher', label: "O'qituvchi", hint: 'Kurs yaratish va o‘quvchilarni kuzatish' },
  { value: 'parent', label: 'Ota-ona', hint: 'Farzand jarayonini kuzatish' },
] as const;

/* Provayder logotiplari — tashqi rasm yuklamaymiz: ikonka SVG ko'rinishida,
   shuning uchun internet sekin bo'lsa ham tugma bo'sh qolmaydi. */
function GoogleMark() {
  return (
    <svg width="16" height="16" viewBox="0 0 48 48" aria-hidden>
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.5-6.5C34.5 2.5 29.6.5 24 .5 14.6.5 6.5 6 2.7 14l7.5 5.8C12 13.5 17.5 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.5 24.5c0-1.6-.2-3.2-.5-4.7H24v9h12.7c-.6 3.2-2.3 5.9-4.9 7.7l7.4 5.7c4.3-4 6.8-9.9 6.8-17.7z" />
      <path fill="#FBBC05" d="M10.2 28.2c-.5-1.4-.7-2.8-.7-4.2s.3-2.8.7-4.2l-7.5-5.8C.9 17.4 0 20.6 0 24s.9 6.6 2.7 9.5l7.5-5.3z" />
      <path fill="#34A853" d="M24 47.5c6.4 0 11.8-2.1 15.7-5.7l-7.4-5.7c-2 1.4-4.7 2.2-8.3 2.2-6.5 0-12-4-13.8-9.6l-7.5 5.3C6.5 42 14.6 47.5 24 47.5z" />
    </svg>
  );
}

function TelegramMark() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="#29A9E1" aria-hidden>
      <path d="M21.9 4.3 18.7 19c-.2 1.1-.9 1.3-1.8.8l-5-3.7-2.4 2.3c-.3.3-.5.5-1 .5l.4-5.2 8.6-7.8c.4-.3-.1-.5-.6-.2L5.7 13.6.8 12.1c-1.1-.4-1.2-1.1.3-1.7l19.2-7.4c.9-.3 1.6.3 1.6 1.3z" />
    </svg>
  );
}

/** Telegram oyna tilini so'raydi; qo'llab-quvvatlanmagan tilda — o'zi tanlaydi. */
function telegramLang(locale: string): string | undefined {
  if (locale === 'uz') return 'uz';
  if (locale === 'ru') return 'ru';
  if (locale === 'en') return 'en';
  return undefined;
}

interface FeatureCard {
  icon: typeof Target;
  title: string;
  /** `{n}` — savollar soni joyiga qo'yiladi. */
  desc: string;
  vars?: Record<string, number>;
}

const features: FeatureCard[] = [
  {
    icon: Target,
    title: 'AI kasb testi',
    desc: "Qiziqishingizga mos yo‘nalishni {n} savolda toping",
    vars: { n: CORE_QUESTIONS },
  },
  { icon: GraduationCap, title: 'Universitetlar bazasi', desc: "O'zbekistondagi OTMlar, grant va ballar" },
  { icon: BookOpen, title: 'Kurslar bozori', desc: 'Mualliflar tayyorlagan amaliy kurslar' },
  { icon: Sparkles, title: 'AI Mentor', desc: "Rejangiz bo'yicha 24/7 shaxsiy maslahatchi" },
];

const labelCls = 'mb-1.5 block text-sm font-semibold text-keleshek-ink';
const fieldCls =
  'w-full rounded-2xl border border-keleshek-border bg-white px-4 py-3 text-sm text-keleshek-ink outline-none transition-colors placeholder:text-keleshek-muted focus:border-keleshek-purple focus:ring-4 focus:ring-keleshek-purple/10';

export default function Auth() {
  const t = useT();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { signIn, signUp, requestPasswordReset, signInWithGoogle, signInWithTelegram, confirmSignupRole, loading, user } =
    useAuthStore();
  const providers = useAuthProviders();
  const locale = useLocale();
  const catalog = useUniversityCatalog();
  const careerCatalog = useCareerCatalog();

  const initialMode: Mode =
    searchParams.get('mode') === 'signup' ? 'signup' : searchParams.get('mode') === 'recover' ? 'recover' : 'signin';

  const [mode, setMode] = useState<Mode>(initialMode);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'student' | 'teacher' | 'parent'>('student');
  const [grade, setGrade] = useState('10-sinf');
  const [region, setRegion] = useState(regions[0]);
  const [school, setSchool] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [awaitingEmail, setAwaitingEmail] = useState(false);

  const isSignup = mode === 'signup';
  const isRecover = mode === 'recover';
  const strength = passwordStrength(password);
  /* Alohida onboarding endi yo'q: ro'yxatdan o'tgan o'quvchi darhol kasb
     testiga kiradi (testda «o'tkazib yuborish» tugmasi bor), boshqa rollar
     esa o'z paneliga. `redirect` parametri bo'lsa — u ustun, lekin faqat
     shu saytning ichki yo'li bo'lsa (tashqi manzil e'tiborga olinmaydi). */
  const redirectAfter =
    safeInternalPath(searchParams.get('redirect')) ||
    (isSignup && role === 'student' ? ROUTES.test : ROUTES.dashboard);

  const switchMode = (m: Mode) => {
    setMode(m);
    setError(null);
    setInfo(null);
    setSuccess(false);
    setAwaitingEmail(false);
  };

  /* `?mode=` sahifa qayta yuklanmasdan o'zzatdan o'zgarsa (menyu havolasi),
     forma eski rejimda qolmasin. */
  useEffect(() => {
    if (mode !== initialMode) switchMode(initialMode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialMode]);

  const [busy, setBusy] = useState<null | 'google' | 'telegram'>(null);
  const hasProviders = providers.google || providers.telegramBotId !== null;
  const returnedRef = useRef(false);
  const telegramDoneRef = useRef(false);

  /* Provayderdan qaytish: Google sessiyani URL orqali olib keladi va
     supabase-js uni o'zi o'qiydi. Qolgan ish — tanlangan roltni yozib,
     foydalanuvchini bormoqchi bo'lgan sahifasiga qaytarish. */
  useEffect(() => {
    const intent = readAuthIntent();
    if (!intent || !user || returnedRef.current) return;
    returnedRef.current = true;
    (async () => {
      await confirmSignupRole(intent.role);
      clearAuthIntent();
      navigate(intent.redirect, { replace: true });
    })();
  }, [user, confirmSignupRole, navigate]);

  /* Skript oldindan yuklanadi: `window.open` faqat bosilgan paytda ruxsat
     oladi, shu bosish ichida skriptni kutib qolsak — oyna bloklanadi. */
  useEffect(() => {
    if (providers.telegramBotId !== null) prepareTelegramWidget();
  }, [providers.telegramBotId]);

  const startGoogle = async () => {
    if (isSignup && !accepted) return setError(t('Foydalanish shartlariga rozilik bildiring'));
    setError(null);
    setBusy('google');
    saveAuthIntent(redirectAfter, role);
    const { error: err } = await signInWithGoogle();
    if (err) {
      setBusy(null);
      clearAuthIntent();
      return setError(translateError(err, t));
    }
    /* Xato bo'lmasa — brauzer Google sahifasiga ketmoqda. */
  };

  const completeTelegram = useCallback(
    async (raw: unknown) => {
      const payload = normalizeTelegramPayload(raw);
      if (!payload) return; // oyna yopildi yoki foydalanuvchi rad etdi
      if (telegramDoneRef.current) return; // bitta tasdiqlash — bitta kirish urinishi
      telegramDoneRef.current = true;
      setBusy(null);
      const { error: err } = await signInWithTelegram(payload);
      if (err) {
        clearAuthIntent();
        setError(translateError(err, t));
      }
      /* Muvaffaqiyatda sessiya o'rnatiladi — yuqoridagi effekt qaytaradi. */
    },
    [signInWithTelegram, t],
  );

  /* Telegram oynasi qaytgan holat: popup `postMessage` qilsa uni skriptning o'zi
     yetkazadi; yangi tab'ga aylansa yoki `return_to` orqali qaytsa — payload shu
     sahifaning hash'ida qoladi va uni biz o'qib asl ko'zmaga uzatamiz. */
  useEffect(() => {
    const stop = onTelegramHandoff({
      onPayload: payload => void completeTelegram(payload),
      onRelayed: () => {
        telegramDoneRef.current = true;
        setBusy(null);
        setInfo(t('Telegram tasdiqlandi. Bu oynani yopishingiz mumkin — kirish avvalgi sahifada davom etadi.'));
        window.close();
      },
    });
    startTelegramHandoff();
    if (consumeAppRelayNotice()) {
      setInfo(t('Telegram tasdiqlandi — ilovaga o‘tkazilmoqda. Bu oynani yopishingiz mumkin.'));
    }
    return stop;
  }, [completeTelegram, t]);

  const startTelegram = () => {
    if (isSignup && !accepted) return setError(t('Foydalanish shartlariga rozilik bildiring'));
    setError(null);
    setInfo(null);
    telegramDoneRef.current = false;
    saveAuthIntent(redirectAfter, role);
    setBusy('telegram');
    const status = openTelegramLogin(providers.telegramBotId ?? 0, telegramLang(locale), raw => {
      if (raw) void completeTelegram(raw);
      else setBusy(null); /* oyna yopildi — tasdiqlash bo'lmadi */
    });
    if (status !== 'opened') {
      setBusy(null);
      clearAuthIntent();
      setError(
        t("Telegram oynasi ochilmadi. Brauzerda yangi oynalarni bloklashni o‘chirib, qayta urinib ko‘ring."),
      );
    }
    /* Oyna yopilib hech narsa kelmasa ham tugma abadiy aylanib qolmaydi: natija
       keyinroq yetib kelsa — kirish baribir davom etadi. */
    window.setTimeout(() => setBusy(prev => (prev === 'telegram' && !telegramDoneRef.current ? null : prev)), 90_000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);

    if (isRecover) {
      const { error: err } = await requestPasswordReset(email.trim());
      if (err) return setError(translateError(err, t));
      setSuccess(true);
      return;
    }

    if (isSignup) {
      if (!firstName.trim() || !lastName.trim()) return setError(t('Ism va familiyangizni kiriting'));
      if (password.length < MIN_PASSWORD_LENGTH) return setError(t('Parol kamida 8 ta belgidan iborat bo‘lishi kerak'));
      if (phone.trim().length !== 9) return setError(t('Telefon raqamini 9 ta raqam bilan kiriting'));
      if (!accepted) return setError(t('Foydalanish shartlariga rozilik bildiring'));

      const fullName = `${firstName.trim()} ${lastName.trim()}`;

      const { error: err, needsConfirmation } = await signUp({
        email: email.trim(),
        password,
        fullName,
        role,
        phone: `+998${phone.trim()}`,
        grade,
        region,
        school: school.trim() || undefined,
      });
      if (err) return setError(translateError(err, t));
      setSuccess(true);
      setAwaitingEmail(Boolean(needsConfirmation));
      if (needsConfirmation) return;
      setTimeout(() => navigate(redirectAfter), 900);
    } else {
      const { error: err } = await signIn(email.trim(), password);
      if (err) return setError(translateError(err, t));
      navigate(redirectAfter);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      {/* Chap panel — foto + afzalliklar */}
      <div className="relative hidden overflow-hidden bg-keleshek-ink lg:block">
        <img
          src="/images/photos/student-girl.jpg"
          alt={t("Talaba o'quvchi")}
          className="absolute inset-0 h-full w-full object-cover opacity-70"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-keleshek-purple-deep/85 via-keleshek-ink/80 to-keleshek-ink/95" />
        <div className="grain absolute inset-0" />

        <div className="relative flex h-full flex-col justify-between p-12">
          <Link to="/" className="flex items-center gap-2.5">
            <img src="/images/logo.png" alt="Keleshek AI" className="h-10 w-10 object-contain" />
            <span className="font-display text-xl font-extrabold text-white">
              Keleshek<span className="text-keleshek-purple-mist">AI</span>
            </span>
          </Link>

          <div className="max-w-md">
            <h2 className="font-display text-4xl font-extrabold leading-tight text-white">
              {t('Kelajagingizni AI bilan kashf eting')}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-keleshek-purple-mist">
              {t("Kasb testi, shaxsiy yo'l xaritasi, universitetlar va kurslar — hammasi bitta platformada.")}
            </p>

            {/* Afzalliklar ro'yxati — shisha plitkalar o'rniga 1px bo'luvchi
                chiziqli ro'yxat: matn to'g'ridan-to'g'ri qoraytirilgan foto
                ustida o'qiladi. */}
            <div className="mt-8 divide-y divide-white/20 border-y border-white/20">
              {features.map((f, i) => (
                <motion.div
                  key={f.title}
                  initial={{ opacity: 0, x: -16 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.15 + i * 0.08 }}
                  className="flex items-center gap-4 py-3.5"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-keleshek-purple-dark text-white">
                    <f.icon size={18} />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-white">{t(f.title)}</p>
                    <p className="text-xs text-keleshek-purple-mist">{t(f.desc, f.vars)}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>

          <div className="flex max-w-md items-start justify-between gap-4 border-t border-white/20 pt-5">
            {[
              { value: careerCatalog ? formatNumber(careerCatalog.list.length) : '—', label: "Kasb yo'nalishi" },
              { value: catalog ? formatNumber(catalog.list.length) : '—', label: 'Universitet bazada' },
              { value: formatNumber(TOTAL_QUESTIONS), label: 'Bankdagi test savollari' },
            ].map((s, i) => (
              <div key={s.label} className={`min-w-0 flex-1 ${i > 0 ? 'border-l border-white/20 pl-4' : ''}`}>
                <p className="font-display text-xl font-bold text-white">{s.value}</p>
                <p className="text-xs text-keleshek-purple-mist">{t(s.label)}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* O'ng panel — forma */}
      <div className="flex items-center justify-center bg-keleshek-surface px-4 py-10 sm:px-8">
        <div className="w-full max-w-[460px]">
          <Link to="/" className="mb-7 flex items-center gap-2.5 lg:hidden">
            <img src="/images/logo.png" alt="Keleshek AI" className="h-9 w-9 object-contain" />
            <span className="font-display text-lg font-extrabold text-keleshek-ink">
              Keleshek<span className="text-keleshek-purple-dark">AI</span>
            </span>
          </Link>

          {!isRecover && (
            <div className="rounded-2xl border border-keleshek-border bg-keleshek-surface p-1.5">
              {(['signup', 'signin'] as const).map(m => (
                <button
                  key={m}
                  onClick={() => switchMode(m)}
                  className={`w-full rounded-xl py-2.5 text-sm font-semibold transition-colors ${
                    mode === m
                      ? 'bg-keleshek-purple-dark text-white'
                      : 'text-keleshek-muted hover:bg-white hover:text-keleshek-ink'
                  }`}
                >
                  {m === 'signin' ? t('Kirish') : t("Ro'yxatdan o'tish")}
                </button>
              ))}
            </div>
          )}

          <AnimatePresence mode="wait">
            <motion.div
              key={mode}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.2 }}
              className="mt-7"
            >
              {isRecover && (
                <button
                  type="button"
                  onClick={() => switchMode('signin')}
                  className="mb-4 flex items-center gap-1.5 text-sm font-semibold text-keleshek-muted transition-colors hover:text-keleshek-ink"
                >
                  <ArrowLeft size={15} /> {t('Kirish sahifasiga qaytish')}
                </button>
              )}

              <h1 className="font-display text-2xl font-extrabold text-keleshek-ink">
                {isRecover
                  ? t('Parolni tiklash')
                  : isSignup
                    ? t('Hisobingizni yarating')
                    : t('Xush kelibsiz!')}
              </h1>
              <p className="mt-1 text-sm text-keleshek-muted">
                {isRecover
                  ? isHostedSupabase
                    ? t('Email manzilingizni kiriting — tiklash havolasini yuboramiz')
                    : t('Bu muhitda elektron pochta yuborilmaydi — parolni Sozlamalar sahifasidan o‘zgartirasiz')
                  : isSignup
                    ? t("Bir daqiqada ro'yxatdan o'ting va kasb yo'nalishingizni toping")
                    : t('Email va parolingizni kiriting')}
              </p>

              {isRecover && !isHostedSupabase ? (
                <div className="mt-7 rounded-3xl border border-amber-200 bg-amber-50 p-6 text-center">
                  <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-100 text-amber-700">
                    <Mail size={26} />
                  </span>
                  <h3 className="mt-4 font-display text-lg font-bold text-keleshek-ink">
                    {t('Bu muhitda parolni tiklab bo‘lmaydi')}
                  </h3>
                  <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-keleshek-muted">
                    {t(
                      'Elektron pochta ulanishi sozlanmagan, shuning uchun tiklash havolasi ham kelmaydi. Tizimga kirib, Sozlamalar sahifasidan parolni yangilang.',
                    )}
                  </p>
                  <button
                    type="button"
                    onClick={() => switchMode('signin')}
                    className="btn-primary mt-5 flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-sm font-semibold text-white"
                  >
                    {t('Kirish sahifasiga qaytish')}
                    <ArrowRight size={16} />
                  </button>
                </div>
              ) : success ? (
                <div className="mt-8 flex flex-col items-center py-10 text-center">
                  <span className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                    <CheckCircle2 size={32} />
                  </span>
                  <h3 className="mt-4 font-display text-lg font-bold text-keleshek-ink">
                    {isRecover
                      ? t('Havola yubordik')
                      : isSignup
                        ? t('Hisob yaratildi')
                        : t('Tayyor')}
                  </h3>
                  <p className="mt-1 max-w-xs text-sm text-keleshek-muted">
                    {isRecover
                      ? t('{email} manziliga tiklash havolasi yuborildi. Havolani ochib, yangi parol kiriting.', { email })
                      : awaitingEmail
                        ? t('Email tasdiqlash so‘ralgan bo‘lishi mumkin — kelgan xatdagi havolani oching.')
                        : t('Hisobingiz tayyor, panele o‘tkazilmoqda…')}
                  </p>
                  {!isRecover && (
                    <button
                      type="button"
                      onClick={() => switchMode('signin')}
                      className="mt-5 text-sm font-semibold text-keleshek-purple-dark hover:underline"
                    >
                      {t('Kirishga o‘tish')}
                    </button>
                  )}
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                  {isSignup && (
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className={labelCls} htmlFor="firstname">{t('Ism')}</label>
                        <div className="relative">
                          <User size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-keleshek-muted" />
                          <input
                            id="firstname"
                            value={firstName}
                            onChange={e => setFirstName(e.target.value)}
                            placeholder={t('Ismingiz')}
                            className={`${fieldCls} pl-11`}
                          />
                        </div>
                      </div>
                      <div>
                        <label className={labelCls} htmlFor="lastname">{t('Familiya')}</label>
                        <input
                          id="lastname"
                          value={lastName}
                          onChange={e => setLastName(e.target.value)}
                          placeholder={t('Yusupova')}
                          className={fieldCls}
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <label className={labelCls} htmlFor="email">{t('Email')}</label>
                    <div className="relative">
                      <Mail size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-keleshek-muted" />
                      <input
                        id="email"
                        type="email"
                        required
                        value={email}
                        onChange={e => setEmail(e.target.value)}
                        placeholder="email@example.com"
                        className={`${fieldCls} pl-11`}
                      />
                    </div>
                  </div>

                  {isSignup && (
                    <div>
                      <label className={labelCls} htmlFor="phone">{t('Telefon')}</label>
                      <div className="flex gap-2">
                        <span className="flex items-center gap-1.5 rounded-2xl border border-keleshek-border bg-white px-3.5 text-sm font-semibold text-keleshek-ink">
                          <span className="text-base leading-none">uz</span>
                          +998
                        </span>
                        <div className="relative flex-1">
                          <Phone size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-keleshek-muted" />
                          <input
                            id="phone"
                            inputMode="numeric"
                            value={phone}
                            onChange={e => setPhone(e.target.value.replace(/\D/g, '').slice(0, 9))}
                            placeholder="90 123 45 67"
                            className={`${fieldCls} pl-11`}
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {!isRecover && (
                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label className="text-sm font-semibold text-keleshek-ink" htmlFor="password">{t('Parol')}</label>
                      {!isSignup && (
                        <button
                          type="button"
                          onClick={() => switchMode('recover')}
                          className="text-xs font-medium text-keleshek-purple-dark hover:underline"
                        >
                          {t('Parolni unutdingizmi?')}
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <Lock size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-keleshek-muted" />
                      <input
                        id="password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        placeholder={isSignup ? t('Kamida 8 ta belgi') : '••••••••'}
                        className={`${fieldCls} pl-11 pr-11`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(v => !v)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-keleshek-muted hover:text-keleshek-ink"
                        aria-label={showPassword ? t('Parolni yashirish') : t("Parolni ko'rish")}
                      >
                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                    {isSignup && password.length > 0 && (
                      <div className="mt-2 flex items-center gap-2">
                        <div className="flex h-1.5 flex-1 gap-1">
                          {[0, 1, 2, 3].map(i => (
                            <span
                              key={i}
                              className={`flex-1 rounded-full transition-colors ${
                                i < strength.score
                                  ? strength.score >= 3
                                    ? 'bg-emerald-500'
                                    : strength.score === 2
                                      ? 'bg-amber-400'
                                      : 'bg-red-400'
                                  : 'bg-keleshek-border'
                              }`}
                            />
                          ))}
                        </div>
                        <span className="text-xs font-medium text-keleshek-muted">{t(strength.label)}</span>
                      </div>
                    )}
                  </div>
                  )}

                  {isSignup && (
                    <div>
                      <span className={labelCls}>{t('Kim uchun hisob yaratilmoqda?')}</span>
                      <div className="grid gap-2 sm:grid-cols-3">
                        {signupRoles.map(r => (
                          <button
                            key={r.value}
                            type="button"
                            onClick={() => setRole(r.value)}
                            aria-pressed={role === r.value}
                            className={`rounded-2xl border px-3 py-2.5 text-left transition-all ${
                              role === r.value
                                ? 'border-keleshek-purple bg-keleshek-purple-glow'
                                : 'border-keleshek-border bg-white hover:border-keleshek-purple-light'
                            }`}
                          >
                            <span className="block text-sm font-semibold text-keleshek-ink">{t(r.label)}</span>
                            <span className="mt-0.5 block text-[12.5px] leading-tight text-keleshek-muted">
                              {t(r.hint)}
                            </span>
                          </button>
                        ))}
                      </div>
                      <p className="mt-1.5 text-[12.5px] text-keleshek-muted">
                        {t('Admin ro‘li ro‘yxatdan o‘tish orqali berilmaydi — uni faqat mavjud admin tayinlaydi.')}
                      </p>
                    </div>
                  )}

                  {isSignup && (
                    <div>
                      <label className={labelCls} htmlFor="school">{t('Maktab / tashkilot')}</label>
                      <div className="relative">
                        <BookOpen size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-keleshek-muted" />
                        <input
                          id="school"
                          value={school}
                          onChange={e => setSchool(e.target.value)}
                          placeholder={t('Masalan: 12-sonli ixtisoslashtirilgan maktab')}
                          className={`${fieldCls} pl-11`}
                        />
                      </div>
                    </div>
                  )}

                  {isSignup && (
                    <div className="grid gap-4 sm:grid-cols-2">
                      {role === 'student' && (
                      <div>
                        <label className={labelCls} htmlFor="grade">{t('Sinf')}</label>
                        <div className="relative">
                          <select
                            id="grade"
                            value={grade}
                            onChange={e => setGrade(e.target.value)}
                            className={`${fieldCls} appearance-none pr-10`}
                          >
                            {grades.map(g => <option key={g} value={g}>{t(g)}</option>)}
                          </select>
                          <ChevronDown size={15} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-keleshek-muted" />
                        </div>
                      </div>
                      )}
                      <div>
                        <label className={labelCls} htmlFor="region">{t('Hudud')}</label>
                        <div className="relative">
                          <select
                            id="region"
                            value={region}
                            onChange={e => setRegion(e.target.value)}
                            className={`${fieldCls} appearance-none pl-11 pr-10`}
                          >
                            {regions.map(r => <option key={r} value={r}>{t(r)}</option>)}
                          </select>
                          <MapPin size={15} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-keleshek-muted" />
                          <ChevronDown size={15} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-keleshek-muted" />
                        </div>
                      </div>
                    </div>
                  )}

                  {isSignup && (
                    <div className="flex items-start gap-3 text-xs leading-relaxed text-keleshek-muted">
                      <input
                        id="terms-accept"
                        type="checkbox"
                        checked={accepted}
                        onChange={e => setAccepted(e.target.checked)}
                        className="mt-0.5 h-4 w-4 shrink-0 rounded border-keleshek-border accent-keleshek-purple"
                      />
                      {/* Havolalar «interactive content» — ularni bosish belgini
                          belgilamaydi, matn blokini bosish esa belgilaydi. */}
                      <label htmlFor="terms-accept" className="cursor-pointer">
                        <Link
                          to={ROUTES.terms}
                          className="font-semibold text-keleshek-ink underline decoration-keleshek-border underline-offset-2 hover:text-keleshek-purple-dark"
                        >
                          {t('Foydalanish shartlari')}
                        </Link>{' '}
                        {t('va')}{' '}
                        <Link
                          to={ROUTES.privacy}
                          className="font-semibold text-keleshek-ink underline decoration-keleshek-border underline-offset-2 hover:text-keleshek-purple-dark"
                        >
                          {t('Maxfiylik siyosati')}
                        </Link>
                        {t('ga roziman.')}
                      </label>
                    </div>
                  )}

                  {error && (
                    <div className="flex items-center gap-2.5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                      <AlertCircle size={15} className="shrink-0" />
                      {t(error)}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="btn-primary flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-semibold text-white disabled:opacity-60"
                  >
                    {loading ? (
                      <>
                        <Loader2 size={16} className="animate-spin" />
                        {t('Yuklanmoqda...')}
                      </>
                    ) : isRecover ? (
                      <>
                        {t('Tiklash havolasini yuborish')}
                        <ArrowRight size={16} />
                      </>
                    ) : isSignup ? (
                      <>
                        {t("Ro'yxatdan o'tish")}
                        <ArrowRight size={16} />
                      </>
                    ) : (
                      <>
                        {t('Kirish')}
                        <ArrowRight size={16} />
                      </>
                    )}
                  </button>

                  {!isRecover && (
                  <>
                  {hasProviders && (
                    <>
                      <div className="flex items-center gap-3 py-1">
                        <span className="h-px flex-1 bg-keleshek-border" />
                        <span className="text-xs text-keleshek-muted">{t('yoki')}</span>
                        <span className="h-px flex-1 bg-keleshek-border" />
                      </div>

                      <div
                        className={`grid gap-3 ${
                          providers.google && providers.telegramBotId !== null ? 'sm:grid-cols-2' : ''
                        }`}
                      >
                        {providers.google && (
                          <button
                            type="button"
                            onClick={startGoogle}
                            disabled={busy !== null}
                            className="btn-k flex items-center justify-center gap-2 rounded-2xl border border-keleshek-border bg-white py-3 text-sm font-semibold text-keleshek-ink transition-colors hover:bg-keleshek-purple-glow disabled:opacity-60"
                          >
                            {busy === 'google' ? <Loader2 size={16} className="animate-spin" /> : <GoogleMark />}
                            {t('Google orqali')}
                          </button>
                        )}
                        {providers.telegramBotId !== null && (
                          <button
                            type="button"
                            onClick={startTelegram}
                            disabled={busy !== null}
                            className="btn-k flex items-center justify-center gap-2 rounded-2xl border border-keleshek-border bg-white py-3 text-sm font-semibold text-keleshek-ink transition-colors hover:bg-keleshek-purple-glow disabled:opacity-60"
                          >
                            {busy === 'telegram' ? <Loader2 size={16} className="animate-spin" /> : <TelegramMark />}
                            {t('Telegram orqali')}
                          </button>
                        )}
                      </div>
                    </>
                  )}

                  {info && (
                    <p className="rounded-2xl bg-keleshek-purple-glow px-4 py-2.5 text-center text-xs font-medium text-keleshek-purple-dark">
                      {t(info)}
                    </p>
                  )}

                  <p className="pt-1 text-center text-sm text-keleshek-muted">
                    {isSignup ? t('Hisobingiz bormi?') : t("Hisobingiz yo'qmi?")}{' '}
                    <button
                      type="button"
                      onClick={() => switchMode(isSignup ? 'signin' : 'signup')}
                      className="font-semibold text-keleshek-purple-dark hover:underline"
                    >
                      {isSignup ? t('Kirish') : t("Ro'yxatdan o'tish")}
                    </button>
                  </p>
                  </>
                  )}
                </form>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
