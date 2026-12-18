import { Ionicons } from '@expo/vector-icons';
import { Redirect, router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { useT } from '@/i18n';
import { loadArena, type ArenaRounds } from '~/lib/arena';
import { fetchHome, type MobileHome } from '~/lib/gamify';
import { useSession } from '~/lib/session';
import { Card, GradientCard, Loading, Pill, Progress } from '~/components/ui';
import { clayCard, colors, font, radius, space, clay } from '~/lib/theme';

const ICONS = { universities: 'school-outline', careers: 'briefcase-outline', lessons: 'play-circle-outline' } as const;

export default function DiscoverScreen() {
  const t = useT();
  const user = useSession(state => state.user);
  const [arena, setArena] = useState<ArenaRounds | null>(null);
  const [home, setHome] = useState<MobileHome | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const [rounds, data] = await Promise.all([loadArena(), fetchHome()]);
    setArena(rounds);
    setHome(data);
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  if (!user) return <Redirect href="/kirish" />;
  if (!arena) return <Loading label={t('O‘yinlar tayyorlanmoqda…')} />;

  async function onRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.canvas }}
      contentContainerStyle={{ padding: space.xl, paddingBottom: 44, gap: space.lg }}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void onRefresh()} tintColor={colors.violet600} />}
    >
      <Text style={font.h1}>{t('Brain Arena')}</Text>

      <GradientCard>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: space.md }}>
          <View style={{ flex: 1 }}>
            <Text style={[font.label, { color: 'rgba(255,255,255,0.82)' }]}>{t('Bugungi natija')}</Text>
            <Text style={[font.h1, { color: '#fff', marginTop: 4 }]}>
              {home ? `${home.xp.today} XP` : '—'}
            </Text>
          </View>
          <View style={{ alignItems: 'flex-end', gap: 2 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Ionicons name="flame" size={16} color="#ffd66b" />
              <Text style={[font.h3, { color: '#fff' }]}>{home ? home.streak.current : '—'}</Text>
            </View>
            <Text style={[font.tiny, { color: 'rgba(255,255,255,0.8)' }]}>{t('kun seriya')}</Text>
          </View>
        </View>
        {home ? (
          <View style={{ marginTop: space.lg, gap: 6 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={[font.tiny, { color: 'rgba(255,255,255,0.85)' }]}>{t('Haftalik maqsad')}</Text>
              <Text style={[font.tiny, { color: 'rgba(255,255,255,0.85)' }]}>
                {home.weekly.done}/{home.weekly.goal} XP
              </Text>
            </View>
            <Progress value={home.weekly.goal ? (home.weekly.done / home.weekly.goal) * 100 : 0} height={6} />
          </View>
        ) : null}
      </GradientCard>

      <View style={{ gap: space.md }}>
        <Text style={font.h2}>{t('O‘yinlar')}</Text>
        {arena.modes.map(mode => {
          const locked = mode.available === 0;
          return (
            <Pressable
              key={mode.game}
              onPress={() => (locked ? undefined : router.push(`/arena/${mode.game}`))}
            >
              <View style={[clayCard, { padding: space.lg, opacity: locked ? 0.65 : 1, gap: 6 }]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
                  <View
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: radius.md,
                      backgroundColor: colors.violet50,
                      boxShadow: clay.chip,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Ionicons name={ICONS[mode.game]} size={20} color={colors.violet600} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[font.h3, { fontSize: 15 }]}>{t(mode.title)}</Text>
                    <Text style={font.tiny}>{t(mode.blurb)}</Text>
                  </View>
                  {locked ? (
                    <Ionicons name="lock-closed-outline" size={17} color={colors.faint} />
                  ) : (
                    <Pill label={`${mode.available}`} tone="violet" />
                  )}
                </View>
                {locked && mode.reason ? (
                  <Text style={[font.tiny, { color: colors.warn }]}>{t(mode.reason)}</Text>
                ) : null}
              </View>
            </Pressable>
          );
        })}
      </View>

      <View style={{ gap: space.md }}>
        <Text style={font.h2}>{t('Boshqa bo‘limlar')}</Text>
        <Card style={{ gap: space.md }}>
          <Pressable onPress={() => router.push('/courses')} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <Ionicons name="library-outline" size={20} color={colors.violet600} />
            <View style={{ flex: 1 }}>
              <Text style={[font.h3, { fontSize: 15 }]}>{t('Kurslar')}</Text>
              <Text style={font.tiny}>{t('Ustozlarning ochiq kurslari')}</Text>
            </View>
            <Ionicons name="chevron-forward" size={17} color={colors.faint} />
          </Pressable>
          <View style={{ height: 1, backgroundColor: colors.line }} />
          <Pressable onPress={() => router.push('/challenge')} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <Ionicons name="trophy-outline" size={20} color={colors.gold} />
            <View style={{ flex: 1 }}>
              <Text style={[font.h3, { fontSize: 15 }]}>{t('Kunlik challenge')}</Text>
              <Text style={font.tiny}>{t('Uchta vazifa — har biri XP')}</Text>
            </View>
            <Ionicons name="chevron-forward" size={17} color={colors.faint} />
          </Pressable>
          <View style={{ height: 1, backgroundColor: colors.line }} />
          <Pressable onPress={() => router.push('/universities')} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <Ionicons name="business-outline" size={20} color={colors.violet600} />
            <View style={{ flex: 1 }}>
              <Text style={[font.h3, { fontSize: 15 }]}>{t('Universitetlar katalogi')}</Text>
              <Text style={font.tiny}>{t('Davlat va xususiy OTMlar')}</Text>
            </View>
            <Ionicons name="chevron-forward" size={17} color={colors.faint} />
          </Pressable>
          <View style={{ height: 1, backgroundColor: colors.line }} />
          <Pressable onPress={() => router.push('/monthly')} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <Ionicons name="calendar-outline" size={20} color={colors.violet600} />
            <View style={{ flex: 1 }}>
              <Text style={[font.h3, { fontSize: 15 }]}>{t('Oylik hisobot')}</Text>
              <Text style={font.tiny}>{t('Bajarilgan vazifalar va yutuqlar')}</Text>
            </View>
            <Ionicons name="chevron-forward" size={17} color={colors.faint} />
          </Pressable>
        </Card>
      </View>
    </ScrollView>
  );
}
