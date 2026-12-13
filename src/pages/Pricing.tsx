import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, CheckCircle2, Clock, Lock, Plug, ShieldAlert, Sparkles } from 'lucide-react';
import { ROUTES } from '../config/routes';
import { formatMoney, formatNumber } from '../i18n';
import { useT } from '../i18n/hooks';
import { usePricing } from '../lib/pricingSource';
import {
  isPaymentProviderConfigured,
  startCheckout,
  type CheckoutPlan,
  type CheckoutResult,
  type PlanId,
} from '../lib/checkout';

type FeatureState = 'live' | 'planned';

interface PlanFeature {
  label: string;
  state: FeatureState;
}

interface PlanCard extends CheckoutPlan {
  description: string;
  features: PlanFeature[];
  buttonText: string;
  highlight: boolean;
  /** `true` — narx bazadan o'qilmadi: «—» ko'rsatiladi, to'lov boshlanmaydi. */
  priceUnknown: boolean;
}

/**
 * Narx frontend'da yozilmaydi — `subscription_plans` tarifi (`usePricing`)
 * yagona manba. Baza o'qilmagan bo'lsa `SEED` qiymati (migratsiyadagi bilan
 * bir xil) ishlatiladi va sahifa ostida manba ochiq aytiladi.
 */
function buildPlans(premiumAmount: number | null): PlanCard[] {
  return [
    {
      id: 'free',
      name: 'Asosiy',
      amount: 0,
      description: "Karyera tanlovida birinchi qadamlar uchun",
      features: [
        { label: 'AI kasb testi va natijalar tarixi', state: 'live' },
        { label: 'Kasb tavsiyalari va moslik izohlari', state: 'live' },
        { label: 'AI tahlil sahifasi', state: 'live' },
        { label: "Yo'l xaritasi va vazifa progressi", state: 'live' },
        { label: "Universitetlar katalogi va saqlangan ro'yxat", state: 'live' },
        { label: "Yo'nalishlar (kasblar) katalogi", state: 'live' },
        { label: 'Bepul kurslarga yozilish va darslarni belgilash', state: 'live' },
        { label: 'AI mentor bilan suhbat', state: 'live' },
      ],
      buttonText: 'Bepul boshlash',
      highlight: false,
      priceUnknown: false,
    },
    {
      id: 'premium',
      name: 'Premium',
      amount: premiumAmount ?? 0,
      description: "Karyeringizni rivojlantirish uchun to'liq imkoniyatlar",
      features: [
        { label: 'Barcha Asosiy funksiyalari', state: 'live' },
        { label: 'Premium kurslar', state: 'planned' },
        { label: 'Mentorlar bilan chat', state: 'planned' },
        { label: 'Sertifikatlar', state: 'planned' },
        { label: 'Yangi funksiyalarga erta kirish', state: 'planned' },
      ],
      buttonText: "Premiumga o'tish",
      highlight: true,
      priceUnknown: premiumAmount === null,
    },
  ];
}


