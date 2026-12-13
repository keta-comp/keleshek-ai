/**
 * Owner konsoli — platformani toʻliq boshqarish.
 *
 * Bu bo'lim `?tab=super`dan ham toraytirilgan: ochilishi uchun hisobda
 * `super_admin` roli bo'lishi SHART, ustiga `platform_settings`
 * ('owner_console_accounts') ro'yxati to'ldirilgan bo'lsa — faqat shu
 * hisoblar kira oladi (ro'yxat bo'sh bo'lsa hamma super_admin kiradi,
 * aks holda egani hech kim ichkara olmas edi).
 *
 * Nima qiladi: istalgan `public` jadvalini RLS'dan tashqarida o'qish,
 * ustunini yozish, qator qo'shish va o'chirish. Nima QILMAYDI: xom SQL
 * bajarish (buning uchun Supabase dashboard → SQL editor bor) va
 * `profiles`/`user_roles` qatorlarini o'chirish (hisob/rol tugmasiz
 * qolmasligi uchun bazada ham Bloklangan).
 *
 * Har bir yozuv `activity_logs`ga tushadi: kim, qaysi jadval, qaysi qator.
 */
import { useEffect, useMemo, useState } from 'react';
import { Database, Download, Pencil, Plus, RefreshCw, ShieldAlert, Trash2, UsersRound } from 'lucide-react';
import { useT } from '../../i18n/hooks';
import {
  fetchUserEmails,
  listProfilesByIds,
  listUsers,
  downloadCsv,
  type AdminAccess,
  type UserRow,
} from '../../lib/adminApi';
import {
  cellToText,
  ownerBrowse,
  ownerDeleteRow,
  ownerGetAccounts,
  ownerInsertRow,
  ownerSetAccounts,
  ownerSetField,
  ownerTables,
  rowIdOf,
  textToValue,
  type OwnerRow,
} from '../../lib/ownerApi';
import {
  Badge,
  Button,
  ConfirmPanel,
  DataTable,
  Field,
  IconButton,
  Modal,
  Note,
  Pager,
  Rows,
  SearchBox,
  SectionCard,
  Select,
  TextArea,
  TextInput,
  Toggle,
  Toolbar,
  fmtNum,
  shortId,
  useAction,
  useAdminLoad,
} from './ui';

const PAGE = 25;
const PROTECTED = ['profiles', 'user_roles'];

export default function OwnerSection({
  access,
  onReloadAccess,
}: {
  access: AdminAccess;
  onReloadAccess?: () => void;
}) {
  const t = useT();
  const [tick, setTick] = useState(0);

  if (!access.can.owner_console) {
    return (
      <div className="space-y-5">
        <Note tone="error">
          <p className="font-bold">{t('Bu konsol sizning hisobingiz uchun yopiq.')}</p>
          <p className="mt-1">
            {t('Kerak: 1) hisobda super_admin roli boʻlsin; 2) „owner_console_accounts“ roʻyxati boʻsh boʻlsin yoki sizning id shu yerda tursin. Roʻyxatni faqat kirish huquqi bor hisob oʻzgartira oladi.')}
          </p>
          <p className="mt-2">{t('Bazada tekshirish (SQL editor, service_role):')}</p>
          <pre className="mt-2 overflow-x-auto rounded-xl bg-gray-950 p-3 text-xs text-gray-100">{`select public.admin_can('owner_console');`}</pre>
        </Note>
        <Toolbar>
          <Button size="sm" variant="ghost" icon={RefreshCw} onClick={() => onReloadAccess?.()}>
            {t('Huquqni qayta tekshirish')}
          </Button>
        </Toolbar>
      </div>
    );
  }

  return <Console onReloadAccess={onReloadAccess} tick={tick} bump={() => setTick(x => x + 1)} />;
}

