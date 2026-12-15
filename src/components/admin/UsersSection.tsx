import { useEffect, useMemo, useState } from 'react';
import { Download, Eye, RefreshCw, ShieldOff, ShieldCheck, Trash2, UserCog } from 'lucide-react';
import { useT, type TFn } from '../../i18n/hooks';
import {
  deleteUser,
  downloadCsv,
  fetchUserEmails,
  fetchUserOverview,
  listRoles,
  listUsers,
  setUserActive,
  setUserRole,
  type AdminAccess,
  type UserOverview,
  type UserRow,
} from '../../lib/adminApi';
import { formatGrade } from '../../config/locality';
import {
  Badge,
  Button,
  ConfirmPanel,
  DataTable,
  Drawer,
  Field,
  IconButton,
  LoadFailed,
  Modal,
  Note,
  Pager,
  Rows,
  SearchBox,
  SectionCard,
  Select,
  TextArea,
  Toggle,
  Toolbar,
  fmtDate,
  fmtNum,
  shortId,
  useAction,
  useAdminLoad,
  ACTION_FAILED,
  logFailure,
} from './ui';

const ROLES = ['student', 'teacher', 'mentor', 'parent', 'admin', 'super_admin'];
const ROLE_LABEL: Record<string, string> = {
  student: "O'quvchi",
  teacher: "O'qituvchi",
  mentor: 'Mentor',
  parent: "Ota-ona",
  admin: 'Admin',
  super_admin: 'Super admin',
};
const PAGE = 25;

type PendingConfirm =
  | { kind: 'block'; row: UserRow }
  | { kind: 'unblock'; row: UserRow }
  | { kind: 'delete'; row: UserRow }
  | null;

function roleTone(role: string | null) {
  if (role === 'super_admin') return 'bad' as const;
  if (role === 'admin') return 'warn' as const;
  if (role === 'teacher' || role === 'mentor') return 'info' as const;
  return 'neutral' as const;
}

// Mutatsiya xatosi interfeysga chiqmaydi: sabab konsolga, koʻrsatiladigan matn ACTION_FAILED.
function act(t: TFn, action: Pick<ReturnType<typeof useAction>, 'setNotice'>, scope: string, task: () => Promise<{ error: string | null }>) {
  return async () => {
    const res = await task();
    if (!res.error) return res;
    logFailure(scope, res.error);
    action.setNotice({ tone: 'error', text: t(ACTION_FAILED) });
    return { error: t(ACTION_FAILED) };
  };
}

