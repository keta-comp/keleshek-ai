import { useEffect, useState } from 'react';
import { Download, Plus, RefreshCw, Trash2, Pencil, GraduationCap } from 'lucide-react';
import { useT } from '../../i18n/hooks';
import {
  deleteCareer,
  deleteCategory,
  deleteProgram,
  deleteUniversity,
  downloadCsv,
  listCareerCategories,
  listCareers,
  listCourseCategories,
  listPrograms,
  listUniversities,
  saveCareer,
  saveCategory,
  saveProgram,
  saveUniversity,
  type AdminAccess,
  type CareerRow,
  type CategoryRow,
  type ProgramRow,
  type UniversityRow,
} from '../../lib/adminApi';
import {
  Badge,
  Button,
  ConfirmPanel,
  DataTable,
  Field,
  fmtDate,
  fmtNum,
  fmtRange,
  fmtRating,
  IconButton,
  LoadFailed,
  Modal,
  Note,
  NumberInput,
  Pager,
  Rows,
  SearchBox,
  SectionCard,
  Select,
  shortId,
  TextArea,
  TextInput,
  Toggle,
  useAction,
  useAdminLoad,
  ACTION_FAILED,
  logFailure,
} from './ui';

const PAGE = 20;
const VERIFY_OPTIONS = [
  { value: 'verified', label: 'Tasdiqlangan — manba tekshirildi' },
  { value: 'needs_review', label: 'Koʻrib chiqish kerak' },
  { value: 'unverified', label: 'Tasdiqlanmagan' },
];

/** Lotin harflaridagi slug; oʻzbek apotropbeli tashlanadi, diakritikalar yoʻqoladi. */
function slugify(input: string) {
  return (
    input
      .toLocaleLowerCase('uz')
      .replace(/[ʻ'’`´]/g, '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 70) || 'yangi'
  );
}

function VerifyBadge({ status }: { status: string }) {
  const t = useT();
  return status === 'verified' ? (
    <Badge tone="good">{t('tasdiqlangan')}</Badge>
  ) : status === 'needs_review' ? (
    <Badge tone="warn">{t('tekshirish kerak')}</Badge>
  ) : (
    <Badge tone="neutral">{t('tasdiqlanmagan')}</Badge>
  );
}

// ------------------------------------------------------------------- universitetlar
type UniDraft = Partial<UniversityRow> & { id?: string };

function UniversityEditor({
  initial,
  onClose,
  onSaved,
}: {
  initial: UniDraft | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const t = useT();
  const [draft, setDraft] = useState<UniDraft>(initial ?? { country: "O'zbekiston", verification_status: 'needs_review', rating: 0, review_count: 0 });
  const [manualSlug, setManualSlug] = useState(false);
  const action = useAction();
  const set = <K extends keyof UniversityRow>(key: K, value: UniversityRow[K]) => setDraft(d => ({ ...d, [key]: value }));

  async function submit() {
    if (!draft.name?.trim() || !draft.slug?.trim()) {
      action.setNotice({ tone: 'error', text: t('Nom va slug majburiy.') });
      return;
    }
    const payload: UniDraft = { ...draft, name: draft.name.trim(), slug: draft.slug.trim() };
    // Tasdiq belgisi qo'yilganda "qachon tekshirilgan" ham yangilanadi —
    // aks holda admin eski sanani ko'rib ishonchmasligi mumkin.
    if (payload.verification_status === 'verified') payload.last_verified_at = new Date().toISOString();
    const ok = await action.run('save', () => saveUniversity(payload), draft.id ? t('Yangilandi.') : t('Qoʻshildi.'));
    if (ok) onSaved();
  }

  const verifyOptions = VERIFY_OPTIONS.map(o => ({ value: o.value, label: t(o.label) }));

  return (
    <Modal
      open
      wide
      title={draft.id ? t('Universitetni tahrirlash') : t('Yangi universitet')}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            {t('Bekor qilish')}
          </Button>
          <Button busy={action.busy === 'save'} onClick={submit}>
            {t('Saqlash')}
          </Button>
        </>
      }
    >
      {action.notice && <Note tone={action.notice.tone === 'good' ? 'good' : 'error'}>{action.notice.text}</Note>}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t('Nom *')} className="sm:col-span-2">
          <TextInput
            value={draft.name ?? ''}
            onChange={v => {
              set('name', v);
              if (!manualSlug) set('slug', slugify(v));
            }}
            placeholder={t('Masalan: Toshkent Axborat Texnologiyalari Universiteti')}
          />
        </Field>
        <Field label={t('Slug * (URL uchun)')} hint={t('Kichik harf, tire; oʻzgarmas boʻlsa qoʻlda tahrirlang.')}>
          <TextInput value={draft.slug ?? ''} onChange={v => { setManualSlug(true); set('slug', v); }} />
        </Field>
        <Field label={t('Qisqa nom')}>
          <TextInput value={draft.short_name ?? ''} onChange={v => set('short_name', v)} placeholder="TATU" />
        </Field>
        <Field label={t('Shahar')}>
          <TextInput value={draft.city ?? ''} onChange={v => set('city', v)} />
        </Field>
        <Field label={t('Hudud')}>
          <TextInput value={draft.region ?? ''} onChange={v => set('region', v)} />
        </Field>
        <Field label={t('Davlat')}>
          <TextInput value={draft.country ?? ''} onChange={v => set('country', v)} />
        </Field>
        <Field label={t('Turi')}>
          <TextInput value={draft.type ?? ''} onChange={v => set('type', v)} placeholder={t('universitet / akademik litsey')} />
        </Field>
        <Field label={t('Sayt')}>
          <TextInput value={draft.website ?? ''} onChange={v => set('website', v)} placeholder="https://…" />
        </Field>
        <Field label={t('Manba (rasmiy maʼlumot uchun)')}>
          <TextInput value={draft.source_url ?? ''} onChange={v => set('source_url', v)} placeholder="https://data.egov.uz/…" />
        </Field>
        <Field label={t('Tashkil etilgan yil')}>
          <NumberInput value={draft.established ?? null} onChange={v => set('established', v)} min={1800} />
        </Field>
        <Field label={t('Reyting (0–5)')}>
          <NumberInput value={draft.rating ?? 0} onChange={v => set('rating', v ?? 0)} min={0} step={0.1} />
        </Field>
        <Field label={t('Reyting oʻrni')} hint={t('Manba tasdiqlamagan boʻlsa — boʻsh qoldiring.')}>
          <NumberInput value={draft.ranking ?? null} onChange={v => set('ranking', v)} min={1} />
        </Field>
        <Field label={t('Oʻqov narxi — min (soʻm)')}>
          <NumberInput value={draft.tuition_min ?? null} onChange={v => set('tuition_min', v)} min={0} />
        </Field>
        <Field label={t('Oʻqov narxi — max (soʻm)')}>
          <NumberInput value={draft.tuition_max ?? null} onChange={v => set('tuition_max', v)} min={0} />
        </Field>
        <Field label={t('Grant bormi')}>
          <Toggle checked={draft.has_grant ?? false} onChange={v => set('has_grant', v)} label={draft.has_grant ? t('bor') : t('yoʻq / maʼlum emas')} />
        </Field>
        <Field label={t('Faol (ommaviy roʻyxatda koʻrinadi)')}>
          <Toggle checked={draft.is_active ?? true} onChange={v => set('is_active', v)} label={draft.is_active === false ? t('yashirin') : t('faol')} />
        </Field>
        <Field label={t('Maʼlumot holati')} className="sm:col-span-2">
          <Select value={draft.verification_status ?? 'unverified'} onChange={v => set('verification_status', v)} options={verifyOptions} />
        </Field>
      </div>
      <Note tone="info">
        {t('Tasdiqlanmagan maʼlumot foydalanuvchiga “manba tekshirilmagan” belgisi bilan koʻrsatiladi. Reyting, narx va reyting oʻrnini faqat manbada tasdiqlangan qiymatga qoʻyib boring — universitetlarga qoldirilgan kurs sharhlari bu reytingga taʼsir qilmaydi.')}
      </Note>
      {draft.last_verified_at && <p className="text-xs text-keleshek-muted">{t('Oxirgi tekshiruv: {date}', { date: fmtDate(draft.last_verified_at) })}</p>}
    </Modal>
  );
}

