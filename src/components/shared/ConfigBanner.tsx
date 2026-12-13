import { useState } from 'react';
import { Plug, X } from 'lucide-react';
import { isSupabaseConfigured, missingBackendKeys } from '../../config/env';
import { useT } from '../../i18n/hooks';

const DISMISS_KEY = 'keleshek.backend-notice.dismissed';

function readDismissed() {
  try {
    return localStorage.getItem(DISMISS_KEY) === '1';
  } catch {
    return false;
  }
}

/**
 * Backend sozlanmaganda ilova "hammasi ishlayapti" kabi ko'rinmasligi uchun
 * ochiq ogohlantirish ko'rsatadi. Faqat lokal ish muhitida — foydalanuvchi
 * ko'radigan qurilishda infrastrukturaga oid matn chiqmasligi kerak.
 */
export default function ConfigBanner() {
  const t = useT();
  const [dismissed, setDismissed] = useState(readDismissed);

  if (!import.meta.env.DEV || isSupabaseConfigured || dismissed) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-50 px-3 pb-3 sm:px-5 sm:pb-5">
      <div
        role="status"
        className="mx-auto flex max-w-3xl items-start gap-3 rounded-3xl border border-amber-200 bg-amber-50/95 px-4 py-3.5 shadow-depth-lg backdrop-blur"
      >
        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-amber-600">
          <Plug size={16} />
        </span>
        <div className="min-w-0 flex-1 text-[13px] leading-relaxed text-amber-900">
          <p className="font-display font-bold">{t('Backend ulanmagan')}</p>
          <p className="mt-0.5 text-amber-800">
            <code className="rounded bg-white/70 px-1 py-0.5 text-[13px]">.env</code> {t('faylida')}{' '}
            {missingBackendKeys.map((key) => (
              <code key={key} className="mr-1 rounded bg-white/70 px-1 py-0.5 text-[13px]">
                {key}
              </code>
            ))}
            {t(
              "qiymatlari namunaviy. Ro'yxatdan o'tish, test natijalarini saqlash va AI Mentor ishlashi uchun ularni real Supabase loyihasi ma'lumotlariga almashtiring.",
            )}
          </p>
        </div>
        <button
          type="button"
          aria-label={t("O'chirish")}
          onClick={() => {
            setDismissed(true);
            try {
              localStorage.setItem(DISMISS_KEY, '1');
            } catch {
              /* localStorage yopiq bo'lsa ham banner shu sessiyada yopiladi */
            }
          }}
          className="shrink-0 rounded-lg p-1 text-amber-800 transition-colors hover:bg-amber-100"
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );
}
