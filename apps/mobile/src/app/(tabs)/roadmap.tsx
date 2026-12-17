import { Ionicons } from '@expo/vector-icons';
import { Redirect, router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { useT, formatDate } from '@/i18n';
import type { RoadmapModel, RoadmapTask } from '@/stores/roadmapStore';
import { fetchDashboardTasks, fetchLatestResult, fetchRoadmapModel, progressOf, toggleDashboardTask, toggleRoadmapTask } from '~/lib/api';
import { localToday } from '~/lib/date';
import { createRoadmapFromResult } from '~/lib/plan';
import { useSession } from '~/lib/session';
import { Card, Donut, Empty, Loading, Pill, PrimaryButton } from '~/components/ui';
import { colors, font, space } from '~/lib/theme';

interface QuickTask {
  id: string;
  title: string;
  done: boolean;
  subject: string | null;
}

function TaskLine({
  title,
  meta,
  done,
  onToggle,
}: {
  title: string;
  meta: string;
  done: boolean;
  onToggle: () => void;
}) {
  return (
    <Pressable onPress={onToggle} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.md }}>
      <Ionicons
        name={done ? 'checkbox' : 'square-outline'}
        size={20}
        color={done ? colors.ok : colors.violet200}
        style={{ marginTop: 1 }}
      />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[font.body, { fontSize: 14.5, textDecorationLine: done ? 'line-through' : 'none', color: done ? colors.faint : colors.ink }]}>
          {title}
        </Text>
        {meta ? <Text style={font.tiny}>{meta}</Text> : null}
      </View>
    </Pressable>
  );
}

