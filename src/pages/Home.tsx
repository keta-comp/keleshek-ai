import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  motion,
  MotionConfig,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type Variants,
} from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  Check,
  ClipboardList,
  Code2,
  Compass,
  Download,
  GraduationCap,
  Palette,
  Play,
  Plus,
  Route,
  Scale,
  ShieldCheck,
  Smartphone,
  Sprout,
  Stethoscope,
  Target,
  Users,
  Wrench,
} from 'lucide-react';
import { useCareerCatalog } from '../hooks/useCareerCatalog';
import { useUniversityCatalog } from '../hooks/useUniversityCatalog';
import { resolveCareer, type CareerCatalog } from '../lib/careerSource';
import { BANK_CATEGORIES } from '../lib/assessmentBankMapper';
import { universityDisplayName, universityMarqueeLabel, universityTypeLabel } from '../lib/universitySource';
import { formatNumber } from '../i18n';
import { useT } from '../i18n/hooks';
import { useTestStore } from '../stores/testStore';
import { isPaymentProviderConfigured } from '../lib/checkout';
import { APK_SIZE_MB, APK_URL, APK_VERSION, isAndroid, openAppOrDownload, RELEASES_URL } from '../lib/downloads';
import { usePricing } from '../lib/pricingSource';
import Reveal from '../components/shared/Reveal';
import LiveStatCards from '../components/shared/LiveStatCards';
import ScrollPath from '../components/shared/ScrollPath';

const careerIcons: Record<string, typeof Target> = {
  shifokor: Stethoscope,
  muhandis: Wrench,
  dasturchi: Code2,
  'o-qituvchi': BookOpen,
  yurist: Scale,
  arxitektor: Compass,
  iqtisodchi: Briefcase,
  dizayner: Palette,
  psixolog: Users,
  tadbirkor: Target,
  agronom: Sprout,
};

/**
 * Kalit — o'zbekcha asl matn. `vars` bo'lsa, `{n}` joyiga son qo'yiladi
 * (`src/i18n/translate.ts`).
 */
const reasons: { text: string; vars?: Record<string, number> }[] = [
  {
    text: "Test {n} bo'limdan iborat: qiziqish, fanlar, qobiliyat, ish muhiti, maqsad va shaxsiyat",
    vars: { n: BANK_CATEGORIES.length },
  },
  { text: 'Har bir kasb bo\'yicha bozor talabi va daromad oralig\'i' },
  { text: '10–11 sinfdan universitetga kirishgacha bo\'lgan aniq qadamlar' },
];

/** APK tashqaridan tarqatiladi (Google Play yo'q) — shuning uchun qadamlar
 *  ekranda ko'rinadigan haqiqiy tartib: yuklash, ruxsat, o'rnatish. */
const installSteps = [
  'Faylni telefoningizga yuklab oling',
  'Android «noma\'lum manba»dan o\'rnatishga ruxsat so\'raydi — faqat shu faylga bering',
  'O\'rnatib, veb-saytdagi hisobingiz bilan kiring: e-pochta, Google yoki Telegram',
];

const steps = [
  {
    title: 'Profil tuzing',
    text: 'Sinf, hudud va yo\'nalishingizni kiriting. Bu bir daqiqa vaqtni oladi.',
  },
  {
    title: 'Kasb testini topshiring',
    text: 'Qiziqish, fanlar, qobiliyat, ish muhiti va maqsadlar bo\'yicha savollar.',
  },
  {
    title: 'AI tahlilini oling',
    text: 'Sizga mos kasblar, yo\'nalishlar va ularning nima uchun mos kelishi izohlanadi.',
  },
  {
    title: 'Yo\'l xaritasini tuzing',
    text: 'Universitet, imtihon fanlari va kurslar bilan bosqichma-bosqich reja.',
  },
];

const pillars = [
  {
    icon: Target,
    title: 'Mos kasb tavsiyasi',
    text: 'Qobiliyat va qiziqishlaringiz tahlili asosida eng yaqin kasblar ro\'yxati.',
  },
  {
    icon: GraduationCap,
    title: 'Universitet tanlovi',
    text: 'Yo\'nalish, qabul shartlari, kontrakt narxi va grant ma\'lumotlari bir joyda.',
  },
  {
    icon: Route,
    title: 'Shaxsiy yo\'l xaritasi',
    text: 'Maqsadingizgacha bo\'lgan bosqichlar, muddat va bajarilgan ishlar nazorati.',
  },
  {
    icon: Compass,
    title: 'AI mentor',
    text: 'Savollaringizga javob beradi, rejangizni qayta ko\'rib chiqadi va yo\'naltiradi.',
  },
];

type LandingPlan = {
  name: string;
  /** null — narx bazadan o'qilmadi yoki «kelishuv asosida». */
  price: number | null;
  period: string;
  note: string;
  features: string[];
  cta: string;
  to: string;
  featured: boolean;
};

/**
 * Tarif kartalari. Narx frontend'da yozilmagan — `usePricing` orqali
 * `subscription_plans` tarifi o'qiladi; baza javob bermaganda
 * migratsiyadagi seed qiymati ishlatiladi.
 */
function buildPlans(premiumAmount: number | null): LandingPlan[] {
  const sellable = isPaymentProviderConfigured;
  return [
    {
      name: 'Bepul',
      price: 0,
      period: 'doimiy',
      note: 'Kasb tanloviga birinchi qadam.',
      features: [
        'Profil yaratish',
        "Kasblar katalogi",
        'Universitetlar katalogi',
        'Asosiy kasb testi',
        'Bepul kurslar',
        "Cheklangan AI so'rovlari",
      ],
      cta: 'Bepul boshlash',
      to: '/test',
      featured: false,
    },
    {
      name: 'Premium',
      price: premiumAmount,
      period: "so'm / oy",
      note: sellable ? 'Oylik obuna.' : 'To\'lov vaqtincha mavjud emas.',
      features: [
        'Bepul tarifdagi barcha imkoniyatlar',
        'Kengaytirilgan kasb testi',
        "Ko'proq AI so'rovlari",
        "Shaxsiy o'quv yo'l xaritasi",
        'Kengaytirilgan universitet tavsiyalari',
      ],
      cta: 'Narxlarni ko\'rish',
      to: '/narxlar',
      featured: true,
    },
  ];
}

