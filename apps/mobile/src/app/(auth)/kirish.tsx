import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Redirect } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useT } from '@/i18n';
import { formatGrade } from '@/config/locality';
import { signInWithGoogle, signInWithTelegram } from '~/lib/oauth';
import { useTelegramBot } from '~/lib/telegram';
import { useSession } from '~/lib/session';
import { backendConfigured, MIN_PASSWORD_LENGTH, SITE_URL } from '~/lib/env';
import { LanguageChip, Pill, PrimaryButton, Screen } from '~/components/ui';
import { colors, font, radius, space, clay } from '~/lib/theme';
import Svg, { Path } from 'react-native-svg';
import LOGO from '~assets/brand/logo.png';

type Mode = 'login' | 'signup';

const SUPPORTED_GRADES = [9, 10, 11] as const;

const FIELD = {
  backgroundColor: colors.surface,
  boxShadow: clay.raised,
  borderWidth: 1,
  borderColor: colors.line,
  borderRadius: radius.md,
  paddingHorizontal: space.md + 2,
  paddingVertical: 13,
  fontSize: 15,
  color: colors.ink,
} as const;

/** Vebdagi `TelegramMark` bilan bir xil yo'l — brend belgisi bir xil ko'rinsin. */
function TelegramMark({ size = 18 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M21.9 4.3 18.7 19c-.2 1.1-.9 1.3-1.8.8l-5-3.7-2.4 2.3c-.3.3-.5.5-1 .5l.4-5.2 8.6-7.8c.4-.3-.1-.5-.6-.2L5.7 13.6.8 12.1c-1.1-.4-1.2-1.1.3-1.7l19.2-7.4c.9-.3 1.6.3 1.6 1.3z"
        fill="#29A9E1"
      />
    </Svg>
  );
}

function legal(path: 'shartlar' | 'maxfiylik') {
  return `${SITE_URL}/${path}`;
}

