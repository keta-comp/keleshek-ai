import { useState } from 'react';
import { AlertOctagon, Check, Loader2 } from 'lucide-react';
import { tr } from '../i18n';
import { ErrorState } from './shared/StateViews';
import { errorDigest } from '../lib/diagnostics';
import { FEEDBACK_ERROR_KEY, submitErrorReport } from '../lib/feedbackApi';

type SendState = 'idle' | 'sending' | 'sent' | 'failed';

/**
 * Xato tafsiloti ochiq ko'rsatiladi (matn brauzerdan olingan haqiqiy
 * xabar) va foydalanuvchi xohlasa uni murojaat qutisiga yuboradi.
 * Yuborish avtomatik emas: brauzerda saqlangan satrlar faqat tugma
 * bosilganda ketadi. `tr()` ishlatiladi: bu ekran klass chegarasidan
 * render qilinadi, til esa module darajasidagi store'dan o'qiladi.
 */
export default function ErrorFallback({ error }: { error: Error }) {
  const [send, setSend] = useState<SendState>('idle');
  const [reason, setReason] = useState<string | null>(null);

  async function sendReport() {
    setSend('sending');
    setReason(null);
    try {
      const res = await submitErrorReport(errorDigest(), window.location.pathname);
      if (res.ok) {
        setSend('sent');
        return;
      }
      setSend('failed');
      setReason(FEEDBACK_ERROR_KEY[res.error ?? ''] ?? res.error ?? null);
    } catch (e) {
      setSend('failed');
      setReason(e instanceof Error ? e.message : null);
    }
  }

  const detail = `${window.location.pathname} · ${error?.message || tr("Noma'lum xato")}`;

  return (
    <>
      <ErrorState
        title={tr('Sahifani ochib bo‘lmadi')}
        description={tr("Ilova bu joyda xatoga uchradi. Qayta urinib ko'ring — ma'lumotlaringiz o'chmaydi.")}
        onRetry={() => window.location.reload()}
      />
      <div className="mt-4 rounded-4xl border border-keleshek-border bg-white/85 px-5 py-4 text-left shadow-depth backdrop-blur">
        <details>
          <summary className="cursor-pointer text-sm font-semibold text-keleshek-ink">
            {tr('Xato haqida texnik maʼlumot')}
          </summary>
          <p className="mt-2 break-words font-mono text-xs leading-relaxed text-keleshek-muted">{detail}</p>
        </details>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
          {send !== 'sent' && (
            <button
              type="button"
              onClick={() => void sendReport()}
              disabled={send === 'sending'}
              className="btn-k btn-ghost inline-flex items-center gap-2 px-4 py-2 text-sm disabled:opacity-60"
            >
              {send === 'sending' ? <Loader2 size={15} className="animate-spin" /> : <AlertOctagon size={15} />}
              {send === 'sending' ? tr('Yuborilmoqda...') : tr('Muammani yuborish')}
            </button>
          )}
          <span role="status" aria-live="polite" className="text-sm text-keleshek-muted">
            {send === 'sent' && (
              <span className="inline-flex items-center gap-2 text-emerald-700">
                <Check size={15} />
                {tr('Xabar yuborildi. Rahmat!')}
              </span>
            )}
            {send === 'failed' && `${tr('Yuborib bo‘lmadi')}${reason ? `: ${tr(reason)}` : ''}`}
          </span>
        </div>
      </div>
    </>
  );
}