/** Maktab tariflari uchun qisqa, tarjimaga muhtoj bo'lmagan nom. */
function schoolPlanLabel(code: string): string {
  return code.replace(/^school_/, '').toUpperCase();
}


const faqs = [
  {
    q: 'Platformadan foydalanish bepulmi?',
    a: 'Ro\'yxatdan o\'tish, kasblar va universitetlar kataloglari, asosiy kasb testi hamda bepul kurslar — bularning barchasi Bepul tarifda ishlaydi. Kengaytirilgan kasb testi, shaxsiy yo\'l xaritasi va ko\'proq AI so\'rovi Premium tarifga tegishli; Premium uchun to\'lov vaqtincha mavjud emas.',
  },
  {
    q: 'Kasb testi qancha vaqt oladi?',
    a: 'Test bo\'limma-bo\'lim topshiriladi va javoblar avtomatik saqlanadi. Bir bo\'limni tugatib, davom ettirishni keyinroq ham boshlashingiz mumkin.',
  },
  {
    q: 'Natijalar qayerda saqlanadi?',
    a: 'Javob va hisoblangan natijalar profilingizga bog\'lanadi. Kirish qilgan har qanday qurilmadan "Test natijalari" bo\'limida ko\'rasiz.',
  },
  {
    q: 'Universitet ma\'lumotlari qanchalik ishonchli?',
    a: 'Qabul narxlari, grant va fan kombinatsiyalari yildan-yilga o\'zgaradi, shuning uchun tanlovdan oldin universitetning rasmiy saytini tekshirishni tavsiya qilamiz.',
  },
  {
    q: 'Testni qayta topshira olamanmi?',
    a: 'Ha. Eski natijaringiz profilingizda saqlanib qoladi, yangi urinish esa alohida yoziladi — o\'zgarishlarni solishtirishingiz mumkin.',
  },
  {
    q: 'Ma\'lumotlarim kimlarga ko\'rinadi?',
    a: 'Onboarding javoblari va test natijalari faqat sizga ochiq. Kurs o\'qituvchisi faqat kursga yozilgan o\'quvchilar ma\'lumotini ko\'radi, boshqalari uchun yopiq.',
  },
];

type HeroBadge = {
  icon: typeof Target;
  value: string;
  label: string;
  position: string;
  delay: number;
};

const heroEase: [number, number, number, number] = [0.2, 0.8, 0.25, 1];

/**
 * Ikonka plansheti — tekis (solid) token yuzasi. `.clay-icon` o'rniga:
 * gradient va 3D qirra yozuv ostida «suzuvchi» panel ta'sirini berardi.
 */
const iconTile = 'flex items-center justify-center rounded-xl bg-keleshek-purple-glow';

/**
 * Ikkilamchi tugma — `.btn-ghost` o'rniga: u hali fonini shaffof + blur
 * bilan chizadi (shisha). Bu yerda tekis oq sirt va 1px chegara.
 */
const outlineBtn = 'btn-k border border-keleshek-border bg-white text-keleshek-ink hover:bg-keleshek-purple-glow';

const heroRise: Variants = {
  hidden: { opacity: 0, y: 22, scale: 0.97 },
  show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.75, ease: heroEase } },
};

/**
 * Hero sahnasi. Rasm kesilgan qirrali (fon shaffof), shuning uchun u
 * oddiy "kartochka" ichiga emas, halqa ustiga turadi. Qatlamlar turli
 * chuqurlikda siljiydi: sichqoncha harakati rasmni sekin, yorliqlarni
 * kuchliroq buradi. Sensorli ekranlarda va `prefers-reduced-motion`
 * yoqilganda parallax umuman hisoblanmaydi.
 */
