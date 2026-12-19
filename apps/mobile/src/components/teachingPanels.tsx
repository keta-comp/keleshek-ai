/**
 * Ustoz ish maydonining umumiy bo'laklari.
 *
 * Talaba ilovasida bitta `/teaching` sahifasi, ustoz qobig'ida esa pastki
 * navigatsiyali to'rt tab bor — ikkalasi shu bo'laklardan foydalanadi,
 * aks holda bir xil ro'yxat ikki marta boshqacha ko'rinishda yozilardi.
 */
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { formatDate, formatNumber, useT } from '@/i18n';
import { Empty, GradientCard, Loading, Pill } from '~/components/ui';
import { MODERATION_LABEL, STATUS_LABEL, fetchMyCourses, type TeachingCourse } from '~/lib/teaching';
import { clay, clayCard, colors, font, radius, space } from '~/lib/theme';

const MODERATION_TONE: Record<string, 'ok' | 'warn' | 'neutral'> = {
  approved: 'ok',
  unreviewed: 'warn',
  rejected: 'neutral',
};

/** Holat filtri — yorliqlar `STATUS_LABEL`dan olinadi (yangi qator yoqilmaydi). */
export const STATUS_FILTERS: { key: string; label: string }[] = [
  { key: 'all', label: 'Barchasi' },
  { key: 'draft', label: STATUS_LABEL.draft },
  { key: 'published', label: STATUS_LABEL.published },
  { key: 'archived', label: STATUS_LABEL.archived },
];

export interface CourseTotals {
  courses: number;
  published: number;
  pending: number;
  /** Ma'lumot yo'q bo'lsa `null` — «0» ko'rsatilmaydi, «—» chiqadi. */
  lessons: number | null;
  students: number | null;
}

/** Kurslar ro'yxatini oladi, ekran e'tiborga tushganda yangilaydi. */
export function useMyCourses(uid: string | null) {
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
    }, [load])
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  return { courses, error, refreshing, load, onRefresh };
}

export function summarize(courses: TeachingCourse[]): CourseTotals {
  const list = courses ?? [];
  const known = list.filter(c => c.lessonCount !== null);
  const students = list.filter(c => c.enrollmentCount !== null);
  return {
    courses: list.length,
    published: list.filter(c => c.status === 'published').length,
    pending: list.filter(c => c.moderationStatus !== 'approved' && c.status === 'published').length,
    lessons: known.length === list.length && list.length ? known.reduce((s, c) => s + (c.lessonCount ?? 0), 0) : null,
    students: students.length === list.length && list.length ? students.reduce((s, c) => s + (c.enrollmentCount ?? 0), 0) : null,
  };
}

/** Yangi bo'lmagan kurslar yuqorida tursin uchun sana tartibi. */
export function recentCourses(courses: TeachingCourse[]): TeachingCourse[] {
  const stamp = (c: TeachingCourse) => c.publishedAt || c.createdAt || '';
  return [...courses].sort((a, b) => (stamp(a) < stamp(b) ? 1 : stamp(a) > stamp(b) ? -1 : 0));
}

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

/**
 * 2×2: qatorga to'rt plitka sig'maydi — turtinchi butun kenglikka cho'zilib,
 * qolganlari bilan bir xil ko'rinmasdi.
 */
export function TeachingStats({ totals }: { totals: CourseTotals }) {
  const t = useT();
  const tiles = [
    { value: String(totals.courses), label: t('Kurslar'), icon: 'library-outline' as const },
    { value: totals.lessons === null ? '—' : formatNumber(totals.lessons), label: t('Darslar'), icon: 'play-circle-outline' as const },
    { value: totals.students === null ? '—' : formatNumber(totals.students), label: t('Oʻquvchilar'), icon: 'people-outline' as const },
    { value: String(totals.published), label: t('Eʼlon qilingan'), icon: 'rocket-outline' as const },
  ];
  return (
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
  );
}

export function CourseCard({ course, onPress }: { course: TeachingCourse; onPress: () => void }) {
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

/** Uzun kurs nomlari `Pill`ga sig'maydi (ustozda 60 belgigacha nomlar uchraydi). */
export function FilterChip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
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
            boxShadow: pressed ? clay.pressed : active ? `0 3px 0 rgba(74, 48, 160, 0.3), ${clay.groove}` : `inset 0 1px 0 rgba(255, 255, 255, 1), 0 3px 0 ${clay.ledge}`,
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

/** Tezkor bo'lim plitkasi: ikonka + nom + izoh (talaba bosh sahifasi bilan bir xil). */
export function ActionTile({
  icon,
  label,
  hint,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  hint: string;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [{ opacity: pressed ? 0.93 : 1, flex: 1 }]}>
      <View style={[clayCard, { padding: space.md, gap: 6 }]}>
        <View
          style={{
            width: 34,
            height: 34,
            borderRadius: radius.md,
            backgroundColor: colors.violet50,
            boxShadow: clay.chip,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Ionicons name={icon} size={18} color={colors.violet600} />
        </View>
        <Text style={[font.h3, { fontSize: 14 }]} numberOfLines={1}>
          {label}
        </Text>
        <Text style={font.tiny} numberOfLines={2}>
          {hint}
        </Text>
      </View>
    </Pressable>
  );
}

export function RetryCard({ error, onRetry }: { error: string; onRetry: () => void }) {
  const t = useT();
  return (
    <Pressable onPress={onRetry} style={[clayCard, { padding: space.lg, gap: 6 }]}>
      <Text style={[font.h3, { color: colors.warn }]}>{error}</Text>
      <Text style={[font.small, { color: colors.violet700, fontWeight: '800' }]}>{t('Qayta urinish')} →</Text>
    </Pressable>
  );
}

/**
 * Kurslar ro'yxati: yuklanish/xato/bo'sh holatlar bir xil tartibda.
 * `limit` berilsa faqat shuncha kartochka ko'rsatiladi (panel — «so'nggisi»),
 * ro'yxatni to'liq ko'rish tab sahifasiga qoldiriladi.
 */
export function CourseList({
  courses,
  error,
  onRetry,
  onOpen,
  limit,
  emptyText,
}: {
  courses: TeachingCourse[] | null;
  error: string | null;
  onRetry: () => void;
  onOpen: (course: TeachingCourse) => void;
  limit?: number;
  /** Filtr bo'sh qaytganda «kurs yo'q» emas, filtrga oid matn ko'rsatiladi. */
  emptyText?: string;
}) {
  const t = useT();
  const shown = useMemo(() => (limit ? recentCourses(courses ?? []).slice(0, limit) : courses ?? []), [courses, limit]);

  if (error) return <RetryCard error={error} onRetry={onRetry} />;
  if (!courses) return <Loading label={t('Kurslaringiz yuklanmoqda...')} />;
  if (!courses.length) {
    return (
      <View style={[clayCard, { padding: space.xl }]}>
        <Empty text={emptyText ?? t('Hali kursingiz yo‘q. Birinchi kursni yarating — u qoralama holatida qoladi, siz eʼlon qilgunicha hech kimga ko‘rinmaydi.')} icon={emptyText ? 'search-outline' : 'library-outline'} />
      </View>
    );
  }
  return (
    <View style={{ gap: space.md }}>
      {shown.map(course => (
        <CourseCard key={course.id} course={course} onPress={() => onOpen(course)} />
      ))}
    </View>
  );
}
