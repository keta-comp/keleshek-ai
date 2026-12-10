import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpenCheck,
  Compass,
  Eye,
  Lock,
  Map,
  SearchX,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingDown,
  Users,
} from 'lucide-react';
import Reveal from '../components/shared/Reveal';
import { useCareerCatalog } from '../hooks/useCareerCatalog';
import { ROUTES } from '../config/routes';
import { formatNumber } from '../i18n';
import { useT } from '../i18n/hooks';

const problems = [
  {
    icon: SearchX,
    title: 'Tanlov ma\'lumotsizlik bilan',
    text: 'O\'quvchi ko\'pincha qaysi kasb uning qiziqishiga mos kelishini, qaysi fanlar kerakligini va qayerda o\'qish mumkinligini bir vaqtda bilmaydi.',
  },
  {
    icon: TrendingDown,
    title: 'Bir martalik qaror',
    text: 'Kasb tanlovi ko\'pincha imtihon oldidan, bir kechada qilinadi. Natijada o\'qishni tashlash yoki yo\'nalishni almashtirish holatlari ko\'payadi.',
  },
  {
    icon: Users,
    title: 'Yordamchi kamdan-kam uchraydi',
    text: 'Katta shaharlardan tashqarida karyera maslahatchisi yoki yo\'naltirilgan mentor topish qiyin. Axborot esa har xil manbalarda tarqoq.',
  },
];

interface SolutionCard {
  icon: typeof Target;
  title: string;
  text: string;
  /** `{n}` kabi o'rniga qo'yishlar — kalit o'zbekcha matnda qoladi. */
  vars?: Record<string, string>;
}

const solutions = (careerCount: string): SolutionCard[] => [
  {
    icon: Target,
    title: 'Strukturallashtirilgan kasb testi',
    text: 'Qiziqish, fanlar, qobiliyat, ish muhiti va maqsadlar bo\'yicha javoblar asosida hisoblanadigan moslik — tasodifiy ro\'yxat emas.',
  },
  {
    icon: Map,
    title: 'Shaxsiy yo\'l xaritasi',
    text: 'Tanlangan kasbgacha bo\'lgan bosqichlar: asos, ixtisoslik, amaliyot, imtihonga tayyorgarlik va portfolio.',
  },
  {
    icon: BookOpenCheck,
    title: 'Katalog, yangilanib boradigan ma\'lumot',
    text: "Hozirda {n} kasb yo'nalishi kiritilgan; universitetlar ro'yxati «Universitetlar» sahifasidagi katalogda. Son ma'lumot bazasidan o'qiladi va ma'muriy panel orqali to'ldiriladi.",
    vars: { n: careerCount },
  },
  {
    icon: Sparkles,
    title: 'AI Mentor',
    text: 'Sizning profilingiz va test natijangizni bilgan holda javob beradigan yordamchi — umumiy maslahat emas, aniq qadam.',
  },
];

const principles = [
  {
    icon: ShieldCheck,
    title: 'Tasdiqlanmagan ma\'lumotni o\'ylab topmaymiz',
    text: 'Universitet kirish shartlari, narx va grant ma\'lumotlari manba ko\'rsatilgan holda kiritiladi. Aniq bo\'lmagan joyda "tekshirilmoqda" belgisi qoladi.',
  },
  {
    icon: Lock,
    title: 'O\'quvchi ma\'lumoti himoyasi',
    text: 'Onboarding javoblari va test natijalari faqat o\'z egasiga ochiq. RLS qoidalari ma\'lumotlar bazasi darajasida qo\'llanadi.',
  },
  {
    icon: Eye,
    title: 'Tavsiya sababi bilan',
    text: 'Har bir tavsiya "nega shu kasb?" savoliga javob beradi — qaysi javobingiz qanday hisobga kirganini ko\'rsatamiz.',
  },
];

