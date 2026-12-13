import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Lock, Plug } from 'lucide-react';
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

interface PlanCard extends CheckoutPlan {
  features: string[];
  buttonText: string;
  highlight: boolean;
  /** `true` — tarifda narx yo'q (`amount_uzs` null): «—» ko'rsatiladi, to'lov boshlanmaydi. */
  priceUnknown: boolean;
}

/**
 * Tarif ro'yxati — platforma haqiqatida ishlaydigan imkoniyatlar. Narx
 * frontend'da yozilmaydi: `subscription_plans` tarifi (`usePricing`) yagona
 * manba, baza o'qilmaganda migratsiyadagi seed qiymati ishlatiladi.
 */
function buildPlans(premiumAmount: number | null): PlanCard[] {
  return [
    {
      id: 'free',
      name: 'Bepul',
      amount: 0,
      features: [
        'Profil yaratish',
        "Kasblar katalogi",
        'Universitetlar katalogi',
        'Asosiy kasb testi',
        'Bepul kurslar',
        "Cheklangan AI so'rovlari",
      ],
      buttonText: 'Bepul boshlash',
      highlight: false,
      priceUnknown: false,
    },
    {
      id: 'premium',
      name: 'Premium',
      amount: premiumAmount ?? 0,
      features: [
        'Bepul tarifdagi barcha imkoniyatlar',
        'Kengaytirilgan kasb testi',
        "Ko'proq AI so'rovlari",
        "Shaxsiy o'quv yo'l xaritasi",
        'Kengaytirilgan universitet tavsiyalari',
      ],
      buttonText: "Premiumga o'tish",
      highlight: true,
      priceUnknown: premiumAmount === null,
    },
  ];
}


const faqs = [
  {
    question: 'Bepul tarifda nima bor?',
    answer:
      "Profil, kasblar va universitetlar kataloglari, asosiy kasb testi, bepul kurslarga yozilish va kunlik cheklangan AI so'rovlari. Ro'yxatdan o'tishdan keyin shu darhol ishlaydi.",
  },
  {
    question: 'Premiumda nima qo\'shiladi?',
    answer:
      "Asosiy testning kengaytirilgan bo'limlari, bir necha barobar ko'p AI so'rovi, shaxsiy o'quv yo'l xaritasi va universitet tavsiyalarining to'liq ro'yxati. Bepul tarifdagi imkoniyatlar Premiumda ham saqlanadi.",
  },
  {
    question: "Premium hozir sotib olinadimi?",
    answer:
      "To'lov vaqtincha mavjud emas — kartangizdan pul yechilmaydi. Shu sabab Premium imkoniyatlari hozircha faqat platforma administratori yoqqan hisoblarda ishlaydi.",
  },
  {
    question: 'AI so‘rovi limiti qanday hisoblanadi?',
    answer:
      "Limit kunlik va server tomonida tekshiriladi: Bepul tarifda son kamroq, Premiumda bir necha barobar ko'p. Limit tugaganda AI sahifasi buni ochiq aytadi — javob taqlid qilinmaydi.",
  },
  {
    question: "Obunani qanday bekor qilaman?",
    answer:
      "Obuna yoqilganda bekor qilish shu sahifa va sozlamalar orqali ko'rsatiladi; davr oxirigacha imkoniyatlar saqlanadi.",
  },
  {
    question: 'Maktablar uchun tarif bormi?',
    answer:
      "Maktab va o'quv markazlari uchun sinf obunasi alohida — uchta maktab tarifining narxi «Narxlar» bo'limidagi maktab bloki va administrator hisob-qaydidan ko'rinadi.",
  },
];

