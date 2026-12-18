import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, Text, TextInput, View } from 'react-native';
import { useT } from '@/i18n';
import { Card, Empty, Header, Pill } from '~/components/ui';
import { categoryCounts, coursePercent, durationMinutes, filterCourses, fetchCourses, fetchLearning, lessonTotal, muallif, type Course, type Filters } from '~/lib/courses';
import { useSession } from '~/lib/session';
import { clay, clayCard, colors, font, radius, space } from '~/lib/theme';

function CourseCard({ course, percent, saved }: { course: Course; percent: number; saved: boolean }) {
  const t = useT();
  const author = muallif(course);
  const lessons = lessonTotal(course);
  const minutes = durationMinutes(course);
  return (
    <View style={[clayCard, { padding: space.lg, gap: space.sm }]}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.md }}>
        <View
          style={{
            width: 44,
            height: 44,
            borderRadius: radius.md,
            backgroundColor: colors.violet50,
            borderWidth: 1,
            borderColor: clay.edge,
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: clay.chip,
          }}
        >
          <Ionicons
            name={course.category === 'Dasturlash' ? 'code-slash' : course.category === 'Matematika' ? 'calculator' : 'book'}
            size={19}
            color={colors.violet600}
          />
        </View>
        <View style={{ flex: 1, gap: 3 }}>
          <Text style={[font.h3, { fontSize: 15.5 }]} numberOfLines={2}>
            {course.title}
          </Text>
          {author ? (
            <Text style={font.tiny} numberOfLines={1}>
              {t('Muallif: {name}', { name: author })}
            </Text>
          ) : null}
        </View>
        <Ionicons name={saved ? 'bookmark' : 'bookmark-outline'} size={19} color={saved ? colors.violet600 : colors.faint} />
      </View>

      {course.description ? (
        <Text style={[font.small, { fontSize: 13 }]} numberOfLines={2}>
          {course.description}
        </Text>
      ) : null}

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, flexWrap: 'wrap' }}>
        <Pill label={t(course.category)} tone="neutral" />
        <Pill label={t('{n} dars', { n: lessons })} tone="neutral" />
        {minutes > 0 ? <Pill label={t('{n} daq', { n: minutes })} tone="neutral" /> : null}
        {course.isFree ? <Pill label={t('Bepul')} tone="ok" /> : null}
        {course.rating !== null ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
            <Ionicons name="star" size={13} color={colors.gold} />
            <Text style={font.tiny}>{course.rating.toFixed(1)}</Text>
          </View>
        ) : (
          <Text style={font.tiny}>{t('Baholanmagan')}</Text>
        )}
      </View>

      {percent > 0 ? (
        <View style={{ gap: 4 }}>
          <View
            style={{
              height: 7,
              borderRadius: 7,
              backgroundColor: colors.canvasAlt,
              overflow: 'hidden',
              boxShadow: clay.groove,
            }}
          >
            <View style={{ width: `${percent}%`, height: '100%', borderRadius: 7, backgroundColor: colors.violet600 }} />
          </View>
          <Text style={font.tiny}>{t('Bosqich: {p}%', { p: percent })}</Text>
        </View>
      ) : null}
    </View>
  );
}

