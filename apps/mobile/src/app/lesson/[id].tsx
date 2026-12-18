import { Ionicons } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useT } from '@/i18n';
import { Card, Empty, Header, Loading, Pill, PrimaryButton, Progress } from '~/components/ui';
import {
  allLessons,
  coursePercent,
  enroll,
  fetchCourseById,
  fetchCourseLocks,
  fetchLearning,
  fetchLessonCourseId,
  setLessonDone,
  type Course,
  type CourseLesson,
  type Learning,
  type LessonLock,
} from '~/lib/courses';
import { useSession } from '~/lib/session';
import { colors, font, space } from '~/lib/theme';

/** Video darslar PROD'da tashqi havola (YouTube) — pleerni o'sha yerda ochamiz. */
function youtubeId(url: string): string | null {
  const m = url.match(/(?:v=|youtu\.be\/|embed\/)([\w-]{6,})/);
  return m ? m[1] : null;
}

export default function LessonScreen() {
  const t = useT();
  const params = useLocalSearchParams<{ id: string; course?: string }>();
  const userId = useSession(state => state.user?.id ?? null);
  const [course, setCourse] = useState<Course | null>(null);
  const [learning, setLearning] = useState<Learning | null>(null);
  const [locks, setLocks] = useState<Map<string, LessonLock>>(new Map());
  const [notice, setNotice] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!params.id) {
      setLoading(false);
      return;
    }
    const courseId = params.course ?? (await fetchLessonCourseId(params.id));
    if (!courseId) {
      setCourse(null);
      setMissing(true);
      setLoading(false);
      return;
    }
    const [res, learn] = await Promise.all([
      fetchCourseById(courseId),
      userId ? fetchLearning(userId) : Promise.resolve(null),
    ]);
    setCourse(res.course);
    setLearning(learn);
    setNotice(res.error);
    setLocks(await fetchCourseLocks(courseId, userId));
    setLoading(false);
  }, [params.id, params.course, userId]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) return <Loading label={t('Dars yuklanmoqda…')} />;

  const lessons = course ? allLessons(course) : [];
  const index = lessons.findIndex(l => l.id === params.id);
  const lesson: CourseLesson | null = index >= 0 ? lessons[index] : null;
  const module = course?.modules.find(m => m.id === lesson?.moduleId);

  if (!course || !lesson) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.canvas }}>
        <Header title={t('Dars')} onBack={() => router.back()} />
        <View style={{ padding: space.xl }}>
          <Card>
            <Empty
              text={
                notice ??
                (missing ? t('Darsga yetib bo‘lmadi — kurs topilmadi.') : t('Bu dars o‘chirilgan yoki sizga ko‘rsatilmaydi.'))
              }
              icon="help-circle-outline"
            />
          </Card>
        </View>
      </View>
    );
  }

  const done = learning?.done ?? new Set<string>();
  const isDone = done.has(lesson.id);
  const enrolled = learning?.enrolled.has(course.id) ?? false;
  const lock = locks.get(lesson.id);
  const percent = enrolled ? Math.max(learning?.enrolled.get(course.id)?.progress ?? 0, coursePercent(course, done)) : 0;
  const prev = index > 0 ? lessons[index - 1] : null;
  const next = index >= 0 && index < lessons.length - 1 ? lessons[index + 1] : null;
  const body = lesson.textContent.trim() || lesson.description.trim();
  const paragraphs = body.split(/\n{2,}/).map(s => s.trim()).filter(Boolean);

  const go = (id: string) => router.replace({ pathname: '/lesson/[id]', params: { id, course: course.id } });

  const toggle = async () => {
    if (!userId) {
      router.push('/kirish');
      return;
    }
    setBusy(true);
    if (!enrolled) {
      const enrollErr = await enroll(course.id, userId);
      if (enrollErr) setNotice(enrollErr);
    }
    const err = await setLessonDone(lesson.id, course.id, userId, !isDone);
    if (err) setNotice(err);
    setLearning(await fetchLearning(userId));
    setLocks(await fetchCourseLocks(course.id, userId));
    setBusy(false);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas }}>
      <Header
        title={lesson.title}
        subtitle={module ? `${t('Modul')}: ${module.title}` : t(course.title)}
        onBack={() => router.back()}
      />

      <View style={{ paddingHorizontal: space.xl, paddingTop: space.md, gap: space.sm }}>
        <View style={{ flexDirection: 'row', gap: space.sm, flexWrap: 'wrap' }}>
          {lesson.durationSec > 0 ? (
            <Pill label={t('{n} daq', { n: Math.round(lesson.durationSec / 60) })} tone="neutral" />
          ) : null}
          <Pill label={lesson.contentType === 'video' ? t('Video dars') : t('Matn dars')} tone="neutral" />
          {lesson.isPreview ? <Pill label={t('Ochiq dars')} tone="ok" /> : null}
          {isDone ? <Pill label={t('Bajarildi')} tone="ok" /> : null}
        </View>
        <View style={{ gap: 4 }}>
          <Progress value={percent} track={colors.canvasAlt} fill={colors.violet600} height={7} />
          <Text style={font.tiny}>
            {t('{done} / {total} dars', { done: lessons.filter(l => done.has(l.id)).length, total: lessons.length })}
          </Text>
        </View>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: space.xl, gap: space.lg, paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >
        {lock ? (
          <Card style={{ gap: space.sm }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
              <Ionicons name="lock-closed" size={17} color={colors.warn} />
              <Text style={font.h3}>{t('Keyingi dars hali yopiq')}</Text>
            </View>
            <Text style={font.small}>
              {lock.prevTitle
                ? t('Avval «{title}» darsini yakuning.', { title: lock.prevTitle })
                : t('Avval oldingi darsni yakuning.')}
            </Text>
            {lock.prevId ? (
              <PrimaryButton tone="ghost" label={t('Oldingi darsga o‘tish')} onPress={() => go(lock.prevId!)} />
            ) : null}
          </Card>
        ) : null}

        {lesson.contentType === 'video' && lesson.videoUrl ? (
          <Card style={{ gap: space.sm }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
              <Ionicons name="play-circle-outline" size={22} color={colors.violet600} />
              <Text style={font.h3}>{t('Video dars')}</Text>
            </View>
            <Text style={font.small}>
              {youtubeId(lesson.videoUrl)
                ? t('Video tashqi saytda (YouTube) ochiladi.')
                : t('Video tashqi manbada joylashgan.')}
            </Text>
            <PrimaryButton
              label={t('Videochini ochish')}
              onPress={() => void WebBrowser.openBrowserAsync(lesson.videoUrl)}
            />
          </Card>
        ) : null}

        {!body ? (
          <Empty text={t('Bu dars uchun matn hali yozilmagan.')} icon="document-text-outline" />
        ) : null}

        {paragraphs.map((p, i) => (
          <Text key={i} style={[font.body, { fontSize: 15, lineHeight: 24 }]}>
            {p}
          </Text>
        ))}

        {/* Darsda chalg'igan joy bo'lsa — javob shu dars matniga asoslanadi:
            suhbat `lesson_help` bo'lib ketadi, matnni server bazadan o'qiydi. */}
        <PrimaryButton
          tone="ghost"
          label={t('Dars haqida so‘rash')}
          onPress={() =>
            router.push({
              pathname: '/mentor',
              params: { lesson: lesson.id, lessonTitle: lesson.title },
            })
          }
        />

        {notice ? (
          <View style={{ flexDirection: 'row', gap: space.sm, alignItems: 'flex-start' }}>
            <Ionicons name="alert-circle-outline" size={16} color={colors.warn} style={{ marginTop: 2 }} />
            <Text style={[font.small, { flex: 1, color: colors.warn }]}>{notice}</Text>
          </View>
        ) : null}

        <View style={{ gap: space.sm }}>
          <PrimaryButton
            label={isDone ? t('Bajarilgan belgisini olish') : t('Darsni yakunladim')}
            tone={isDone ? 'ghost' : 'violet'}
            onPress={() => void toggle()}
            loading={busy}
          />
          {!isDone && next ? (
            <Text
              onPress={() => go(next.id)}
              style={[font.small, { color: colors.violet700, fontWeight: '800', textAlign: 'center' }]}
            >
              {t('Keyingi darsga o‘tish')} →
            </Text>
          ) : null}
          {prev ? (
            <Text
              onPress={() => go(prev.id)}
              style={[font.tiny, { color: colors.faint, textAlign: 'center' }]}
            >
              ← {t('Oldingi dars')}
            </Text>
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}
