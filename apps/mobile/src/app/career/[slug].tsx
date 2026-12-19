import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useT } from '@/i18n';
import { formatNumber } from '@/i18n';
import { careerCategory, fetchCareers, type CareerRow } from '~/lib/api';
import { durationMinutes, fetchCoursesForFans, lessonTotal, type FanCourse } from '~/lib/courses';
import { useTestRun } from '~/lib/testRun';
import { Card, Empty, Loading, Pill, PrimaryButton, Progress } from '~/components/ui';
import { colors, font, radius, space, clay } from '~/lib/theme';

function money(value: number) {
  return `${formatNumber(value)} so'm`;
}

// `importance` — bazada CHECK bilan qoʻriqlanadigan MATN ('asosiy'|'yuqori'|
// 'oʻrta'). Ayirish amali NaN berib tartibni jim-jit buzadi, shuning uchun
// darajalar roʻyxat boʻyicha solishtiriladi.
const FAN_RANK: Record<string, number> = { asosiy: 0, yuqori: 1, "o'rta": 2, 'oʻrta': 2 };

export default function CareerDetailScreen() {
  const t = useT();
  const router = useRouter();
  const params = useLocalSearchParams<{ slug: string }>();
  const scoring = useTestRun(state => state.scoring);
  const [career, setCareer] = useState<CareerRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [fanCourses, setFanCourses] = useState<FanCourse[]>([]);

  useEffect(() => {
    void fetchCareers().then(async rows => {
      const found = rows.find(r => r.slug === params.slug) ?? null;
      setCareer(found);
      setLoading(false);
      // Kalitlar bazadan (career_subjects.fan_key) — bu yerda fan nomi
      // solishtirilmaydi: normalizator bitta joyda yashashi kerak.
      const keys = (found?.career_subjects ?? []).map(s => s.fan_key ?? '').filter(Boolean);
      if (keys.length) setFanCourses(await fetchCoursesForFans(keys));
    });
  }, [params.slug]);

  if (loading) return <Loading label={t('Maʼlumot yuklanmoqda…')} />;

  if (!career) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', padding: space.xxl }}>
        <Empty icon="help-circle-outline" text={t('Bu kasb katalogda topilmadi.')} />
        <View style={{ height: space.lg }} />
        <PrimaryButton tone="ghost" label={t('Orqaga')} onPress={() => router.back()} />
      </View>
    );
  }

  const match = scoring?.careers.find(c => c.slug === career.slug)?.score ?? null;
  const universities = (career.career_universities ?? [])
    .map(row => row.universities?.name)
    .filter((name): name is string => Boolean(name));
  const skills = (career.career_skills ?? []).slice(0, 8);
  const subjects = (career.career_subjects ?? [])
    .slice()
    .sort((a, b) => (FAN_RANK[a.importance ?? ''] ?? 9) - (FAN_RANK[b.importance ?? ''] ?? 9))
    .slice(0, 6);
  // Kurs kartidagi «sabab» yozuvlari fan kalitidan emas, kasbning o'z
  // nomidan olinadi (talibaga tushunarli bo'lishi uchun).
  const fanLabels: Record<string, string> = {};
  (career.career_subjects ?? []).forEach(s => {
    if (s.fan_key && !fanLabels[s.fan_key]) fanLabels[s.fan_key] = s.subject;
  });

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.canvas }}
      contentContainerStyle={{ padding: space.xl, paddingBottom: 48, gap: space.lg }}
      showsVerticalScrollIndicator={false}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <Pressable onPress={() => router.back()} hitSlop={10}>
          <Ionicons name="chevron-back" size={22} color={colors.inkSoft} />
        </Pressable>
        <Text style={[font.h2, { flex: 1 }]} numberOfLines={1}>
          {t(career.name)}
        </Text>
        {match !== null ? <Pill label={`${match}%`} tone="ok" /> : null}
      </View>

      <Card style={{ gap: space.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <View
            style={{
              width: 46,
              height: 46,
              borderRadius: radius.md,
              backgroundColor: colors.violet50,
              boxShadow: clay.chip,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text style={{ fontSize: 22 }}>{career.icon ?? '💼'}</Text>
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            {careerCategory(career) ? (
              <Text style={font.tiny}>{t(careerCategory(career))}</Text>
            ) : null}
          </View>
        </View>
        <Text style={font.body}>{t(career.long_description || career.description || '')}</Text>
        {match !== null ? (
          <View style={{ gap: 5 }}>
            <Text style={font.label}>{t('Testdagi moslik')}</Text>
            <Progress value={match} height={7} track={colors.canvasAlt} fill={colors.violet600} />
          </View>
        ) : null}
      </Card>

      <View style={{ flexDirection: 'row', gap: space.md, flexWrap: 'wrap' }}>
        {career.study_years ? (
          <Card style={{ flex: 1, minWidth: 150, gap: 3, paddingVertical: space.md }}>
            <Text style={font.tiny}>{t('O‘qish muddati')}</Text>
            <Text style={[font.h3, { color: colors.violet700 }]}>
              {t('{n} yil', { n: career.study_years })}
            </Text>
          </Card>
        ) : null}
        {career.salary_min || career.salary_max ? (
          <Card style={{ flex: 2, minWidth: 190, gap: 3, paddingVertical: space.md }}>
            <Text style={font.tiny}>{t('Maoshor oralig‘i (baza bo‘yicha)')}</Text>
            <Text style={[font.h3, { color: colors.violet700, fontSize: 14.5 }]}>
              {career.salary_min ? money(career.salary_min) : ''}
              {career.salary_min && career.salary_max ? ' – ' : ''}
              {career.salary_max ? money(career.salary_max) : ''}
            </Text>
          </Card>
        ) : null}
      </View>

      {skills.length ? (
        <Card style={{ gap: space.sm }}>
          <Text style={font.h3}>{t('Kerakli ko‘nikmalar')}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {skills.map(skill => (
              <Pill key={skill.name} label={t(skill.name)} tone="neutral" />
            ))}
          </View>
        </Card>
      ) : null}

      {subjects.length ? (
        <Card style={{ gap: space.sm }}>
          <Text style={font.h3}>{t('Asosiy fanlar')}</Text>
          {subjects.map(sub => (
            <Text key={sub.subject} style={[font.small, { fontSize: 13.5 }]}>
              • {t(sub.subject)}
            </Text>
          ))}
        </Card>
      ) : null}

      {fanCourses.length ? (
        <Card style={{ gap: space.sm }}>
          <Text style={font.h3}>{t('Bu kasbga tayyorlaydigan kurslar')}</Text>
          {fanCourses.map(({ course, matched }) => (
            <Pressable
              key={course.id}
              onPress={() => router.push({ pathname: '/course/[id]', params: { id: course.id } })}
              style={{ paddingVertical: space.xs, gap: 5 }}
            >
              <Text style={[font.small, { fontWeight: '600' }]} numberOfLines={2}>
                {course.title}
              </Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs }}>
                <Pill label={t('{n} dars', { n: lessonTotal(course) })} tone="neutral" />
                {durationMinutes(course) > 0 ? (
                  <Pill label={t('{n} daq', { n: durationMinutes(course) })} tone="neutral" />
                ) : null}
                {course.isFree ? <Pill label={t('Bepul')} tone="ok" /> : null}
                {matched.slice(0, 2).map(key =>
                  fanLabels[key] ? <Pill key={key} label={t(fanLabels[key])} tone="violet" /> : null,
                )}
              </View>
            </Pressable>
          ))}
          <PrimaryButton
            tone="ghost"
            label={t("Kurslarni ko'rish")}
            onPress={() => router.push('/courses')}
          />
        </Card>
      ) : null}

      <Card style={{ gap: space.sm }}>
        <Text style={font.h3}>{t('Bu kasbni beradigan OTMlar')}</Text>
        {universities.length ? (
          universities.slice(0, 8).map(name => (
            <Text key={name} style={[font.small, { fontSize: 13.5 }]}>
              • {t(name)}
            </Text>
          ))
        ) : (
          <Text style={font.tiny}>{t('Katalogda hozircha bu kasb bo‘yicha OTM bog‘lanmagan.')}</Text>
        )}
      </Card>

      <PrimaryButton label={t('Rejalarni tuzish')} onPress={() => router.push('/roadmap')} />
      <PrimaryButton
        tone="ghost"
        label={t('Universitetlarni ko‘rish')}
        onPress={() => router.push('/universities')}
      />
    </ScrollView>
  );
}