function Console({ tick, bump, onReloadAccess }: { tick: number; bump: () => void; onReloadAccess?: () => void }) {
  const t = useT();
  const [table, setTable] = useState<string | null>(null);
  const [tableQ, setTableQ] = useState('');
  const [q, setQ] = useState('');
  const [appliedQ, setAppliedQ] = useState('');
  const [order, setOrder] = useState<string | null>(null);
  const [desc, setDesc] = useState(false);
  const [offset, setOffset] = useState(0);
  const [editing, setEditing] = useState<{ row: OwnerRow } | null>(null);
  const [deleting, setDeleting] = useState<{ row: OwnerRow; id: string } | null>(null);
  const [inserting, setInserting] = useState(false);

  const tables = useAdminLoad(() => ownerTables(), [tick]);
  const list = useMemo(() => {
    const rows = tables.data ?? [];
    const needle = tableQ.trim().toLowerCase();
    return needle ? rows.filter(r => r.table.includes(needle)) : rows;
  }, [tables.data, tableQ]);

  const browse = useAdminLoad(
    () =>
      table
        ? ownerBrowse({ table, q: appliedQ, order, desc, limit: PAGE, offset })
        : Promise.resolve({ data: null, error: null }),
    [table, appliedQ, order, desc, offset, tick]
  );

  const action = useAction(bump);

  useEffect(() => {
    setOffset(0);
  }, [table, appliedQ, order, desc]);

  const rows = browse.data?.rows ?? [];
  const columns = browse.data?.columns ?? [];
  const pk = browse.data?.pk ?? null;

  const reload = () => {
    bump();
    void tables.reload();
    void browse.reload();
  };

  const exportCsv = () => {
    if (!rows.length) return;
    downloadCsv(`${table}-${Date.now()}.csv`, rows);
  };

  return (
    <div className="space-y-5">
      <Note tone="warn">
        <p className="font-bold">{t('Bu yerda yozilgan har bir oʻzgarish bekor qilinmaydi.')}</p>
        <p className="mt-1">
          {t('Oʻchirish tashqi kalitlar orqali boshqa yozuvlarni ham olib ketishi mumkin (cascade). Shuning uchun avval „Qatorlar“ sonini koʻrib, keyin yozing — interfeys sizga „ha, oʻchirin“ deb iltimos qilmaydi.')}
        </p>
      </Note>

      <div className="grid gap-5 xl:grid-cols-[320px_minmax(0,1fr)]">
        <SectionCard
          title={t('Jadvallar')}
          description={t('RLS’dan tashqarida oʻqiladigan public jadvallari — „rows“ soni bazadan olingan haqiqiy hisob.')}
          actions={
            <IconButton icon={RefreshCw} label={t('Yangilash')} onClick={reload} disabled={tables.loading} />
          }
        >
          <SearchBox value={tableQ} onChange={setTableQ} placeholder={t('Jadval nomi...')} />
          <div className="mt-3 max-h-[520px] space-y-1 overflow-y-auto pr-1">
            {tables.loading && !tables.data ? (
              <Rows count={6} />
            ) : tables.error ? (
              <Note tone="error">{t('Jadvallar oʻqilmadi:') + ' ' + tables.error}</Note>
            ) : !list.length ? (
              <p className="rounded-2xl bg-keleshek-surface px-4 py-6 text-center text-sm text-keleshek-muted">
                {t('Mos jadval topilmadi.')}
              </p>
            ) : (
              list.map(item => (
                <button
                  key={item.table}
                  type="button"
                  onClick={() => {
                    setTable(item.table);
                    setOrder(null);
                    setEditing(null);
                    setDeleting(null);
                    setInserting(false);
                  }}
                  className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm transition ${
                    table === item.table
                      ? 'bg-keleshek-purple text-white'
                      : 'bg-keleshek-surface/60 hover:bg-keleshek-purple-glow'
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <Database size={14} className="shrink-0" />
                    <span className="truncate font-semibold">{item.table}</span>
                    {PROTECTED.includes(item.table) && (
                      <span className={table === item.table ? 'text-xs' : 'text-xs text-keleshek-muted'}>
                        {t('himoyalangan')}
                      </span>
                    )}
                  </span>
                  <span className={`shrink-0 text-xs ${table === item.table ? 'text-white/85' : 'text-keleshek-muted'}`}>
                    {item.rows < 0 ? '—' : fmtNum(item.rows)}
                  </span>
                </button>
              ))
            )}
          </div>
        </SectionCard>

        <div className="min-w-0 space-y-4">
          {!table ? (
            <SectionCard title={t('Maʼlumotlar')}>
              <p className="text-sm text-keleshek-muted">{t('Chapdagi roʻyxatdan bir jadvalni tanlang.')}</p>
            </SectionCard>
          ) : (
            <SectionCard
              title={table}
              description={
                browse.data
                  ? t('{total} qator / {cols} ustun · kalit: {pk}', {
                      total: fmtNum(browse.data.total),
                      cols: columns.length,
                      pk: pk ?? t('yoʻq'),
                    })
                  : undefined
              }
              actions={
                <div className="flex flex-wrap items-center gap-2">
                  <Button size="sm" variant="soft" icon={Plus} onClick={() => setInserting(true)}>
                    {t('Qator qoʻshish')}
                  </Button>
                  <Button size="sm" variant="ghost" icon={Download} onClick={exportCsv} disabled={!rows.length}>
                    {t('CSV')}
                  </Button>
                  <IconButton icon={RefreshCw} label={t('Yangilash')} onClick={reload} disabled={browse.loading} />
                </div>
              }
            >
              <form
                className="flex flex-wrap items-end gap-3"
                onSubmit={e => {
                  e.preventDefault();
                  setAppliedQ(q);
                }}
              >
                <SearchBox value={q} onChange={setQ} placeholder={t('Biror ustundagi matn...')} />
                <Field label={t('Tartib')} className="min-w-[180px]">
                  <Select
                    value={order ?? ''}
                    onChange={v => setOrder(v || null)}
                    options={columns.map(c => ({ value: c, label: c }))}
                    placeholder={t('Kalit boʻyicha')}
                  />
                </Field>
                <Toggle checked={desc} onChange={setDesc} label={t('Kamayish')} />
                <Button size="sm" type="submit" variant="soft">
                  {t('Qidirish')}
                </Button>
              </form>

              {browse.error ? (
                <Note tone="error">{browse.error}</Note>
              ) : (
                <div className="mt-2">
                  <DataTable<OwnerRow>
                    loading={browse.loading && !browse.data}
                    rows={rows}
                    keyOf={(row, i) => rowIdOf(row, pk) ?? String(i)}
                    empty={appliedQ ? t('Mos qator topilmadi.') : t('Jadval boʻsh.')}
                    columns={[
                      ...columns.map(col => ({
                        key: col,
                        label: col + (col === pk ? ' · PK' : ''),
                        render: (row: OwnerRow) => (
                          <span className="block max-w-[240px] truncate text-xs text-keleshek-ink" title={cellToText(row[col])}>
                            {row[col] === null || row[col] === undefined || row[col] === '' ? (
                              <span className="text-keleshek-muted">NULL</span>
                            ) : typeof row[col] === 'object' ? (
                              <code className="text-[11px]">{cellToText(row[col])}</code>
                            ) : (
                              cellToText(row[col])
                            )}
                          </span>
                        ),
                      })),
                      {
                        key: 'act',
                        label: t('Amal'),
                        render: row => {
                          const id = rowIdOf(row, pk);
                          return (
                            <div className="flex items-center gap-1">
                              <IconButton
                                icon={Pencil}
                                label={t('Tahrirlash')}
                                onClick={() => setEditing({ row })}
                                disabled={!id}
                              />
                              <IconButton
                                icon={Trash2}
                                label={t('Oʻchirish')}
                                onClick={() => id && setDeleting({ row, id })}
                                disabled={!id || PROTECTED.includes(table)}
                                title={
                                  !id
                                    ? t('Bitta ustunli asosiy kalit yoʻq — qatorni shu yerdan boshqarib boʻlmaydi.')
                                    : PROTECTED.includes(table)
                                      ? t('Bu jadvalni konsoldan oʻchirish mumkin emas.')
                                      : t('Qatorni oʻchirish')
                                }
                              />
                            </div>
                          );
                        },
                      },
                    ]}
                  />
                  {!!rows.length && (
                    <div className="mt-3">
                      <Pager
                        from={offset}
                        pageSize={PAGE}
                        loaded={rows.length}
                        onPrev={() => setOffset(Math.max(0, offset - PAGE))}
                        onNext={() => setOffset(offset + PAGE)}
                      />
                    </div>
                  )}
                  {!pk && (
                    <Note tone="info">
                      {t('Bu jadvalda bitta ustunli asosiy kalit yoʻq, shuning uchun qator tahrirlash/oʻchirish oʻchirilgan.')}
                    </Note>
                  )}
                </div>
              )}
            </SectionCard>
          )}

          <AccountsCard tick={tick} onDone={reload} onReloadAccess={onReloadAccess} busy={action.busy === 'accounts'} />
          <JournalCard tick={tick} />
        </div>
      </div>

      {editing && table && pk && (
        <EditModal
          table={table}
          pk={pk}
          columns={columns}
          row={editing.row}
          busy={action.busy === 'edit'}
          onClose={() => setEditing(null)}
          onSave={async (field, value) => {
            const id = rowIdOf(editing.row, pk);
            if (!id) return;
            const res = await ownerSetField(table, id, field, value);
            if (res.error) {
              action.setNotice({ tone: 'error', text: res.error });
              return;
            }
            action.setNotice({ tone: 'good', text: t('Yozildi: {table}.{field}', { table, field }) });
            setEditing(null);
            bump();
            void browse.reload();
          }}
        />
      )}

      {inserting && table && (
        <InsertModal
          table={table}
          columns={columns}
          busy={action.busy === 'insert'}
          onClose={() => setInserting(false)}
          onSave={async values => {
            const res = await ownerInsertRow(table, values);
            if (res.error) {
              action.setNotice({ tone: 'error', text: res.error });
              return;
            }
            action.setNotice({ tone: 'good', text: t('Qator qoʻshildi: {table}', { table }) });
            setInserting(false);
            bump();
            void browse.reload();
          }}
        />
      )}

      {deleting && table && pk && (
        <ConfirmPanel
          title={t('Qatorni oʻchirish')}
          description={t(
            '{table} jadvalidagi {id} qatori butunlay oʻchiriladi. Tashqi kalitlar orqali bogʻlangan yozuvlar ham ketishi mumkin.',
            { table, id: deleting.id }
          )}
          word={shortId(deleting.id) === deleting.id ? deleting.id : shortId(deleting.id)}
          busy={action.busy === 'del'}
          confirmLabel={t('Oʻchirish')}
          onConfirm={() =>
            void action
              .run(
                'del',
                async () => {
                  const res = await ownerDeleteRow(table, deleting.id);
                  if (res.error) throw new Error(res.error);
                },
                t('Oʻchirildi: {id}.', { id: deleting.id })
              )
              .then(ok => {
                if (ok) {
                  setDeleting(null);
                  void browse.reload();
                }
              })
          }
          onCancel={() => setDeleting(null)}
        >
          <pre className="max-h-40 overflow-auto rounded-xl bg-gray-950 p-3 text-[11px] text-gray-100">
            {JSON.stringify(deleting.row, null, 2)}
          </pre>
        </ConfirmPanel>
      )}

      {action.notice && (
        <Note tone={action.notice.tone === 'good' ? 'good' : 'error'}>{action.notice.text}</Note>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ tahrirlash
function EditModal({
  table,
  pk,
  columns,
  row,
  busy,
  onClose,
  onSave,
}: {
  table: string;
  pk: string;
  columns: string[];
  row: OwnerRow;
  busy: boolean;
  onClose: () => void;
  onSave: (field: string, value: unknown) => Promise<void>;
}) {
  const t = useT();
  const editable = useMemo(() => columns.filter(c => c !== pk), [columns, pk]);
  const [field, setField] = useState(editable[0] ?? '');
  const current = row[field];
  const [text, setText] = useState(() => cellToText(current));
  const [asNull, setAsNull] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setText(cellToText(row[field]));
    setAsNull(false);
    setError(null);
  }, [field, row]);

  const isStructured = current !== null && typeof current === 'object';
  const isBool = typeof current === 'boolean';

  const submit = () => {
    if (!field) return setError(t('Ustunni tanlang.'));
    if (isStructured && !asNull) {
      try {
        JSON.parse(text);
      } catch {
        return setError(t('Obyekt/massiv JSON boʻlishi kerak (qavslar va tirqishlarni tekshiring).'));
      }
    }
    void onSave(field, asNull ? null : textToValue(text, current, true));
    return undefined;
  };

  return (
    <Modal
      open
      wide
      title={t('{table} — qatorni tahrirlash', { table })}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            {t('Bekor qilish')}
          </Button>
          <Button busy={busy} disabled={!field} onClick={submit}>
            {t('Yozish')}
          </Button>
        </>
      }
    >
      <p className="text-xs text-keleshek-muted">
        {pk} = <code className="text-keleshek-ink">{String(row[pk])}</code>
      </p>
      <Field label={t('Ustun')}>
        <Select
          value={field}
          onChange={setField}
          options={editable.map(c => ({ value: c, label: `${c}${row[c] === null ? ' · NULL' : ''}` }))}
          placeholder={t('Tanlang...')}
        />
      </Field>
      <Field label={t('Qiymat')} hint={isStructured ? t('JSON: obyekt yoki massiv') : undefined}>
        {asNull ? (
          <TextInput value="NULL" onChange={() => undefined} disabled />
        ) : isBool ? (
          <Select
            value={text}
            onChange={setText}
            options={[
              { value: 'true', label: t('Ha (true)') },
              { value: 'false', label: t('Yoʻq (false)') },
            ]}
          />
        ) : isStructured ? (
          <TextArea value={text} onChange={setText} rows={8} />
        ) : (
          <TextArea value={text} onChange={setText} rows={3} />
        )}
      </Field>
      <Toggle checked={asNull} onChange={setAsNull} label={t('Ustunni NULL qilish')} />
      {error && <Note tone="error">{error}</Note>}
      <Note tone="info">
        {t('Asosiy kalit oʻzgartirilmaydi; jadvalda „updated_at“ ustuni boʻlsa, u avtomatik yangilanadi.')}
      </Note>
    </Modal>
  );
}

// ------------------------------------------------------------------- qo'shish
function InsertModal({
  table,
  columns,
  busy,
  onClose,
  onSave,
}: {
  table: string;
  columns: string[];
  busy: boolean;
  onClose: () => void;
  onSave: (values: OwnerRow) => Promise<void>;
}) {
  const t = useT();
  const [text, setText] = useState('{\n  \n}');
  const [error, setError] = useState<string | null>(null);

  const submit = () => {
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      return setError(t('JSON ajratib boʻlmadi — tirqish va vergullarni tekshiring.'));
    }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed) || !Object.keys(parsed).length) {
      return setError(t('Kamida bitta „ustun: qiymat“ juftligi kerak.'));
    }
    void onSave(parsed as OwnerRow);
    return undefined;
  };

  return (
    <Modal
      open
      wide
      title={t('{table} — yangi qator', { table })}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            {t('Bekor qilish')}
          </Button>
          <Button busy={busy} onClick={submit}>
            {t('Qoʻshish')}
          </Button>
        </>
      }
    >
      <Field label={t('Ustunlar')} hint={columns.join(', ')}>
        <TextArea value={text} onChange={setText} rows={10} />
      </Field>
      {error && <Note tone="error">{error}</Note>}
      <Note tone="info">
        {t('Yozilmagan ustunlar bazadagi defaultini oladi. Defaulti yoʻq va NOT NULL ustun kerak boʻlsa, baza xato bilan rad etadi.')}
      </Note>
    </Modal>
  );
}

