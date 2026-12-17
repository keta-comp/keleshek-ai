import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, Switch, Text, TextInput, View } from 'react-native';
import { LOCALES, LOCALE_META, useLocale, useSetLocale, useT } from '@/i18n';
import { formatGrade, normalizeGrade } from '@/config/locality';
import { supabase } from '~/lib/supabase';
import { useSession } from '~/lib/session';
import { colors, font, radius, space, clay } from '~/lib/theme';
import { Card, Header, Loading, Pill } from '~/components/ui';

const GRADES = ['5', '6', '7', '8', '9', '10', '11'] as const;

interface NotifPrefs {
  new_mentors: boolean;
  test_results: boolean;
  university_news: boolean;
  ai_tips: boolean;
  offers: boolean;
}

/** Webdagi `DEFAULT_PREFS` bilan bir xil — `offers` ham boshida yoniq. */
const DEFAULT_PREFS: NotifPrefs = {
  new_mentors: true,
  test_results: true,
  university_news: false,
  ai_tips: true,
  offers: true,
};

const PREF_LABELS: Array<{ key: keyof NotifPrefs; label: string }> = [
  { key: 'new_mentors', label: 'Yangi ustozlar va kurslar' },
  { key: 'test_results', label: 'Test natijalari' },
  { key: 'university_news', label: 'Universitet yangiliklari' },
  { key: 'ai_tips', label: 'AI maslahatlari' },
  { key: 'offers', label: 'Aksiyalar va chegirmalar' },
];

const FIELD = {
  backgroundColor: colors.surface,
  boxShadow: clay.raised,
  borderWidth: 1,
  borderColor: colors.line,
  borderRadius: radius.md,
  paddingHorizontal: space.md + 2,
  paddingVertical: 12,
  fontSize: 15,
  color: colors.ink,
} as const;

/** Tasdiq so'zi — qadamni tasodifiy bosishdan saqlaydi. */
const CONFIRM_WORD = "O'CHIRISH";

/** `delete_account()` xato kodlari → tushuntirish (server matni tarjima qilinmaydi). */
const DELETE_ERRORS: Record<string, string> = {
  '42501': 'Hisobni o‘chirish uchun tizimga kiring.',
  P0001: 'Oxirgi administrator hisobini o‘chirib bo‘lmaydi — avval boshqa administrator tayinlang.',
  unknown: 'Hisobni o‘chirib bo‘lmadi. Internet aloqasini tekshirib, qayta urinib ko‘ring.',
  timeout: 'Hisob o‘chirilmadi — ulanish sekin. Qayta urinib ko‘ring.',
};