export default function CoursesScreen() {
  const t = useT();
  const userId = useSession(state => state.user?.id ?? null);
  const [courses, setCourses] = useState<Course[]>([]);
  const [done, setDone] = useState<Set<string>>(new Set());
  const [saved, setSaved] = useState<Set<string>>(new Set());
  const [enrolled, setEnrolled] = useState<Set<string>>(new Set());
  const [notice, setNotice] = useState<string | null>(null);
  const [filters, setFilters] = useState<Filters>({ q: '', category: 'Barchasi', sort: 'newest', onlySaved: false });
  const [busy, setBusy] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const [catalog, learning] = await Promise.all([
      fetchCourses(),
      userId ? fetchLearning(userId) : Promise.resolve(null),
    ]);
    setCourses(catalog.courses);
    setNotice(catalog.error);
    if (learning) {
      setDone(learning.done);
      setSaved(learning.saved);
      setEnrolled(new Set(learning.enrolled.keys()));
      if (learning.error) setNotice(prev => prev ?? learning.error);
    }
    setBusy(false);
    setRefreshing(false);
  }, [userId]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const cats = useMemo(() => [...categoryCounts(courses).entries()].sort((a, b) => b[1] - a[1]), [courses]);

  const visible = useMemo(
    () => filterCourses(courses, filters, { done, saved, enrolled }),
    [courses, filters, done, saved, enrolled],
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas }}>
      <Header title={t('Kurslar')} subtitle={t('Ustozlarning haqiqiy kurslari')} onBack={() => router.back()} />

      <View style={{ paddingHorizontal: space.xl, gap: space.md }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: space.sm,
            backgroundColor: colors.surface,
            boxShadow: clay.raised,
            borderRadius: radius.md,
            borderWidth: 1,
            borderColor: colors.line,
            paddingHorizontal: space.md,
          }}
        >
          <Ionicons name="search" size={18} color={colors.faint} />
          <TextInput
            value={filters.q}
            onChangeText={q => setFilters(f => ({ ...f, q }))}
            placeholder={t('Kurs nomi yoki mavzu izlang')}
            placeholderTextColor={colors.faint}
            style={[font.body, { flex: 1, paddingVertical: 12, fontSize: 15 }]}
          />
          {filters.q ? (
            <Pressable onPress={() => setFilters(f => ({ ...f, q: '' }))} hitSlop={8}>
              <Ionicons name="close-circle" size={18} color={colors.faint} />
            </Pressable>
          ) : null}
        </View>

        {cats.length ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: space.sm, paddingRight: space.xl }}
          >
            <Pill label={t('Barchasi')} active={filters.category === 'Barchasi'} onPress={() => setFilters(f => ({ ...f, category: 'Barchasi' }))} />
            {cats.map(([cat, n]) => (
              <Pill
                key={cat}
                label={`${t(cat)} · ${n}`}
                active={filters.category === cat}
                onPress={() => setFilters(f => ({ ...f, category: cat }))}
              />
            ))}
          </ScrollView>
        ) : null}

        <View style={{ flexDirection: 'row', gap: space.sm, flexWrap: 'wrap' }}>
          <Pill
            label={t('Yangi')}
            tone="neutral"
            active={filters.sort === 'newest'}
            onPress={() => setFilters(f => ({ ...f, sort: 'newest' }))}
          />
          <Pill
            label={t('Darslar soni')}
            tone="neutral"
            active={filters.sort === 'lessons'}
            onPress={() => setFilters(f => ({ ...f, sort: 'lessons' }))}
          />
          <Pill
            label={t('Davom etayotgan')}
            tone="neutral"
            active={filters.sort === 'progress'}
            onPress={() => setFilters(f => ({ ...f, sort: 'progress' }))}
          />
          <Pill
            label={t('Saqlangan')}
            tone="neutral"
            active={filters.onlySaved}
            onPress={() => setFilters(f => ({ ...f, onlySaved: !f.onlySaved }))}
          />
        </View>

        <Text style={font.tiny}>
          {busy ? '' : t('{n} ta kurs ko‘rsatilmoqda', { n: visible.length })}
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={{ padding: space.xl, paddingTop: space.md, paddingBottom: 40, gap: space.md }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); void load(); }} tintColor={colors.violet600} />}
      >
        {busy ? (
          <View style={{ paddingVertical: 40, alignItems: 'center' }}>
            <ActivityIndicator color={colors.violet600} />
          </View>
        ) : notice ? (
          <Card style={{ gap: 4 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
              <Ionicons name="cloud-offline-outline" size={18} color={colors.warn} />
              <Text style={font.h3}>{t('Katalog o‘qilmadi')}</Text>
            </View>
            <Text style={font.small}>{notice}</Text>
            <Pressable onPress={() => { setBusy(true); void load(); }}>
              <Text style={[font.h3, { color: colors.violet700 }]}>{t('Qayta urinish')} →</Text>
            </Pressable>
          </Card>
        ) : visible.length === 0 ? (
          <Card>
            <Empty
              text={
                filters.onlySaved
                  ? t('Hali birorta kurs saqlanmagan.')
                  : courses.length === 0
                    ? t('Hozircha ochiq kurs yo‘q. Yangi kurslar shu yerda paydo bo‘ladi.')
                    : t('Bu shart bo‘yicha kurs topilmadi.')
              }
              icon="library-outline"
            />
          </Card>
        ) : (
          visible.map(course => (
            <Pressable
              key={course.id}
              onPress={() => router.push({ pathname: '/course/[id]', params: { id: course.id } })}
            >
              <CourseCard
                course={course}
                saved={saved.has(course.id)}
                percent={enrolled.has(course.id) ? coursePercent(course, done) : 0}
              />
            </Pressable>
          ))
        )}
      </ScrollView>
    </View>
  );
}