export function UniversitiesSection({ access }: { access: AdminAccess }) {
  const t = useT();
  const [q, setQ] = useState('');
  const [search, setSearch] = useState('');
  const [unverifiedOnly, setUnverifiedOnly] = useState(false);
  const [from, setFrom] = useState(0);
  const [editor, setEditor] = useState<UniDraft | null>(null);
  const [deleting, setDeleting] = useState<UniversityRow | null>(null);
  const [programs, setPrograms] = useState<UniversityRow | null>(null);
  const action = useAction();

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(q.trim());
      setFrom(0);
    }, 400);
    return () => clearTimeout(timer);
  }, [q]);

  const list = useAdminLoad(() => listUniversities({ q: search || undefined, from, limit: PAGE, unverifiedOnly }), [search, from, unverifiedOnly]);

  return (
    <div className="space-y-5">
      {action.notice && <Note tone={action.notice.tone === 'good' ? 'good' : 'error'}>{action.notice.text}</Note>}

      <SectionCard
        title={t('Universitetlar katalogi')}
        description={t('Manba: OʻzR Oliy taʼlim vazirligi ochiq maʼlumotlar toʻplami (data.egov.uz, 1-005-0028). Dasturlar soni alohida soʻrov bilan hisoblanadi; toʻplamda dasturlar roʻyxati berilmagan, shuning uchun ular «Taʼlim dasturlari» tugmasi orqali manba asosida qoʻlda kiritiladi.')}
        actions={
          <>
            <Button size="sm" variant="ghost" icon={RefreshCw} onClick={list.reload} busy={list.loading || list.reloading}>
              {t('Yangilash')}
            </Button>
            <Button
              size="sm"
              variant="soft"
              icon={Download}
              disabled={!access.can.export}
              onClick={() =>
                downloadCsv(
                  'keleshek-universities.csv',
                  (list.data ?? []).map(u => ({
                    id: u.id,
                    nom: u.name,
                    slug: u.slug,
                    shahar: u.city ?? '',
                    hudud: u.region ?? '',
                    dasturlar: u.program_count ?? 0,
                    holat: u.verification_status,
                    faol: u.is_active,
                    manba: u.source_url ?? '',
                  }))
                )
              }
            >
              CSV
            </Button>
            <Button size="sm" icon={Plus} disabled={!access.can.catalog_write} onClick={() => setEditor({ country: "O'zbekiston", verification_status: 'needs_review' })}>
              {t('Qoʻshish')}
            </Button>
          </>
        }
      >
        <div className="flex flex-wrap items-center gap-2">
          <SearchBox value={q} onChange={setQ} placeholder={t('Nom, shahar yoki qisqa nom')} />
          <Toggle checked={unverifiedOnly} onChange={v => { setUnverifiedOnly(v); setFrom(0); }} label={t('Faqat tasdiqlanmagan')} />
        </div>

        {list.loading ? (
          <Rows count={6} />
        ) : list.error ? (
          <LoadFailed what={t('Katalog')} />
        ) : (
          <>
            <DataTable
              rows={list.data ?? []}
              keyOf={u => u.id}
              empty={t('Bu shartga mos universitet yoʻq.')}
              columns={[
                {
                  key: 'name',
                  label: t('Nom'),
                  render: u => (
                    <div className="min-w-[220px]">
                      <p className="font-semibold text-keleshek-ink">{u.name}</p>
                      <p className="text-xs text-keleshek-muted">
                        {u.slug} · {u.type || t('turi koʻrsatilmagan')}
                      </p>
                    </div>
                  ),
                },
                { key: 'place', label: t('Joy'), render: u => <span className="text-keleshek-muted">{[u.city, u.region].filter(Boolean).join(', ') || '—'}</span> },
                { key: 'programs', label: t('Dasturlar'), render: u => <span className="tabular-nums">{fmtNum(u.program_count ?? 0)}</span> },
                { key: 'rating', label: t('Reyting'), render: u => <span className="tabular-nums">{fmtRating(u.rating, u.review_count)}</span> },
                { key: 'tuition', label: t('Narx oraligʻi'), render: u => <span className="whitespace-nowrap tabular-nums text-keleshek-muted">{fmtRange(u.tuition_min, u.tuition_max)}</span> },
                { key: 'verify', label: t('Holat'), render: u => <VerifyBadge status={u.verification_status} /> },
                { key: 'active', label: '', render: u => (u.is_active ? null : <Badge tone="bad">{t('yashirin')}</Badge>) },
                {
                  key: 'actions',
                  label: '',
                  className: 'text-right',
                  render: u => (
                    <div className="flex justify-end gap-1.5">
                      <IconButton icon={GraduationCap} label={t('Taʼlim dasturlari')} onClick={() => setPrograms(u)} />
                      <IconButton icon={Pencil} label={t('Tahrirlash')} onClick={() => setEditor(u)} disabled={!access.can.catalog_write} />
                      <IconButton icon={Trash2} label={t('Oʻchirish')} tone="danger" onClick={() => setDeleting(u)} disabled={!access.can.catalog_write} />
                    </div>
                  ),
                },
              ]}
            />
            <Pager
              from={from}
              pageSize={PAGE}
              loaded={(list.data ?? []).length}
              onPrev={() => setFrom(v => Math.max(0, v - PAGE))}
              onNext={() => setFrom(v => v + PAGE)}
            />
          </>
        )}
      </SectionCard>

      {editor && (
        <UniversityEditor
          initial={editor}
          onClose={() => setEditor(null)}
          onSaved={() => {
            setEditor(null);
            list.reload();
            action.setNotice({ tone: 'good', text: t('Universitet saqlandi.') });
          }}
        />
      )}

      {programs && (
        <ProgramsPanel
          university={programs}
          canWrite={access.can.catalog_write}
          onClose={() => {
            setPrograms(null);
            list.reload();
          }}
        />
      )}

      {deleting && (
        <ConfirmPanel
          title={t('Universitetni oʻchirish')}
          description={t('“{name}” va unga bogʻliq {n} ta dastur oʻchadi. Katalogni toʻldirish uchun qayta yuklash mumkin, lekin bu amal qaytarilmaydi.', { name: deleting.name, n: deleting.program_count ?? 0 })}
          confirmLabel={t('Oʻchirish')}
          busy={action.busy === 'del'}
          onCancel={() => setDeleting(null)}
          onConfirm={async () => {
            const ok = await action.run('del', () => deleteUniversity(deleting.id), t('Oʻchirildi.'));
            if (ok) {
              setDeleting(null);
              list.reload();
            }
          }}
        />
      )}
    </div>
  );
}

