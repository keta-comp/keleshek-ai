import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, TextInput, View } from 'react-native';
import { formatDate, useT } from '@/i18n';
import { Card, Empty, Header, Progress } from '~/components/ui';
import { fetchMyCourses, fetchRoster, type RosterRow, type TeachingCourse } from '~/lib/teaching';
import { useSession } from '~/lib/session';
import { clay, clayCard, colors, field, font, radius, space } from '~/lib/theme';

export default function TeachingStudentsScreen() {
  const t = useT();
  const uid = useSession(state => state.user?.id ?? null);
  const [rows, setRows] = useState<RosterRow[] | null>(null);
  const [courses, setCourses] = useState<TeachingCourse[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [q, setQ] = useState('');
  const [courseFilter, setCourseFilter] = useState('all');

  const load = useCallback(async () => {
    setRefreshing(true);
    const mine = await fetchMyCourses(uid);
    setCourses(mine.courses);
    const roster = await fetchRoster(mine.courses);
    setRows(roster.rows);
    setError(roster.error ?? mine.error);
    setRefreshing(false);
  }, [uid]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return (rows ?? []).filter(r => {
      if (courseFilter !== 'all' && r.courseId !== courseFilter) return false;
      if (!needle) return true;
      return r.name.toLowerCase().includes(needle) || r.courseTitle.toLowerCase().includes(needle);
    });
  }, [rows, q, courseFilter]);

  const activeCourses = useMemo(() => {
    const ids = new Set((rows ?? []).map(r => r.courseId));
    return courses.filter(c => ids.has(c.id));
  }, [rows, courses]);

  const finished = (rows ?? []).filter(r => (r.progress ?? 0) >= 100).length;
  const started = (rows ?? []).filter(r => {
    const p = r.progress ?? 0;
    return p > 0 && p < 100;
  }).length;

  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas }}>
      <Header title={t('Oʻquvchilar')} subtitle={rows ? t('{n} ta yozilgan', { n: rows.length }) : undefined} onBack={() => router.back()} />
      <ScrollView
        contentContainerStyle={{ padding: space.xl, paddingBottom: 44, gap: space.md }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void load()} tintColor={colors.violet600} />}
      >
        {error ? (
          <Pressable onPress={() => void load()} style={[clayCard, { padding: space.lg, gap: 6 }]}>
            <Text style={[font.h3, { color: colors.warn }]}>{error}</Text>
            <Text style={[font.small, { color: colors.violet700, fontWeight: '800' }]}>{t('Qayta urinish')} →</Text>
          </Pressable>
        ) : null}

        {rows && rows.length > 0 ? (
          <View style={{ flexDirection: 'row', gap: space.md }}>
            <View style={[clayCard, { flex: 1, paddingVertical: space.md, alignItems: 'center', gap: 2 }]}>
              <Text style={[font.h2, { fontSize: 19 }]}>{rows.length}</Text>
              <Text style={font.tiny}>{t('Jami')}</Text>
            </View>
            <View style={[clayCard, { flex: 1, paddingVertical: space.md, alignItems: 'center', gap: 2 }]}>
              <Text style={[font.h2, { fontSize: 19, color: colors.violet600 }]}>{started}</Text>
              <Text style={font.tiny}>{t('Davom etmoqda')}</Text>
            </View>
            <View style={[clayCard, { flex: 1, paddingVertical: space.md, alignItems: 'center', gap: 2 }]}>
              <Text style={[font.h2, { fontSize: 19, color: colors.ok }]}>{finished}</Text>
              <Text style={font.tiny}>{t('Tugatgan')}</Text>
            </View>
          </View>
        ) : null}

        {activeCourses.length > 1 ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            <FilterChip label={t('Barchasi')} active={courseFilter === 'all'} onPress={() => setCourseFilter('all')} />
            {activeCourses.map(c => (
              <FilterChip
                key={c.id}
                label={c.title}
                active={courseFilter === c.id}
                onPress={() => setCourseFilter(courseFilter === c.id ? 'all' : c.id)}
              />
            ))}
          </View>
        ) : null}

        {rows && rows.length > 0 ? (
          <TextInput
            value={q}
            onChangeText={setQ}
            maxLength={60}
            placeholder={t('Ism bo‘yicha izlash')}
            placeholderTextColor={colors.faint}
            style={field}
          />
        ) : null}

        {!rows ? (
          <Card>
            <Empty text={t('Ro‘yxat yuklanmoqda...')} icon="people-outline" />
          </Card>
        ) : rows.length === 0 ? (
          <Card>
            <Empty
              text={t('Hali hech kim kursingizga yozilmagan — kursni eʼlon qilingach o‘quvchilar shu yerda ko‘rinadi.')}
              icon="people-outline"
            />
          </Card>
        ) : list.length === 0 ? (
          <Card>
            <Empty text={t('Bu shartga mos o‘quvchi topilmadi.')} icon="search-outline" />
          </Card>
        ) : (
          list.map(r => (
            <View key={`${r.courseId}-${r.userId}`} style={[clayCard, { padding: space.lg, gap: space.sm }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                <View
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: radius.pill,
                    backgroundColor: colors.violet50,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Ionicons name="person-outline" size={16} color={colors.violet600} />
                </View>
                <View style={{ flex: 1, gap: 1 }}>
                  <Text style={[font.small, { color: colors.ink, fontWeight: '800' }]} numberOfLines={1}>
                    {r.name}
                  </Text>
                  <Text style={font.tiny} numberOfLines={1}>
                    {r.courseTitle}
                    {r.joinedAt ? ` · ${formatDate(r.joinedAt)}` : ''}
                  </Text>
                </View>
                <Text style={[font.tiny, { color: colors.muted, fontWeight: '800' }]}>
                  {r.progress === null ? '—' : `${r.progress}%`}
                </Text>
              </View>
              <Progress value={r.progress ?? 0} height={7} track={colors.canvasAlt} fill={colors.violet600} />
            </View>
          ))
        )}

        {rows && rows.length > 0 ? (
          <Text style={[font.tiny, { color: colors.muted, textAlign: 'center', lineHeight: 17 }]}>
            {t('Bu yerdagi foiz kurs bo‘yicha umumiy bosqich — har bir dars holati maxfiy saqlanadi.')}
          </Text>
        ) : null}
      </ScrollView>
    </View>
  );
}

/**
 * Kurs filtri — `Pill`ga mos, lekin uzun kurs nomlarini kesadi (Pill matnni
 * bir qatorda siqmaydi, ustozda 60 belgigacha nomlar uchraydi).
 */
function FilterChip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} hitSlop={4}>
      {({ pressed }) => (
        <View
          style={{
            borderRadius: radius.pill,
            paddingHorizontal: space.md + 2,
            paddingVertical: 7,
            borderWidth: 1,
            borderColor: active ? 'rgba(255, 255, 255, 0.22)' : clay.edge,
            backgroundColor: active ? colors.violet600 : colors.violet50,
            maxWidth: 220,
            boxShadow: pressed
              ? clay.pressed
              : active
                ? `0 3px 0 rgba(74, 48, 160, 0.3), ${clay.groove}`
                : `inset 0 1px 0 rgba(255, 255, 255, 1), 0 3px 0 ${clay.ledge}`,
            transform: pressed ? [{ translateY: 1 }] : [],
          }}
        >
          <Text style={{ fontSize: 13, fontWeight: '700', color: active ? '#fff' : colors.violet700 }} numberOfLines={1}>
            {label}
          </Text>
        </View>
      )}
    </Pressable>
  );
}
