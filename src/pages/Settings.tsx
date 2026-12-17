import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import {
  User, Mail, MapPin, Save, CheckCircle2, AlertCircle, Loader2,
  Settings as SettingsIcon, Bell, Shield, LogOut, Camera, BookOpen, Phone, Globe,
} from 'lucide-react';
import { useAuthStore, roleLabel } from '../stores/authStore';
import { supabase } from '../lib/supabase';
import { deleteAccount } from '../lib/account';
import { useNavigate } from 'react-router-dom';
import { CITIES, formatGrade, GRADE_OPTIONS, normalizeGrade, REGIONS } from '../config/locality';
import { ROUTES } from '../config/routes';
import { MIN_PASSWORD_LENGTH } from '../config/env';
import { useT } from '../i18n/hooks';
import LanguageSwitcher from '../components/LanguageSwitcher';
import TelegramReminderCard from '../components/TelegramReminderCard';

type Tab = 'profile' | 'notifications' | 'security';

/** Tasdiq so'zi — bir bosishda butun hisob ketmasin. */
const CONFIRM_WORD = "O'CHIRISH";

/**
 * `delete_account()` xato kodlari → tushuntirish. Server xabarini o'zi
 * o'zbekcha yozilgan, shuning uchun kod bo'yicha tarjima qilinadi.
 */
const DELETE_ERRORS: Record<string, string> = {
  '42501': 'Hisobni o‘chirish uchun tizimga kiring.',
  P0001: 'Oxirgi administrator hisobini o‘chirib bo‘lmaydi — avval boshqa administrator tayinlang.',
  unknown: 'Hisobni o‘chirib bo‘lmadi. Internet aloqasini tekshirib, qayta urinib ko‘ring.',
};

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