// ------------------------------------------------------------- taʼlim dasturlari
type ProgramDraft = Partial<ProgramRow> & { id?: string };

const DEGREE_OPTIONS = [
  { value: 'bakalavr', label: 'Bakalavr' },
  { value: 'magistr', label: 'Magistr' },
  { value: 'specialist', label: 'Specialitet' },
  { value: 'assistentura', label: 'Assistentura' },
  { value: 'boshqa', label: 'Boshqa' },
];

function ProgramForm({
  initial,
  universityId,
  onCancel,
  onSaved,
}: {
  initial: ProgramDraft | null;
  universityId: string;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const t = useT();
  const [draft, setDraft] = useState<ProgramDraft>(
    initial ?? { degree_level: 'bakalavr', verification_status: 'needs_review', has_grant: false }
  );
  const action = useAction();
  const set = <K extends keyof ProgramRow>(key: K, value: ProgramRow[K]) => setDraft(d => ({ ...d, [key]: value }));

  async function submit() {
    if (!draft.name?.trim()) {
      action.setNotice({ tone: 'error', text: t('Dastur nomi majburiy.') });
      return;
    }
    const ok = await action.run(
      'save',
      () => saveProgram({ ...draft, name: draft.name!.trim(), university_id: draft.university_id ?? universityId }),
      draft.id ? t('Yangilandi.') : t('Qoʻshildi.')
    );
    if (ok) onSaved();
  }

  return (
    <div className="space-y-4">
      {action.notice && <Note tone={action.notice.tone === 'good' ? 'good' : 'error'}>{action.notice.text}</Note>}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t('Dastur nomi *')} className="sm:col-span-2">
          <TextInput value={draft.name ?? ''} onChange={v => set('name', v)} placeholder={t('Masalan: Kompyuter muhandisligi')} />
        </Field>
        <Field label={t('Daraja')}>
          <Select value={draft.degree_level ?? 'bakalavr'} onChange={v => set('degree_level', v)} options={DEGREE_OPTIONS.map(o => ({ value: o.value, label: t(o.label) }))} />
        </Field>
        <Field label={t('Yoʻnalish turkumi')}>
          <TextInput value={draft.category ?? ''} onChange={v => set('category', v)} placeholder={t('Muhandislik, tabiiy fanlar…')} />
        </Field>
        <Field label={t('Kontrakt: minimum (soʻm)')}>
          <NumberInput value={draft.tuition_min ?? null} onChange={v => set('tuition_min', v)} min={0} step={100000} />
        </Field>
        <Field label={t('Kontrakt: maksimum (soʻm)')}>
          <NumberInput value={draft.tuition_max ?? null} onChange={v => set('tuition_max', v)} min={0} step={100000} />
        </Field>
        <Field label={t('Oʻqish muddati (yil)')}>
          <NumberInput value={draft.duration_years ?? null} onChange={v => set('duration_years', v)} min={1} />
        </Field>
        <Field label={t('Oʻqitish tili')}>
          <TextInput value={draft.language ?? ''} onChange={v => set('language', v)} placeholder={t('oʻzbek / rus / ingliz')} />
        </Field>
        <Field label={t('Holat')}>
          <Select value={draft.verification_status ?? 'needs_review'} onChange={v => set('verification_status', v)} options={VERIFY_OPTIONS.map(o => ({ value: o.value, label: t(o.label) }))} />
        </Field>
        <Field label={t('Grant (tovac) bor')}>
          <Toggle checked={Boolean(draft.has_grant)} onChange={v => set('has_grant', v)} label={t('Bu dasturda grant oʻrinlari mavjud')} />
        </Field>
        <Field label={t('Manba havolasi')} className="sm:col-span-2">
          <TextInput value={draft.source_url ?? ''} onChange={v => set('source_url', v)} placeholder="https://…" />
        </Field>
      </div>
      <p className="text-xs leading-relaxed text-keleshek-muted">
        {t('Nomi, narxi va muddati yoʻq dasturni «taxmin» qilib kiritmang — boʻsh ustun interfeysda «koʻrsatilmagan» boʻlib qoladi, soxta raqam esa emas.')}
      </p>
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onCancel}>
          {t('Bekor qilish')}
        </Button>
        <Button busy={action.busy === 'save'} onClick={submit}>
          {t('Saqlash')}
        </Button>
      </div>
    </div>
  );
}

