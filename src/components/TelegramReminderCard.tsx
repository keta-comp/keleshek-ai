/**
 * Telegram eslatma kartochkasi — Sozlamalar → Bildirishnomalar ichida.
 *
 * Brauzer xabar yubormaydi va matn tuzmaydi: u faqat holatni oladi, bir
 * martalik kod soʻraydi va 3 ta sozlamani yozadi. Haqiqiy chegara serverda
 * (`telegram_reminders` + `telegram-bot` edge funksiyasi).
 *
 * Halollik: ulanmagan holatda «ulanadi» demaymiz; bot manzili aniq boʻlmasa
 * havola tugmasini koʻrsatmaymiz; yoʻl xaritasi boʻlmasa eslatma
 * kelmasligini aytamiz.
 */
import { useCallback, useEffect, useState } from 'react';
import { Bot, Check, Copy, ExternalLink, RefreshCw, Loader2, Send, TriangleAlert } from 'lucide-react';
import { useT } from '../i18n/hooks';
import { cn } from '../lib/utils';
import {
  codeExpired,
  fetchReminderState,
  requestLinkCode,
  startLink,
  updateReminderPrefs,
  type ReminderLocale,
  type ReminderState,
} from '../lib/telegramReminders';

const LOCALES: { value: ReminderLocale; name: string }[] = [
  { value: 'uz', name: "Oʻzbekcha" },
  { value: 'kaa', name: "Qaraqalpaqsha" },
  { value: 'ru', name: 'Русский' },
  { value: 'en', name: 'English' },
];
const HOURS = Array.from({ length: 18 }, (_, i) => i + 6);

