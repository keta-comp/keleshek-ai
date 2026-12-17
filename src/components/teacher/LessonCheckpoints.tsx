/**
 * Dars ichidagi tekshiruv savollari (checkpoint).
 *
 * Ustoz videoning muayyan soniyasiga savol qo'yadi: pleyer shu joyda
 * to'xtaydi, o'quvchi javobni SERVERGA yuboradi (`grade_checkpoint`) —
 * to'g'ri variant brauzerga hech qachon tushmaydi. Savol va javob bitta
 * funksiya ichida yoziladi, shuning uchun javobsiz savol qolmaydi.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Check, Loader2, Pencil, Plus, ShieldAlert, Trash2, X } from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import { useT } from '../../i18n/hooks';
import { cn } from '../../lib/utils';

interface CheckpointRow {
  id: string;
  question: string;
  options: string[];
  at_seconds: number | null;
  correct_answer: string | null;
  explanation: string | null;
}

interface Draft {
  id: string | null;
  at: string;
  question: string;
  options: string;
  correct: string;
  explanation: string;
}

const EMPTY_DRAFT: Draft = { id: null, at: '', question: '', options: '', correct: '', explanation: '' };

/** `1:30` yoki `90` → soniya. Yaroqsiz boʻlsa null. */
function parseSeconds(value: string): number | null {
  const parts = value.split(':').map(p => p.trim());
  if (!parts.length || parts.some(p => p === '' || !/^\d+$/.test(p))) return null;
  const total = parts.reduce((acc, p) => acc * 60 + Number(p), 0);
  return total >= 0 && total < 86400 ? total : null;
}

function formatSeconds(value: number): string {
  const mins = Math.floor(value / 60);
  return `${mins}:${String(value % 60).padStart(2, '0')}`;
}

