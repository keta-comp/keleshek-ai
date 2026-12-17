import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { useT } from '@/i18n';
import { colors } from '~/lib/theme';

export default function TabsLayout() {
  const t = useT();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.violet600,
        tabBarInactiveTintColor: colors.faint,
        tabBarStyle: {
          backgroundColor: '#fff',
          borderTopColor: colors.line,
          borderTopWidth: 1,
          height: 62,
          paddingTop: 6,
        },
        tabBarLabelStyle: { fontSize: 10.5, fontWeight: '700' },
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