export default function TelegramReminderCard() {
  const t = useT();
  const [state, setState] = useState<ReminderState | null>(null);
  const [botUsername, setBotUsername] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const result = await fetchReminderState();
    setState(result.state);
    setBotUsername(result.botUsername);
    setError(result.error);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const patch = useCallback(async (next: Parameters<typeof updateReminderPrefs>[0]) => {
    setBusy(true);
    setError(null);
    const failure = await updateReminderPrefs(next);
    if (failure) setError(failure);
    else {
      setState(s => (s ? { ...s, ...(next.enabled !== undefined ? { enabled: next.enabled } : {}),
        ...(next.hour !== undefined ? { digest_hour: next.hour } : {}),
        ...(next.locale !== undefined ? { locale: next.locale } : {}) } : s));
    }
    setBusy(false);
  }, []);

  const askCode = useCallback(async () => {
    setBusy(true);
    setError(null);
    const result = await requestLinkCode();
    if (result.error) setError(result.error);
    else if (result.linked) await load();
    else setState(s => (s ? { ...s, pending_code: result.code, code_age: 0 } : s));
    setBusy(false);
  }, [load]);

  const copy = useCallback(async () => {
    if (!state?.pending_code) return;
    try {
      await navigator.clipboard.writeText(state.pending_code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard ruxsat berilmasa — kod ekranda koʻrinib turibdi, qoʻlda nusxa olinadi.
      setError('clipboard_unavailable');
    }
  }, [state?.pending_code]);

  if (loading) {
    return (
      <div className="flex items-center gap-2 py-6 text-sm text-keleshek-muted">
        <Loader2 size={16} className="animate-spin" /> {t('Yuklanmoqda...')}
      </div>
    );
  }

  if (!state) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-keleshek-border bg-keleshek-surface px-4 py-3">
        <p className="flex items-center gap-2 text-sm text-keleshek-muted">
          <TriangleAlert size={15} className="shrink-0 text-amber-600" />
          {t('Telegram eslatmalarini yuklab boʻlmadi')}
        </p>
        <button type="button" onClick={() => void load()} className="btn-k btn-ghost px-3 py-1.5 text-xs">
          <RefreshCw size={13} /> {t('Qayta urinish')}
        </button>
      </div>
    );
  }

  const expired = codeExpired(state.code_age);
  const link = botUsername && state.pending_code ? startLink(botUsername, state.pending_code) : null;

  return (
    <div className="rounded-2xl border border-keleshek-border bg-white p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-keleshek-ink">
            <Send size={15} className="shrink-0 text-keleshek-purple-dark" />
            {t('Telegram orqali eslatma')}
            {state.linked && (
              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[12.5px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
                {state.enabled ? t('Yoqilgan') : t("Oʻchirilgan")}
              </span>
            )}
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-keleshek-muted">
            {state.linked
              ? t('Kunlik vazifalaringizni Telegramʼda eslatib turadi. Bir kunda bitta xabar, vazifa boʻlmasa xabar ham boʻlmaydi.')
              : t('Botga bir marta «Start» bosing — keyin vaqtni oʻzingiz tanlaysiz. Parol yoki ruxsat kerak emas.')}
          </p>
        </div>

        {state.linked && (
          <button
            type="button"
            role="switch"
            aria-checked={state.enabled}
            disabled={busy}
            onClick={() => void patch({ enabled: !state.enabled })}
            className={cn(
              'relative h-6 w-11 shrink-0 rounded-full transition-colors',
              state.enabled ? 'bg-keleshek-purple-dark' : 'bg-keleshek-border',
              busy && 'opacity-60',
            )}
          >
            <span
              className="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white ring-1 ring-keleshek-border transition-transform"
              style={{ transform: state.enabled ? 'translateX(20px)' : 'translateX(0)' }}
            />
          </button>
        )}
      </div>

      {!state.has_roadmap && (
        <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-800">
          {t('Eslatma faqat yoʻl xaritasi boʻlgan kunlarda keladi — avval rejani tuzing.')}
        </p>
      )}

      {state.linked ? (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="block text-xs text-keleshek-muted">
            <span className="mb-1 block font-semibold text-keleshek-ink">{t('Eslatma vaqti')}</span>
            <select
              value={state.digest_hour}
              disabled={busy}
              onChange={event => void patch({ hour: Number(event.target.value) })}
              className="w-full rounded-xl border border-keleshek-border bg-white px-3 py-2 text-sm text-keleshek-ink focus:border-keleshek-purple-dark focus:outline-none focus:ring-2 focus:ring-keleshek-purple/20"
            >
              {HOURS.map(hour => (
                <option key={hour} value={hour}>{`${String(hour).padStart(2, '0')}:00`}</option>
              ))}
            </select>
          </label>
          <label className="block text-xs text-keleshek-muted">
            <span className="mb-1 block font-semibold text-keleshek-ink">{t('Xabar tili')}</span>
            <select
              value={state.locale}
              disabled={busy}
              onChange={event => void patch({ locale: event.target.value as ReminderLocale })}
              className="w-full rounded-xl border border-keleshek-border bg-white px-3 py-2 text-sm text-keleshek-ink focus:border-keleshek-purple-dark focus:outline-none focus:ring-2 focus:ring-keleshek-purple/20"
            >
              {LOCALES.map(item => (
                <option key={item.value} value={item.value}>{item.name}</option>
              ))}
            </select>
          </label>
          <p className="flex items-center gap-1.5 text-xs text-keleshek-muted sm:col-span-2">
            <Bot size={13} className="shrink-0" />
            {state.username ? `@${state.username}` : t('Telegram hisobingiz ulangan')}
            {state.last_digest_at && (
              <span className="ml-1 truncate">· {t('Oxirgi eslatma')} {new Date(state.last_digest_at).toLocaleDateString()}</span>
            )}
          </p>
          <p className="text-xs text-keleshek-muted sm:col-span-2">
            {t('Botga /kun, /til yoki /stop deb yozib ham sozlash mumkin.')}
          </p>
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          {state.pending_code ? (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <code className="rounded-xl border border-keleshek-border bg-keleshek-surface px-3 py-2 font-mono text-base font-bold tracking-widest text-keleshek-ink">
                  {state.pending_code}
                </code>
                <button
                  type="button"
                  onClick={() => void copy()}
                  className="btn-k btn-ghost px-3 py-2 text-xs"
                >
                  {copied ? <Check size={13} /> : <Copy size={13} />}
                  {copied ? t('Nusxa olindi') : t('Kodni nusxa olish')}
                </button>
              </div>
              <p className="text-xs leading-relaxed text-keleshek-muted">
                {expired
                  ? t('Bu kodning muddati oʻtgan — yangisini oling.')
                  : t('Kod 30 daqiqa ichida bir marta ishlaydi va hech kimga koʻrsatilmaydi.')}
              </p>
              <div className="flex flex-wrap gap-2">
                {link && (
                  <a
                    href={link}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-k btn-primary inline-flex items-center gap-2 px-4 py-2.5 text-sm"
                  >
                    <ExternalLink size={14} /> {t('Telegramʼda ochish')}
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => void askCode()}
                  disabled={busy}
                  className="btn-k btn-ghost inline-flex items-center gap-2 px-4 py-2.5 text-sm"
                >
                  <RefreshCw size={14} className={busy ? 'animate-spin' : undefined} />
                  {t('Kodni yangilash')}
                </button>
              </div>
              {!botUsername && (
                <p className="text-xs text-keleshek-muted">
                  {t('Bot manzili hozircha aniq emas — kodni @BotFatherʼdagi botning oʻziga yozib yuboring.')}
                </p>
              )}
            </>
          ) : (
            <button
              type="button"
              onClick={() => void askCode()}
              disabled={busy}
              className="btn-k btn-primary inline-flex items-center gap-2 px-4 py-2.5 text-sm"
            >
              {busy ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
              {t('Telegram orqali ulash')}
            </button>
          )}
        </div>
      )}

      {error && (
        <p className="mt-3 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          <TriangleAlert size={13} className="shrink-0" />
          {error === 'clipboard_unavailable'
            ? t('Kodni nusxa olib boʻlmadi — ekrandan qoʻlda koʻchiring.')
            : t('Soʻrov bajarilmadi. Bir oz oʻtib qayta urinib koʻring.')}
        </p>
      )}
    </div>
  );
}
