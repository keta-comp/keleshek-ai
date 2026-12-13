import { useMemo, useState } from 'react';
import { BrainCircuit, Download, RefreshCw, Save, Send, Settings2, Trash2, Wallet } from 'lucide-react';
import { useT } from '../../i18n/hooks';
import {
  deleteNotification,
  downloadCsv,
  listAiUsage,
  listNotifications,
  listPayments,
  listSettings,
  notificationStats,
  sendAnnouncement,
  setSetting,
  summarizePayments,
  verifyPayment,
  type AdminAccess,
  type AiUsageRow,
  type NotificationRow,
  type PaymentRow,
  type SettingRow,
} from '../../lib/adminApi';
import { RankBars } from './charts';
import {
  Badge,
  Button,
  ConfirmPanel,
  DataTable,
  Field,
  IconButton,
  Modal,
  Note,
  Rows,
  SectionCard,
  Select,
  TextArea,
  TextInput,
  Toggle,
  fmtDate,
  fmtMoney,
  fmtNum,
  shortId,
  useAction,
  useAdminLoad,
} from './ui';

// ------------------------------------------------------------------ sozlamalar yadrosi
/**
 * `platform_settings`da faqat norasmiy qiymatlar boʻladi — maxfiy kalitlar
 * Edge Function environment oʻzgarchilarida saqlanadi (`admin_set_setting`
 * maxfiy koʻrinishdagi qiymatlarni rad etadi).
 */
const SECRET_ENV = [
  { name: 'GEMINI_API_KEY', purpose: 'AI Mentor va karyera tahlili (ai-career-advice)' },
  { name: 'OPENAI_API_KEY', purpose: 'Ixtiyoriy — provayder “openai” boʻlganda' },
  { name: 'AI_MODEL', purpose: 'Model nomi muhitda belgilansa, bazadagi sozlamadan ustun boʻladi' },
  { name: 'SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY', purpose: 'Edge Functionʼning baza bilan ishlashi uchun' },
  { name: 'SITE_ORIGIN', purpose: 'CORS — faqat shu domenden ruxsat etilgan soʻrovlar' },
];

const AI_KEYS: { key: string; label: string; kind: 'text' | 'number' | 'bool'; hint: string }[] = [
  { key: 'ai.provider', label: 'Provayder', kind: 'text', hint: 'gemini yoki openai' },
  { key: 'ai.model', label: 'Model', kind: 'text', hint: 'masalan gemini-2.0-flash' },
  { key: 'ai.daily_limit', label: 'Kunlik limit', kind: 'number', hint: 'bir foydalanuvchiga soʻrovlar soni' },
  { key: 'ai.mentor_enabled', label: 'AI Mentor yoqilgan', kind: 'bool', hint: 'oʻchirilsa — foydalanuvchiga xabar chiqadi' },
];

function settingValue(row: SettingRow | undefined) {
  const raw = row?.value as { value?: unknown } | unknown;
  if (raw && typeof raw === 'object' && 'value' in raw) return (raw as { value: unknown }).value;
  return raw;
}

function SettingInput({
  settingKey,
  label,
  hint,
  kind,
  initial,
  canWrite,
  onSaved,
}: {
  settingKey: string;
  label: string;
  hint: string;
  kind: 'text' | 'number';
  initial: unknown;
  canWrite: boolean;
  onSaved: () => void;
}) {
  const t = useT();
  const [text, setText] = useState(String(initial ?? ''));
  const action = useAction(onSaved);
  const dirty = text !== String(initial ?? '');

  return (
    <Field label={t(label)} hint={t(hint)}>
      <div className="flex items-end gap-2">
        <div className="flex-1">
          {kind === 'number' ? (
            <input
              type="number"
              min={0}
              value={text}
              disabled={!canWrite}
              onChange={e => setText(e.target.value)}
              className="w-full rounded-xl border border-keleshek-border bg-white px-3 py-2.5 text-sm outline-none focus:border-keleshek-purple disabled:bg-keleshek-surface"
            />
          ) : (
            <TextInput value={text} onChange={setText} disabled={!canWrite} />
          )}
        </div>
        <Button
          size="sm"
          variant="soft"
          icon={Save}
          disabled={!canWrite || !dirty}
          busy={action.busy === 'save'}
          onClick={async () => {
            const parsed = kind === 'number' ? Number(text) : text.trim();
            if (kind === 'number' && !Number.isFinite(parsed)) {
              action.setNotice({ tone: 'error', text: t('Son kiriting.') });
              return;
            }
            const ok = await action.run('save', () => setSetting(settingKey, { value: parsed }), t('{key} yangilandi.', { key: settingKey }));
            if (ok) onSaved();
          }}
        >
          {t('Saqlash')}
        </Button>
      </div>
      {action.notice && <span className={`mt-1 block text-xs font-semibold ${action.notice.tone === 'good' ? 'text-emerald-700' : 'text-red-600'}`}>{action.notice.text}</span>}
    </Field>
  );
}

