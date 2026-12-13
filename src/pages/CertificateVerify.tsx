/**
 * Sertifikatni raqam boʻyicha tasdiqlash — ochiq sahifa.
 *
 * Maʼlumot `certificate_verify` RPCsidan olinadi (SECURITY DEFINER,
 * `20261211003000`): u faqat ega ismi, kurs, muallif va sanani qaytaradi.
 * Raqam topilmasa «yalon» degan hukm chiqarilmaydi — faqat shunday yozuv
 * yoʻqligi aytiladi.
 */
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Award, BadgeCheck, ShieldAlert } from 'lucide-react';
import { ROUTES } from '../config/routes';
import { formatDate } from '../i18n/format';
import { useT } from '../i18n/hooks';
import { isSupabaseConfigured } from '../lib/supabase';
import { verifyCertificate, type CertificateVerification } from '../lib/certificates';
import CertificateDocument, { CertificateActions } from '../components/CertificateDocument';
import { LoadingState } from '../components/shared/StateViews';

export default function CertificateVerify() {
  const t = useT();
  const { number = '' } = useParams();
  const [state, setState] = useState<'loading' | 'ready' | 'offline'>('loading');
  const [result, setResult] = useState<CertificateVerification | null>(null);

  useEffect(() => {
    let alive = true;
    void (async () => {
      const value = await verifyCertificate(number.trim());
      if (!alive) return;
      setResult(value);
      setState(value ? 'ready' : 'offline');
    })();
    return () => {
      alive = false;
    };
  }, [number]);

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-12 pt-24 sm:px-6">
      <div className="clay clay-flat rounded-4xl bg-white p-8">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-keleshek-purple/20 bg-keleshek-purple-glow text-keleshek-purple-dark">
            <Award size={20} />
          </span>
          <div>
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-keleshek-ink">
              {t('Sertifikatni tasdiqlash')}
            </h1>
            <p className="mt-0.5 font-mono text-xs tracking-wider text-keleshek-muted">{number}</p>
          </div>
        </div>

        {state === 'loading' && <LoadingState label={t('Tekshirilmoqda...')} />}

        {state === 'offline' && (
          <div className="mt-6 rounded-3xl border border-amber-200 bg-amber-50 p-5 text-sm leading-relaxed text-amber-900">
            <p className="flex items-center gap-2 font-semibold">
              <ShieldAlert size={16} /> {t('Tasdiq natijasi berilmadi')}
            </p>
            <p className="mt-2">
              {isSupabaseConfigured
                ? t("Server javob bermadi — shuning uchun «sertifikat yomon» deb ham, «haqiqiy» deb ham ayta olmaymiz. Birozdan keyin qayta urinib ko'ring.")
                : t('Backend sozlanmagan: sertifikatlar bazasi oʻqilmaydi. Bu muhitda hech qanday tasdiq natijasi koʻrsatilmaydi.')}
            </p>
          </div>
        )}

        {state === 'ready' && result && !result.valid && (
          <div className="mt-6 rounded-3xl border border-keleshek-border bg-keleshek-surface p-5 text-sm leading-relaxed text-keleshek-ink">
            <p className="font-semibold">{t('Bunday raqam bilan sertifikat topilmadi.')}</p>
            <p className="mt-2 text-keleshek-muted">
              {t('Raqamni koʻchirib olishda birorta belgi tushib qolgan boʻlishi mumkin. Toʻgʻri raqam sertifikat egasining «Sertifikatlarim» sahifasida turadi.')}
            </p>
          </div>
        )}

        {state === 'ready' && result?.valid && (
          <div className="mt-6">
            <CertificateDocument
              holderName={result.holderName ?? t('Ismi kiritilmagan')}
              courseTitle={result.courseTitle}
              teacherName={result.teacherName}
              issuedAt={result.issuedAt}
              number={result.number}
              verifyUrl={`${window.location.origin}${ROUTES.certificate}/${encodeURIComponent(result.number)}`}
            />
            <CertificateActions />

            <p className="mt-5 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              <BadgeCheck size={14} /> {t('Raqam maʼlumot bazasida topildi')}
            </p>
            <dl className="mt-5 space-y-3 text-sm">
              {[
                ['Ega', result.holderName ?? t('nomi koʻrsatilmagan')],
                ['Kurs', result.courseTitle ?? t('kurs topilmadi')],
                ['Muallif', result.teacherName ?? '—'],
                ['Berilgan sana', formatDate(result.issuedAt)],
                ['Raqam', result.number],
              ].map(([label, value]) => (
                <div key={label} className="flex flex-wrap items-baseline justify-between gap-2 border-b border-keleshek-border pb-3">
                  <dt className="text-xs font-semibold uppercase tracking-wider text-keleshek-muted">{t(label)}</dt>
                  <dd className="font-semibold text-keleshek-ink">{value}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-5 text-xs leading-relaxed text-keleshek-muted">
              {t('Bu sahifa faqat yozuvning mavjudligini koʻrsatadi: kurs bahosi, imzo yoki qogʻoz nusxasi unda tasdiqlanmaydi.')}
            </p>
          </div>
        )}

        <Link
          to={ROUTES.myLearning}
          className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-keleshek-purple-dark hover:underline"
        >
          {t('Mening kurslarimga qaytish')}
        </Link>
      </div>
    </div>
  );
}