function Notice({ plan, data }: { plan: string; data: CheckoutResult }) {
  const t = useT();

  if (data.ok && data.kind === 'free') {
    return (
      <p className="text-[13.5px] text-keleshek-muted">
        {t("Bepul tarifga o'tdingiz — panelingizga yo'naltirildi. Kerak bo'lsa kasb testini shu yerdan davom ettiring.")}
      </p>
    );
  }

  if (data.ok && data.kind === 'pending') {
    return (
      <div>
        <p className="font-semibold text-keleshek-ink">{t("To'lov navbatga qo'yildi — tasdiqlanmagan")}</p>
        <p className="mt-1 text-[13.5px] leading-relaxed text-keleshek-muted">
          {t('«{plan}» — {amount}.', { plan: t(plan), amount: formatMoney(data.amount) })}{' '}
          {data.reused
            ? t('Avval ochilgan tasdiqlanmagan to‘lov davom ettirildi — ikkinchi marta yozuv yaratilmadi.')
            : null}{' '}
          {t("Pul hali yechilmagan va obuna hali yoqilmagan — holat to'lov tasdiqlangach yangilanadi.")}
        </p>
      </div>
    );
  }

  if (!data.ok && data.kind === 'covered_by_school') {
    return (
      <div>
        <p className="font-semibold text-keleshek-ink">{t('Maktabingiz obunasi Premiumni qamraydi')}</p>
        <p className="mt-1 text-[13.5px] leading-relaxed text-keleshek-muted">
          {data.schoolName
            ? t('«{school}» litsenziyasi imkoniyatlarni allaqachon ochgan — qo‘shimcha to‘lov talab qilinmaydi.', {
                school: data.schoolName,
              })
            : t('Faol maktab litsenziyasi Premium imkoniyatlarini qamraydi — qo‘shimcha to‘lov talab qilinmaydi.')}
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
  const plans = buildPlans(pricing.student?.amountUzs ?? null);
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
              {t("Bepul tarifda kataloglar, asosiy kasb testi va cheklangan AI so‘rovlari ishlaydi. Premium — kengaytirilgan test, shaxsiy yo‘l xaritasi va ko‘proq AI so‘rovi.")}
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
                    "To'lov vaqtincha mavjud emas. Kartangizdan pul yechilmaydi va obuna yoqilmaydi. Bepul tarifdagi imkoniyatlar — kataloglar, asosiy kasb testi, bepul kurslar va kunlik AI so‘rovlari — ishlab turadi.",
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
                className={`relative flex flex-col rounded-3xl bg-white p-6 sm:p-8 ${
                  plan.highlight
                    ? 'border border-keleshek-purple'
                    : 'border border-keleshek-border'
                }`}
              >
                {plan.highlight && !isPaymentProviderConfigured && (
                  <div className="mb-3">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-keleshek-purple-glow px-3 py-1 text-[13px] font-semibold text-keleshek-purple-dark">
                      <Lock size={12} />
                      {t("Hozircha sotilmaydi")}
                    </span>
                  </div>
                )}

                <h3 className="mb-4 text-[17px] font-bold text-keleshek-ink">
                  {t(plan.name)}
                </h3>

                <div className="mb-7">
                  {plan.priceUnknown ? (
                    <div className="font-display text-[30px] font-extrabold leading-none tracking-tight text-keleshek-ink">
                      —
                    </div>
                  ) : plan.amount === 0 ? (
                    <div className="font-display text-[30px] font-extrabold leading-none tracking-tight text-keleshek-ink">
                      {formatNumber(0)} {t("so'm")}
                    </div>
                  ) : (
                    <>
                      <div className="font-display text-[30px] font-extrabold leading-none tracking-tight text-keleshek-purple-dark">
                        {formatNumber(plan.amount)}
                      </div>
                      <p className="mt-2 text-[13px] text-keleshek-muted">{t("so'm / oy")}</p>
                    </>
                  )}
                  {plan.priceUnknown && (
                    <p className="mt-2 text-[13px] leading-relaxed text-keleshek-muted">
                      {t("Narx hozircha ko'rsatilmagan — to'lov mavjud emas.")}
                    </p>
                  )}
                  {plan.highlight && !plan.priceUnknown && !isPaymentProviderConfigured && (
                    <p className="mt-2 text-[13px] leading-relaxed text-keleshek-muted">
                      {t("Hozircha yoqib bo'lmaydi — to'lov vaqtincha mavjud emas.")}
                    </p>
                  )}
                </div>

                <ul className="mb-9 flex-1 space-y-2.5">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2.5 text-[14.5px] leading-snug text-keleshek-ink">
                      <span aria-hidden="true" className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-keleshek-ink" />
                      <span>{t(feature)}</span>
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
              {t("Karta talab qilinmaydi. Kasb testi, kataloglar va bepul kurslar Bepul tarifda ishlaydi.")}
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
