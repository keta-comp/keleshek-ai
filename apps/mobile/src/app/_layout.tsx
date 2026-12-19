import '../lib/storage';
import '../lib/catalogs';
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
      // Til katalogi birinchi kadrdan oldin yetib kelishi kerak, aks holda
      // qaraqalpoqcha interfeys bir lahzaga o'zbekcha ko'rinadi.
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

  // Kunlik eslatma til/soat bo'yicha yangilanib turadi: navbatdagi xabar
  // matnini o'zida saqlaydi, shuning uchun ochilishda qayta yozamiz.
  useEffect(() => {
    if (ready) void syncReminder('student');
  }, [ready]);

  // Splash ham, ilova foni ham oq — oradagi bir kadrlik bo'shliq violet
  // bo'lsa, ochilishda «binafsha chaqnash» ko'rinadi.
  if (!ready) return <View style={{ flex: 1, backgroundColor: colors.canvas }} />;

  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerShown: false,
          // Android edge-to-edge: status bari shaffof, kontent uning ostiga kiradi.
          // Bu bo'shliq qo'shilmasa sarlavha kesiladi va orqaga/qo'ng'iroq tugmalari
          // bosilmaydi — ular status bar oynasi ostida qoladi.
          contentStyle: {
            paddingTop: insets.top,
            backgroundColor: colors.canvas,
          },
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="onboarding" />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="test" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="test/result" options={{ animation: 'slide_from_right' }} />
        {/* `career`/`arena` papkalarida index yo‘q — nom aniq fayl bo‘yicha
            yoziladi, aks holda expo-router «No route named …» deb ogohlantiradi. */}
        <Stack.Screen name="career/[slug]" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="challenge" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="arena/[game]" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="universities" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="university/[id]" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="achievements" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="monthly" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="notifications" options={{ animation: 'slide_from_right' }} />
        {/* Ustoz ish maydoni — `profile.role` ustoz/admin bo'lganlarga ochiladi. */}
        <Stack.Screen name="teaching/index" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="teaching/new-course" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="teaching/course/[id]" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="teaching/students" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="settings" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="about" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="auth/callback" options={{ presentation: 'transparentModal', animation: 'fade' }} />
      </Stack>
    </>
  );
}
