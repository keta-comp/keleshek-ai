import { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';
import { useT } from '../../i18n/hooks';

/**
 * Qurilma tarmoqdan uzilganda ilova «hammasi joyida» ko'rinishi yolg'on
 * bo'ladi: so'rovlar javobsiz qoladi. `navigator.onLine` — brauzer beradigan
 * yagona ishonchli signal (modem o'chgan, samolyot rejimi), shu bo'yicha
 * kichik yozuv chiqadi; ulanish qaytganda o'zi yo'ladi.
 */
export default function OfflineBanner() {
  const t = useT();
  const [offline, setOffline] = useState(() => typeof navigator !== 'undefined' && navigator.onLine === false);

  useEffect(() => {
    const down = () => setOffline(true);
    const up = () => setOffline(false);
    window.addEventListener('offline', down);
    window.addEventListener('online', up);
    return () => {
      window.removeEventListener('offline', down);
      window.removeEventListener('online', up);
    };
  }, []);

  if (!offline) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 top-[65px] z-40 px-3 sm:px-5">
      <div
        role="status"
        className="mx-auto flex w-fit max-w-full items-center gap-2 rounded-full border border-keleshek-border bg-white/95 px-3.5 py-2 text-[12px] font-semibold text-keleshek-ink shadow-depth backdrop-blur"
      >
        <WifiOff size={14} className="shrink-0 text-keleshek-purple" />
        <span className="min-w-0">
          {t('Internet aloqasi uzildi')} · {t('Test javoblaringiz qurilmangizda saqlanadi.')}
        </span>
      </div>
    </div>
  );
}