function ProgramsPanel({ university, canWrite, onClose }: { university: UniversityRow; canWrite: boolean; onClose: () => void }) {
  const t = useT();
  const [q, setQ] = useState('');
  const [search, setSearch] = useState('');
  const [from, setFrom] = useState(0);
  const [editing, setEditing] = useState<ProgramDraft | null | 'new'>(null);
  const [deleting, setDeleting] = useState<ProgramRow | null>(null);
  const action = useAction();

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(q.trim());
      setFrom(0);
    }, 400);
    return () => clearTimeout(timer);
  }, [q]);

  const list = useAdminLoad(() => listPrograms(university.id, { q: search || undefined, from, limit: PAGE }), [university.id, search, from]);

  return (
    <Modal
      open
      wide
      title={t('Taʼlim dasturlari — {name}', { name: university.name })}
      onClose={onClose}
      footer={
        <Button variant="ghost" onClick={onClose}>
          {t('Yopish')}
        </Button>
      }
    >
      {action.notice && <Note tone={action.notice.tone === 'good' ? 'good' : 'error'}>{action.notice.text}</Note>}

      {editing ? (
        <ProgramForm
          initial={editing === 'new' ? null : editing}
          universityId={university.id}
          onCancel={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            list.reload();
          }}
        />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <SearchBox value={q} onChange={setQ} placeholder={t('Dastur nomi boʻyicha qidirish')} />
            <Button size="sm" icon={Plus} disabled={!canWrite} onClick={() => setEditing('new')}>
              {t('Dastur qoʻshish')}
            </Button>
          </div>

          {list.loading ? (
            <Rows count={5} />
          ) : list.error ? (
            <LoadFailed what={t('Dasturlar')} />
          ) : (
            <>
              <DataTable
                rows={list.data ?? []}
                keyOf={p => p.id}
                empty={search ? t('Bu nomdagi dastur yoʻq.') : t('Bu universitet uchun hali bitta ham dastur kiritilmagan.')}
                columns={[
                  {
                    key: 'name',
                    label: t('Dastur'),
                    render: p => (
                      <div className="min-w-[200px]">
                        <p className="font-semibold text-keleshek-ink">{p.name}</p>
                        <p className="text-xs text-keleshek-muted">{p.category || t('yoʻnalish turkumi koʻrsatilmagan')}</p>
                      </div>
                    ),
                  },
                  { key: 'degree', label: t('Daraja'), render: p => <span className="capitalize">{t(p.degree_level)}</span> },
                  {
                    key: 'tuition',
                    label: t('Kontrakt'),
                    render: p => <span className="whitespace-nowrap tabular-nums">{fmtRange(p.tuition_min, p.tuition_max)}</span>,
                  },
                  { key: 'years', label: t('Yil'), render: p => <span className="tabular-nums">{p.duration_years ?? '—'}</span> },
                  { key: 'grant', label: t('Grant'), render: p => (p.has_grant ? <Badge tone="good">{t('bor')}</Badge> : <span className="text-keleshek-muted">—</span>) },
                  { key: 'verify', label: t('Holat'), render: p => <VerifyBadge status={p.verification_status} /> },
                  ...(canWrite
                    ? [
                        {
                          key: 'actions',
                          label: '',
                          className: 'text-right',
                          render: (p: ProgramRow) => (
                            <div className="flex justify-end gap-1.5">
                              <IconButton icon={Pencil} label={t('Tahrirlash')} onClick={() => setEditing(p)} />
                              <IconButton icon={Trash2} label={t('Oʻchirish')} tone="danger" onClick={() => setDeleting(p)} />
                            </div>
                          ),
                        },
                      ]
                    : []),
                ]}
              />
              <Pager
                from={from}
                pageSize={PAGE}
                loaded={(list.data ?? []).length}
                onPrev={() => setFrom(v => Math.max(0, v - PAGE))}
                onNext={() => setFrom(v => v + PAGE)}
              />
            </>
          )}

          {deleting && (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-4">
              <p className="text-sm font-semibold text-red-700">
                {t('“{name}” ({degree}) oʻchiriladi', { name: deleting.name, degree: t(deleting.degree_level) })}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-red-700/80">
                {t('Dasturga bogʻlangan fan talablari ham ketadi. Bu amal qaytarilmaydi.')}
              </p>
              <div className="mt-3 flex justify-end gap-2">
                <Button size="sm" variant="ghost" onClick={() => setDeleting(null)}>
                  {t('Bekor qilish')}
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  busy={action.busy === 'del'}
                  onClick={async () => {
                    const ok = await action.run('del', () => deleteProgram(deleting.id), t('Oʻchirildi.'));
                    if (ok) {
                      setDeleting(null);
                      list.reload();
                    }
                  }}
                >
                  {t('Oʻchirish')}
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}

// ------------------------------------------------------------------------- kasblar
type CareerDraft = Partial<CareerRow> & { id?: string };

function CareerEditor({
  initial,
  categories,
  onClose,
  onSaved,
}: {
  initial: CareerDraft | null;
  categories: CategoryRow[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const t = useT();
  const [draft, setDraft] = useState<CareerDraft>(
    initial ?? { demand: null, verification_status: 'needs_review', education_level: "Oliy ma'lumot" }
  );
  const [tagsText, setTagsText] = useState((initial?.tags ?? []).join(', '));
  const [manualSlug, setManualSlug] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof CareerRow>(key: K, value: CareerRow[K]) => setDraft(d => ({ ...d, [key]: value }));

  async function submit() {
    if (!draft.name?.trim() || !draft.slug?.trim() || !draft.description?.trim()) {
      setError(t('Nom, slug va tavsif majburiy.'));
      return;
    }
    setBusy(true);
    setError(null);
    const res = await saveCareer({
      ...(draft as Partial<CareerRow> & { id?: string }),
      name: draft.name.trim(),
      slug: draft.slug.trim(),
      description: draft.description.trim(),
      tags: tagsText.split(',').map(s => s.trim()).filter(Boolean),
    });
    setBusy(false);
    if (res.error) {
      logFailure('careers.save', res.error);
      setError(t(ACTION_FAILED));
    } else onSaved();
  }

  return (
    <Modal
      open
      wide
      title={draft.id ? t('Kasbni tahrirlash') : t('Yangi kasb')}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            {t('Bekor qilish')}
          </Button>
          <Button busy={busy} onClick={submit}>
            {t('Saqlash')}
          </Button>
        </>
      }
    >
      {error && <Note tone="error">{error}</Note>}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t('Nom *')} className="sm:col-span-2">
          <TextInput
            value={draft.name ?? ''}
            onChange={v => {
              set('name', v);
              if (!manualSlug) set('slug', slugify(v));
            }}
          />
        </Field>
        <Field label={t('Slug *')}>
          <TextInput value={draft.slug ?? ''} onChange={v => { setManualSlug(true); set('slug', v); }} />
        </Field>
        <Field label={t('Kategoriya')}>
          <Select
            value={draft.category_id ?? ''}
            onChange={v => set('category_id', v || null)}
            placeholder={t('Tanlanmagan')}
            options={categories.map(c => ({ value: c.id, label: c.name }))}
          />
        </Field>
        <Field label={t('Qisqa tavsif *')} className="sm:col-span-2">
          <TextArea value={draft.description ?? ''} onChange={v => set('description', v)} rows={2} />
        </Field>
        <Field label={t('Batafsil tavsif')} className="sm:col-span-2">
          <TextArea value={draft.long_description ?? ''} onChange={v => set('long_description', v)} rows={3} />
        </Field>
        <Field label={t('Talab (bozor)')}>
          <Select
            value={draft.demand ?? ''}
            onChange={v => set('demand', (v || null) as CareerRow['demand'])}
            options={[
              { value: '', label: t('Aniqlanmagan') },
              { value: 'yuqori', label: t('Yuqori') },
              { value: "o'rta", label: t('Oʻrta') },
              { value: 'past', label: t('Past') },
            ]}
          />
        </Field>
        <Field label={t('Taʼlim darajasi')}>
          <TextInput value={draft.education_level ?? ''} onChange={v => set('education_level', v)} />
        </Field>
        <Field label={t('Ish turi')}>
          <TextInput value={draft.work_type ?? ''} onChange={v => set('work_type', v)} placeholder={t('ofis / aralash / masofaviy')} />
        </Field>
        <Field label={t('Belgilar (vergul bilan)')}>
          <TextInput value={tagsText} onChange={setTagsText} placeholder="backend, API, PostgreSQL" />
        </Field>
        <Field label={t('Maosh — min (soʻm)')}>
          <NumberInput value={draft.salary_min ?? null} onChange={v => set('salary_min', v)} min={0} />
        </Field>
        <Field label={t('Maosh — max (soʻm)')}>
          <NumberInput value={draft.salary_max ?? null} onChange={v => set('salary_max', v)} min={0} />
        </Field>
        <Field label={t('ikonka (lucide nomi)')} hint={t('Boʻsh boʻlsa standart ikonka ishlatiladi.')}>
          <TextInput value={draft.icon ?? ''} onChange={v => set('icon', v)} placeholder="Code2" />
        </Field>
        <Field label={t('Manba')}>
          <TextInput value={draft.source_url ?? ''} onChange={v => set('source_url', v)} placeholder="https://…" />
        </Field>
        <Field label={t('Maʼlumot holati')} className="sm:col-span-2">
          <Select value={draft.verification_status ?? 'unverified'} onChange={v => set('verification_status', v)} options={VERIFY_OPTIONS.map(o => ({ value: o.value, label: t(o.label) }))} />
        </Field>
        <Field label={t('Faol')}>
          <Toggle checked={draft.is_active ?? true} onChange={v => set('is_active', v)} label={draft.is_active === false ? t('yashirin') : t('faol')} />
        </Field>
      </div>
    </Modal>
  );
}

export function CareersSection({ access }: { access: AdminAccess }) {
  const t = useT();
  const [editor, setEditor] = useState<CareerDraft | null | 'new'>(null);
  const [deleting, setDeleting] = useState<CareerRow | null>(null);
  const [q, setQ] = useState('');
  const action = useAction();
  const careers = useAdminLoad(listCareers, []);
  const categories = useAdminLoad(listCareerCategories, []);

  const rows = (careers.data ?? []).filter(c => {
    const n = q.trim().toLowerCase();
    return !n || c.name.toLowerCase().includes(n) || (c.description ?? '').toLowerCase().includes(n);
  });

  return (
    <div className="space-y-5">
      {action.notice && <Note tone={action.notice.tone === 'good' ? 'good' : 'error'}>{action.notice.text}</Note>}

      <SectionCard
        title={t('Kasblar bazasi')}
        description={t('Test natijalari shu kasblarga ogʻirlik beradi; maosh va talab koʻrsatkichlari faqat manba tasdiqlagan boʻlsa koʻrsatiladi.')}
        actions={
          <>
            <Button size="sm" variant="ghost" icon={RefreshCw} onClick={() => { careers.reload(); categories.reload(); }} busy={careers.loading || careers.reloading}>
              {t('Yangilash')}
            </Button>
            <Button size="sm" icon={Plus} disabled={!access.can.catalog_write} onClick={() => setEditor('new')}>
              {t('Qoʻshish')}
            </Button>
          </>
        }
      >
        <SearchBox value={q} onChange={setQ} placeholder={t('Kasb nomi yoki tavsifi')} />
        {careers.loading ? (
          <Rows count={5} />
        ) : careers.error ? (
          <LoadFailed what={t('Kasblar')} />
        ) : (
          <DataTable
            rows={rows}
            keyOf={c => c.id}
            empty={t('Kasb topilmadi.')}
            columns={[
              {
                key: 'name',
                label: t('Kasb'),
                render: c => (
                  <div className="min-w-[200px]">
                    <p className="font-semibold text-keleshek-ink">{c.name}</p>
                    <p className="text-xs text-keleshek-muted">{c.slug}</p>
                  </div>
                ),
              },
              { key: 'desc', label: t('Tavsif'), render: c => <span className="line-clamp-2 max-w-[320px] text-keleshek-muted">{c.description}</span> },
              {
                key: 'cat',
                label: t('Kategoriya'),
                render: c => <span className="text-keleshek-muted">{categories.data?.find(k => k.id === c.category_id)?.name ?? '—'}</span>,
              },
              { key: 'demand', label: t('Talab'), render: c => <Badge tone={c.demand === 'yuqori' ? 'good' : c.demand === 'past' ? 'bad' : 'neutral'}>{c.demand ? t(c.demand) : t('Aniqlanmagan')}</Badge> },
              { key: 'salary', label: t('Maosh'), render: c => <span className="whitespace-nowrap tabular-nums text-keleshek-muted">{fmtRange(c.salary_min, c.salary_max)}</span> },
              { key: 'skills', label: t('Koʻnikma/fan'), render: c => <span className="tabular-nums">{c.skill_count ?? 0} / {c.subject_count ?? 0}</span> },
              { key: 'verify', label: t('Holat'), render: c => <VerifyBadge status={c.verification_status} /> },
              {
                key: 'actions',
                label: '',
                className: 'text-right',
                render: c => (
                  <div className="flex justify-end gap-1.5">
                    <IconButton icon={Pencil} label={t('Tahrirlash')} onClick={() => setEditor(c)} disabled={!access.can.catalog_write} />
                    <IconButton icon={Trash2} label={t('Oʻchirish')} tone="danger" onClick={() => setDeleting(c)} disabled={!access.can.catalog_write} />
                  </div>
                ),
              },
            ]}
          />
        )}
      </SectionCard>

      {editor && (
        <CareerEditor
          initial={editor === 'new' ? null : editor}
          categories={categories.data ?? []}
          onClose={() => setEditor(null)}
          onSaved={() => {
            setEditor(null);
            careers.reload();
            action.setNotice({ tone: 'good', text: t('Kasb saqlandi.') });
          }}
        />
      )}

      {deleting && (
        <ConfirmPanel
          title={t('Kasbni oʻchirish')}
          description={t('“{name}” oʻchadi; test savollari bu kasbga ogʻirlik bermaydi va yoʻl xaritalari yangi kasblarga qayta hisoblanadi. Eski natijalar saqlanadi.', { name: deleting.name })}
          confirmLabel={t('Oʻchirish')}
          word={shortId(deleting.id)}
          busy={action.busy === 'delc'}
          onCancel={() => setDeleting(null)}
          onConfirm={async () => {
            const ok = await action.run('delc', () => deleteCareer(deleting.id), t('Kasb oʻchirildi.'));
            if (ok) {
              setDeleting(null);
              careers.reload();
            }
          }}
        />
      )}
    </div>
  );
}

// --------------------------------------------------------------------- kategoriyalar
type CatDraft = Partial<CategoryRow> & { id?: string };

export function CategoriesSection({ access }: { access: AdminAccess }) {
  const t = useT();
  const [editor, setEditor] = useState<CatDraft | null | 'new'>(null);
  const [deleting, setDeleting] = useState<(CategoryRow & { career_count: number }) | null>(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [order, setOrder] = useState<number | null>(0);
  const action = useAction();
  const cats = useAdminLoad(listCareerCategories, []);
  const courseCats = useAdminLoad(listCourseCategories, []);

  function openEditor(row: CatDraft | 'new') {
    setEditor(row);
    const r = row === 'new' ? null : row;
    setName(r?.name ?? '');
    setSlug(r?.slug ?? '');
    setDescription(r?.description ?? '');
    setOrder(r?.order_index ?? (cats.data ?? []).length * 10);
  }

  async function submit() {
    if (!name.trim()) {
      action.setNotice({ tone: 'error', text: t('Kategoriya nomi boʻsh boʻlmasin.') });
      return;
    }
    const res = await saveCategory({
      id: editor && editor !== 'new' ? editor.id : undefined,
      name: name.trim(),
      slug: slug.trim() || slugify(name),
      description: description.trim() || null,
      order_index: order ?? 0,
    });
    if (res.error) {
      logFailure('categories.save', res.error);
      action.setNotice({ tone: 'error', text: t(ACTION_FAILED) });
    } else {
      setEditor(null);
      action.setNotice({ tone: 'good', text: t('Kategoriya saqlandi.') });
      cats.reload();
    }
  }

  return (
    <div className="space-y-5">
      {action.notice && <Note tone={action.notice.tone === 'good' ? 'good' : 'error'}>{action.notice.text}</Note>}

      <SectionCard
        title={t('Kasb kategoriyalari')}
        description={t('Kasblar shu yerda guruhlanadi va tartib bilan turadi. Kategoriya oʻchirilsa kasblar saqlanadi — ular guruhlanmagan holatda qoladi.')}
        actions={
          <Button size="sm" icon={Plus} disabled={!access.can.category_write} onClick={() => openEditor('new')}>
            {t('Qoʻshish')}
          </Button>
        }
      >
        {cats.loading ? (
          <Rows count={4} />
        ) : cats.error ? (
          <LoadFailed what={t('Kategoriyalar')} />
        ) : (
          <DataTable
            rows={cats.data ?? []}
            keyOf={c => c.id}
            empty={t('Kategoriya yoʻq.')}
            columns={[
              { key: 'order', label: '#', render: c => <span className="tabular-nums text-keleshek-muted">{c.order_index}</span> },
              {
                key: 'name',
                label: t('Nomi'),
                render: c => (
                  <div>
                    <p className="font-semibold text-keleshek-ink">{c.name}</p>
                    <p className="text-xs text-keleshek-muted">{c.slug}</p>
                  </div>
                ),
              },
              { key: 'desc', label: t('Tavsif'), render: c => <span className="max-w-[320px] text-keleshek-muted">{c.description || '—'}</span> },
              { key: 'count', label: t('Kasblar'), render: c => <span className="tabular-nums">{c.career_count}</span> },
              {
                key: 'actions',
                label: '',
                className: 'text-right',
                render: c => (
                  <div className="flex justify-end gap-1.5">
                    <IconButton icon={Pencil} label={t('Tahrirlash')} onClick={() => openEditor(c)} disabled={!access.can.category_write} />
                    <IconButton
                      icon={Trash2}
                      label={t('Oʻchirish')}
                      tone="danger"
                      disabled={!access.can.category_write || c.career_count > 0}
                      title={c.career_count ? t('Avval kasblarni boshqa kategoriyaga koʻchiring') : undefined}
                      onClick={() => setDeleting(c)}
                    />
                  </div>
                ),
              },
            ]}
          />
        )}
      </SectionCard>

      <SectionCard title={t('Kurs toifalari')} description={t('courses.category erkin matn — quyida katalogdagi haqiqiy taqsimot. Yangi toifa yaratish kursni tahrirlash orqali amalga oshadi.')}>
        {courseCats.loading ? (
          <Rows count={3} />
        ) : (
          <div className="flex flex-wrap gap-2">
            {(courseCats.data ?? []).map(c => (
              <Badge key={c.category} tone="info">
                {c.category} · {c.n}
              </Badge>
            ))}
            {!courseCats.data?.length && <span className="text-sm text-keleshek-muted">{t('Kurs yoʻq.')}</span>}
          </div>
        )}
      </SectionCard>

      {editor && (
        <Modal
          open
          title={editor === 'new' ? t('Yangi kategoriya') : t('Kategoriyani tahrirlash')}
          onClose={() => setEditor(null)}
          footer={
            <>
              <Button variant="ghost" onClick={() => setEditor(null)}>
                {t('Bekor qilish')}
              </Button>
              <Button onClick={submit}>{t('Saqlash')}</Button>
            </>
          }
        >
          <Field label={t('Nomi *')}>
            <TextInput value={name} onChange={v => { setName(v); if (!slug) setSlug(slugify(v)); }} />
          </Field>
          <Field label={t('Slug')}>
            <TextInput value={slug} onChange={setSlug} placeholder="masalan-it-texnologiyalari" />
          </Field>
          <Field label={t('Tavsif')}>
            <TextArea value={description} onChange={setDescription} rows={2} />
          </Field>
          <Field label={t('Tartib raqami')}>
            <NumberInput value={order} onChange={setOrder} step={10} />
          </Field>
        </Modal>
      )}

      {deleting && (
        <ConfirmPanel
          title={t('Kategoriyani oʻchirish')}
          description={t('“{name}” oʻchadi va {n} ta kasb kategoriyasiz qoladi.', { name: deleting.name, n: deleting.career_count })}
          confirmLabel={t('Oʻchirish')}
          busy={action.busy === 'delcat'}
          onCancel={() => setDeleting(null)}
          onConfirm={async () => {
            const ok = await action.run('delcat', () => deleteCategory(deleting.id), t('Kategoriya oʻchirildi.'));
            if (ok) {
              setDeleting(null);
              cats.reload();
            }
          }}
        />
      )}
    </div>
  );
}
