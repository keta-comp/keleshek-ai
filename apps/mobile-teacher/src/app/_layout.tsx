import 'mobile/lib/storage';
import 'mobile/lib/catalogs';
import { useEffect, useState } from 'react';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import { initLocale } from '@/i18n';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSession } from '~/lib/session';
import { syncReminder } from '~/lib/notifications';
import { colors } from '~/lib/theme';

SplashScreen.preventAutoHideAsync().catch(() => {
  /* web preview'da splash yo'q — xato sanalmaydi */
});

export default function RootLayout() {
  const [ready, setReady] = useState(false);
  const insets = useSafeAreaInsets();
  const boot = useSession(state => state.boot);

  useEffect(() => {
    let alive = true;
    void (async () => {
      // Til katalogi birinchi kadrda o'z holida bo'lishi kerak.
      await initLocale();
      await boot();
      if (alive) setReady(true);
    })();
    return () => {
      alive = false;
    };
  }, [boot]);

  useEffect(() => {
    if (ready) void SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  // Eslatma matni til bo'yicha yangilanadi: navbatdagi xabar o'z matnini
  // o'zida saqlaydi, shuning uchun ochilishda qayta yozamiz.
  useEffect(() => {
    if (ready) void syncReminder('teacher');
  }, [ready]);

  if (!ready) return <View style={{ flex: 1, backgroundColor: colors.canvas }} />;

  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { paddingTop: insets.top, backgroundColor: colors.canvas },
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="intro" />
        <Stack.Screen name="home" />
        {/* Pastki navigatsiya: panel / kurslar / oʻquvchilar / hisob. */}
        <Stack.Screen name="(tabs)" />
        {/* Guruhda bitta ekran va `(auth)/_layout.tsx` yo'q — expo-router
            nomni tekis ko'rinishda beradi, aks holda konsolda «No route named
            "(auth)"» degan ogohlantirish chiqadi. */}
        <Stack.Screen name="(auth)/kirish" />
        <Stack.Screen name="auth/callback" options={{ presentation: 'transparentModal', animation: 'fade' }} />
        <Stack.Screen name="teaching/new-course" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="teaching/course/[id]" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="telegram" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="universities" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="university/[id]" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="about" options={{ animation: 'slide_from_right' }} />
      </Stack>
    </>
  );
}