// --------------------------------------------------------- kira oluvchilar roʻyxati
function AccountsCard({
  tick,
  onDone,
  onReloadAccess,
  busy,
}: {
  tick: number;
  onDone: () => void;
  onReloadAccess?: () => void;
  busy: boolean;
}) {
  const t = useT();
  const accounts = useAdminLoad(() => ownerGetAccounts(), [tick]);
  const [draft, setDraft] = useState<string[] | null>(null);
  const [q, setQ] = useState('');
  const [showEmails, setShowEmails] = useState(false);
  const [emails, setEmails] = useState<Record<string, string>>({});
  const action = useAction(() => {
    onDone();
    onReloadAccess?.();
    void accounts.reload();
  });

  useEffect(() => {
    setDraft(accounts.data ?? null);
  }, [accounts.data]);

  const ids = draft ?? [];
  const idsKey = ids.join(',');
  const people = useAdminLoad(() => listProfilesByIds(ids), [idsKey]);
  const found = useAdminLoad(
    () => (q.trim() ? listUsers({ q: q.trim(), limit: 6 }) : Promise.resolve({ data: [] as UserRow[], error: null })),
    [q]
  );

  useEffect(() => {
    if (!showEmails) return;
    void fetchUserEmails(ids).then(setEmails);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showEmails, idsKey]);

  const nameOf = (id: string) => (people.data ?? []).find(p => p.id === id)?.full_name || shortId(id);

  const save = () =>
    void action
      .run(
        'accounts',
        async () => {
          const res = await ownerSetAccounts(ids);
          if (res.error) throw new Error(res.error);
        },
        ids.length ? t('Roʻyxat saqlandi: {n} hisob.', { n: ids.length }) : t('Roʻyxat boʻshatildi — endi hamma super_admin kira oladi.')
      )
      .then(ok => {
        if (ok) setQ('');
      });

  return (
    <SectionCard
      title={t('Konsolga kira oladigan hisoblar')}
      description={t('Boʻsh roʻyxat = har qanday super_admin. Roʻyxat toʻldirilsa, faqat shu hisoblar kiradi va oʻzini chiqarib tashlash mumkin emas.')}
      actions={
        <Button size="sm" variant="ghost" icon={UsersRound} onClick={() => setShowEmails(v => !v)}>
          {showEmails ? t('Emailni yashirish') : t('Emailni koʻrsatish')}
        </Button>
      }
    >
      {accounts.error ? (
        <Note tone="error">{accounts.error}</Note>
      ) : !ids.length ? (
        <Note tone="info">{t('Hozir roʻyxat boʻsh — birinchi boʻlib saqlagan hisoblar cheklov oʻrnatadi.')}</Note>
      ) : (
        <div className="space-y-2">
          {ids.map(id => (
            <div key={id} className="flex items-center justify-between gap-3 rounded-xl bg-keleshek-surface px-3 py-2 text-sm">
              <span className="min-w-0">
                <span className="font-semibold">{nameOf(id)}</span>
                {showEmails && emails[id] && <span className="ml-2 text-xs text-keleshek-muted">{emails[id]}</span>}
                <span className="ml-2 block truncate text-xs text-keleshek-muted">{id}</span>
              </span>
              <IconButton
                icon={Trash2}
                label={t('Roʻyxatdan olish')}
                onClick={() => setDraft(ids.filter(x => x !== id))}
                title={t('Saqlagandan keyin amallar.')}
              />
            </div>
          ))}
        </div>
      )}

      <div className="mt-3 grid gap-3 lg:grid-cols-[minmax(0,1fr)_220px]">
        <div className="space-y-2">
          <SearchBox value={q} onChange={setQ} placeholder={t('Hisobni ism yoki shahar boʻyicha toping...')} />
          {found.data?.length ? (
            <div className="space-y-1">
              {found.data.map(u => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => setDraft([...new Set([...ids, u.id])])}
                  className="flex w-full items-center justify-between gap-2 rounded-xl border border-keleshek-border px-3 py-2 text-left text-sm transition hover:border-keleshek-purple"
                >
                  <span className="min-w-0">
                    <span className="font-semibold">{u.full_name || shortId(u.id)}</span>
                    <span className="ml-2 text-xs text-keleshek-muted">{u.city ?? '—'}</span>
                  </span>
                  <Badge tone={ids.includes(u.id) ? 'good' : 'neutral'}>
                    {ids.includes(u.id) ? t('Roʻyxatda') : t('Qoʻshish')}
                  </Badge>
                </button>
              ))}
            </div>
          ) : (
            <p className="text-xs text-keleshek-muted">{q.trim() ? t('Mos hisob topilmadi.') : t('Izoh yozing — qidiruv shundan keyin ochiladi.')}</p>
          )}
        </div>
        <div className="space-y-2">
          <Button icon={ShieldAlert} busy={busy} disabled={!draft || draft.join(',') === (accounts.data ?? []).join(',')} onClick={save}>
            {t('Roʻyxatni saqlash')}
          </Button>
          {action.notice && (
            <Note tone={action.notice.tone === 'good' ? 'good' : 'error'}>{action.notice.text}</Note>
          )}
        </div>
      </div>
    </SectionCard>
  );
}

