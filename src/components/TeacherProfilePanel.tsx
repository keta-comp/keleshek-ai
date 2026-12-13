/**
 * O'qituvchining kasbiy profili — `teacher_profiles` yozuvi.
 *
 * `public_profiles` view'i ustoz/mentor hisoblarini shu jadval bilan
 * LEFT JOIN qiladi: yozuv bo'lmasa ham odam ro'yxatga chiqadi, faqat
 * kartasi bo'sh bo'ladi (headline/bio/tajriba — aynan shu jadvadan).
 * `rating`, `review_count` va `is_verified` bu yerda tahrirlanmaydi —
 * ularni faqat administrator belgilaydi (`20261210233000` guard triggeri).
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Database, ExternalLink, Loader2, ShieldAlert } from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { ROUTES } from '../config/routes';
import { useAuthStore } from '../stores/authStore';
import { useT } from '../i18n/hooks';
import type { Vars } from '../i18n';

interface ProfileRow {
  headline: string | null;
  specialty: string | null;
  bio: string | null;
  experience_years: number | null;
  languages: string[] | null;
  university: string | null;
  position: string | null;
  hourly_rate: number | null;
  available: boolean;
  is_verified: boolean;
}

interface FormState {
  headline: string;
  specialty: string;
  bio: string;
  experience: string;
  languages: string;
  university: string;
  position: string;
  hourlyRate: string;
  available: boolean;
}

const EMPTY: FormState = {
  headline: '',
  specialty: '',
  bio: '',
  experience: '',
  languages: '',
  university: '',
  position: '',
  hourlyRate: '',
  available: true,
};

function fromRow(row: ProfileRow): FormState {
  return {
    headline: row.headline ?? '',
    specialty: row.specialty ?? '',
    bio: row.bio ?? '',
    experience: row.experience_years === null ? '' : String(row.experience_years ?? ''),
    languages: (row.languages ?? []).join(', '),
    university: row.university ?? '',
    position: row.position ?? '',
    hourlyRate: row.hourly_rate === null ? '' : String(row.hourly_rate ?? ''),
    available: row.available,
  };
}

/* O'qituvchi panelidagi forma tokenlari bilan bir xil (`FIELD_CLS` /
   `FIELD_LABEL_CLS`) — panel bo'ylab maydonlar turmarche o'xshamasligi uchun. */
const labelCls = 'text-[12px] font-bold uppercase tracking-[0.08em] text-keleshek-muted';
const inputCls =
  'mt-1.5 w-full rounded-2xl border border-keleshek-border bg-keleshek-surface px-4 py-3 text-sm text-keleshek-ink outline-none transition-colors placeholder:text-keleshek-muted/80 focus:border-keleshek-purple focus:bg-white focus:ring-4 focus:ring-keleshek-purple/12';

/** Xabar kaliti saqlanadi — tarjima render paytida o'qiladi, til o'zgatsa matn ham yangilanadi. */
interface FormMessage {
  kind: 'ok' | 'warn' | 'error';
  source: string;
  vars?: Vars;
}