function HeroStage({ badges }: { badges: HeroBadge[] }) {
  const t = useT();
  const reduce = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);

  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const spring = { stiffness: 55, damping: 15, mass: 0.8 };
  const sx = useSpring(px, spring);
  const sy = useSpring(py, spring);

  const ringX = useTransform(sx, [-1, 1], [20, -20]);
  const ringY = useTransform(sy, [-1, 1], [16, -16]);
  const photoX = useTransform(sx, [-1, 1], [-16, 16]);
  const photoY = useTransform(sy, [-1, 1], [-10, 10]);
  const tiltX = useTransform(sy, [-1, 1], [3.5, -3.5]);
  const tiltY = useTransform(sx, [-1, 1], [-5, 5]);
  const chipX = useTransform(sx, [-1, 1], [-34, 34]);
  const chipY = useTransform(sy, [-1, 1], [-22, 22]);

  function onMove(event: React.PointerEvent<HTMLDivElement>) {
    if (reduce || event.pointerType === 'touch') return;
    const rect = box.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return;
    px.set(((event.clientX - rect.left) / rect.width) * 2 - 1);
    py.set(((event.clientY - rect.top) / rect.height) * 2 - 1);
  }

  function onLeave() {
    px.set(0);
    py.set(0);
  }

  return (
    <MotionConfig reducedMotion="user">
    <div
      ref={box}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      className="relative mx-auto w-full max-w-[600px] min-w-0 lg:max-w-none lg:-mr-6 xl:-mr-14"
      style={{ perspective: '1200px' }}
    >
      {/* Halqa: rasm orqasidagi strukturali chiziq — nur sharlari olib tashlandi */}
      <motion.div
        style={{ x: ringX, y: ringY }}
        className="pointer-events-none absolute inset-0 flex items-center justify-center"
      >
        <svg viewBox="0 0 600 600" className="h-[92%] w-[92%] max-w-[640px]" aria-hidden="true">
          <circle
            className="hero-ring"
            cx="300"
            cy="300"
            r="248"
            fill="none"
            stroke="#5B3DF5"
            strokeOpacity="0.4"
            strokeWidth="1.5"
            pathLength={1}
          />
          <g className="hero-orbit">
            <circle
              cx="300"
              cy="300"
              r="222"
              fill="none"
              stroke="#5B3DF5"
              strokeOpacity="0.3"
              strokeWidth="2"
              strokeLinecap="round"
              strokeDasharray="2 26"
            />
          </g>
        </svg>
      </motion.div>

      <motion.div variants={heroRise} initial="hidden" animate="show" style={{ x: photoX, y: photoY, rotateX: tiltX, rotateY: tiltY }}>
        <div className={reduce ? 'relative' : 'animate-float relative'}>
          <img
            src="/images/hero-students.webp"
            alt={t("Ikki o'quvchi qo'lida telefon bilan Keleshek AI interfeysini ko'rmoqda")}
            width={1200}
            height={800}
            className="relative z-10 mx-auto block w-full"
            loading="eager"
            decoding="async"
          />
        </div>
      </motion.div>

      {/* Raqamli yorliqlar — qiymatlar bazadan olinadi, soxta foiz yo'q */}
      <div className="pointer-events-none absolute inset-0 z-20">
        {badges.map((badge) => (
          <div key={badge.label} className={`absolute ${badge.position}`}>
            <motion.div variants={heroRise} initial="hidden" animate="show" style={{ x: chipX, y: chipY }}>
              <div className={reduce ? '' : 'animate-drift'} style={{ animationDelay: `${badge.delay}s` }}>
                <div className="flex items-center gap-2.5 rounded-2xl border border-keleshek-border bg-white py-2 pl-2 pr-3.5 shadow-card">
                  <span className={`${iconTile} h-9 w-9 shrink-0`}>
                    <badge.icon size={15} className="text-keleshek-purple-dark" />
                  </span>
                  <span className="leading-tight">
                    <span className="block font-display text-[15px] font-extrabold tracking-tight text-keleshek-ink">
                      {badge.value}
                    </span>
                    <span className="block text-[12.5px] font-medium text-keleshek-muted">
                      {t(badge.label)}
                    </span>
                  </span>
                </div>
              </div>
            </motion.div>
          </div>
        ))}
      </div>
      </div>
    </MotionConfig>
  );
}


const DEMAND_LABELS: Record<string, string> = {
  yuqori: 'Bozor talabi yuqori',
  "o'rta": 'Bozor talabi o‘rtacha',
  past: 'Bozor talabi past',
};