const faqs = [
  {
    question: 'Bepul versiyada nima bor?',
    answer:
      "Ro'yxatdan o'tib AI kasb testini topshirish, natijalar va moslik izohlarini ko'rish, kasblar hamda universitetlar katalogidan foydalanish, yo'l xaritasi tuzish, bepul kurslarga yozilish va AI mentor bilan suhbatlashish — bularning hammasi hozir ishlaydi va bepul.",
  },
  {
    question: "Premium hozir sotib olinadimi?",
    answer:
      "Yo'q. To'lov provayderi hali ulanmagan, shuning uchun kartadan pul yechilmaydi va obuna yoqilmaydi. Tarif ro'yxatidagi «hozircha mavjud emas» belgili bandlar ham shu sababli ishlamaydi. Hozircha platformaning barcha ishlayotgan imkoniyatlari Asosiy tarifda bepul.",
  },
  {
    question: "Obunani qanday bekor qilaman?",
    answer:
      "Hozircha bekor qilinadigan obuna yaratilmaydi — to'lov tizimi yo'q. Sozlamalarda ham obuna bo'limi mavjud emas. To'lov ishga tushgach, bekor qilish shu sahifa va sozlamalar orqali ko'rsatiladi.",
  },
  {
    question: 'Maktablar uchun korporativ tarif bormi?',
    answer:
      "Hozircha korporativ tarif yo'q — bu sahifada faqat Asosiy va Premium ko'rsatilgan, Premium ham sotilmaydi. Maktab va o'quv markazlari uchun narx tarif ishga tushgandan keyin e'lon qilinadi.",
  },
  {
    question: "To'lov qanday amalga oshiriladi?",
    answer:
      "Hozircha hech qanday to'lov olinmaydi: Payme, Click yoki Uzum ulanmagan. Real ulanishda tugma payments jadvaliga faqat «pending» yozuvini qo'shadi, «to'lov tasdiqlandi» holatini esa faqat provayderning server tasdigi o'zgartiradi.",
  },
  {
    question: 'Premium funksiyalar qachon ishlaydi?',
    answer:
      "«hozircha mavjud emas» deb belgilangan har bir band ishga tushgach bu sahifada yangilanadi. Biz mavjud bo'lmagan imkoniyatni sotishni yo'l qo'ymaymiz, shuning uchun avval funksiya, keyin tarif.",
  },
];

function EnvList({ items }: { items: string[] }) {
  return (
    <ul className="mt-2 flex flex-wrap gap-1.5">
      {items.map((item) => (
        <li
          key={item}
          className="rounded-lg bg-white/70 px-2 py-1 font-mono text-[11.5px] text-[#4B3AA0]"
        >
          {item}
        </li>
      ))}
    </ul>
  );
}

function Notice({ plan, data }: { plan: string; data: CheckoutResult }) {
  const t = useT();

  if (data.ok && data.kind === 'free') {
    return (
      <p className="text-[13.5px] text-keleshek-muted">
        {t("Asosiy tarifga o'tdingiz — panelingizga yo'naltirildi. Kerak bo'lsa kasb testini shu yerdan davom ettiring.")}
      </p>
    );
  }

  if (data.ok && data.kind === 'pending') {
    return (
      <div>
        <p className="font-semibold text-[#0B0B12]">{t("To'lov navbatga qo'yildi — tasdiqlanmagan")}</p>
        <p className="mt-1 text-[13.5px] leading-relaxed text-keleshek-muted">
          {t('«{plan}» uchun', { plan: t(plan) })}{' '}
          <code className="rounded bg-white/70 px-1 py-0.5 text-[13px]">payments</code> {t('jadvalida')}{' '}
          <code className="rounded bg-white/70 px-1 py-0.5 text-[13px]">pending</code> {t('yozuvi bor (ID:')}{' '}
          <code className="text-[13px]">{data.paymentId.slice(0, 8)}</code>
          {t(
            ", {provider}, {amount}). Pul hali yechilmagan va Premium hali yoqilmagan — holat faqat provayder tasdig'idan so'ng o'zgaradi. To'lovni davom ettirish uchun provayderni chaqiruvchi server funktsiyasi kerak; bo'lmasa yozuv",
            { provider: data.provider, amount: formatMoney(data.amount) },
          )}{' '}
          <code className="text-[13px]">pending</code> {t('holatida qoladi.')}
        </p>
      </div>
    );
  }

  if (!data.ok && data.kind === 'auth_required') {
    return (
      <div>
        <p className="font-semibold text-[#0B0B12]">{t('Avval tizimga kiring')}</p>
        <p className="mt-1 text-[13.5px] leading-relaxed text-keleshek-muted">
          {t("To'lov yozuvi profilga bog'lanadi. Pul yechilmadi.")}
        </p>
        <Link
          to={`${ROUTES.auth}?redirect=${ROUTES.pricing}`}
          className="mt-3 inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#5B3DF5] hover:underline"
        >
          {t("Kirish yoki ro'yxatdan o'tish")}
          <ArrowRight size={14} />
        </Link>
      </div>
    );
  }

  if (!data.ok && data.kind === 'insert_failed') {
    return (
      <div>
        <p className="font-semibold text-[#0B0B12]">{t('Yozuv saqlanmadi')}</p>
        <p className="mt-1 text-[13.5px] leading-relaxed text-keleshek-muted">
          {t('Pul yechilmadi. Server xabari: {detail}', { detail: data.detail })}
        </p>
      </div>
    );
  }

  return (
    <div>
      <p className="font-semibold text-[#0B0B12]">
        {t("To'lov tizimi ulanmagan — pul yechilmadi va obuna yoqilmadi")}
      </p>
      <p className="mt-1 text-[13.5px] leading-relaxed text-keleshek-muted">
        {t(
          "«{plan}» uchun so'rov yuborildi, lekin to'lov provayderi sozlanmaganligi sababli hech qanday yozuv yaratilmadi va hech qanday pullik funksiya ochilmadi. Real integratsiya uchun quyidagi muhit o'zgaruvchilari kerak:",
          { plan: t(plan) },
        )}
      </p>
      <p className="mt-3 text-[13px] font-semibold text-keleshek-muted">{t('Frontend (.env — faqat ochiq)')}</p>
      <EnvList items={data.missingEnv.frontend} />
      <p className="mt-3 text-[13px] font-semibold text-keleshek-muted">
        {t('Server (Edge Function sirli muhiti — brauzerga tushmaydi)')}
      </p>
      <EnvList items={data.missingEnv.server} />
    </div>
  );
}

