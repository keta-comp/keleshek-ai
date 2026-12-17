import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { Redirect, router } from 'expo-router';
import { getInitialURL } from 'expo-linking';
import { useT } from '@/i18n';
import { completeFromUrl } from '~/lib/oauth';
import { useSession } from '~/lib/session';
import { colors, font, space } from '~/lib/theme';

/**
 * OAuth qaytish manzili. Ikkita holat: issiq qaytish (`WebBrowser` sessiyani
 * o'zi almashtiradi, biz faqat kutamiz) va sovuq start — ilova qayta ochilganda
 * `Linking.getInitialURL()` ichida `?code=` qoladi.
 */
export default function AuthCallbackScreen() {
  const t = useT();
  const status = useSession(state => state.status);
  const [failed, setFailed] = useState(false);
  const running = useRef(false);

  useEffect(() => {
    if (status !== 'auth') return;
    const timer = setTimeout(() => router.replace("/home"), 250);
    return () => clearTimeout(timer);
  }, [status]);

  useEffect(() => {
    if (status === 'auth' || running.current) return;
    running.current = true;
    void (async () => {
      const raw = await getInitialURL();
      if (raw) {
        const res = await completeFromUrl(raw);
        if (res.error) setFailed(true);
        return;
      }
      setFailed(true);
    })();
  }, [status]);

  if (status === 'auth') return <Redirect href="/home" />;

  return (
    <View
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        gap: space.md,
        padding: space.xxl,
        backgroundColor: colors.violet900,
      }}
    >
      {failed ? (
        <>
          <Text style={[font.h2, { color: '#fff', textAlign: 'center' }]}>
            {t('Kirish yakunlanmadi')}
          </Text>
          <Text style={[font.small, { color: 'rgba(255,255,255,0.75)', textAlign: 'center' }]}>
            {t('Sahifaga qaytib Google yoki pochta orqali qayta urinib ko‘ring.')}
          </Text>
          <Text
            onPress={() => router.replace('/kirish')}
            style={[font.h3, { color: colors.violet200, marginTop: space.sm }]}
          >
            {t('Kirish sahifasiga qaytish')}
          </Text>
        </>
      ) : (
        <>
          <ActivityIndicator color="#fff" size="large" />
          <Text style={[font.small, { color: 'rgba(255,255,255,0.8)' }]}>{t('Kirish tekshirilmoqda…')}</Text>
        </>
      )}
    </View>
  );
}