// ------------------------------------------------------------------- jurnal
function JournalCard({ tick }: { tick: number }) {
  const t = useT();
  const journal = useAdminLoad(async () => {
    const rows = await ownerBrowse({ table: 'activity_logs', order: 'created_at', desc: true, limit: 12 });
    return { data: rows.data?.rows ?? null, error: rows.error };
  }, [tick]);

  return (
    <SectionCard
      title={t('Soʻnggi owner yozuvlari')}
      description={t('activity_logs — konsoldagi har bir yozuv: kim, qaysi jadval, qaysi qator.')}
    >
      {journal.error ? (
        <Note tone="error">{journal.error}</Note>
      ) : (
        <DataTable<OwnerRow>
          loading={journal.loading && !journal.data}
          rows={(journal.data ?? []).filter(r => String(r.action ?? '').startsWith('owner_'))}
          keyOf={(r, i) => String(r.id ?? i)}
          empty={t('Konsoldan hali yozilgan emas.')}
          columns={[
            { key: 'action', label: t('Amal'), render: r => <Badge tone="info">{String(r.action ?? '—')}</Badge> },
            { key: 'entity', label: t('Jadval'), render: r => <span className="text-sm">{String(r.entity_type ?? '—')}</span> },
            { key: 'who', label: t('Kim'), render: r => <span className="text-xs text-keleshek-muted">{r.actor_id ? shortId(String(r.actor_id)) : t('tizim')}</span> },
            { key: 'data', label: t('Batafsil'), render: r => <code className="text-[11px]">{cellToText(r.metadata).slice(0, 90)}</code> },
            { key: 'at', label: t('Sanasi'), render: r => <span className="text-xs">{String(r.created_at ?? '—').slice(0, 16).replace('T', ' ')}</span> },
          ]}
        />
      )}
    </SectionCard>
  );
}
