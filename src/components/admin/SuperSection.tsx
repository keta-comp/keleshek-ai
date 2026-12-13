/**
 * Super-admin bo'limi.
 *
 * Panelning qolgan qismini oddiy admin ham ko'radi; bu yerda faqat
 * super_admin huquqi kerak bo'lgan ishlar yig'ilgan: kimda qaysi rol bor,
 * rol berish/olish va huquqlarning haqiqiy (serverdan olingan) xaritasi.
 *
 * Hech qanday tugma huquq bermaydi — har bir yozuv bazada
 * `require_admin('role_manage')` / `guard_user_roles()` orqali tekshiriladi,
 * shuning uchun bu sahifa ochiq bo'lsa ham boshqa hisob biror narsa qila
 * olmaydi.
 */
import { useEffect, useMemo, useState } from 'react';
import { RefreshCw, ShieldCheck, UserCog, UsersRound } from 'lucide-react';
import { useT } from '../../i18n/hooks';
import { useAuthStore } from '../../stores/authStore';
import {
  listActivity,
  listProfilesByIds,
  listRoleHolders,
  listUsers,
  setUserRole,
  type ActivityRow,
  type AdminAccess,
  type UserRow,
} from '../../lib/adminApi';
import {
  Badge,
  Button,
  ConfirmPanel,
  DataTable,
  Field,
  Note,
  Rows,
  SearchBox,
  SectionCard,
  Select,
  Toolbar,
  fmtDate,
  shortId,
  useAction,
  useAdminLoad,
} from './ui';

/** `admin_can()` ro'yxati — yangi amal qo'shilsa, shu yerham qo'shiladi. */
const SCOPES: { action: string; label: string; adminHas: boolean }[] = [
  { action: 'view', label: 'Panelni koʻrish', adminHas: true },
  { action: 'moderate_course', label: 'Kurs moderatsiyasi', adminHas: true },
  { action: 'catalog_write', label: 'Katalog yozuvi', adminHas: true },
  { action: 'question_write', label: 'Test savollari', adminHas: true },
  { action: 'category_write', label: 'Kategoriyalar', adminHas: true },
  { action: 'review_moderate', label: 'Sharh moderatsiyasi', adminHas: true },
  { action: 'announce', label: 'Eʼlon yuborish', adminHas: true },
  { action: 'export', label: 'CSV eksport', adminHas: true },
  { action: 'user_activate', label: 'Hisobni bloklash/ochish', adminHas: false },
  { action: 'role_manage', label: 'Rol berish/olish', adminHas: false },
  { action: 'user_delete', label: 'Hisobni butunlay oʻchirish', adminHas: false },
  { action: 'payment_verify', label: 'Toʻlovni tasdiqlash', adminHas: false },
  { action: 'ai_settings', label: 'AI sozlamalari', adminHas: false },
  { action: 'settings_write', label: 'Platforma sozlamalari', adminHas: false },
  { action: 'owner_console', label: 'Owner konsoli (platforma egasi)', adminHas: false },
];

const ROLE_OPTIONS = ['student', 'parent', 'teacher', 'mentor', 'admin', 'super_admin'];

const ROLE_LABEL: Record<string, string> = {
  student: "O'quvchi",
  parent: 'Ota-ona',
  teacher: "O'qituvchi",
  mentor: 'Mentor',
  admin: 'Admin',
  super_admin: 'Super admin',
};