export default function About() {
  const t = useT();
  const careerCatalog = useCareerCatalog();
  const careerCount = careerCatalog ? formatNumber(careerCatalog.list.length) : '—';
  return (
    <div className="overflow-hidden">
      <section className="grain relative pt-28 pb-14 sm:pt-32 lg:pb-20">
        <div className="halo -top-20 right-[-8%] h-[440px] w-[440px] bg-keleshek-purple/20" />
        <div className="relative mx-auto max-w-3xl px-4 text-center sm:px-6">
          <Reveal>
            <span className="glass inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[12.5px] font-semibold text-keleshek-purple-deep">
              <span className="h-1.5 w-1.5 rounded-full bg-keleshek-purple" />
              {t('Bizning maqsadimiz')}
            </span>
          </Reveal>
          <Reveal delay={0.06}>
            <h1 className="mt-6 text-[2.3rem] leading-[1.06] sm:text-5xl">
              {t("Har bir o'quvchi o'z yo'nalishini")}{' '}
              <span className="text-keleshek-purple-dark">{t("o'z tanloviga")}</span>{' '}
              {t('qoldirmasin')}
            </h1>
          </Reveal>
          <Reveal delay={0.12}>
            <p className="mx-auto mt-6 max-w-2xl text-[15px] leading-relaxed text-keleshek-muted sm:text-base">
              {t("Keleshek AI — 9–11 sinf o'quvchilari, talabalar va ularning oilalari uchun qurilgan ta'lim va karyera platformasi. U qiziqishni aniqlaydi, kasbni tanlaydi, universitetni topadi va buning uchun qanday bosqichlar kerakligini ko'rsatadi.")}
            </p>
          </Reveal>
          <Reveal delay={0.18}>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link to={ROUTES.test} className="btn-k btn-primary px-5 py-3 text-sm">
                {t('Kasb testini boshlash')}
                <ArrowRight size={16} />
              </Link>
              <Link to={ROUTES.universities} className="btn-k btn-ghost px-5 py-3 text-sm">
                <Compass size={16} className="text-keleshek-purple-dark" />
                {t("Universitetlarni ko'rish")}
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ------------------------------------------------------- muammo */}
      <section className="relative py-14 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <Reveal className="max-w-2xl">
            <p className="k-eyebrow">{t('Muammo')}</p>
            <h2 className="mt-3 text-3xl sm:text-[2.4rem] sm:leading-tight">
              {t("Kasb tanlovi ko'pincha eng muhim, eng yaxshi bilmasdan qilingan qarordir")}
            </h2>
          </Reveal>
          <div className="mt-11 grid gap-5 lg:grid-cols-3">
            {problems.map((problem, index) => (
              <Reveal key={problem.title} delay={index * 0.07}>
                <article className="clay h-full rounded-4xl p-6">
                  <span className="clay-icon h-12 w-12">
                    <problem.icon size={20} className="text-keleshek-purple-dark" />
                  </span>
                  <h3 className="mt-5 font-display text-[17px] font-bold tracking-tight">
                    {t(problem.title)}
                  </h3>
                  <p className="mt-2 text-[13.5px] leading-relaxed text-keleshek-muted">
                    {t(problem.text)}
                  </p>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------- yechim */}
      <section className="relative py-14 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <Reveal className="max-w-2xl">
            <p className="k-eyebrow">{t('Yechim')}</p>
            <h2 className="mt-3 text-3xl sm:text-[2.4rem] sm:leading-tight">
              {t('Bir joyda: aniqlash, tanlash, rejalashtirish')}
            </h2>
            <p className="mt-4 text-[15px] text-keleshek-muted">
              {t("Platforma to'rt bosqichni ketma-ket bog'laydi — har bir bosqich keyingisini asoslantiradi.")}
            </p>
          </Reveal>
          <div className="mt-11 grid gap-5 sm:grid-cols-2">
            {solutions(careerCount).map((solution, index) => (
              <Reveal key={solution.title} delay={index * 0.06}>
                <article className="clay flex h-full gap-4 rounded-4xl p-6">
                  <span className="clay-icon h-12 w-12 shrink-0">
                    <solution.icon size={20} className="text-keleshek-purple-dark" />
                  </span>
                  <div>
                    <h3 className="font-display text-[17px] font-bold tracking-tight">
                      {t(solution.title)}
                    </h3>
                    <p className="mt-2 text-[13.5px] leading-relaxed text-keleshek-muted">
                      {t(solution.text, solution.vars)}
                    </p>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------- missiya va vizyon */}
      <section className="relative py-14 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="grid gap-5 lg:grid-cols-2">
            <Reveal>
              <div className="glass-deep glass-sheen relative h-full overflow-hidden rounded-4xl p-8 text-white">
                <p className="text-[12.5px] font-bold uppercase tracking-[0.16em] text-white/70">
                  {t('Missiyamiz')}
                </p>
                <h3 className="mt-4 font-display text-2xl font-extrabold leading-snug tracking-tight text-white">
                  {t("Toshkentdagi o'quvchi bilan Nukusdagi o'quvchining tanlov imkoniyati bir xil bo'lishi kerak.")}
                </h3>
                <p className="mt-4 text-[14.5px] leading-relaxed text-white/90">
                  {t("Buning uchun karyera ma'lumotini bepul, tushunarli va doimiy yangilanadigan ko'rinishda beramiz — bir martalik maslahat emas, yo'l davomida yordamchi.")}
                </p>
              </div>
            </Reveal>
            <Reveal delay={0.08}>
              <div className="clay h-full rounded-4xl p-8">
                <p className="text-[12.5px] font-bold uppercase tracking-[0.16em] text-keleshek-purple-dark">
                  {t('Vizyonimiz')}
                </p>
                <h3 className="mt-4 font-display text-2xl font-extrabold leading-snug tracking-tight">
                  {t("O'zbekistondagi har bir o'rta maktab o'quvchisining shaxsiy karyera mentoridan foydalana olishi.")}
                </h3>
                <p className="mt-4 text-[14.5px] leading-relaxed text-keleshek-muted">
                  {t("Platforma o'zbek tilida ishlaydi va arxitekturasi qoraqalpoq, rus va ingliz tillarini qo'shishga tayyor: barcha matnlar, kasblar va test savollari bir tilga bog'lanmagan holda saqlanadi.")}
                </p>
                <div className="mt-6 flex flex-wrap gap-2">
                  {["O'zbek", "Qoraqalpoq", "Русский", "English"].map((lang, i) => (
                    <span
                      key={lang}
                      className={
                        i === 0
                          ? 'rounded-full bg-keleshek-purple-dark px-3 py-1 text-xs font-semibold text-white'
                          : 'rounded-full border border-keleshek-border bg-white px-3 py-1 text-xs font-medium text-keleshek-muted'
                      }
                    >
                      {t(lang)}
                      {i > 0 && ` ${t('— rejada')}`}
                    </span>
                  ))}
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* -------------------------------------------------- tamoyillar */}
      <section className="relative py-14 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <Reveal className="max-w-2xl">
            <p className="k-eyebrow">{t('Ishlash tamoyillarimiz')}</p>
            <h2 className="mt-3 text-3xl sm:text-[2.4rem] sm:leading-tight">
              {t('Narsalarni qanday qilamiz')}
            </h2>
          </Reveal>
          <div className="mt-11 grid gap-5 lg:grid-cols-3">
            {principles.map((principle, index) => (
              <Reveal key={principle.title} delay={index * 0.07}>
                <article className="rounded-4xl border border-keleshek-border bg-white/70 p-6">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-keleshek-purple-glow text-keleshek-purple-dark">
                    <principle.icon size={19} />
                  </span>
                  <h3 className="mt-5 font-display text-[16px] font-bold tracking-tight">
                    {t(principle.title)}
                  </h3>
                  <p className="mt-2 text-[13.5px] leading-relaxed text-keleshek-muted">
                    {t(principle.text)}
                  </p>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------- CTA */}
      <section className="relative pb-20 pt-6">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <Reveal>
            <div className="glass glass-sheen relative overflow-hidden rounded-4xl px-7 py-10 text-center">
              <div className="halo left-1/2 top-0 h-64 w-64 -translate-x-1/2 bg-keleshek-purple/25" />
              <h2 className="relative text-2xl sm:text-3xl">
                {t("Yo'nalishingizni birinchi testdan boshlang")}
              </h2>
              <p className="relative mx-auto mt-3 max-w-xl text-[15px] text-keleshek-muted">
                {t('Test bepul va taxminan 10 daqiqani oladi. Natijalar profilingizda saqlanadi va istalgan vaqtda qayta o\'tkazishingiz mumkin.')}
              </p>
              <div className="relative mt-7 flex flex-wrap items-center justify-center gap-3">
                <Link to={ROUTES.test} className="btn-k btn-primary px-6 py-3.5 text-[15px]">
                  {t('Bepul boshlash')}
                  <ArrowRight size={16} />
                </Link>
                <Link to={ROUTES.pricing} className="btn-k btn-ghost px-5 py-3.5 text-[15px]">
                  {t("Narxlarni ko'rish")}
                </Link>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </div>
  );
}
