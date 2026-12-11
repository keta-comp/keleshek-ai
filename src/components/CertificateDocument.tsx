/**
 * Sertifikat hujjati — ko'rinadigan, chop etiladigan versiya.
 *
 * Bu toqadagi dekoratsiya emas: har bir maydon server yozuvidan keladi
 * (ism, kurs, sana, raqam). Imzo yoki "tasdiqlangan" muhri chizilmaydi —
 * rasmiylikni faqat tekshirish havolasi beradi
 * (`/sertifikat/<raqam>` ochiq sahifasi).
 */
import { Printer, ShieldCheck, X } from 'lucide-react';
import { ROUTES } from '../config/routes';
import { formatDate } from '../i18n/format';
import { useT } from '../i18n/hooks';

export interface CertificateDocumentProps {
  holderName: string;
  courseTitle: string | null;
  teacherName?: string | null;
  issuedAt: string | null;
  number: string;
  /** Tekshirish havolasi — chop etilgan nusxada ham o'qiladigan ko'rinishda turadi. */
  verifyUrl: string;
}

/** Chop etish: hujjatdan boshqa hamma narsa yashiriladi (App.css @media print). */
export function printCertificateDocument() {
  document.body.classList.add('print-certificate');
  window.print();
  window.setTimeout(() => document.body.classList.remove('print-certificate'), 600);
}

export function certificateVerifyUrl(number: string) {
  return `${window.location.origin}${ROUTES.certificate}/${encodeURIComponent(number)}`;
}

export default function CertificateDocument({
  holderName,
  courseTitle,
  teacherName,
  issuedAt,
  number,
  verifyUrl,
}: CertificateDocumentProps) {
  const t = useT();
  const shortUrl = verifyUrl.replace(/^https?:\/\//, '');

  return (
    <div className="certificate-print w-full">
      <div className="relative overflow-hidden rounded-3xl border-[3px] border-keleshek-purple-dark/25 bg-white p-2 shadow-depth-sm print:shadow-none print:border-keleshek-purple-dark/40">
        <div className="halo pointer-events-none absolute -left-16 -top-16 h-48 w-48 rounded-full bg-keleshek-purple-glow blur-3xl" />
        <div className="halo pointer-events-none absolute -bottom-20 -right-12 h-56 w-56 rounded-full bg-keleshek-purple-glow blur-3xl" />

        <div className="relative flex min-h-[420px] flex-col items-center justify-between gap-5 rounded-2xl border border-keleshek-purple-dark/20 px-6 py-8 text-center sm:px-10 sm:aspect-[297/210] sm:min-h-0">
          <div className="flex flex-col items-center gap-2">
            <img src="/images/logo.png" alt="Keleshek AI" className="h-11 w-11 object-contain" />
            <p className="font-display text-sm font-extrabold tracking-wide text-keleshek-ink">
              Keleshek <span className="text-keleshek-purple-dark">AI</span>
            </p>
          </div>

          <div className="flex flex-col items-center gap-2.5">
            <h2 className="font-display text-3xl font-extrabold uppercase tracking-[0.18em] text-keleshek-purple-dark sm:text-4xl">
              {t('Sertifikat')}
            </h2>
            <p className="text-xs uppercase tracking-[0.22em] text-keleshek-muted">
              {t('ushbu sertifikat berildi')}
            </p>
            <p className="mt-1 font-display text-2xl font-extrabold leading-snug text-keleshek-ink sm:text-3xl">
              {holderName}
            </p>
            <p className="max-w-md text-sm leading-relaxed text-keleshek-muted">
              {t('quyidagi kursni platformada to\u2018liq yakunlagani uchun')}
            </p>
            <p className="font-display text-lg font-bold text-keleshek-purple-dark sm:text-xl">
              {courseTitle ?? t("Kurs katalogdan o'chirilgan")}
            </p>
          </div>

          <div className="w-full border-t border-keleshek-border pt-4">
            <div className="flex flex-col items-center justify-between gap-2 text-xs text-keleshek-muted sm:flex-row">
              <span>
                {t('Berilgan sana')}: <span className="font-semibold text-keleshek-ink">{issuedAt ? formatDate(issuedAt) : t("sana ko'rsatilmagan")}</span>
                {teacherName ? <> · {t('Muallif')}: <span className="font-semibold text-keleshek-ink">{teacherName}</span></> : null}
              </span>
              <span className="font-mono tracking-wider text-keleshek-ink">{number}</span>
            </div>
            <p className="mt-2 inline-flex items-center gap-1.5 text-[11px] text-keleshek-muted">
              <ShieldCheck size={12} className="text-emerald-600" />
              {t('Tekshirish')}: <span className="font-mono text-keleshek-ink-soft">{shortUrl}</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Sertifikatni ko'rish/tekshirish oynalarida umumiy: chop etish tugmasi. */
export function CertificateActions({ onClose }: { onClose?: () => void }) {
  const t = useT();
  return (
    <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
      <button
        type="button"
        onClick={printCertificateDocument}
        className="btn-primary btn-k inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white"
      >
        <Printer size={13} /> {t('Chop etish / PDF')}
      </button>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-1.5 rounded-xl border border-keleshek-border bg-white px-4 py-2 text-xs font-semibold text-keleshek-ink hover:bg-keleshek-surface"
        >
          <X size={13} /> {t('Yopish')}
        </button>
      )}
    </div>
  );
}
