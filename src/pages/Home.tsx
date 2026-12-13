import { useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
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
  GraduationCap,
  Palette,
  Play,
  Plus,
  Route,
  Scale,
  ShieldAlert,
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
import { usePricing } from '../lib/pricingSource';
import Reveal from '../components/shared/Reveal';
import LiveStatCards from '../components/shared/LiveStatCards';
import RegisteredCount from '../components/shared/RegisteredCount';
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
 * Tarif kartalari. Narx frontend'da yozilmagan — `subscription_plans`
 * jadvalidan keladi (`usePricing`); baza javob bermaganda migratsiyadagi
 * seed qiymati ishlatiladi va manba ostida ochiq aytiladi.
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
        'AI kasb testi',
        'Kasb tavsiyalari va izohlar',
        'Universitetlar katalogi',
        'Yo\'l xaritasi va progress',
        'Bepul kurslarga yozilish',
      ],
      cta: 'Bepul boshlash',
      to: '/test',
      featured: false,
    },
    {
      name: 'Premium',
      price: premiumAmount,
      period: "so'm / oy",
      note: sellable
        ? 'Oylik obuna — holat faqat to\'lov provayderi tasdig\'i bilan o\'zgaradi.'
        : 'To\'lov tizimi ulanmagan — hozircha sotib olinmaydi.',
      features: [
        'Barcha bepul imkoniyatlar',
        'Premium kurslar (hozircha mavjud emas)',
        'Sertifikatlar (hozircha mavjud emas)',
        'Mentorlar bilan chat (hozircha mavjud emas)',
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
    a: 'Ro\'yxatdan o\'tish, onboarding, kasb testi, AI tahlil, yo\'l xaritasi va bepul kurslar — hammasi bepul. To\'lov tizimi hali ulanmagan, shuning uchun kartadan pul yechilmaydi; tarif holatini "Narxlar" sahifasidan ko\'rasiz.',
  },
  {
    q: 'Kasb testi qancha vaqt oladi?',
    a: 'Test bo\'limma-bo\'lim topshiriladi va javoblar avtomatik saqlanadi. Bir bo\'limni tugatib, davom ettirishni keyinroq ham boshlashingiz mumkin.',
  },
  {
    q: 'Natijalar qayerda saqlanadi?',
    a: 'Javob va hisoblangan natijalar profilingizga bog\'lanib, ma\'lumotlar bazasida saqlanadi. Kirish qilgan har qanday qurilmadan "Test natijalari" bo\'limida ko\'rasiz.',
  },
  {
    q: 'Universitet ma\'lumotlari qanchalik ishonchli?',
    a: 'Katalogdagi ma\'lumotlar ochiq manbalardan yig\'ilgan. Qabul narxlari, grant va fan kombinatsiyalari yildan-yilga o\'zgaradi, shuning uchun tanlovdan oldin universitetning rasmiy saytini tekshirishni tavsiya qilamiz.',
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

const heroRise: Variants = {
  hidden: { opacity: 0, y: 22, scale: 0.97 },
  show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.75, ease: heroEase } },
};