export default function TeacherProfilePanel({ onSaved }: { onSaved?: () => void }) {
  const t = useT();
  const user = useAuthStore(s => s.user);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [exists, setExists] = useState(false);
  const [verified, setVerified] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<FormMessage | null>(null);

  useEffect(() => {
    if (!user || !isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    let alive = true;
    setLoading(false);
    void (async () => {
      const { data, error } = await supabase
        .from('teacher_profiles')
        .select('headline, specialty, bio, experience_years, languages, university, position, hourly_rate, available, is_verified')
        .eq('user_id', user.id)
        .maybeSingle();
      if (!alive) return;
      if (error) {
        setMessage({ kind: 'error', source: 'Profil o‘qilmadi: {msg}', vars: { msg: error.message } });
        return;
      }
      if (data) {
        setForm(fromRow(data as ProfileRow));
        setExists(true);
        setVerified(Boolean((data as ProfileRow).is_verified));
      }
    })();
    return () => {
      alive = false;
    };
  }, [user]);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm(prev => ({ ...prev, [key]: value }));
    setMessage(null);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !isSupabaseConfigured) return;
    if (!form.headline.trim()) {
      setMessage({
        kind: 'error',
        source: 'Kasbiy sarlavha majburiy — ro‘yxatda shu satr ko‘rinadi.',
      });
      return;
    }
    const experience = form.experience.trim() ? Number(form.experience) : null;
    if (experience !== null && (!Number.isFinite(experience) || experience < 0 || experience > 70)) {
      setMessage({ kind: 'error', source: 'Tajriba 0–70 yil oralig‘ida bo‘lishi kerak.' });
      return;
    }
    const hourly = form.hourlyRate.trim() ? Number(form.hourlyRate.replace(/\D/g, '')) : null;
    setSaving(true);
    setMessage(null);
    const payload = {
      user_id: user.id,
      headline: form.headline.trim(),
      specialty: form.specialty.trim() || null,
      bio: form.bio.trim() || null,
      experience_years: experience,
      languages: form.languages
        .split(',')
        .map(s => s.trim())
        .filter(Boolean),
      university: form.university.trim() || null,
      position: form.position.trim() || null,
      hourly_rate: hourly !== null && Number.isFinite(hourly) && hourly > 0 ? hourly : null,
      available: form.available,
    };
    const { error } = await supabase.from('teacher_profiles').upsert(payload, { onConflict: 'user_id' });
    setSaving(false);
    if (error) {
      setMessage({ kind: 'error', source: 'Saqlanmadi: {msg}', vars: { msg: error.message } });
      return;
    }
    setExists(true);
    onSaved?.();
    setMessage({
      kind: 'ok',
      source: verified
        ? 'Saqlandi. Profil tasdiqlangan holatda qoldi.'
        : 'Saqlandi. Administrator tekshiruvigacha profil «tasdiqlanmagan» deb ko‘rinadi.',
    });
  };

  if (!isSupabaseConfigured) {
    return (
      <div className="clay clay-flat rounded-4xl bg-amber-50 p-6 text-sm leading-relaxed text-amber-900">
        <div className="flex items-center gap-2 font-semibold">
          <ShieldAlert size={16} /> {t('Kasbiy profil backend ulanganda ishlaydi')}
        </div>
        <p className="mt-2">
          {t(
            "Bu maʼlumotlar ommaviy — «Mentorlar» ro‘yxati va admin panel shundan o‘qiydi. Shuning uchun brauzerga saqlanmaydi: Supabase ulangach sahifani yangilang, so‘ng form ochiladi.",
          )}
        </p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="clay clay-flat flex items-center gap-2 rounded-4xl bg-white p-6 text-sm text-keleshek-muted">
        <Loader2 size={16} className="animate-spin" /> {t('Profil yuklanmoqda...')}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="clay clay-flat rounded-4xl bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-keleshek-ink">{t('Kasbiy profil')}</h2>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-keleshek-muted">
              {exists
                ? t('Bu yozuv «Mentorlar» ro‘yxatida va kurs kartalaridagi muallif bo‘limida ko‘rinadi.')
                : t('Kasbiy profil yozuvingiz yo‘q: ro‘yxatda ismingiz bilan bo‘sh karta ko‘rinadi.')}
            </p>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
              verified ? 'bg-emerald-50 text-emerald-700' : 'bg-keleshek-surface text-keleshek-muted'
            }`}
          >
            <Database size={12} />
            {verified ? t('Administrator tomonidan tasdiqlangan') : t('Tasdiqlanmagan')}
          </span>
        </div>

        <form className="mt-6 grid gap-4 sm:grid-cols-2" onSubmit={save}>
          <div className="sm:col-span-2">
            <label className={labelCls} htmlFor="tp-headline">
              {t('Kasbiy sarlavha *')}
            </label>
            <input
              id="tp-headline"
              className={inputCls}
              value={form.headline}
              maxLength={120}
              onChange={e => set('headline', e.target.value)}
              placeholder={t('Masalan: 8 yillik tajribali front-end dasturchi')}
            />
          </div>
          <div>
            <label className={labelCls} htmlFor="tp-specialty">
              {t('Asosiy yo‘nalish')}
            </label>
            <input
              id="tp-specialty"
              className={inputCls}
              value={form.specialty}
              maxLength={80}
              onChange={e => set('specialty', e.target.value)}
              placeholder={t('Masalan: Matematika, IT')}
            />
          </div>
          <div>
            <label className={labelCls} htmlFor="tp-experience">
              {t('Tajriba (yil)')}
            </label>
            <input
              id="tp-experience"
              className={inputCls}
              inputMode="numeric"
              value={form.experience}
              onChange={e => set('experience', e.target.value)}
              placeholder={t('Masalan: 6')}
            />
          </div>
          <div>
            <label className={labelCls} htmlFor="tp-position">
              {t('Lavozim')}
            </label>
            <input
              id="tp-position"
              className={inputCls}
              value={form.position}
              maxLength={120}
              onChange={e => set('position', e.target.value)}
              placeholder={t('Masalan: Katta o‘qituvchi')}
            />
          </div>
          <div>
            <label className={labelCls} htmlFor="tp-university">
              {t('Bitirgan o‘quv yurti')}
            </label>
            <input
              id="tp-university"
              className={inputCls}
              value={form.university}
              maxLength={160}
              onChange={e => set('university', e.target.value)}
              placeholder={t('Masalan: Toshkent Vazirlar Mahkamasi huzidagi AMKT')}
            />
          </div>
          <div>
            <label className={labelCls} htmlFor="tp-languages">
              {t('Tillar (vergul bilan)')}
            </label>
            <input
              id="tp-languages"
              className={inputCls}
              value={form.languages}
              onChange={e => set('languages', e.target.value)}
              placeholder={t('Masalan: O‘zbek, Rus, Ingliz')}
            />
          </div>
          <div>
            <label className={labelCls} htmlFor="tp-rate">
              {t('Soatlik narx (so‘m, bo‘sh qoldirsa ko‘rsatilmaydi)')}
            </label>
            <input
              id="tp-rate"
              className={inputCls}
              inputMode="numeric"
              value={form.hourlyRate}
              onChange={e => set('hourlyRate', e.target.value)}
              placeholder={t('Masalan: 120000')}
            />
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls} htmlFor="tp-bio">
              {t('O‘zingiz haqingizda')}
            </label>
            <textarea
              id="tp-bio"
              className={`${inputCls} min-h-28`}
              value={form.bio}
              maxLength={1200}
              onChange={e => set('bio', e.target.value)}
              placeholder={t('Kimlarga, qanday usulda dars berishingiz va natijalar haqida qisqacha.')}
            />
            <p className="mt-1 text-xs text-keleshek-muted">
              {t('{n}/1200 belgi', { n: form.bio.length })}
            </p>
          </div>
          <label className="flex items-center gap-3 text-sm text-keleshek-ink">
            <input
              type="checkbox"
              className="h-5 w-5 rounded border-keleshek-border text-keleshek-purple focus:ring-keleshek-purple"
              checked={form.available}
              onChange={e => set('available', e.target.checked)}
            />
            {t('Hozir o‘quvchilarni qabul qilaman')}
          </label>
          <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
            <button
              type="submit"
              disabled={saving}
              className="btn-primary btn-k inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
            >
              {saving ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
              {saving ? t('Saqlanmoqda...') : exists ? t('Yangilash') : t('Profilni yaratish')}
            </button>
            <Link
              to={ROUTES.mentors}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-keleshek-purple-dark hover:underline"
            >
              <ExternalLink size={14} /> {t('Mentorlar ro‘yxatida ko‘rish')}
            </Link>
          </div>
        </form>

        {message && (
          <p
            role="status"
            className={`mt-4 rounded-2xl px-4 py-3 text-sm leading-relaxed ${
              message.kind === 'ok'
                ? 'bg-emerald-50 text-emerald-800'
                : message.kind === 'warn'
                  ? 'bg-amber-50 text-amber-800'
                  : 'bg-red-50 text-red-700'
            }`}
          >
            {t(message.source, message.vars)}
          </p>
        )}
      </div>
    </div>
  );
}