function AiSettingsCard({ access, settings, onSaved }: { access: AdminAccess; settings: SettingRow[]; onSaved: () => void }) {
  const t = useT();
  const byKey = new Map(settings.map(s => [s.key, s]));
  const action = useAction(onSaved);

  const field = (def: (typeof AI_KEYS)[number]) => {
    const row = byKey.get(def.key);
    const value = settingValue(row);
    if (def.kind === 'bool') {
      return (
        <Field key={def.key} label={t(def.label)} hint={t(def.hint)}>
          <Toggle
            checked={value === true}
            disabled={!access.can.ai_settings || action.busy === def.key}
            label={value === true ? t('yoqilgan') : t('oʻchirilgan')}
            onChange={v => void action.run(def.key, () => setSetting(def.key, { value: v }, { isPublic: def.key === 'ai.mentor_enabled' }), t('Saqlandi.'))}
          />
        </Field>
      );
    }
    return (
      <SettingInput
        key={def.key}
        settingKey={def.key}
        label={def.label}
        hint={def.hint}
        kind={def.kind}
        initial={value}
        canWrite={access.can.ai_settings}
        onSaved={onSaved}
      />
    );
  };

  return (
    <div className="space-y-4">
      {action.notice && <Note tone={action.notice.tone === 'good' ? 'good' : 'error'}>{action.notice.text}</Note>}
      <div className="grid gap-4 sm:grid-cols-2">{AI_KEYS.map(field)}</div>
      <Note tone="warn">
        <p className="font-semibold">{t('API kalitlari bazada saqlanmaydi.')}</p>
        <p>
          {t('Ularni faqat Edge Function muhitiga oʻrnating:')}{' '}
          <code>supabase secrets set GEMINI_API_KEY=…</code> {t('(yoki lokal stackda')}{' '}
          <code>local-stack/.env</code>). <code>admin_set_setting</code>{' '}
          {t('maxfiy koʻrinishdagi qiymatlarni rad etadi — bu himoya kasddan tashqari yozib qoʻyishning oldini oladi.')}
        </p>
      </Note>
    </div>
  );
}