export default function RoadmapScreen() {
  const t = useT();
  const user = useSession(state => state.user);
  const profile = useSession(state => state.profile);
  const [model, setModel] = useState<RoadmapModel | null>(null);
  const [quick, setQuick] = useState<QuickTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasResult, setHasResult] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user) return;
    const [roadmap, rows, latest] = await Promise.all([
      fetchRoadmapModel(user.id),
      fetchDashboardTasks(),
      fetchLatestResult(user.id),
    ]);
    setModel(roadmap);
    setHasResult(Boolean(latest));
    setQuick((rows as QuickTask[]).slice(0, 12));
    setLoading(false);
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  async function generate() {
    if (!user) return;
    setGenerating(true);
    setGenError(null);
    const gradeRaw = profile?.grade ? Number.parseInt(String(profile.grade).match(/\d+/)?.[0] ?? '', 10) : NaN;
    const res = await createRoadmapFromResult(user.id, Number.isFinite(gradeRaw) ? gradeRaw : null);
    if (!res.ok) {
      setGenError(
        res.error === 'no-career'
          ? t('Natijangizdagi kasb uchun tayyor yo‘l xaritasi topilmadi.')
          : res.error === 'write-failed'
            ? t('Reja bazaga yozilmadi — qayta urinib ko‘ring.')
            : t('Reja tuzilmadi. Internetni tekshirib qayta urinib ko‘ring.'),
      );
    }
    await load();
    setGenerating(false);
  }

  async function flipTask(task: RoadmapTask) {
    await toggleRoadmapTask(task.id, !task.isCompleted);
    await load();
  }

  async function flipQuick(task: QuickTask) {
    setQuick(prev => prev.map(x => (x.id === task.id ? { ...x, done: !x.done } : x)));
    const ok = await toggleDashboardTask(task.id, !task.done);
    if (!ok) await load();
  }

  if (!user) return <Redirect href="/kirish" />;
  if (loading) return <Loading label={t('Reja yuklanmoqda…')} />;

  const progress = model ? progressOf(model.stages) : 0;
  const flat = model ? model.stages.flatMap(s => s.tasks) : [];
  const doneTasks = flat.filter(x => x.isCompleted).length;
  const today = localToday();
  const late = flat.filter(x => !x.isCompleted && x.dueDate && x.dueDate < today).length;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.canvas }}
      contentContainerStyle={{ padding: space.xl, paddingBottom: 44, gap: space.lg }}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={false} onRefresh={() => void load()} tintColor={colors.violet600} />}
    >
      <Text style={font.h1}>{t('Mening rejaim')}</Text>

      {model ? (
        <>
          <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg }}>
            <Donut value={progress} size={74} label="%" />
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={[font.h3, { fontSize: 15 }]} numberOfLines={2}>
                {t(model.goalCareer || model.title)}
              </Text>
              <Text style={font.tiny}>
                {t('{done}/{total} vazifa bajarildi', { done: doneTasks, total: flat.length })}
              </Text>
              {late > 0 ? (
                <Text style={[font.tiny, { color: colors.warn }]}>
                  {t('{n} ta vazifa muddati o‘tgan', { n: late })}
                </Text>
              ) : null}
            </View>
          </Card>

          {model.summary ? (
            <Text style={[font.small, { marginTop: -space.sm }]}>{t(model.summary)}</Text>
          ) : null}

          {model.stages.map((stage, i) => (
            <View key={stage.id} style={{ gap: space.sm }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                <Text style={[font.label, { color: colors.violet700 }]}>{i + 1}</Text>
                <Text style={[font.h3, { flex: 1, fontSize: 15 }]}>{t(stage.title)}</Text>
                <Pill
                  label={
                    stage.status === 'completed'
                      ? t('Yakunlangan')
                      : stage.status === 'in_progress'
                        ? t('Joriy bosqich')
                        : t('Kutilmoqda')
                  }
                  tone={stage.status === 'completed' ? 'ok' : stage.status === 'in_progress' ? 'violet' : 'neutral'}
                />
              </View>
              {stage.description ? (
                <Text style={font.tiny}>{t(stage.description)}</Text>
              ) : null}
              <Card style={{ gap: space.md, paddingVertical: space.lg }}>
                {stage.tasks.length ? (
                  stage.tasks.map(task => (
                    <TaskLine
                      key={task.id}
                      title={t(task.title)}
                      meta={task.dueDate ? `${formatDate(task.dueDate)} · ${task.minutes} ${t('daq.')}` : `${task.minutes} ${t('daq.')}`}
                      done={task.isCompleted}
                      onToggle={() => void flipTask(task)}
                    />
                  ))
                ) : (
                  <Text style={font.tiny}>{t('Bu bosqichda vazifa yo‘k.')}</Text>
                )}
              </Card>
            </View>
          ))}

          <PrimaryButton
            tone="ghost"
            label={t('AI mentor bilan rejamni muhokama qilish')}
            onPress={() => router.push('/mentor')}
          />
        </>
      ) : (
        <>
          {hasResult ? (
            <>
              <Empty
                icon="map-outline"
                text={t('Test natijangiz bor — undan qadam-baqadam reja tuzish mumkin.')}
              />
              <PrimaryButton
                label={t('Reja tuzish')}
                onPress={() => void generate()}
                loading={generating}
              />
            </>
          ) : (
            <>
              <Empty
                icon="map-outline"
                text={t('Reja hali tuzilmagan. Avval kasb testini yakunlang — keyin maqsadingiz bo‘yicha bosqichlar paydo bo‘ladi.')}
              />
              <PrimaryButton label={t('Kasb testini yechish')} onPress={() => router.push('/test')} />
            </>
          )}
          {genError ? (
            <Text style={[font.small, { color: colors.danger }]}>{genError}</Text>
          ) : null}
          {quick.length ? (
            <View style={{ gap: space.sm }}>
              <Text style={font.h2}>{t('Vazifalarim')}</Text>
              <Card style={{ gap: space.md, paddingVertical: space.lg }}>
                {quick.map(task => (
                  <TaskLine
                    key={task.id}
                    title={t(task.title)}
                    meta={task.subject ? t(task.subject) : ''}
                    done={task.done}
                    onToggle={() => void flipQuick(task)}
                  />
                ))}
              </Card>
            </View>
          ) : null}
        </>
      )}
    </ScrollView>
  );
}
