/**
 * Admin: «Fikr va tavsiyalar» — barcha foydalanuvchi murojaatlari.
 *
 * Maʼlumot `admin_feedback_list()`dan keladi (server `require_admin`),
 * holat va javob `admin_feedback_update()` orqali yoziladi va
 * `activity_logs`ga tushadi. Javob yangilanganida foydalanuvchiga
 * bildirishnoma ketadi — shu sabab «Javob yuborildi» yozuvi voqeani aytadi,
 * niyatni emas.
 *
 * Holat sonlari filtrlardan mustaqil: ular har doim butun jadval bo'yicha.
 */
import { useEffect, useMemo, useState } from 'react';
import { Inbox, MessageSquareText, RefreshCw, Save } from 'lucide-react';
import { useT } from '../../i18n/hooks';
import {
  adminFeedbackList,
  adminFeedbackUpdate,
  type FeedbackKind,
  type FeedbackRow,
  type FeedbackStatus,
} from '../../lib/feedbackApi';
import type { AdminAccess } from '../../lib/adminApi';
import {
  Badge,
  Button,
  LoadFailed,
  Note,
  Pager,
  Rows,
  SearchBox,
  SectionCard,
  Select,
  StatCard,
  TextArea,
  Toolbar,
  fmtDate,
  useAction,
  useAdminLoad,
} from './ui';

const PAGE = 25;

const STATUSES: FeedbackStatus[] = ['yangi', 'korildi', 'javob', 'yopilgan'];
const KINDS: FeedbackKind[] = ['fikr', 'tavsiya', 'xato'];

const STATUS_LABEL: Record<FeedbackStatus, string> = {
  yangi: 'Yangi',
  korildi: "Ko'rib chiqildi",
  javob: 'Javob berildi',
  yopilgan: 'Yopilgan',
};

const KIND_LABEL: Record<FeedbackKind, string> = {
  fikr: 'Fikr',
  tavsiya: 'Taklif',
  xato: 'Xato',
};

const ROLE_LABEL: Record<string, string> = {
  student: "O'quvchi",
  teacher: "O'qituvchi",
  mentor: 'Mentor',
  parent: 'Ota-ona',
  admin: 'Admin',
  super_admin: 'Super admin',
};

const STATUS_TONE: Record<FeedbackStatus, 'info' | 'warn' | 'good' | 'neutral'> = {
  yangi: 'info',
  korildi: 'warn',
  javob: 'good',
  yopilgan: 'neutral',
};

