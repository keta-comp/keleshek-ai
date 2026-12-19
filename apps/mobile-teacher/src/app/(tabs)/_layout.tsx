import { Ionicons } from '@expo/vector-icons';
import { router, Tabs } from 'expo-router';
import { useEffect } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useT } from '@/i18n';
import { useSession } from '~/lib/session';
import { colors } from '~/lib/theme';

/**
 * Ustoz ish maydoni — talaba ilovasi kabi pastki navigatsiya. Avval bitta
 * `/teaching` sahifasi ham kurslarni, ham o'quvchilarni, ham hisobni
 * yuqoriga-_pastga tiqib chiqarardi; endi har bo'lim alohida tab.
 */
export default function TabsLayout() {
  const t = useT();
  const insets = useSafeAreaInsets();
  const status = useSession(state => state.status);
  useEffect(() => {
    if (status === 'anon') router.replace('/kirish');
  }, [status]);

  const icon =
    (on: keyof typeof Ionicons.glyphMap, off: keyof typeof Ionicons.glyphMap) =>
    ({ focused }: { focused: boolean }) => (
      <Ionicons name={focused ? on : off} size={21} color={focused ? colors.violet600 : colors.faint} />
    );

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.violet600,
        tabBarInactiveTintColor: colors.faint,
        tabBarStyle: {
          backgroundColor: '#fff',
          borderTopWidth: 0,
          boxShadow: '0 -8px 24px -18px rgba(44, 24, 96, 0.5)',
          // `height` qo'lda: uch tugmeli telefonlarda yozuvlar tizim
          // navigatsiya paneli ostida qolmasligi kerak.
          height: 62 + insets.bottom,
          paddingTop: 6,
          paddingBottom: insets.bottom + 6,
        },
        tabBarLabelStyle: { fontSize: 10.5, fontWeight: '700', letterSpacing: 0.1 },
      }}
    >
      <Tabs.Screen name="panel" options={{ title: t('Ish maydoni'), tabBarIcon: icon('grid', 'grid-outline') }} />
      <Tabs.Screen name="courses" options={{ title: t('Kurslarim'), tabBarIcon: icon('library', 'library-outline') }} />
      <Tabs.Screen name="students" options={{ title: t('Oʻquvchilar'), tabBarIcon: icon('people', 'people-outline') }} />
      <Tabs.Screen name="profile" options={{ title: t('Hisob'), tabBarIcon: icon('person', 'person-outline') }} />
    </Tabs>
  );
}