export function UsersSection({ access, mode }: { access: AdminAccess; mode: 'students' | 'all' }) {
  const t = useT();
  const [role, setRole] = useState(mode === 'students' ? 'student' : '');
  const [q, setQ] = useState('');
  const [search, setSearch] = useState('');
  const [blockedOnly, setBlockedOnly] = useState(false);
  const [importedOnly, setImportedOnly] = useState(false);
  const [from, setFrom] = useState(0);
  const [emails, setEmails] = useState<Record<string, string>>({});
  const [detail, setDetail] = useState<string | null>(null);
  const [roleFor, setRoleFor] = useState<UserRow | null>(null);
  const [confirm, setConfirm] = useState<PendingConfirm>(null);
  const [reason, setReason] = useState('');
  const action = useAction();

  // Qidiruv debounced: har bir tuşmada so'rov ketmasin.
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(q.trim());
      setFrom(0);
    }, 350);
    return () => clearTimeout(timer);
  }, [q]);

  const list = useAdminLoad(
    () => listUsers({ role: role || undefined, q: search || undefined, from, limit: PAGE, blocked: blockedOnly || undefined, importedOnly: importedOnly || undefined }),
    [role, search, from, blockedOnly, importedOnly]
  );

  useEffect(() => {
    const ids = (list.data ?? []).map(r => r.id);
    if (!ids.length || !access.can.view) return;
    void fetchUserEmails(ids).then(setEmails);
  }, [list.data, access.can.view]);

  const rows = useMemo(() => (list.data ?? []).map(r => ({ ...r, email: emails[r.id] })), [list.data, emails]);

  const total = rows.length;
  const headline = mode === 'students' ? "O'quvchilar" : 'Barcha hisoblar';

  async function runConfirm() {
    if (!confirm) return;
    if (confirm.kind === 'delete') {
      const ok = await action.run(`del:${confirm.row.id}`, act(t, action, 'user.delete', () => deleteUser(confirm.row.id)), t('Hisob oʻchirildi.'));
      if (ok) {
        setConfirm(null);
        list.reload();
      }
      return;
    }
    const active = confirm.kind === 'unblock';
    const ok = await action.run(
      `act:${confirm.row.id}`,
      act(t, action, 'user.activate', () => setUserActive(confirm.row.id, active, active ? null : reason.trim() || null)),
      active ? t('Hisob qayta yoqildi.') : t('Hisob bloklandi — foydalanuvchiga xabar yuborildi.')
    );
    if (ok) {
      setConfirm(null);
      setReason('');
      list.reload();
    }
  }

  return (
    <div className="space-y-5">
      {action.notice && <Note tone={action.notice.tone === 'good' ? 'good' : 'error'}>{action.notice.text}</Note>}

      <SectionCard
        title={t(headline)}
        description={t('Hisob holati, roli va maʼlumotlari. Har bir amal server tomonida tekshiriladi.')}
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
              title={access.can.export ? undefined : t('Eksport faqat super admin uchun')}
              onClick={() =>
                downloadCsv(
                  `keleshek-${mode}-${from + 1}.csv`,
                  rows.map(r => ({
                    id: r.id,
                    ism: r.full_name ?? '',
                    email: r.email ?? '',
                    rol: r.role ?? '',
                    hudud: r.region ?? '',
                    shahar: r.city ?? '',
                    sinf: formatGrade(r.grade),
                    onboarding: r.onboarding_completed ? 'yakunlangan' : 'jarayonda',
                    holat: r.is_active ? 'faol' : 'bloklangan',
                    import: r.import_batch ?? '',
                    guruh: r.cohort_group ?? '',
                    maktab: r.school ?? '',
                    qoshilgan: r.created_at,
                  }))
                )
              }
            >
              CSV
            </Button>
          </>
        }
      >
        <Toolbar>
          <SearchBox value={q} onChange={setQ} placeholder={t('Ism, shahar yoki hudud boʻyicha')} />
          {mode === 'all' && (
            <Select
              className="w-44"
              value={role}
              onChange={v => {
                setRole(v);
                setFrom(0);
              }}
              placeholder={t('Barcha rollar')}
              options={ROLES.map(r => ({ value: r, label: t(ROLE_LABEL[r]) }))}
            />
          )}
          <Toggle checked={blockedOnly} onChange={v => { setBlockedOnly(v); setFrom(0); }} label={t('Faqat bloklangan')} disabled={!access.can.view} />
          <Toggle checked={importedOnly} onChange={v => { setImportedOnly(v); setFrom(0); }} label={t('Faqat guruh importi')} disabled={!access.can.view} />
        </Toolbar>

        {list.loading ? (
          <Rows count={6} />
        ) : list.error ? (
          <LoadFailed what={t('Hisoblar')} />
        ) : (
          <>
            <DataTable
              rows={rows}
              keyOf={r => r.id}
              onRowClick={row => setDetail(row.id)}
              empty={search || blockedOnly || importedOnly || role ? t('Shartga mos hisob yoʻq.') : t('Hali birorta hisob roʻyxatdan oʻtmagan.')}
              columns={[
                {
                  key: 'name',
                  label: t('Foydalanuvchi'),
                  render: r => (
                    <div className="min-w-[180px]">
                      <p className="font-semibold text-keleshek-ink">{r.full_name || t('Ism kiritilmagan')}</p>
                      <div className="flex flex-wrap items-center gap-1.5 text-xs text-keleshek-muted">
                        <span>{r.email ?? t('email yashirin')}</span>
                        {r.import_batch && (
                          <Badge tone="info">
                            {r.import_batch.startsWith('birlashtirilgan')
                              ? t('roʻyxat bilan birlashtirilgan')
                              : r.import_batch.startsWith('maktab')
                                ? t('maktab importi')
                                : t('guruh importi')}
                          </Badge>
                        )}
                        {r.school && <Badge tone="neutral">{r.school}</Badge>}
                        {r.cohort_group && <Badge tone="neutral">{t('guruh')} {r.cohort_group}</Badge>}
                      </div>
                    </div>
                  ),
                },
                { key: 'role', label: t('Rol'), render: r => <Badge tone={roleTone(r.role)}>{t(ROLE_LABEL[r.role ?? ''] ?? r.role ?? '—')}</Badge> },
                { key: 'place', label: t('Joylashuv'), render: r => <span className="text-keleshek-muted">{[r.city, r.region].filter(Boolean).join(', ') || '—'}</span> },
                { key: 'grade', label: t('Sinf'), render: r => <span className="text-keleshek-muted">{formatGrade(r.grade) || '—'}</span> },
                {
                  key: 'onboarding',
                  label: t('Onboarding'),
                  render: r => (r.onboarding_completed ? <Badge tone="good">{t('yakunlangan')}</Badge> : <Badge tone="neutral">{t('toʻldirilmagan')}</Badge>),
                },
                { key: 'created', label: t('Qoʻshilgan'), render: r => <span className="whitespace-nowrap text-keleshek-muted">{fmtDate(r.created_at)}</span> },
                {
                  key: 'status',
                  label: t('Holat'),
                  render: r => (r.is_active ? <Badge tone="good">{t('faol')}</Badge> : <Badge tone="bad">{t('bloklangan')}</Badge>),
                },
                {
                  key: 'actions',
                  label: t('Amallar'),
                  className: 'text-right',
                  render: r => (
                    <div className="flex justify-end gap-1.5">
                      <IconButton icon={Eye} label={t('Batafsil')} onClick={() => setDetail(r.id)} />
                      <IconButton
                        icon={UserCog}
                        label={t('Rolni boshqarish')}
                        onClick={() => setRoleFor(r)}
                        disabled={!access.can.role_manage}
                      />
                      {r.is_active ? (
                        <IconButton
                          icon={ShieldOff}
                          label={t('Bloklash')}
                          tone="danger"
                          onClick={() => {
                            setConfirm({ kind: 'block', row: r });
                            setReason('');
                          }}
                          disabled={!access.can.user_activate}
                        />
                      ) : (
                        <IconButton
                          icon={ShieldCheck}
                          label={t('Qayta yoqish')}
                          tone="success"
                          onClick={() => setConfirm({ kind: 'unblock', row: r })}
                          disabled={!access.can.user_activate}
                        />
                      )}
                      <IconButton
                        icon={Trash2}
                        label={t('Oʻchirish')}
                        tone="danger"
                        onClick={() => setConfirm({ kind: 'delete', row: r })}
                        disabled={!access.can.user_delete}
                      />
                    </div>
                  ),
                },
              ]}
            />
            <Pager
              from={from}
              pageSize={PAGE}
              loaded={total}
              onPrev={() => setFrom(v => Math.max(0, v - PAGE))}
              onNext={() => setFrom(v => v + PAGE)}
            />
          </>
        )}
      </SectionCard>

      <Note tone="info">
        <p>
          {t('Bloklangan hisob ilova darajasida toʻxtatiladi: ommaviy roʻyxatdan chiqadi va moderatsiya/imtiyon amallarida tekshiriladi. Kirishni toʻliq bloklash tashqi kirish xizmati orqali qilinadi.')}
        </p>
      </Note>

      {detail && <UserDrawer id={detail} onClose={() => setDetail(null)} access={access} onChanged={list.reload} emails={emails} />}
      {roleFor && <RoleModal row={roleFor} onClose={() => setRoleFor(null)} onDone={list.reload} />}
      {confirm && (
        <ConfirmPanel
          title={confirm.kind === 'delete' ? t('Hisobni butunlay oʻchirish') : confirm.kind === 'block' ? t('Hisobni bloklash') : t('Blokni olib tashlash')}
          description={
            confirm.kind === 'delete'
              ? t('{name} va unga bogʻliq barcha maʼlumotlar (test natijalari, kurslar, toʻlovlar) oʻchadi. Bu amalni qaytarib boʻlmaydi.', { name: confirm.row.full_name || t('Ushbu hisob') })
              : confirm.kind === 'block'
              ? t('{name} vaqtinchalik toʻxtatiladi. Foydalanuvchi sababni bildirishnoma orqali oladi.', { name: confirm.row.full_name || t('Ushbu hisob') })
              : t('{name} qayta faollashtiriladi va ommaviy roʻyxatga qaytadi.', { name: confirm.row.full_name || t('Ushbu hisob') })
          }
          word={confirm.kind === 'delete' ? confirm.row.full_name?.split(' ')[0] || t('OCHIRISH') : undefined}
          busy={action.busy?.startsWith(confirm.kind)}
          confirmLabel={confirm.kind === 'delete' ? t('Oʻchirish') : confirm.kind === 'block' ? t('Bloklash') : t('Yoqish')}
          onCancel={() => setConfirm(null)}
          onConfirm={runConfirm}
        >
          {confirm.kind === 'block' && (
            <Field label={t('Sabab (foydalanuvchaga xabar qilinadi)')}>
              <TextArea value={reason} onChange={setReason} rows={2} placeholder={t('Masalan: profil maʼlumotlari tekshirilmoqda')} />
            </Field>
          )}
        </ConfirmPanel>
      )}
    </div>
  );
}