function MatchPreview({ catalog }: { catalog: CareerCatalog | null }) {
  const t = useT();
  const results = useTestStore(state => state.results);
  const matches = (results ?? []).slice(0, 3).map(match => ({
    career: resolveCareer(match.career, catalog),
    score: match.score,
  }));

  /*
   * Foizlar faqat o'quvchining o'z natijasidan chiqadi. Test topshirilmagan
   * holda «96% moslik» ko'rsatish — uyd'urma. Shuning uchun unda katalogdagi
   * haqiqiy kasblar raqamsiz va progressiz chiqadi.
   */  const preview = matches.length > 0
    ? matches
    : (catalog?.list ?? []).slice(0, 3).map(career => ({ career, score: null }));

  return (
    <div className="stage-3d">
      <div className="face-3d relative rounded-4xl border border-keleshek-border bg-white p-4 sm:p-5">
        <div className="flex items-center gap-2 border-b border-keleshek-border pb-3">
          <p className="font-display text-sm font-bold tracking-tight">{t('Mos kasblar ekrani')}</p>
          <span className="rounded-full bg-keleshek-purple-glow px-2 py-0.5 text-[12.5px] font-semibold text-keleshek-purple-dark">
            {matches.length > 0 ? t('Sizning natijangiz') : t('Katalogdan')}
          </span>
        </div>
        <p className="mb-4 mt-3 text-[12.5px] text-keleshek-muted">
          {matches.length > 0
            ? t("Bu — siz topshirgan testning haqiqiy natijalari.")
            : t("Kasb testi hali topshirilmagan. Testni topshirgach shu yerda sizning natijalaringiz chiqadi.")}
        </p>

        <div className="space-y-2.5">
          {preview.length === 0 && (
            <p className="text-[12.5px] text-keleshek-muted">{t('Kasblar katalogi o‘qilmoqda…')}</p>
          )}
          {preview.map(({ career, score }) => {
            const Icon = careerIcons[career.slug] ?? Target;
            return (
              <div key={career.slug} className="rounded-2xl border border-keleshek-border bg-white px-3 py-2.5">
                <div className="flex items-center gap-2.5">
                  <span className={`${iconTile} h-8 w-8 shrink-0`}>
                    <Icon size={15} className="text-keleshek-purple-dark" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-display text-xs font-bold">
                      {t(career.title)}
                    </span>
                    <span className="block truncate text-[12.5px] text-keleshek-muted">
                      {career.category}
                    </span>
                  </span>
                  {score === null ? (
                    <span className="shrink-0 rounded-full bg-keleshek-purple-glow px-2 py-0.5 text-[12.5px] font-semibold text-keleshek-purple-dark">
                      {t(DEMAND_LABELS[career.demand ?? ''] ?? 'Katalog kartasi')}
                    </span>
                  ) : (
                    <span className="font-display text-sm font-extrabold text-keleshek-purple-dark">
                      {score}%
                    </span>
                  )}
                </div>
                {score !== null && (
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-keleshek-purple-glow">
                    <div
                      className="h-full rounded-full bg-keleshek-purple-dark"
                      style={{ width: `${score}%` }}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default function Home() {
  const t = useT();
  const [android] = useState(isAndroid);
  const anchor = useLocation().hash;
  /* Boshqa sahifadan `/#ilova` bilan kirilganda brauzer o'zi spatlamaydi —
     bo'lim render bo'lgandan keyingina mavjud bo'ladi. Ustidagi jonboshli
     raqamlar va rasmlar keyin ochilgani uchun manzil siljiydi:
     joylashuv barqarorlashguncha (yoki foydalanuvchi aralashguncha) tuzatiladi. */
  useEffect(() => {
    if (!anchor || anchor.length < 2) return;
    const id = decodeURIComponent(anchor.slice(1));
    let taken = false;
    const release = () => {
      taken = true;
    };
    const events = ['wheel', 'touchstart', 'keydown'] as const;
    events.forEach((ev) => window.addEventListener(ev, release, { passive: true }));
    const started = Date.now();
    const timer = window.setInterval(() => {
      const node = document.getElementById(id);
      const shift = Number.parseFloat(getComputedStyle(node ?? document.body).scrollMarginTop) || 0;
      const off = node ? node.getBoundingClientRect().top - shift : null;
      if (taken || Math.abs(off ?? 0) <= 24 || (off === null && Date.now() - started > 1500) || Date.now() - started > 5000) {
        window.clearInterval(timer);
        events.forEach((ev) => window.removeEventListener(ev, release));
        return;
      }
      node?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 400);
    return () => {
      window.clearInterval(timer);
      events.forEach((ev) => window.removeEventListener(ev, release));
    };
  }, [anchor]);
  const pageRef = useRef<HTMLDivElement>(null);
  const catalog = useUniversityCatalog();
  const uniList = catalog?.list ?? [];
  const uniCount = catalog ? formatNumber(catalog.list.length) : '—';
  const careerCatalog = useCareerCatalog();
  const careerList = careerCatalog?.list ?? [];
  const careerCount = careerCatalog ? formatNumber(careerCatalog.list.length) : '—';

  /* Narxlar bazadan: `student_premium` tarifi bo'lmasa kartada «—» turadi
     (o'tmagan narx ixtiro qilinmaydi). */
  const pricing = usePricing();
  const premiumAmount = pricing.student?.amountUzs ?? null;
  const plans = useMemo(() => buildPlans(premiumAmount), [premiumAmount]);
  const schoolPlans = pricing.schools;

  /* Lenta uchun taniydigan qisqa nomlar: DB qisqa nomi → tanilgan
     qisqartma (TDTU, WIUT…) → qo'shtirnoq ichidagi nom. Hech biri
     mos kelmagan yozuvlar lentadan tashqarida qoladi — "TIX/YO"
     kabi tushunarsiz bosh harflar ko'rsatilmaydi. Kamida 14 yozuv. */
  const labeledUnis = uniList.map((uni) => ({
    short: universityMarqueeLabel(uni.name, uni.shortNameOfficial),
    city: uni.city,
  }));
  let marqueeUnis = labeledUnis.filter((uni) => uni.short);
  if (marqueeUnis.length < 14) marqueeUnis = labeledUnis;
  if (marqueeUnis.length > 120) marqueeUnis = marqueeUnis.slice(0, 120);
  while (marqueeUnis.length > 0 && marqueeUnis.length < 14) {
    marqueeUnis.push(...marqueeUnis.slice(0, 14 - marqueeUnis.length));
  }
  /* Aylanish tezligi bir xil (≈25px/s) qolsin: davomiylik kontent uzunligiga
     proporsional — 14 yozuv ≈ 110s (CSS default), to'liq ro'yxat ham yugurib
     ketmaydi. */
  const marqueeDuration = `${Math.max(90, marqueeUnis.length * 6.7)}s`;

  const stats = [
    { value: careerCount, label: 'Kasb yo\'nalishi' },
    { value: uniCount, label: 'Universitet ma\'lumotlari' },
    { value: `${steps.length}`, label: 'AI tahlil bosqichi' },
    { value: `${BANK_CATEGORIES.length}`, label: 'Test bo\'limi' },
  ];

  /*
   * Yorliqlardagi raqamlar `stats` bilan bir xil manbadan keladi: katalog
   * o‘qilganida haqiqiy son, bo‘lmaganda «—». Soxta foiz yoki statistikaga
   * joy yo‘q.
   */
  const heroBadges: HeroBadge[] = [
    {
      icon: Briefcase,
      value: careerCount,
      label: 'Kasb yo\'nalishi',
      // Oldin lg:-left-[7%] edi — chip matn ustuni bilan rasm orasidagi
      // boʻsh joyda «suzib qolardi». Endi kompozitsiya chetiga yopishadi.
      position: 'left-0 -top-7 lg:left-[1%] lg:top-[2%]',
      delay: 0.15,
    },
    {
      icon: GraduationCap,
      value: uniCount,
      label: 'Universitet',
      position: 'right-[2%] top-[62%] lg:-right-[4%] lg:top-[30%]',
      delay: 0.45,
    },
    {
      icon: ClipboardList,
      value: `${BANK_CATEGORIES.length}`,
      label: 'Test bo\'limi',
      position: 'hidden lg:block lg:left-[2%] lg:top-[55%]',
      delay: 0.75,
    },
  ];

  return (
    <div ref={pageRef} className="relative overflow-hidden">
      {/* Sahifa bo'ylab scroll bilan chiziladigan "yo'l" — dekorativ qatlam */}
      <ScrollPath targetRef={pageRef} />

      {/* ---------------------------------------------------------- hero */}
      <section className="grain relative pt-28 pb-16 sm:pt-32 lg:pt-36 lg:pb-24">
        <div className="relative mx-auto grid max-w-7xl gap-14 px-4 sm:px-6 lg:grid-cols-[0.92fr_1.12fr] lg:items-center lg:gap-8">
          <div className="min-w-0">
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.05 }}
              className="mt-5 text-[2.6rem] leading-[1.03] sm:text-6xl lg:text-[3.7rem] xl:text-[4.1rem]"
            >
              {t('Kelajagingizni')}
              <br />
              {t('ishonchli')}
              <br />
              <span className="relative inline-block text-keleshek-purple-dark">
                {t('rejalashtiring.')}
                <svg
                  viewBox="0 0 240 14"
                  preserveAspectRatio="none"
                  className="absolute -bottom-2 left-0 h-3 w-full"
                  aria-hidden="true"
                >
                  <path
                    className="hero-underline"
                    d="M3 9.5c46-6 92-7 140-4 33 1.7 65 4 94 6.5"
                    fill="none"
                    stroke="#5B3DF5"
                    strokeWidth="4"
                    strokeLinecap="round"
                    pathLength={1}
                  />
                </svg>
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.14 }}
              className="mt-6 max-w-xl text-[15px] leading-relaxed text-keleshek-muted sm:text-base"
            >
              {t("Qobiliyatingizni aniqlang, mos kasbni toping, universitetni tanlang va maqsadingizgacha bo'lgan yo'lni bosqichma-bosqich ko'ring.")}
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.22 }}
              className="mt-8 flex flex-wrap items-center gap-3"
            >
              <Link
                to="/test"
                className="btn-k btn-primary px-6 py-3.5 text-[15px]"
              >
                {t('Kasb testini boshlash')}
                <ArrowRight size={17} />
              </Link>
              <a
                href="#qanday-ishlaydi"
                className={`${outlineBtn} px-5 py-3.5 text-[15px]`}
              >
                <Play size={15} className="text-keleshek-purple-dark" />
                {t('Qanday ishlaydi')}
              </a>
            </motion.div>
          </div>

          <div className="relative min-w-0">
            <HeroStage badges={heroBadges} />
          </div>
        </div>

        {/* ---------------------------------------------------- stats rail */}
        <div className="relative mx-auto mt-20 max-w-7xl px-4 sm:px-6">
          <Reveal className="grid grid-cols-2 gap-x-6 gap-y-7 rounded-4xl border border-keleshek-border bg-white px-6 py-7 sm:grid-cols-4 sm:gap-x-8 sm:px-8">
            {stats.map((stat) => (
              <div key={stat.label} className="min-w-0 text-center sm:text-left">
                <p className="font-display text-2xl font-extrabold tracking-tight text-keleshek-ink sm:text-3xl">
                  {stat.value}
                </p>
                <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-keleshek-muted">{t(stat.label)}</p>
              </div>
            ))}
          </Reveal>

          {/* Real statistika kartalari — o'quvchilar, o'qituvchilar, kurslar.
              Uchala son ham `landing_counters()` agregatidan: baza javob
              bermasa kartalar umuman chizilmaydi (0 yoki bezak son yo'q). */}
          <Reveal delay={0.1} className="mt-4">
            <LiveStatCards />
          </Reveal>
        </div>

        {/* Universitet monogrammalari — sekin aylanadigan lenta. Katalog
            yuklanmagan boʻlsa umuman chizilmaydi (soxta nom koʻrsatilmaydi). */}
        {marqueeUnis.length > 0 && (
          <div
            aria-hidden="true"
            className="marquee-fade relative mt-14 overflow-hidden border-y border-keleshek-border bg-white"
          >
            <div
              className="animate-marquee flex w-max items-center py-3.5"
              style={{ animationDuration: marqueeDuration }}
            >
              {[0, 1].map((half) => (
                <div key={half} className="flex items-center">
                  {marqueeUnis.map((uni, i) => (
                    <span
                      key={`${half}-${i}`}
                      className="flex items-center whitespace-nowrap text-[12.5px]"
                    >
                      <span className="px-4 font-display font-bold text-keleshek-ink">{uni.short}</span>
                      {uni.city &&
                        uni.city !== 'Aniqlanmagan' &&
                        !uni.short!.toLowerCase().includes(uni.city.toLowerCase()) && (
                          <span className="text-keleshek-muted">{uni.city}</span>
                        )}
                      <span className="mx-4 h-1 w-1 rounded-full bg-keleshek-purple-mist" />
                    </span>
                  ))}
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* ------------------------------------------------------ pillars */}
      <section id="imkoniyatlar" className="relative scroll-mt-28 py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <Reveal className="max-w-2xl">
            <p className="k-eyebrow">{t('Nega Keleshek AI')}</p>
            <h2 className="mt-3 text-3xl sm:text-[2.6rem] sm:leading-tight">
              {t("Ta'lim va kasb tanlovida yagona yordamchi")}
            </h2>
            <p className="mt-4 text-[15px] text-keleshek-muted">
              {t("Test, tahlil, universitet ma'lumotlari va shaxsiy reja — bittasi uchun boshqa platformani qidirish shart emas.")}
            </p>
          </Reveal>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {pillars.map((pillar, index) => (
              <Reveal key={pillar.title} delay={index * 0.07}>
                <article className="clay h-full rounded-4xl p-6">
                  <span className={`${iconTile} h-12 w-12`}>
                    <pillar.icon size={20} className="text-keleshek-purple-dark" />
                  </span>
                  <h3 className="mt-5 font-display text-[17px] font-bold tracking-tight">
                    {t(pillar.title)}
                  </h3>
                  <p className="mt-2 text-[13.5px] leading-relaxed text-keleshek-muted">
                    {t(pillar.text)}
                  </p>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* -------------------------------------------------------- steps */}
      <section id="qanday-ishlaydi" className="relative scroll-mt-28 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <Reveal className="max-w-2xl">
            <p className="k-eyebrow">{t('Qanday ishlaydi')}</p>
            <h2 className="mt-3 text-3xl sm:text-[2.6rem] sm:leading-tight">
              {t("To'rt qadamda aniq rejagacha")}
            </h2>
          </Reveal>

          <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {steps.map((step, index) => (
              <Reveal key={step.title} delay={index * 0.07}>
                <div className="relative h-full">
                  <div className="h-full rounded-4xl border border-keleshek-border bg-keleshek-purple-glow p-6">
                    <span className="font-display text-4xl font-extrabold leading-none text-keleshek-purple-dark">
                      0{index + 1}
                    </span>
                    <h3 className="mt-4 font-display text-[16px] font-bold tracking-tight">
                      {t(step.title)}
                    </h3>
                    <p className="mt-2 text-[13px] leading-relaxed text-keleshek-muted">
                      {t(step.text)}
                    </p>
                  </div>
                  {index < steps.length - 1 && (
                    <ArrowRight
                      size={18}
                      className="absolute top-1/2 -right-[15px] hidden -translate-y-1/2 text-keleshek-purple lg:block"
                    />
                  )}
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------------------------------------- match + reasons */}
      <section className="relative py-16 sm:py-24">
        <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-4 sm:px-6 lg:grid-cols-2">
          <Reveal>
            <MatchPreview catalog={careerCatalog} />
          </Reveal>

          <Reveal delay={0.1}>
            <p className="k-eyebrow">{t('Kasb tahlili')}</p>
            <h2 className="mt-3 text-3xl sm:text-[2.6rem] sm:leading-tight">
              {t('Nima uchun aynan shu kasb — javobini ham olasiz')}
            </h2>
            <p className="mt-4 text-[15px] leading-relaxed text-keleshek-muted">
              {t("Keleshek AI faqat ro'yxat bermaydi. Har bir tavsiya qaysi javobingizga, qanday qobiliyatga va qanday bozor talabiga asoslanganini tushuntiradi.")}
            </p>
            <ul className="mt-7 divide-y divide-keleshek-border rounded-3xl border border-keleshek-border bg-white">
              {reasons.map((reason) => (
                <li key={reason.text} className="flex items-start gap-3 px-5 py-3.5">
                  <span className={`${iconTile} mt-0.5 h-7 w-7 shrink-0`}>
                    <Check size={14} className="text-keleshek-purple-dark" />
                  </span>
                  <span className="text-[14px] leading-relaxed text-keleshek-ink-soft">
                    {t(reason.text, reason.vars)}
                  </span>
                </li>
              ))}
            </ul>
            <Link
              to="/test"
              className="btn-k btn-primary mt-8 px-5 py-3 text-sm"
            >
              {t('Testni boshlash')}
              <ArrowRight size={16} />
            </Link>
          </Reveal>
        </div>
      </section>

      {/* --------------------------------------------------- career rail */}
      <section className="relative py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <Reveal className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="k-eyebrow">{t("Yo'nalishlar")}</p>
              <h2 className="mt-3 text-2xl sm:text-3xl">{t("Ommabop kasb yo'nalishlari")}</h2>
            </div>
            <Link
              to="/kasblar/dasturchi"
              className={`${outlineBtn} px-4 py-2.5 text-[13px]`}
            >
              {t("Barchasini ko'rish")}
              <ArrowRight size={15} />
            </Link>
          </Reveal>

          <Reveal delay={0.08} className="mt-8">
            <div className="rail-fade flex gap-3 overflow-x-auto pb-3 scrollbar-hide">
              {careerList.map((career) => {
                const Icon = careerIcons[career.slug] ?? Target;
                return (
                  <Link
                    key={career.slug}
                    to={`/kasblar/${career.slug}`}
                    className="clay flex shrink-0 items-center gap-2.5 rounded-full px-5 py-3 text-[13.5px] font-semibold"
                  >
                    <Icon size={16} className="text-keleshek-purple-dark" />
                    {t(career.title)}
                  </Link>
                );
              })}
            </div>
          </Reveal>
        </div>
      </section>

      {/* ------------------------------------------------- universities */}
      <section className="relative py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <Reveal className="max-w-2xl">
            <p className="k-eyebrow">{t('Universitetlar')}</p>
            <h2 className="mt-3 text-3xl sm:text-[2.4rem] sm:leading-tight">
              {t('Universitetlarni tanlang')}
            </h2>
            <p className="mt-4 text-[15px] text-keleshek-muted">
              {t("O'zbekiston va xorijdagi oliy ta'lim muassasalari: yo'nalishlar, qabul fanlari va kontrakt narxlari.")}
            </p>
          </Reveal>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {uniList.slice(0, 5).map((uni, index) => (
              <Reveal key={uni.id} delay={index * 0.05}>
                <Link
                  to="/universitetlar"
                  className="clay flex h-full items-center gap-4 rounded-3xl p-5"
                >
                  <span className={`${iconTile} h-12 w-12 shrink-0 font-display text-[12.5px] font-extrabold text-keleshek-purple-dark`}>
                    {uni.shortName}
                  </span>
                  <span className="min-w-0">
                    <span className="block font-display text-[14px] font-bold leading-snug">
                      {universityDisplayName(uni.name)}
                    </span>
                    <span className="mt-0.5 block text-xs text-keleshek-muted">
                      {uni.city} · {t(universityTypeLabel(uni.type))} ·{' '}
                      {uni.programCount
                        ? t("{n} yo'nalish", { n: formatNumber(uni.programCount) })
                        : t('dasturlari kiritilmagan')}
                    </span>
                  </span>
                </Link>
              </Reveal>
            ))}

            <Reveal delay={0.28}>
              <Link
                to="/universitetlar"
                className="flex h-full min-h-[86px] items-center justify-center gap-2 rounded-3xl border border-keleshek-purple-dark bg-white px-5 font-display text-[15px] font-bold text-keleshek-purple-dark transition-colors hover:bg-keleshek-purple-glow"
              >
                {catalog
                  ? t('{n} universitet katalogi', { n: formatNumber(uniList.length) })
                  : t('Universitet katalogi')}
                <ArrowRight size={16} />
              </Link>
            </Reveal>
          </div>
        </div>
      </section>

      {/* --------------------------------------------------- mobile app */}
      <section id="ilova" className="relative scroll-mt-28 py-16 sm:py-20">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-[1.05fr_0.95fr]">
          <Reveal>
            <p className="k-eyebrow">{t('Mobil ilova')}</p>
            <h2 className="mt-3 text-3xl sm:text-[2.4rem] sm:leading-tight">
              {t('Ilova hamyoningizda')}
            </h2>
            <p className="mt-4 text-[15px] leading-relaxed text-keleshek-muted">
              {t('Kasb natijangiz, yo‘l xaritasi, kurslar va bildirishnomalar Android ilovasida ham davom etadi — hisob bitta.')}
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <a href={APK_URL} className="btn-k btn-primary px-6 py-3.5 text-[15px]">
                <Download size={17} />
                {t('APK yuklab olish')}
              </a>
              {android ? (
                <button
                  type="button"
                  onClick={() => openAppOrDownload()}
                  className={`${outlineBtn} px-5 py-3 text-[13.5px]`}
                >
                  <Smartphone size={15} />
                  {t('Ilovani ochish')}
                </button>
              ) : null}
              <a
                href={RELEASES_URL}
                target="_blank"
                rel="noreferrer"
                className="text-[13px] font-semibold text-keleshek-purple-dark underline-offset-4 hover:underline"
              >
                {t('Versiya izohlari')}
              </a>
            </div>

            <p className="mt-4 flex flex-wrap items-center gap-2 text-[12.5px] text-keleshek-muted">
              <ShieldCheck size={14} className="text-keleshek-purple-dark" />
              {t('Android 8.0+ · {size} MB · v{version}', { size: APK_SIZE_MB, version: APK_VERSION })}
            </p>
            {android ? (
              <p className="mt-1.5 text-[12.5px] text-keleshek-muted">
                {t('Ilova o‘rnatilgan bo‘lsa ochiladi, bo‘lmasa yuklab olish boshlanadi.')}
              </p>
            ) : null}
            <p className="mt-1.5 text-[12.5px] text-keleshek-muted">
              {t('Ilova Google Play’dan joylanmagan, iPhone versiyasi yo‘q.')}
            </p>
          </Reveal>

          <Reveal delay={0.1}>
            <div className="clay rounded-3xl p-6 sm:p-7">
              <h3 className="font-display text-[15px] font-bold">{t('Qanday o‘rnatiladi')}</h3>
              <ol className="mt-5 space-y-4">
                {installSteps.map((step, index) => (
                  <li key={step} className="flex gap-3">
                    <span className={`${iconTile} h-7 w-7 shrink-0 font-display text-[12.5px] font-extrabold text-keleshek-purple-dark`}>
                      {index + 1}
                    </span>
                    <span className="text-[13.5px] leading-relaxed text-keleshek-ink-soft">{t(step)}</span>
                  </li>
                ))}
              </ol>
              <p className="mt-5 border-t border-keleshek-border pt-4 text-[12.5px] text-keleshek-muted">
                {t('Yangi versiyani ustiga o‘rnatganda kirish holatingiz saqlanadi.')}
              </p>
            </div>
          </Reveal>
        </div>
      </section>

      {/* -------------------------------------------------------- plans */}
      <section id="narxlar" className="relative scroll-mt-28 py-16 sm:py-24">
        <div className="relative mx-auto max-w-5xl px-4 sm:px-6">
          <Reveal className="text-center">
            <p className="k-eyebrow">{t('Obuna rejalari')}</p>
            <h2 className="mt-3 text-3xl sm:text-[2.4rem]">{t("O'zingizga mos tarifni tanlang")}</h2>
          </Reveal>

          <div className="mt-12 grid gap-6 sm:grid-cols-2">
            {plans.map((plan, index) => (
              <Reveal key={plan.name} delay={index * 0.08}>
                <article
                  className={
                    plan.featured
                      ? 'relative flex h-full flex-col rounded-4xl border-2 border-keleshek-purple-dark bg-white p-7'
                      : 'clay relative flex h-full flex-col rounded-4xl p-7'
                  }
                >
                  {plan.featured && isPaymentProviderConfigured && (
                    <span className="absolute -top-3 right-6 rounded-full bg-keleshek-purple-dark px-3 py-1 font-display text-[12.5px] font-bold text-white">
                      {t('Tavsiya')}
                    </span>
                  )}
                  <h3
                    className={`font-display text-lg font-bold ${
                      plan.featured ? 'text-keleshek-purple-dark' : 'text-keleshek-ink'
                    }`}
                  >
                    {t(plan.name)}
                  </h3>
                  <p className="mt-1 text-[13px] text-keleshek-muted">
                    {t(plan.note)}
                  </p>
                  <p className="mt-5 flex items-baseline gap-1.5">
                    <span className="font-display text-4xl font-extrabold tracking-tight text-keleshek-ink">
                      {plan.price === null
                        ? '—'
                        : plan.price === 0
                          ? `${formatNumber(0)} ${t("so'm")}`
                          : formatNumber(plan.price)}
                    </span>
                    {plan.price !== null && plan.price !== 0 && (
                      <span className="text-[13px] text-keleshek-muted">
                        {t(plan.period)}
                      </span>
                    )}
                  </p>

                  <ul className="mt-6 flex-1 divide-y divide-keleshek-border">
                    {plan.features.map((feature) => (
                      <li key={feature} className="flex items-start gap-2.5 py-2.5 text-[13.5px]">
                        <Check
                          size={15}
                          className="mt-0.5 shrink-0 text-keleshek-purple-dark"
                        />
                        <span className="text-keleshek-ink-soft">
                          {t(feature)}
                        </span>
                      </li>
                    ))}
                  </ul>

                  <Link
                    to={plan.to}
                    className={
                      plan.featured
                        ? 'btn-k btn-primary mt-7 px-5 py-3 text-sm'
                        : `${outlineBtn} mt-7 px-5 py-3 text-sm`
                    }
                  >
                    {t(plan.cta)}
                    <ArrowRight size={16} />
                  </Link>
                </article>
              </Reveal>
            ))}
          </div>

          {/* Maktab tariflari — qisqa lentа. To'liq solishtirish «Narxlar»
              sahifasida: bitta sahifaga barcha tarifni tiqish o'rniga. */}
          {schoolPlans.length > 0 && (
            <Reveal delay={0.05}>
              <div className="mt-6 rounded-4xl border border-keleshek-border bg-keleshek-surface px-5 py-5 sm:px-7 sm:py-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="font-display text-[15px] font-bold text-keleshek-ink">
                    {t("Maktab va o'quv markazlari uchun") + ' — ' + t('bir sinf emas, butun muassasa')}
                  </p>
                  <Link
                    to="/narxlar"
                    className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-keleshek-purple-dark hover:underline"
                  >
                    {t('Barcha tariflarni ko\'rish')}
                    <ArrowRight size={14} />
                  </Link>
                </div>
                <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {schoolPlans.map((plan) => (
                    <li key={plan.code} className="rounded-2xl border border-keleshek-border bg-white px-4 py-3">
                      <p className="font-display text-[12.5px] font-bold tracking-wide text-keleshek-purple-dark">
                        {schoolPlanLabel(plan.code)}
                        {plan.recommended && (
                          <span className="ml-1.5 rounded-full bg-keleshek-purple-glow px-1.5 py-0.5 text-[12.5px] text-keleshek-purple-dark">
                            {t('Tavsiya')}
                          </span>
                        )}
                      </p>
                      <p className="mt-1 font-display text-[17px] font-extrabold text-keleshek-ink">
                        {plan.amountUzs === null ? t('Kelishuv asosida') : formatNumber(plan.amountUzs)}
                      </p>
                      <p className="text-[12.5px] text-keleshek-muted">
                        {plan.amountUzs === null
                          ? t('hajm va modulga qarab narx')
                          : t('{n} o\'quvchigacha / oy', { n: plan.studentLimit ?? 0 })}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          )}
        </div>
      </section>

      {/* ---------------------------------------------------------- faq */}
      <section id="tez-tez-soraladigan-savollar" className="relative scroll-mt-28 py-16 sm:py-20">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <Reveal className="text-center">
            <p className="k-eyebrow">{t('Savol-javob')}</p>
            <h2 className="mt-3 text-3xl sm:text-[2.4rem]">{t("Tez-tez so'raladigan savollar")}</h2>
          </Reveal>

          <div className="mt-10 space-y-3">
            {faqs.map((faq) => (
              <Reveal key={faq.q}>
                <details className="group rounded-3xl border border-keleshek-border bg-white px-5 py-4">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-[15px] font-bold tracking-tight [&::-webkit-details-marker]:hidden">
                    {t(faq.q)}
                    <Plus
                      size={17}
                      className="shrink-0 text-keleshek-purple-dark transition-transform duration-200 group-open:rotate-45"
                    />
                  </summary>
                  <p className="mt-3 border-t border-keleshek-border pt-3 text-[13.5px] leading-relaxed text-keleshek-muted">{t(faq.a)}</p>
                </details>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* --------------------------------------------------------- cta */}
      <section className="relative px-4 pb-20 sm:px-6 sm:pb-24">
        <Reveal className="mx-auto max-w-7xl">
          {/* Sahifadagi yagona chuqur violet blok — tekis rang, nur dog'i yo'q. */}
          <div className="grain relative overflow-hidden rounded-5xl bg-keleshek-purple-deep px-7 py-12 text-center sm:px-12 sm:py-16">
            <h2 className="relative text-3xl text-white sm:text-[2.5rem] sm:leading-tight">
              {t("Kelajagingizni bugundan boshlang")}
            </h2>
            <p className="relative mx-auto mt-4 max-w-2xl text-[14.5px] leading-relaxed text-keleshek-purple-mist">
              {t("Qobiliyatingizni aniqlang, maqsadingizni qo'ying va Keleshek AI sizga bosqichma-bosqich yo'l xaritasini tuzsin.")}
            </p>
            <div className="relative mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/kirish?mode=signup"
                className="btn-k bg-white px-6 py-3.5 text-[15px] text-keleshek-purple-dark"
              >
                {t("Hozir ro'yxatdan o'ting")}
                <ArrowRight size={17} />
              </Link>
              <Link
                to="/test"
                className="btn-k border border-white/40 px-6 py-3.5 text-[15px] text-white"
              >
                {t("Avval testni ko'raman")}
              </Link>
            </div>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
