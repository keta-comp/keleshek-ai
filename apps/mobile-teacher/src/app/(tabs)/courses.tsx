import { useMemo, useState } from 'react';
import { router } from 'expo-router';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { useT } from '@/i18n';
import { CourseList, FilterChip, STATUS_FILTERS, summarize, useMyCourses } from '~/components/teachingPanels';
import { Header, PrimaryButton } from '~/components/ui';
import { useSession } from '~/lib/session';
import { colors, font, space } from '~/lib/theme';

/**
 * «Kurslarim» tabi — panel uchta so'nggi kursni ko'rsatadi, bu yerda
 * hammasi va holat bo'yicha filtr bor. Tepada orqaga tugmasi yo'q: bu
 * pastki navigatsiyaning o'zi.
 */
export default function TeacherCoursesScreen() {
  const t = useT();
  const uid = useSession(state => state.user?.id ?? null);
  const { courses, error, refreshing, load, onRefresh } = useMyCourses(uid);
  const [status, setStatus] = useState('all');

  const totals = summarize(courses ?? []);
  const used = useMemo(() => new Set<string>((courses ?? []).map(c => c.status)), [courses]);
  const list = useMemo(
    () => (status === 'all' ? courses ?? [] : (courses ?? []).filter(c => c.status === status)),
    [courses, status],
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas }}>
      <Header
        title={t('Mening kurslarim')}
        subtitle={
          courses
            ? t('{n} ta kurs · {p} tasi eʼlon qilingan', { n: totals.courses, p: totals.published })
            : t('Kurslar, darslar va oʻquvchilaringiz')
        }
      />
      <ScrollView
        contentContainerStyle={{ padding: space.xl, paddingBottom: 44, gap: space.md }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void onRefresh()} tintColor={colors.violet600} />}
      >
        {courses && courses.length > 1 ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {STATUS_FILTERS.filter(f => f.key === 'all' || used.has(f.key)).map(f => (
              <FilterChip
                key={f.key}
                label={t(f.label)}
                active={status === f.key}
                onPress={() => setStatus(status === f.key ? 'all' : f.key)}
              />
            ))}
          </View>
        ) : null}

        <CourseList
          courses={courses === null ? null : list}
          error={error}
          onRetry={() => void load()}
          onOpen={c => router.push({ pathname: '/teaching/course/[id]', params: { id: c.id } })}
          emptyText={status === 'all' ? undefined : t('Bu holatda hali kurs yoʻq.')}
        />

        {courses && courses.length ? (
          <Text style={[font.tiny, { color: colors.muted, lineHeight: 17 }]}>
            {t('Eʼlon qilingan kurs katalogda koʻrinishi uchun administrator tasdigʻi kerak.')}
          </Text>
        ) : null}

        <PrimaryButton label={t('Yangi kurs')} onPress={() => router.push('/teaching/new-course')} />
      </ScrollView>
    </View>
  );
}
