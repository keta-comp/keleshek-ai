import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { formatDate, formatNumber, useT } from '@/i18n';
import { Empty, GradientCard, Header, Loading, Pill, PrimaryButton } from '~/components/ui';
import { MODERATION_LABEL, STATUS_LABEL, fetchMyCourses, type TeachingCourse } from '~/lib/teaching';
import { useSession } from '~/lib/session';
import { clay, clayCard, colors, font, radius, space } from '~/lib/theme';

const MODERATION_TONE: Record<string, 'ok' | 'warn' | 'neutral'> = {
  approved: 'ok',
  unreviewed: 'warn',
  rejected: 'neutral',
};

function Tile({ value, label, icon }: { value: string; label: string; icon: keyof typeof Ionicons.glyphMap }) {
  return (
    <View
      style={{
        flex: 1,
        borderRadius: radius.md,
        backgroundColor: 'rgba(255,255,255,0.14)',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.18)',
        paddingVertical: space.md,
        alignItems: 'center',
        gap: 2,
      }}
    >
      <Ionicons name={icon} size={16} color="#fff" />
      <Text style={{ fontSize: 19, fontWeight: '900', color: '#fff' }}>{value}</Text>
      <Text style={{ fontSize: 10.5, fontWeight: '700', color: 'rgba(255,255,255,0.82)' }}>{label}</Text>
    </View>
  );
}

function CourseCard({ course, onPress }: { course: TeachingCourse; onPress: () => void }) {
  const t = useT();
  const lessons = course.lessonCount === null ? t('sanalmagan') : `${formatNumber(course.lessonCount)} ${t('dars')}`;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [clayCard, { padding: space.lg, gap: space.sm }, pressed ? { transform: [{ translateY: 2 }] } : null]}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.sm }}>
        <Text style={[font.h3, { flex: 1 }]} numberOfLines={2}>
          {course.title}
        </Text>
        <Ionicons name="chevron-forward" size={17} color={colors.faint} style={{ marginTop: 3 }} />
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        <Pill
          label={t(STATUS_LABEL[course.status])}
          tone={course.status === 'published' ? 'ok' : course.status === 'archived' ? 'neutral' : 'warn'}
        />
        <Pill label={t(MODERATION_LABEL[course.moderationStatus] ?? course.moderationStatus)} tone={MODERATION_TONE[course.moderationStatus] ?? 'neutral'} />
        <Text style={[font.tiny, { alignSelf: 'center' }]}>{lessons}</Text>
      </View>
      {course.moderationStatus === 'rejected' && course.moderationNote ? (
        <Text style={[font.small, { color: colors.danger }]} numberOfLines={2}>
          {course.moderationNote}
        </Text>
      ) : null}
      <Text style={font.tiny}>
        {course.createdAt ? `${t('Yaratilgan')}: ${formatDate(course.createdAt)}` : ''}
        {course.enrollmentCount ? ` · ${formatNumber(course.enrollmentCount)} ${t('oʻquvchi')}` : ''}
      </Text>
    </Pressable>
  );
}

export default function TeachingHomeScreen() {
  const t = useT();
  const uid = useSession(state => state.user?.id ?? null);
  const profile = useSession(state => state.profile);
  const [courses, setCourses] = useState<TeachingCourse[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const res = await fetchMyCourses(uid);
    setCourses(res.courses);
    setError(res.error);
  }, [uid]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const totals = useMemo(() => {
    const list = courses ?? [];
    const known = list.filter(c => c.lessonCount !== null);
    const students = list.filter(c => c.enrollmentCount !== null);
    return {
      courses: list.length,
      published: list.filter(c => c.status === 'published').length,
      pending: list.filter(c => c.moderationStatus !== 'approved' && c.status === 'published').length,
      // Ma'lumot yo'q bo'lsa «0» ko'rsatilmaydi — «—» chiqadi.
      lessons: known.length === list.length && list.length ? known.reduce((s, c) => s + (c.lessonCount ?? 0), 0) : null,
      students: students.length === list.length && list.length ? students.reduce((s, c) => s + (c.enrollmentCount ?? 0), 0) : null,
    };
  }, [courses]);

  const firstName = (profile?.full_name ?? '').trim().split(/\s+/)[0];

  // 2×2: qatorga to'rt plitka sig'maydi — turtinchi butun kenglikka cho'zilib,
  // qolganlari bilan bir xil ko'rinmasdi.
  const tiles = [
    { value: String(totals.courses), label: t('Kurslar'), icon: 'library-outline' as const },
    { value: totals.lessons === null ? '—' : formatNumber(totals.lessons), label: t('Darslar'), icon: 'play-circle-outline' as const },
    { value: totals.students === null ? '—' : formatNumber(totals.students), label: t('Oʻquvchilar'), icon: 'people-outline' as const },
    { value: String(totals.published), label: t('Eʼlon qilingan'), icon: 'rocket-outline' as const },
  ];

  async function onRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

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
        <GradientCard>
          <View style={{ gap: space.md }}>
            <Text style={{ fontSize: 15, fontWeight: '900', color: '#fff' }}>{t('Umumiy holat')}</Text>
            <View style={{ gap: space.sm }}>
              {[0, 2].map(row => (
                <View key={row} style={{ flexDirection: 'row', gap: space.sm }}>
                  {tiles.slice(row, row + 2).map(tile => (
                    <Tile key={tile.label} value={tile.value} label={tile.label} icon={tile.icon} />
                  ))}
                </View>
              ))}
            </View>
            {totals.pending > 0 ? (
              <Text style={{ fontSize: 12, color: 'rgba(255,255,255,0.9)', lineHeight: 17 }}>
                {t('{n} kurs administrator tekshiruvida — tasdiqlangach katalogda koʻrinadi.', { n: totals.pending })}
              </Text>
            ) : null}
          </View>
        </GradientCard>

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

        {!courses && !error ? <Loading label={t('Kurslaringiz yuklanmoqda...')} /> : null}

        {error ? (
          <Pressable onPress={() => void load()} style={[clayCard, { padding: space.lg, gap: 6 }]}>
            <Text style={[font.h3, { color: colors.warn }]}>{error}</Text>
            <Text style={[font.small, { color: colors.violet700, fontWeight: '800' }]}>{t('Qayta urinish')} →</Text>
          </Pressable>
        ) : null}

        {courses && !error ? (
          <View style={{ gap: space.md }}>
            <Text style={font.h3}>
              {t('Mening kurslarim')}
              {courses.length ? ` · ${courses.length}` : ''}
            </Text>
            {courses.length === 0 ? (
              <View style={[clayCard, { padding: space.xl }]}>
                <Empty text={t('Hali kursingiz yo‘q. Birinchi kursni yarating — u qoralama holatida qoladi, siz eʼlon qilgunicha hech kimga ko‘rinmaydi.')} icon="library-outline" />
              </View>
            ) : (
              courses.map(course => (
                <CourseCard
                  key={course.id}
                  course={course}
                  onPress={() => router.push({ pathname: '/teaching/course/[id]', params: { id: course.id } })}
                />
              ))
            )}
          </View>
        ) : null}

        <View style={{ gap: 4 }}>
          <Text style={[font.tiny, { color: colors.muted }]}>
            {t('Eʼlon qilingan kurs katalogda koʻrinishi uchun administrator tasdigʻi kerak.')}
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}