export function AiSection({ access }: { access: AdminAccess }) {
  const t = useT();
  const settings = useAdminLoad(listSettings, []);
  const usage = useAdminLoad(() => listAiUsage({ limit: 60, days: 30 }), []);
  const rows = useMemo(() => usage.data ?? [], [usage.data]);

  const summary = useMemo(() => {
    const acc = { ok: 0, error: 0, limited: 0, unconfigured: 0, tokens: 0, latency: 0, latencyCount: 0 };
    rows.forEach(r => {
      if (r.status === 'ok') acc.ok += 1;
      else if (r.status === 'error') acc.error += 1;
      else if (r.status === 'rate_limited') acc.limited += 1;
      else acc.unconfigured += 1;
      acc.tokens += Number(r.total_tokens ?? 0);
      if (r.latency_ms !== null && r.latency_ms !== undefined) {
        acc.latency += Number(r.latency_ms);
        acc.latencyCount += 1;
      }
    });
    return { ...acc, avgLatency: acc.latencyCount ? Math.round(acc.latency / acc.latencyCount) : null };
  }, [rows]);

  return (
    <div className="space-y-5">
      <SectionCard
        title={t('AI provayder sozlamalari')}
        description={t('Edge Function bazadan oʻqiydi; oʻzgarish keyingi soʻrovdan kuchga kiradi.')}
        actions={
          <Button size="sm" variant="ghost" icon={RefreshCw} onClick={settings.reload} busy={settings.loading || settings.reloading}>
            {t('Yangilash')}
          </Button>
        }
      >
        {settings.loading ? (
          <Rows count={2} />
        ) : settings.error ? (
          <Note tone="error">{t('Sozlamalar yuklanmadi:') + ' ' + settings.error}</Note>
        ) : (
          <AiSettingsCard access={access} settings={settings.data ?? []} onSaved={settings.reload} />
        )}
      </SectionCard>

      <SectionCard title={t('Talab qilinadigan muhit oʻzgarchilari')} description={t('Kalitlar boʻlmasa funksiya “unconfigured” holatini qaytaradi va baza jurnaliga yoziladi.')}>
        <ul className="space-y-2 text-sm">
          {SECRET_ENV.map(e => (
            <li key={e.name} className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <code className="rounded-lg bg-keleshek-surface px-2 py-1 font-semibold text-keleshek-purple-dark">{e.name}</code>
              <span className="text-keleshek-muted">{t(e.purpose)}</span>
            </li>
          ))}
        </ul>
      </SectionCard>

      <SectionCard
        title={t('AI ishlatish monitoringi')}
        description={t('Soʻnggi {n} ta yozuv (30 kun oraligʻida). Umumiy statistika admin_stats funksiyasida hisoblanadi.', { n: rows.length })}
        actions={
          <>
            <Button size="sm" variant="ghost" icon={RefreshCw} onClick={usage.reload} busy={usage.loading || usage.reloading}>
              {t('Yangilash')}
            </Button>
            <Button
              size="sm"
              variant="soft"
              icon={Download}
              disabled={!access.can.export || !rows.length}
              onClick={() =>
                downloadCsv(
                  'keleshek-ai-usage.csv',
                  rows.map(r => ({
                    id: r.id,
                    vaqt: r.created_at,
                    funksiya: r.function_name,
                    model: r.model ?? '',
                    holat: r.status,
                    xato_kodi: r.error_code ?? '',
                    prompt_token: r.prompt_tokens,
                    javob_token: r.completion_tokens,
                    jami_token: r.total_tokens,
                    ms: r.latency_ms ?? '',
                    foydalanuvchi: r.user?.full_name ?? r.user_id ?? '',
                  }))
                )
              }
            >
              CSV
            </Button>
          </>
        }
      >
        {usage.loading ? (
          <Rows count={4} />
        ) : usage.error ? (
          <Note tone="error">{t('Jurnal yuklanmadi:') + ' ' + usage.error}</Note>
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { label: t('Muvaffaqiyatli'), value: summary.ok, tone: 'good' as const },
                { label: t('Xatolar'), value: summary.error, tone: 'bad' as const },
                { label: t('Limitga urilgan'), value: summary.limited, tone: 'warn' as const },
                { label: t('Token sarfi'), value: fmtNum(summary.tokens), tone: 'neutral' as const },
              ].map(card => (
                <div key={card.label} className="clay-tint rounded-3xl p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-keleshek-muted">{card.label}</p>
                  <p className="mt-1.5 font-display text-2xl font-extrabold text-keleshek-ink">{card.value}</p>
                </div>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <Badge tone="neutral">{t('oʻrtacha kechikish:')} {summary.avgLatency !== null ? `${summary.avgLatency} ms` : '—'}</Badge>
              {summary.unconfigured > 0 && <Badge tone="warn">{t('{n} ta sozlama tekshiruvi rad etilgan', { n: summary.unconfigured })}</Badge>}
              {!rows.length && <Badge tone="neutral">{t('jurnal boʻsh')}</Badge>}
            </div>
            <DataTable
              rows={rows}
              keyOf={(r: AiUsageRow, i) => String(r.id ?? i)}
              empty={t('AI soʻrovleri hali qayd etilmagan.')}
              columns={[
                { key: 'at', label: t('Vaqt'), render: r => <span className="whitespace-nowrap text-xs text-keleshek-muted">{fmtDate(r.created_at)}</span> },
                { key: 'fn', label: t('Funksiya'), render: r => <span className="font-semibold text-keleshek-ink">{r.function_name}</span> },
                { key: 'model', label: t('Model'), render: r => <span className="text-xs text-keleshek-muted">{r.model ?? '—'}</span> },
                {
                  key: 'status',
                  label: t('Holat'),
                  render: r => (
                    <div className="flex items-center gap-1">
                      <Badge tone={r.status === 'ok' ? 'good' : r.status === 'rate_limited' ? 'warn' : 'bad'}>{r.status}</Badge>
                      {r.error_code && <span className="text-xs text-keleshek-muted">{r.error_code}</span>}
                    </div>
                  ),
                },
                { key: 'tokens', label: t('Token'), render: r => <span className="tabular-nums">{fmtNum(r.total_tokens)}</span> },
                { key: 'ms', label: 'ms', render: r => <span className="tabular-nums text-keleshek-muted">{r.latency_ms ?? '—'}</span> },
                { key: 'user', label: t('Foydalanuvchi'), render: r => <span className="text-keleshek-muted">{r.user?.full_name ?? (r.user_id ? shortId(r.user_id) : t('tizim'))}</span> },
              ]}
            />
          </>
        )}
      </SectionCard>

      <div className="flex items-center gap-2 text-keleshek-muted">
        <BrainCircuit size={16} />
        <p className="text-xs">
          Rate limit <code>ai.daily_limit</code> {t('va')} <code>ai_rate_limit_remaining()</code>{' '}
          {t('orqali hisoblanadi — limitdan chiqish foydalanuvchiga 429 sifatida qaytadi va jurnalga')} <code>rate_limited</code>{' '}
          {t('deb yoziladi.')}
        </p>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------------ toʻlovlar
const PAYMENT_STATUSES = ['pending', 'authorized', 'captured', 'failed', 'refunded', 'cancelled'];
const STATUS_LABEL: Record<string, string> = {
  pending: 'kutilmoqda',
  authorized: 'avtorizatsiya',
  captured: 'tushgan',
  failed: 'xato',
  refunded: 'qaytarilgan',
  cancelled: 'bekor',
};

function statusTone(status: string) {
  if (status === 'captured') return 'good' as const;
  if (status === 'pending' || status === 'authorized') return 'warn' as const;
  if (status === 'failed' || status === 'refunded' || status === 'cancelled') return 'bad' as const;
  return 'neutral' as const;
}

export function PaymentsSection({ access }: { access: AdminAccess }) {
  const t = useT();
  const [status, setStatus] = useState('');
  const [target, setTarget] = useState<PaymentRow | null>(null);
  const [nextStatus, setNextStatus] = useState('captured');
  const [note, setNote] = useState('');
  const action = useAction();
  const list = useAdminLoad(() => listPayments({ status: status || undefined, limit: 40 }), [status]);
  const totals = useAdminLoad(async () => {
    const res = await summarizePayments(500);
    return { data: { sum: res.totals, capped: res.capped }, error: res.error };
  }, []);

  async function submit() {
    if (!target) return;
    const ok = await action.run('verify', () => verifyPayment(target.id, nextStatus, note.trim() || null), t('Toʻlov holati yangilandi.'));
    if (ok) {
      setTarget(null);
      setNote('');
      list.reload();
      totals.reload();
    }
  }

  const sum = totals.data?.sum ?? null;
  /** O'qish oynasi to'lgan — yig'indi butun tarixni emas, shu oynani beradi. */
  const totalsCapped = totals.data?.capped ?? false;
  const statusOptions = PAYMENT_STATUSES.map(s => ({ value: s, label: t(STATUS_LABEL[s]) }));

  return (
    <div className="space-y-5">
      {action.notice && <Note tone={action.notice.tone === 'good' ? 'good' : 'error'}>{action.notice.text}</Note>}

      {totalsCapped && (
        <Note tone="warn">
          {t('Yigʻindi eng soʻnggi {n} ta yozuv boʻyicha hisoblandi — ulardan eski toʻlovlar bu raqamlarga kirmaydi.', { n: 500 })}
        </Note>
      )}

      {sum && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="clay rounded-4xl bg-white p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-keleshek-muted">{t('Haqiqiy tushum')}</p>
            <p className="mt-2 font-display text-2xl font-extrabold text-keleshek-ink">{fmtMoney(sum.verifiedTotal)}</p>
            <p className="mt-1 text-xs text-keleshek-muted">{t('{n} ta tasdiqlangan toʻlov', { n: sum.captured - sum.test })}</p>
          </div>
          <div className="clay rounded-4xl bg-white p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-keleshek-muted">{t('Test rejimidagi summa')}</p>
            <p className="mt-2 font-display text-2xl font-extrabold text-keleshek-ink">{fmtMoney(sum.capturedTotal - sum.verifiedTotal)}</p>
            <p className="mt-1 text-xs text-keleshek-muted">{t('{n} ta yozuv — hisobotga kiritilmaydi', { n: sum.test })}</p>
          </div>
          <div className="clay rounded-4xl bg-white p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-keleshek-muted">{t('Kutilayotgan')}</p>
            <p className="mt-2 font-display text-2xl font-extrabold text-keleshek-ink">{fmtNum(sum.pending)}</p>
            <p className="mt-1 text-xs text-keleshek-muted">{t('{n} ta qaytarilgan', { n: fmtNum(sum.refunded) })}</p>
          </div>
          <div className="clay rounded-4xl bg-white p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-keleshek-muted">{t('Jami yozuv')}</p>
            <p className="mt-2 font-display text-2xl font-extrabold text-keleshek-ink">{fmtNum(sum.count)}</p>
            <p className="mt-1 text-xs text-keleshek-muted">{t('sanalgan soʻnggi 500 ta')}</p>
          </div>
        </div>
      )}

      <SectionCard
        title={t('Toʻlovlar')}
        description={t('Holatni faqat admin oʻzgartiradi; qayd jurnalga va kurs qaydnomasiga (payment_status) sinxronlanadi.')}
        actions={
          <>
            <Button size="sm" variant="ghost" icon={RefreshCw} onClick={() => { list.reload(); totals.reload(); }} busy={list.loading || list.reloading}>
              {t('Yangilash')}
            </Button>
            <Button
              size="sm"
              variant="soft"
              icon={Download}
              disabled={!access.can.export || !list.data?.length}
              onClick={() =>
                downloadCsv(
                  'keleshek-payments.csv',
                  (list.data ?? []).map(p => ({
                    id: p.id,
                    vaqt: p.created_at,
                    foydalanuvchi: p.user?.full_name ?? shortId(p.user_id),
                    kurs: p.course?.title ?? '',
                    summa: p.amount,
                    valyuta: p.currency,
                    provayder: p.provider,
                    provider_id: p.provider_payment_id ?? '',
                    holat: p.status,
                    test: p.is_test,
                    tasdiq: p.verified_at ?? '',
                  }))
                )
              }
            >
              CSV
            </Button>
          </>
        }
      >
        <Select
          className="w-56"
          value={status}
          onChange={setStatus}
          placeholder={t('Barcha holatlar')}
          options={statusOptions}
        />
        {list.loading ? (
          <Rows count={5} />
        ) : list.error ? (
          <Note tone="error">{t('Toʻlovlar yuklanmadi:') + ' ' + list.error}</Note>
        ) : (
          <DataTable
            rows={list.data ?? []}
            keyOf={(p: PaymentRow) => p.id}
            empty={t('Bu holatda toʻlov yoʻq.')}
            columns={[
              { key: 'at', label: t('Vaqt'), render: p => <span className="whitespace-nowrap text-xs text-keleshek-muted">{fmtDate(p.created_at)}</span> },
              {
                key: 'who',
                label: t('Kim / nima'),
                render: p => (
                  <div className="min-w-[200px]">
                    <p className="font-semibold text-keleshek-ink">{p.user?.full_name ?? shortId(p.user_id)}</p>
                    <p className="text-xs text-keleshek-muted">{p.course?.title ?? t('kurs koʻrsatilmagan')}</p>
                  </div>
                ),
              },
              { key: 'amount', label: t('Summa'), render: p => <span className="whitespace-nowrap tabular-nums">{fmtMoney(p.amount, p.currency === 'UZS' ? undefined : p.currency)}</span> },
              {
                key: 'provider',
                label: t('Provayder'),
                render: p => (
                  <div className="flex items-center gap-1">
                    <Badge tone="neutral">{p.provider}</Badge>
                    {p.is_test && <Badge tone="warn">test</Badge>}
                  </div>
                ),
              },
              { key: 'status', label: t('Holat'), render: p => <Badge tone={statusTone(p.status)}>{p.status === 'captured' || p.status === 'pending' || p.status === 'authorized' || p.status === 'failed' || p.status === 'refunded' || p.status === 'cancelled' ? t(STATUS_LABEL[p.status]) : p.status}</Badge> },
              { key: 'pid', label: t('Provider ID'), render: p => <span className="text-xs text-keleshek-muted">{p.provider_payment_id ?? '—'}</span> },
              {
                key: 'actions',
                label: '',
                className: 'text-right',
                render: p => (
                  <Button
                    size="sm"
                    variant="soft"
                    icon={Wallet}
                    disabled={!access.can.payment_verify}
                    title={access.can.payment_verify ? undefined : t('Toʻlov holatini oʻzgartirish faqat super admin uchun')}
                    onClick={() => {
                      setTarget(p);
                      setNextStatus(p.status === 'captured' ? 'refunded' : 'captured');
                      setNote('');
                    }}
                  >
                    {t('Holatni oʻzgartirish')}
                  </Button>
                ),
              },
            ]}
          />
        )}
      </SectionCard>

      <Note tone="warn">
        <p className="font-semibold">{t('Soxta tushum yaratmang.')} </p>
        <p>
          {t('Provayder IDʼsiz “captured” faqat')} <code>provider=manual</code>{' '}
          {t('yozuvlarda ruxsat etiladi (server tekshiruvi). Real integratsiya ishga tushguncha barcha toʻlovlar')}{' '}
          <code>is_test=true</code> {t('qoladi va moliyaviy xulosada alohida koʻrsatiladi.')}
        </p>
      </Note>

      {target && (
        <Modal
          open
          title={t('Toʻlov holatini yangilash')}
          onClose={() => setTarget(null)}
          footer={
            <>
              <Button variant="ghost" onClick={() => setTarget(null)}>
                {t('Bekor qilish')}
              </Button>
              <Button busy={action.busy === 'verify'} onClick={submit}>
                {t('Saqlash')}
              </Button>
            </>
          }
        >
          <div className="space-y-1 text-sm">
            <p className="font-semibold text-keleshek-ink">
              {fmtMoney(target.amount, target.currency)} · {target.course?.title ?? t('kurs yoʻq')}
            </p>
            <p className="text-keleshek-muted">
              {target.user?.full_name ?? shortId(target.user_id)} · {target.provider}
              {target.provider_payment_id ? ` · ${target.provider_payment_id}` : ` ${t('· provayder ID yoʻq')}`} ·{' '}
              {t('joriy holat:')} {STATUS_LABEL[target.status] ? t(STATUS_LABEL[target.status]) : target.status}
            </p>
          </div>
          <Field label={t('Yangi holat')}>
            <Select value={nextStatus} onChange={setNextStatus} options={statusOptions} />
          </Field>
          <Field label={t('Izoh / sabab')}>
            <TextArea value={note} onChange={setNote} rows={2} placeholder={t('Masalan: payme webhook tasdigʻi, order_id=…')} />
          </Field>
          {nextStatus === 'captured' && !target.provider_payment_id && target.provider !== 'manual' && (
            <Note tone="error">
              {t('Bu yozuvda provayder ID yoʻq — server')} <code>captured</code> {t('holatini rad etadi. Avval')}
              <code> provider_payment_id</code> {t('kiriting yoki provayderni')} <code>manual</code> {t('qiling.')}
            </Note>
          )}
        </Modal>
      )}
    </div>
  );
}

// ------------------------------------------------------------------- bildirishnomalar
const KINDS = ['welcome', 'roadmap', 'course', 'lesson', 'announcement', 'payment', 'system', 'test_results', 'new_mentors', 'university_news'];
const KIND_LABEL: Record<string, string> = {
  welcome: 'Xush kelibsiz',
  roadmap: "Yo'l xaritasi",
  course: 'Kurs',
  lesson: 'Dars',
  announcement: 'Eʼlon',
  payment: 'Toʻlov',
  system: 'Tizim',
  test_results: 'Test natijasi',
  new_mentors: 'Yangi mentor',
  university_news: 'Universitet',
};

export function NotificationsSection({ access }: { access: AdminAccess }) {
  const t = useT();
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [scope, setScope] = useState<'all' | 'students' | 'teachers' | 'mentors' | 'parents'>('all');
  const [kind, setKind] = useState('');
  const [deleting, setDeleting] = useState<NotificationRow | null>(null);
  const action = useAction();
  const list = useAdminLoad(() => listNotifications({ kind: kind || undefined, limit: 40 }), [kind]);
  const stats = useAdminLoad(async () => {
    const since = new Date(Date.now() - 30 * 86400000).toISOString();
    const res = await notificationStats(since);
    return { data: res.rows, error: res.error };
  }, []);
  const [sentCount, setSentCount] = useState<number | null>(null);
  const [optedOut, setOptedOut] = useState(0);

  const [sending, setSending] = useState(false);

  async function send() {
    if (!title.trim() || !body.trim()) {
      action.setNotice({ tone: 'error', text: t('Sarlavha va matn boʻsh boʻlmasin.') });
      return;
    }
    setSending(true);
    const res = await sendAnnouncement(title.trim(), body.trim(), scope);
    setSending(false);
    if (res.error) {
      action.setNotice({ tone: 'error', text: res.error });
      return;
    }
    setSentCount(res.data?.sent ?? 0);
    setOptedOut(res.data?.opted_out ?? 0);
    setTitle('');
    setBody('');
    // `opted_out` — tanlamani oʻchirganlar soni; 0 deb yozib «hammaga
    // yetib bordi» demaslik kerak.
    action.setNotice({
      tone: 'good',
      text: res.data?.opted_out
        ? t('{n} ta qabul qiluvchiga yuborildi · {m} kishi «Aksiyalar va chegirmalar»ni oʻchirgani uchun olmadi.', { n: res.data?.sent ?? 0, m: res.data.opted_out })
        : t('{n} ta qabul qiluvchiga yuborildi.', { n: res.data?.sent ?? 0 }),
    });
    list.reload();
    stats.reload();
  }

  return (
    <div className="space-y-5">
      {action.notice && <Note tone={action.notice.tone === 'good' ? 'good' : 'error'}>{action.notice.text}</Note>}

      <div className="grid gap-5 lg:grid-cols-3">
        <SectionCard className="lg:col-span-2" title={t('Platforma eʼloni')} description={t('Qabul qiluvchilar serverda tanlanadi — brauzer roʻyxat yubora olmaydi. Bloklangan hisoblar va yuboruvchining oʻzi avtomatik chiqarib tashlanadi; «Aksiyalar va chegirmalar» tanlamasini oʻchirgan foydalanuvchiga ham bormaydi.')}>
          <div className="space-y-4">
            <Field label={t('Sarlavha (160 belgigacha) *')}>
              <TextInput value={title} onChange={setTitle} placeholder={t('Masalan: Yangi test versiyasi ishga tushdi')} />
            </Field>
            <Field label={t('Xabar matni *')}>
              <TextArea value={body} onChange={setBody} rows={4} placeholder={t('Qisqa va aniq — foydalanuvchi bildirishnomalar markazida koʻradi.')} />
            </Field>
            <Field label={t('Kimga')}>
              <Select
                value={scope}
                onChange={v => setScope(v as typeof scope)}
                options={[
                  { value: 'all', label: t('Barcha faol hisoblar') },
                  { value: 'students', label: t("O'quvchilar") },
                  { value: 'teachers', label: t("O'qituvchilar") },
                  { value: 'mentors', label: t('Mentorlar') },
                  { value: 'parents', label: t('Ota-onalar') },
                ]}
              />
            </Field>
            <div className="flex flex-wrap items-center gap-3">
              <Button icon={Send} disabled={!access.can.announce || !title.trim() || !body.trim()} busy={sending} onClick={send}>
                {t('Yuborish')}
              </Button>
              {sentCount !== null && <Badge tone="good">{t('{n} ta yuborildi', { n: sentCount })}</Badge>}
              {sentCount !== null && optedOut > 0 && <Badge tone="warn">{t('{n} ta tanlama bilan chiqarib tashlandi', { n: optedOut })}</Badge>}
              {!access.can.announce && <span className="text-xs text-keleshek-muted">{t('Eʼlon huquqi yoʻq — server ham rad etadi.')}</span>}
            </div>
          </div>
        </SectionCard>

        <SectionCard title={t('30 kundagi xabarlar')} description={t('notifications jadvali boʻyicha haqiqiy taqsimot.')}>
          {stats.loading ? (
            <Rows count={3} />
          ) : stats.data?.length ? (
            <RankBars rows={stats.data.map(s => ({ label: t('{kind} ({read}/{total} oʻqilgan)', { kind: t(KIND_LABEL[s.kind] ?? s.kind), read: s.read, total: s.total }), value: s.total }))} />
          ) : (
            <p className="text-sm text-keleshek-muted">{t('Bu davrda xabar boʻlmagan.')}</p>
          )}
        </SectionCard>
      </div>

      <SectionCard
        title={t('Yuborilgan bildirishnomalar')}
        description={t('Admin READ policy qoʻshilgani uchun butun platforma xabarlari koʻrinadi.')}
        actions={
          <Button size="sm" variant="ghost" icon={RefreshCw} onClick={() => { list.reload(); stats.reload(); }} busy={list.loading || list.reloading}>
            {t('Yangilash')}
          </Button>
        }
      >
        <Select className="w-56" value={kind} onChange={setKind} placeholder={t('Barcha turlar')} options={KINDS.map(k => ({ value: k, label: t(KIND_LABEL[k]) }))} />
        {list.loading ? (
          <Rows count={5} />
        ) : list.error ? (
          <Note tone="error">{list.error}</Note>
        ) : (
          <DataTable
            rows={list.data ?? []}
            keyOf={(n: NotificationRow) => n.id}
            empty={t('Xabar yoʻq.')}
            columns={[
              { key: 'at', label: t('Vaqt'), render: n => <span className="whitespace-nowrap text-xs text-keleshek-muted">{fmtDate(n.created_at)}</span> },
              { key: 'kind', label: t('Tur'), render: n => <Badge tone={n.kind === 'announcement' ? 'info' : 'neutral'}>{t(KIND_LABEL[n.kind] ?? n.kind)}</Badge> },
              {
                key: 'title',
                label: t('Xabar'),
                render: n => (
                  <div className="min-w-[240px]">
                    <p className="font-semibold text-keleshek-ink">{n.title}</p>
                    <p className="line-clamp-2 text-xs text-keleshek-muted">{n.body ?? '—'}</p>
                  </div>
                ),
              },
              { key: 'user', label: t('Qabul qiluvchi'), render: n => <span className="text-keleshek-muted">{n.user?.full_name ?? shortId(n.user_id)}</span> },
              { key: 'read', label: '', render: n => (n.is_read ? <Badge tone="good">{t('oʻqilgan')}</Badge> : <Badge tone="warn">{t('oʻqilmagan')}</Badge>) },
              { key: 'link', label: t('Havola'), render: n => <span className="text-xs text-keleshek-muted">{n.action_url ?? '—'}</span> },
              {
                key: 'actions',
                label: '',
                className: 'text-right',
                render: n => (
                  <IconButton
                    icon={Trash2}
                    label={t('Xabarni oʻchirish')}
                    tone="danger"
                    disabled={!access.can.announce}
                    onClick={() => setDeleting(n)}
                  />
                ),
              },
            ]}
          />
        )}
      </SectionCard>

      {deleting && (
        <ConfirmPanel
          title={t('Bildirishnomani oʻchirish')}
          description={t('“{title}” xabari {user} qabul qiluvchisidan olib tashlanadi.', { title: deleting.title, user: deleting.user?.full_name ?? shortId(deleting.user_id) })}
          confirmLabel={t('Oʻchirish')}
          busy={action.busy === 'del'}
          onCancel={() => setDeleting(null)}
          onConfirm={async () => {
            const ok = await action.run('del', () => deleteNotification(deleting.id), t('Bildirishnoma oʻchirildi.'));
            if (ok) {
              setDeleting(null);
              list.reload();
              stats.reload();
            }
          }}
        />
      )}
    </div>
  );
}

// ------------------------------------------------------------------------- sozlamalar
const MATRIX: { action: string; label: string; admin: boolean; superAdmin: boolean }[] = [
  { action: 'view', label: 'Paneldan foydalanish, maʼlumot oʻqish', admin: true, superAdmin: true },
  { action: 'moderate_course', label: 'Kurs moderatsiyasi, oʻqituvchi tasdigi', admin: true, superAdmin: true },
  { action: 'catalog_write', label: 'Universitet va kasblarni tahrirlash', admin: true, superAdmin: true },
  { action: 'question_write', label: 'Test savollari va ogʻirliklari', admin: true, superAdmin: true },
  { action: 'category_write', label: 'Kasb kategoriyalari', admin: true, superAdmin: true },
  { action: 'announce', label: 'Platforma eʼlonlari', admin: true, superAdmin: true },
  { action: 'review_moderate', label: 'Sharhlarni oʻchirish', admin: true, superAdmin: true },
  { action: 'export', label: 'CSV eksport', admin: true, superAdmin: true },
  { action: 'user_activate', label: 'Hisobni bloklash/yoqish', admin: false, superAdmin: true },
  { action: 'role_manage', label: 'Rol berish/olish', admin: false, superAdmin: true },
  { action: 'user_delete', label: 'Hisobni oʻchirish', admin: false, superAdmin: true },
  { action: 'payment_verify', label: "To'lov holatini oʻzgartirish", admin: false, superAdmin: true },
  { action: 'ai_settings', label: 'AI sozlamalari', admin: false, superAdmin: true },
  { action: 'settings_write', label: 'Boshqa platforma sozlamalari', admin: false, superAdmin: true },
];

function SettingEditor({ row, access, onSaved }: { row: SettingRow; access: AdminAccess; onSaved: () => void }) {
  const t = useT();
  const [text, setText] = useState(() => JSON.stringify(settingValue(row) ?? null));
  const [isPublic, setIsPublic] = useState(row.is_public);
  const [error, setError] = useState<string | null>(null);
  const action = useAction(onSaved);
  const needs = row.key.startsWith('ai.') || row.key.startsWith('security.');
  const canWrite = needs ? access.can.ai_settings : access.can.settings_write;

  async function save() {
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      setError(t('JSON formatini tekshiring (masalan: {"value": 60} yoki 60).'));
      return;
    }
    setError(null);
    const envelope = parsed && typeof parsed === 'object' && 'value' in parsed ? parsed : { value: parsed };
    const ok = await action.run('save', () => setSetting(row.key, envelope, { isPublic }), t('{key} saqlandi.', { key: row.key }));
    if (ok) onSaved();
  }

  return (
    <div className="space-y-3 rounded-3xl border border-keleshek-border bg-keleshek-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-semibold text-keleshek-ink">
            <code>{row.key}</code>
          </p>
          <p className="text-xs text-keleshek-muted">{row.description ?? t('tavsif yoʻq')} · {t('oxirgi:')} {fmtDate(row.updated_at)}</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge tone={isPublic ? 'info' : 'neutral'}>{isPublic ? t('ommaviy oʻqiladi') : t('faqat admin')}</Badge>
          {needs && <Badge tone="warn">ai/security</Badge>}
        </div>
      </div>
      {error && <Note tone="error">{error}</Note>}
      <Field label={t('Qiymat (JSON)')}>
        <TextArea value={text} onChange={setText} rows={2} disabled={!canWrite} />
      </Field>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Toggle checked={isPublic} onChange={setIsPublic} label="is_public" disabled={!canWrite} />
        <Button
          size="sm"
          variant="soft"
          icon={Save}
          disabled={!canWrite}
          busy={action.busy === 'save'}
          title={canWrite ? undefined : t('Bu kalit uchun huquq yetarli emas (server ham rad etadi)')}
          onClick={save}
        >
          {t('Saqlash')}
        </Button>
      </div>
    </div>
  );
}

export function SettingsSection({ access }: { access: AdminAccess }) {
  const t = useT();
  const settings = useAdminLoad(listSettings, []);
  const rows = settings.data ?? [];

  return (
    <div className="space-y-5">
      <SectionCard title={t('Ruxsat matritsasi')} description={t('Manba: supabase/migrations/20261210200000_admin_backend.sql — admin_can(). Ushbu jadval shu funksiyadagi roʻyxatni qaytaradi; amalda esa har bir soʻrov serverda qayta tekshiriladi.')}>
        <DataTable
          rows={MATRIX}
          keyOf={m => m.action}
          columns={[
            { key: 'action', label: t('Kalit'), render: m => <code className="text-xs text-keleshek-purple-dark">{m.action}</code> },
            { key: 'label', label: t('Nima qiladi'), render: m => <span className="text-keleshek-ink">{t(m.label)}</span> },
            {
              key: 'admin',
              label: t('Admin'),
              render: m => (m.admin ? <Badge tone="good">{t('bor')}</Badge> : <Badge tone="bad">{t('yoʻq')}</Badge>),
            },
            {
              key: 'super',
              label: t('Super admin'),
              render: m => (m.superAdmin ? <Badge tone="good">{t('bor')}</Badge> : <Badge tone="bad">{t('yoʻq')}</Badge>),
            },
            {
              key: 'me',
              label: t('Sizda'),
              render: m =>
                access.can[m.action as keyof AdminAccess['can']] ? <Badge tone="info">{t('faol')}</Badge> : <Badge tone="neutral">{t('oʻchirilgan')}</Badge>,
            },
          ]}
        />
        <p className="mt-3 text-xs text-keleshek-muted">
          {t('Rol brauzerdagi')} <code>profile.role</code>{t('dan emas, serverdagi')} <code>admin_can()</code>{' '}
          {t('javobidan olinadi. Shuning uchun bu panelni ochish uchun')} <code>user_roles</code>{' '}
          {t('da admin yozuvi boʻlishi kerak — lokal stackda buni')}{' '}
          <code>node local-stack/cli.mjs admin &lt;email&gt; &lt;parol&gt;</code> {t('bajaradi.')}.
        </p>
      </SectionCard>

      <SectionCard
        title={t('Platforma sozlamalari')}
        description={t('platform_settings — oʻrinbosar qiymatlar ({value: …}) koʻrinishida saqlanadi.')}
        actions={
          <Button size="sm" variant="ghost" icon={RefreshCw} onClick={settings.reload} busy={settings.loading || settings.reloading}>
            {t('Yangilash')}
          </Button>
        }
      >
        {settings.loading ? (
          <Rows count={3} />
        ) : settings.error ? (
          <Note tone="error">{settings.error}</Note>
        ) : rows.length ? (
          <div className="space-y-3">
            {rows.map(r => (
              <SettingEditor key={r.key} row={r} access={access} onSaved={settings.reload} />
            ))}
          </div>
        ) : (
          <Note tone="warn">
            <p className="flex items-center gap-2">
              <Settings2 size={16} /> <code>platform_settings</code> {t('boʻsh — Faza 2.5 migratsiyasini qoʻllang.')}
            </p>
          </Note>
        )}
      </SectionCard>

      <Note tone="info">
        <p className="font-semibold">{t('Muhit oʻzgarchilari (bazaga emas, server sozlamasiga kiradi)')}</p>
        <ul className="mt-1 space-y-1 text-sm">
          {SECRET_ENV.map(e => (
            <li key={e.name}>
              <code>{e.name}</code> — {t(e.purpose)}
            </li>
          ))}
        </ul>
        <p className="mt-2 text-sm">
          {t('Frontend uchun:')} <code>VITE_SUPABASE_URL</code>, <code>VITE_SUPABASE_ANON_KEY</code>.{' '}
          {t('Anon kalit RLS ostida ishlaydi, service_role kaliti brauzerga tushmaydi.')}
        </p>
      </Note>
    </div>
  );
}
