import { useMemo, useState } from 'react';
import { Download, RefreshCw } from 'lucide-react';
import { useT } from '../../i18n/hooks';
import {
  downloadCsv,
  fetchReports,
  listActivity,
  type ActivityRow,
  type AdminAccess,
} from '../../lib/adminApi';
import { AreaSeries, BarSeries, RankBars } from './charts';
import {
  Badge,
  Button,
  DataTable,
  Note,
  Rows,
  SectionCard,
  Select,
  Toolbar,
  fmtDate,
  fmtNum,
  shortId,
  useAdminLoad,
} from './ui';

const dayLabel = (iso: string) => iso.slice(5).replace('-', '.');

const DAY_OPTIONS = [
  { value: '7', label: 'Soʻnggi 7 kun' },
  { value: '14', label: 'Soʻnggi 14 kun' },
  { value: '30', label: 'Soʻnggi 30 kun' },
  { value: '90', label: 'Soʻnggi 90 kun' },
];

export function ReportsSection({ access }: { access: AdminAccess }) {
  const t = useT();
  const [days, setDays] = useState('30');
  const reports = useAdminLoad(() => fetchReports(Number(days)), [days]);
  const r = reports.data;

  const activity = useMemo(
    () => (r?.daily_activity ?? []).map(d => ({ ...d, label: dayLabel(d.day), tests: d.tests_done, started: d.tests_started })),
    [r]
  );
  const signups = useMemo(() => (r?.signups ?? []).map(d => ({ ...d, label: dayLabel(d.day) })), [r]);

  const funnel = r?.test_funnel;
  const funnelRate = funnel?.started ? Math.round((funnel.completed / funnel.started) * 100) : 0;

  return (
    <div className="space-y-5">
      <Toolbar>
        <Select
          className="w-44"
          value={days}
          onChange={setDays}
          options={DAY_OPTIONS.map(o => ({ value: o.value, label: t(o.label) }))}
        />
        <Button size="sm" variant="ghost" icon={RefreshCw} onClick={reports.reload} busy={reports.loading || reports.reloading}>
          {t('Yangilash')}
        </Button>
        <Button
          size="sm"
          variant="soft"
          icon={Download}
          disabled={!access.can.export || !activity.length}
          onClick={() => downloadCsv(`keleshek-daily-${days}d.csv`, activity as Record<string, unknown>[])}
        >
          {t('Kunlik CSV')}
        </Button>
      </Toolbar>

      {reports.loading && !r ? (
        <Rows count={4} />
      ) : reports.error ? (
        <Note tone="error">{t('Hisobotlar yuklanmadi:') + ' ' + reports.error}</Note>
      ) : r ? (
        <>
          <div className="grid gap-5 lg:grid-cols-2">
            <SectionCard title={t('Yangi hisoblar')} description={t('Har kuni roʻyxatdan oʻtganlar ({days} kun).', { days })}>
              <AreaSeries data={signups} xKey="label" yKey="n" label="Yangi hisob" />
            </SectionCard>
            <SectionCard title={t('Kunlik faollik')} description={t('Testni yakunlash — platformadagi asosiy maqsadli harakat.')}>
              <BarSeries data={activity} xKey="label" yKey="tests" label="Yakunlangan test" />
            </SectionCard>
            <SectionCard title={t('Test funeli: boshlangan → yakunlangan')} description={t('Javobsiz boshlangan urinishlar ham sanaladi.')}>
              {funnel ? (
                <div className="space-y-3">
                  {[
                    { label: 'Boshlangan', value: funnel.started },
                    { label: 'Kamida bitta javob berilgan', value: funnel.answered_any },
                    { label: 'Yakunlangan', value: funnel.completed },
                  ].map(step => (
                    <div key={step.label}>
                      <div className="flex items-baseline justify-between text-sm">
                        <span className="font-semibold text-keleshek-ink">{t(step.label)}</span>
                        <span className="tabular-nums text-keleshek-muted">
                          {fmtNum(step.value)} · {funnel.started ? Math.round((step.value / funnel.started) * 100) : 0}%
                        </span>
                      </div>
                      <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-keleshek-purple-glow">
                        <div
                          className="h-full rounded-full bg-keleshek-purple"
                          style={{ width: `${funnel.started ? Math.round((step.value / funnel.started) * 100) : 0}%` }}
                        />
                      </div>
                    </div>
                  ))}
                  <p className="text-xs text-keleshek-muted">{t('Yakunlash darajasi: {pct}%.', { pct: funnelRate })}</p>
                </div>
              ) : (
                <Rows count={3} />
              )}
            </SectionCard>
            <SectionCard title={t('RIASEC profillari')} description={t('Yakunlangan testlar boʻyicha oʻrtacha ballar (0–100 ga normallashtirilgan).')}>
              <RankBars rows={(r.domains ?? []).map(d => ({ label: d.domain, value: Number(d.avg) }))} unit={t('ball')} />
            </SectionCard>
            <SectionCard title={t('Eng koʻp tanlangan kasblar')} description={t('Yakunlangan natijalardagi birinchi 3 ta kasb hisobiga kira oladiganlar.')}>
              <RankBars rows={(r.top_careers ?? []).slice(0, 8).map(c => ({ label: c.career, value: c.n }))} />
            </SectionCard>
            <SectionCard title={t('Hududlar')} description={t('Profillardagi region maydoni boʻyicha (boʻsh qiymat «koʻrsatilmagan» deb guruhlanadi).')}>
              <RankBars rows={(r.regions ?? []).slice(0, 8).map(x => ({ label: x.region, value: x.n }))} />
            </SectionCard>
          </div>

          <SectionCard
            title={t('Kurs samaradorligi')}
            description={t('Eng koʻp qaydnomasi boʻlgan 10 kurs — oʻrtacha progress va yakunlanish soni bilan.')}
            actions={
              <Button
                size="sm"
                variant="soft"
                icon={Download}
                disabled={!access.can.export || !r.course_performance.length}
                onClick={() => downloadCsv('keleshek-course-performance.csv', r.course_performance as unknown as Record<string, unknown>[])}
              >
                CSV
              </Button>
            }
          >
            {r.course_performance.length ? (
              <DataTable
                rows={r.course_performance}
                keyOf={c => c.id}
                columns={[
                  {
                    key: 'title',
                    label: t('Kurs'),
                    render: c => (
                      <div>
                        <p className="font-semibold text-keleshek-ink">{c.title}</p>
                        <p className="text-xs text-keleshek-muted">
                          {c.status} · {c.moderation_status}
                        </p>
                      </div>
                    ),
                  },
                  { key: 'enr', label: t('Qaydnomalar'), render: c => <span className="tabular-nums">{fmtNum(c.enrollments)}</span> },
                  { key: 'prog', label: t("O'rtacha progress"), render: c => <span className="tabular-nums">{c.avg_progress}%</span> },
                  { key: 'fin', label: t('Yakunlangan'), render: c => <span className="tabular-nums">{fmtNum(c.finished)}</span> },
                  { key: 'price', label: t('Narx'), render: c => <span className="tabular-nums text-keleshek-muted">{c.is_free ? t('bepul') : fmtNum(c.price)}</span> },
                ]}
              />
            ) : (
              <p className="text-sm text-keleshek-muted">{t('Kurs yoʻq yoki qaydnama boʻlmagan.')}</p>
            )}
          </SectionCard>

          <SectionCard
            title={t('AI yuklamasi')}
            description={t('Funksiyalar boʻyicha soʻrov va token sarfi (serverda guruhlangan).')}
            actions={
              <Button
                size="sm"
                variant="soft"
                icon={Download}
                disabled={!access.can.export || !r.ai_by_function.length}
                onClick={() => downloadCsv('keleshek-ai-usage.csv', r.ai_by_function as unknown as Record<string, unknown>[])}
              >
                CSV
              </Button>
            }
          >
            {r.ai_by_function.length ? (
              <BarSeries data={r.ai_by_function} xKey="fn" yKey="n" label="Soʻrov" height={190} />
            ) : (
              <p className="text-sm text-keleshek-muted">{t('Bu davrda AI soʻrovi qayd etilmagan.')}</p>
            )}
          </SectionCard>
        </>
      ) : null}
    </div>
  );
}

