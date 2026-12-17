import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useT } from '@/i18n';
import { fetchDashboardTasks } from '~/lib/api';
import { fetchHome, type ChallengeTask, type MobileHome } from '~/lib/gamify';
import { Card, Empty, GradientCard, Header, Loading, Progress } from '~/components/ui';
import { colors, font, radius, space } from '~/lib/theme';

interface TaskRow {
  id: string;
  title: string;
  done: boolean;
}

const KIND_ICON: Record<ChallengeTask['kind'], keyof typeof Ionicons.glyphMap> = {
  arena: 'game-controller-outline',
  lesson: 'book-outline',
  mentor: 'chatbubbles-outline',
};

/**
 * Server vazifa nomlarini O'zbekcha qaytaradi (bir xil funksiya vebga ham
 * xizmat qiladi). Mobil qatlam ularni `kind` bo'yicha tarjima qiladi —
 * shunda qaraqalpoqcha/ruscha interfeysda o'zbekcha qator qolmaydi.
 */
const KIND_LABEL: Record<ChallengeTask['kind'], string> = {
  arena: 'Brain Arenaʼda bir raund oʻynang',
  lesson: 'Kamida bitta darsni yakunlang',
  mentor: 'AI mentorga savol yuboring',
};

/**
 * Kunlik challenge. Vazifalar va ularning bajatilishi serverdagi haqiqiy
 * yozuvlardan keladi (`mobile_home()`), lokal hisoblanmaydi.
 */
export default function ChallengeScreen() {
  const t = useT();
  const [home, setHome] = useState<MobileHome | null>(null);
  const [rows, setRows] = useState<TaskRow[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    void (async () => {
      const [h, tasks] = await Promise.all([fetchHome(), fetchDashboardTasks()]);
      setHome(h);
      setRows(
        (tasks ?? []).slice(0, 8).map(r => ({
          id: String(r.id),
          title: String(r.title ?? ''),
          done: Boolean(r.done),
        })),
      );
      setLoading(false);
    })();
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  if (loading) return <Loading />;

  const tasks = home?.challenge ?? [];
  const doneCount = tasks.filter(x => x.done).length;
  const reward = tasks.reduce((sum, x) => sum + (x.done ? 0 : x.amount), 0);
  const weekPct = home && home.weekly.goal > 0 ? (home.weekly.done / home.weekly.goal) * 100 : 0;

  const open = (kind: ChallengeTask['kind']) => {
    if (kind === 'arena') router.push('/discover');
    else if (kind === 'mentor') router.push('/mentor');
    else router.push('/roadmap');
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.canvas }}
      contentContainerStyle={{ paddingBottom: 44 }}
      showsVerticalScrollIndicator={false}
    >
      <Header title={t('Kunlik topshiriq')} subtitle={home?.todayIso ? t("Bugun") : undefined} />

      <View style={{ paddingHorizontal: space.xl, gap: space.lg }}>
        <GradientCard>
          <Text style={[font.tiny, { color: 'rgba(255,255,255,0.78)' }]}>{t('Bugungi mukofot')}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: space.sm, marginTop: 2 }}>
            <Text style={{ fontSize: 34, fontWeight: '900', color: '#fff', letterSpacing: -0.8 }}>
              {home ? home.xp.today : 0}
            </Text>
            <Text style={{ fontSize: 16, fontWeight: '800', color: 'rgba(255,255,255,0.85)' }}>XP</Text>
          </View>
          {reward > 0 ? (
            <Text style={[font.small, { color: 'rgba(255,255,255,0.9)', marginTop: 4 }]}>
              {t('Yana {n} XP olish mumkin', { n: reward })}
            </Text>
          ) : tasks.length > 0 ? (
            <Text style={[font.small, { color: 'rgba(255,255,255,0.9)', marginTop: 4 }]}>
              {t('Bugungi vazifalar bajarildi 👏')}
            </Text>
          ) : null}
        </GradientCard>

        {tasks.length > 0 ? (
          <Card>
            <Text style={font.h3}>
              {t('Vazifalar')} ({doneCount}/{tasks.length})
            </Text>
            <View style={{ gap: space.sm, marginTop: space.md }}>
              {tasks.map(task => (
                <Pressable key={task.kind} onPress={() => open(task.kind)} disabled={task.done} hitSlop={4}>
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: space.md,
                      borderRadius: radius.md,
                      backgroundColor: task.done ? colors.okSoft : colors.canvasAlt,
                      padding: space.md,
                      opacity: task.done ? 0.9 : 1,
                    }}
                  >
                    <Ionicons
                      name={task.done ? 'checkmark-circle' : KIND_ICON[task.kind]}
                      size={20}
                      color={task.done ? colors.ok : colors.violet700}
                    />
                    <Text
                      style={[
                        font.body,
                        { flex: 1, fontWeight: '600' },
                        task.done && { textDecorationLine: 'line-through' as const, color: colors.muted },
                      ]}
                    >
                      {t(KIND_LABEL[task.kind] ?? task.label)}
                    </Text>
                    <Text style={[font.small, { color: task.done ? colors.ok : colors.violet700, fontWeight: '800' }]}>
                      +{task.amount}
                    </Text>
                  </View>
                </Pressable>
              ))}
            </View>
          </Card>
        ) : (
          <Card style={{ gap: space.sm }}>
            <Text style={font.h3}>{t('Rejaga kiritilgan vazifalar')}</Text>
            {rows.length === 0 ? (
              <Empty text={t("Hali vazifa yo‘q — kasb testidan so‘ng reja tuziladi.")} icon="clipboard-outline" />
            ) : (
              rows.map(r => (
                <View key={r.id} style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                  <Ionicons
                    name={r.done ? 'checkbox' : 'square-outline'}
                    size={19}
                    color={r.done ? colors.ok : colors.faint}
                  />
                  <Text style={[font.small, { flex: 1 }, r.done && { textDecorationLine: 'line-through' as const }]}>
                    {r.title}
                  </Text>
                </View>
              ))
            )}
          </Card>
        )}

        {home && home.weekly.goal > 0 ? (
          <Card style={{ gap: space.sm }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <Text style={font.h3}>{t('Haftalik natija')}</Text>
              <Text style={[font.small, { color: colors.muted, fontWeight: '700' }]}>
                {home.weekly.done} / {home.weekly.goal} XP
              </Text>
            </View>
            <Progress value={weekPct} track="rgba(124,92,255,0.16)" fill={colors.violet600} />
            <Text style={font.tiny}>{t('XP — bazadagi haqiqiy dars, vazifa va o‘yin yozuvlaridan.')}</Text>
          </Card>
        ) : null}

        <Card onPress={() => router.push('/discover')} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={font.h3}>{t('Brain Arena')}</Text>
            <Text style={[font.small, { color: colors.muted }]}>
              {t('Katalogdagi haqiqiy OTM va kasblar bo‘yicha mini-o‘yinlar.')}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.faint} />
        </Card>
      </View>
    </ScrollView>
  );
}