export default function AuthScreen() {
  const t = useT();
  const status = useSession(state => state.status);
  const signIn = useSession(state => state.signInWithPassword);
  const signUp = useSession(state => state.signUp);
  const resetPassword = useSession(state => state.resetPassword);

  const [mode, setMode] = useState<Mode>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [grade, setGrade] = useState('');
  const telegramBotId = useTelegramBot();
  const [busy, setBusy] = useState<'mail' | 'google' | 'telegram' | 'reset' | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (status === 'auth') return <Redirect href="/home" />;

  async function submitMail() {
    setNotice(null);
    setError(null);
    if (mode === 'signup' && fullName.trim().length < 3) {
      setError(t('Ismingizni to‘liq yozing.'));
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError(t('E-pochta manzili noto‘g‘ri ko‘rinadi.'));
      return;
    }
    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(t('Parol kamida {n} ta belgidan iborat bo‘lishi kerak', { n: MIN_PASSWORD_LENGTH }));
      return;
    }
    setBusy('mail');
    try {
      if (mode === 'login') {
        const message = await signIn(email, password);
        if (message) setError(message);
        return;
      }
      const res = await signUp(fullName, email, password, grade);
      if (res.error) {
        setError(res.error);
      } else if (res.needsConfirm) {
        setNotice(t('Hisob yaratildi — pochtaingizga yuborilgan havolani ochib kirishni tugating.'));
      }
    } finally {
      setBusy(null);
    }
  }

  async function submitGoogle() {
    setNotice(null);
    setError(null);
    setBusy('google');
    try {
      const res = await signInWithGoogle();
      if (res.error) setError(res.error);
      else if (res.cancelled) setNotice(t('Google orqali kirish bekor qilindi.'));
    } finally {
      setBusy(null);
    }
  }

  async function submitTelegram() {
    setNotice(null);
    setError(null);
    setBusy('telegram');
    try {
      const res = await signInWithTelegram();
      if (res.error) setError(res.error);
      else if (res.cancelled) setNotice(t('Telegram orqali kirish bekor qilindi.'));
    } finally {
      setBusy(null);
    }
  }

  async function sendReset() {
    setNotice(null);
    setError(null);
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError(t('Avval e-pochta manzilingizni yozing.'));
      return;
    }
    setBusy('reset');
    try {
      const message = await resetPassword(email);
      if (message) setError(message);
      else setNotice(t('Tiklash havolasi pochtaingizga yuborildi — uni ochib parolni yangilang.'));
    } finally {
      setBusy(null);
    }
  }

  return (
    <Screen floating={<LanguageChip />}>
      <View style={{ alignItems: 'center', gap: space.sm, paddingTop: space.xxl }}>
        <View
          style={{
            width: 72,
            height: 72,
            borderRadius: radius.xl,
            overflow: 'hidden',
            backgroundColor: colors.violet50,
            boxShadow: clay.chip,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Image source={LOGO} style={{ width: 72, height: 72 }} contentFit="contain" />
        </View>
        <Text style={[font.h1, { textAlign: 'center' }]}>{t('Xush kelibsiz!')}</Text>
        <Text style={[font.small, { textAlign: 'center' }]}>
          {t('Davom etish uchun tizimga kiring')}
        </Text>
      </View>

      {!backendConfigured ? (
        <View
          style={{
            backgroundColor: colors.warnSoft,
            borderRadius: radius.lg,
            padding: space.lg,
            gap: 4,
          }}
        >
          <Text style={[font.h3, { color: colors.warn }]}>{t('Backend ulanmagan')}</Text>
          <Text style={[font.small, { color: colors.inkSoft }]}>
            {t('Ilova ma‘lumotlar bazasiga ulana olmadi — EXPO_PUBLIC_SUPABASE sozlamalarini tekshiring.')}
          </Text>
        </View>
      ) : (
        <View style={{ gap: space.md }}>
          <Pressable onPress={busy ? undefined : submitGoogle}>
            <View
              style={{
                height: 50,
                borderRadius: radius.lg,
                borderWidth: 1,
                borderColor: colors.line,
                boxShadow: clay.raised,
                backgroundColor: colors.surface,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: space.sm,
              }}
            >
              {busy === 'google' ? (
                <ActivityIndicator color={colors.violet600} />
              ) : (
                <Ionicons name="logo-google" size={18} color={colors.inkSoft} />
              )}
              <Text style={[font.h3, { color: colors.inkSoft, fontSize: 15 }]}>
                {t('Google orqali davom etish')}
              </Text>
            </View>
          </Pressable>

          {telegramBotId ? (
            <Pressable onPress={busy ? undefined : () => void submitTelegram()}>
              <View
                style={{
                  height: 50,
                  borderRadius: radius.lg,
                  borderWidth: 1,
                  borderColor: colors.line,
                  boxShadow: clay.raised,
                  backgroundColor: colors.surface,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: space.sm,
                }}
              >
                {busy === 'telegram' ? (
                  <ActivityIndicator color={colors.violet600} />
                ) : (
                  <TelegramMark />
                )}
                <Text style={[font.h3, { color: colors.inkSoft, fontSize: 15 }]}>
                  {t('Telegram orqali davom etish')}
                </Text>
              </View>
            </Pressable>
          ) : null}

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <View style={{ flex: 1, height: 1, backgroundColor: colors.line }} />
            <Text style={font.tiny}>{t('yoki')}</Text>
            <View style={{ flex: 1, height: 1, backgroundColor: colors.line }} />
          </View>

          <View style={{ gap: space.sm }}>
            {mode === 'signup' ? (
              <TextInput
                style={FIELD}
                placeholder={t('F.I.Sh.')}
                placeholderTextColor={colors.faint}
                value={fullName}
                onChangeText={setFullName}
                autoComplete="name"
                textContentType="name"
              />
            ) : null}
            <TextInput
              style={FIELD}
              placeholder={t('E-pochta')}
              placeholderTextColor={colors.faint}
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              autoComplete="email"
              textContentType="emailAddress"
            />
            <TextInput
              style={FIELD}
              placeholder={t('Parol')}
              placeholderTextColor={colors.faint}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoComplete={mode === 'signup' ? 'new-password' : 'password'}
              textContentType={mode === 'signup' ? 'newPassword' : 'password'}
              onSubmitEditing={() => void submitMail()}
            />
            {mode === 'signup' ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                <Text style={[font.small, { flex: 1 }]}>{t('Sinf')}</Text>
                {SUPPORTED_GRADES.map((g) => (
                  <Pill
                    key={g}
                    label={formatGrade(String(g))}
                    active={grade === String(g)}
                    onPress={() => setGrade(String(g))}
                  />
                ))}
              </View>
            ) : null}
          </View>

          {error ? (
            <Text style={[font.small, { color: colors.danger }]}>{error}</Text>
          ) : null}
          {notice ? (
            <Text style={[font.small, { color: colors.ok }]}>{notice}</Text>
          ) : null}

          <PrimaryButton
            label={mode === 'login' ? t('Kirish') : t('Ro‘yxatdan o‘tish')}
            onPress={() => void submitMail()}
            loading={busy === 'mail'}
          />

          {mode === 'login' ? (
            <Pressable onPress={busy ? undefined : () => void sendReset()} hitSlop={8}>
              <Text style={[font.small, { textAlign: 'center', color: colors.violet700 }]}>
                {t('Parolni unutdingizmi?')}
              </Text>
            </Pressable>
          ) : null}

          <Pressable
            onPress={() => {
              setMode(mode === 'login' ? 'signup' : 'login');
              setError(null);
              setNotice(null);
            }}
          >
            <Text style={[font.small, { textAlign: 'center' }]}>
              {mode === 'login' ? (
                <>
                  {t('Hisobingiz yo‘qmi?')}{' '}
                  <Text style={{ color: colors.violet700, fontWeight: '800' }}>
                    {t('Ro‘yxatdan o‘tish')}
                  </Text>
                </>
              ) : (
                <>
                  {t('Hisobingiz bormi?')}{' '}
                  <Text style={{ color: colors.violet700, fontWeight: '800' }}>{t('Kirish')}</Text>
                </>
              )}
            </Text>
          </Pressable>

          <View style={{ flexDirection: 'row', justifyContent: 'center', gap: space.sm, paddingTop: space.md }}>
            <Pressable onPress={() => void WebBrowser.openBrowserAsync(legal('shartlar'))}>
              <Text style={[font.tiny, { color: colors.violet700, textDecorationLine: 'underline' }]}>
                {t('Foydalanish shartlari')}
              </Text>
            </Pressable>
            <Text style={font.tiny}>·</Text>
            <Pressable onPress={() => void WebBrowser.openBrowserAsync(legal('maxfiylik'))}>
              <Text style={[font.tiny, { color: colors.violet700, textDecorationLine: 'underline' }]}>
                {t('Maxfiylik siyosati')}
              </Text>
            </Pressable>
          </View>
        </View>
      )}
    </Screen>
  );
}
