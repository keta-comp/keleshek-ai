import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, CheckCircle2, Clock, Lock, Plug, Sparkles } from 'lucide-react';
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
 * bir xil) ishlatiladi.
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
      "Yo'q — to'lov vaqtincha mavjud emas, kartangizdan pul yechilmaydi. Tarif ro'yxatidagi «hozircha mavjud emas» belgili bandlar ham shu sababli ishlamaydi. Hozir platformaning barcha ishlayotgan imkoniyatlari Asosiy tarifda bepul.",
  },
  {
    question: "Obunani qanday bekor qilaman?",
    answer:
      "Hozircha obuna sotilmaydi, shuning uchun bekor qilinadigan obuna ham yo'q. To'lov ishga tushgach, bekor qilish shu sahifa va sozlamalar orqali ko'rsatiladi.",
  },
  {
    question: 'Maktablar uchun korporativ tarif bormi?',
    answer:
      "Hozircha korporativ tarif yo'q — bu sahifada faqat Asosiy va Premium ko'rsatilgan, Premium ham sotilmaydi. Maktab va o'quv markazlari uchun narx tarif ishga tushgandan keyin e'lon qilinadi.",
  },
  {
    question: "To'lov qanday amalga oshiriladi?",
    answer:
      "Hozircha hech qanday to'lov olinmaydi. To'lov ishga tushganda ham holat faqat provayder tasdig'idan so'ng o'zgaradi.",
  },
  {
    question: 'Premium funksiyalar qachon ishlaydi?',
    answer:
      "«hozircha mavjud emas» deb belgilangan har bir band ishga tushgach bu sahifada yangilanadi — avval funksiya, keyin tarif.",
  },
];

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
        <p className="font-semibold text-keleshek-ink">{t("To'lov navbatga qo'yildi — tasdiqlanmagan")}</p>
        <p className="mt-1 text-[13.5px] leading-relaxed text-keleshek-muted">
          {t('«{plan}» — {amount}.', { plan: t(plan), amount: formatMoney(data.amount) })}{' '}
          {t("Pul hali yechilmagan va obuna hali yoqilmagan — holat to'lov tasdiqlangach yangilanadi.")}
        </p>
      </div>
    );
  }

  if (!data.ok && data.kind === 'auth_required') {
    return (
      <div>
        <p className="font-semibold text-keleshek-ink">{t('Avval tizimga kiring')}</p>
        <p className="mt-1 text-[13.5px] leading-relaxed text-keleshek-muted">
          {t("Davom etish uchun tizimga kiring. Pul yechilmadi.")}
        </p>
        <Link
          to={`${ROUTES.auth}?redirect=${ROUTES.pricing}`}
          className="mt-3 inline-flex items-center gap-1.5 text-[13px] font-semibold text-keleshek-purple-dark hover:underline"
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
        <p className="font-semibold text-keleshek-ink">{t('Ma\'lumotni saqlab bo\'lmadi')}</p>
        <p className="mt-1 text-[13.5px] leading-relaxed text-keleshek-muted">
          {t('Pul yechilmadi — qayta urinib ko\'ring.')}
        </p>
      </div>
    );
  }

  return (
    <div>
      <p className="font-semibold text-keleshek-ink">{t("To'lov vaqtincha mavjud emas")}</p>
      <p className="mt-1 text-[13.5px] leading-relaxed text-keleshek-muted">
        {t("«{plan}» hozir yoqilmaydi. Pul yechilmadi va obuna yaratilmadi.", { plan: t(plan) })}
      </p>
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
      setBlocked(t('To\'lov vaqtincha mavjud emas — pul yechilmadi va obuna yoqilmadi.'));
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
      <section className="border-b border-keleshek-border bg-keleshek-surface py-20 text-center">
        <div className="max-w-3xl mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <p className="mb-5 text-xs font-semibold uppercase tracking-wider text-keleshek-purple-dark">
              {t('Narxlar')}
            </p>
            <h1 className="text-5xl font-bold text-keleshek-ink mb-6 leading-tight">
              {t("O'zingizga mos tarifni tanlang")}
            </h1>
            <p className="text-keleshek-muted text-lg">
              {t("Hozir ishlayotgan barcha imkoniyatlar Asosiy tarifda bepul. Premium — tez orada.")}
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
              className="mb-10 flex items-start gap-3 rounded-2xl border border-keleshek-border bg-white p-5"
            >
              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-keleshek-purple-glow text-keleshek-purple-dark">
                <Lock size={16} />
              </span>
              <div className="text-left">
                <p className="font-semibold text-keleshek-ink">{t('Premium hozircha sotilmaydi')}</p>
                <p className="mt-1 text-[13.5px] leading-relaxed text-keleshek-muted">
                  {t(
                    "To'lov vaqtincha mavjud emas. Kartangizdan pul yechilmaydi va obuna yoqilmaydi. Kasb testi, tahlil, yo'l xaritasi va bepul kurslar Asosiy tarifda ishlaydi.",
                  )}
                </p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {plans.map((plan, i) => (
              <motion.div
                key={plan.name}
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.15 }}
                className={`relative flex flex-col rounded-3xl bg-white p-8 ${
                  plan.highlight
                    ? 'border-2 border-keleshek-purple-dark'
                    : 'border border-keleshek-border'
                }`}
              >
                {plan.highlight && (
                  <div className="mb-3">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-keleshek-purple-dark px-3 py-1 text-[12.5px] font-bold text-white">
                      <Sparkles size={12} />
                      {t('Rejadagi tarif')}
                    </span>
                  </div>
                )}

                <h3 className="text-2xl font-bold mb-2 text-keleshek-ink">
                  {t(plan.name)}
                </h3>
                <p className="text-sm mb-6 text-keleshek-muted">
                  {t(plan.description)}
                </p>

                <div className="mb-8 border-t border-keleshek-border pt-6">
                  <div className="mb-2">
                    {plan.priceUnknown ? (
                      <div className="font-display text-4xl font-extrabold tracking-tight text-keleshek-ink">
                        —
                      </div>
                    ) : plan.amount === 0 ? (
                      <div className="font-display text-4xl font-extrabold tracking-tight text-keleshek-ink">
                        {t('Bepul')}
                      </div>
                    ) : (
                      <div className="flex items-baseline gap-1.5">
                        <span className="font-display text-4xl font-extrabold tracking-tight text-keleshek-ink">
                          {formatNumber(plan.amount)}
                        </span>
                        <span className="text-sm text-keleshek-muted">
                          {t("so'm / oy")}
                        </span>
                      </div>
                    )}
                  </div>
                  {plan.priceUnknown && (
                    <p className="text-[12.5px] text-keleshek-muted">
                      {t("Narx hozircha ko'rsatilmagan — to'lov mavjud emas.")}
                    </p>
                  )}
                  {plan.highlight && !plan.priceUnknown && !isPaymentProviderConfigured && (
                    <p className="text-[12.5px] text-keleshek-muted">
                      {t("Hozircha yoqib bo'lmaydi — to'lov vaqtincha mavjud emas.")}
                    </p>
                  )}
                </div>

                <ul className="mb-10 flex-1 divide-y divide-keleshek-border">
                  {plan.features.map((feature) => (
                    <li key={feature.label} className="flex items-start gap-3 py-3">
                      {feature.state === 'live' ? (
                        <CheckCircle2
                          size={18}
                          className="flex-shrink-0 mt-0.5 text-emerald-600"
                        />
                      ) : (
                        <Clock
                          size={18}
                          className="flex-shrink-0 mt-0.5 text-keleshek-purple-dark"
                        />
                      )}
                      <span className="text-sm text-keleshek-ink">
                        {t(feature.label)}
                        {feature.state === 'planned' && (
                          <span className="ml-2 rounded-full bg-keleshek-purple-glow px-2 py-0.5 text-[12.5px] font-semibold text-keleshek-purple-dark">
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
                  className={`w-full rounded-xl py-3.5 text-sm font-semibold transition-colors disabled:opacity-70 ${
                    plan.highlight
                      ? 'bg-keleshek-purple-dark text-white hover:bg-keleshek-purple-deep'
                      : 'border border-keleshek-border bg-white text-keleshek-ink hover:bg-keleshek-purple-glow'
                  }`}
                >
                  {running === plan.id ? t('Tekshirilmoqda…') : t(plan.buttonText)}
                </button>
              </motion.div>
            ))}
          </div>

          {blocked && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              role="status"
              className="mt-8 flex items-start gap-3 rounded-2xl border border-keleshek-border bg-keleshek-surface p-6"
            >
              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-keleshek-purple-dark">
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
              className="mt-8 flex items-start gap-3 rounded-2xl border border-keleshek-border bg-keleshek-surface p-6"
            >
              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-keleshek-purple-dark">
                <Plug size={16} />
              </span>
              <Notice plan={outcome.plan} data={outcome.data} />
            </motion.div>
          )}
        </div>
      </section>

      {/* FAQ */}
      <section className="py-20 bg-keleshek-surface">
        <div className="max-w-2xl mx-auto px-4 sm:px-6">
          <h2 className="text-3xl font-bold text-keleshek-ink mb-10 text-center">
            {t("Ko'p so'raladigan savollar")}
          </h2>
          <div className="divide-y divide-keleshek-border rounded-3xl border border-keleshek-border bg-white px-6">
            {faqs.map((faq, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className="py-6"
              >
                <h3 className="font-semibold text-keleshek-ink mb-2">{t(faq.question)}</h3>
                <p className="text-sm text-keleshek-muted leading-relaxed">{t(faq.answer)}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA — sahifadagi yagona chuqur violet blok (tekis rang) */}
      <section className="py-20">
        <div className="max-w-2xl mx-auto px-4 text-center">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-keleshek-purple-dark rounded-3xl p-12"
          >
            <h2 className="text-4xl font-bold text-white mb-4">{t('Bugun bepul boshlang')}</h2>
            <p className="text-keleshek-purple-mist mb-8">
              {t("Karta talab qilinmaydi. Kasb testi, AI tahlili va yo'l xaritasi bepul.")}
            </p>
            <Link
              to={ROUTES.test}
              className="inline-flex items-center gap-2 bg-white text-keleshek-purple-dark px-8 py-4 rounded-xl font-bold text-base hover:bg-keleshek-purple-glow transition-colors"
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
