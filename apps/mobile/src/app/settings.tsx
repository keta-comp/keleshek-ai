import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Switch, Text, TextInput, View } from 'react-native';
import { Image } from 'expo-image';
import { useT, type TFn } from '@/i18n';
import { formatGrade, normalizeGrade } from '@/config/locality';
import { removeAvatar, uploadAvatar, type AvatarFailure } from '~/lib/avatar';
import { serverErrorMessage } from '@/lib/serverErrors';
import { supabase } from '~/lib/supabase';
import { useSession } from '~/lib/session';
import { colors, font, radius, space, clay } from '~/lib/theme';
import { Card, Header, LanguagePicker, Loading, Pill, PrimaryButton } from '~/components/ui';
import { ReminderCard } from '~/components/ReminderCard';
import MASCOT from '~assets/brand/mascot-greeting.png';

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

/**
 * Avatar xatolari → matn. Har bir `t()` chaqiruvi literal: audit o'zgaruvchi
 * ichidagi kalitni ko'rmaydi (qarang `scripts/i18n-audit.mjs`).
 */
function avatarMessage(t: TFn, kind: AvatarFailure): string {
  if (kind === 'upload') return t('Rasm yuklanmadi — internet aloqasini tekshirib qayta urinib ko‘ring.');
  if (kind === 'save') return t('Rasm yuklandi, lekin profilga saqlanmadi.');
  if (kind === 'read-back') return t('Rasm saqlandi, lekin ko‘rinmayapti — qayta urinib ko‘ring.');
  if (kind === 'empty') return t('Rasm o‘qilmadi — boshqa rasmni tanlab ko‘ring.');
  return t('Rasm tanlanmadi.');
}

export default function SettingsScreen() {
  const t = useT();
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

  const [avatarBusy, setAvatarBusy] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);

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

  async function changeAvatar() {
    if (!user || avatarBusy) return;
    setAvatarBusy(true);
    setAvatarError(null);
    const res = await uploadAvatar(user.id);
    setAvatarBusy(false);
    if (!res.ok) {
      if (res.error !== 'cancelled') setAvatarError(avatarMessage(t, res.error));
      return;
    }
    await refreshProfile();
    setNotice(t('Profil rasmi yangilandi.'));
  }

  async function dropAvatar() {
    if (!user || avatarBusy) return;
    setAvatarBusy(true);
    setAvatarError(null);
    const done = await removeAvatar(user.id);
    setAvatarBusy(false);
    if (!done) {
      setAvatarError(avatarMessage(t, 'save'));
      return;
    }
    await refreshProfile();
    setNotice(t('Rasm o‘chirildi.'));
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
      setPrefsError(serverErrorMessage(err.message, t('Bildirishnoma sozlamalari saqlanmadi.')));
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
          <LanguagePicker align="start" />
          <Text style={font.tiny}>
            {t('Til butun ilovaga darhol qoʻllanadi — qayta kirish shart emas.')}
          </Text>
        </Card>

        <Card style={{ gap: space.sm }}>
          <Text style={font.h3}>{t('Profil')}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <Pressable onPress={() => void changeAvatar()} disabled={avatarBusy} hitSlop={4}>
              {({ pressed }) => (
                <View
                  style={{
                    width: 68,
                    height: 68,
                    borderRadius: radius.pill,
                    overflow: 'hidden',
                    backgroundColor: colors.violet50,
                    borderWidth: 2,
                    borderColor: '#fff',
                    boxShadow: pressed ? clay.pressed : clay.chip,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Image
                    source={profile?.avatar_url ? { uri: profile.avatar_url } : MASCOT}
                    style={{ width: 68, height: 68 }}
                    contentFit="cover"
                    transition={160}
                  />
                  {avatarBusy ? (
                    <View
                      style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        backgroundColor: 'rgba(255,255,255,0.72)',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <ActivityIndicator color={colors.violet600} />
                    </View>
                  ) : null}
                </View>
              )}
            </Pressable>
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={[font.h3, { fontSize: 15 }]}>{t('Profil rasmi')}</Text>
              <Text style={font.tiny}>{t('Galereyadan tanlanadi — kamera ruxsati so‘ralmaydi.')}</Text>
              <Pressable
                onPress={() => void (profile?.avatar_url ? dropAvatar() : changeAvatar())}
                hitSlop={6}
                disabled={avatarBusy}
              >
                <Text
                  style={[
                    font.tiny,
                    { color: profile?.avatar_url ? colors.danger : colors.violet700, fontWeight: '800' },
                  ]}
                >
                  {profile?.avatar_url ? t('Rasmni o‘chirish') : t('Rasm tanlash')}
                </Text>
              </Pressable>
            </View>
          </View>
          {avatarError ? (
            <Text style={[font.small, { color: colors.danger }]}>{avatarError}</Text>
          ) : null}
          <View style={{ height: 1, backgroundColor: colors.line, marginVertical: 2 }} />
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
          <View style={{ marginTop: 4 }}>
            <PrimaryButton label={t('Saqlash')} onPress={() => void saveProfile()} loading={saving} />
          </View>
          <Text style={font.tiny}>
            {t('Raqamli telefon, pasport yoki millat soʻralmaydi va saqlanmaydi.')}
          </Text>
        </Card>

        <Card style={{ gap: space.md }}>
          <ReminderCard kind="student" />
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
