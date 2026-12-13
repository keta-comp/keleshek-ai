import { useEffect, useMemo, useState } from 'react';
import { Plus, RefreshCw, Save, Trash2, Pencil } from 'lucide-react';
import { useT } from '../../i18n/hooks';
import { ENGINE_VERSION } from '../../data/assessmentBank';
import { parseConditions } from '../../lib/assessmentBankMapper';
import {
  deleteOption,
  deleteQuestion,
  listOptions,
  listQuestions,
  saveOption,
  saveQuestion,
  type AdminAccess,
  type OptionRow,
  type QuestionRow,
} from '../../lib/adminApi';
import {
  Badge,
  Button,
  ConfirmPanel,
  DataTable,
  Field,
  IconButton,
  Modal,
  Note,
  NumberInput,
  Rows,
  SearchBox,
  SectionCard,
  Select,
  TextArea,
  TextInput,
  Toggle,
  fmtNum,
  useAction,
  useAdminLoad,
} from './ui';

const CATEGORIES = ['interests', 'school_subjects', 'skills', 'work_style', 'goals', 'personality'];
const CAT_LABEL: Record<string, string> = {
  interests: 'Qiziqishlar',
  school_subjects: 'Fanlar',
  skills: 'Koʻnikmalar',
  work_style: 'Ish uslubi',
  goals: 'Maqsadlar',
  personality: 'Xulq-atvor',
};
const TYPES = [
  { value: 'single_select', label: 'Bitta tanlov' },
  { value: 'multi_select', label: 'Bir nechta tanlov' },
  { value: 'slider', label: 'Shkala' },
  { value: 'ranking', label: 'Tartibga solish' },
];
const DOMAINS = ['R', 'I', 'A', 'S', 'E', 'C'] as const;
const DOMAIN_LABEL: Record<string, string> = {
  R: 'Realistik',
  I: 'Ilmiy',
  A: 'Badiiy',
  S: 'Ijtimoiy',
  E: 'Tadbirkor',
  C: 'Anʼanaviy',
};

type OptionDraft = Omit<OptionRow, 'domain_weights' | 'career_weights'> & {
  domain_weights: Record<string, number>;
  career_weights: Record<string, number>;
};

