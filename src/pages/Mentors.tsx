import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertTriangle, BadgeCheck, BookOpenCheck, Check, Clock, Copy, Globe, RefreshCw, Search, Sparkles, Star,
} from 'lucide-react';
import { ROUTES } from '../config/routes';
import { formatMoney, formatNumber } from '../i18n';
import { useT } from '../i18n/hooks';
import { mentorInitials, mentorShareText, useMentorDirectory } from '../stores/mentorDirectoryStore';
import { mentorMatches, type MentorDirectoryEntry } from '../lib/teacherDirectory';

export default function Mentors() {
  const t = useT();
  const { items, status, notice, loaded, loading, load, dismissNotice } = useMentorDirectory();
  const [search, setSearch] = useState('');
  const [activeField, setActiveField] = useState('Barchasi');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copyError, setCopyError] = useState<string | null>(null);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!copiedId) return;
    const timer = setTimeout(() => setCopiedId(null), 2200);
    return () => clearTimeout(timer);
  }, [copiedId]);

  const fields = useMemo(() => {
    const unique = [...new Set(
      items.map(m => (m.specialty ?? m.headline ?? '').trim()).filter(Boolean)
    )];
    return ['Barchasi', ...unique.slice(0, 8)];
  }, [items]);

  const filtered = items.filter(m => {
    if (activeField !== 'Barchasi') {
      const label = (m.specialty ?? m.headline ?? '').trim();
      if (label !== activeField) return false;
    }
    if (search && !mentorMatches(m, search)) return false;
    return true;
  });

  const copyMentor = async (mentor: MentorDirectoryEntry) => {
    const text = mentorShareText(mentor, window.location.origin);
    try {
      if (!navigator.clipboard) throw new Error('clipboard is not available');
      await navigator.clipboard.writeText(text);
      setCopyError(null);
      setCopiedId(mentor.id);
    } catch {
      setCopiedId(null);
      setCopyError(t("Brauzer buferiga nusxalashga ruxsat berilmadi — ma'lumotni qo'lda belgilab oling."));
    }
  };

  /**
   * `mentorDirectoryStore` yordamchilarining son mantig'i bu yerda ham saqlanadi,
   * lekin raqam va valyuta endi faol tilga qarab formatlanadi.
   */
  const ratingLabel = (m: MentorDirectoryEntry) =>
    m.rating === null
      ? t('baholanmagan')
      : m.reviewCount > 0
        ? t('{rating} ({count} sharh)', {
            rating: formatNumber(m.rating, { digits: 1 }),
            count: formatNumber(m.reviewCount),
          })
        : formatNumber(m.rating, { digits: 1 });

  const priceLabel = (m: MentorDirectoryEntry) =>
    m.hourlyRate === null ? t("narx ko'rsatilmagan") : t('{price}/soat', { price: formatMoney(m.hourlyRate) });

  const experienceLabel = (m: MentorDirectoryEntry) =>
    m.experienceYears === null
      ? t("tajriba ko'rsatilmagan")
      : t('{years} yil tajriba', { years: formatNumber(m.experienceYears) });

  const showGrid = loaded && !loading && items.length > 0;

  return (
    <div className="pt-16 min-h-screen bg-[#FAFAFC]">
      {/* Hero */}
      <div className="bg-white border-b border-[#ECECF1] py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 text-center">
          {showGrid ? (
            <span className="inline-block bg-[#F4F0FF] text-[#5B3DF5] text-sm font-medium px-4 py-1.5 rounded-full mb-4">
              {t('{n} ta ochiq mentor profili', { n: formatNumber(items.length) })}
            </span>
          ) : (
            <span className="inline-block bg-[#F4F0FF] text-[#5B3DF5] text-sm font-medium px-4 py-1.5 rounded-full mb-4">
              {t("Backend'dagi real profillar")}
            </span>
          )}
          <h1 className="text-4xl font-bold text-[#0B0B12] mb-4">{t('Mentorlar marketplace')}</h1>
          <p className="text-keleshek-muted max-w-lg mx-auto mb-8">
            {t(
              "Platformada ro'yxatdan o'tgan ustozlarning ochiq profillari. Ro'yxat to'g'ridan-to'g'ri Supabase bazasidan olinadi — yo'q kishi yoki soxta baho ko'rsatilmaydi.",
            )}
          </p>
          <div className="relative max-w-md mx-auto">
            <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-keleshek-muted" />
            <input
              type="text"
              placeholder={t('Mentor yoki mutaxassislik qidirish...')}
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-11 pr-4 py-3 text-sm border border-[#ECECF1] rounded-xl bg-white focus:outline-none focus:border-[#7C5CFF] transition-colors shadow-sm"
            />
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {notice && (
          <div
            role="status"
            className="mb-6 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50/80 px-4 py-3.5"
          >
            <AlertTriangle size={16} className="mt-0.5 shrink-0 text-amber-600" />
            <div className="min-w-0 flex-1 text-[13px] leading-relaxed text-amber-900">
              <p>{t(notice)}</p>
              {status === 'error' && (
                <button
                  type="button"
                  onClick={() => void load(true)}
                  className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-amber-700 transition-colors hover:bg-amber-100"
                >
                  <RefreshCw size={12} /> {t('Qayta urinish')}
                </button>
              )}
              {status === 'unconfigured' && (
                <p className="mt-1 text-amber-700">
                  <code className="rounded bg-white/70 px-1 py-0.5 text-[13px]">.env</code> {t('faylida')}{' '}
                  <code className="rounded bg-white/70 px-1 py-0.5 text-[13px]">VITE_SUPABASE_URL</code> {t('va')}{' '}
                  <code className="rounded bg-white/70 px-1 py-0.5 text-[13px]">VITE_SUPABASE_ANON_KEY</code>{' '}
                  {t('qiymatlarini kiriting.')}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={dismissNotice}
              className="shrink-0 rounded-lg px-2 py-1 text-xs font-medium text-amber-700 transition-colors hover:bg-amber-100"
            >
              {t('Yashirish')}
            </button>
          </div>
        )}

        {copyError && (
          <p role="alert" className="mb-6 rounded-2xl border border-red-100 bg-red-50/70 px-4 py-3 text-[13px] text-red-700">
            {copyError}
          </p>
        )}

        {/* Field filter chips — faqat bazadagi haqiqiy yo'nalishlar */}
        {fields.length > 1 && (
          <div className="flex gap-2 overflow-x-auto pb-3 scrollbar-hide mb-6">
            {fields.map(field => (
              <button
                key={field}
                onClick={() => setActiveField(field)}
                className={`flex-shrink-0 px-4 py-2 rounded-full text-sm font-medium transition-all ${
                  activeField === field
                    ? 'bg-[#5B3DF5] text-white shadow-sm'
                    : 'bg-white text-keleshek-muted border border-[#ECECF1] hover:border-[#7C5CFF]/40 hover:text-[#5B3DF5]'
                }`}
              >
                {t(field)}
              </button>
            ))}
          </div>
        )}

        <p className="text-sm text-keleshek-muted mb-6">
          {loading || !loaded ? (
            t("Ma'lumotlar serverdan o'qilmoqda...")
          ) : items.length > 0 ? (
            /* Son `t()` ichida — rus/ingliz shakli sondan kelishi uchun. */
            t('{n} ta mentor topildi', { n: filtered.length })
          ) : (
            t('Mentorlar ro‘yxati hozircha bo‘sh')
          )}
        </p>

        {loading || !loaded ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5" aria-hidden="true">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-64 animate-pulse rounded-2xl bg-white border border-[#ECECF1]" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-[#ECECF1] bg-white px-6 py-16 text-center">
            <BookOpenCheck size={30} className="mx-auto mb-4 text-[#8E86A8]" />
            <p className="text-lg font-semibold text-[#0B0B12] mb-2">
              {status === 'unconfigured' ? t('Mentorlar bazasi ulanmagan') : t('Ochiq mentor profili yo‘q')}
            </p>
            <p className="mx-auto max-w-md text-sm text-keleshek-muted">
              {status === 'unconfigured'
                ? t("Mentorlar ro'yxati backend ulanganda paydo bo'ladi — hozircha soxta kishi ko'rsatilmaydi.")
                : t(
                    "Backend ulangan, ammo `teacher_profiles`/`public_profiles`da ko'rsatadigan ustoz topilmadi. Ustoz sifatida ro'yxatdan o'tgan foydalanuvchilar shu yerda ko'rinadi.",
                  )}
            </p>
            {status === 'error' && (
              <button
                type="button"
                onClick={() => void load(true)}
                className="mt-6 inline-flex items-center gap-2 rounded-xl border border-[#ECECF1] bg-white px-4 py-2.5 text-sm font-semibold text-[#5B3DF5] transition-colors hover:border-[#7C5CFF]/40"
              >
                <RefreshCw size={15} /> {t('Qayta urinish')}
              </button>
            )}
            <Link
              to={ROUTES.mentor}
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#5B3DF5] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#4B2FD6]"
            >
              <Sparkles size={15} /> {t('AI Mentor bilan maslahat')}
            </Link>
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20">
            <Search size={30} className="mx-auto mb-4 text-[#8E86A8]" />
            <p className="text-lg font-semibold text-[#0B0B12] mb-2">{t('Mentor topilmadi')}</p>
            <p className="text-keleshek-muted">{t("Qidiruv yoki yo'nalishni o'zgartiring")}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {filtered.map((mentor, i) => (
              <motion.div
                key={mentor.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
                className="flex flex-col bg-white rounded-2xl border border-[#ECECF1] p-5 hover:shadow-card-hover hover:-translate-y-1 transition-all duration-300 group"
              >
                <div className="flex items-start gap-3 mb-4">
                  <div className="relative">
                    {mentor.avatarUrl ? (
                      <img
                        src={mentor.avatarUrl}
                        alt={mentor.name}
                        className="w-14 h-14 rounded-xl object-cover"
                      />
                    ) : (
                      <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-[#F4F0FF] text-base font-bold text-[#5B3DF5]">
                        {mentorInitials(mentor.name) || '—'}
                      </div>
                    )}
                    <span
                      title={mentor.available ? t('Band emas') : t('Band')}
                      className={`absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-2 border-white ${
                        mentor.available ? 'bg-emerald-500' : 'bg-[#C9C4E4]'
                      }`}
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="flex items-center gap-1 font-semibold text-[#0B0B12] text-sm">
                      <span className="truncate">{mentor.name}</span>
                      {mentor.isVerified && <BadgeCheck size={13} className="shrink-0 text-[#5B3DF5]" />}
                    </h3>
                    <p className="text-xs text-keleshek-muted truncate">
                      {t(mentor.position ?? mentor.headline ?? mentor.specialty ?? 'lavozim ko‘rsatilmagan')}
                    </p>
                    <div className="flex items-center gap-1 mt-1">
                      <Star size={11} className={mentor.rating === null ? 'text-[#8E86A8]' : 'text-amber-400 fill-amber-400'} />
                      <span className="text-xs text-keleshek-muted">{ratingLabel(mentor)}</span>
                    </div>
                  </div>
                </div>

                <p className="text-xs text-keleshek-muted leading-relaxed mb-4 line-clamp-2 min-h-[2rem]">
                  {t(mentor.bio ?? "Qisqa ta'rif kiritilmagan.")}
                </p>

                <div className="flex flex-wrap gap-1.5 mb-4">
                  {mentor.languages.length ? (
                    mentor.languages.slice(0, 3).map(lang => (
                      <span key={lang} className="text-xs bg-[#F4F0FF] text-[#5B3DF5] px-2 py-0.5 rounded-md font-medium">
                        {t(lang)}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-keleshek-muted">{t('til ko‘rsatilmagan')}</span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2 mb-4 text-xs">
                  <div className="flex items-center gap-1.5 text-keleshek-muted">
                    <Clock size={11} />
                    {experienceLabel(mentor)}
                  </div>
                  <div className="flex items-center gap-1.5 text-keleshek-muted">
                    <Globe size={11} />
                    {t(mentor.university ?? 'OTM ko‘rsatilmagan')}
                  </div>
                </div>

                <div className="mt-auto flex items-center justify-between gap-2 pt-3 border-t border-[#ECECF1]">
                  <span className="text-xs font-semibold text-[#0B0B12]">{priceLabel(mentor)}</span>
                  <button
                    type="button"
                    onClick={() => void copyMentor(mentor)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#F4F0FF] px-3 py-2 text-xs font-semibold text-[#5B3DF5] transition-colors hover:bg-[#E8E1FF]"
                  >
                    {copiedId === mentor.id ? <Check size={13} /> : <Copy size={13} />}
                    {copiedId === mentor.id ? t('Nusxalandi') : t("Ma'lumotni nusxalash")}
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        )}

        {filtered.length > 0 && (
          <p className="mt-8 rounded-2xl border border-[#ECECF1] bg-white px-4 py-3 text-xs leading-relaxed text-keleshek-muted">
            {t(
              "Uchrashuv bron qilish tizimi backend'da hali mavjud emas (mentor band qilish jadvali yo'q), shuning uchun tugma soxta tasdiqlama chiqarmaydi — u tanlangan ustozning ochiq profil ma'lumotini buferga nusxalaydi. Shoshilinch maslahat kerak bo'lsa:",
            )}{' '}
            <Link to={ROUTES.mentor} className="font-semibold text-[#5B3DF5] hover:underline">
              {t('AI Mentor')}
            </Link>
            .
          </p>
        )}
      </div>
    </div>
  );
}