export default function Pricing() {
  const t = useT();
  const pricing = usePricing();
  const plans = buildPlans(pricing?.student?.amountUzs ?? null);
  const [running, setRunning] = useState<PlanId | null>(null);
  const [outcome, setOutcome] = useState<{ plan: string; data: CheckoutResult } | null>(null);
  const [blocked, setBlocked] = useState<string | null>(null);
  const navigate = useNavigate();

  async function run(plan: PlanCard) {
    if (running) return;
    setOutcome(null);
    setBlocked(null);
    if (plan.priceUnknown) {
      /* Narxsiz checkout — `payments` qatoriga 0 yozib, keyin «pul yechilmadi»
         demoqchi emasimiz: so'rov umuman yuborilmaydi. */
      setBlocked(
        t(
          'Tarif narxi maʼlumotlar bazasidan oʻqilmadi — soʻrov yuborilmadi, pul yechilmadi va obuna yoqilmadi.',
        ),
      );
      return;
    }
    setRunning(plan.id);
    const data = await startCheckout(plan);
    setOutcome({ plan: plan.name, data });
    setRunning(null);
    if (data.ok && data.kind === 'free') navigate(ROUTES.dashboard);
  }

  return (
    <div className="pt-16 min-h-screen bg-white">
      {/* Hero */}
      <section className="py-20 bg-gradient-to-b from-[#F4F0FF] to-white text-center">
        <div className="max-w-3xl mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <span className="inline-block bg-[#F4F0FF] text-[#5B3DF5] text-sm font-medium px-4 py-1.5 rounded-full mb-6 border border-[#7C5CFF]/20">
              {t('Narxlar')}
            </span>
            <h1 className="text-5xl font-bold text-[#0B0B12] mb-6 leading-tight">
              {t("O'zingizga mos tarifni tanlang")}
            </h1>
            <p className="text-keleshek-muted text-lg">
              {t("Hozircha ishlayotgan barcha imkoniyatlar Asosiy tarifda bepul. Premium tarif to'lov tizimi ulanmaguncha sotib olinmaydi.")}
            </p>
          </motion.div>
        </div>
      </section>

      {/* Plans */}
      <section className="py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          {!isPaymentProviderConfigured && (
            <div
              role="status"
              className="mb-10 flex items-start gap-3 rounded-2xl border border-[#ECECF1] bg-[#F4F0FF] p-5"
            >
              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#5B3DF5]">
                <Lock size={16} />
              </span>
              <div className="text-left">
                <p className="font-semibold text-[#0B0B12]">{t('Premium hozircha sotilmaydi')}</p>
                <p className="mt-1 text-[13.5px] leading-relaxed text-keleshek-muted">
                  {t(
                    "To'lov provayderi (Payme / Click / Uzum) ulanmagan. Kartangizdan pul yechilmaydi va obuna yoqilmaydi. Harakatdagi tugmalar — kasb testi, tahlil, yo'l xaritasi va bepul kurslar — Asosiy tarifda.",
                  )}
                </p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {plans.map((plan, i) => (
              <motion.div
                key={plan.name}
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.15 }}
                className={`relative rounded-3xl p-8 flex flex-col ${
                  plan.highlight
                    ? 'bg-gradient-to-br from-keleshek-purple-dark to-keleshek-purple-deep text-white [border-image:linear-gradient(135deg,#7C5CFF,#5B3DF5)_1] border-4'
                    : 'bg-[#FAFAFC] border-2 border-[#ECECF1]'
                }`}
              >
                {plan.highlight && (
                  <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-white text-[#5B3DF5] text-xs font-bold px-4 py-1.5 rounded-full shadow-lg flex items-center gap-1.5">
                    <Sparkles size={12} />
                    {t('Rejadagi tarif')}
                  </div>
                )}

                <h3 className={`text-2xl font-bold mb-2 ${plan.highlight ? 'text-white' : 'text-[#0B0B12]'}`}>
                  {t(plan.name)}
                </h3>
                <p className={`text-sm mb-6 ${plan.highlight ? 'text-white/90' : 'text-keleshek-muted'}`}>
                  {t(plan.description)}
                </p>

                <div className="mb-8">
                  <div className="mb-2">
                    {plan.priceUnknown ? (
                      <div className={`text-4xl font-bold ${plan.highlight ? 'text-white' : 'text-[#0B0B12]'}`}>
                        —
                      </div>
                    ) : plan.amount === 0 ? (
                      <div className={`text-4xl font-bold ${plan.highlight ? 'text-white' : 'text-[#0B0B12]'}`}>
                        {t('Bepul')}
                      </div>
                    ) : (
                      <div className="flex items-baseline gap-1.5">
                        <span className={`text-4xl font-bold ${plan.highlight ? 'text-white' : 'text-[#0B0B12]'}`}>
                          {formatNumber(plan.amount)}
                        </span>
                        <span className={`text-sm ${plan.highlight ? 'text-white/90' : 'text-keleshek-muted'}`}>
                          {t("so'm / oy")}
                        </span>
                      </div>
                    )}
                  </div>
                  {plan.priceUnknown && (
                    <p className={`text-[12.5px] ${plan.highlight ? 'text-white/85' : 'text-keleshek-muted'}`}>
                      {t('Narx bazadan oʻqilmadi — quyidagi tugma toʻlov boshlamaydi.')}
                    </p>
                  )}
                  {plan.highlight && !plan.priceUnknown && !isPaymentProviderConfigured && (
                    <p className="text-[12.5px] text-white/85">
                      {t("Hozircha yoqib bo'lmaydi — to'lov tizimi ulanmagan.")}
                    </p>
                  )}
                </div>

                <ul className="space-y-4 mb-10 flex-1">
                  {plan.features.map((feature) => (
                    <li key={feature.label} className="flex items-start gap-3">
                      {feature.state === 'live' ? (
                        <CheckCircle2
                          size={18}
                          className={`flex-shrink-0 mt-0.5 ${plan.highlight ? 'text-white' : 'text-emerald-500'}`}
                        />
                      ) : (
                        <Clock
                          size={18}
                          className={`flex-shrink-0 mt-0.5 ${plan.highlight ? 'text-white/85' : 'text-keleshek-purple'}`}
                        />
                      )}
                      <span className={`text-sm ${plan.highlight ? 'text-white' : 'text-[#0B0B12]'}`}>
                        {t(feature.label)}
                        {feature.state === 'planned' && (
                          <span
                            className={`ml-2 rounded-full px-2 py-0.5 text-[12.5px] font-semibold ${
                              plan.highlight ? 'bg-white/[0.14] text-white' : 'bg-[#F1EEFB] text-[#6B5BB8]'
                            }`}
                          >
                            {t('hozircha mavjud emas')}
                          </span>
                        )}
                      </span>
                    </li>
                  ))}
                </ul>

                <button
                  type="button"
                  disabled={running !== null}
                  onClick={() => {
                    void run(plan);
                  }}
                  className={`w-full py-3.5 rounded-xl text-sm font-semibold transition-all duration-200 disabled:opacity-70 ${
                    plan.highlight
                      ? 'bg-white text-[#5B3DF5] hover:bg-[#F4F0FF] shadow-lg'
                      : 'bg-[#5B3DF5] text-white hover:bg-[#4B2FD6]'
                  }`}
                >
                  {running === plan.id ? t('Tekshirilmoqda…') : t(plan.buttonText)}
                </button>
              </motion.div>
            ))}
          </div>

          <p className="mt-6 text-[12.5px] text-keleshek-muted">
            {t(
              "Ba'zi bo'limlar (AI mentor, yo'l xaritasi va test natijalarini serverda saqlash, kursga yozilish) ishlashi uchun tizimga kirish kerak. Backend sozlanmagan bo'lsa ma'lumotlar faqat shu brauzerda saqlanadi va sahifa buni ochiq yozadi.",
            )}
          </p>

          {pricing?.source === 'seed' && pricing.notice && (
            <p className="mt-4 flex items-start gap-2 text-[12.5px] leading-relaxed text-keleshek-muted">
              <ShieldAlert size={14} className="mt-0.5 shrink-0" />
              <span>{t(pricing.notice)}</span>
            </p>
          )}

          {blocked && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              role="status"
              className="mt-8 flex items-start gap-3 rounded-2xl border border-[#ECECF1] bg-[#FAFAFC] p-6"
            >
              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F4F0FF] text-[#5B3DF5]">
                <Lock size={16} />
              </span>
              <p className="text-[13.5px] leading-relaxed text-keleshek-muted">{blocked}</p>
            </motion.div>
          )}

          {outcome && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              role="status"
              className="mt-8 flex items-start gap-3 rounded-2xl border border-[#ECECF1] bg-[#FAFAFC] p-6"
            >
              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F4F0FF] text-[#5B3DF5]">
                <Plug size={16} />
              </span>
              <Notice plan={outcome.plan} data={outcome.data} />
            </motion.div>
          )}
        </div>
      </section>

      {/* FAQ */}
      <section className="py-20 bg-[#FAFAFC]">
        <div className="max-w-2xl mx-auto px-4 sm:px-6">
          <h2 className="text-3xl font-bold text-[#0B0B12] mb-10 text-center">
            {t("Ko'p so'raladigan savollar")}
          </h2>
          <div className="space-y-4">
            {faqs.map((faq, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className="bg-white rounded-2xl border border-[#ECECF1] p-6"
              >
                <h3 className="font-semibold text-[#0B0B12] mb-2">{t(faq.question)}</h3>
                <p className="text-sm text-keleshek-muted leading-relaxed">{t(faq.answer)}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20">
        <div className="max-w-2xl mx-auto px-4 text-center">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-gradient-to-br from-keleshek-purple-dark to-keleshek-purple-deep rounded-3xl p-12"
          >
            <h2 className="text-4xl font-bold text-white mb-4">{t('Bugun bepul boshlang')}</h2>
            <p className="text-white/90 mb-8">
              {t("Karta talab qilinmaydi — hozircha umuman to'lov olinmaydi. Kasb testi, AI tahlili va yo'l xaritasi bepul.")}
            </p>
            <Link
              to={ROUTES.test}
              className="inline-flex items-center gap-2 bg-white text-[#5B3DF5] px-8 py-4 rounded-xl font-bold text-base hover:bg-[#F4F0FF] transition-colors shadow-lg"
            >
              {t('Kasb testini boshlash')}
              <ArrowRight size={17} />
            </Link>
          </motion.div>
        </div>
      </section>
    </div>
  );
}
