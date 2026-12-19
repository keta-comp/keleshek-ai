import { Redirect, router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { useT } from '@/i18n';
import { Empty, GradientCard, Loading, PrimaryButton } from '~/components/ui';
import { useSession } from '~/lib/session';
import { colors, font, space } from '~/lib/theme';
import { readIntroSeen } from '../lib/intro';

/**
 * Yo'nish darvozasi: tanishtiruv (bir marta) → kirish → panel. Panel
 * ma'lumot bazasidagi rol bilan ochiladi — rolsiz hisob «ustoz emas»
 * degan ogohlantirishni ko'radi.
 */
export default function Gate() {
  const t = useT();
  const status = useSession(state => state.status);
  const role = useSession(state => state.profile?.role ?? '');
  const signOut = useSession(state => state.signOut);

  if (!readIntroSeen()) return <Redirect href="/intro" />;
  if (status === 'loading') return <Loading />;
  if (status === 'anon') return <Redirect href="/kirish" />;
  if (role === 'teacher' || role === 'admin' || role === 'super_admin') return <Redirect href="/teaching" />;

  return (
    <View style={{ flex: 1, padding: space.xl, gap: space.lg, backgroundColor: colors.canvas }}>
      <GradientCard>
        <Text style={{ fontSize: 17, fontWeight: '900', color: '#fff' }}>{t('Keleshek AI · Ustoz')}</Text>
      </GradientCard>
      <View style={{ flex: 1, justifyContent: 'center' }}>
        <Empty text={t('Bu ilova ustozlar uchun. Hisobingizda ustoz roliga hali ruxsat berilmagan — administrator tasdiqlagach kirishingiz mumkin.')} icon="easel-outline" />
      </View>
      <Pressable onPress={() => router.replace('/kirish')}>
        <Text style={[font.small, { color: colors.violet700, fontWeight: '800', textAlign: 'center' }]}>{t('Boshqa hisob bilan kirish')}</Text>
      </Pressable>
      <PrimaryButton label={t('Chiqish')} onPress={() => void signOut()} tone="ghost" />
    </View>
  );
}