export default function FeedbackSection({ access }: { access: AdminAccess }) {
  const t = useT();
  const [status, setStatus] = useState<FeedbackStatus | ''>('');
  const [kind, setKind] = useState<FeedbackKind | ''>('');
  const [q, setQ] = useState('');
  const [appliedQ, setAppliedQ] = useState('');
  const [offset, setOffset] = useState(0);

  useEffect(() => {
    const id = window.setTimeout(() => setAppliedQ(q.trim()), 400);
    return () => window.clearTimeout(id);
  }, [q]);

  useEffect(() => {
    setOffset(0);
  }, [status, kind, appliedQ]);

  const list = useAdminLoad(
    async () => {
      const res = await adminFeedbackList({ status, kind, q: appliedQ, limit: PAGE, offset });
      return { data: res, error: res.error };
    },
    [status, kind, appliedQ, offset]
  );

  const action = useAction(() => list.reload());

  const rows = list.data?.rows ?? [];
  const counts = list.data?.counts;

  const save = (row: FeedbackRow, nextStatus: FeedbackStatus, reply: string) =>
    action.run(
      row.id,
      () => adminFeedbackUpdate(row.id, nextStatus, reply.trim() ? reply.trim() : null),
      t('Saqlandi.')
    );

  const statusOptions = useMemo(
    () => STATUSES.map(s => ({ value: s, label: t(STATUS_LABEL[s]) })),
    [t]
  );
  const kindOptions = useMemo(
    () => KINDS.map(k => ({ value: k, label: t(KIND_LABEL[k]) })),
    [t]
  );

  if (!access.can.feedback_manage) {
    return (
      <Note tone="error">
        {t('Murojaatlarni koʻrish huquqingiz yoʻq — server ham rad etadi.')}
      </Note>
    );
  }

  return (
    <div className="space-y-5">
      {action.notice && <Note tone={action.notice.tone === 'good' ? 'good' : 'error'}>{action.notice.text}</Note>}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {STATUSES.map(s => (
          <StatCard
            key={s}
            label={t(STATUS_LABEL[s])}
            value={counts ? counts[s] : '—'}
            icon={MessageSquareText}
            hint={
              counts
                ? counts[s]
                  ? t('Holatni tanlash uchun bosing.')
                  : t('Hozircha bunday murojaat yoʻq.')
                : t('Maʼlumot oʻqilmadi.')
            }
            onClick={() => setStatus(prev => (prev === s ? '' : s))}
          />
        ))}
      </div>

      <SectionCard
        title={t('Foydalanuvchi murojaatlari')}
        description={t('Har bir yozuv muallifning oʻz sahifasida ham koʻrinadi — bu yerda butun platforma.')}
        actions={
          <Button size="sm" variant="ghost" icon={RefreshCw} onClick={() => list.reload()} busy={list.loading || list.reloading}>
            {t('Yangilash')}
          </Button>
        }
      >
        <Toolbar>
          <Select
            className="w-52"
            value={status}
            onChange={v => setStatus(v as FeedbackStatus | '')}
            options={statusOptions}
            placeholder={t('Barcha holatlar')}
          />
          <Select
            className="w-44"
            value={kind}
            onChange={v => setKind(v as FeedbackKind | '')}
            options={kindOptions}
            placeholder={t('Barcha turlar')}
          />
          <SearchBox value={q} onChange={setQ} placeholder={t('Matn boʻyicha qidirish...')} />
        </Toolbar>

        {list.loading ? (
          <Rows count={4} />
        ) : list.error ? (
          <LoadFailed what={t('Murojaatlar')} />
        ) : rows.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-2xl bg-keleshek-surface px-4 py-10 text-center">
            <Inbox size={22} className="text-keleshek-muted" />
            <p className="text-sm text-keleshek-muted">
              {appliedQ || status || kind ? t('Tanlangan filtrga mos murojaat yoʻq.') : t('Hali hech kim murojaat yubormagan.')}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {rows.map(row => (
              <FeedbackCard
                key={`${row.id}-${row.status}-${row.admin_reply ?? ''}`}
                row={row}
                busy={action.busy === row.id}
                onSave={(nextStatus, nextReply) => save(row, nextStatus, nextReply)}
              />
            ))}
          </div>
        )}

        {rows.length > 0 && (
          <Pager
            from={offset}
            pageSize={PAGE}
            loaded={rows.length}
            onPrev={() => setOffset(v => Math.max(0, v - PAGE))}
            onNext={() => setOffset(v => v + PAGE)}
          />
        )}
      </SectionCard>
    </div>
  );
}

function FeedbackCard({
  row,
  busy,
  onSave,
}: {
  row: FeedbackRow;
  busy: boolean;
  onSave: (status: FeedbackStatus, reply: string) => void;
}) {
  const t = useT();
  const [status, setStatus] = useState<FeedbackStatus>(row.status);
  const [reply, setReply] = useState(row.admin_reply ?? '');

  const dirty = status !== row.status || reply.trim() !== (row.admin_reply ?? '').trim();

  return (
    <article className="rounded-3xl border border-keleshek-border bg-white p-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-bold text-keleshek-ink">{row.user_id ? row.name : t('Mehmon')}</span>
        {row.user_id && (
          <Badge tone="neutral">{t(ROLE_LABEL[row.role ?? 'student'] ?? row.role ?? '')}</Badge>
        )}
        <Badge tone="info">{t(KIND_LABEL[row.kind])}</Badge>
        <Badge tone={STATUS_TONE[row.status]}>{t(STATUS_LABEL[row.status])}</Badge>
        <span className="ml-auto whitespace-nowrap text-xs text-keleshek-muted">{fmtDate(row.created_at)}</span>
      </div>

      <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-keleshek-ink">{row.message}</p>
      {row.page_path && (
        <p className="mt-2 font-mono text-[12px] text-keleshek-muted">{row.page_path}</p>
      )}

      <div className="mt-4 grid gap-3 sm:grid-cols-[190px_minmax(0,1fr)]">
        <Select
          value={status}
          onChange={v => setStatus(v as FeedbackStatus)}
          options={STATUSES.map(s => ({ value: s, label: t(STATUS_LABEL[s]) }))}
        />
        <TextArea
          value={reply}
          onChange={setReply}
          rows={2}
          placeholder={t('Javob (ixtiyoriy) — foydalanuvchiga bildirishnoma orqali ham boradi')}
        />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <Button size="sm" icon={Save} busy={busy} disabled={!dirty} onClick={() => onSave(status, reply)}>
          {t('Saqlash')}
        </Button>
        {!dirty && row.admin_reply && (
          <span className="text-xs text-keleshek-muted">
            {t('Javob berilgan:')} {fmtDate(row.replied_at)}
          </span>
        )}
      </div>
    </article>
  );
}
