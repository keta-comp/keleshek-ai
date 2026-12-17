/**
 * Faollashuv funeli — qancha o'quvchi zanjir bo'ylab haqiqatan yuribini ko'rsatadi.
 *
 * Barcha sonlar `activation_funnel()`dan keladi: hech qanday yangi jadval yo'q,
 * son «0» bo'lsa — u haqiqatan 0. Bo'sh holatlar qo'lda to'ldirilmaydi.
 */
import { useMemo } from 'react';
import { Download, RefreshCw } from 'lucide-react';
import { useT } from '../../i18n/hooks';
import {
  downloadCsv,
  fetchActivationFunnel,
  type ActivationFunnel,
  type FunnelStage,
  type AdminAccess,
} from '../../lib/adminApi';
import { AreaSeries, BarSeries } from './charts';
import {
  Button,
  DataTable,
  LoadFailed,
  Note,
  Rows,
  SectionCard,
  Toolbar,
  fmtNum,
  useAdminLoad,
} from './ui';

const dayLabel = (iso: string) => iso.slice(5).replace('-', '.');

/**
 * Bosqich nomlari — `t()` literal chaqiruvlari: shunda i18n auditlari bu
 * yozmalarni manba kalit sifatida ko'radi (o'zgaruvchi orqali yozilsa, qamrov
 * tekshiruvi ularni sezmaydi va 100% deb yashiradi).
 */
const useStageNames = (): Record<string, string> => {
  const t = useT();
  return {
    signups: t('Roʻyxatdan oʻtganlar'),
    test_started: t('Testni boshlaganlar'),
    test_done: t('Testni tugatganlar'),
    roadmap: t('Yoʻl xaritasi tuzganlar'),
    tasks_done: t('Kamida bitta vazifa bajarilgan'),
    telegram: t('Telegram eslatmasini ulaganlar'),
    checkout: t('Toʻlovni boshlaganlar'),
    premium: t('Faol premium obunalar'),
  };
};

const NO_COHORT = '(guruhdan tashqari)';

const percent = (value: number, base: number) => (base > 0 ? Math.round((value / base) * 100) : null);

