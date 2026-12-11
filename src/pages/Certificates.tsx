/**
 * Sertifikatlarim — serverda chiqarilgan yozuvlar roʻyxati.
 *
 * Bu yerda faqat `certificates` jadvalidagi qatorlar koʻrinadi: sertifikat
 * kursning barcha darslari `lesson_progress` boʻyicha bajarilganda va kursda
 * `has_certificate` boʻlganda server tomonidan yaratiladi. Shuning uchun
 * roʻyxat boʻsh boʻlsa «sizda sertifikat yoʻq» deyiladi, sababi bilan —
 * chunki undagi har bir satr haqiqiy yozuvga suyanadi.
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, Copy, ExternalLink, Eye, ShieldAlert, X } from 'lucide-react';
import { ROUTES } from '../config/routes';
import { formatDate } from '../i18n/format';
import { useT } from '../i18n/hooks';
import { useAuthStore } from '../stores/authStore';
import { useCertificates } from '../stores/certificateStore';
import type { StudentCertificate } from '../lib/certificates';
import { EmptyState, LoadingState } from '../components/shared/StateViews';
import CertificateDocument, { CertificateActions, certificateVerifyUrl } from '../components/CertificateDocument';

export default function Certificates() {
  const t = useT();
  const { items, status, loading, notice, load, dismissNotice } = useCertificates();
  const profile = useAuthStore(s => s.profile);
  const [copied, setCopied] = useState<string | null>(null);
  const [viewing, setViewing] = useState<StudentCertificate | null>(null);

  useEffect(() => {
    void load();
  }, [load]);

  const copyLink = (path: string) => {
    void navigator.clipboard.writeText(`${window.location.origin}${path}`);
    setCopied(path);
    setTimeout(() => setCopied(null), 2000);
  };

  // `loading` bilan kutamiz: `status` birinchi yuklanishgacha `idle`da qoladi,
  // shuni kutib qo'ysak sahifa hech qachon ma'lumot ko'rsatmasdi.
  if (loading) return <LoadingState label={t('Sertifikatlaringiz yuklanmoqda...')} />;

  return (
    <div className="space-y-6">
      <div className="clay rounded-5xl bg-white p-6">
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-keleshek-ink">{t('Sertifikatlarim')}</h1>
        <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-keleshek-muted">
          {t('Sertifikat kursning barcha darslari serverda bajarilgan deb hisoblanganda avtomatik chiqariladi. Har bir yozuvning raqami va sanasi maʼlumot bazasida — bu sahifa ularni oʻqiydi, yasamaydi.')}
        </p>
      </div>

      {notice && (
        <div className="clay flex items-start gap-3 rounded-3xl bg-amber-50 p-4 text-sm leading-relaxed text-amber-800">
          <ShieldAlert size={16} className="mt-0.5 shrink-0" />
          <p className="flex-1">{notice}</p>
          <button type="button" onClick={dismissNotice} className="text-xs font-semibold underline">
            {t('Yashirish')}
          </button>
        </div>
      )}

      {status !== 'ready' ? (
        <EmptyState
          icon={Award}
          title={t('Sertifikat roʻyxati oʻqilmadi')}
          description={
            notice ??
            t('Backend sozlanmagan yoki sessiya yoʻq — shuning uchun roʻyxat boʻsh. Maʼlumot boʻlmagan joyda soxta sertifikat chiqarilmaydi.')
          }
          action={{ label: t('Kurslarim'), to: ROUTES.myLearning }}
        />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Award}
          title={t('Hali sertifikatingiz yoʻq')}
          description={t('Sertifikat beriladigan kursga yoziling va barcha darslarni yakunlang — yakunlangach yozuv shu roʻyxatda paydo boʻladi.')}
          action={{ label: t('Kurslarni koʻrish'), to: ROUTES.courses }}
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {items.map(cert => (
            <div key={cert.id} className="clay flex flex-col rounded-4xl bg-white p-5">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-keleshek-purple-glow text-keleshek-purple-dark">
                  <Award size={18} />
                </span>
                <div className="min-w-0 flex-1">
                  <h2 className="font-display text-lg font-bold leading-snug text-keleshek-ink">
                    {cert.courseTitle ?? t('Kurs katalogdan oʻchirilgan')}
                  </h2>
                  <p className="mt-1 text-xs text-keleshek-muted">{t('Berilgan sana: {date}', { date: formatDate(cert.issuedAt) })}</p>
                </div>
              </div>

              <p className="mt-4 rounded-2xl bg-keleshek-surface px-4 py-3 font-mono text-xs tracking-wider text-keleshek-ink">
                {cert.number}
              </p>
              {!cert.courseTitle && (
                <p className="mt-3 text-xs leading-relaxed text-keleshek-muted">
                  {t('Kurs oʻchirilgan, lekin sertifikat yozuvi saqlanadi — raqam boʻyicha tasdiq ishlaydi.')}
                </p>
              )}

              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setViewing(cert)}
                  className="btn-primary btn-k inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold text-white"
                >
                  <Eye size={13} /> {t("Sertifikatni ko'rish")}
                </button>
                <Link
                  to={`${ROUTES.certificate}/${encodeURIComponent(cert.number)}`}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-keleshek-border bg-white px-3 py-1.5 text-xs font-semibold text-keleshek-purple-dark hover:bg-keleshek-purple-glow"
                >
                  <ExternalLink size={13} /> {t('Tasdiqlash sahifasi')}
                </Link>
                <button
                  type="button"
                  onClick={() => copyLink(cert.path)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-keleshek-border bg-white px-3 py-1.5 text-xs font-semibold text-keleshek-ink hover:bg-keleshek-purple-glow"
                >
                  <Copy size={13} /> {copied === cert.path ? t('Nusxalandi') : t('Havolani nusxalash')}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
      {viewing && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-keleshek-ink/40 p-4 backdrop-blur-sm sm:items-center"
          onClick={() => setViewing(null)}
        >
          <div
            className="clay my-auto w-full max-w-4xl rounded-4xl bg-white p-5 sm:p-7"
            onClick={e => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="font-display text-lg font-bold text-keleshek-ink">
                {viewing.courseTitle ?? t("Kurs katalogdan o'chirilgan")}
              </h2>
              <button
                type="button"
                onClick={() => setViewing(null)}
                aria-label={t('Yopish')}
                className="clay-icon flex h-9 w-9 items-center justify-center rounded-full text-keleshek-muted hover:text-keleshek-ink"
              >
                <X size={16} />
              </button>
            </div>
            <CertificateDocument
              holderName={profile?.full_name ?? t('Ismi kiritilmagan')}
              courseTitle={viewing.courseTitle}
              issuedAt={viewing.issuedAt}
              number={viewing.number}
              verifyUrl={certificateVerifyUrl(viewing.number)}
            />
            <CertificateActions onClose={() => setViewing(null)} />
          </div>
        </div>
      )}
    </div>
  );
}
