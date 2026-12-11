import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import {
  User, Mail, MapPin, Save, CheckCircle2, AlertCircle, Loader2,
  Settings as SettingsIcon, Bell, Shield, LogOut, Camera, BookOpen, Phone, Globe,
} from 'lucide-react';
import { useAuthStore, roleLabel } from '../stores/authStore';
import { supabase } from '../lib/supabase';
import { useNavigate } from 'react-router-dom';
import { CITIES, formatGrade, GRADE_OPTIONS, normalizeGrade, REGIONS } from '../config/locality';
import { ROUTES } from '../config/routes';
import { MIN_PASSWORD_LENGTH } from '../config/env';
import { useT } from '../i18n/hooks';
import LanguageSwitcher from '../components/LanguageSwitcher';

type Tab = 'profile' | 'notifications' | 'security';

interface NotifPrefs {
  new_mentors: boolean;
  test_results: boolean;
  university_news: boolean;
  ai_tips: boolean;
  offers: boolean;
}

const DEFAULT_PREFS: NotifPrefs = {
  new_mentors: true,
  test_results: true,
  university_news: false,
  ai_tips: true,
  /*
   * `notify_users` qator yoki kalit bo'lmasa xabarni yuboradi (`offers`
   * yo'qqligini «o'chirilgan» deb hisoblamaydi). Shuning uchun birinchi
   * ochilishda tugmani «o'chiq» ko'rsatish — foydalanuvchini aldash edi:
   * u o'chirilgan deb o'ylab yurganida e'lonlar boraverardi.
   */
  offers: true,
};

/*
 * `enforced` = xabarning serverda real manbasi bor va tanlova tekshiriladi.
 * ai_tips hozircha manbasiz: haftalik AI tavsiyalar uchun cron/AI infratuzilmasi
 * yo'q, shuning uchun tugma o'chiq holatda halol matn bilan turadi.
 */
const NOTIF_ITEMS: { key: keyof NotifPrefs; label: string; desc: string; enforced: boolean }[] = [
  { key: 'offers', label: 'Aksiyalar va chegirmalar', desc: 'Platforma eʼlonlari va kurs aksiyalari (oʻchirsangiz eʼlonlar kelmaydi)', enforced: true },
  { key: 'new_mentors', label: 'Yangi mentorlar haqida', desc: 'Platformaga yangi mentor qoʻshilganda xabar beradi', enforced: true },
  { key: 'test_results', label: 'Test natijalari', desc: 'Yangi tahlil natijasi tayyor boʻlganda xabar beradi', enforced: true },
  { key: 'university_news', label: 'Universitetlar yangiliklari', desc: 'Saqlagan universitetlaringiz maʼlumotlari yangilanganda xabar beradi', enforced: true },
  { key: 'ai_tips', label: 'AI maslahatlar', desc: 'Haftalik shaxsiy karyera tavsiyalari', enforced: false },
];

const cardCls = 'bg-white rounded-2xl border border-[#ECECF1] p-7';
const inputCls =
  'w-full pl-10 pr-4 py-3 text-sm border border-[#ECECF1] rounded-xl focus:outline-none focus:border-[#7C5CFF] focus:ring-2 focus:ring-[#7C5CFF]/10 transition-all bg-white';