const ACTION_LABEL: Record<string, string> = {
  announce: 'Platforma eʼloni',
  notify_users: 'Bildirishnoma yuborildi',
  course_approve: 'Kurs tasdiqlandi',
  course_reject: 'Kurs rad etildi',
  course_restore: 'Kurs tiklandi',
  payment_pending: "To'lov: kutilmoqda",
  payment_authorized: "To'lov: avtorizatsiya",
  payment_captured: "To'lov: tushdi",
  payment_failed: "To'lov: xato",
  payment_refunded: "To'lov: qaytarildi",
  payment_cancelled: "To'lov: bekor qilindi",
  review_remove: 'Sharh oʻchirildi',
  setting_write: 'Sozlama oʻzgardi',
  user_activate: 'Hisob yoqildi',
  user_deactivate: 'Hisob bloklandi',
  user_delete: 'Hisob oʻchirildi',
  role_grant: 'Rol berildi',
  role_revoke: 'Rol olindi',
  teacher_verify: 'Oʻqituvchi tasdiqlandi',
  teacher_unverify: 'Oʻqituvchi tasdiqi olindi',
};

export function ActivitySection({ access }: { access: AdminAccess }) {
  const t = useT();
  const [action, setAction] = useState('');
  const list = useAdminLoad(() => listActivity({ limit: 80, action: action || undefined }), [action]);
  const actions = useMemo(() => [...new Set((list.data ?? []).map(a => a.action))].sort(), [list.data]);

  return (
    <div className="space-y-5">
      <SectionCard
        title={t('Platforma jurnali')}
        description={t('activity_logs — admin amallari va muhim tizim voqealari. Kim, nima, qachon.')}
        actions={
          <>
            <Button size="sm" variant="ghost" icon={RefreshCw} onClick={list.reload} busy={list.loading || list.reloading}>
              {t('Yangilash')}
            </Button>
            <Button
              size="sm"
              variant="soft"
              icon={Download}
              disabled={!access.can.export || !list.data?.length}
              onClick={() =>
                downloadCsv(
                  'keleshek-activity.csv',
                  (list.data ?? []).map(a => ({
                    id: a.id,
                    vaqt: a.created_at,
                    amal: a.action,
                    obyekt_turi: a.entity_type ?? '',
                    obyekt_id: a.entity_id ?? '',
                    bajaruvchi: a.actor?.full_name ?? a.actor_id ?? 'tizim',
                    metadata: JSON.stringify(a.metadata ?? {}),
                  }))
                )
              }
            >
              CSV
            </Button>
          </>
        }
      >
        <div className="flex flex-wrap items-center gap-2">
          <Select
            className="w-64"
            value={action}
            onChange={setAction}
            placeholder={t('Barcha amallar')}
            options={actions.map(a => ({ value: a, label: ACTION_LABEL[a] ? `${t(ACTION_LABEL[a])} (${a})` : a }))}
          />
          <Badge tone="neutral">{t('{n} yozuv koʻrsatilgan', { n: fmtNum(list.data?.length ?? 0) })}</Badge>
        </div>

        {list.loading ? (
          <Rows count={6} />
        ) : list.error ? (
          <Note tone="error">{t('Jurnal yuklanmadi:') + ' ' + list.error}</Note>
        ) : (
          <DataTable
            rows={list.data ?? []}
            keyOf={(a: ActivityRow, i) => String(a.id ?? i)}
            empty={t('Jurnal boʻsh.')}
            columns={[
              { key: 'at', label: t('Vaqt'), render: a => <span className="whitespace-nowrap text-xs text-keleshek-muted">{fmtDate(a.created_at)}</span> },
              {
                key: 'action',
                label: t('Amal'),
                render: a => (
                  <div className="min-w-[170px]">
                    <p className="font-semibold text-keleshek-ink">{ACTION_LABEL[a.action] ? t(ACTION_LABEL[a.action]) : a.action}</p>
                    <p className="text-xs text-keleshek-muted">{a.entity_type ?? '—'}</p>
                  </div>
                ),
              },
              {
                key: 'actor',
                label: t('Bajaruvchi'),
                render: a => (
                  <span className="text-keleshek-muted">
                    {a.actor?.full_name ?? (a.actor_id ? shortId(a.actor_id) : t('tizim'))}
                    {a.actor?.role ? ` · ${a.actor.role}` : ''}
                  </span>
                ),
              },
              {
                key: 'meta',
                label: t('Tafsilot'),
                render: a => (
                  <code className="block max-w-[380px] truncate rounded-lg bg-keleshek-surface px-2 py-1 text-xs text-keleshek-muted">
                    {JSON.stringify(a.metadata ?? {})}
                  </code>
                ),
              },
              { key: 'entity', label: t('Obyekt'), render: a => <span className="text-xs text-keleshek-muted">{a.entity_id ? shortId(a.entity_id) : '—'}</span> },
            ]}
          />
        )}
      </SectionCard>
    </div>
  );
}
