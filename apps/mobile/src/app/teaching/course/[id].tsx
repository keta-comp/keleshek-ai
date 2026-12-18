import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useT } from '@/i18n';
import { Card, Empty, Header, Pill, PrimaryButton } from '~/components/ui';
import {
  CONTENT_LABEL,
  CONTENT_TYPES,
  MODERATION_LABEL,
  STATUS_LABEL,
  addLesson,
  addModule,
  fetchCourseBundle,
  fetchMyCourses,
  publishCourse,
  removeLesson,
  unpublishCourse,
  type LessonContentType,
  type TeachingCourse,
  type TeachingModule,
} from '~/lib/teaching';
import { useSession } from '~/lib/session';
import { clay, clayCard, colors, font, radius, space } from '~/lib/theme';

const MIN_TITLE = 3;

export default function TeachingCourseScreen() {
  const t = useT();
  const uid = useSession(state => state.user?.id ?? null);
  const params = useLocalSearchParams<{ id?: string }>();
  const courseId = typeof params.id === 'string' ? params.id : '';

  const [course, setCourse] = useState<TeachingCourse | null>(null);
  const [modules, setModules] = useState<TeachingModule[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: 'good' | 'bad'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [newModule, setNewModule] = useState('');
  const [composer, setComposer] = useState<{ moduleId: string; moduleTitle: string; orderIndex: number } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<{ lessonId: string; title: string } | null>(null);

  const load = useCallback(async () => {
    if (!courseId) return;
    const [mine, bundle] = await Promise.all([fetchMyCourses(uid), fetchCourseBundle(courseId)]);
    const found = mine.courses.find(c => c.id === courseId) ?? null;
    setCourse(found);
    setModules(bundle.modules);
    setLoadError(bundle.error ?? mine.error ?? (!found ? t('Kurs topilmadi — ehtimol sizning kursingiz emas.') : null));
  }, [courseId, uid, t]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const lessonTotal = useMemo(() => (modules ?? []).reduce((s, m) => s + m.lessons.length, 0), [modules]);

  const createModule = async () => {
    const title = newModule.trim();
    if (!title || busy) return;
    setBusy(true);
    const res = await addModule(courseId, title);
    setBusy(false);
    if (res.error || !res.id) {
      setNotice({ tone: 'bad', text: res.error ?? t('Modul yozilmadi.') });
      return;
    }
    setNewModule('');
    setNotice(null);
    await load();
  };

  const togglePublish = async () => {
    if (!course || busy) return;
    if (course.status !== 'published' && lessonTotal === 0) {
      setNotice({ tone: 'bad', text: t('Kursda hech qanday dars yo‘q — avval modul va dars qo‘shing.') });
      return;
    }
    setBusy(true);
    const err = course.status === 'published' ? await unpublishCourse(courseId) : await publishCourse(courseId);
    setBusy(false);
    if (err) {
      setNotice({ tone: 'bad', text: err });
      return;
    }
    setNotice(
      course.status === 'published'
        ? { tone: 'good', text: t('Kurs qoralamaga qaytarildi — katalogda ko‘rinmaydi.') }
        : { tone: 'good', text: t('Kurs e‘lon qilindi.') }
    );
    await load();
  };

  const deleteLesson = async () => {
    if (!confirmDelete || busy) return;
    setBusy(true);
    const err = await removeLesson(confirmDelete.lessonId);
    setBusy(false);
    setConfirmDelete(null);
    if (err) {
      setNotice({ tone: 'bad', text: err });
      return;
    }
    setNotice({ tone: 'good', text: t('Dars o‘chirildi.') });
    await load();
  };

  if (!courseId) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.canvas }}>
        <Header title={t('Kurs')} onBack={() => router.back()} />
        <View style={{ padding: space.xl }}>
          <Empty text={t('Kurs identifikatori yo‘q — panel sahifasidan kirib keling.')} icon="alert-circle-outline" />
        </View>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas }}>
      <Header
        title={course?.title ?? t('Kurs')}
        subtitle={course ? `${course.category} · ${t('{n} ta dars', { n: lessonTotal })}` : undefined}
        onBack={() => router.back()}
      />
      <ScrollView
        contentContainerStyle={{ padding: space.xl, paddingBottom: 44, gap: space.lg }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={busy} onRefresh={() => void load} tintColor={colors.violet600} />}
      >
        {!course && !modules ? (
          <View style={{ paddingVertical: space.xxl, alignItems: 'center', gap: space.md }}>
            <ActivityIndicator size="large" color={colors.violet600} />
            <Text style={font.small}>{t('Kurs yuklanmoqda...')}</Text>
          </View>
        ) : null}

        {loadError ? (
          <Pressable onPress={() => void load()} style={[clayCard, { padding: space.lg, gap: 6 }]}>
            <Text style={[font.h3, { color: colors.warn }]}>{loadError}</Text>
            <Text style={[font.small, { color: colors.violet700, fontWeight: '800' }]}>{t('Qayta urinish')} →</Text>
          </Pressable>
        ) : null}

        {course ? (
          <View style={[clayCard, { padding: space.lg, gap: space.md }]}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
              <Pill label={t(STATUS_LABEL[course.status])} tone={course.status === 'published' ? 'ok' : 'neutral'} />
              <Pill
                label={t(MODERATION_LABEL[course.moderationStatus] ?? course.moderationStatus)}
                tone={course.moderationStatus === 'approved' ? 'ok' : course.moderationStatus === 'rejected' ? 'warn' : 'violet'}
              />
              <Pill label={t('Bepul')} tone="neutral" />
            </View>
            {course.description ? <Text style={[font.small, { color: colors.muted, lineHeight: 19 }]}>{course.description}</Text> : null}
            {course.moderationStatus === 'rejected' && course.moderationNote ? (
              <Text style={[font.small, { color: colors.danger }]}>{course.moderationNote}</Text>
            ) : null}
            <View style={{ flexDirection: 'row', gap: space.lg, flexWrap: 'wrap' }}>
              <Text style={font.tiny}>
                {t('Oʻquvchilar: {n}', { n: course.enrollmentCount === null ? '—' : String(course.enrollmentCount) })}
              </Text>
              <Text style={font.tiny}>
                {t('Davomiylik: {n}', {
                  n: course.totalDurationSec ? `${Math.round(course.totalDurationSec / 60)} min` : '—',
                })}
              </Text>
              <Text style={font.tiny}>{t('Reyting: {n}', { n: course.rating ? course.rating.toFixed(1) : '—' })}</Text>
            </View>
          </View>
        ) : null}

        <View style={{ gap: space.md }}>
          <Text style={font.h2}>{t('Modullar va darslar')}</Text>
          {(modules ?? []).map((m, mi) => (
            <Card key={m.id}>
              <View style={{ gap: space.sm }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                  <Text style={[font.h3, { flex: 1 }]}>{m.title || t('Modul {n}', { n: mi + 1 })}</Text>
                  <Text style={[font.tiny, { color: colors.muted }]}>{t('{n} ta dars', { n: m.lessons.length })}</Text>
                </View>
                {m.lessons.length === 0 ? (
                  <Text style={[font.tiny, { color: colors.muted }]}>{t('Hozircha bu modulda dars yo‘q.')}</Text>
                ) : (
                  m.lessons.map((l, li) => (
                    <View
                      key={l.id}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: space.sm,
                        paddingVertical: 7,
                        borderTopWidth: 1,
                        borderTopColor: clay.edge,
                      }}
                    >
                      <Ionicons
                        name={
                          l.contentType === 'video'
                            ? 'videocam-outline'
                            : l.contentType === 'quiz'
                              ? 'help-circle-outline'
                              : l.contentType === 'assignment'
                                ? 'document-text-outline'
                                : 'reader-outline'
                        }
                        size={15}
                        color={colors.violet600}
                      />
                      <View style={{ flex: 1, gap: 1 }}>
                        <Text style={[font.small, { color: colors.ink }]} numberOfLines={1}>
                          {li + 1}. {l.title}
                        </Text>
                        <Text style={font.tiny}>
                          {t(CONTENT_LABEL[l.contentType])}
                          {l.durationSec ? ` · ${Math.round(l.durationSec / 60)} min` : ''}
                          {l.isPreview ? ` · ${t('Namoyish')}` : ''}
                        </Text>
                      </View>
                      <Pressable onPress={() => setConfirmDelete({ lessonId: l.id, title: l.title })} hitSlop={8}>
                        <Ionicons name="trash-outline" size={16} color={colors.faint} />
                      </Pressable>
                    </View>
                  ))
                )}
                <PrimaryButton
                  tone="ghost"
                  label={t('Dars qoʻshish')}
                  onPress={() =>
                    setComposer({ moduleId: m.id, moduleTitle: m.title, orderIndex: m.lessons.length })
                  }
                />
              </View>
            </Card>
          ))}

          {(modules ?? []).length === 0 && modules ? (
            <Card>
              <Empty text={t('Avval modul yarating — keyin unga dars qo‘shasiz.')} icon="albums-outline" />
            </Card>
          ) : null}

          <View style={[clayCard, { padding: space.lg, gap: space.md }]}>
            <Text style={font.h3}>{t('Yangi modul')}</Text>
            <TextInput
              value={newModule}
              onChangeText={setNewModule}
              maxLength={120}
              placeholder={t('Masalan: 1-modul — Tenglama')}
              placeholderTextColor={colors.faint}
              style={{
                borderRadius: radius.md,
                borderWidth: 1,
                borderColor: clay.edge,
                backgroundColor: colors.surface,
                padding: space.md,
                fontSize: 15,
                color: colors.ink,
              }}
            />
            <PrimaryButton
              tone="ghost"
              label={t('Modul qoʻshish')}
              disabled={newModule.trim().length < MIN_TITLE || busy}
              onPress={() => void createModule()}
            />
          </View>
        </View>

        {notice ? (
          <View
            style={{
              flexDirection: 'row',
              gap: space.sm,
              borderRadius: radius.md,
              padding: space.md,
              backgroundColor: notice.tone === 'good' ? colors.okSoft : colors.warnSoft,
            }}
          >
            <Ionicons
              name={notice.tone === 'good' ? 'checkmark-circle-outline' : 'alert-circle-outline'}
              size={16}
              color={notice.tone === 'good' ? colors.ok : colors.danger}
            />
            <Text style={[font.small, { flex: 1, color: notice.tone === 'good' ? colors.ok : colors.danger }]}>
              {notice.text}
            </Text>
          </View>
        ) : null}

        {course ? (
          <PrimaryButton
            label={course.status === 'published' ? t('Qoralamaga qaytarish') : t('Kursni eʼlon qilish')}
            loading={busy}
            disabled={busy}
            onPress={() => void togglePublish()}
          />
        ) : null}

        <Text style={[font.tiny, { color: colors.muted, textAlign: 'center', lineHeight: 17 }]}>
          {t('Eʼlon qilingan kurs katalogda koʻrinishi uchun administrator tasdigʻi kerak.')}
        </Text>
      </ScrollView>

      {composer ? (
        <LessonComposer
          initial={composer}
          onClose={() => setComposer(null)}
          onSaved={async () => {
            setComposer(null);
            setNotice({ tone: 'good', text: t('Dars qoʻshildi.') });
            await load();
          }}
        />
      ) : null}

      <Modal visible={Boolean(confirmDelete)} transparent animationType="fade" onRequestClose={() => setConfirmDelete(null)}>
        <Pressable
          onPress={() => setConfirmDelete(null)}
          style={{ flex: 1, backgroundColor: 'rgba(24, 14, 54, 0.42)', padding: space.xl, justifyContent: 'center' }}
        >
          <Pressable onPress={() => {}} style={[clayCard, { padding: space.lg, gap: space.md }]}>
            <Text style={font.h3}>{t('Darsni o‘chirish')}</Text>
            <Text style={[font.small, { color: colors.muted }]}>
              {t('“{title}” o‘chirilsa, undagi o‘quvchilar bosqichi ham yo‘qoladi.', { title: confirmDelete?.title ?? '' })}
            </Text>
            <View style={{ flexDirection: 'row', gap: space.md }}>
              <View style={{ flex: 1 }}>
                <PrimaryButton tone="ghost" label={t('Bekor qilish')} onPress={() => setConfirmDelete(null)} />
              </View>
              <View style={{ flex: 1 }}>
                <PrimaryButton label={t('O‘chirish')} loading={busy} onPress={() => void deleteLesson()} />
              </View>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

