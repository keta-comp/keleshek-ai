/**
 * «Fikr va tavsiyalar» paneli — o'quvchi sahifasi va o'qituvchi tabida
 * bir xil ishlatiladi.
 *
 * Ikki qism: murojaat yozish (tur + matn) va foydalanuvchining o'z
 * yuborganlari ro'yxati (holat + kelgan javob). Ro'yxat RLS orqali keladi:
 * brauzer «faqat mening» deb filtr qilmaydi, server shunday qaytaradi.
 *
 * Halollik: «javob beriladi», «24 soat ichida» kabi va'da yozilmagan —
 * holat faqat admin haqiqatan belgilaganida o'zgaradi.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Lightbulb, MessageSquareText, RefreshCw, Send, ShieldQuestion, TriangleAlert } from 'lucide-react';
import { useT } from '../i18n/hooks';
import { formatDateTime } from '../i18n/format';
import { useAuthStore } from '../stores/authStore';
import { cn } from '../lib/utils';
import { EmptyState, LoadingState } from './shared/StateViews';
import {
  FEEDBACK_ERROR_KEY,
  listMyFeedback,
  submitFeedback,
  type FeedbackKind,
  type FeedbackRow,
  type FeedbackStatus,
} from '../lib/feedbackApi';

const KINDS: { value: FeedbackKind; label: string; icon: typeof Lightbulb; hint: string }[] = [
  { value: 'fikr', label: 'Fikr', icon: MessageSquareText, hint: 'Platforma haqidagi umumiy fikringiz' },
  // Kalit «Tavsiya» emas: «Tavsiya etilgan OTMlar» kaliti bilan urishib,
  // boshqa tillarda "Recommended" bo'lib chiqardi.
  { value: 'tavsiya', label: 'Taklif', icon: Lightbulb, hint: 'Nima qoʻshilishini xohlaysiz' },
  { value: 'xato', label: 'Xato', icon: TriangleAlert, hint: 'Ishlamayotgan yoki noto‘g‘ri ko‘rsatilgan joy' },
];

const STATUS_TONE: Record<FeedbackStatus, string> = {
  yangi: 'bg-violet-50 text-violet-700 ring-violet-200',
  korildi: 'bg-sky-50 text-sky-800 ring-sky-200',
  javob: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  yopilgan: 'bg-slate-100 text-slate-700 ring-slate-300',
};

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

const FIELD_CLS =
  'mt-1.5 w-full rounded-2xl border border-keleshek-border bg-keleshek-surface px-4 py-3 text-sm text-keleshek-ink outline-none transition-colors placeholder:text-keleshek-muted/80 focus:border-keleshek-purple focus:bg-white focus:ring-4 focus:ring-keleshek-purple/12';

const MIN_LEN = 10;
const MAX_LEN = 2000;

export default function FeedbackPanel() {
  const t = useT();
  const { user } = useAuthStore();
  const [kind, setKind] = useState<FeedbackKind>('fikr');
  const [text, setText] = useState('');
  const [rows, setRows] = useState<FeedbackRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'good' | 'error'; text: string } | null>(null);

  const refresh = useCallback(async () => {
    const res = await listMyFeedback();
    setRows(res.rows);
    setLoadError(Boolean(res.error));
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    void refresh();
  }, [user, refresh]);

  const trimmed = text.trim();
  const canSend = trimmed.length >= MIN_LEN && trimmed.length <= MAX_LEN && !sending;

  async function send() {
    if (!canSend) return;
    setSending(true);
    setNotice(null);
    const res = await submitFeedback(kind, trimmed, window.location.pathname);
    setSending(false);
    if (!res.ok) {
      setNotice({
        tone: 'error',
        text: t(FEEDBACK_ERROR_KEY[res.error ?? ''] ?? 'Murojaatni yuborib bo‘lmadi. Qayta urinib ko‘ring.'),
      });
      return;
    }
    setText('');
    setNotice({ tone: 'good', text: t('Murojaatingiz qabul qilindi. Quyida holatini kuzatishingiz mumkin.') });
    void refresh();
  }

  const counter = useMemo(() => {
    const n = trimmed.length;
    if (n === 0) return null;
    if (n < MIN_LEN) return { tone: 'warn', text: t('Kamida {n} ta belgi', { n: MIN_LEN - n }) };
    if (n > MAX_LEN) return { tone: 'error', text: t('{n} belgidan ortiqcha', { n: n - MAX_LEN }) };
    return { tone: 'muted', text: `${n} / ${MAX_LEN}` };
  }, [trimmed.length, t]);

  if (!user) {
    return (
      <EmptyState
        icon={ShieldQuestion}
        title={t('Fikr yozish uchun tizimga kiring')}
        description={t('Murojaat profilingizga bog‘lanadi — shunda javob sizga yetib boradi.')}
        action={{ label: t('Kirish'), to: '/kirish?redirect=/fikr' }}
      />
    );
  }

  return (
    <div className="space-y-6">
      <section className="clay clay-flat rounded-4xl bg-white p-5 sm:p-6">
        <h3 className="font-display text-base font-bold tracking-tight text-keleshek-ink">
          {t('Murojaatingizni yozing')}
        </h3>
        <p className="mt-1 text-sm text-keleshek-muted">
          {t('Matn jamoaga yetib boradi va quyidagi ro‘yxatda saqlanadi.')}
        </p>

        <div className="mt-4 flex flex-wrap gap-2" role="radiogroup" aria-label={t('Murojaat turi')}>
          {KINDS.map(item => {
            const active = kind === item.value;
            return (
              <button
                key={item.value}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setKind(item.value)}
                className={cn(
                  'inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-[13px] font-bold transition-colors',
                  active
                    ? 'border-keleshek-purple-dark bg-keleshek-purple-dark text-white'
                    : 'border-keleshek-border bg-keleshek-surface text-keleshek-muted hover:text-keleshek-ink'
                )}
              >
                <item.icon size={14} />
                {t(item.label)}
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-xs text-keleshek-muted">{t(KINDS.find(k => k.value === kind)?.hint ?? '')}</p>

        <label className="block">
          <span className="sr-only">{t('Murojaat matni')}</span>
          <textarea
            value={text}
            onChange={e => setText(e.target.value)}
            rows={5}
            maxLength={MAX_LEN + 200}
            placeholder={t('Masalan: reja sahifasida keyingi hafta qaysi kundaligi ko‘rinmaydi…')}
            className={FIELD_CLS}
          />
        </label>

        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => void send()}
            disabled={!canSend}
            className={cn(
              'btn-k btn-primary inline-flex items-center gap-2 rounded-2xl px-5 py-2.5 text-sm',
              !canSend && 'cursor-not-allowed opacity-60'
            )}
          >
            {sending ? <RefreshCw size={15} className="animate-spin" /> : <Send size={15} />}
            {sending ? t('Yuborilmoqda…') : t('Yuborish')}
          </button>
          {counter && (
            <span
              className={cn(
                'text-xs tabular-nums',
                counter.tone === 'error' ? 'text-red-600' : counter.tone === 'warn' ? 'text-amber-700' : 'text-keleshek-muted'
              )}
            >
              {counter.text}
            </span>
          )}
        </div>

        {notice && (
          <motion.p
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            className={cn(
              'mt-4 flex items-start gap-2 rounded-2xl px-4 py-3 text-sm',
              notice.tone === 'good' ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-700'
            )}
          >
            {notice.tone === 'good' ? <Check size={15} className="mt-0.5 shrink-0" /> : <TriangleAlert size={15} className="mt-0.5 shrink-0" />}
            <span>{notice.text}</span>
          </motion.p>
        )}
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between gap-3">
          <h3 className="font-display text-base font-bold tracking-tight text-keleshek-ink">
            {t('Mening murojaatlarim')}
            {rows.length > 0 && <span className="ml-2 text-sm font-semibold text-keleshek-muted">{rows.length}</span>}
          </h3>
          <button
            type="button"
            onClick={() => void refresh()}
            className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-keleshek-muted transition-colors hover:bg-white hover:text-keleshek-ink"
          >
            <RefreshCw size={13} className={loading ? 'animate-spin' : undefined} />
            {t('Yangilash')}
          </button>
        </div>

        {loading ? (
          <LoadingState label={t('Murojaatlar yuklanmoqda...')} />
        ) : loadError ? (
          <EmptyState
            icon={TriangleAlert}
            title={t('Murojaatlarni o‘qib bo‘lmadi')}
            description={t('Server javob bermadi — internet aloqasini tekshirib, qayta urinib ko‘ring.')}
            action={{ label: t('Qayta urinish'), onClick: () => void refresh() }}
          />
        ) : rows.length === 0 ? (
          <EmptyState
            icon={MessageSquareText}
            title={t('Hali murojaat yubormagansiz')}
            description={t('Yuqoridagi maydonga fikringizni yozing — u shu yerda holati bilan turadi.')}
          />
        ) : (
          <ul className="space-y-3">
            {rows.map(row => (
              <li key={row.id} className="clay clay-flat rounded-3xl bg-white p-4 sm:p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-keleshek-purple-glow px-2.5 py-1 text-[12px] font-bold text-keleshek-purple-dark">
                    {t(KIND_LABEL[row.kind])}
                  </span>
                  <span
                    className={cn(
                      'rounded-full px-2.5 py-1 text-[12px] font-bold ring-1',
                      STATUS_TONE[row.status] ?? STATUS_TONE.yangi
                    )}
                  >
                    {t(STATUS_LABEL[row.status])}
                  </span>
                  <span className="ml-auto text-xs text-keleshek-muted">{formatDateTime(row.created_at)}</span>
                </div>
                <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-keleshek-ink">{row.message}</p>
                {row.admin_reply && (
                  <div className="mt-3 rounded-2xl border-l-4 border-keleshek-purple bg-keleshek-surface px-4 py-3">
                    <p className="text-[12px] font-bold uppercase tracking-wide text-keleshek-muted">
                      {t('Javob')}
                      {row.replied_at && ` · ${formatDateTime(row.replied_at)}`}
                    </p>
                    <p className="mt-1 whitespace-pre-wrap text-sm text-keleshek-ink">{row.admin_reply}</p>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <p className="text-xs leading-relaxed text-keleshek-muted">
        {t('Murojaatingiz faqat platforma jamoasi uchun — bu shikoyat bo‘limi emas, javob kerak bo‘lsa sizning bildirishnomalaringizga keladi.')}
      </p>
    </div>
  );
}
