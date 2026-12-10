import { useState } from 'react';
import { BadgeCheck, Download, ExternalLink, RefreshCw, ShieldX, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useT } from '../../i18n/hooks';
import {
  downloadCsv,
  listTeacherProfiles,
  setTeacherVerified,
  type AdminAccess,
  type TeacherProfileRow,
} from '../../lib/adminApi';
import { ROUTES } from '../../config/routes';
import {
  Badge,
  Button,
  DataTable,
  Field,
  fmtDate,
  fmtMoney,
  fmtRating,
  Modal,
  Note,
  Rows,
  SearchBox,
  SectionCard,
  Select,
  shortId,
  TextArea,
  useAction,
  useAdminLoad,
} from './ui';

type VerifyTarget = { row: TeacherProfileRow; next: boolean } | null;

export function TeachersSection({ access }: { access: AdminAccess }) {
  const t = useT();
  const [verified, setVerified] = useState('');
  const [q, setQ] = useState('');
  const [target, setTarget] = useState<VerifyTarget>(null);
  const [note, setNote] = useState('');
  const action = useAction();

  const list = useAdminLoad(
    () => listTeacherProfiles({ verified: verified === '' ? null : verified === '1' }),
    [verified]
  );

  const rows = (list.data ?? []).filter(r => {
    const needle = q.trim().toLowerCase();
    if (!needle) return true;
    return [r.profile?.full_name, r.headline, r.specialty, r.university, r.position]
      .filter(Boolean)
      .some(v => String(v).toLowerCase().includes(needle));
  });

  const unverified = (list.data ?? []).filter(r => !r.is_verified).length;

  async function submit() {
    if (!target) return;
    const ok = await action.run(
      'verify',
      () => setTeacherVerified(target.row.user_id, target.next, note.trim() || null),
      target.next ? t('Oʻqituvchi tasdiqlandi — profil eʼlon qilindi.') : t('Tasdiq bekor qilindi.')
    );
    if (ok) {
      setTarget(null);
      setNote('');
      list.reload();
    }
  }

  return (
    <div className="space-y-5">
      {action.notice && <Note tone={action.notice.tone === 'good' ? 'good' : 'error'}>{action.notice.text}</Note>}

      {unverified > 0 && (
        <Note tone="warn">
          {t('{n} ta oʻqituvchi profili hali tasdiqlanmagan. Tasdiqlanmagan profil ommaviy roʻyxatda “tekshiruv kutilmoqda” belgisi bilan chiqadi.', { n: unverified })}
        </Note>
      )}

      <SectionCard
        title={t('Oʻqituvchilar va mutaxassislar')}
        description={t('teacher_profiles — tajriba, daraja va tasdiq holati. Kurslarning oʻzi «Kurslar» boʻlimida boshqariladi.')}
        actions={
          <>
            <Button size="sm" variant="ghost" icon={RefreshCw} onClick={list.reload} busy={list.loading || list.reloading}>
              {t('Yangilash')}
            </Button>
            <Button
              size="sm"
              variant="soft"
              icon={Download}
              disabled={!access.can.export || !rows.length}
              onClick={() =>
                downloadCsv(
                  'keleshek-teachers.csv',
                  rows.map(r => ({
                    id: r.user_id,
                    ism: r.profile?.full_name ?? '',
                    lavozim: r.position ?? '',
                    universitet: r.university ?? '',
                    yo_nalish: r.specialty ?? '',
                    tajriba_yil: r.experience_years ?? 0,
                    reyting: r.rating,
                    sharhlar: r.review_count,
                    soat_narxi: r.hourly_rate ?? '',
                    holat: r.available ? 'band_emas' : 'band',
                    tasdiq: r.is_verified ? 'tasdiqlangan' : 'kutilmoqda',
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
          <SearchBox value={q} onChange={setQ} placeholder={t('Ism, yoʻnalish yoki lavozim')} />
          <Select
            className="w-52"
            value={verified}
            onChange={setVerified}
            placeholder={t('Tasdiq holati — barchasi')}
            options={[
              { value: '1', label: t('Tasdiqlangan') },
              { value: '0', label: t('Tasdiqlanmagan') },
            ]}
          />
        </div>

        {list.loading ? (
          <Rows count={5} />
        ) : list.error ? (
          <Note tone="error">{t('Profillar yuklanmadi:')} {list.error}</Note>
        ) : (
          <DataTable
            rows={rows}
            keyOf={r => r.user_id}
            empty={t('Bu shartda oʻqituvchi topilmadi.')}
            columns={[
              {
                key: 'name',
                label: t('Mutaxassis'),
                render: r => (
                  <div className="min-w-[190px]">
                    <p className="font-semibold text-keleshek-ink">{r.profile?.full_name || shortId(r.user_id)}</p>
                    <p className="text-xs text-keleshek-muted">{r.headline || t('Sarlavha kiritilmagan')}</p>
                  </div>
                ),
              },
              { key: 'spec', label: t('Yoʻnalish'), render: r => <span className="text-keleshek-muted">{r.specialty || '—'}</span> },
              { key: 'exp', label: t('Tajriba'), render: r => <span className="tabular-nums">{t('{n} yil', { n: r.experience_years ?? 0 })}</span> },
              {
                key: 'rating',
                label: t('Reyting'),
                render: r => (
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Star size={13} className="text-amber-500" />
                    {fmtRating(r.rating, r.review_count)}
                  </span>
                ),
              },
              {
                key: 'rate',
                label: t('Soat narxi'),
                render: r => <span className="tabular-nums text-keleshek-muted">{r.hourly_rate ? fmtMoney(r.hourly_rate) : '—'}</span>,
              },
              {
                key: 'available',
                label: t('Holat'),
                render: r => (r.available ? <Badge tone="good">{t('band emas')}</Badge> : <Badge>{t('band')}</Badge>),
              },
              {
                key: 'verified',
                label: t('Tasdiq'),
                render: r => (r.is_verified ? <Badge tone="good">{t('tasdiqlangan')}</Badge> : <Badge tone="warn">{t('kutilmoqda')}</Badge>),
              },
              { key: 'updated', label: t('Yangilangan'), render: r => <span className="whitespace-nowrap text-xs text-keleshek-muted">{fmtDate(r.updated_at)}</span> },
              {
                key: 'actions',
                label: '',
                className: 'text-right',
                render: r => (
                  <div className="flex items-center justify-end gap-2">
                    <Link
                      to={ROUTES.mentors}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-keleshek-purple-dark hover:underline"
                    >
                      {t('Ommaviy roʻyxat')}
                      <ExternalLink size={12} />
                    </Link>
                    {r.is_verified ? (
                      <Button
                        size="sm"
                        variant="danger"
                        icon={ShieldX}
                        disabled={!access.can.moderate_course}
                        onClick={() => {
                          setTarget({ row: r, next: false });
                          setNote('');
                        }}
                      >
                        {t('Tasdiqni olish')}
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="primary"
                        icon={BadgeCheck}
                        disabled={!access.can.moderate_course}
                        title={access.can.moderate_course ? undefined : t('Faqat moderatsiya huquqi bor admin')}
                        onClick={() => {
                          setTarget({ row: r, next: true });
                          setNote('');
                        }}
                      >
                        {t('Tasdiqlash')}
                      </Button>
                    )}
                  </div>
                ),
              },
            ]}
          />
        )}
      </SectionCard>

      {target && (
        <Modal
          open
          title={target.next ? t('Profilni tasdiqlash') : t('Tasdiqni bekor qilish')}
          onClose={() => setTarget(null)}
          footer={
            <>
              <Button variant="ghost" onClick={() => setTarget(null)}>
                {t('Bekor qilish')}
              </Button>
              <Button variant={target.next ? 'primary' : 'danger'} busy={action.busy === 'verify'} onClick={submit}>
                {target.next ? t('Tasdiqlash') : t('Bekor qilish')}
              </Button>
            </>
          }
        >
          <p className="text-sm text-keleshek-muted">
            {target.row.profile?.full_name || shortId(target.row.user_id)} — {target.row.headline || t('sarlavhasiz')}
          </p>
          <Field label={target.next ? t('Izoh (ixtiyoriy, foydalanuvchiga bildirishnoma boʻladi)') : t('Sabab (majburiy emas, lekin tavsiya etiladi)')}>
            <TextArea
              value={note}
              onChange={setNote}
              rows={3}
              placeholder={target.next ? t('Masalan: diplom va tajriba hujjatlari tekshirildi') : t('Masalan: hujjat muddati tugagan')}
            />
          </Field>
          <Note tone="info">
            {t('Tasdiq natijasi faqat')} <code>teacher_profiles.is_verified</code>{' '}
            {t('ustuniga yoziladi va foydalanuvchiga xabar beriladi; jurnal')} <code>activity_logs</code>
            {t('ga tushadi.')}
          </Note>
        </Modal>
      )}
    </div>
  );
}
