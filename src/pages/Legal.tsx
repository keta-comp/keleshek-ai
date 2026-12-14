import { Link } from 'react-router-dom';
import { ArrowRight, FileText, MessagesSquare, Scale, ShieldCheck } from 'lucide-react';
import Reveal from '../components/shared/Reveal';
import { ROUTES } from '../config/routes';
import { privacySections, termsSections, type LegalSection } from '../data/legal';
import { useT } from '../i18n/hooks';

export type LegalKind = 'terms' | 'privacy';

interface Doc {
  path: string;
  icon: typeof Scale;
  badge: string;
  title: string;
  intro: string;
  sections: LegalSection[];
  otherLabel: string;
  otherPath: string;
}

const docs: Record<LegalKind, Doc> = {
  terms: {
    path: ROUTES.terms,
    icon: Scale,
    badge: 'Huquqiy hujjat',
    title: 'Foydalanish shartlari',
    intro:
      "Ushbu sahifa Keleshek AI'dan foydalanish qoidalarini oddiy tilda tushuntiradi: nima ruxsat etilgan, nima kafolatlanmagan va qayerda ma'lumot yetishmaydi.",
    sections: termsSections,
    otherLabel: 'Maxfiylik siyosatini o‘qish',
    otherPath: ROUTES.privacy,
  },
  privacy: {
    path: ROUTES.privacy,
    icon: ShieldCheck,
    badge: 'Huquqiy hujjat',
    title: 'Maxfiylik siyosati',
    intro:
      "Qaysi ma'lumot yig'iladi, qayerda saqlanadi, kimga ko'rinadi va uni qanday o'chirtirish mumkin — bularning hammasi sayt haqiqatan qanday ishlashiga mos yozilgan.",
    sections: privacySections,
    otherLabel: 'Foydalanish shartlarini o‘qish',
    otherPath: ROUTES.terms,
  },
};

export default function Legal({ kind }: { kind: LegalKind }) {
  const t = useT();
  const doc = docs[kind];
  const Icon = doc.icon;

  return (
    <div className="overflow-hidden">
      <section className="grain relative pt-28 pb-12 sm:pt-32">
        <div className="relative mx-auto max-w-3xl px-4 sm:px-6">
          <Reveal>
            <span className="inline-flex items-center gap-2 rounded-full border border-keleshek-border bg-white px-3.5 py-1.5 text-[12.5px] font-semibold text-keleshek-purple-deep">
              <Icon size={14} className="text-keleshek-purple-dark" />
              {t(doc.badge)}
            </span>
          </Reveal>
          <Reveal delay={0.06}>
            <h1 className="mt-5 text-[2.1rem] leading-[1.08] sm:text-[2.7rem]">{t(doc.title)}</h1>
          </Reveal>
          <Reveal delay={0.12}>
            <p className="mt-5 text-[15px] leading-relaxed text-keleshek-muted sm:text-base">{t(doc.intro)}</p>
          </Reveal>
          <Reveal delay={0.18}>
            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-2 rounded-full bg-[#F4F0FF] px-3.5 py-1.5 text-[12.5px] font-semibold text-keleshek-purple-deep">
                <FileText size={13} />
                {t('Amaliy sanasi: 15-dekabr, 2026')}
              </span>
              <span className="text-[13px] text-keleshek-muted">
                {t('{n} bo‘lim', { n: doc.sections.length })}
              </span>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="pb-20">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 sm:px-6 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-12">
          <aside className="lg:sticky lg:top-24 lg:self-start">
            <p className="text-[12px] font-bold uppercase tracking-wide text-keleshek-muted">{t('Mazmun')}</p>
            <nav aria-label={t('Bo‘limlar')} className="mt-3 flex flex-col gap-1">
              {doc.sections.map((section, i) => (
                <a
                  key={section.id}
                  href={`#${section.id}`}
                  className="rounded-lg px-2.5 py-1.5 text-[13px] leading-snug text-keleshek-ink-soft transition-colors hover:bg-[#F4F0FF] hover:text-keleshek-purple-deep"
                >
                  <span className="mr-1.5 tabular-nums text-keleshek-muted">{i + 1}.</span>
                  {t(section.title)}
                </a>
              ))}
            </nav>
            <Link
              to={doc.otherPath}
              className="mt-5 inline-flex items-center gap-1.5 text-[13px] font-semibold text-keleshek-purple-dark transition-opacity hover:opacity-80"
            >
              {t(doc.otherLabel)}
              <ArrowRight size={14} />
            </Link>
          </aside>

          <div className="flex flex-col gap-4">
            {doc.sections.map((section, i) => (
              <Reveal key={section.id}>
                <article
                  id={section.id}
                  className="clay clay-flat scroll-mt-28 rounded-4xl border border-keleshek-border bg-white px-5 py-6 sm:px-7"
                >
                  <h2 className="flex items-start gap-3 text-[19px] leading-snug sm:text-[21px]">
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[#F4F0FF] text-[13px] font-extrabold text-keleshek-purple-deep tabular-nums">
                      {i + 1}
                    </span>
                    {t(section.title)}
                  </h2>
                  {section.lead && (
                    <p className="mt-3.5 text-[14.5px] leading-relaxed text-keleshek-ink-soft">{t(section.lead)}</p>
                  )}
                  {section.items?.length ? (
                    <ul className="mt-3.5 flex flex-col gap-2.5">
                      {section.items.map(item => (
                        <li key={item} className="flex items-start gap-2.5 text-[14.5px] leading-relaxed text-keleshek-ink-soft">
                          <span className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-keleshek-purple" />
                          {t(item)}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </article>
              </Reveal>
            ))}

            <Reveal>
              <div className="rounded-4xl border border-keleshek-border bg-[#F7F5FF] px-5 py-6 sm:px-7">
                <h2 className="flex items-center gap-2 text-[18px]">
                  <MessagesSquare size={18} className="text-keleshek-purple-dark" />
                  {t('Savol bormi?')}
                </h2>
                <p className="mt-2.5 text-[14.5px] leading-relaxed text-keleshek-ink-soft">
                  {t("Fikringizni yoki so'rovingizni «Fikr va tavsiyalar» sahifasi orqali yuboring — akkaunt talab qilinmaydi.")}
                </p>
                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <Link to={ROUTES.feedback} className="btn-k btn-primary px-5 py-2.5 text-sm">
                    {t('Fikr va tavsiyalar')}
                    <ArrowRight size={15} />
                  </Link>
                  <Link to={ROUTES.home} className="btn-k btn-ghost px-5 py-2.5 text-sm">
                    {t('Bosh sahifa')}
                  </Link>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>
    </div>
  );
}