export default function SuperSection({
  access,
  onReloadAccess,
}: {
  access: AdminAccess;
  onReloadAccess?: () => void;
}) {
  const t = useT();
  const me = useAuthStore(state => state.user?.id ?? null);
  const [tick, setTick] = useState(0);

  const supers = useAdminLoad(() => listRoleHolders('super_admin'), [tick]);
  const admins = useAdminLoad(() => listRoleHolders('admin'), [tick]);

  const holders = useMemo(() => [...(supers.data ?? []), ...(admins.data ?? [])], [supers.data, admins.data]);

  /** `user_roles`da `profiles`ga tashqi kalit yo'q — ismlar alohida so'rov bilan. */
  const holderIds = useMemo(
    () => holders.flatMap(h => [h.user_id, h.granted_by ?? '']).filter(Boolean).join(','),
    [holders]
  );
  const people = useAdminLoad(() => listProfilesByIds(holderIds ? holderIds.split(',') : []), [holderIds]);
  const nameOf = useMemo(() => {
    const map = new Map((people.data ?? []).map(p => [p.id, p]));
    return (id: string | null) => (id ? map.get(id)?.full_name || shortId(id) : '—');
  }, [people.data]);

  const journal = useAdminLoad(async () => {
    const granted = await listActivity({ action: 'role_grant', limit: 25 });
    const revoked = await listActivity({ action: 'role_revoke', limit: 25 });
    const rows: ActivityRow[] = [...(granted.data ?? []), ...(revoked.data ?? [])]
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .slice(0, 25);
    return { data: rows, error: granted.error ?? revoked.error };
  }, [tick]);

  const action = useAction(() => setTick(x => x + 1));
  const [revoke, setRevoke] = useState<{ userId: string; role: 'admin' | 'super_admin'; name: string } | null>(null);

  const superCount = (supers.data ?? []).length;
  const lastSuper = (role: string) => role === 'super_admin' && superCount <= 1;

  const reload = () => {
    setTick(x => x + 1);
    onReloadAccess?.();
    void supers.reload();
    void admins.reload();
    void journal.reload();
  };

  return (
    <div className="space-y-5">
      <Note tone="info">
        {t('Bu boʻlim faqat super_admin uchun. Sahifaning ochiq boʻlishi huquq bermaydi: har bir yozuv bazada')}{' '}
        <code className="text-xs">require_admin('role_manage')</code> {t('va')} <code className="text-xs">guard_user_roles()</code>{' '}
        {t('bilan tekshiriladi.')}
      </Note>

      {superCount === 0 && (
        <Note tone="error">
          <p className="font-bold">{t('Hozir birorta hisobda super_admin roli yoʻq.')}</p>
          <p className="mt-1">
            {t('Bu rolni interfeysdan berib boʻlmaydi — uni faqat mavjud super_admin yoki bazaga toʻgʻridan-toʻgʻri SQL yozuv orqali oʻrnatish mumkin. Bir marta: Supabase dashboard → SQL editor (service_role sifatida) va:')}
          </p>
          <pre className="mt-2 overflow-x-auto rounded-xl bg-gray-950 p-3 text-xs text-gray-100">{`insert into public.user_roles (user_id, role)
values ('<auth.users id>', 'super_admin')
on conflict do nothing;`}</pre>
          <p className="mt-2">
            {t('Keyin shu hisob bilan qayta kiring — panel “Super admin” belgisi bilan ochiladi.')}
          </p>
        </Note>
      )}

      <Toolbar>
        <Button size="sm" variant="ghost" icon={RefreshCw} onClick={reload} busy={supers.loading || admins.loading}>
          {t('Yangilash')}
        </Button>
        <Badge tone={access.isSuper ? 'info' : 'warn'}>
          {access.isSuper ? t('Sizda: super_admin') : t('Sizda: faqat admin')}
        </Badge>
      </Toolbar>

      {action.notice && <Note tone={action.notice.tone === 'good' ? 'good' : 'error'}>{action.notice.text}</Note>}

      <SectionCard
        title={t('Huquqlar xaritasi')}
        description={t('USTUNLAR BAZADAN OLINADI — `admin_can()` har bir amal uchun alohida javob beradi, shuning uchun bu jadval sizning hisobingizdagi haqiqiy holatni koʻrsatadi.')}
      >
        <DataTable
          loading={supers.loading && !supers.data}
          rows={SCOPES}
          keyOf={s => s.action}
          empty={t('Roʻyxat boʻsh.')}
          columns={[
            { key: 'label', label: t('Amal'), render: s => <span className="font-semibold">{t(s.label)}</span> },
            {
              key: 'admin',
              label: t('Admin'),
              render: s => <Badge tone={s.adminHas ? 'good' : 'neutral'}>{s.adminHas ? t('Mavjud') : t('Yoʻq')}</Badge>,
            },
            { key: 'super', label: t('Super admin'), render: () => <Badge tone="good">{t('Mavjud')}</Badge> },
            {
              key: 'me',
              label: t('Sizda'),
              render: s => (
                <Badge tone={access.can[s.action as keyof typeof access.can] ? 'good' : 'neutral'}>
                  {access.can[s.action as keyof typeof access.can] ? t('Ruxsat berilgan') : t('Rad etiladi')}
                </Badge>
              ),
            },
          ]}
        />
      </SectionCard>

      <SectionCard
        title={t('Kimda admin huquqi bor')}
        description={t('Haqiqiy manba — `user_roles` jadvali (`profiles.role` faqat uning aksidir).')}
        actions={
          <Button size="sm" variant="soft" icon={UsersRound} onClick={reload}>
            {t('Qayta oʻqish')}
          </Button>
        }
      >
        {supers.loading && !supers.data ? (
          <Rows count={3} />
        ) : (supers.error ?? admins.error) ? (
          <Note tone="error">{t('Rol yozuvlari oʻqilmadi:') + ' ' + (supers.error ?? admins.error)}</Note>
        ) : (
          <DataTable
            rows={holders}
            keyOf={h => `${h.role}:${h.user_id}`}
            empty={t('Hali birorta hisobga admin roli berilmagan.')}
            columns={[
              {
                key: 'who',
                label: t('Hisob'),
                render: h => (
                  <div>
                    <p className="font-semibold">{nameOf(h.user_id)}</p>
                    <p className="text-xs text-keleshek-muted">{shortId(h.user_id)}</p>
                  </div>
                ),
              },
              {
                key: 'role',
                label: t('Rol'),
                render: h => (
                  <Badge tone={h.role === 'super_admin' ? 'bad' : 'warn'}>
                    {t(ROLE_LABEL[h.role] ?? h.role)}
                  </Badge>
                ),
              },
              { key: 'by', label: t('Bergan'), render: h => <span className="text-sm">{nameOf(h.granted_by)}</span> },
              { key: 'at', label: t('Sanasi'), render: h => <span className="text-sm">{fmtDate(h.granted_at)}</span> },
              {
                key: 'state',
                label: t('Holat'),
                render: h => {
                  const p = (people.data ?? []).find(x => x.id === h.user_id);
                  return <Badge tone={p && p.is_active === false ? 'bad' : 'good'}>{p && p.is_active === false ? t('Bloklangan') : t('Faol')}</Badge>;
                },
              },
              {
                key: 'act',
                label: t('Amal'),
                render: h => {
                  const mine = h.user_id === me;
                  const blocked = lastSuper(h.role) || mine;
                  const reason = mine
                    ? t('Oʻz rolingizni oʻchira olmaysiz — bu self-privilege-lockoutdan saqlaydi.')
                    : lastSuper(h.role)
                      ? t('Yagona super admin rolini olib boʻlmaydi: keyin hech kim qaytara olmaydi.')
                      : '';
                  return (
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={ShieldCheck}
                      disabled={blocked}
                      title={reason || t('Rolni olish')}
                      onClick={() =>
                        setRevoke({
                          userId: h.user_id,
                          role: h.role as 'admin' | 'super_admin',
                          name: nameOf(h.user_id),
                        })
                      }
                    >
                      {t('Rolni olish')}
                    </Button>
                  );
                },
              },
            ]}
          />
        )}
      </SectionCard>

      <GrantCard busy={action.busy === 'grant'} onDone={reload} />

      {revoke && (
        <ConfirmPanel
          title={t('Rolni olish')}
          description={t(
            '{name} hisobidan “{role}” roli olinadi. Yozish huquqlari darhol qaytadi — amalni keyin faqat boshqa super_admin qaytara oladi.',
            { name: revoke.name, role: t(ROLE_LABEL[revoke.role]) }
          )}
          word={revoke.role === 'super_admin' ? 'super_admin' : undefined}
          busy={action.busy === 'revoke'}
          confirmLabel={t('Rolini olish')}
          onConfirm={() =>
            void action
              .run(
                'revoke',
                () => setUserRole(revoke.userId, revoke.role, false),
                t('Rol olindi: {name}.', { name: revoke.name })
              )
              .then(ok => {
                if (ok) setRevoke(null);
              })
          }
          onCancel={() => setRevoke(null)}
        />
      )}

      <SectionCard title={t('Rol jurnali')} description={t("`admin_set_user_role()` har amalni `activity_logs`ga yozadi — kim, kimga, qachon.")}>
        {journal.loading && !journal.data ? (
          <Rows count={3} />
        ) : journal.error ? (
          <Note tone="error">{t('Jurnal oʻqilmadi:') + ' ' + journal.error}</Note>
        ) : (
          <DataTable
            rows={journal.data ?? []}
            keyOf={r => String(r.id)}
            empty={t('Hali rol berilmagan yoki olinmagan.')}
            columns={[
              {
                key: 'what',
                label: t('Oʻzgarish'),
                render: r => (
                  <Badge tone={r.action === 'role_grant' ? 'good' : 'warn'}>
                    {r.action === 'role_grant' ? t('Berildi') : t('Olindi')}
                  </Badge>
                ),
              },
              {
                key: 'role',
                label: t('Rol'),
                render: r => (
                  <span className="text-sm font-semibold">
                    {t(ROLE_LABEL[String(r.metadata?.role ?? '')] ?? String(r.metadata?.role ?? '—'))}
                  </span>
                ),
              },
              {
                key: 'actor',
                label: t('Kim'),
                render: r => (
                  <span className="text-sm">
                    {r.actor?.full_name ?? (r.actor_id ? shortId(r.actor_id) : t('tizim'))}
                  </span>
                ),
              },
              { key: 'target', label: t('Kimga'), render: r => <span className="text-sm">{shortId(r.entity_id ?? '')}</span> },
              { key: 'at', label: t('Sanasi'), render: r => <span className="text-sm">{fmtDate(r.created_at)}</span> },
            ]}
          />
        )}
      </SectionCard>
    </div>
  );
}