export default function SettingsScreen() {
  const t = useT();
  const locale = useLocale();
  const setLocale = useSetLocale();
  const user = useSession(state => state.user);
  const profile = useSession(state => state.profile);
  const refreshProfile = useSession(state => state.refreshProfile);
  const deleteAccount = useSession(state => state.deleteAccount);
  const router = useRouter();

  const [fullName, setFullName] = useState('');
  const [city, setCity] = useState('');
  const [grade, setGrade] = useState('');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [prefs, setPrefs] = useState<NotifPrefs>(DEFAULT_PREFS);
  const [prefsLoading, setPrefsLoading] = useState(true);
  const [prefsStored, setPrefsStored] = useState(false);
  const [prefsSaving, setPrefsSaving] = useState(false);
  const [prefsError, setPrefsError] = useState<string | null>(null);

  const [askDelete, setAskDelete] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    setFullName((profile?.full_name ?? '').trim());
    setCity((profile?.city ?? '').trim());
    setGrade(profile?.grade ? String(profile.grade) : '');
  }, [profile]);

  const loadPrefs = useCallback(() => {
    if (!user) return;
    void (async () => {
      const { data } = await supabase
        .from('notification_preferences')
        .select('prefs')
        .eq('user_id', user.id)
        .maybeSingle();
      if (data?.prefs) {
        setPrefs({ ...DEFAULT_PREFS, ...(data.prefs as Partial<NotifPrefs>) });
        setPrefsStored(true);
      } else {
        setPrefs(DEFAULT_PREFS);
        setPrefsStored(false);
      }
      setPrefsLoading(false);
    })();
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      loadPrefs();
    }, [loadPrefs]),
  );

  async function saveProfile() {
    if (!user) return;
    setSaving(true);
    setError(null);
    setNotice(null);
    const { error: err } = await supabase
      .from('profiles')
      .update({
        full_name: fullName.trim() || null,
        city: city.trim() || null,
        grade: normalizeGrade(grade),
      })
      .eq('id', user.id);
    setSaving(false);
    if (err) {
      setError(t("O'zgarishlarni saqlab bo'lmadi. Qayta urinib ko'ring."));
      return;
    }
    await refreshProfile();
    setNotice(t('Saqlandi.'));
  }

  /** Yozuvdan keyin o'qib tekshiramiz: RLS ostida "xatosiz" saqlanmasligi mumkin. */
  async function savePrefs(next: NotifPrefs) {
    if (!user) return;
    setPrefsSaving(true);
    setPrefsError(null);
    const { error: err } = await supabase
      .from('notification_preferences')
      .upsert({ user_id: user.id, prefs: next, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
    if (err) {
      setPrefsSaving(false);
      setPrefsError(err.message);
      return;
    }
    const { data: stored } = await supabase
      .from('notification_preferences')
      .select('prefs')
      .eq('user_id', user.id)
      .maybeSingle();
    setPrefsSaving(false);
    if (!stored) {
      setPrefsStored(false);
      setPrefsError(t('Tanlamalar saqlanmadi — qayta urinib koʻring.'));
      return;
    }
    setPrefsStored(true);
    setPrefs({ ...DEFAULT_PREFS, ...(stored.prefs as Partial<NotifPrefs>) });
  }

  const togglePref = (key: keyof NotifPrefs) => {
    const next = { ...prefs, [key]: !prefs[key] };
    setPrefs(next);
    void savePrefs(next);
  };

  async function confirmDelete() {
    setDeleting(true);
    setDeleteError(null);
    const code = await deleteAccount();
    setDeleting(false);
    if (code) {
      setDeleteError(t(DELETE_ERRORS[code] ?? DELETE_ERRORS.unknown));
      return;
    }
    router.replace('/kirish');
  }

  if (!user) return <Loading />;

  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas }}>
      <Header title={t('Sozlamalar')} />
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: space.xl, paddingBottom: 44, gap: space.lg }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Card style={{ gap: space.md }}>
          <Text style={font.h3}>{t('Til')}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {LOCALES.map(code => (
              <Pill
                key={code}
                label={LOCALE_META[code].endonym}
                active={locale === code}
                onPress={() => void setLocale(code)}
              />
            ))}
          </View>
          <Text style={font.tiny}>
            {t('Til butun ilovaga darhol qoʻllanadi — qayta kirish shart emas.')}
          </Text>
        </Card>

        <Card style={{ gap: space.sm }}>
          <Text style={font.h3}>{t('Profil')}</Text>
          <TextInput
            style={FIELD}
            value={fullName}
            onChangeText={setFullName}
            placeholder={t('F.I.Sh.')}
            placeholderTextColor={colors.faint}
            autoComplete="name"
          />
          <TextInput
            style={FIELD}
            value={city}
            onChangeText={setCity}
            placeholder={t('Shahar / tuman')}
            placeholderTextColor={colors.faint}
          />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, paddingTop: 2 }}>
            {GRADES.map(g => (
              <Pill
                key={g}
                label={formatGrade(g)}
                active={grade === g}
                onPress={() => setGrade(grade === g ? '' : g)}
              />
            ))}
          </View>
          {error ? <Text style={[font.small, { color: colors.danger }]}>{error}</Text> : null}
          {notice ? <Text style={[font.small, { color: colors.ok }]}>{notice}</Text> : null}
          <Pressable
            onPress={() => void saveProfile()}
            disabled={saving}
            style={{
              height: 46,
              borderRadius: radius.md,
              backgroundColor: colors.violet600,
              alignItems: 'center',
              justifyContent: 'center',
              opacity: saving ? 0.6 : 1,
              marginTop: 4,
            }}
          >
            <Text style={{ color: '#fff', fontWeight: '800', fontSize: 15 }}>{t('Saqlash')}</Text>
          </Pressable>
          <Text style={font.tiny}>
            {t('Raqamli telefon, pasport yoki millat soʻralmaydi va saqlanmaydi.')}
          </Text>
        </Card>

        <Card style={{ gap: prefsLoading ? 0 : space.md }}>
          <Text style={font.h3}>{t('Bildirishnomalar')}</Text>
          {prefsLoading ? (
            <Text style={[font.small, { color: colors.muted }]}>{t('Yuklanmoqda…')}</Text>
          ) : (
            PREF_LABELS.map(row => (
              <View
                key={row.key}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: space.md,
                  paddingVertical: 8,
                  borderTopWidth: 1,
                  borderTopColor: colors.line,
                }}
              >
                <Text style={[font.body, { flex: 1, fontSize: 14 }]}>{t(row.label)}</Text>
                <Switch
                  value={prefs[row.key]}
                  onValueChange={() => togglePref(row.key)}
                  disabled={prefsSaving}
                  trackColor={{ true: colors.violet400, false: colors.violet200 }}
                  thumbColor={colors.surface}
                />
              </View>
            ))
          )}
          {prefsError ? <Text style={[font.small, { color: colors.danger }]}>{prefsError}</Text> : null}
          {!prefsLoading && !prefsStored && !prefsError ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
              <Ionicons name="information-circle-outline" size={16} color={colors.faint} />
              <Text style={font.tiny}>{t('Tanlamalar birinchi safar saqlanganda bazaga yoziladi.')}</Text>
            </View>
          ) : null}
        </Card>

        <Card style={{ gap: space.sm }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
            <Ionicons name="alert-circle-outline" size={17} color={colors.danger} />
            <Text style={[font.h3, { color: colors.danger }]}>{t('Hisobni o‘chirish')}</Text>
          </View>
          <Text style={font.small}>
            {t('Profil, reja, test natijalari, dars progressi, Brain Arena raundlari va yuklagan fayllaringiz butunlay o‘chiriladi. Bu amalni qaytarib bo‘lmaydi.')}
          </Text>
          {askDelete ? (
            <>
              <TextInput
                style={FIELD}
                value={confirmText}
                onChangeText={setConfirmText}
                placeholder={t('Tasdiqlash uchun “{word}” deb yozing', { word: CONFIRM_WORD })}
                placeholderTextColor={colors.faint}
                autoCapitalize="characters"
                autoCorrect={false}
              />
              <View style={{ flexDirection: 'row', gap: space.sm }}>
                <Pressable
                  onPress={() => {
                    setAskDelete(false);
                    setConfirmText('');
                    setDeleteError(null);
                  }}
                  style={{ flex: 1, borderRadius: radius.md }}
                >
                  {({ pressed }) => (
                    <View
                      style={{
                        height: 46,
                        borderRadius: radius.md,
                        borderWidth: 1,
                        borderColor: clay.edge,
                        backgroundColor: colors.surface,
                        alignItems: 'center',
                        justifyContent: 'center',
                        boxShadow: pressed ? clay.pressed : clay.chip,
                      }}
                    >
                      <Text style={[font.h3, { fontSize: 14.5 }]}>{t('Bekor qilish')}</Text>
                    </View>
                  )}
                </Pressable>
                <Pressable
                  onPress={() => void confirmDelete()}
                  disabled={deleting || confirmText.trim().replace(/’/g, "'") !== CONFIRM_WORD}
                  style={{ flex: 1, borderRadius: radius.md }}
                >
                  {({ pressed }) => (
                    <View
                      style={{
                        height: 46,
                        borderRadius: radius.md,
                        backgroundColor: colors.danger,
                        alignItems: 'center',
                        justifyContent: 'center',
                        opacity:
                          deleting || confirmText.trim().replace(/’/g, "'") !== CONFIRM_WORD ? 0.45 : 1,
                        boxShadow: pressed ? clay.pressed : `0 3px 0 rgba(140, 30, 24, 0.35)`,
                      }}
                    >
                      <Text style={{ color: '#fff', fontWeight: '800', fontSize: 14.5 }}>
                        {deleting ? t('O‘chirilmoqda…') : t('Hisobni o‘chirish')}
                      </Text>
                    </View>
                  )}
                </Pressable>
              </View>
            </>
          ) : (
            <Pressable onPress={() => setAskDelete(true)} style={{ borderRadius: radius.md }}>
              {({ pressed }) => (
                <View
                  style={{
                    height: 46,
                    borderRadius: radius.md,
                    borderWidth: 1.5,
                    borderColor: 'rgba(179, 38, 30, 0.35)',
                    backgroundColor: colors.surface,
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: pressed ? clay.pressed : clay.raised,
                  }}
                >
                  <Text style={[font.h3, { color: colors.danger, fontSize: 14.5 }]}>
                    {t('Hisobni o‘chirish')}
                  </Text>
                </View>
              )}
            </Pressable>
          )}
          {deleteError ? (
            <Text style={[font.small, { color: colors.danger }]}>{deleteError}</Text>
          ) : null}
          <Text style={font.tiny}>
            {t('To‘lov tizimi hozircha yopiq — o‘chirish uchun hech qanday pul undirilmaydi.')}
          </Text>
        </Card>
      </ScrollView>
    </View>
  );
}
