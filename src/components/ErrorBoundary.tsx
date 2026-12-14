import { Component, type ErrorInfo, type ReactNode, useState } from 'react';
import { AlertOctagon, Check, Loader2 } from 'lucide-react';
import { tr } from '../i18n';
import { ErrorState } from './shared/StateViews';
import { errorDigest, recordError } from '../lib/diagnostics';
import { FEEDBACK_ERROR_KEY, submitErrorReport } from '../lib/feedbackApi';

interface Props {
  children: ReactNode;
}

interface State {
  error: Error | null;
}

/**
 * Yangi bundle chiqqanda ochiq qolgan eski sahifa lazy chunk nomini
 * topolmaydi (`Loading chunk failed` / `Failed to fetch dynamically
 * imported module`). Bunday holda foydalanuvchiga xato ko'rsatishning
 * hojati yo'q — bir marta qayta yuklash yangi nomni oladi. Qayta-yuklash
 * siklga aylanmasligi uchun har bir yo'nalish sessiyada faqat bir marta
 * sinanadi.
 */
const CHUNK_ERROR_RE =
  /(dynamically imported module|failed to load module script|loading (?:chunk|css chunk)|error loading dynamically imported module|importing a module script failed)/i;
const RETRY_KEY = 'keleshek-chunk-retry';

function retryOnce(): boolean {
  const key = `${RETRY_KEY}:${window.location.pathname}`;
  try {
    if (sessionStorage.getItem(key)) return false;
    sessionStorage.setItem(key, '1');
  } catch {
    return false;
  }
  window.location.reload();
  return true;
}

type SendState = 'idle' | 'sending' | 'sent' | 'failed';

/**
 * Xato tafsiloti ochiq ko'rsatiladi (matn brauzerdan olingan haqiqiy
 * xabar) va foydalanuvchi xohlasa uni murojaat qutisiga yuboradi.
 * Yuborish avtomatik emas: brauzerda saqlangan satrlar faqat tugma
 * bosilganda ketadi.
 */
function ErrorFallback({ error }: { error: Error }) {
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

/**
 * Render xatosi butun ilovani oqartib tashlamasligi uchun: React 18
 * commit bosqichidagi istisnolarni hech qanday hook usholamaydi, faqat
 * klass chegarasi usholadi. Xabar matni foydalanuvchi tilida, texnik
 * tafsilotlar ochiq blokda ko'rsatiladi va shu qurilmada saqlanadi.
 */
export default class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    if (CHUNK_ERROR_RE.test(String(error?.message))) {
      if (retryOnce()) return;
    }
    recordError('render', error);
    console.error('Sahifada kutilmagan xato:', error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    // Hook ishlamaydi (klass komponenti) — `tr()` render paytida o'qiladi.
    return (
      <div className="min-h-screen bg-keleshek-surface px-4 py-16">
        <div className="mx-auto max-w-xl">
          <ErrorFallback error={this.state.error} />
        </div>
      </div>
    );
  }
}
