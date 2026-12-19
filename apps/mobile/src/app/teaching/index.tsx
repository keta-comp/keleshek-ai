import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { useT } from '@/i18n';
import { CourseList, TeachingStats, summarize, useMyCourses } from '~/components/teachingPanels';
import { Header, PrimaryButton } from '~/components/ui';
import { useSession } from '~/lib/session';
import { clay, colors, font, radius, space } from '~/lib/theme';

/**
 * Talaba ilovasi ichidagi ustoz ish maydoni — bitta sahifa. Ustoz qobig'ida
 * shu ma'lumot to'rt tabga bo'lingan (`apps/mobile-teacher/src/app/(tabs)`).
 */
export default function TeachingHomeScreen() {
  const t = useT();
  const uid = useSession(state => state.user?.id ?? null);
  const profile = useSession(state => state.profile);
  const { courses, error, refreshing, load, onRefresh } = useMyCourses(uid);

  const totals = summarize(courses ?? []);
  const firstName = (profile?.full_name ?? '').trim().split(/\s+/)[0];

  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas }}>
      <Header
        title={firstName ? t('Salom, {name}! 👋', { name: firstName }) : t('Salom, Ustoz! 👋')}
        subtitle={t('Kurslar, darslar va oʻquvchilaringiz')}
        onBack={() => (router.canGoBack() ? router.back() : router.replace('/profile'))}
        right={
          <Pressable onPress={() => void onRefresh()} hitSlop={10}>
            {({ pressed }) => (
              <View
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: radius.md,
                  backgroundColor: colors.surface,
                  borderWidth: 1,
                  borderColor: clay.edge,
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: pressed ? clay.pressed : clay.raised,
                  transform: pressed ? [{ translateY: 2 }] : [],
                  opacity: refreshing ? 0.6 : 1,
                }}
              >
                <Ionicons name="refresh" size={18} color={colors.violet600} />
              </View>
            )}
          </Pressable>
        }
      />
      <ScrollView
        contentContainerStyle={{ padding: space.xl, paddingBottom: 44, gap: space.lg }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void onRefresh()} tintColor={colors.violet600} />}
      >
        <TeachingStats totals={totals} />

        {/* Ikkala amal bir balandlikda: «Oʻquvchilar» avval ikonka+matn
            kartochkasi edi — yonidagi tugma bilan bir qatorga tushmasdi. */}
        <View style={{ flexDirection: 'row', gap: space.md }}>
          <View style={{ flex: 1 }}>
            <PrimaryButton label={t('Yangi kurs')} onPress={() => router.push('/teaching/new-course')} />
          </View>
          <View style={{ flex: 1 }}>
            <PrimaryButton tone="ghost" label={t('Oʻquvchilar')} onPress={() => router.push('/teaching/students')} />
          </View>
        </View>

        <View style={{ gap: space.md }}>
          <Text style={font.h3}>
            {t('Mening kurslarim')}
            {courses?.length ? ` · ${courses.length}` : ''}
          </Text>
          <CourseList
            courses={courses}
            error={error}
            onRetry={() => void load()}
            onOpen={c => router.push({ pathname: '/teaching/course/[id]', params: { id: c.id } })}
          />
        </View>

        <View style={{ gap: 4 }}>
          <Text style={[font.tiny, { color: colors.muted }]}>
            {t('Eʼlon qilingan kurs katalogda koʻrinishi uchun administrator tasdigʻi kerak.')}
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}
