/**
 * Mentor paneli — mentorlar ro'yxatidagi o'z yozuvini boshqarish.
 *
 * Platformada sessiya bron qilish, chat va takvim jadvali hali yo'q
 * (migratsiyalarda `mentor_sessions` degan jadval mavjud emas), shuning
 * uchun bu yerda buyurtma ro'yxati, mijoz soni yoki statistika
 * chizilmaydi. Ko'rsatilgan har bir satr `public_profiles` +
 * `teacher_profiles` dagi haqiqiy yozuvdan olinadi.
 */
import { useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Copy, ExternalLink, ShieldAlert, Users } from 'lucide-react';
import { ROUTES } from '../config/routes';
import { useT } from '../i18n/hooks';
import { isSupabaseConfigured } from '../lib/supabase';
import { useAuthStore } from '../stores/authStore';
import {
  mentorPriceLabel,
  mentorRatingLabel,
  mentorShareText,
  useMentorDirectory,
} from '../stores/mentorDirectoryStore';
import TeacherProfilePanel from '../components/TeacherProfilePanel';
import { EmptyState } from '../components/shared/StateViews';
import { cn } from '../lib/utils';

const labelCls = 'text-xs font-semibold uppercase tracking-wider text-keleshek-muted';

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-keleshek-surface px-4 py-3">
      <p className={labelCls}>{label}</p>
      <p className="mt-1 text-sm font-semibold text-keleshek-ink">{value}</p>
    </div>
  );
}

export default function MentorDashboard() {
  const t = useT();
  const profile = useAuthStore(s => s.profile);
  const { items, status, loading, load } = useMentorDirectory();
  const me = useMemo(() => items.find(m => m.id === profile?.id) ?? null, [items, profile?.id]);

  useEffect(() => {
    void load();
  }, [load]);

  const share = () => {
    if (!me) return;
    void navigator.clipboard.writeText(mentorShareText(me, window.location.origin));
  };

  const checking = isSupabaseConfigured && (loading || status === 'idle');

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-keleshek-ink">{t('Mentor paneli')}</h1>
          <p className="mt-1.5 text-sm text-keleshek-muted">
            {profile?.full_name ?? t('Mentor')} — {t('«Mentorlar» roʻyxatidagi yozuvingiz shu sahifadan boshqariladi.')}
          </p>
        </div>
        <Link
          to={ROUTES.mentors}
          className="inline-flex items-center gap-1.5 rounded-xl border border-keleshek-border bg-white px-4 py-2 text-sm font-semibold text-keleshek-purple-dark hover:bg-keleshek-surface"
        >
          <ExternalLink size={14} /> {t('Mentorlar roʻyxati')}
        </Link>
      </div>

      <div className="clay rounded-4xl bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-keleshek-ink">{t('Roʻyxatdagi holatingiz')}</h2>
          </div>
          <span
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold',
              me ? 'bg-emerald-50 text-emerald-700' : 'bg-keleshek-surface text-keleshek-muted',
            )}
          >
            <Users size={12} />
            {me ? t('roʻyxatda koʻrinmoqdasiz') : checking ? t('tekshirilmoqda') : t('roʻyxatda topilmadi')}
          </span>
        </div>

        {!isSupabaseConfigured ? (
          <p className="mt-4 flex items-center gap-2 rounded-2xl bg-amber-50 px-4 py-3 text-sm font-semibold leading-relaxed text-amber-900">
            <ShieldAlert size={16} /> {t('Mentorlar roʻyxati vaqtincha mavjud emas.')}
          </p>
        ) : status === 'error' ? (
          <p className="mt-4 rounded-2xl bg-red-50 px-4 py-3 text-sm leading-relaxed text-red-700">
            {t('Maʼlumotni yuklab boʻlmadi — qayta urinib koʻring.')}
          </p>
        ) : me ? (
          <>
            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Fact label={t('Baho')} value={mentorRatingLabel(me)} />
              <Fact label={t('Soatlik narx')} value={mentorPriceLabel(me)} />
              <Fact
                label={t('Qabul')}
                value={me.available ? t('o‘quvchilarni qabul qilaman') : t('hozircha qabul qilmayman')}
              />
              <Fact label={t('Tasdiqlash')} value={me.isVerified ? t('administrator tasdiqlagan') : t('tasdiqlanmagan')} />
            </div>
            {!me.headline && (
              <p className="mt-4 rounded-2xl bg-amber-50 px-4 py-3 text-sm leading-relaxed text-amber-900">
                {t('Kasbiy sarlavhangiz boʻsh — roʻyxatdagi kartangiz hozir faqat ismdan iborat.')}{' '}
                {t('Quyidagi formani toʻldirsangiz, oʻquvchilar yoʻnalish, tajriba va narxni ham koʻradi.')}
              </p>
            )}
            <button
              type="button"
              onClick={share}
              className="mt-4 inline-flex items-center gap-2 rounded-xl border border-keleshek-border bg-white px-4 py-2 text-sm font-semibold text-keleshek-purple-dark hover:bg-keleshek-surface"
            >
              <Copy size={14} /> {t('Profil kartamni nusxalash')}
            </button>
          </>
        ) : checking ? (
          <p className="mt-4 text-sm text-keleshek-muted">{t('Roʻyxat tekshirilmoqda...')}</p>
        ) : (
          <EmptyState
            title={t('Sizni mentorlar roʻyxatidan topa olmadik')}
            description={t('Roʻyxatga faqat roli ustoz/mentor boʻlgan faol hisoblar kiradi. Hisobingiz bloklangan boʻlsa yoki roli boshqacha boʻlsa, yozuv roʻyxatda paydo boʻlmaydi — Sozlamalardan maʼlumotlaringizni tekshiring.')}
          />
        )}
      </div>

      <TeacherProfilePanel onSaved={() => void load(true)} />
    </div>
  );
}