/**
 * Hero sahnasi. Rasm kesilgan qirrali (fon shaffof), shuning uchun u
 * oddiy "kartochka" ichiga emas, halqa + yorugʻlik koʻli ustiga turadi.
 * Qatlamlar turli chuqurlikda siljiydi: sichqoncha harakati rasmni
 * sekin, yorliqlarni kuchliroq buradi. Sensorli ekranlarda va
 * `prefers-reduced-motion` yoqilganda parallax umuman hisoblanmaydi.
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
      {/* Yorugʻlik manbai va halqa: rasm orqasidagi chuqurlik */}
      <motion.div
        style={{ x: ringX, y: ringY }}
        className="pointer-events-none absolute inset-0 flex items-center justify-center"
      >
        <svg viewBox="0 0 600 600" className="h-[92%] w-[92%] max-w-[640px]" aria-hidden="true">
          <defs>
            <linearGradient id="hero-ring-grad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#a08bff" />
              <stop offset="52%" stopColor="#7c5cff" />
              <stop offset="100%" stopColor="#4b2fd6" />
            </linearGradient>
            <radialGradient id="hero-core-grad">
              <stop offset="0%" stopColor="rgba(124, 92, 255, 0.30)" />
              <stop offset="100%" stopColor="rgba(124, 92, 255, 0)" />
            </radialGradient>
          </defs>
          <circle cx="300" cy="300" r="248" fill="url(#hero-core-grad)" />
          <circle
            className="hero-ring"
            cx="300"
            cy="300"
            r="248"
            fill="none"
            stroke="url(#hero-ring-grad)"
            strokeOpacity="0.62"
            strokeWidth="1.5"
            pathLength={1}
          />
          <g className="hero-orbit">
            <circle
              cx="300"
              cy="300"
              r="222"
              fill="none"
              stroke="#7c5cff"
              strokeOpacity="0.34"
              strokeWidth="2"
              strokeLinecap="round"
              strokeDasharray="2 26"
            />
          </g>
        </svg>
      </motion.div>

      {/* Rasm ostidagi yorugʻlik koʻli — obyekt yerda turgandek */}
      <div className="hero-pool pointer-events-none absolute bottom-[10%] left-1/2 h-32 w-[70%] -translate-x-1/2" />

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
                <div className="glass flex items-center gap-2.5 rounded-2xl py-2 pl-2 pr-3.5">
                  <span className="clay-icon h-9 w-9 shrink-0">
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
      <div className="face-3d glass glass-sheen relative rounded-5xl p-4 sm:p-5">
        <div className="flex items-center gap-2">
          <p className="font-display text-sm font-bold tracking-tight">{t('Mos kasblar ekrani')}</p>
          <span className="rounded-full bg-keleshek-purple-glow px-2 py-0.5 text-[12.5px] font-semibold text-keleshek-purple-dark">
            {matches.length > 0 ? t('Sizning natijangiz') : t('Katalogdan')}
          </span>
        </div>
        <p className="mb-4 text-[12.5px] text-keleshek-muted">
          {matches.length > 0
            ? t("Bu — siz topshirgan testning haqiqiy ballari. Administrator kasb kartasini tahrirlasa, shu ro'yxat ham yangilanadi.")
            : t("Kasb testi hali topshirilmagan — quyidagilar katalog ro'yxati, moslik foizi emas. Testni topshirgach shu yerda sizning ballaringiz chiqadi.")}
        </p>

        <div className="space-y-2.5">
          {preview.length === 0 && (
            <p className="text-[12.5px] text-keleshek-muted">{t('Kasblar katalogi o‘qilmoqda…')}</p>
          )}
          {preview.map(({ career, score }) => {
            const Icon = careerIcons[career.slug] ?? Target;
            return (
              <div key={career.slug} className="clay rounded-2xl px-3 py-2.5">
                <div className="flex items-center gap-2.5">
                  <span className="clay-icon h-8 w-8 shrink-0">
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
                    <span className="shrink-0 rounded-full bg-keleshek-purple-glow/60 px-2 py-0.5 text-[12.5px] font-semibold text-keleshek-purple-deep">
                      {t(DEMAND_LABELS[career.demand] ?? 'Katalog kartasi')}
                    </span>
                  ) : (
                    <span className="font-display text-sm font-extrabold text-keleshek-purple-dark">
                      {score}%
                    </span>
                  )}
                </div>
                {score !== null && (
                  <div className="clay-inset mt-2 h-1.5 overflow-hidden rounded-full">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-keleshek-purple-dark to-keleshek-purple-deep"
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
  const premiumAmount = pricing?.student?.amountUzs ?? null;
  const plans = useMemo(() => buildPlans(premiumAmount), [premiumAmount]);
  const schoolPlans = pricing?.schools ?? [];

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

  /* `src` — son qayerdan kelishi. Katalog sonlari bazadan o'qiladi (statik
     nusxaga qaytadi), `ilova` esa sahifaning o'zida belgilangan ro'yxat:
     buni yashirib "jonli ma'lumot" deb ko'rsatish mumkin emas. */
  const stats = [
    { value: careerCount, label: 'Kasb yo\'nalishi', src: 'careers' },
    { value: uniCount, label: 'Universitet ma\'lumotlari', src: 'universities' },
    { value: `${steps.length}`, label: 'AI tahlil bosqichi', src: 'ilova' },
    { value: `${BANK_CATEGORIES.length}`, label: 'Test bo\'limi', src: 'test-bank' },
  ];

  /* Katalog bazadan o'qilmasa statik faylga qaytadi. Raqamlar «jonli»
     ko'rinishi xato — manba ostida ochiq aytiladi (Universities/Careers
     sahifalari ham shu usulda). */
  const catalogStatic = catalog?.source === 'static' || careerCatalog?.source === 'static';
  const catalogNotice = catalogStatic ? catalog?.notice ?? careerCatalog?.notice ?? null : null;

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
        <div className="halo -top-24 right-[-6%] h-[520px] w-[520px] bg-keleshek-purple/25" />
        <div className="halo top-40 left-[-10%] h-[420px] w-[420px] bg-keleshek-purple-light/20" />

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
                {t('rejalashtir.')}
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
                    stroke="url(#hero-underline-grad)"
                    strokeWidth="4"
                    strokeLinecap="round"
                    pathLength={1}
                  />
                  <defs>
                    <linearGradient id="hero-underline-grad" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#a08bff" />
                      <stop offset="100%" stopColor="#5b3df5" />
                    </linearGradient>
                  </defs>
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
                className="btn-k btn-ghost px-5 py-3.5 text-[15px]"
              >
                <Play size={15} className="text-keleshek-purple-dark" />
                {t('Qanday ishlaydi')}
              </a>
            </motion.div>

            {/* nechta odam roʻyxatdan oʻtgani — bazadagi haqiqiy yozuvlar
                soni; sahifa ochiq turganda o'zi oshib boradi. */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.3 }}
              className="mt-7"
            >
              <RegisteredCount />
            </motion.div>
          </div>

          <div className="relative min-w-0">
            <HeroStage badges={heroBadges} />
          </div>
        </div>

        {/* ---------------------------------------------------- stats rail */}
        <div className="relative mx-auto mt-20 max-w-7xl px-4 sm:px-6">
          <Reveal className="glass grid grid-cols-2 gap-y-6 rounded-4xl px-6 py-7 sm:grid-cols-4 sm:px-8">
            {stats.map((stat) => (
              <div key={stat.label} className="text-center sm:text-left">
                <p className="font-display text-2xl font-extrabold tracking-tight text-keleshek-ink sm:text-3xl">
                  {stat.value}
                </p>
                <p className="mt-1 text-xs text-keleshek-muted">{t(stat.label)}</p>
                <p className="mt-1 font-mono text-[10.5px] leading-none text-keleshek-muted">
                  {t(stat.src)}
                </p>
              </div>
            ))}
          </Reveal>
          {catalogNotice && (
            <p className="mx-auto mt-3 flex max-w-3xl items-start justify-center gap-2 px-4 text-center text-xs leading-relaxed text-keleshek-muted">
              <ShieldAlert size={13} className="mt-0.5 shrink-0" />
              <span>{catalogNotice}</span>
            </p>
          )}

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
            className="marquee-fade relative mt-14 overflow-hidden border-y border-keleshek-border/60 bg-white/35"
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
                      <span className="px-4 font-display font-bold text-keleshek-ink/75">{uni.short}</span>
                      {uni.city &&
                        uni.city !== 'Aniqlanmagan' &&
                        !uni.short!.toLowerCase().includes(uni.city.toLowerCase()) && (
                          <span className="text-keleshek-muted">{uni.city}</span>
                        )}
                      <span className="mx-4 h-1 w-1 rounded-full bg-keleshek-purple/40" />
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
                  <span className="clay-icon h-12 w-12">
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
                  <div className="clay-tint clay h-full rounded-4xl p-6">
                    <span className="font-display text-4xl font-extrabold leading-none text-keleshek-purple">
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
        <div className="halo top-1/3 right-[-8%] h-[440px] w-[440px] bg-keleshek-purple/15" />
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
            <ul className="mt-7 space-y-3.5">
              {reasons.map((reason) => (
                <li key={reason.text} className="flex items-start gap-3">
                  <span className="clay-icon mt-0.5 h-7 w-7 shrink-0">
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
              className="btn-k btn-ghost px-4 py-2.5 text-[13px]"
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
                  <span className="clay-icon h-12 w-12 shrink-0 font-display text-[12.5px] font-extrabold text-keleshek-purple-dark">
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
                className="glass-deep flex h-full min-h-[86px] items-center justify-center gap-2 rounded-3xl px-5 font-display text-[15px] font-bold text-white"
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

      {/* -------------------------------------------------------- plans */}
      <section id="narxlar" className="relative scroll-mt-28 py-16 sm:py-24">
        <div className="halo bottom-0 left-1/2 h-[420px] w-[680px] -translate-x-1/2 bg-keleshek-purple/12" />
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
                      ? 'glass-deep relative flex h-full flex-col rounded-5xl p-7 text-white'
                      : 'clay relative flex h-full flex-col rounded-5xl p-7'
                  }
                >
                  {plan.featured && (
                    <span className="absolute -top-3 right-6 rounded-full bg-white px-3 py-1 font-display text-[12.5px] font-bold text-keleshek-purple-dark shadow-depth-sm">
                      {t('Tavsiya')}
                    </span>
                  )}
                  <h3
                    className={`font-display text-lg font-bold ${
                      plan.featured ? 'text-white' : 'text-keleshek-ink'
                    }`}
                  >
                    {t(plan.name)}
                  </h3>
                  <p className={`mt-1 text-[13px] ${plan.featured ? 'text-white/90' : 'text-keleshek-muted'}`}>
                    {t(plan.note)}
                  </p>
                  <p className="mt-5 flex items-baseline gap-1.5">
                    <span className="font-display text-4xl font-extrabold tracking-tight">
                      {plan.price === null
                        ? '—'
                        : plan.price === 0
                          ? t('Bepul')
                          : formatNumber(plan.price)}
                    </span>
                    {plan.price !== null && plan.price !== 0 && (
                      <span className={`text-[13px] ${plan.featured ? 'text-white/90' : 'text-keleshek-muted'}`}>
                        {t(plan.period)}
                      </span>
                    )}
                  </p>

                  <ul className={`mt-6 flex-1 space-y-3 ${plan.featured ? 'border-white/25' : ''}`}>
                    {plan.features.map((feature) => (
                      <li key={feature} className="flex items-start gap-2.5 text-[13.5px]">
                        <Check
                          size={15}
                          className={
                            plan.featured ? 'mt-0.5 text-keleshek-purple-mist' : 'mt-0.5 text-keleshek-purple-dark'
                          }
                        />
                        <span className={plan.featured ? 'text-white/92' : 'text-keleshek-ink-soft'}>
                          {t(feature)}
                        </span>
                      </li>
                    ))}
                  </ul>

                  <Link
                    to={plan.to}
                    className={
                      plan.featured
                        ? 'btn-k mt-7 bg-white px-5 py-3 text-sm text-keleshek-purple-dark shadow-[0_14px_28px_-14px_rgba(20,6,60,0.7)]'
                        : 'btn-k btn-primary mt-7 px-5 py-3 text-sm'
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
              <div className="clay-inset mt-6 rounded-4xl px-5 py-5 sm:px-7 sm:py-6">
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
                    <li key={plan.code} className="clay rounded-2xl px-4 py-3">
                      <p className="font-display text-[12.5px] font-bold tracking-wide text-keleshek-purple-dark">
                        {schoolPlanLabel(plan.code)}
                        {plan.recommended && (
                          <span className="ml-1.5 rounded-full bg-keleshek-purple-glow px-1.5 py-0.5 text-[11px] text-keleshek-purple-deep">
                            {t('Tavsiya')}
                          </span>
                        )}
                      </p>
                      <p className="mt-1 font-display text-[17px] font-extrabold text-keleshek-ink">
                        {plan.amountUzs === null ? t('Kelishuv asosida') : formatNumber(plan.amountUzs)}
                      </p>
                      <p className="text-[12px] text-keleshek-muted">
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

          {pricing?.source === 'seed' && pricing.notice && (
            <p className="mt-4 flex items-start justify-center gap-2 text-center text-[12px] leading-relaxed text-keleshek-muted">
              <ShieldAlert size={13} className="mt-0.5 shrink-0" />
              <span>{t(pricing.notice)}</span>
            </p>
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
                <details className="clay group rounded-3xl px-5 py-4 open:rounded-b-none">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-[15px] font-bold tracking-tight [&::-webkit-details-marker]:hidden">
                    {t(faq.q)}
                    <Plus
                      size={17}
                      className="shrink-0 text-keleshek-purple-dark transition-transform duration-200 group-open:rotate-45"
                    />
                  </summary>
                  <p className="mt-3 text-[13.5px] leading-relaxed text-keleshek-muted">{t(faq.a)}</p>
                </details>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* --------------------------------------------------------- cta */}
      <section className="relative px-4 pb-20 sm:px-6 sm:pb-24">
        <Reveal className="mx-auto max-w-7xl">
          <div className="glass-deep grain relative overflow-hidden rounded-5xl px-7 py-12 text-center sm:px-12 sm:py-16">
            <div className="halo -top-20 left-1/2 h-[320px] w-[520px] -translate-x-1/2 bg-white/20" />
            <h2 className="relative text-3xl text-white sm:text-[2.5rem] sm:leading-tight">
              {t("Kelajagingizni bugundan boshlang")}
            </h2>
            <p className="relative mx-auto mt-4 max-w-2xl text-[14.5px] leading-relaxed text-white/85">
              {t("Qobiliyatingizni aniqlang, maqsadingizni qo'ying va Keleshek AI sizga bosqichma-bosqich yo'l xaritasini tuzsin.")}
            </p>
            <div className="relative mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/kirish?mode=signup"
                className="btn-k bg-white px-6 py-3.5 text-[15px] text-keleshek-purple-dark shadow-[0_16px_32px_-14px_rgba(20,6,60,0.7)]"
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