function OptionRowForm({
  row,
  onSave,
  onDelete,
  busy,
  disabled,
}: {
  row: OptionDraft;
  onSave: (changes: Partial<OptionRow>) => Promise<unknown> | void;
  onDelete: () => void;
  busy: boolean;
  disabled: boolean;
}) {
  const t = useT();
  const [local, setLocal] = useState<OptionDraft>(row);
  useEffect(() => setLocal(row), [row]);
  const dirty = JSON.stringify(local) !== JSON.stringify(row);
  const set = <K extends keyof OptionRow>(key: K, value: OptionRow[K]) => setLocal(v => ({ ...v, [key]: value }));

  return (
    <div className="space-y-3 rounded-3xl border border-keleshek-border bg-keleshek-surface p-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={t('value_key (javob kodi)')}>
          <TextInput value={local.value_key} disabled={disabled} onChange={v => set('value_key', v)} />
        </Field>
        <Field label={t('Koʻrinadigan matn')}>
          <TextInput value={local.label} disabled={disabled} onChange={v => set('label', v)} />
        </Field>
      </div>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
        {DOMAINS.map(d => (
          <Field key={d} label={`${d} — ${t(DOMAIN_LABEL[d])}`} className="min-w-0">
            <NumberInput
              value={local.domain_weights[d] ?? 0}
              disabled={disabled}
              step={1}
              onChange={v => setLocal(prev => ({ ...prev, domain_weights: { ...prev.domain_weights, [d]: v ?? 0 } }))}
            />
          </Field>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Toggle checked={local.is_active} disabled={disabled} label={local.is_active ? t('faol') : t('yashirin')} onChange={v => set('is_active', v)} />
        <div className="flex items-center gap-2">
          <span className="text-xs text-keleshek-muted">{t('kasb ogʻirliklari: {n} ta', { n: Object.keys(local.career_weights ?? {}).length })}</span>
          <Button
            size="sm"
            variant="soft"
            icon={Save}
            disabled={!dirty || disabled}
            busy={busy}
            onClick={() => void onSave({ value_key: local.value_key, label: local.label, is_active: local.is_active, domain_weights: local.domain_weights, career_weights: local.career_weights })}
          >
            {t('Saqlash')}
          </Button>
          <IconButton icon={Trash2} label={t('Variantni oʻchirish')} tone="danger" disabled={disabled} onClick={onDelete} />
        </div>
      </div>
    </div>
  );
}

function OptionEditor({
  questionId,
  options,
  onChanged,
  disabled,
}: {
  questionId: string;
  options: OptionDraft[];
  onChanged: () => void;
  disabled: boolean;
}) {
  const t = useT();
  const action = useAction(onChanged);

  function patch(row: OptionDraft, changes: Partial<OptionRow>) {
    void action.run(
      `opt:${row.id}`,
      () =>
        saveOption({
          id: row.id,
          question_id: row.question_id,
          value_key: row.value_key,
          label: row.label,
          description: row.description,
          order_index: row.order_index,
          is_active: row.is_active,
          domain_weights: row.domain_weights,
          career_weights: row.career_weights,
          ...changes,
        }),
      t('Variant yangilandi.')
    );
  }

  return (
    <div className="space-y-3">
      {action.notice && <Note tone={action.notice.tone === 'good' ? 'good' : 'error'}>{action.notice.text}</Note>}
      {!options.length && <p className="text-sm text-keleshek-muted">{t('Variantlar yoʻq — quyidan qoʻshing.')}</p>}
      {options.map(o => (
        <OptionRowForm
          key={o.id}
          row={o}
          disabled={disabled}
          busy={action.busy === `opt:${o.id}`}
          onSave={changes => patch(o, changes)}
          onDelete={() => void action.run(`del:${o.id}`, () => deleteOption(o.id), t('Variant oʻchirildi.'))}
        />
      ))}
      <Button
        size="sm"
        variant="soft"
        icon={Plus}
        disabled={disabled}
        busy={action.busy === 'add'}
        onClick={() =>
          void action.run(
            'add',
            () =>
              saveOption({
                question_id: questionId,
                value_key: `variant_${options.length + 1}`,
                label: 'Yangi variant',
                description: null,
                order_index: options.length,
                is_active: false,
                domain_weights: {},
                career_weights: {},
              }),
            t('Variant qoʻshildi (faol emas holatda).')
          )
        }
      >
        {t('Variant qoʻshish')}
      </Button>
    </div>
  );
}

function QuestionEditor({
  question,
  codes,
  onClose,
  onSaved,
  disabled,
}: {
  question: QuestionRow | 'new';
  codes: QuestionRow[];
  onClose: () => void;
  onSaved: () => void;
  disabled: boolean;
}) {
  const t = useT();
  const isNew = question === 'new';
  const [draft, setDraft] = useState<Partial<QuestionRow>>(
    isNew
      ? { category: 'interests', question_type: 'single_select', min_select: 1, is_required: true, is_active: false, engine_version: ENGINE_VERSION, order_index: 999 }
      : { ...question }
  );
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const optionsState = useAdminLoad<OptionDraft[]>(
    async () => {
      if (isNew) return { data: [], error: null };
      const res = await listOptions([question.id]);
      if (res.error) return { data: null, error: res.error };
      return {
        data: (res.data ?? []).map(o => ({
          ...o,
          domain_weights: (o.domain_weights ?? {}) as Record<string, number>,
          career_weights: (o.career_weights ?? {}) as Record<string, number>,
        })) as OptionDraft[],
        error: null,
      };
    },
    [isNew ? 'new' : question.id]
  );

  const [scaleText, setScaleText] = useState(() =>
    !isNew && question.scale_config && Object.keys(question.scale_config).length ? JSON.stringify(question.scale_config) : ''
  );
  const [scaleError, setScaleError] = useState<string | null>(null);
  /** Adaptiv shox shartlari — bo'sh bo'lsa savol har doim ko'rinadi. */
  const [branchText, setBranchText] = useState(() => {
    if (isNew) return '';
    const parsed = parseConditions(question.show_if);
    return parsed?.length ? JSON.stringify(parsed) : '';
  });
  const [branchError, setBranchError] = useState<string | null>(null);
  const set = <K extends keyof QuestionRow>(key: K, value: QuestionRow[K]) => setDraft(d => ({ ...d, [key]: value }));

  async function submit() {
    if (!draft.code?.trim() || !draft.prompt?.trim()) {
      setError(t('code va savol matni majburiy.'));
      return;
    }
    if (draft.order_index === undefined || draft.order_index === null) {
      setError(t('order_index — savol tartibi.'));
      return;
    }
    let scale = draft.scale_config ?? null;
    if (scaleText.trim()) {
      try {
        scale = JSON.parse(scaleText) as Record<string, unknown>;
        setScaleError(null);
      } catch {
        setScaleError(t('scale_config — toʻgʻri JSON kiriting.'));
        return;
      }
    }
    let branch: ReturnType<typeof parseConditions> | null = null;
    if (branchText.trim()) {
      try {
        branch = parseConditions(JSON.parse(branchText) as unknown) ?? null;
      } catch {
        setBranchError(t('show_if — massiv JSON boʻlishi kerak.'));
        return;
      }
      if (!branch) {
        setBranchError(t('show_if — [{"when":"INT-07","options":["coding"]}] koʻrinishida yozing.'));
        return;
      }
      const ownCode = isNew ? '' : question.code.toUpperCase();
      const bad = branch.find(c => {
        const trigger = codes.find(q => (q.code ?? '').toUpperCase() === c.when.toUpperCase());
        if (!trigger || trigger.code.toUpperCase() === ownCode) return true;
        return (trigger.order_index ?? 0) >= (draft.order_index ?? 0);
      });
      if (bad) {
        setBranchError(t('Shox sharti yaroqsiz: „{code}“ bankda yoʻq yoki bu savoldan keyin turadi.', { code: bad.when }));
        return;
      }
      setBranchError(null);
    }
    setBusy(true);
    setError(null);
    const res = await saveQuestion({
      ...draft,
      id: isNew ? undefined : question.id,
      scale_config: scale,
      show_if: branch,
      code: draft.code.trim().toUpperCase(),
      prompt: draft.prompt.trim(),
    } as Partial<QuestionRow> & { id?: string });
    setBusy(false);
    if (res.error) setError(res.error);
    else onSaved();
  }

  return (
    <Modal
      open
      wide
      title={isNew ? t('Yangi savol') : t('Savol — {code}', { code: question.code })}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            {t('Yopish')}
          </Button>
          <Button icon={Save} busy={busy} onClick={submit}>
            {t('Saqlash')}
          </Button>
        </>
      }
    >
      {error && <Note tone="error">{error}</Note>}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t('Kod * (masalan INT-05)')}>
          <TextInput value={draft.code ?? ''} onChange={v => set('code', v)} />
        </Field>
        <Field label={t('Boʻlim')}>
          <Select value={draft.category ?? 'interests'} onChange={v => set('category', v)} options={CATEGORIES.map(c => ({ value: c, label: t(CAT_LABEL[c]) }))} />
        </Field>
        <Field label={t('Savol matni *')} className="sm:col-span-2">
          <TextArea value={draft.prompt ?? ''} onChange={v => set('prompt', v)} rows={2} />
        </Field>
        <Field label={t('Yordam matni')} className="sm:col-span-2">
          <TextInput value={draft.help_text ?? ''} onChange={v => set('help_text', v)} />
        </Field>
        <Field label={t('Turi')}>
          <Select value={draft.question_type ?? 'single_select'} onChange={v => set('question_type', v)} options={TYPES.map(o => ({ value: o.value, label: t(o.label) }))} />
        </Field>
        <Field label={t('Tartib (order_index) *')}>
          <NumberInput value={draft.order_index ?? null} onChange={v => set('order_index', v ?? 0)} min={0} />
        </Field>
        <Field label={t('Kamida variantlar soni')}>
          <NumberInput value={draft.min_select ?? 1} onChange={v => set('min_select', v)} min={0} />
        </Field>
        <Field label={t('Eng koʻp variantlar soni')} hint={t('Boʻsh — cheksiz.')}>
          <NumberInput value={draft.max_select ?? null} onChange={v => set('max_select', v)} min={0} />
        </Field>
        <Field label="engine_version" hint={t('Scoring versiyasi — natijalar shu belgi bilan saqlanadi.')}>
          <TextInput value={draft.engine_version ?? ''} onChange={v => set('engine_version', v)} />
        </Field>
        <Field label="scale_config (JSON)" hint={'slider ' + t('turi uchun:') + ' {"min":0,"max":10}'} className="sm:col-span-2">
          <TextInput value={scaleText} onChange={setScaleText} placeholder="{}" />
          {scaleError && <span className="mt-1 block text-xs font-semibold text-red-600">{scaleError}</span>}
        </Field>
        <Field
          label="show_if (JSON)"
          hint={t('Boʻsh qoldirilsa savol har doim koʻrinadi; toʻldirilsa faqat shu javoblardan keyin ochiladi.')}
          className="sm:col-span-2"
        >
          <TextInput value={branchText} onChange={setBranchText} placeholder={'[{"when":"INT-07","options":["coding"]}]'} />
          {branchError && <span className="mt-1 block text-xs font-semibold text-red-600">{branchError}</span>}
        </Field>
        <Field label={t('Majburiy savol')}>
          <Toggle checked={draft.is_required ?? true} onChange={v => set('is_required', v)} label={draft.is_required === false ? t('ixtiyoriy') : t('majburiy')} />
        </Field>
        <Field label={t('Faol (testga kiradi)')}>
          <Toggle checked={draft.is_active ?? true} onChange={v => set('is_active', v)} label={draft.is_active ? t('faol') : t('faol emas')} />
        </Field>
      </div>

      {!isNew && (
        <div className="space-y-3 border-t border-keleshek-border pt-4">
          <p className="text-xs font-bold uppercase tracking-wide text-keleshek-muted">
            {t('Variantlar ({n})', { n: optionsState.data?.length ?? 0 })}
          </p>
          {optionsState.loading ? (
            <Rows count={2} />
          ) : (
            <OptionEditor questionId={question.id} options={optionsState.data ?? []} onChanged={optionsState.reload} disabled={disabled} />
          )}
        </div>
      )}

      {isNew && (
        <Note tone="info">
          {t('Savol saqlangach ochiladi — variantlar va RIASEC ogʻirliklari shundan keyin kiritiladi (variant savolga bogʻlangan).')}
        </Note>
      )}
    </Modal>
  );
}

export function QuestionsSection({ access }: { access: AdminAccess }) {
  const t = useT();
  const [category, setCategory] = useState('');
  const [q, setQ] = useState('');
  const [editor, setEditor] = useState<QuestionRow | 'new' | null>(null);
  const [deleting, setDeleting] = useState<QuestionRow | null>(null);
  const action = useAction();
  const list = useAdminLoad(listQuestions, []);

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return (list.data ?? []).filter(row => {
      if (category && row.category !== category) return false;
      if (!needle) return true;
      return row.prompt.toLowerCase().includes(needle) || row.code.toLowerCase().includes(needle);
    });
  }, [list.data, category, q]);

  const byCategory = useMemo(() => {
    const map = new Map<string, { total: number; active: number }>();
    (list.data ?? []).forEach(row => {
      const cur = map.get(row.category) ?? { total: 0, active: 0 };
      cur.total += 1;
      if (row.is_active) cur.active += 1;
      map.set(row.category, cur);
    });
    return map;
  }, [list.data]);

  const activeCount = (list.data ?? []).filter(r => r.is_active).length;
  const readOnly = !access.can.question_write;

  return (
    <div className="space-y-5">
      {action.notice && <Note tone={action.notice.tone === 'good' ? 'good' : 'error'}>{action.notice.text}</Note>}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {(list.data ?? []).length === 0 && !list.loading ? (
          <Note tone="warn">{t('Bazada savollar yoʻq — `supabase/seed.sql` yoki Faza 3 seedini qoʻllang.')}</Note>
        ) : (
          CATEGORIES.map(c => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(category === c ? '' : c)}
              className={`clay rounded-4xl bg-white p-4 text-left transition-transform hover:-translate-y-0.5 ${
                category === c ? 'ring-2 ring-keleshek-purple' : ''
              }`}
            >
              <p className="text-sm font-semibold text-keleshek-ink">{t(CAT_LABEL[c])}</p>
              <p className="mt-1 text-xs text-keleshek-muted">
                {t('{active} faol / {total} ta savol', { active: fmtNum(byCategory.get(c)?.active ?? 0), total: fmtNum(byCategory.get(c)?.total ?? 0) })}
              </p>
            </button>
          ))
        )}
      </div>

      <SectionCard
        title={t('Kasb testi savollari')}
        description={t('Jami {total} ta, faol {active} ta. Ogʻirliklar RIASEC boʻyicha: {domains}.', { total: fmtNum(list.data?.length ?? 0), active: fmtNum(activeCount), domains: DOMAINS.join(', ') })}
        actions={
          <>
            <Button size="sm" variant="ghost" icon={RefreshCw} onClick={list.reload} busy={list.loading || list.reloading}>
              {t('Yangilash')}
            </Button>
            <Button size="sm" icon={Plus} disabled={readOnly} onClick={() => setEditor('new')}>
              {t('Savol qoʻshish')}
            </Button>
          </>
        }
      >
        <Note>
          <p>
            {t('Bu jadval — testning joriy banki.')} <code>Test.tsx</code>{' '}
            {t('savollarni shu yerdan oʻqiydi: matn, tartib va variantlar tahriri oʻquvchiga darhol yetib boradi.')}
          </p>
          <p>
            {t('Ogʻirlikni oʻzgartirsangiz yoki savolni oʻchirsangiz ballar ham oʻzgaradi — javoblar shu bank boʻyicha baholanadi.')}{' '}
            <code>npm run verify:bank</code> {t('bazadagi bankni kod ichidagi statik bank bilan solishtiradi: baza toʻliq boʻlmasa ilova statik bankka qaytadi va oʻquvchi boshqa natija oladi.')}
          </p>
        </Note>
        <div className="flex flex-wrap items-center gap-2">
          <SearchBox value={q} onChange={setQ} placeholder={t('Kod yoki matn boʻyicha')} />
          <Select className="w-52" value={category} onChange={setCategory} placeholder={t('Barcha boʻlimlar')} options={CATEGORIES.map(c => ({ value: c, label: t(CAT_LABEL[c]) }))} />
        </div>

        {list.loading ? (
          <Rows count={6} />
        ) : list.error ? (
          <Note tone="error">{t('Savollar yuklanmadi:')} {list.error}</Note>
        ) : (
          <DataTable
            rows={rows}
            keyOf={r => r.id}
            empty={t('Mos savol yoʻq.')}
            columns={[
              { key: 'order', label: '#', render: r => <span className="tabular-nums text-keleshek-muted">{r.order_index}</span> },
              {
                key: 'code',
                label: t('Kod'),
                render: r => (
                  <div className="min-w-[120px]">
                    <p className="font-semibold text-keleshek-ink">{r.code}</p>
                    <p className="text-xs text-keleshek-muted">{CAT_LABEL[r.category] ? t(CAT_LABEL[r.category]) : r.category}</p>
                  </div>
                ),
              },
              // Savol matni — kontent; kalitlar assessment-bank oʻtini yozadi.
              { key: 'prompt', label: t('Savol'), render: r => <span className="line-clamp-2 max-w-[380px]">{t(r.prompt)}</span> },
              { key: 'type', label: t('Turi'), render: r => <Badge tone="info">{t(TYPES.find(o => o.value === r.question_type)?.label ?? r.question_type)}</Badge> },
              {
                key: 'select',
                label: t('Tanlov'),
                render: r => <span className="tabular-nums text-keleshek-muted">{r.min_select ?? 0}–{r.max_select ?? '∞'}</span>,
              },
              { key: 'engine', label: t('Versiya'), render: r => <span className="text-xs text-keleshek-muted">{r.engine_version}</span> },
              {
                key: 'active',
                label: t('Holat'),
                render: r => (
                  <div className="flex items-center gap-2">
                    <Toggle
                      checked={r.is_active}
                      disabled={readOnly}
                      label={r.is_active ? t('faol') : t('oʻchirilgan')}
                      onChange={async v => {
                        const ok = await action.run(`act:${r.id}`, () => saveQuestion({ id: r.id, is_active: v }), v ? t('Savol yoqildi.') : t('Savol oʻchirildi.'));
                        if (ok) list.reload();
                      }}
                    />
                    {!r.is_required && <Badge tone="warn">{t('ixtiyoriy')}</Badge>}
                    {(parseConditions(r.show_if)?.length ?? 0) > 0 && <Badge tone="info">{t('shox')}</Badge>}
                  </div>
                ),
              },
              {
                key: 'actions',
                label: '',
                className: 'text-right',
                render: r => (
                  <div className="flex justify-end gap-1.5">
                    <IconButton icon={Pencil} label={t('Tahrirlash')} onClick={() => setEditor(r)} disabled={readOnly} />
                    <IconButton icon={Trash2} label={t('Oʻchirish')} tone="danger" onClick={() => setDeleting(r)} disabled={readOnly} />
                  </div>
                ),
              },
            ]}
          />
        )}
      </SectionCard>

      <Note tone="warn">
        {t('Savolni yoki ogʻirliklarni oʻzgartirish')} <strong>{t('eski natijalarni qayta hisoblamaydi')}</strong>
        {': ' + t('urinishlar snapshot sifatida saqlanadi. Yangi ballar oʻzgarishi uchun')} <code>engine_version</code>
        {t('ni koʻtarishni unutmang — foydalanuvchiga "natijangiz yangi versiyaning birinchi testi" deb koʻrsatiladi.')}
      </Note>

      {editor && (
        <QuestionEditor
          question={editor}
          codes={list.data ?? []}
          disabled={readOnly}
          onClose={() => setEditor(null)}
          onSaved={() => {
            setEditor(null);
            list.reload();
            action.setNotice({ tone: 'good', text: t('Savol saqlandi.') });
          }}
        />
      )}

      {deleting && (
        <ConfirmPanel
          title={t('Savolni oʻchirish')}
          description={t('“{code}” va unga bogʻliq variantlar oʻchadi. Eski urinishlardagi javoblar qoldigʻi (assessment_answers) kasqad bilan buzilishi mumkin — shuning uchun koʻpincha faqat oʻchirib qoʻyish (is_active=false) yetarli.', { code: deleting.code })}
          confirmLabel={t('Baribir oʻchirish')}
          word={deleting.code}
          busy={action.busy === 'delq'}
          onCancel={() => setDeleting(null)}
          onConfirm={async () => {
            const ok = await action.run('delq', () => deleteQuestion(deleting.id), t('Savol oʻchirildi.'));
            if (ok) {
              setDeleting(null);
              list.reload();
            }
          }}
        />
      )}

      <p className="text-xs text-keleshek-muted">
        {t('Har bir yozuv serverda')} <code>require_admin('question_write')</code>{' '}
        {t("va RLS policyʼlari orqali tekshiriladi — brauzerdagi rol belgisi faqat tugmalarni yoqish/yashirish uchun xizmat qiladi.")}
      </p>
    </div>
  );
}
