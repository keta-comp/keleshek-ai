import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { useT } from '@/i18n';
import { Card, GradientCard, Header, LanguagePicker, Pill, PrimaryButton } from '~/components/ui';
import { useSession } from '~/lib/session';
import { clayCard, colors, font, radius, space } from '~/lib/theme';

/** Rol yorliqlari veb-admin bilan bir xil kalitlardan olinadi (`ROLE_LABEL`). */
const ROLE_LABEL: Record<string, string> = {
  student: 'Oʻquvchi',
  teacher: 'Oʻqituvchi',
  mentor: 'Mentor',
  admin: 'Admin',
  super_admin: 'Super admin',
  parent: 'Ota-ona',
};

function Line({
  icon,
  label,
  value,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value?: string;
  onPress: () => void;
}) {
  return (
    <Card onPress={onPress}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <View
          style={{
            width: 34,
            height: 34,
            borderRadius: radius.md,
            backgroundColor: 'rgba(91,61,245,0.10)',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Ionicons name={icon} size={17} color={colors.violet600} />
        </View>
        <Text style={[font.body, { flex: 1 }]}>{label}</Text>
        {value ? <Text style={font.tiny}>{value}</Text> : null}
        <Ionicons name="chevron-forward" size={16} color={colors.faint} />
      </View>
    </Card>
  );
}

/** Ustoz qobig'idagi hisob ekrani: talaba ilovasidagi keng profil ro'yxati bu yerda kerak emas. */
export default function TeacherAccountScreen() {
  const t = useT();
  const user = useSession(state => state.user);
  const profile = useSession(state => state.profile);
  const signOut = useSession(state => state.signOut);
  const deleteAccount = useSession(state => state.deleteAccount);

  const name = profile?.full_name?.trim() || user?.email?.split('@')[0] || '—';
  const role = ROLE_LABEL[profile?.role ?? ''] ?? profile?.role ?? '—';

  function confirmDelete() {
    Alert.alert(t('Hisobni oʻchirish'), t('Hisobingiz oʻchirilsa kurslaringiz, darslaringiz va oʻquvchilar bosqichi ham ketadi. Bu amal qaytarilmaydi.'), [
      { text: t('Bekor qilish'), style: 'cancel' },
      {
        text: t('Oʻchirish'),
        style: 'destructive',
        onPress: () => {
          void deleteAccount().then(() => router.replace('/kirish'));
        },
      },
    ]);
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas }}>
      <Header title={t('Hisob')} onBack={() => router.back()} />
      <ScrollView contentContainerStyle={{ padding: space.xl, paddingBottom: 44, gap: space.lg }} showsVerticalScrollIndicator={false}>
        <GradientCard>
          <View style={{ gap: space.sm }}>
            <Text style={{ fontSize: 20, fontWeight: '900', color: '#fff' }}>{name}</Text>
            <Text style={{ fontSize: 13, color: 'rgba(255,255,255,0.86)' }}>{user?.email ?? '—'}</Text>
            <View style={{ flexDirection: 'row' }}>
              <Pill label={t(role)} tone="ok" />
            </View>
          </View>
        </GradientCard>

        <View style={{ gap: space.sm }}>
          <Line icon="easel-outline" label={t('Mening kurslarim')} onPress={() => router.push('/teaching')} />
          <Line icon="people-outline" label={t('Oʻquvchilar')} onPress={() => router.push('/teaching/students')} />
          <Line icon="paper-plane-outline" label={t('Telegram orqali eslatma')} onPress={() => router.push('/telegram')} />
          <Line icon="school-outline" label={t('Universitetlar')} onPress={() => router.push('/universities')} />
          <Line icon="information-circle-outline" label={t('Ilova haqida')} onPress={() => router.push('/about')} />
        </View>

        <View style={[clayCard, { padding: space.lg, gap: space.md }]}>
          <Text style={font.h3}>{t('Til')}</Text>
          <LanguagePicker align="start" />
        </View>

        <View style={{ gap: space.sm }}>
          <PrimaryButton label={t('Chiqish')} tone="ghost" onPress={() => void signOut().then(() => router.replace('/kirish'))} />
          <Pressable onPress={confirmDelete} style={{ alignSelf: 'center' }} hitSlop={8}>
            <Text style={[font.small, { color: colors.danger, fontWeight: '800' }]}>{t('Hisobni oʻchirish')}</Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}