/**
 * Dars yozuv oynasi. Video faylni telefonning o'zidan yuklab bo'lmaydi —
 * `videos` bucketiga yozish veb-panel uchun yozilgan, shuning uchun bu yerda
 * faqat tayyor havola so'raladi.
 */
function LessonComposer({
  initial,
  onClose,
  onSaved,
}: {
  initial: { moduleId: string; moduleTitle: string; orderIndex: number };
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const t = useT();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [textContent, setTextContent] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [minutes, setMinutes] = useState('');
  const [contentType, setContentType] = useState<LessonContentType>('text');
  const [isPreview, setIsPreview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const trimmed = title.trim();
  const save = async () => {
    if (trimmed.length < MIN_TITLE || busy) return;
    setBusy(true);
    setError(null);
    const res = await addLesson(
      {
        title: trimmed,
        description,
        contentType,
        textContent,
        videoUrl,
        durationSec: Math.max(0, Math.round(Number(minutes.replace(',', '.')) || 0) * 60),
        isPreview,
        orderIndex: initial.orderIndex,
      },
      initial.moduleId
    );
    setBusy(false);
    if (res.error || !res.id) {
      setError(res.error ?? t('Dars yozilmadi.'));
      return;
    }
    await onSaved();
  };

  const field = {
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: clay.edge,
    backgroundColor: colors.surface,
    padding: space.md,
    fontSize: 15,
    color: colors.ink,
  } as const;

  return (
    <Modal visible onRequestClose={onClose} transparent animationType="slide">
      <View style={{ flex: 1, backgroundColor: 'rgba(24, 14, 54, 0.42)', justifyContent: 'flex-end' }}>
        <View
          style={{
            backgroundColor: colors.canvas,
            borderTopLeftRadius: radius.xl,
            borderTopRightRadius: radius.xl,
            padding: space.xl,
            gap: space.md,
            maxHeight: '88%',
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
            <View style={{ flex: 1 }}>
              <Text style={font.h2}>{t('Yangi dars')}</Text>
              <Text style={font.tiny}>{initial.moduleTitle || t('Modul')}</Text>
            </View>
            <Pressable onPress={onClose} hitSlop={8}>
              <Ionicons name="close" size={20} color={colors.muted} />
            </Pressable>
          </View>

          <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            <View style={{ gap: space.md }}>
              <Text style={font.h3}>{t('Dars nomi')}</Text>
              <TextInput
                value={title}
                onChangeText={setTitle}
                maxLength={140}
                placeholder={t('Masalan: Kvadrat tenglama')}
                placeholderTextColor={colors.faint}
                style={field}
              />

              <Text style={[font.h3, { marginTop: space.sm }]}>{t('Turi')}</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
                {CONTENT_TYPES.map(ty => {
                  const active = ty === contentType;
                  return (
                    <Pressable key={ty} onPress={() => setContentType(ty)} hitSlop={4}>
                      {({ pressed }) => (
                        <View
                          style={{
                            borderRadius: radius.pill,
                            paddingHorizontal: space.md + 1,
                            paddingVertical: 7,
                            borderWidth: 1,
                            borderColor: active ? colors.violet600 : clay.edge,
                            backgroundColor: active ? colors.violet600 : colors.surface,
                            transform: pressed ? [{ translateY: 1 }] : [],
                          }}
                        >
                          <Text style={{ fontSize: 13, fontWeight: '700', color: active ? '#fff' : colors.muted }}>
                            {t(CONTENT_LABEL[ty])}
                          </Text>
                        </View>
                      )}
                    </Pressable>
                  );
                })}
              </View>

              <Text style={[font.h3, { marginTop: space.sm }]}>{t('Qisqa izoh')}</Text>
              <TextInput
                value={description}
                onChangeText={setDescription}
                multiline
                maxLength={400}
                placeholder={t('Bu darsda nima o‘rgatiladi.')}
                placeholderTextColor={colors.faint}
                style={[field, { minHeight: 70 }]}
              />

              {contentType === 'text' ? (
                <>
                  <Text style={[font.h3, { marginTop: space.sm }]}>{t('Dars matni')}</Text>
                  <TextInput
                    value={textContent}
                    onChangeText={setTextContent}
                    multiline
                    maxLength={20000}
                    placeholder={t('O‘quvchi shu matnni o‘qiydi va oxirida «bajarildi» deb belgilaydi.')}
                    placeholderTextColor={colors.faint}
                    textAlignVertical="top"
                    style={[field, { minHeight: 140 }]}
                  />
                </>
              ) : null}

              {contentType === 'video' ? (
                <>
                  <Text style={[font.h3, { marginTop: space.sm }]}>{t('Video havolasi')}</Text>
                  <TextInput
                    value={videoUrl}
                    onChangeText={setVideoUrl}
                    autoCapitalize="none"
                    maxLength={500}
                    placeholder="https://…"
                    placeholderTextColor={colors.faint}
                    style={field}
                  />
                  <Text style={font.tiny}>
                    {t('Faylni telefon orqali yuklab bo‘lmaydi — videoni kompyuterda kurs paneliga joylang, bu yerda havolasi kiritiladi.')}
                  </Text>
                </>
              ) : null}

              <Text style={[font.h3, { marginTop: space.sm }]}>{t('Davomiylik (daqiqa)')}</Text>
              <TextInput
                value={minutes}
                onChangeText={setMinutes}
                keyboardType="number-pad"
                maxLength={4}
                placeholder="12"
                placeholderTextColor={colors.faint}
                style={field}
              />

              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, marginTop: space.sm }}>
                <View style={{ flex: 1 }}>
                  <Text style={[font.small, { color: colors.ink, fontWeight: '700' }]}>{t('Namoyish darsi')}</Text>
                  <Text style={font.tiny}>{t(' Kursga yozilmaganlar ham shu darsni ko‘radi.')}</Text>
                </View>
                <Switch
                  value={isPreview}
                  onValueChange={setIsPreview}
                  trackColor={{ false: colors.canvasAlt, true: colors.violet200 }}
                  thumbColor={isPreview ? colors.violet600 : colors.surface}
                />
              </View>

              {error ? <Text style={[font.small, { color: colors.danger }]}>{error}</Text> : null}

              <PrimaryButton
                label={busy ? t('Saqlanmoqda…') : t('Darsni saqlash')}
                loading={busy}
                disabled={trimmed.length < MIN_TITLE}
                onPress={() => void save()}
              />
              <Pressable onPress={onClose} style={{ paddingVertical: space.sm, alignItems: 'center' }}>
                <Text style={[font.small, { color: colors.muted }]}>{t('Bekor qilish')}</Text>
              </Pressable>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
