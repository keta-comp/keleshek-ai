import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, Share, Text, View } from 'react-native';
import { useT } from '@/i18n';
import { Card, Empty, Header, Loading, Pill, PrimaryButton, Progress } from '~/components/ui';
import {
  allLessons,
  coursePercent,
  durationMinutes,
  enroll,
  fetchCourseById,
  fetchLearning,
  lessonTotal,
  muallif,
  nextLesson,
  toggleSave,
  type Course,
  type Learning,
} from '~/lib/courses';
import { useSession } from '~/lib/session';
import { clay, clayCard, colors, font, radius, space } from '~/lib/theme';

export default function CourseDetailScreen() {
  const t = useT();
  const params = useLocalSearchParams<{ id: string }>();
  const userId = useSession(state => state.user?.id ?? null);
  const [course, setCourse] = useState<Course | null>(null);
  const [learning, setLearning] = useState<Learning | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!params.id) {
      setLoading(false);
      return;
    }
    const [res, learn] = await Promise.all([
      fetchCourseById(params.id),
      userId ? fetchLearning(userId) : Promise.resolve(null),
    ]);
    setCourse(res.course);
    setLearning(learn);
    setNotice(res.error);
    setLoading(false);
  }, [params.id, userId]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) return <Loading label={t('Kurs yuklanmoqda…')} />;
  if (!course) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.canvas }}>
        <Header title={t('Kurs')} onBack={() => router.back()} />
        <View style={{ padding: space.xl }}>
          <Card>
            <Empty
              text={notice ?? t('Bu kurs o‘chirilgan yoki sizga ko‘rsatilmaydi.')}
              icon="help-circle-outline"
            />
          </Card>
        </View>
      </View>
    );
  }

  const done = learning?.done ?? new Set<string>();
  const enrolled = learning?.enrolled.has(course.id) ?? false;
  const saved = learning?.saved.has(course.id) ?? false;
  const lessons = allLessons(course);
  const visible = lessons.length;
  const total = lessonTotal(course);
  const percent = enrolled
    ? Math.max(learning?.enrolled.get(course.id)?.progress ?? 0, coursePercent(course, done))
    : 0;
  const upNext = nextLesson(course, done);
  const author = muallif(course);

  /** Yozilgandan keyin RLS qolgan darslarni ochadi — ikkalasi qayta o'qiladi. */
  const reload = async (): Promise<Course> => {
    const [res, learn] = await Promise.all([
      fetchCourseById(course.id),
      userId ? fetchLearning(userId) : Promise.resolve(null),
    ]);
    if (res.course) setCourse(res.course);
    if (learn) setLearning(learn);
    return res.course ?? course;
  };

  const start = async () => {
    if (!userId) {
      router.push('/kirish');
      return;
    }
    setBusy(true);
    const err = await enroll(course.id, userId);
    setNotice(err);
    const fresh = await reload();
    if (!err) {
      const first = allLessons(fresh)[0];
      if (first) router.push({ pathname: '/lesson/[id]', params: { id: first.id, course: fresh.id } });
    }
    setBusy(false);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas }}>
      <Header
        title={course.title}
        subtitle={author ? t('Muallif: {name}', { name: author }) : t(course.category)}
        onBack={() => router.back()}
        right={
          <Text onPress={() => void Share.share({ message: course.title })} style={[font.small, { color: colors.violet600, fontWeight: '700' }]}>
            <Ionicons name="share-outline" size={19} color={colors.violet600} />
          </Text>
        }
      />

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 24 }} showsVerticalScrollIndicator={false}>
      <View style={{ paddingHorizontal: space.xl, paddingTop: space.md, gap: space.md }}>
        <View style={{ flexDirection: 'row', gap: space.sm, flexWrap: 'wrap' }}>
          <Pill label={t(course.category)} tone="neutral" />
          <Pill label={t('{n} modul', { n: course.modules.length })} tone="neutral" />
          <Pill label={t('{n} dars', { n: total })} tone="neutral" />
          {durationMinutes(course) > 0 ? (
            <Pill label={t('{n} daq', { n: durationMinutes(course) })} tone="neutral" />
          ) : null}
          {course.hasCertificate ? <Pill label={t('Sertifikat')} tone="ok" /> : null}
          {course.isFree ? <Pill label={t('Bepul')} tone="ok" /> : null}
        </View>

        {course.description ? <Text style={font.body}>{course.description}</Text> : null}

        {course.rating !== null ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
              <Ionicons name="star" size={15} color={colors.gold} />
              <Text style={font.h3}>{course.rating.toFixed(1)}</Text>
            </View>
            <Text style={font.tiny}>
              {t('{n} ta sharh', { n: course.reviewCount ?? 0 })}
            </Text>
          </View>
        ) : (
          <Text style={font.tiny}>{t('Hali sharh yozilmagan')}</Text>
        )}

        {enrolled ? (
          <View style={[clayCard, { padding: space.lg, gap: space.sm }]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={font.h3}>{t('Sizning bosqichingiz')}</Text>
              <Text style={[font.h3, { color: colors.violet700 }]}>{percent}%</Text>
            </View>
            <Progress value={percent} track={colors.canvasAlt} fill={colors.violet600} />
            <Text style={font.tiny}>
              {t('{done} / {total} dars bajarildi', {
                done: lessons.filter(l => done.has(l.id)).length,
                total,
              })}
            </Text>
          </View>
        ) : null}

        {!enrolled ? (
          <PrimaryButton label={t('Kursga yozilish')} onPress={() => void start()} loading={busy} />
        ) : upNext ? (
          <PrimaryButton
            label={t('Davom ettirish')}
            onPress={() => router.push({ pathname: '/lesson/[id]', params: { id: upNext.id } })}
          />
        ) : (
          <Card style={{ alignItems: 'center', gap: 4 }}>
            <Ionicons name="ribbon" size={20} color={colors.violet600} />
            <Text style={[font.h3, { textAlign: 'center' }]}>{t('Kursni yakunladingiz 🎉')}</Text>
            <Text
              onPress={() => router.push('/certificates')}
              style={[font.small, { color: colors.violet700, fontWeight: '800' }]}
            >
              {t('Sertifikatni ko‘rish')} →
            </Text>
          </Card>
        )}

        <Text
          onPress={() => {
            if (!userId) {
              router.push('/kirish');
              return;
            }
            void (async () => {
              const err = await toggleSave(course.id, userId, !saved);
              if (err) setNotice(err);
              else setLearning(await fetchLearning(userId));
            })();
          }}
          style={[font.small, { color: colors.violet700, fontWeight: '800' }]}
        >
          {saved ? t('Saqlangan ro‘yxatdan olish') : t('Keyin ko‘rish uchun saqlash')}
        </Text>

        {notice ? (
          <View style={{ flexDirection: 'row', gap: space.sm, alignItems: 'flex-start' }}>
            <Ionicons name="alert-circle-outline" size={16} color={colors.warn} style={{ marginTop: 2 }} />
            <Text style={[font.small, { flex: 1, color: colors.warn }]}>{notice}</Text>
          </View>
        ) : null}
      </View>

      <Text style={[font.h2, { paddingHorizontal: space.xl, paddingTop: space.xl }]}>{t('Dastur')}</Text>

      <View style={{ paddingHorizontal: space.xl, paddingBottom: 40, gap: space.md }}>
        {visible < total ? (
          <Text style={font.tiny}>
            {t('Ro‘yxatda hozircha {visible} ta dars ko‘rinadi — qolganlari kursga yozilgandan keyin ochiladi.', {
              visible,
              total,
            })}
          </Text>
        ) : null}

        {course.modules.length === 0 ? (
          <Card>
            <Empty text={t('Ustoz hali bu kursga dars yozmagan.')} icon="document-text-outline" />
          </Card>
        ) : (
          course.modules.map((mod, mi) => (
            <View key={mod.id} style={{ gap: space.sm }}>
              <Text style={font.h3}>
                {mi + 1}. {mod.title}
              </Text>
              {mod.description ? <Text style={font.tiny}>{mod.description}</Text> : null}
              {mod.lessons.length === 0 ? (
                <Text style={font.tiny}>{t('Modulda dars yo‘q')}</Text>
              ) : (
                mod.lessons.map(lesson => {
                  const isDone = done.has(lesson.id);
                  return (
                    <Pressable
                      key={lesson.id}
                      onPress={() => {
                        if (!enrolled) {
                          if (!lesson.isPreview) {
                            setNotice(t('Bu dars faqat kursga yozilgan o‘quvchilarga ochiladi.'));
                            return;
                          }
                          if (!userId) {
                            router.push('/kirish');
                            return;
                          }
                        }
                        router.push({ pathname: '/lesson/[id]', params: { id: lesson.id, course: course.id } });
                      }}
                      style={{ borderRadius: radius.md }}
                    >
                      <View
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: space.md,
                          backgroundColor: colors.surface,
                          borderRadius: radius.md,
                          borderWidth: 1,
                          borderColor: clay.edge,
                          paddingHorizontal: space.md,
                          paddingVertical: 12,
                          boxShadow: clay.chip,
                        }}
                      >
                        <Ionicons
                          name={isDone ? 'checkmark-circle' : lesson.contentType === 'video' ? 'play-circle-outline' : 'document-text-outline'}
                          size={19}
                          color={isDone ? colors.ok : colors.violet600}
                        />
                        <View style={{ flex: 1, gap: 1 }}>
                          <Text style={[font.small, { color: colors.ink, fontWeight: '600', fontSize: 14 }]} numberOfLines={2}>
                            {lesson.title}
                          </Text>
                          <Text style={font.tiny}>
                            {[
                              lesson.durationSec > 0 ? t('{n} daq', { n: Math.round(lesson.durationSec / 60) }) : null,
                              lesson.isPreview ? t('Ochiq dars') : null,
                              !lesson.hasText && lesson.contentType !== 'video' ? t('Kontent tayyorlanmoqda') : null,
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                          </Text>
                        </View>
                        <Ionicons name="chevron-forward" size={16} color={colors.faint} />
                      </View>
                    </Pressable>
                  );
                })
              )}
            </View>
          ))
        )}
      </View>
      </ScrollView>
    </View>
  );
}