const cardCls = 'rounded-3xl border border-keleshek-border bg-white p-7';
const inputCls =
  'w-full rounded-xl border border-keleshek-border bg-white py-3 pl-10 pr-4 text-sm text-keleshek-ink transition-colors focus:border-keleshek-purple-dark focus:outline-none focus:ring-2 focus:ring-keleshek-purple/20';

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

  // Hisobni o'chirish — Play Market talabi: foydalanuvchi o'z ma'lumotini
  // ilova ichidan o'chira olishi kerak («Chiqish» yetarli emas).
  const [askDelete, setAskDelete] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  /*
   * Guruh ro'yxati asosida yaratilgan hisoblarda pochta manzili o'quvchiki
   * bo'lmasligi mumkin — «Parolni unutdingizmi» shu manzilga ishlaydi.
   * Shuning uchun hisob egasiga o'z manzilini qo'yish imkon beriladi.
   */
  const [claimEmail, setClaimEmail] = useState('');
  const [claimOpen, setClaimOpen] = useState(false);
  const [claimSaving, setClaimSaving] = useState(false);
  const [claimMsg, setClaimMsg] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);
  const importedAccount = Boolean(profile?.import_batch);

  useEffect(() => {
    if (profile?.import_batch) setClaimOpen(true);
  }, [profile?.import_batch]);

  useEffect(() => {
    if (!claimMsg) return;
    const timer = setTimeout(() => setClaimMsg(null), 5000);
    return () => clearTimeout(timer);
  }, [claimMsg]);

  /* Uchta «saqlandi» belgisi bir oynada yoqilishi mumkin: har birini alohida
     effect o'chiradi — shunda birinchi taymer yangisini ertasiga yo'q
     qilmaydi va unmount'da qolib ketmaydi. */
  useEffect(() => {
    if (!success) return;
    const timer = setTimeout(() => setSuccess(false), 3000);
    return () => clearTimeout(timer);
  }, [success]);
  useEffect(() => {
    if (!prefsSaved) return;
    const timer = setTimeout(() => setPrefsSaved(false), 3000);
    return () => clearTimeout(timer);
  }, [prefsSaved]);
  useEffect(() => {
    if (!passwordSuccess) return;
    const timer = setTimeout(() => setPasswordSuccess(false), 3000);
    return () => clearTimeout(timer);
  }, [passwordSuccess]);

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
      console.warn('[settings:save]', updateError.message);
      setError(t("O'zgarishlarni saqlab bo'lmadi. Qayta urinib ko'ring."));
    } else {
      setSuccess(true);
      await fetchProfile();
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
      setPrefsError(t('Tanlamalar saqlanmadi — qayta urinib koʻring.'));
      return;
    }
    setPrefs({ ...DEFAULT_PREFS, ...(stored.prefs as Partial<NotifPrefs>) });
    setPrefsStored(true);
    setPrefsSaved(true);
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
    }
  };

  const handleClaimEmail = async () => {
    const next = claimEmail.trim().toLowerCase();
    setClaimMsg(null);
    if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(next)) {
      setClaimMsg({ tone: 'err', text: t('Email manzil formati noto‘g‘ri') });
      return;
    }
    setClaimSaving(true);
    const { data, error: emailError } = await supabase.auth.updateUser({ email: next });
    setClaimSaving(false);
    if (emailError) {
      setClaimMsg({ tone: 'err', text: emailError.message });
      return;
    }
    // Natijani taxmin qilmaymiz: qaysi holat ekanga javobdan ko'rinadi.
    const applied = (data.user?.email || '').toLowerCase() === next;
    setClaimMsg({
      tone: 'ok',
      text: applied ? t('Email manzilingiz yangilandi.') : t('Yangi manzilga tasdiq xati yuborildi — havolani bosing.'),
    });
    setClaimEmail('');
    if (importedAccount) setClaimOpen(false);
  };

  const handleSignOut = async () => {
    await signOut();
    navigate(ROUTES.home);
  };

  const handleDeleteAccount = async () => {
    setDeleting(true);
    setDeleteError(null);
    const code = await deleteAccount(user.id);
    setDeleting(false);
    if (code) {
      setDeleteError(t(DELETE_ERRORS[code] ?? DELETE_ERRORS.unknown));
      return;
    }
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
    <div className="min-h-screen bg-keleshek-surface pt-16">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-1">
            <SettingsIcon size={20} className="text-keleshek-purple-dark" />
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-keleshek-ink">{t('Sozlamalar')}</h1>
          </div>
          <p className="mt-1 text-sm text-keleshek-muted">{t('Profilingizni boshqaring va xavfsizlikni sozlang')}</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          <div className="lg:col-span-1 space-y-3">
            <div className="rounded-3xl border border-keleshek-border bg-white p-5 text-center">
              <div className="relative inline-block mb-3">
                {profile?.avatar_url ? (
                  <img
                    src={profile.avatar_url}
                    alt={displayName}
                    className="w-20 h-20 rounded-full object-cover mx-auto"
                  />
                ) : (
                  <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-keleshek-purple-deep text-2xl font-bold tracking-tight text-white">
                    {initials}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => fileInput.current?.click()}
                  disabled={avatarSaving}
                  aria-label={t('Profil rasmini yangilash')}
                  className="absolute bottom-0 right-0 flex h-7 w-7 items-center justify-center rounded-full border-2 border-keleshek-border bg-white text-keleshek-muted transition-colors hover:border-keleshek-purple-dark hover:text-keleshek-purple-dark disabled:opacity-60"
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
              <p className="text-sm font-semibold text-keleshek-ink">{displayName}</p>
              <p className="text-xs text-keleshek-muted truncate">{user.email}</p>
              <span className="mt-2 inline-block rounded-full border border-keleshek-purple/20 bg-keleshek-purple-glow px-2.5 py-0.5 text-xs font-semibold text-keleshek-purple-dark">
                {t(roleLabel[role])}
              </span>
              {avatarError && (
                <p className="mt-3 text-xs text-red-600 text-left leading-relaxed">{avatarError}</p>
              )}
            </div>

            <div className="rounded-3xl border border-keleshek-border bg-white p-2">
              {tabs.map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  aria-current={activeTab === tab.id ? 'page' : undefined}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${
                    activeTab === tab.id
                      ? 'bg-keleshek-purple-glow font-semibold text-keleshek-purple-dark'
                      : 'font-medium text-keleshek-muted hover:bg-keleshek-surface hover:text-keleshek-ink'
                  }`}
                >
                  <tab.icon size={15} />
                  {t(tab.label)}
                </button>
              ))}

              <div className="mt-2 border-t border-keleshek-border pt-2">
                <button
                  onClick={handleSignOut}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-red-600 transition-colors hover:bg-red-50"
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
                <h2 className="mb-6 flex items-center gap-2 font-display text-lg font-bold text-keleshek-ink">
                  <User size={17} className="text-keleshek-purple-dark" />
                  {t('Shaxsiy ma\'lumotlar')}
                </h2>

                <form onSubmit={handleSaveProfile} className="space-y-5">
                  <div>
                    <label className="mb-1.5 block text-sm font-semibold text-keleshek-ink">{t('To\'liq ism')}</label>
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
                    <label className="mb-1.5 block text-sm font-semibold text-keleshek-ink">
                      {t('Email manzil')}
                      {!importedAccount && (
                        <span className="ml-2 text-xs font-normal text-keleshek-muted">{t('(o\'zgartirib bo\'lmaydi)')}</span>
                      )}
                    </label>
                    <div className="relative">
                      <Mail size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-keleshek-muted" />
                      <input
                        type="email"
                        value={user.email || ''}
                        readOnly
                        className="w-full cursor-not-allowed rounded-xl border border-keleshek-border bg-keleshek-surface py-3 pl-10 pr-4 text-sm text-keleshek-muted"
                      />
                    </div>
                    {importedAccount && (
                      <p className="mt-2 flex items-start gap-1.5 text-xs text-keleshek-muted">
                        <AlertCircle size={13} className="mt-px shrink-0 text-amber-600" />
                        {t('Bu hisob guruh ro‘yxati asosida yaratilgan — manzil sizniki bo‘lmasligi mumkin.')}
                      </p>
                    )}
                    {claimOpen ? (
                      <div className="mt-3 rounded-xl bg-keleshek-surface p-3">
                        <input
                          type="email"
                          value={claimEmail}
                          onChange={e => setClaimEmail(e.target.value)}
                          placeholder={t('sizning@email.com')}
                          className="w-full rounded-lg border border-keleshek-border bg-white px-3 py-2.5 text-sm text-keleshek-ink focus:border-keleshek-purple-dark focus:outline-none"
                        />
                        <div className="mt-2.5 flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={handleClaimEmail}
                            disabled={claimSaving || !claimEmail.trim()}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-keleshek-purple px-3.5 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
                          >
                            {claimSaving ? <Loader2 size={13} className="animate-spin" /> : <CheckCircle2 size={13} />}
                            {t('Saqlash')}
                          </button>
                          <button
                            type="button"
                            onClick={() => { setClaimOpen(false); setClaimMsg(null); setClaimEmail(''); }}
                            className="rounded-lg px-3 py-2 text-xs font-semibold text-keleshek-muted hover:text-keleshek-ink"
                          >
                            {t('Bekor qilish')}
                          </button>
                        </div>
                        <p className="mt-2 text-[11.5px] leading-relaxed text-keleshek-muted">
                          {t('Parolni tiklash xatlari shu manzilga boradi — shuning uchun o‘zingizniki bo‘lsin.')}
                        </p>
                        {claimMsg && (
                          <p className={claimMsg.tone === 'ok' ? 'mt-2 text-xs font-medium text-emerald-700' : 'mt-2 text-xs font-medium text-red-600'}>
                            {claimMsg.text}
                          </p>
                        )}
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setClaimOpen(true)}
                        className="mt-2 text-xs font-semibold text-keleshek-purple-dark underline-offset-2 hover:underline"
                      >
                        {t('Emailni o‘zgartirish')}
                      </button>
                    )}
                  </div>

                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-sm font-semibold text-keleshek-ink">{t('Telefon')}</label>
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
                      <label className="mb-1.5 block text-sm font-semibold text-keleshek-ink">{t('Shahar')}</label>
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
                    <label className="mb-1.5 block text-sm font-semibold text-keleshek-ink">{t('Hudud / viloyat')}</label>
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
                    <label className="mb-1.5 block text-sm font-semibold text-keleshek-ink">{t('Maktab / tashkilot')}</label>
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
                    <label className="mb-1.5 block text-sm font-semibold text-keleshek-ink">{t('Sinf / daraja')}</label>
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                      {GRADE_OPTIONS.map(g => (
                        <button
                          key={g}
                          type="button"
                          onClick={() => setGrade(grade === g ? '' : g)}
                          aria-pressed={grade === g}
                          className={`rounded-xl border-2 px-2 py-2.5 text-center text-xs font-semibold tabular-nums transition-colors ${
                            grade === g
                              ? 'border-keleshek-purple-dark bg-keleshek-purple-glow text-keleshek-purple-dark'
                              : 'border-keleshek-border bg-white text-keleshek-muted hover:border-keleshek-purple-dark/50'
                          }`}
                        >
                          {t(g)}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-semibold text-keleshek-ink">{t('Rol')}</label>
                    <div className="rounded-xl border border-keleshek-border bg-keleshek-surface px-4 py-3 text-sm text-keleshek-muted">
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
                      className="flex items-center gap-2 rounded-xl bg-keleshek-purple-dark px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-keleshek-purple-deep disabled:opacity-60"
                    >
                      {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
                      {saving ? t('Saqlanmoqda...') : t('Saqlash')}
                    </button>
                  </div>
                </form>
              </motion.div>
            )}

            {activeTab === 'notifications' && (
              <>
              <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className={cardCls}>
                <h2 className="mb-6 flex items-center gap-2 font-display text-lg font-bold text-keleshek-ink">
                  <Bell size={17} className="text-keleshek-purple-dark" />
                  {t('Bildirishnomalar')}
                </h2>

                {prefsLoading ? (
                  <div className="flex items-center gap-2 text-sm text-keleshek-muted py-6">
                    <Loader2 size={16} className="animate-spin" /> {t('Yuklanmoqda...')}
                  </div>
                ) : (
                  <div className="space-y-4">
                    {NOTIF_ITEMS.map(item => (
                      <div key={item.key} className="flex items-center justify-between gap-4 border-b border-keleshek-border py-3 last:border-0">
                        <div>
                          <p className="flex items-center gap-2 text-sm font-semibold text-keleshek-ink">
                            {t(item.label)}
                            {!item.enforced && (
                              <span className="rounded-full border border-keleshek-border bg-keleshek-surface px-2 py-0.5 text-[12.5px] font-semibold text-keleshek-muted">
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
                          title={item.enforced ? undefined : t('Bu bildirishnoma hali yuborilmaydi')}
                          onClick={() => setPrefs(p => ({ ...p, [item.key]: !p[item.key] }))}
                          className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
                            prefs[item.key] ? 'bg-keleshek-purple-dark' : 'bg-keleshek-border'
                          } ${item.enforced ? '' : 'opacity-40 cursor-not-allowed'}`}
                        >
                          <span
                            className="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white ring-1 ring-keleshek-border transition-transform"
                            style={{ transform: prefs[item.key] ? 'translateX(20px)' : 'translateX(0)' }}
                          />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {!prefsLoading && !prefsStored && (
                  <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-800">
                    {t('Tanlamalar hali saqlanmagan — «Saqlash» tugmasini bosing.')}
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
                    {t('Tanlamalar saqlandi')}
                  </div>
                )}

                <div className="flex justify-end pt-4">
                  <button
                    type="button"
                    onClick={handleSavePrefs}
                    disabled={prefsSaving || prefsLoading}
                    className="flex items-center gap-2 rounded-xl bg-keleshek-purple-dark px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-keleshek-purple-deep disabled:opacity-60"
                  >
                    {prefsSaving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
                    {prefsSaving ? t('Saqlanmoqda...') : t('Saqlash')}
                  </button>
                </div>
              </motion.div>

              {/* Telegram kanali — sayt ichidagi qoʻngʻiroqdan tashqariga chiqadigan yagona yoʻl.
                  Sarlavha va holat belgisi kartochkaning ichida: ikki marta yozilmasin. */}
              <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className={`${cardCls} mt-6`}>
                <TelegramReminderCard />
              </motion.div>
              </>
            )}

            {activeTab === 'security' && (
              <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className={cardCls}>
                <h2 className="mb-6 flex items-center gap-2 font-display text-lg font-bold text-keleshek-ink">
                  <Shield size={17} className="text-keleshek-purple-dark" />
                  {t('Xavfsizlik')}
                </h2>

                <form onSubmit={handleChangePassword} className="space-y-4">
                  <div className="mb-2 rounded-xl border border-keleshek-border bg-keleshek-surface p-4">
                    <p className="text-sm text-keleshek-muted">
                      {t('Parolni o\'zgartirish uchun yangi parolni ikki marta kiriting.')}
                    </p>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-semibold text-keleshek-ink">{t('Yangi parol')}</label>
                    <input
                      type="password"
                      value={newPassword}
                      onChange={e => setNewPassword(e.target.value)}
                      placeholder={t('Kamida 6 ta belgi')}
                      className="w-full rounded-xl border border-keleshek-border bg-white px-4 py-3 text-sm text-keleshek-ink transition-colors focus:border-keleshek-purple-dark focus:outline-none focus:ring-2 focus:ring-keleshek-purple/20"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-semibold text-keleshek-ink">{t('Yangi parolni tasdiqlang')}</label>
                    <input
                      type="password"
                      value={confirmNewPassword}
                      onChange={e => setConfirmNewPassword(e.target.value)}
                      placeholder={t('Parolni qayta kiriting')}
                      className={`w-full rounded-xl border bg-white px-4 py-3 text-sm text-keleshek-ink transition-colors focus:outline-none focus:ring-2 ${
                        confirmNewPassword && confirmNewPassword !== newPassword
                          ? 'border-red-400 focus:border-red-500 focus:ring-red-400/20'
                          : 'border-keleshek-border focus:border-keleshek-purple-dark focus:ring-keleshek-purple/20'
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
                      className="flex items-center gap-2 rounded-xl bg-keleshek-purple-dark px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-keleshek-purple-deep disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {passwordSaving ? <Loader2 size={15} className="animate-spin" /> : <Shield size={15} />}
                      {passwordSaving ? t('Saqlanmoqda...') : t("Parolni o'zgartirish")}
                    </button>
                  </div>
                </form>
              </motion.div>
            )}

            {activeTab === 'security' && (
              <div className={`${cardCls} mt-6 border-red-200`}>
                <h2 className="mb-2 flex items-center gap-2 font-display text-lg font-bold text-keleshek-ink">
                  <AlertCircle size={17} className="text-red-600" />
                  {t('Hisobni o‘chirish')}
                </h2>
                <p className="mb-4 max-w-prose text-sm leading-relaxed text-keleshek-muted">
                  {t('Profil, reja, test natijalari, dars progressi, Brain Arena raundlari va yuklagan fayllaringiz butunlay o‘chiriladi. Bu amalni qaytarib bo‘lmaydi.')}
                </p>
                {!askDelete ? (
                  <button
                    onClick={() => setAskDelete(true)}
                    className="rounded-xl border border-red-300 px-5 py-2.5 text-sm font-semibold text-red-700 transition-colors hover:bg-red-50"
                  >
                    {t('Hisobni o‘chirish')}
                  </button>
                ) : (
                  <div className="max-w-md space-y-3">
                    <input
                      value={confirmText}
                      onChange={e => setConfirmText(e.target.value)}
                      placeholder={t('Tasdiqlash uchun “{word}” deb yozing', { word: CONFIRM_WORD })}
                      autoComplete="off"
                      className={inputCls}
                    />
                    {deleteError && (
                      <div className="flex items-center gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                        <AlertCircle size={15} className="flex-shrink-0" />
                        {deleteError}
                      </div>
                    )}
                    <div className="flex justify-end gap-3">
                      <button
                        onClick={() => {
                          setAskDelete(false);
                          setConfirmText('');
                          setDeleteError(null);
                        }}
                        className="rounded-xl border border-keleshek-border px-5 py-2.5 text-sm font-semibold text-keleshek-ink transition-colors hover:bg-keleshek-surface"
                      >
                        {t('Bekor qilish')}
                      </button>
                      <button
                        onClick={handleDeleteAccount}
                        disabled={
                          deleting || confirmText.trim().replace(/’/g, "'") !== CONFIRM_WORD
                        }
                        className="flex items-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {deleting ? <Loader2 size={15} className="animate-spin" /> : <AlertCircle size={15} />}
                        {deleting ? t('O‘chirilmoqda…') : t('Hisobni o‘chirish')}
                      </button>
                    </div>
                  </div>
                )}
                <p className="mt-3 text-xs text-keleshek-muted">
                  {t('To‘lov tizimi hozircha yopiq — o‘chirish uchun hech qanday pul undirilmaydi.')}
                </p>
              </div>
            )}

            <div className={`${cardCls} mt-6`}>
              <h2 className="mb-2 flex items-center gap-2 font-display text-lg font-bold text-keleshek-ink">
                <Globe size={17} className="text-keleshek-purple-dark" />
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
