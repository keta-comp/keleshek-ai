/**
 * Ustoz uchun kurs yaratish yo'riqnomasi — ustoz panelining `?tab=yoriqnoma`
 * bo'limi. hech narsani bloklamaydi: ro'yxatdan o'tgan ustoz o'zi kirib
 * oladigi ma'lumot shu yerda.
 */
import { useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ExternalLink,
  HelpCircle,
  ListChecks,
  Mic,
  Monitor,
  PenLine,
  Smartphone,
} from 'lucide-react';
import { useT } from '../../i18n/hooks';
import { cn } from '../../lib/utils';
import { devices, faqs, recordingRules, steps, valuePoints } from '../../data/teacherGuide';
import type { GuideDevice } from '../../data/teacherGuide';

const DEVICE_ICON: Record<GuideDevice['key'], typeof Monitor> = {
  computer: Monitor,
  phone: Smartphone,
};

export default function TeacherGuidePanel({ onCreateCourse }: { onCreateCourse: () => void }) {
  const t = useT();
  const [device, setDevice] = useState<GuideDevice['key']>('computer');
  const active = devices.find(d => d.key === device) ?? devices[0];

  return (
    <div className="space-y-6">
      <section className="clay clay-flat rounded-4xl bg-white p-5 sm:p-7">
        <div className="k-eyebrow flex items-center gap-2">
          <BookOpen size={14} />
          {t('Ustoz yo‘riqnomasi')}
        </div>
        <h2 className="mt-2 font-display text-xl font-bold tracking-tight text-keleshek-ink sm:text-2xl">
          {t('Kursni qanday yozish va qanday joylash kerak')}
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-keleshek-muted">
          {t('Bu yerda uchta narsa bor: qaysi dasturlar kerakligi (kompyuter yoki telefon), yozish qoidalari va paneldagi bosqichlar tartibi.')}
        </p>
      </section>

      <section>
        <h3 className="text-[13px] font-bold uppercase tracking-[0.08em] text-keleshek-muted">
          {t('Platforma sizga nima beradi')}
        </h3>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {valuePoints.map(point => (
            <article key={point.title} className="clay clay-flat rounded-4xl bg-white p-5">
              <h4 className="flex items-start gap-2 font-display text-[15px] font-bold text-keleshek-ink">
                <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-emerald-600" />
                {t(point.title)}
              </h4>
              <p className="mt-2 text-sm leading-relaxed text-keleshek-muted">{t(point.body)}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="clay clay-flat rounded-4xl bg-white p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-display text-base font-bold tracking-tight text-keleshek-ink">
            {t('Qaysi qurilmadan yozasiz?')}
          </h3>
          <div className="flex gap-1 rounded-full border border-keleshek-border bg-keleshek-surface p-1" role="tablist">
            {devices.map(item => {
              const Icon = DEVICE_ICON[item.key];
              const on = device === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  onClick={() => setDevice(item.key)}
                  className={cn(
                    'inline-flex items-center gap-2 rounded-full px-4 py-2 text-[13px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-keleshek-purple',
                    on ? 'bg-keleshek-purple-dark text-white' : 'text-keleshek-muted hover:text-keleshek-ink'
                  )}
                >
                  <Icon size={14} />
                  {t(item.title)}
                </button>
              );
            })}
          </div>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-keleshek-muted">{t(active.lead)}</p>

        <ul className="mt-4 grid gap-3 lg:grid-cols-2">
          {active.tools.map(tool => (
            <li key={`${active.key}-${tool.name}`} className="rounded-3xl border border-keleshek-border bg-keleshek-surface p-4">
              <p className="text-[12px] font-bold uppercase tracking-[0.08em] text-keleshek-purple-dark">
                {t(tool.purpose)}
              </p>
              <p className="mt-1.5 font-display text-[15px] font-bold text-keleshek-ink">{tool.name}</p>
              <p className="mt-1 text-xs font-semibold text-keleshek-muted">
                {t(tool.price)} · {tool.platforms}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-keleshek-ink/80">{t(tool.note)}</p>
              {tool.url && (
                <a
                  href={tool.url}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="mt-3 inline-flex items-center gap-1.5 text-[13px] font-bold text-keleshek-purple-dark underline-offset-4 hover:underline"
                >
                  <ExternalLink size={13} />
                  {t('Rasmiy saytdan yuklab olish')}
                </a>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section className="clay clay-flat rounded-4xl bg-white p-5 sm:p-7">
        <h3 className="flex items-center gap-2 font-display text-base font-bold tracking-tight text-keleshek-ink">
          <Mic size={16} className="text-keleshek-purple-dark" />
          {t('Yozish qoidalari')}
        </h3>
        <ol className="mt-4 space-y-3">
          {recordingRules.map((rule, i) => (
            <li key={rule} className="flex gap-3 text-sm leading-relaxed text-keleshek-ink">
              <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-keleshek-purple/12 text-[12px] font-bold text-keleshek-purple-dark">
                {i + 1}
              </span>
              <span className="flex-1">{t(rule)}</span>
            </li>
          ))}
        </ol>
      </section>

      <section className="clay clay-flat rounded-4xl bg-white p-5 sm:p-7">
        <h3 className="flex items-center gap-2 font-display text-base font-bold tracking-tight text-keleshek-ink">
          <ListChecks size={16} className="text-keleshek-purple-dark" />
          {t('Paneldagi bosqichlar')}
        </h3>
        <ol className="mt-4 space-y-4">
          {steps.map((step, i) => (
            <li key={step.title} className="flex gap-3">
              <span className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-keleshek-purple-dark text-[12.5px] font-bold text-white">
                {i + 1}
              </span>
              <div className="flex-1">
                <p className="font-display text-[15px] font-bold text-keleshek-ink">{t(step.title)}</p>
                <p className="mt-1 text-sm leading-relaxed text-keleshek-muted">{t(step.body)}</p>
              </div>
            </li>
          ))}
        </ol>
        <button
          type="button"
          onClick={onCreateCourse}
          className="btn-k btn-primary mt-5 inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm font-bold"
        >
          <PenLine size={15} />
          {t('Birinchi kursni ochish')}
        </button>
      </section>

      <section className="clay clay-flat rounded-4xl bg-white p-5 sm:p-7">
        <h3 className="flex items-center gap-2 font-display text-base font-bold tracking-tight text-keleshek-ink">
          <HelpCircle size={16} className="text-keleshek-purple-dark" />
          {t('Tez-tez savollar')}
        </h3>
        <div className="mt-4 space-y-2.5">
          {faqs.map(item => (
            <details
              key={item.q}
              className="group rounded-3xl border border-keleshek-border bg-keleshek-surface px-4 py-3 open:bg-white"
            >
              <summary className="cursor-pointer list-none text-sm font-bold text-keleshek-ink marker:hidden">
                {t(item.q)}
              </summary>
              <p className="mt-2 text-sm leading-relaxed text-keleshek-muted">{t(item.a)}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
