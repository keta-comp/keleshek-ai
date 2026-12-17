import { Ionicons } from '@expo/vector-icons';
import { router, Tabs } from 'expo-router';
import { useEffect } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useT } from '@/i18n';
import { useSession } from '~/lib/session';
import { colors } from '~/lib/theme';

export default function TabsLayout() {
  const t = useT();
  const insets = useSafeAreaInsets();
  // Sessiya uzilganda (chiqish yoki muddati tugagan token) profil ma'lumotlari
  // ekranda ko'rinib qolmasin — darhol kirish betiga qaytamiz.
  const status = useSession(state => state.status);
  useEffect(() => {
    if (status === 'anon') router.replace('/kirish');
  }, [status]);
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.violet600,
        tabBarInactiveTintColor: colors.faint,
        tabBarStyle: {
          backgroundColor: '#fff',
          // Qattiq cheg'ara o'rniga yumshoq tushish soyasi: oq fon bilan
          // tutashganda chiziq «kesilgan» ko'rinardi.
          borderTopWidth: 0,
          boxShadow: '0 -8px 24px -18px rgba(44, 24, 96, 0.5)',
          // `height` qo'lda berilgani uchun React Navigation pastki
          // bezak bo'shlig'ini o'zi qo'shmaydi — uch tugmeli telefonlarda
          // yozuvlar navigatsiya paneli ostida qolmasligi kerak.
          height: 62 + insets.bottom,
          paddingTop: 6,
          paddingBottom: insets.bottom + 6,
        },
        tabBarLabelStyle: { fontSize: 10.5, fontWeight: '700', letterSpacing: 0.1 },
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: t('Bosh sahifa'),
          tabBarIcon: ({ focused }) => (
            <Ionicons name={focused ? 'home' : 'home-outline'} size={21} color={focused ? colors.violet600 : colors.faint} />
          ),
        }}
      />
      <Tabs.Screen
        name="discover"
        options={{
          title: t('Kashf etish'),
          tabBarIcon: ({ focused }) => (
            <Ionicons name={focused ? 'game-controller' : 'game-controller-outline'} size={21} color={focused ? colors.violet600 : colors.faint} />
          ),
        }}
      />
      <Tabs.Screen
        name="mentor"
        options={{
          title: t('AI Mentor'),
          tabBarIcon: ({ focused }) => (
            <Ionicons name={focused ? 'chatbubbles' : 'chatbubbles-outline'} size={21} color={focused ? colors.violet600 : colors.faint} />
          ),
        }}
      />
      <Tabs.Screen
        name="roadmap"
        options={{
          title: t('Rejam'),
          tabBarIcon: ({ focused }) => (
            <Ionicons name={focused ? 'map' : 'map-outline'} size={21} color={focused ? colors.violet600 : colors.faint} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: t('Profil'),
          tabBarIcon: ({ focused }) => (
            <Ionicons name={focused ? 'person' : 'person-outline'} size={21} color={focused ? colors.violet600 : colors.faint} />
          ),
        }}
      />
    </Tabs>
  );
}