/** Qidiruv bo'yicha hisob topib, rol berish/adil qilish. */
function GrantCard({ busy, onDone }: { busy: boolean; onDone: () => void }) {
  const t = useT();
  const [q, setQ] = useState('');
  const [role, setRole] = useState('admin');
  const [selected, setSelected] = useState<UserRow | null>(null);
  const action = useAction(onDone);

  const found = useAdminLoad(() => listUsers({ q: q || undefined, limit: 8 }), [q]);

  useEffect(() => {
    if (selected && !(found.data ?? []).some(u => u.id === selected.id)) setSelected(null);
  }, [found.data, selected]);

  return (
    <SectionCard
      title={t('Rol berish')}
      description={t('Hisobni ism, shahar yoki viloyat boʻyicha toping — email roʻyxatda koʻrsatilmaydi (`profiles`da yoʻq).')}
    >
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_240px]">
        <div className="space-y-3">
          <SearchBox value={q} onChange={setQ} placeholder={t('Ism, shahar yoki viloyat...')} />
          {found.loading && !found.data ? (
            <Rows count={2} />
          ) : found.error ? (
            <Note tone="error">{found.error}</Note>
          ) : (
            <DataTable
              rows={found.data ?? []}
              keyOf={u => u.id}
              empty={q ? t('Mos hisob topilmadi.') : t('Izoh yozing — roʻyxat qidiruv bilan ochiladi.')}
              columns={[
                {
                  key: 'name',
                  label: t('Hisob'),
                  render: u => (
                    <button
                      type="button"
                      onClick={() => setSelected(u)}
                      className={`text-left text-sm font-semibold transition ${
                        selected?.id === u.id ? 'text-keleshek-purple-dark' : 'hover:text-keleshek-purple-dark'
                      }`}
                    >
                      {u.full_name || shortId(u.id)}
                    </button>
                  ),
                },
                {
                  key: 'role',
                  label: t('Hozirgi rol'),
                  render: u => <Badge tone="neutral">{t(ROLE_LABEL[u.role ?? ''] ?? u.role ?? '—')}</Badge>,
                },
                { key: 'city', label: t('Shahar'), render: u => <span className="text-sm">{u.city ?? '—'}</span> },
                { key: 'at', label: t("Ro'yxatdan"), render: u => <span className="text-sm">{fmtDate(u.created_at)}</span> },
              ]}
            />
          )}
        </div>
        <div className="space-y-3">
          <Field label={t('Beriladigan rol')}>
            <Select
              value={role}
              onChange={setRole}
              options={ROLE_OPTIONS.map(r => ({ value: r, label: t(ROLE_LABEL[r]) }))}
            />
          </Field>
          <Button
            icon={UserCog}
            busy={busy}
            disabled={!selected}
            onClick={() =>
              void action.run(
                'grant',
                () => setUserRole(selected!.id, role, true),
                selected
                  ? t('{name} uchun rol: {role}', {
                      name: selected.full_name || shortId(selected.id),
                      role: t(ROLE_LABEL[role] ?? role),
                    })
                  : undefined
              )
            }
          >
            {t('Rolni qoʻllash')}
          </Button>
          {!selected && <p className="text-xs text-keleshek-muted">{t('Avval roʻyxatdan bir hisobni tanlang.')}</p>}
          {action.notice && <Note tone={action.notice.tone === 'good' ? 'good' : 'error'}>{action.notice.text}</Note>}
          <Note tone="warn">
            {t('Super_admin rolini berish — platformadagi eng katta huquq: hisob bloklash, toʻlovlarni tasdiqlash va boshqa adminlarni oʻchirish shu roldan keyin ochiladi.')}
          </Note>
        </div>
      </div>
    </SectionCard>
  );
}