function UserDrawer({
  id,
  onClose,
  access,
  onChanged,
  emails,
}: {
  id: string;
  onClose: () => void;
  access: AdminAccess;
  onChanged: () => void;
  emails: Record<string, string>;
}) {
  const t = useT();
  const state = useAdminLoad<UserOverview>(() => fetchUserOverview(id), [id]);
  const roles = useAdminLoad(() => listRoles(id), [id]);
  const action = useAction(() => {
    state.reload();
    roles.reload();
    onChanged();
  });
  const o = state.data;

  return (
    <Drawer open title={t('Hisob haqida')} onClose={onClose}>
      {action.notice && <Note tone={action.notice.tone === 'good' ? 'good' : 'error'}>{action.notice.text}</Note>}
      {state.loading || !o ? (
        state.error ? (
          <LoadFailed what={t('Hisob')} />
        ) : (
          <Rows count={5} />
        )
      ) : (
        <>
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h4 className="font-display text-xl font-bold text-keleshek-ink">{o.profile.full_name || t('Ism kiritilmagan')}</h4>
              <Badge tone={roleTone(o.profile.role)}>{t(ROLE_LABEL[o.profile.role ?? ''] ?? o.profile.role)}</Badge>
              {o.profile.is_active ? <Badge tone="good">{t('faol')}</Badge> : <Badge tone="bad">{t('bloklangan')}</Badge>}
            </div>
            <p className="text-sm text-keleshek-muted">{emails[id] ?? t('Email faqat admin soʻrovi bilan olinadi.')}</p>
            <p className="text-xs text-keleshek-muted">
              {fmtDate(o.profile.created_at)} · {o.profile.city || '—'} / {o.profile.region || '—'} · {formatGrade(o.profile.grade) || t('sinf —')} ·
              ID {o.profile.id.slice(0, 8)}
            </p>
            {!o.profile.is_active && o.profile.deactivation_reason && (
              <Note tone="warn">{t('Bloklash sababi:') + ' ' + o.profile.deactivation_reason}</Note>
            )}
            <div className="flex flex-wrap gap-2 pt-1">
              {o.profile.is_active ? (
                <Button
                  size="sm"
                  variant="danger"
                  icon={ShieldOff}
                  disabled={!access.can.user_activate}
                  busy={action.busy === 'block'}
                  onClick={() => void action.run('block', act(t, action, 'user.block', () => setUserActive(o.profile.id, false, 'Admin tekshiruvi')), t('Bloklandi.'))}
                >
                  {t('Bloklash')}
                </Button>
              ) : (
                <Button
                  size="sm"
                  variant="soft"
                  icon={ShieldCheck}
                  disabled={!access.can.user_activate}
                  busy={action.busy === 'unblock'}
                  onClick={() => void action.run('unblock', act(t, action, 'user.unblock', () => setUserActive(o.profile.id, true, null)), t('Qayta yoqildi.'))}
                >
                  {t('Yoqish')}
                </Button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {[
              { label: t('Kurs qaydnomalari'), value: fmtNum(o.enrollments.total), hint: t('{completed} yakun · {pct}%', { completed: o.enrollments.completed, pct: o.enrollments.avg_progress }) },
              { label: t('Darslar'), value: fmtNum(o.lessons_done), hint: t('yakunlangan') },
              { label: t('Test urinishi'), value: fmtNum(o.tests.attempts), hint: t('{n} yakunlangan', { n: o.tests.completed }) },
              { label: t("Yo'l xaritalari"), value: fmtNum(o.roadmaps.total), hint: t('{n} faol', { n: o.roadmaps.active }) },
              { label: t('Toʻlovlar'), value: fmtNum(o.payments.count), hint: t('{n} tasdiq', { n: o.payments.captured }) + (o.payments.test_any ? ' ' + t('· test belgisi bor') : '') },
              { label: t('AI soʻrovlari'), value: fmtNum(o.ai.calls), hint: t('{tokens} token · {errors} xato', { tokens: fmtNum(o.ai.tokens), errors: o.ai.errors }) },
            ].map(card => (
              <div key={card.label} className="clay-tint rounded-3xl p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-keleshek-muted">{card.label}</p>
                <p className="mt-1.5 font-display text-2xl font-extrabold text-keleshek-ink">{card.value}</p>
                <p className="mt-1 text-xs text-keleshek-muted">{card.hint}</p>
              </div>
            ))}
          </div>

          {o.teacher && (
            <div className="space-y-1.5 rounded-3xl border border-keleshek-border p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-keleshek-muted">{t('Oʻqituvchi profili')}</p>
              <p className="text-sm font-semibold text-keleshek-ink">{o.teacher.headline || t('Sarlavha yoʻq')}</p>
              <p className="text-sm text-keleshek-muted">
                {o.teacher.specialty || '—'} · {t('{n} yil tajriba', { n: o.teacher.experience_years ?? 0 })} ·{' '}
                {o.teacher.is_verified ? <Badge tone="good">{t('tasdiqlangan')}</Badge> : <Badge tone="warn">{t('tasdiqlanmagan')}</Badge>} ·{' '}
                {o.teacher.available ? t('band boʻlishga tayyor') : t('band')}
              </p>
            </div>
          )}

          {o.courses.total > 0 && (
            <p className="text-sm text-keleshek-muted">
              {t('Bu hisobda {total} kurs, shundan {published} tasi chop etilgan.', { total: o.courses.total, published: o.courses.published })}
            </p>
          )}

          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wide text-keleshek-muted">{t('Rollar')}</p>
            {roles.loading ? (
              <Rows count={2} />
            ) : (
              <div className="flex flex-wrap gap-2">
                {(roles.data ?? []).map(r => (
                  <Badge key={r.role} tone={roleTone(r.role)}>
                    {t(ROLE_LABEL[r.role] ?? r.role)} · {fmtDate(r.granted_at)}
                  </Badge>
                ))}
                {!roles.data?.length && <span className="text-sm text-keleshek-muted">{t('Rollar belgilanmagan.')}</span>}
              </div>
            )}
          </div>

          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wide text-keleshek-muted">{t('Soʻnggi faoliyat')}</p>
            {o.activity.length ? (
              <ul className="space-y-1.5 text-sm">
                {o.activity.map((a, i) => (
                  <li key={i} className="flex items-center justify-between gap-3 rounded-2xl bg-keleshek-surface px-3 py-2">
                    <span className="font-medium text-keleshek-ink">{t(a.action)}</span>
                    <span className="whitespace-nowrap text-xs text-keleshek-muted">{fmtDate(a.at)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-keleshek-muted">{t('Jurnalda yozuv yoʻq.')}</p>
            )}
          </div>
        </>
      )}
    </Drawer>
  );
}

function RoleModal({ row, onClose, onDone }: { row: UserRow; onClose: () => void; onDone: () => void }) {
  const t = useT();
  const current = useAdminLoad(() => listRoles(row.id), [row.id]);
  const action = useAction(() => {
    current.reload();
    onDone();
  });
  const [target, setTarget] = useState('student');
  const have = new Set((current.data ?? []).map(r => r.role));

  return (
    <Modal
      open
      wide={false}
      title={t('Rolni boshqarish — {name}', { name: row.full_name || shortId(row.id) })}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            {t('Yopish')}
          </Button>
          <Button
            icon={UserCog}
            busy={action.busy === 'grant'}
            onClick={() => void action.run('grant', act(t, action, 'role.grant', () => setUserRole(row.id, target, true)), t('Rol qoʻshildi: {role}', { role: target }))}
          >
            {t('Berish')}
          </Button>
          <Button
            variant="danger"
            busy={action.busy === 'revoke'}
            onClick={() => void action.run('revoke', act(t, action, 'role.revoke', () => setUserRole(row.id, target, false)), t('Rol olindi: {role}', { role: target }))}
          >
            {t('Olib tashlash')}
          </Button>
        </>
      }
    >
      {action.notice && <Note tone={action.notice.tone === 'good' ? 'good' : 'error'}>{action.notice.text}</Note>}
      <Note tone="warn">
        <p>{t('Oʻz hisobingizga rol bera olmaydi yoki ola olmaydi (server tekshiruvi), platformada yagona super admin qolib ketmasligi ham taʼminlangan.')}</p>
      </Note>
      <Field label={t('Rol')}>
        <Select value={target} onChange={setTarget} options={ROLES.map(r => ({ value: r, label: `${t(ROLE_LABEL[r])}${have.has(r) ? ` (${t('mavjud')})` : ''}` }))} />
      </Field>
      <p className="text-xs text-keleshek-muted">
        {t('Asosiy rol:')} <strong>{t(ROLE_LABEL[row.role ?? ''] ?? row.role)}</strong>.{' '}
        {t('Roʻyxatdagi rol amallari server tomonida ham himoyalan.')}
      </p>
    </Modal>
  );
}