export function ActivationSection({ access }: { access: AdminAccess }) {
  const t = useT();
  const names = useStageNames();
  const funnel = useAdminLoad<ActivationFunnel>(fetchActivationFunnel, []);
  const data = funnel.data;
  const stages = useMemo(() => data?.stages ?? [], [data]);
  const entry = stages[0]?.count ?? 0;

  const daily = useMemo(() => (data?.daily ?? []).map(d => ({ ...d, label: dayLabel(d.day) })), [data]);

  /** Eng ko'p yo'qotilgan bosqich — oldingi bosqich nol bo'lsa hisoblanmaydi. */
  const worst = useMemo(() => {
    let found: { from: FunnelStage; to: FunnelStage; kept: number } | null = null;
    for (let i = 1; i < stages.length; i += 1) {
      const prev = stages[i - 1];
      const cur = stages[i];
      if (prev.count <= 0) continue;
      const kept = percent(cur.count, prev.count) ?? 0;
      if (!found || kept < found.kept) found = { from: prev, to: cur, kept };
    }
    return found;
  }, [stages]);

  if (funnel.loading && !data) return <Rows count={4} />;
  if (!data) return <LoadFailed what={t('Faollashuv funeli')} />;

  return (
    <div className="space-y-5">
      <Toolbar>
        <Button size="sm" variant="ghost" icon={RefreshCw} onClick={funnel.reload} busy={funnel.loading || funnel.reloading}>
          {t('Yangilash')}
        </Button>
        <Button
          size="sm"
          variant="soft"
          icon={Download}
          disabled={!access.can.export || !stages.length}
          onClick={() =>
            downloadCsv(
              'keleshek-activation-funnel.csv',
              stages.map(s => ({ bosqich: s.label, soni: s.count, kirishdan_foiz: percent(s.count, entry) ?? 0 }))
            )
          }
        >
          {t('Funelni CSV')}
        </Button>
      </Toolbar>

      <SectionCard title={t('Zanjir bosqichlari')} description={t('Nechta oʻquvchi keyingi harakatgacha yetib bordi.')}>
        {entry === 0 ? (
          <p className="rounded-2xl bg-keleshek-surface px-4 py-6 text-center text-sm text-keleshek-muted">
            {t('Hozircha birorta oʻquvchi yoʻq.')}
          </p>
        ) : (
          <ol className="space-y-4">
            {stages.map((s, i) => {
              const ofEntry = percent(s.count, entry);
              const step = i > 0 ? percent(s.count, stages[i - 1].count) : null;
              const width = s.count > 0 ? Math.max((s.count / entry) * 100, 1.5) : 0;
              return (
                <li key={s.key}>
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="font-semibold text-keleshek-ink">{names[s.key] ?? s.label}</span>
                    <span className="shrink-0 tabular-nums">
                      <span className="font-bold text-keleshek-ink">{fmtNum(s.count)}</span>
                      {ofEntry !== null && <span className="ml-1.5 text-xs text-keleshek-muted">{ofEntry}%</span>}
                    </span>
                  </div>
                  <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-keleshek-purple-glow">
                    <div className="h-full rounded-full bg-keleshek-purple" style={{ width: `${width}%` }} />
                  </div>
                  {step !== null && (
                    <p className="mt-1 text-xs text-keleshek-muted">
                      {t('Oldingi bosqichdan: {n}% davom ettirdi.', { n: step })}
                    </p>
                  )}
                </li>
              );
            })}
          </ol>
        )}
        {worst && (
          <Note tone="warn">
            {t('Eng katta yoʻqotish: {from} → {to} bosqichida ({n}% qoldi).', {
              from: names[worst.from.key] ?? worst.from.label,
              to: names[worst.to.key] ?? worst.to.label,
              n: worst.kept,
            })}
          </Note>
        )}
      </SectionCard>

      <div className="grid gap-5 lg:grid-cols-2">
        <SectionCard title={t('Yangi hisoblar')} description={t('Soʻnggi 14 kun, har kuni.')}>
          <AreaSeries data={daily} xKey="label" yKey="signups" label="Yangi hisob" />
        </SectionCard>
        <SectionCard title={t('Qaytish harakati')} description={t('Vazifa bajarish — platformaga qaytish belgisi.')}>
          <BarSeries data={daily} xKey="label" yKey="tasks_done" label="Bajarilgan vazifa" />
        </SectionCard>
      </div>

      <SectionCard title={t('Guruhlar boʻyicha holat')} description={t('Import partiyalari boʻyicha — eng yirik 10 guruh.')}>
        <DataTable
          rows={data.cohorts}
          keyOf={c => c.cohort}
          empty={t('Guruhlar boʻyicha yozuv yoʻq.')}
          columns={[
            {
              key: 'cohort',
              label: t('Guruh'),
              render: c => (
                <span className="font-semibold text-keleshek-ink">
                  {c.cohort === NO_COHORT ? t('Guruhdan tashqari') : c.cohort}
                </span>
              ),
            },
            { key: 'signups', label: t('Hisoblar'), render: c => <span className="tabular-nums">{fmtNum(c.signups)}</span> },
            {
              key: 'tests_done',
              label: t('Testni tugatgan'),
              render: c => (
                <span className="tabular-nums">
                  {fmtNum(c.tests_done)}
                  <span className="ml-1.5 text-xs text-keleshek-muted">{percent(c.tests_done, c.signups) ?? 0}%</span>
                </span>
              ),
            },
            {
              key: 'roadmaps',
              label: t('Reja tuzgan'),
              render: c => (
                <span className="tabular-nums">
                  {fmtNum(c.roadmaps)}
                  <span className="ml-1.5 text-xs text-keleshek-muted">{percent(c.roadmaps, c.signups) ?? 0}%</span>
                </span>
              ),
            },
          ]}
        />
      </SectionCard>
    </div>
  );
}

export default ActivationSection;