export default function LessonCheckpoints({
  lessonId,
  lessonTitle,
  durationSec,
  synced,
  onClose,
}: {
  lessonId: string;
  lessonTitle: string;
  durationSec: number;
  synced: boolean;
  onClose: () => void;
}) {
  const t = useT();
  const [rows, setRows] = useState<CheckpointRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const reload = useCallback(async () => {
    if (!isSupabaseConfigured) return;
    const { data, error: loadError } = await supabase.rpc('teacher_lesson_checkpoints', { p_lesson_id: lessonId });
    if (loadError) {
      setError(t('Savollarni oʻqib boʻlmadi — qayta urinib koʻring.'));
      setRows([]);
      return;
    }
    const list = Array.isArray(data) ? (data as unknown as CheckpointRow[]) : [];
    setRows(
      list.map(r => ({
        ...r,
        options: Array.isArray(r.options) ? r.options.map(String) : [],
      })),
    );
  }, [lessonId, t]);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError(null);
    void reload().finally(() => {
      if (alive) setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, [reload]);

  const optionList = useMemo(
    () => draft.options.split('\n').map(o => o.trim()).filter(Boolean),
    [draft.options],
  );

  const startEdit = (row: CheckpointRow) => {
    setError(null);
    setDraft({
      id: row.id,
      at: row.at_seconds === null ? '' : formatSeconds(row.at_seconds),
      question: row.question,
      options: row.options.join('\n'),
      correct: row.correct_answer ?? '',
      explanation: row.explanation ?? '',
    });
  };

  const save = async () => {
    if (saving) return;
    const seconds = parseSeconds(draft.at.trim());
    if (seconds === null) {
      setError(t('Vaqtni koʻrsating — masalan, 1:30.'));
      return;
    }
    if (durationSec > 0 && seconds >= Math.round(durationSec / 60) * 60) {
      setError(t('Vaqt video davomiyligidan oshmasin.'));
      return;
    }
    if (draft.question.trim().length < 3) {
      setError(t('Savol matnini yozing.'));
      return;
    }
    if (optionList.length < 2) {
      setError(t('Kamida 2 ta variant kerak — har qatorga bittadan.'));
      return;
    }
    if (!optionList.includes(draft.correct)) {
      setError(t('Toʻgʻri javobni tanlang.'));
      return;
    }
    setSaving(true);
    setError(null);
    const { error: saveError } = await supabase.rpc('save_lesson_checkpoint', {
      p_lesson_id: lessonId,
      p_id: draft.id,
      p_question: draft.question.trim(),
      p_options: optionList,
      p_correct: draft.correct,
      p_explanation: draft.explanation.trim() || null,
      p_at_seconds: seconds,
    });
    setSaving(false);
    if (saveError) {
      setError(t('Savol yozilmadi: {detail}', { detail: saveError.message }));
      return;
    }
    setDraft(EMPTY_DRAFT);
    await reload();
  };

  const remove = async (id: string) => {
    setError(null);
    const { data, error: delError } = await supabase.rpc('delete_lesson_checkpoint', { p_id: id });
    if (delError) {
      setError(t('Savol oʻchirilmadi — qayta urinib koʻring.'));
      return;
    }
    if ((data as { deleted?: boolean } | null)?.deleted !== true) {
      setError(t('Bu savol sizning kursingizga tegishli emas.'));
    }
    if (draft.id === id) setDraft(EMPTY_DRAFT);
    await reload();
  };

  return (
    <div className="border-t border-keleshek-border bg-keleshek-surface px-4 py-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-keleshek-ink">{t('Tekshiruv savollari')}</p>
          <p className="mt-0.5 text-xs leading-relaxed text-keleshek-muted">
            {t('Video belgilangan vaqtda toʻxtaydi va oʻquvchi javob beraguncha davom etmaydi.')}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={t('Yopish')}
          className="rounded-lg p-1.5 text-keleshek-muted hover:bg-white hover:text-keleshek-ink"
        >
          <X size={14} />
        </button>
      </div>

      {!synced ? (
        <p className="mt-3 flex items-start gap-2 rounded-2xl bg-white p-3 text-xs leading-relaxed text-keleshek-muted">
          <ShieldAlert size={14} className="mt-0.5 shrink-0 text-amber-600" />
          {t('Dars hali serverda yoʻq — kursni eʼlon qilgach savol qoʻshing.')}
        </p>
      ) : (
        <>
          {loading ? (
            <p className="mt-4 flex items-center gap-2 text-xs text-keleshek-muted">
              <Loader2 size={13} className="animate-spin" /> {t('Savollar yuklanmoqda...')}
            </p>
          ) : rows.length === 0 ? (
            <p className="mt-4 text-xs text-keleshek-muted">{t('Bu darsda hali savol yoʻq.')}</p>
          ) : (
            <ul className="mt-3 space-y-2">
              {rows.map(row => (
                <li key={row.id} className="rounded-2xl bg-white p-3">
                  <div className="flex items-start gap-3">
                    <span className="shrink-0 rounded-full bg-keleshek-purple-glow px-2 py-0.5 text-[12px] font-bold text-keleshek-purple-dark">
                      {row.at_seconds === null ? '—' : formatSeconds(row.at_seconds)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-keleshek-ink">{row.question}</p>
                      <ul className="mt-1 space-y-0.5">
                        {row.options.map((opt, i) => (
                          <li
                            key={`${opt}-${i}`}
                            className={cn(
                              'flex items-center gap-1.5 text-xs',
                              opt === row.correct_answer ? 'font-semibold text-emerald-700' : 'text-keleshek-muted',
                            )}
                          >
                            {opt === row.correct_answer && <Check size={11} />}
                            {opt}
                          </li>
                        ))}
                      </ul>
                      {row.explanation && (
                        <p className="mt-1 text-xs italic leading-relaxed text-keleshek-muted">{row.explanation}</p>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => startEdit(row)}
                        aria-label={t('Tahrirlash')}
                        className="rounded-lg border border-keleshek-border p-1.5 text-keleshek-purple-dark hover:bg-keleshek-purple-glow"
                      >
                        <Pencil size={12} />
                      </button>
                      <button
                        type="button"
                        onClick={() => void remove(row.id)}
                        aria-label={t('Oʻchirish')}
                        className="rounded-lg border border-red-100 p-1.5 text-red-500 hover:bg-red-50"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-4 space-y-3 rounded-2xl bg-white p-3">
            <p className="text-sm font-semibold text-keleshek-ink">
              {draft.id ? t('Savolni tahrirlash') : t('Yangi savol')}
              <span className="ml-1 font-normal text-xs text-keleshek-muted">{lessonTitle}</span>
            </p>
            <div className="grid gap-3 sm:grid-cols-[120px_1fr]">
              <label className="text-xs">
                <span className="block font-medium text-keleshek-ink">{t('Vaqit (mm:ss)')}</span>
                <input
                  value={draft.at}
                  onChange={e => setDraft(p => ({ ...p, at: e.target.value }))}
                  placeholder="1:30"
                  className="mt-1 w-full rounded-xl border border-keleshek-border px-3 py-2 text-sm text-keleshek-ink"
                />
              </label>
              <label className="text-xs">
                <span className="block font-medium text-keleshek-ink">{t('Savol')}</span>
                <input
                  value={draft.question}
                  onChange={e => setDraft(p => ({ ...p, question: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-keleshek-border px-3 py-2 text-sm text-keleshek-ink"
                />
              </label>
            </div>
            <label className="block text-xs">
              <span className="block font-medium text-keleshek-ink">{t('Variantlar (har qatorga bittadan)')}</span>
              <textarea
                value={draft.options}
                onChange={e => {
                  const options = e.target.value;
                  setDraft(p => ({ ...p, options, correct: p.correct && options.split('\n').map(o => o.trim()).includes(p.correct) ? p.correct : '' }));
                }}
                rows={4}
                className="mt-1 w-full rounded-xl border border-keleshek-border px-3 py-2 text-sm text-keleshek-ink"
              />
            </label>
            {optionList.length >= 2 && (
              <div>
                <p className="text-xs font-medium text-keleshek-ink">{t('Toʻgʻri javob')}</p>
                <div className="mt-1 flex flex-wrap gap-2">
                  {optionList.map((opt, i) => (
                    <button
                      key={`${opt}-${i}`}
                      type="button"
                      onClick={() => setDraft(p => ({ ...p, correct: opt }))}
                      className={cn(
                        'rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                        draft.correct === opt
                          ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                          : 'border-keleshek-border text-keleshek-muted hover:bg-keleshek-surface',
                      )}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <label className="block text-xs">
              <span className="block font-medium text-keleshek-ink">{t('Izoh (ixtiyoriy)')}</span>
              <input
                value={draft.explanation}
                onChange={e => setDraft(p => ({ ...p, explanation: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-keleshek-border px-3 py-2 text-sm text-keleshek-ink"
              />
            </label>

            {error && <p className="text-xs font-medium text-red-600">{error}</p>}

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void save()}
                disabled={saving}
                className="btn-primary btn-k inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold text-white disabled:opacity-40"
              >
                {saving ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
                {draft.id ? t('Saqlash') : t("Savolni qo'shish")}
              </button>
              {draft.id && (
                <button
                  type="button"
                  onClick={() => {
                    setDraft(EMPTY_DRAFT);
                    setError(null);
                  }}
                  className="rounded-xl border border-keleshek-border px-3 py-2 text-sm font-semibold text-keleshek-muted hover:bg-keleshek-surface"
                >
                  {t('Bekor qilish')}
                </button>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