export default function Settings() {
  const t = useT();
  const { user, profile, initialized, fetchProfile, signOut } = useAuthStore();
  const navigate = useNavigate();
  const fileInput = useRef<HTMLInputElement>(null);

  const [activeTab, setActiveTab] = useState<Tab>('profile');
  const [fullName, setFullName] = useState('');
  const [city, setCity] = useState('');
  const [grade, setGrade] = useState('');
  const [region, setRegion] = useState('');
  const [school, setSchool] = useState('');
  const [phone, setPhone] = useState('');
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [avatarSaving, setAvatarSaving] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);

  const [prefs, setPrefs] = useState<NotifPrefs>(DEFAULT_PREFS);
  const [prefsLoading, setPrefsLoading] = useState(true);
  /** `true` — bazada haqiqatan qator bor (saqlanganmi, tekshirilgan). */
  const [prefsStored, setPrefsStored] = useState(false);
  const [prefsSaving, setPrefsSaving] = useState(false);
  const [prefsSaved, setPrefsSaved] = useState(false);
  const [prefsError, setPrefsError] = useState<string | null>(null);

  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordSuccess, setPasswordSuccess] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  useEffect(() => {
    // `user` sessiya o‘qilib bo‘lganidan keyingina to‘ladi. Tekshiruv tugamagan
    // holda yo‘naltirsak, sahifani F5 qilgan foydalanuvchi «chiqib ketgan»
    // bo‘lib qoladi — sessiya esa aslida tirik.
    if (initialized && !user) navigate(ROUTES.auth, { replace: true });
  }, [initialized, user, navigate]);

  useEffect(() => {
    if (!profile) return;
    setFullName(profile.full_name || '');
    setCity(profile.city || '');
    setGrade(formatGrade(profile.grade));
    setRegion(profile.region || '');
    setSchool(profile.school || '');
    setPhone(profile.phone || '');
  }, [profile]);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data, error: err } = await supabase
        .from('notification_preferences')
        .select('prefs')
        .eq('user_id', user.id)
        .maybeSingle();
      if (!err && data?.prefs) {
        setPrefs({ ...DEFAULT_PREFS, ...(data.prefs as NotifPrefs) });
        setPrefsStored(true);
      }
      setPrefsLoading(false);
    })();
  }, [user]);

  if (!user) {
    if (!initialized) {
      return (
        <div className="mx-auto max-w-3xl px-4 py-24 text-sm text-keleshek-muted">
          {t('Sessiya tekshirilmoqda…')}
        </div>
      );
    }
    return null;
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(false);

    const { error: updateError } = await supabase
      .from('profiles')
      .update({
        full_name: fullName.trim() || null,
        city: city || null,
        grade: normalizeGrade(grade),
        region: region || null,
        school: school.trim() || null,
        phone: phone.replace(/\D/g, '') ? `+998${phone.replace(/\D/g, '')}`.slice(0, 13) : null,
      })
      .eq('id', user.id);

    setSaving(false);

    if (updateError) {
      setError(t('Saqlashda xatolik: {message}', { message: updateError.message }));
    } else {
      setSuccess(true);
      await fetchProfile();
      setTimeout(() => setSuccess(false), 3000);
    }
  };

  const handleAvatar = async (file: File) => {
    setAvatarError(null);
    if (!file.type.startsWith('image/')) return setAvatarError(t('Faqat rasm faylini tanlang.'));
    if (file.size > 2 * 1024 * 1024) return setAvatarError(t('Rasm 2 MB dan katta bo‘lmasligi kerak.'));
    setAvatarSaving(true);
    const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
    const path = `${user.id}/avatar.${ext}`;
    const { error: uploadError } = await supabase.storage
      .from('avatars')
      .upload(path, file, { upsert: true, contentType: file.type });
    if (uploadError) {
      setAvatarSaving(false);
      setAvatarError(t('Yuklab bo‘lmadi: {message}', { message: uploadError.message }));
      return;
    }
    const { data: publicUrl } = supabase.storage.from('avatars').getPublicUrl(path);
    const { error: saveError } = await supabase
      .from('profiles')
      .update({ avatar_url: publicUrl.publicUrl })
      .eq('id', user.id);
    setAvatarSaving(false);
    if (saveError) setAvatarError(t('Rasm yuklandi, lekin profilga saqlanmadi.'));
    else await fetchProfile();
  };

  const handleSavePrefs = async () => {
    setPrefsSaving(true);
    setPrefsSaved(false);
    setPrefsError(null);
    const { error: err } = await supabase
      .from('notification_preferences')
      .upsert({ user_id: user.id, prefs, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
    if (err) {
      setPrefsError(err.message);
      setPrefsSaving(false);
      return;
    }
    /*
     * RLS ostida yozuv xato qaytarmasligi va birorta qatorga tegmasligi mumkin.
     * Shuning uchun «saqlandi» degan xabar o'qib tasdiqlangan bo'lsa chiqadi —
     * aks holda foydalanuvchi saqlanmagan tanlama bilan yuradi.
     */
    const { data: stored, error: readError } = await supabase
      .from('notification_preferences')
      .select('prefs')
      .eq('user_id', user.id)
      .maybeSingle();
    setPrefsSaving(false);
    if (readError || !stored) {
      setPrefsStored(false);
      setPrefsError(
        readError
          ? t('Tanlamalar tekshirilmadi: {message}', { message: readError.message })
          : t('Tanlamalar saqlanmadi — maʼlumot bazasi yozuvni qabul qilmadi. Yana urinib koʻring.'),
      );
      return;
    }
    setPrefs({ ...DEFAULT_PREFS, ...(stored.prefs as Partial<NotifPrefs>) });
    setPrefsStored(true);
    setPrefsSaved(true);
    setTimeout(() => setPrefsSaved(false), 3000);
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(false);

    if (newPassword.length < MIN_PASSWORD_LENGTH) {
      setPasswordError(t('Yangi parol kamida 8 ta belgidan iborat bo‘lishi kerak'));
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPasswordError(t('Parollar mos kelmaydi'));
      return;
    }

    setPasswordSaving(true);
    const { error: pwError } = await supabase.auth.updateUser({ password: newPassword });
    setPasswordSaving(false);

    if (pwError) {
      setPasswordError(pwError.message);
    } else {
      setPasswordSuccess(true);
      setNewPassword('');
      setConfirmNewPassword('');
      setTimeout(() => setPasswordSuccess(false), 3000);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    navigate(ROUTES.home);
  };

  const displayName = profile?.full_name || user.email?.split('@')[0] || t('Foydalanuvchi');
  const initials = displayName.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2);
  const role = profile?.role || 'student';

  const tabs: { id: Tab; label: string; icon: React.ElementType }[] = [
    { id: 'profile', label: 'Profil', icon: User },
    { id: 'notifications', label: 'Bildirishnomalar', icon: Bell },
    { id: 'security', label: 'Xavfsizlik', icon: Shield },
  ];

  return (
    <div className="pt-16 min-h-screen bg-[#FAFAFC]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-1">
            <SettingsIcon size={20} className="text-[#5B3DF5]" />
            <h1 className="text-2xl font-bold text-[#0B0B12]">{t('Sozlamalar')}</h1>
          </div>
          <p className="text-keleshek-muted">{t('Profilingizni boshqaring va xavfsizlikni sozlang')}</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          <div className="lg:col-span-1 space-y-3">
            <div className="bg-white rounded-2xl border border-[#ECECF1] p-5 text-center">
              <div className="relative inline-block mb-3">
                {profile?.avatar_url ? (
                  <img
                    src={profile.avatar_url}
                    alt={displayName}
                    className="w-20 h-20 rounded-full object-cover mx-auto"
                  />
                ) : (
                  <div className="w-20 h-20 rounded-full bg-gradient-to-br from-keleshek-purple-dark to-keleshek-purple-deep flex items-center justify-center text-white text-2xl font-bold mx-auto">
                    {initials}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => fileInput.current?.click()}
                  disabled={avatarSaving}
                  aria-label={t('Profil rasmini yangilash')}
                  className="absolute bottom-0 right-0 w-7 h-7 rounded-full bg-white border-2 border-[#ECECF1] flex items-center justify-center text-keleshek-muted hover:text-[#5B3DF5] transition-colors disabled:opacity-60"
                >
                  {avatarSaving ? <Loader2 size={12} className="animate-spin" /> : <Camera size={12} />}
                </button>
                <input
                  ref={fileInput}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={e => {
                    const file = e.target.files?.[0];
                    if (file) void handleAvatar(file);
                    e.target.value = '';
                  }}
                />
              </div>
              <p className="font-semibold text-[#0B0B12] text-sm">{displayName}</p>
              <p className="text-xs text-keleshek-muted truncate">{user.email}</p>
              <span className="inline-block mt-2 text-xs bg-[#F4F0FF] text-[#5B3DF5] px-2.5 py-0.5 rounded-full font-medium">
                {t(roleLabel[role])}
              </span>
              {avatarError && (
                <p className="mt-3 text-xs text-red-600 text-left leading-relaxed">{avatarError}</p>
              )}
            </div>

            <div className="bg-white rounded-2xl border border-[#ECECF1] p-2">
              {tabs.map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all ${
                    activeTab === tab.id
                      ? 'bg-[#F4F0FF] text-[#5B3DF5] font-medium'
                      : 'text-keleshek-muted hover:bg-[#FAFAFC] hover:text-[#0B0B12]'
                  }`}
                >
                  <tab.icon size={15} />
                  {t(tab.label)}
                </button>
              ))}

              <div className="border-t border-[#ECECF1] mt-2 pt-2">
                <button
                  onClick={handleSignOut}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-red-600 hover:bg-red-50 transition-all"
                >
                  <LogOut size={15} />
                  {t('Chiqish')}
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-3">
            {activeTab === 'profile' && (
              <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className={cardCls}>
                <h2 className="font-semibold text-[#0B0B12] mb-6 flex items-center gap-2">
                  <User size={17} className="text-[#5B3DF5]" />
                  {t('Shaxsiy ma\'lumotlar')}
                </h2>

                <form onSubmit={handleSaveProfile} className="space-y-5">
                  <div>
                    <label className="text-sm font-medium text-[#0B0B12] mb-1.5 block">{t('To\'liq ism')}</label>
                    <div className="relative">
                      <User size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-keleshek-muted" />
                      <input
                        type="text"
                        value={fullName}
                        onChange={e => setFullName(e.target.value)}
                        placeholder={t('Ism Familiya')}
                        className={inputCls}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-sm font-medium text-[#0B0B12] mb-1.5 block">
                      {t('Email manzil')}
                      <span className="ml-2 text-xs text-keleshek-muted font-normal">{t('(o\'zgartirib bo\'lmaydi)')}</span>
                    </label>
                    <div className="relative">
                      <Mail size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-keleshek-muted" />
                      <input
                        type="email"
                        value={user.email || ''}
                        readOnly
                        className="w-full pl-10 pr-4 py-3 text-sm border border-[#ECECF1] rounded-xl bg-[#FAFAFC] text-keleshek-muted cursor-not-allowed"
                      />
                    </div>
                  </div>

                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <label className="text-sm font-medium text-[#0B0B12] mb-1.5 block">{t('Telefon')}</label>
                      <div className="relative">
                        <Phone size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-keleshek-muted" />
                        <input
                          inputMode="numeric"
                          value={phone.replace(/^\+998/, '')}
                          onChange={e => setPhone(e.target.value.replace(/\D/g, '').slice(0, 9))}
                          placeholder="90 123 45 67"
                          className={inputCls}
                        />
                      </div>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-[#0B0B12] mb-1.5 block">{t('Shahar')}</label>
                      <div className="relative">
                        <MapPin size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-keleshek-muted pointer-events-none" />
                        <select value={city} onChange={e => setCity(e.target.value)} className={`${inputCls} appearance-none`}>
                          <option value="">{t('Shaharni tanlang')}</option>
                          {CITIES.map(c => (
                            <option key={c} value={c}>{t(c)}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="text-sm font-medium text-[#0B0B12] mb-1.5 block">{t('Hudud / viloyat')}</label>
                    <div className="relative">
                      <MapPin size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-keleshek-muted pointer-events-none" />
                      <select value={region} onChange={e => setRegion(e.target.value)} className={`${inputCls} appearance-none`}>
                        <option value="">{t('Hududni tanlang')}</option>
                        {REGIONS.map(r => (
                          <option key={r} value={r}>{t(r)}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="text-sm font-medium text-[#0B0B12] mb-1.5 block">{t('Maktab / tashkilot')}</label>
                    <div className="relative">
                      <BookOpen size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-keleshek-muted" />
                      <input
                        value={school}
                        onChange={e => setSchool(e.target.value)}
                        placeholder={t('Masalan: 12-sonli ixtisoslashtirilgan maktab')}
                        className={inputCls}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-sm font-medium text-[#0B0B12] mb-1.5 block">{t('Sinf / daraja')}</label>
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                      {GRADE_OPTIONS.map(g => (
                        <button
                          key={g}
                          type="button"
                          onClick={() => setGrade(grade === g ? '' : g)}
                          aria-pressed={grade === g}
                          className={`py-2.5 px-2 rounded-xl border-2 text-xs font-medium transition-all text-center ${
                            grade === g
                              ? 'border-[#7C5CFF] bg-[#F4F0FF] text-[#5B3DF5]'
                              : 'border-[#ECECF1] text-keleshek-muted hover:border-[#7C5CFF]/40'
                          }`}
                        >
                          {t(g)}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="text-sm font-medium text-[#0B0B12] mb-1.5 block">{t('Rol')}</label>
                    <div className="px-4 py-3 bg-[#FAFAFC] border border-[#ECECF1] rounded-xl text-sm text-keleshek-muted">
                      {t(roleLabel[role])}
                      {role === 'student' &&
                        t(' — o‘qituvchi yoki mentor rolini olish uchun platforma administratoriga murojaat qiling.')}
                    </div>
                  </div>

                  {error && (
                    <div className="flex items-center gap-2.5 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm">
                      <AlertCircle size={15} className="flex-shrink-0" />
                      {error}
                    </div>
                  )}
                  {success && (
                    <div className="flex items-center gap-2.5 bg-emerald-50 border border-emerald-200 text-emerald-700 px-4 py-3 rounded-xl text-sm">
                      <CheckCircle2 size={15} className="flex-shrink-0" />
                      {t('Profil muvaffaqiyatli saqlandi!')}
                    </div>
                  )}

                  <div className="flex justify-end pt-2">
                    <button
                      type="submit"
                      disabled={saving}
                      className="flex items-center gap-2 bg-[#5B3DF5] hover:bg-[#4B2FD6] disabled:opacity-60 text-white px-6 py-2.5 rounded-xl text-sm font-semibold transition-all shadow-sm hover:shadow-md"
                    >
                      {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
                      {saving ? t('Saqlanmoqda...') : t('Saqlash')}
                    </button>
                  </div>
                </form>
              </motion.div>
            )}

            {activeTab === 'notifications' && (
              <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className={cardCls}>
                <h2 className="font-semibold text-[#0B0B12] mb-6 flex items-center gap-2">
                  <Bell size={17} className="text-[#5B3DF5]" />
                  {t('Bildirishnomalar')}
                </h2>

                {prefsLoading ? (
                  <div className="flex items-center gap-2 text-sm text-keleshek-muted py-6">
                    <Loader2 size={16} className="animate-spin" /> {t('Yuklanmoqda...')}
                  </div>
                ) : (
                  <div className="space-y-4">
                    {NOTIF_ITEMS.map(item => (
                      <div key={item.key} className="flex items-center justify-between gap-4 py-3 border-b border-[#ECECF1] last:border-0">
                        <div>
                          <p className="text-sm font-medium text-[#0B0B12] flex items-center gap-2">
                            {t(item.label)}
                            {!item.enforced && (
                              <span className="rounded-full bg-[#F2F2F6] px-2 py-0.5 text-[12.5px] font-semibold text-keleshek-muted">
                                {t('platforma bu xabarni hozir yubormaydi')}
                              </span>
                            )}
                          </p>
                          <p className="text-xs text-keleshek-muted">{t(item.desc)}</p>
                        </div>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={prefs[item.key]}
                          aria-disabled={!item.enforced || undefined}
                          disabled={!item.enforced}
                          title={item.enforced ? undefined : t('Bildirishnoma manbai hali yo‘q — tanlama saqlanadi, lekin biror narsani to‘xtatmaydi')}
                          onClick={() => setPrefs(p => ({ ...p, [item.key]: !p[item.key] }))}
                          className={`w-11 h-6 rounded-full relative shrink-0 transition-colors ${
                            prefs[item.key] ? 'bg-[#7C5CFF]' : 'bg-[#ECECF1]'
                          } ${item.enforced ? '' : 'opacity-40 cursor-not-allowed'}`}
                        >
                          <span
                            className={`absolute top-0.5 h-5 w-5 bg-white rounded-full shadow-sm transition-all ${
                              'left-0.5'
                            }`}
                            style={{ transform: prefs[item.key] ? 'translateX(20px)' : 'translateX(0)' }}
                          />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {!prefsLoading && !prefsStored && (
                  <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-800">
                    {t('Tanlamalar hali bazada saqlanmagan — quyidagilar standart qiymat. «Saqlash» tugmasini bosing, aks holda o\'zgartirish ishlamaydi.')}
                  </p>
                )}

                {prefsError && (
                  <div className="mt-4 flex items-center gap-2.5 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm">
                    <AlertCircle size={15} className="flex-shrink-0" />
                    {prefsError}
                  </div>
                )}
                {prefsSaved && (
                  <div className="mt-4 flex items-center gap-2.5 bg-emerald-50 border border-emerald-200 text-emerald-700 px-4 py-3 rounded-xl text-sm">
                    <CheckCircle2 size={15} className="flex-shrink-0" />
                    {t('Tanlamalar saqlandi — bazadan qayta o‘qib tekshirildi')}
                  </div>
                )}

                <p className="mt-4 text-xs leading-relaxed text-keleshek-muted">
                  {t('Platforma eʼlonlari shu tanlamalarga qarab serverda filtrlanadi: «Aksiyalar va chegirmalar»ni oʻchirsangiz admin eʼlonlari kelmaydi. Kurs, dars, yoʻl xaritasi va toʻlov bildirishnomalari esa hisobingizdagi haqiqiy oʻzgarishdan yasaladi — ularni oʻchirib boʻlmaydi, aks holda muhim xabardan voqif boʻlib qolasiz. Test natijalari, yangi mentorlar va universitet yangiliklari ham haqiqiy manbadan keladi va tanlovingiz serverda tekshiriladi. «AI maslahatlar» hozircha faqat saqlanadi: haftalik AI tavsiyalarning manbasi hali yoʻq, shuning uchun bu tugma biror narsani toʻxtatmaydi.')}
                </p>

                <div className="flex justify-end pt-4">
                  <button
                    type="button"
                    onClick={handleSavePrefs}
                    disabled={prefsSaving || prefsLoading}
                    className="flex items-center gap-2 bg-[#5B3DF5] hover:bg-[#4B2FD6] disabled:opacity-60 text-white px-6 py-2.5 rounded-xl text-sm font-semibold transition-all shadow-sm"
                  >
                    {prefsSaving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
                    {prefsSaving ? t('Saqlanmoqda...') : t('Saqlash')}
                  </button>
                </div>
              </motion.div>
            )}

            {activeTab === 'security' && (
              <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className={cardCls}>
                <h2 className="font-semibold text-[#0B0B12] mb-6 flex items-center gap-2">
                  <Shield size={17} className="text-[#5B3DF5]" />
                  {t('Xavfsizlik')}
                </h2>

                <form onSubmit={handleChangePassword} className="space-y-4">
                  <div className="bg-[#FAFAFC] rounded-xl border border-[#ECECF1] p-4 mb-2">
                    <p className="text-sm text-keleshek-muted">
                      {t('Parolni o\'zgartirish uchun yangi parolni ikki marta kiriting.')}
                    </p>
                  </div>

                  <div>
                    <label className="text-sm font-medium text-[#0B0B12] mb-1.5 block">{t('Yangi parol')}</label>
                    <input
                      type="password"
                      value={newPassword}
                      onChange={e => setNewPassword(e.target.value)}
                      placeholder={t('Kamida 6 ta belgi')}
                      className="w-full px-4 py-3 text-sm border border-[#ECECF1] rounded-xl focus:outline-none focus:border-[#7C5CFF] focus:ring-2 focus:ring-[#7C5CFF]/10 transition-all"
                    />
                  </div>

                  <div>
                    <label className="text-sm font-medium text-[#0B0B12] mb-1.5 block">{t('Yangi parolni tasdiqlang')}</label>
                    <input
                      type="password"
                      value={confirmNewPassword}
                      onChange={e => setConfirmNewPassword(e.target.value)}
                      placeholder={t('Parolni qayta kiriting')}
                      className={`w-full px-4 py-3 text-sm border rounded-xl focus:outline-none focus:ring-2 transition-all ${
                        confirmNewPassword && confirmNewPassword !== newPassword
                          ? 'border-red-400 focus:border-red-400 focus:ring-red-400/10'
                          : 'border-[#ECECF1] focus:border-[#7C5CFF] focus:ring-[#7C5CFF]/10'
                      }`}
                    />
                  </div>

                  {passwordError && (
                    <div className="flex items-center gap-2.5 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm">
                      <AlertCircle size={15} className="flex-shrink-0" />
                      {passwordError}
                    </div>
                  )}
                  {passwordSuccess && (
                    <div className="flex items-center gap-2.5 bg-emerald-50 border border-emerald-200 text-emerald-700 px-4 py-3 rounded-xl text-sm">
                      <CheckCircle2 size={15} className="flex-shrink-0" />
                      {t('Parol muvaffaqiyatli o\'zgartirildi!')}
                    </div>
                  )}

                  <div className="flex justify-end pt-2">
                    <button
                      type="submit"
                      disabled={passwordSaving || !newPassword || !confirmNewPassword}
                      className="flex items-center gap-2 bg-[#5B3DF5] hover:bg-[#4B2FD6] disabled:opacity-60 disabled:cursor-not-allowed text-white px-6 py-2.5 rounded-xl text-sm font-semibold transition-all"
                    >
                      {passwordSaving ? <Loader2 size={15} className="animate-spin" /> : <Shield size={15} />}
                      {passwordSaving ? t('Saqlanmoqda...') : t("Parolni o'zgartirish")}
                    </button>
                  </div>
                </form>
              </motion.div>
            )}

            <div className={`${cardCls} mt-6`}>
              <h2 className="font-semibold text-[#0B0B12] mb-2 flex items-center gap-2">
                <Globe size={17} className="text-[#5B3DF5]" />
                {t('Interfeys tili')}
              </h2>
              <p className="text-sm leading-relaxed text-keleshek-muted mb-4 max-w-prose">
                {t('Til tanlash butun saytga darhol qo‘llanadi; kontent tarjimasi bo‘lmasa asl tilida qoladi.')}
              </p>
              <LanguageSwitcher />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
